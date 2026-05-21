"""Tests for FiveM Precision Fix backend API."""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://fix-machine-builder.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

SETTINGS_XML = """<?xml version="1.0" encoding="UTF-8"?>
<Settings>
  <graphics>
    <Reflection_Quality value="3"/>
    <FXAA value="false"/>
    <MSAA value="4"/>
    <VSync value="1"/>
    <Texture_Quality value="3"/>
    <Shadow_Quality value="3"/>
    <Grass_Quality value="3"/>
    <Water_Quality value="2"/>
    <MotionBlurStrength value="0.5"/>
    <DoF value="true"/>
  </graphics>
</Settings>
"""

CITIZEN_CFG = """# my server config
sv_hostname "Test"
fps_max 144
vid_vsync 1
"""


def test_root():
    r = requests.get(f"{API}/")
    assert r.status_code == 200
    data = r.json()
    assert data.get("status") == "online"
    assert "service" in data


def test_optimize_xml_competitive():
    files = {"file": ("settings.xml", SETTINGS_XML, "application/xml")}
    data = {"preset": "competitive", "use_ai": "false"}
    r = requests.post(f"{API}/optimize", files=files, data=data, timeout=30)
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["file_type"] in ("settings_xml", "gtav_xml")
    assert body["preset"] == "competitive"
    assert body["used_ai"] == False
    assert len(body["tweaks"]) >= 5
    assert "<MSAA" in body["optimized_content"]
    # ensure MSAA was changed to 0
    assert 'value="0"' in body["optimized_content"]


def test_optimize_cfg_low_end_adds_missing_keys():
    files = {"file": ("citizen.cfg", CITIZEN_CFG, "text/plain")}
    data = {"preset": "low_end", "use_ai": "false"}
    r = requests.post(f"{API}/optimize", files=files, data=data, timeout=30)
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["file_type"] == "citizen_cfg"
    assert len(body["tweaks"]) >= 7
    # Recommended additions should appear
    assert "r_renderscale" in body["optimized_content"]
    settings = [t["setting"] for t in body["tweaks"]]
    assert "r_renderscale" in settings


def test_optimize_invalid_preset():
    files = {"file": ("settings.xml", SETTINGS_XML, "application/xml")}
    data = {"preset": "invalid"}
    r = requests.post(f"{API}/optimize", files=files, data=data, timeout=15)
    assert r.status_code == 400


@pytest.mark.timeout(90)
def test_optimize_with_ai():
    files = {"file": ("settings.xml", SETTINGS_XML, "application/xml")}
    data = {
        "preset": "competitive",
        "use_ai": "true",
        "cpu": "Intel i5-12400F",
        "gpu": "RTX 3060",
        "ram": "16",
        "refresh_rate": "144",
    }
    r = requests.post(f"{API}/optimize", files=files, data=data, timeout=90)
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["used_ai"] == True
    ai_tweaks = [t for t in body["tweaks"] if t["category"] == "ai"]
    # Should produce up to 5 AI recommendations; allow >=1 in case AI returns fewer
    assert len(ai_tweaks) >= 1, f"No AI tweaks returned: {body['tweaks']}"
    for t in ai_tweaks:
        assert t["setting"].startswith("[AI]")


def test_download_endpoint():
    r = requests.post(f"{API}/download", data={"content": "hello world", "filename": "test.cfg"}, timeout=10)
    assert r.status_code == 200
    assert r.text == "hello world"
    assert "attachment" in r.headers.get("content-disposition", "").lower()
