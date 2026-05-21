from fastapi import FastAPI, APIRouter, UploadFile, File, Form, HTTPException, Depends, Request
from fastapi.responses import PlainTextResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import os
import logging
import json
import re
from pathlib import Path
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from xml.etree import ElementTree as ET
from optimizer_data import (
    build_powershell_script,
    build_game_config,
    list_windows_tweaks,
    list_network_tweaks,
    list_games,
)
from licensing import (
    get_db, validate_license_for_request, require_admin, make_jwt,
    verify_admin_credentials, dashboard_stats, GenerateKeyRequest,
    create_license, list_licenses, revoke_license, delete_license,
    discord_notify, PACKAGES_USD, LICENSE_TYPES, gen_license_key,
    expires_for, now_utc, _serialize_license,
)

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')


def get_config_dir() -> Path:
    """Returns %APPDATA%\\VX OTM on Windows or ~/.config/vx-otm elsewhere."""
    if os.name == "nt":
        base = Path(os.environ.get("APPDATA", str(Path.home())))
        return base / "VX OTM"
    return Path.home() / ".config" / "vx-otm"


def get_emergent_key() -> str:
    """Try env first, then %APPDATA%\\VX OTM\\config.json."""
    env_key = os.environ.get("EMERGENT_LLM_KEY", "").strip()
    if env_key:
        return env_key
    cfg_path = get_config_dir() / "config.json"
    if cfg_path.exists():
        try:
            data = json.loads(cfg_path.read_text(encoding="utf-8"))
            return str(data.get("emergent_llm_key", "")).strip()
        except Exception:
            return ""
    return ""


def is_key_locked() -> bool:
    """Once a key is saved in the config file it cannot be replaced from the UI."""
    return (get_config_dir() / "config.json").exists()


app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# ---------------------------- Models ----------------------------
class Tweak(BaseModel):
    setting: str
    before: str
    after: str
    reason: str
    category: str  # graphics | fps | input_lag | network


class OptimizeResponse(BaseModel):
    file_type: str  # citizen_cfg | gtav_xml | settings_xml | unknown
    preset: str
    used_ai: bool
    tweaks: List[Tweak]
    optimized_content: str
    summary: str


