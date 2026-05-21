"""Tests for new general PC optimizer endpoints: windows/network/games/diagnose."""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
if not BASE_URL:
    # fallback to frontend env file
    try:
        with open("/app/frontend/.env") as f:
            for ln in f:
                if ln.startswith("REACT_APP_BACKEND_URL="):
                    BASE_URL = ln.split("=", 1)[1].strip().rstrip("/")
    except Exception:
        pass

API = f"{BASE_URL}/api"


# ---------------- Service status ----------------
def test_root_status():
    r = requests.get(f"{API}/", timeout=15)
    assert r.status_code == 200
    data = r.json()
    assert data.get("status") == "online"
    assert "service" in data


# ---------------- Windows tweaks ----------------
def test_windows_tweaks_list():
    r = requests.get(f"{API}/windows/tweaks", timeout=15)
    assert r.status_code == 200
    tweaks = r.json().get("tweaks", [])
    assert len(tweaks) == 14, f"expected 14 windows tweaks, got {len(tweaks)}"
    sample = tweaks[0]
    for k in ("id", "label", "category", "impact", "description"):
        assert k in sample, f"missing key {k}"
    # ensure commands are NOT leaked
    for t in tweaks:
        assert "commands" not in t


# ---------------- Network tweaks ----------------
def test_network_tweaks_list():
    r = requests.get(f"{API}/network/tweaks", timeout=15)
    assert r.status_code == 200
    tweaks = r.json().get("tweaks", [])
    assert len(tweaks) == 6
    for t in tweaks:
        assert "commands" not in t
        assert "id" in t and "label" in t


# ---------------- Games ----------------
def test_games_list_seven():
    r = requests.get(f"{API}/games", timeout=15)
    assert r.status_code == 200
    games = r.json().get("games", [])
    assert len(games) == 7
    ids = {g["id"] for g in games}
    assert {"cs2", "valorant", "fortnite", "apex", "cod", "lol", "minecraft"}.issubset(ids)


def test_game_cs2_detail():
    r = requests.get(f"{API}/games/cs2", timeout=15)
    assert r.status_code == 200
    data = r.json()
    for k in ("name", "file", "location", "content", "launch_options"):
        assert k in data
    assert data["name"] == "Counter-Strike 2"
    assert "fps_max" in data["content"]
    assert "+exec autoexec" in data["launch_options"]


def test_game_nonexistent_404():
    r = requests.get(f"{API}/games/nonexistent", timeout=15)
    assert r.status_code == 404


# ---------------- PowerShell script generation ----------------
def test_windows_generate_script():
    payload = {"tweak_ids": ["disable_game_bar", "disable_telemetry", "ultimate_performance"]}
    r = requests.post(f"{API}/windows/generate", json=payload, timeout=15)
    assert r.status_code == 200
    body = r.json()
    script = body["script"]
    assert body["filename"].endswith(".ps1")
    assert "PRECISION FIX" in script
    assert "WINDOWS OPTIMIZATION SCRIPT" in script
    # commands of selected tweaks embedded
    assert "GameBar" in script or "GameDVR" in script
    assert "DiagTrack" in script  # telemetry
    assert "powercfg" in script  # ultimate perf


def test_network_generate_script():
    payload = {"tweak_ids": ["dns_cloudflare", "flush_dns"]}
    r = requests.post(f"{API}/network/generate", json=payload, timeout=15)
    assert r.status_code == 200
    script = r.json()["script"]
    assert "PRECISION FIX" in script
    assert "NETWORK OPTIMIZATION SCRIPT" in script
    assert "1.1.1.1" in script
    assert "flushdns" in script


def test_generate_empty_ids():
    r = requests.post(f"{API}/windows/generate", json={"tweak_ids": []}, timeout=15)
    assert r.status_code == 200
    assert "No tweaks" in r.json()["script"]


# ---------------- Diagnose AI ----------------
def test_diagnose_ai():
    payload = {
        "symptoms": "PC anda muito lento, FPS baixo no CS2, stutter constante e barulho da ventoinha alta.",
        "cpu": "Intel i5-10400",
        "gpu": "NVIDIA GTX 1660",
        "ram": "16",
        "os": "Windows 11",
    }
    r = requests.post(f"{API}/diagnose", json=payload, timeout=90)
    assert r.status_code == 200, f"diagnose failed: {r.status_code} {r.text[:300]}"
    data = r.json()
    assert "diagnosis" in data
    assert "root_causes" in data and isinstance(data["root_causes"], list)
    assert "actions" in data and isinstance(data["actions"], list) and len(data["actions"]) >= 1
    first = data["actions"][0]
    assert "title" in first and "steps" in first
