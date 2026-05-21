"""License management, admin auth, payments, and Discord notifications."""
import os
import secrets
import hashlib
import logging
from datetime import datetime, timezone, timedelta
from typing import Optional, List, Dict, Any
import httpx
import jwt
from motor.motor_asyncio import AsyncIOMotorClient
from fastapi import HTTPException, Header, Depends
from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)

# ----- Mongo client -----
_client: Optional[AsyncIOMotorClient] = None


def get_db():
    global _client
    if _client is None:
        _client = AsyncIOMotorClient(os.environ["MONGO_URL"])
    return _client[os.environ["DB_NAME"]]


# ----- Models -----
LICENSE_TYPES = {
    "trial":    {"days": 7,    "label": "TRIAL",    "default_pcs": 1},
    "pro":      {"days": 30,   "label": "PRO",      "default_pcs": 3},
    "ninety":   {"days": 90,   "label": "90 DAYS",  "default_pcs": 3},
    "lifetime": {"days": None, "label": "LIFETIME", "default_pcs": 5},
}


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def gen_license_key() -> str:
    """Returns a key like VXO-A4F2-9D71-K3M8 (4 groups of 4 hex chars)."""
    parts = ["VXO"] + [secrets.token_hex(2).upper() for _ in range(3)]
    return "-".join(parts)


def expires_for(license_type: str) -> Optional[datetime]:
    cfg = LICENSE_TYPES.get(license_type)
    if not cfg or cfg["days"] is None:
        return None
    return now_utc() + timedelta(days=cfg["days"])


# ----- Admin / JWT -----
JWT_ALGO = "HS256"


def hash_password(pw: str) -> str:
    return hashlib.sha256(pw.encode()).hexdigest()


def make_jwt(username: str) -> str:
    payload = {"sub": username, "exp": now_utc() + timedelta(days=7), "iat": now_utc()}
    return jwt.encode(payload, os.environ["JWT_SECRET"], algorithm=JWT_ALGO)


def verify_admin_credentials(username: str, password: str) -> bool:
    return (
        username == os.environ.get("ADMIN_USERNAME")
        and hash_password(password) == hash_password(os.environ.get("ADMIN_PASSWORD", ""))
    )