# ---------------------------- Presets ----------------------------
# GTAVConfig.xml / settings.xml integer scale: 0=Lowest..4=Ultra (varies). We tune common keys.
GTAV_XML_PRESETS: Dict[str, Dict[str, Dict[str, str]]] = {
    "low_end": {
        # key: {after, reason, category}
        "Reflection_Quality":      {"after": "0", "reason": "Reduz reflexos para ganhar muito FPS em GPUs fracas.", "category": "fps"},
        "Reflection_MipBlur":      {"after": "false", "reason": "Desativa blur extra nos reflexos.", "category": "fps"},
        "FXAA":                    {"after": "true", "reason": "AA leve em vez de MSAA (que mata performance).", "category": "fps"},
        "MSAA":                    {"after": "0", "reason": "Desliga MSAA — custo enorme em GPUs low-end.", "category": "fps"},
        "MSAA_Reflection":         {"after": "0", "reason": "Sem MSAA nos reflexos.", "category": "fps"},
        "TXAA":                    {"after": "false", "reason": "Desativa TXAA para economizar GPU.", "category": "fps"},
        "VSync":                   {"after": "0", "reason": "VSync OFF reduz input lag.", "category": "input_lag"},
        "Texture_Quality":         {"after": "1", "reason": "Texturas Normais — equilíbrio para 4-6GB VRAM.", "category": "graphics"},
        "Shader_Quality":          {"after": "0", "reason": "Shaders Normais para máximo FPS.", "category": "fps"},
        "Shadow_Quality":          {"after": "0", "reason": "Sombras Normais — grande ganho de FPS.", "category": "fps"},
        "Shadow_SoftShadows":      {"after": "0", "reason": "Sombras nítidas custam menos.", "category": "fps"},
        "Particles_Quality":       {"after": "0", "reason": "Partículas no nível baixo.", "category": "fps"},
        "Water_Quality":           {"after": "0", "reason": "Água simples economiza GPU.", "category": "fps"},
        "Grass_Quality":           {"after": "0", "reason": "Relva no mínimo aumenta FPS significativamente.", "category": "fps"},
        "Shadow_ParticleShadows":  {"after": "false", "reason": "Sem sombras de partículas.", "category": "fps"},
        "Reflection_ParallaxMap":  {"after": "false", "reason": "Desativa parallax mapping nos reflexos.", "category": "fps"},
        "PostFX":                  {"after": "0", "reason": "Pós-processamento mínimo.", "category": "fps"},
        "DoF":                     {"after": "false", "reason": "Sem depth of field — visual mais claro.", "category": "input_lag"},
        "MotionBlurStrength":      {"after": "0.0", "reason": "Sem motion blur — melhor percepção.", "category": "input_lag"},
        "Lighting_FogVolumes":     {"after": "false", "reason": "Sem volumes de neblina pesados.", "category": "fps"},
        "Shader_SSA":              {"after": "false", "reason": "Subsurface scattering desligado.", "category": "fps"},
        "AnisotropicFiltering":    {"after": "2", "reason": "AF 2x — boa nitidez sem custo alto.", "category": "graphics"},
        "CityDensity":              {"after": "0.5", "reason": "Reduz densidade da cidade (CPU bound).", "category": "fps"},
        "PedVariety":               {"after": "0.5", "reason": "Menos variedade de NPCs reduz uso de RAM/CPU.", "category": "fps"},
        "VehicleVariety":           {"after": "0.5", "reason": "Menos variedade de veículos.", "category": "fps"},
        "PedLodBias":               {"after": "0.0", "reason": "LOD reduzido em NPCs.", "category": "fps"},
        "VehicleLodBias":           {"after": "0.0", "reason": "LOD reduzido em veículos.", "category": "fps"},
        "TessellationQuality":      {"after": "0", "reason": "Tessellation desligada.", "category": "fps"},
        "ScalingMode":              {"after": "0", "reason": "Resolução nativa, sem upscaling caro.", "category": "fps"},
    },
    "competitive": {
        "VSync":                   {"after": "0", "reason": "VSync OFF — fundamental para minimizar input lag.", "category": "input_lag"},
        "FXAA":                    {"after": "true", "reason": "FXAA é barato e mantém visibilidade.", "category": "input_lag"},
        "MSAA":                    {"after": "0", "reason": "Sem MSAA — máximo FPS e zero ghosting.", "category": "fps"},
        "MSAA_Reflection":         {"after": "0", "reason": "Reflexos sem MSAA.", "category": "fps"},
        "TXAA":                    {"after": "false", "reason": "TXAA introduz blur — competitive não quer isso.", "category": "input_lag"},
        "MotionBlurStrength":      {"after": "0.0", "reason": "Sem motion blur — leitura clara durante movimento.", "category": "input_lag"},
        "DoF":                     {"after": "false", "reason": "Sem DOF — todo o ambiente nítido.", "category": "input_lag"},
        "Reflection_Quality":      {"after": "0", "reason": "Reflexos baixos — FPS é prioridade.", "category": "fps"},
        "Shadow_Quality":          {"after": "1", "reason": "Sombras normais — equilíbrio entre ver inimigos e FPS.", "category": "fps"},
        "Shadow_SoftShadows":      {"after": "0", "reason": "Sombras nítidas ajudam a identificar movimento.", "category": "input_lag"},
        "Particles_Quality":       {"after": "1", "reason": "Partículas normais — necessárias para feedback visual.", "category": "fps"},
        "Water_Quality":           {"after": "0", "reason": "Água simples.", "category": "fps"},
        "Grass_Quality":           {"after": "0", "reason": "Relva baixa — menos coisas a tapar inimigos.", "category": "input_lag"},
        "Texture_Quality":         {"after": "2", "reason": "Texturas Altas — clareza visual em PC com 8GB+ VRAM.", "category": "graphics"},
        "Shader_Quality":          {"after": "1", "reason": "Shaders Normais.", "category": "fps"},
        "PostFX":                  {"after": "1", "reason": "PostFX moderado — sem bloom exagerado.", "category": "input_lag"},
        "AnisotropicFiltering":    {"after": "16", "reason": "AF 16x — quase grátis em GPUs modernas.", "category": "graphics"},
        "TessellationQuality":     {"after": "0", "reason": "Tessellation desligada — ganho de FPS livre.", "category": "fps"},
        "CityDensity":             {"after": "0.7", "reason": "Densidade reduzida para CPU não estrangular.", "category": "fps"},
        "PedVariety":              {"after": "0.7", "reason": "Reduz variedade de NPCs.", "category": "fps"},
        "VehicleVariety":          {"after": "0.7", "reason": "Reduz variedade de veículos.", "category": "fps"},
        "Lighting_FogVolumes":     {"after": "false", "reason": "Sem volumes de neblina — visão limpa.", "category": "input_lag"},
        "ScalingMode":             {"after": "0", "reason": "Resolução nativa — sem upscaling.", "category": "fps"},
        "ShaderQuality_Refl":      {"after": "0", "reason": "Shaders de reflexão baixos.", "category": "fps"},
    },
}

# citizen.cfg / FiveM client config tweaks (key=value style or set commands)
CITIZEN_CFG_PRESETS: Dict[str, List[Dict[str, str]]] = {
    "low_end": [
        {"key": "fps_max", "after": "60", "reason": "Trava em 60 FPS — estabilidade em PCs fracos evita stutter.", "category": "fps"},
        {"key": "r_renderscale", "after": "1.0", "reason": "Render scale 100% — sem supersampling.", "category": "fps"},
        {"key": "cl_drawfps", "after": "1", "reason": "Mostra FPS no canto para monitorizares.", "category": "fps"},
        {"key": "vid_vsync", "after": "0", "reason": "VSync desligado reduz input lag.", "category": "input_lag"},
        {"key": "cl_interp", "after": "0.033", "reason": "Interpolação otimizada para conexões médias.", "category": "input_lag"},
        {"key": "net_maxpackets", "after": "60", "reason": "Limita pacotes — evita congestionamento.", "category": "input_lag"},
        {"key": "rate", "after": "128000", "reason": "Taxa de rede otimizada para FiveM.", "category": "input_lag"},
    ],
    "competitive": [
        {"key": "fps_max", "after": "0", "reason": "Sem limite de FPS — usa o máximo que o teu monitor permitir.", "category": "fps"},
        {"key": "r_renderscale", "after": "1.0", "reason": "Render scale 100% — nitidez máxima sem custo extra.", "category": "fps"},
        {"key": "vid_vsync", "after": "0", "reason": "VSync OFF — input lag mínimo.", "category": "input_lag"},
        {"key": "cl_drawfps", "after": "1", "reason": "FPS counter sempre visível.", "category": "fps"},
        {"key": "cl_interp", "after": "0.015", "reason": "Interpolação mínima para latência reduzida.", "category": "input_lag"},
        {"key": "cl_interp_ratio", "after": "1", "reason": "Ratio 1 — menor delay de interpolação.", "category": "input_lag"},
        {"key": "rate", "after": "196608", "reason": "Taxa de rede alta — adequada para conexões rápidas.", "category": "input_lag"},
        {"key": "net_maxpackets", "after": "100", "reason": "Mais pacotes por segundo — melhor responsividade.", "category": "input_lag"},
        {"key": "m_rawinput", "after": "1", "reason": "Raw input do rato — bypass à aceleração do Windows.", "category": "input_lag"},
    ],
}


# ---------------------------- Helpers ----------------------------
def detect_file_type(filename: str, content: str) -> str:
    name = (filename or "").lower()
    head = content.lstrip()[:500].lower()
    if name.endswith(".xml") or head.startswith("<?xml") or "<settings>" in head or "<graphics>" in head:
        if "gtav" in name or "<gtav" in head:
            return "gtav_xml"
        return "settings_xml"
    if name.endswith(".cfg") or "citizen" in name or "fivem" in name or "set " in head or "fps_max" in head:
        return "citizen_cfg"
    return "unknown"