def require_admin(authorization: Optional[str] = Header(None)):
    """Dependency to gate admin endpoints."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Admin token missing.")
    token = authorization.split(" ", 1)[1]
    try:
        payload = jwt.decode(token, os.environ["JWT_SECRET"], algorithms=[JWT_ALGO])
        return payload["sub"]
    except jwt.PyJWTError as e:
        raise HTTPException(401, f"Invalid admin token: {e}")


# ----- License validation -----
async def validate_license_for_request(
    x_license_key: Optional[str] = Header(None),
    x_hwid: Optional[str] = Header(None),
) -> Dict[str, Any]:
    """Dependency for protected endpoints. Returns license doc if valid."""
    if not x_license_key:
        raise HTTPException(401, "X-License-Key header missing.")
    if not x_hwid:
        raise HTTPException(401, "X-HWID header missing.")

    db = get_db()
    lic = await db.licenses.find_one({"key": x_license_key}, {"_id": 0})
    if not lic:
        raise HTTPException(403, "Licença inválida.")
    if lic.get("revoked"):
        raise HTTPException(403, "Licença revogada.")
    exp = lic.get("expires_at")
    if exp:
        # Mongo stores as datetime; ensure tz-aware compare
        if isinstance(exp, str):
            exp = datetime.fromisoformat(exp)
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        if exp < now_utc():
            raise HTTPException(403, "Licença expirada.")

    activations = lic.get("activations", [])
    hwids = [a["hwid"] for a in activations]
    if x_hwid not in hwids:
        if len(activations) >= lic.get("max_pcs", 1):
            raise HTTPException(403, f"Limite de PCs atingido ({lic.get('max_pcs',1)}).")
        # Register new activation
        new_act = {
            "hwid": x_hwid,
            "first_seen": now_utc(),
            "last_seen": now_utc(),
            "ip": "",
        }
        await db.licenses.update_one({"key": x_license_key}, {"$push": {"activations": new_act}})
        # Fire Discord webhook (best-effort)
        await discord_notify(f":unlock: Nova ativação\nKey: `{x_license_key}`\nHWID: `{x_hwid[:16]}...`\nTipo: **{lic.get('type','?').upper()}**")
    else:
        await db.licenses.update_one(
            {"key": x_license_key, "activations.hwid": x_hwid},
            {"$set": {"activations.$.last_seen": now_utc()}},
        )

    return lic


# ----- Discord webhook -----
async def discord_notify(message: str) -> None:
    url = os.environ.get("DISCORD_WEBHOOK_URL", "").strip()
    if not url:
        return
    try:
        async with httpx.AsyncClient(timeout=5) as client:
            await client.post(url, json={"content": message})
    except Exception as e:
        logger.warning(f"Discord notify failed: {e}")


# ----- Pricing (server-side only, never trust client) -----
PACKAGES_USD: Dict[str, Dict[str, Any]] = {
    "trial":    {"price": 0.00,  "type": "trial",    "max_pcs": 1, "label": "TRIAL — 7 DIAS"},
    "pro":      {"price": 9.99,  "type": "pro",      "max_pcs": 3, "label": "PRO — 30 DIAS"},
    "ninety":   {"price": 19.99, "type": "ninety",   "max_pcs": 3, "label": "90 DIAS"},
    "lifetime": {"price": 49.99, "type": "lifetime", "max_pcs": 5, "label": "LIFETIME"},
}


# ----- Stats helpers -----
async def dashboard_stats() -> Dict[str, Any]:
    db = get_db()
    total = await db.licenses.count_documents({})
    active = await db.licenses.count_documents({
        "revoked": False,
        "$or": [{"expires_at": None}, {"expires_at": {"$gt": now_utc()}}],
    })
    revoked = await db.licenses.count_documents({"revoked": True})
    expired = await db.licenses.count_documents({
        "expires_at": {"$ne": None, "$lt": now_utc()}, "revoked": False,
    })
    # Recent activations (last 10, sorted by last_seen desc)
    pipeline = [
        {"$unwind": "$activations"},
        {"$sort": {"activations.last_seen": -1}},
        {"$limit": 10},
        {"$project": {
            "_id": 0, "key": 1, "type": 1,
            "hwid": "$activations.hwid",
            "last_seen": "$activations.last_seen",
            "first_seen": "$activations.first_seen",
        }},
    ]
    recent = await db.licenses.aggregate(pipeline).to_list(10)
    # Convert datetimes to iso
    for r in recent:
        for k in ("last_seen", "first_seen"):
            if isinstance(r.get(k), datetime):
                r[k] = r[k].isoformat()
    by_type = {}
    async for doc in db.licenses.aggregate([{"$group": {"_id": "$label", "n": {"$sum": 1}}}]):
        by_type[doc["_id"] or "CUSTOM"] = doc["n"]
    # Revenue stats
    revenue = 0.0
    async for doc in db.licenses.aggregate([{"$group": {"_id": None, "total": {"$sum": "$price_usd"}}}]):
        revenue = float(doc.get("total", 0) or 0)
    return {
        "total": total, "active": active, "revoked": revoked, "expired": expired,
        "by_type": by_type, "recent_activations": recent, "revenue_usd": revenue,
    }


class GenerateKeyRequest(BaseModel):
    label: str = Field("CUSTOM", description="Display label e.g. TRIAL, PRO, CUSTOM 45D")
    duration_days: Optional[int] = Field(None, description="None = lifetime")
    max_pcs: int = Field(1, ge=1, le=100)
    price_usd: float = Field(0.0, ge=0)
    notes: str = ""


async def create_license(req: GenerateKeyRequest) -> Dict[str, Any]:
    if req.duration_days is not None and req.duration_days < 1:
        raise HTTPException(400, "duration_days deve ser >= 1 ou None (lifetime).")
    key = gen_license_key()
    expires_at = None
    if req.duration_days:
        expires_at = now_utc() + timedelta(days=req.duration_days)
    doc = {
        "key": key,
        "label": req.label.upper().strip() or "CUSTOM",
        "duration_days": req.duration_days,
        "max_pcs": req.max_pcs,
        "price_usd": req.price_usd,
        "created_at": now_utc(),
        "expires_at": expires_at,
        "revoked": False,
        "notes": req.notes,
        "activations": [],
        # Backwards-compat field
        "type": req.label.lower().strip() or "custom",
    }
    db = get_db()
    await db.licenses.insert_one(dict(doc))
    return _serialize_license(doc)


def _serialize_license(doc: Dict) -> Dict:
    out = {k: v for k, v in doc.items() if k != "_id"}
    for k in ("created_at", "expires_at"):
        if isinstance(out.get(k), datetime):
            out[k] = out[k].isoformat()
    for a in out.get("activations", []):
        for k in ("first_seen", "last_seen"):
            if isinstance(a.get(k), datetime):
                a[k] = a[k].isoformat()
    return out


async def list_licenses(skip: int = 0, limit: int = 100) -> List[Dict]:
    db = get_db()
    docs = await db.licenses.find({}, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    return [_serialize_license(d) for d in docs]


async def revoke_license(key: str) -> None:
    db = get_db()
    res = await db.licenses.update_one({"key": key}, {"$set": {"revoked": True}})
    if res.matched_count == 0:
        raise HTTPException(404, "Chave não encontrada.")


async def delete_license(key: str) -> None:
    db = get_db()
    res = await db.licenses.delete_one({"key": key})
    if res.deleted_count == 0:
        raise HTTPException(404, "Chave não encontrada.")