def optimize_xml(content: str, preset: str) -> (str, List[Tweak]):
    rules = GTAV_XML_PRESETS.get(preset, GTAV_XML_PRESETS["competitive"])
    tweaks: List[Tweak] = []
    new_content = content

    for key, rule in rules.items():
        after = rule["after"]
        # Pattern A: <Key value="X" />
        pattern_a = re.compile(rf'(<{re.escape(key)}\b[^>]*\svalue=")([^"]*)("[^/>]*/?>)', re.IGNORECASE)
        m = pattern_a.search(new_content)
        if m:
            before = m.group(2)
            if before != after:
                tweaks.append(Tweak(setting=key, before=before, after=after, reason=rule["reason"], category=rule["category"]))
                new_content = pattern_a.sub(lambda mm: f"{mm.group(1)}{after}{mm.group(3)}", new_content, count=1)
            continue
        # Pattern B: <Key>X</Key>
        pattern_b = re.compile(rf'(<{re.escape(key)}>)([^<]*)(</{re.escape(key)}>)', re.IGNORECASE)
        m = pattern_b.search(new_content)
        if m:
            before = m.group(2)
            if before != after:
                tweaks.append(Tweak(setting=key, before=before, after=after, reason=rule["reason"], category=rule["category"]))
                new_content = pattern_b.sub(lambda mm: f"{mm.group(1)}{after}{mm.group(3)}", new_content, count=1)
    return new_content, tweaks


def optimize_cfg(content: str, preset: str) -> (str, List[Tweak]):
    rules = CITIZEN_CFG_PRESETS.get(preset, CITIZEN_CFG_PRESETS["competitive"])
    tweaks: List[Tweak] = []
    lines = content.splitlines()
    found_keys = set()
    out_lines: List[str] = []

    rule_map = {r["key"]: r for r in rules}

    for line in lines:
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or stripped.startswith("//"):
            out_lines.append(line)
            continue
        # forms: "set key value", "seta key value", "key value", "key=value"
        m = re.match(r'^(set[a]?\s+)?([A-Za-z_][\w]*)\s*[=\s]\s*"?([^"#\n]*?)"?\s*(#.*)?$', stripped)
        if m and m.group(2) in rule_map:
            prefix = m.group(1) or ""
            key = m.group(2)
            before = m.group(3).strip()
            rule = rule_map[key]
            after = rule["after"]
            if before != after:
                tweaks.append(Tweak(setting=key, before=before, after=after, reason=rule["reason"], category=rule["category"]))
                out_lines.append(f'{prefix}{key} {after}')
            else:
                out_lines.append(line)
            found_keys.add(key)
        else:
            out_lines.append(line)

    # Append missing recommended keys
    missing = [k for k in rule_map.keys() if k not in found_keys]
    if missing:
        out_lines.append("")
        out_lines.append("# --- PRECISION FIX recommended additions ---")
        for k in missing:
            rule = rule_map[k]
            out_lines.append(f'seta {k} {rule["after"]}')
            tweaks.append(Tweak(setting=k, before="(não definido)", after=rule["after"], reason=rule["reason"], category=rule["category"]))

    return "\n".join(out_lines) + "\n", tweaks


def build_summary(tweaks: List[Tweak]) -> str:
    if not tweaks:
        return "Nenhuma alteração necessária — config já bem afinada para este preset."
    by_cat: Dict[str, int] = {}
    for t in tweaks:
        by_cat[t.category] = by_cat.get(t.category, 0) + 1
    parts = [f"{v} ajuste(s) em {k.upper()}" for k, v in by_cat.items()]
    return f"{len(tweaks)} alterações aplicadas — " + ", ".join(parts) + "."


async def get_ai_recommendations(content_snippet: str, hardware: Dict[str, Any], preset: str) -> List[Dict[str, str]]:
    """Use Claude Sonnet 4.5 via Emergent LLM Key for personalized JSON tweaks."""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
    except Exception as e:
        logger.warning(f"emergentintegrations not available: {e}")
        return []

    api_key = get_emergent_key()
    if not api_key:
        return []

    system_msg = (
        "És um especialista em otimização do FiveM/GTA V. Recebes um excerto do ficheiro de configuração "
        "do utilizador, especificações de hardware e um preset alvo. "
        "Devolves APENAS JSON válido (sem markdown, sem texto extra) no formato: "
        '{"recommendations":[{"setting":"...","suggested_value":"...","reason":"breve, em português"}]}. '
        "Máximo 5 recomendações altamente impactantes e específicas ao hardware. "
        "Não repitas tweaks óbvios; foca em algo específico ao hardware do utilizador."
    )

    chat = LlmChat(
        api_key=api_key,
        session_id=f"precision-fix-{os.urandom(4).hex()}",
        system_message=system_msg,
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")

    prompt = (
        f"HARDWARE: CPU={hardware.get('cpu','?')} | GPU={hardware.get('gpu','?')} | "
        f"RAM={hardware.get('ram','?')}GB | Monitor={hardware.get('refresh_rate','?')}Hz\n"
        f"PRESET: {preset}\n"
        f"CONFIG (excerto):\n{content_snippet[:2000]}\n\n"
        "Devolve apenas JSON."
    )

    try:
        response = await chat.send_message(UserMessage(text=prompt))
        text = str(response).strip()
        # Strip markdown code fences if any
        text = re.sub(r"^```(?:json)?", "", text).strip()
        text = re.sub(r"```$", "", text).strip()
        data = json.loads(text)
        return data.get("recommendations", [])[:5]
    except Exception as e:
        logger.warning(f"AI parsing failed: {e}")
        return []


# ---------------------------- Routes ----------------------------
@api_router.get("/")
async def root():
    return {"service": "VX OTM — PC Control Center", "status": "online"}


@api_router.get("/config/status")
async def config_status():
    """Returns whether the server has the LLM key configured (server-side only)."""
    return {"has_llm_key": bool(os.environ.get("EMERGENT_LLM_KEY", "").strip())}


@api_router.post("/optimize", response_model=OptimizeResponse)
async def optimize(
    file: UploadFile = File(...),
    preset: str = Form("competitive"),
    use_ai: bool = Form(False),
    cpu: str = Form(""),
    gpu: str = Form(""),
    ram: str = Form(""),
    refresh_rate: str = Form(""),
    _lic: Dict = Depends(validate_license_for_request),
):
    if preset not in ("low_end", "competitive"):
        raise HTTPException(400, "Preset inválido. Usa 'low_end' ou 'competitive'.")

    raw = await file.read()
    try:
        content = raw.decode("utf-8", errors="replace")
    except Exception:
        raise HTTPException(400, "Não foi possível ler o ficheiro.")

    file_type = detect_file_type(file.filename, content)

    # Initialize defaults so downstream usage is always safe
    optimized: str = content
    tweaks: List[Tweak] = []

    if file_type in ("gtav_xml", "settings_xml"):
        optimized, tweaks = optimize_xml(content, preset)
    elif file_type == "citizen_cfg":
        optimized, tweaks = optimize_cfg(content, preset)
    else:
        # Try both, prefer the one with more tweaks
        opt_xml, tw_xml = optimize_xml(content, preset)
        opt_cfg, tw_cfg = optimize_cfg(content, preset)
        if len(tw_xml) >= len(tw_cfg):
            optimized, tweaks, file_type = opt_xml, tw_xml, "settings_xml"
        else:
            optimized, tweaks, file_type = opt_cfg, tw_cfg, "citizen_cfg"

    # AI recommendations (optional)
    if use_ai:
        hardware = {"cpu": cpu, "gpu": gpu, "ram": ram, "refresh_rate": refresh_rate}
        ai_recs = await get_ai_recommendations(content, hardware, preset)
        for rec in ai_recs:
            tweaks.append(Tweak(
                setting=f"[AI] {rec.get('setting','?')}",
                before="(sugestão IA)",
                after=str(rec.get("suggested_value", "?")),
                reason=rec.get("reason", "Recomendação personalizada baseada no hardware."),
                category="ai",
            ))

    summary = build_summary(tweaks)

    return OptimizeResponse(
        file_type=file_type,
        preset=preset,
        used_ai=use_ai,
        tweaks=tweaks,
        optimized_content=optimized,
        summary=summary,
    )


@api_router.post("/download", response_class=PlainTextResponse)
async def download(content: str = Form(...), filename: str = Form("optimized.cfg")):
    return PlainTextResponse(content=content, headers={
        "Content-Disposition": f'attachment; filename="{filename}"'
    })


# ---------------- General PC Optimizer routes ----------------
class ScriptRequest(BaseModel):
    tweak_ids: List[str]


@api_router.get("/windows/tweaks")
async def get_windows_tweaks(_lic: Dict = Depends(validate_license_for_request)):
    return {"tweaks": list_windows_tweaks()}


@api_router.get("/network/tweaks")
async def get_network_tweaks(_lic: Dict = Depends(validate_license_for_request)):
    return {"tweaks": list_network_tweaks()}


@api_router.get("/games")
async def get_games(_lic: Dict = Depends(validate_license_for_request)):
    return {"games": list_games()}


@api_router.get("/games/{game_id}")
async def get_game_config(game_id: str, _lic: Dict = Depends(validate_license_for_request)):
    cfg = build_game_config(game_id)
    if not cfg:
        raise HTTPException(404, "Jogo não encontrado.")
    return cfg


@api_router.post("/windows/generate")
async def generate_windows_script(req: ScriptRequest, _lic: Dict = Depends(validate_license_for_request)):
    script = build_powershell_script(req.tweak_ids, source="windows")
    return {"script": script, "filename": "vx-otm-windows.ps1"}


@api_router.post("/network/generate")
async def generate_network_script(req: ScriptRequest, _lic: Dict = Depends(validate_license_for_request)):
    script = build_powershell_script(req.tweak_ids, source="network")
    return {"script": script, "filename": "vx-otm-network.ps1"}


class DiagnoseRequest(BaseModel):
    symptoms: str
    cpu: str = ""
    gpu: str = ""
    ram: str = ""
    os: str = "Windows 11"


class ProfileRequest(BaseModel):
    description: str  # free-text hardware + usage description


@api_router.post("/profile")
async def ai_profile(req: ProfileRequest, _lic: Dict = Depends(validate_license_for_request)):
    """Use Claude Sonnet 4.5 to recommend a complete 1-click optimization profile."""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
    except Exception as e:
        raise HTTPException(500, f"IA indisponível: {e}")

    api_key = get_emergent_key()
    if not api_key:
        raise HTTPException(401, "EMERGENT_LLM_KEY em falta.")

    win_ids = [t["id"] for t in list_windows_tweaks()]
    net_ids = [t["id"] for t in list_network_tweaks()]

    system_msg = (
        "És um especialista em otimização de PC Windows para gaming. "
        "O utilizador descreve hardware e uso. Tu recomendas uma configuração 1-click. "
        "Devolves APENAS JSON válido (sem markdown) no formato: "
        '{"preset":"low_end|competitive","windows_tweak_ids":[...],"network_tweak_ids":[...],"summary":"breve em português","detected_tier":"low|mid|high"}. '
        f"Lista de windows_tweak_ids VÁLIDOS: {win_ids}. "
        f"Lista de network_tweak_ids VÁLIDOS: {net_ids}. "
        "Escolhe agressivamente para PCs fracos; mais conservador em PCs high-end."
    )
    chat = LlmChat(
        api_key=api_key,
        session_id=f"profile-{os.urandom(4).hex()}",
        system_message=system_msg,
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")

    try:
        response = await chat.send_message(UserMessage(text=f"DESCRIÇÃO: {req.description}\n\nDevolve só o JSON."))
        text = str(response).strip()
        text = re.sub(r"^```(?:json)?", "", text).strip()
        text = re.sub(r"```$", "", text).strip()
        data = json.loads(text)
        # Sanitize against valid ids
        data["windows_tweak_ids"] = [i for i in data.get("windows_tweak_ids", []) if i in win_ids]
        data["network_tweak_ids"] = [i for i in data.get("network_tweak_ids", []) if i in net_ids]
        if data.get("preset") not in ("low_end", "competitive"):
            data["preset"] = "competitive"
        return data
    except Exception as e:
        logger.warning(f"Profile AI failed: {e}")
        raise HTTPException(500, "Falha no profiler IA.")


@api_router.post("/diagnose")
async def ai_diagnose(req: DiagnoseRequest, _lic: Dict = Depends(validate_license_for_request)):
    """Use Claude Sonnet 4.5 to diagnose PC issues from symptoms."""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
    except Exception as e:
        raise HTTPException(500, f"IA indisponível: {e}")

    api_key = get_emergent_key()
    if not api_key:
        raise HTTPException(401, "EMERGENT_LLM_KEY em falta.")

    system_msg = (
        "És um técnico especialista em otimização de PCs Windows. O utilizador descreve sintomas e dá hardware. "
        "Devolves APENAS JSON válido (sem markdown) no formato: "
        '{"diagnosis":"texto curto","root_causes":["..."],"actions":[{"title":"...","priority":"high|medium|low","steps":["..."]}]}. '
        "Máximo 5 actions. Foca em soluções práticas e em português."
    )
    chat = LlmChat(
        api_key=api_key,
        session_id=f"diagnose-{os.urandom(4).hex()}",
        system_message=system_msg,
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")

    prompt = (
        f"HARDWARE: CPU={req.cpu or '?'} | GPU={req.gpu or '?'} | RAM={req.ram or '?'}GB | OS={req.os}\n"
        f"SINTOMAS: {req.symptoms}\n\nDevolve só o JSON."
    )
    try:
        response = await chat.send_message(UserMessage(text=prompt))
        text = str(response).strip()
        text = re.sub(r"^```(?:json)?", "", text).strip()
        text = re.sub(r"```$", "", text).strip()
        data = json.loads(text)
        return data
    except Exception as e:
        logger.warning(f"Diagnose AI failed: {e}")
        raise HTTPException(500, "Falha na análise IA. Tenta novamente.")


# ============== LICENSE / CLIENT VALIDATION ==============
@api_router.post("/license/validate")
async def license_validate(payload: Dict = Depends(validate_license_for_request)):
    """Client calls this on startup. Header X-License-Key + X-HWID."""
    return {
        "ok": True,
        "type": payload.get("type"),
        "expires_at": payload.get("expires_at"),
        "max_pcs": payload.get("max_pcs"),
        "activations": len(payload.get("activations", [])),
    }


# ============== ADMIN AUTH ==============
class AdminLoginRequest(BaseModel):
    username: str
    password: str


@api_router.post("/admin/login")
async def admin_login(req: AdminLoginRequest):
    if not verify_admin_credentials(req.username, req.password):
        raise HTTPException(401, "Credenciais inválidas.")
    return {"token": make_jwt(req.username), "username": req.username}


@api_router.get("/admin/me")
async def admin_me(user: str = Depends(require_admin)):
    return {"username": user}


# ============== ADMIN KEYS CRUD ==============
@api_router.get("/admin/dashboard")
async def admin_dashboard(_: str = Depends(require_admin)):
    return await dashboard_stats()


@api_router.get("/admin/keys")
async def admin_list_keys(_: str = Depends(require_admin), skip: int = 0, limit: int = 100):
    return {"keys": await list_licenses(skip=skip, limit=limit)}


@api_router.post("/admin/keys/generate")
async def admin_generate_key(req: GenerateKeyRequest, _: str = Depends(require_admin)):
    return await create_license(req)


@api_router.post("/admin/keys/{key}/revoke")
async def admin_revoke_key(key: str, _: str = Depends(require_admin)):
    await revoke_license(key)
    await discord_notify(f":no_entry: Licença revogada: `{key}`")
    return {"ok": True}


@api_router.delete("/admin/keys/{key}")
async def admin_delete_key(key: str, _: str = Depends(require_admin)):
    await delete_license(key)
    return {"ok": True}


@api_router.get("/admin/keys/{key}")
async def admin_get_key(key: str, _: str = Depends(require_admin)):
    db = get_db()
    doc = await db.licenses.find_one({"key": key}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Key não encontrada.")
    return _serialize_license(doc)


# ============== PUBLIC PRICING + STRIPE CHECKOUT ==============
@api_router.get("/pricing")
async def get_pricing():
    return {"packages": PACKAGES_USD}


class CheckoutRequest(BaseModel):
    package_id: str
    origin_url: str


@api_router.post("/checkout/session")
async def create_checkout(req: CheckoutRequest, request: Request):
    if req.package_id not in PACKAGES_USD:
        raise HTTPException(400, "Pacote inválido.")
    pkg = PACKAGES_USD[req.package_id]
    if pkg["price"] <= 0:
        # Free tier (trial) — generate key immediately
        lic_req = GenerateKeyRequest(type=pkg["type"], max_pcs=pkg["max_pcs"], notes="trial-self-issued")
        lic = await create_license(lic_req)
        await discord_notify(f":gift: Trial gerada: `{lic['key']}`")
        return {"free": True, "license_key": lic["key"], "type": lic["type"], "expires_at": lic["expires_at"]}

    try:
        from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionRequest
    except Exception as e:
        raise HTTPException(500, f"Stripe SDK indisponível: {e}")

    api_key = os.environ.get("STRIPE_API_KEY")
    if not api_key:
        raise HTTPException(500, "STRIPE_API_KEY em falta.")

    host_url = str(request.base_url).rstrip("/")
    webhook_url = f"{host_url}/api/webhook/stripe"
    sc = StripeCheckout(api_key=api_key, webhook_url=webhook_url)

    origin = req.origin_url.rstrip("/")
    success_url = f"{origin}/buy?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{origin}/buy"

    cs_req = CheckoutSessionRequest(
        amount=float(pkg["price"]),
        currency="usd",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={"package_id": req.package_id, "license_type": pkg["type"], "max_pcs": str(pkg["max_pcs"])},
    )
    session = await sc.create_checkout_session(cs_req)

    db = get_db()
    await db.payment_transactions.insert_one({
        "session_id": session.session_id,
        "package_id": req.package_id,
        "amount": pkg["price"],
        "currency": "usd",
        "status": "initiated",
        "payment_status": "pending",
        "license_key": None,
        "created_at": now_utc(),
        "metadata": cs_req.metadata,
    })
    return {"url": session.url, "session_id": session.session_id}


@api_router.get("/checkout/status/{session_id}")
async def checkout_status(session_id: str):
    try:
        from emergentintegrations.payments.stripe.checkout import StripeCheckout
    except Exception as e:
        raise HTTPException(500, f"Stripe SDK indisponível: {e}")

    db = get_db()
    txn = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
    if not txn:
        raise HTTPException(404, "Sessão não encontrada.")

    # If already paid + license issued, return the key
    if txn.get("license_key"):
        return {"payment_status": "paid", "status": "complete", "license_key": txn["license_key"]}

    sc = StripeCheckout(api_key=os.environ["STRIPE_API_KEY"], webhook_url="")
    try:
        status = await sc.get_checkout_status(session_id)
    except Exception as e:
        raise HTTPException(500, f"Falha a verificar Stripe: {e}")

    update = {"status": status.status, "payment_status": status.payment_status}
    license_key = None
    if status.payment_status == "paid" and not txn.get("license_key"):
        # Generate license (only once, idempotent via license_key check)
        meta = status.metadata or txn.get("metadata", {})
        try:
            max_pcs = int(meta.get("max_pcs", "1"))
        except Exception:
            max_pcs = 1
        lic_req = GenerateKeyRequest(
            type=meta.get("license_type", "pro"),
            max_pcs=max_pcs,
            notes=f"stripe:{session_id}",
        )
        lic = await create_license(lic_req)
        license_key = lic["key"]
        update["license_key"] = license_key
        await discord_notify(
            f":moneybag: Pagamento Stripe\nKey gerada: `{license_key}`\nValor: ${txn['amount']} USD"
        )
    await db.payment_transactions.update_one({"session_id": session_id}, {"$set": update})

    return {
        "payment_status": status.payment_status,
        "status": status.status,
        "license_key": license_key,
        "amount": status.amount_total / 100 if status.amount_total else txn["amount"],
    }


@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    try:
        from emergentintegrations.payments.stripe.checkout import StripeCheckout
    except Exception:
        return {"received": False}
    body = await request.body()
    sig = request.headers.get("Stripe-Signature", "")
    sc = StripeCheckout(api_key=os.environ["STRIPE_API_KEY"], webhook_url="")
    try:
        ev = await sc.handle_webhook(body, sig)
        logger.info(f"Stripe webhook event: {ev.event_type} session={ev.session_id}")
    except Exception as e:
        logger.warning(f"Webhook parse failed: {e}")
    return {"received": True}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)
