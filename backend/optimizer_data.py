"""Optimization data & script templates for Windows / Network / Games."""
from typing import Dict, List

# ---------------- WINDOWS TWEAKS ----------------
# Each tweak: id, label, category, description, impact, ps_command(s)
WINDOWS_TWEAKS: List[Dict] = [
    {
        "id": "disable_game_bar",
        "label": "Desativar Xbox Game Bar",
        "category": "gaming",
        "description": "Remove a Game Bar do Windows que consome RAM e GPU em background.",
        "impact": "high",
        "commands": [
            'Set-ItemProperty -Path "HKCU:\\Software\\Microsoft\\GameBar" -Name "ShowStartupPanel" -Value 0 -Type DWord -Force',
            'Set-ItemProperty -Path "HKCU:\\Software\\Microsoft\\GameBar" -Name "GamePanelStartupTipIndex" -Value 3 -Type DWord -Force',
            'Set-ItemProperty -Path "HKCU:\\System\\GameConfigStore" -Name "GameDVR_Enabled" -Value 0 -Type DWord -Force',
            'Set-ItemProperty -Path "HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\GameDVR" -Name "AllowGameDVR" -Value 0 -Type DWord -Force -ErrorAction SilentlyContinue',
        ],
    },
    {
        "id": "disable_game_dvr",
        "label": "Desativar Game DVR (gravação automática)",
        "category": "gaming",
        "description": "Para de gravar jogos em background — grande ganho de FPS.",
        "impact": "high",
        "commands": [
            'Set-ItemProperty -Path "HKCU:\\System\\GameConfigStore" -Name "GameDVR_FSEBehaviorMode" -Value 2 -Type DWord -Force',
            'Set-ItemProperty -Path "HKCU:\\System\\GameConfigStore" -Name "GameDVR_HonorUserFSEBehaviorMode" -Value 1 -Type DWord -Force',
            'Set-ItemProperty -Path "HKCU:\\System\\GameConfigStore" -Name "GameDVR_DXGIHonorFSEWindowsCompatible" -Value 1 -Type DWord -Force',
        ],
    },
    {
        "id": "enable_game_mode",
        "label": "Ativar Game Mode + GPU Scheduling",
        "category": "gaming",
        "description": "Liga o Game Mode e Hardware-Accelerated GPU Scheduling (Win10/11).",
        "impact": "medium",
        "commands": [
            'Set-ItemProperty -Path "HKCU:\\Software\\Microsoft\\GameBar" -Name "AutoGameModeEnabled" -Value 1 -Type DWord -Force',
            'Set-ItemProperty -Path "HKLM:\\SYSTEM\\CurrentControlSet\\Control\\GraphicsDrivers" -Name "HwSchMode" -Value 2 -Type DWord -Force',
        ],
    },
    {
        "id": "ultimate_performance",
        "label": "Ativar Plano de Energia Ultimate Performance",
        "category": "power",
        "description": "Ativa o plano de energia escondido com performance máxima.",
        "impact": "high",
        "commands": [
            'powercfg -duplicatescheme e9a42b02-d5df-448d-aa00-03f14749eb61',
            'powercfg /setactive scheme_current',
        ],
    },
    {
        "id": "disable_visual_effects",
        "label": "Visual Effects → Best Performance",
        "category": "visual",
        "description": "Desliga animações, sombras e transparências do Windows.",
        "impact": "high",
        "commands": [
            'Set-ItemProperty -Path "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\VisualEffects" -Name "VisualFXSetting" -Value 2 -Type DWord -Force',
            'Set-ItemProperty -Path "HKCU:\\Control Panel\\Desktop" -Name "UserPreferencesMask" -Value ([byte[]](0x90,0x12,0x03,0x80,0x10,0x00,0x00,0x00)) -Force',
            'Set-ItemProperty -Path "HKCU:\\Control Panel\\Desktop\\WindowMetrics" -Name "MinAnimate" -Value "0" -Force',
        ],
    },
    {
        "id": "disable_transparency",
        "label": "Desativar Transparência",
        "category": "visual",
        "description": "Remove efeitos acrílicos / blur — ligeiro ganho em GPUs fracas.",
        "impact": "low",
        "commands": [
            'Set-ItemProperty -Path "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize" -Name "EnableTransparency" -Value 0 -Type DWord -Force',
        ],
    },
    {
        "id": "disable_telemetry",
        "label": "Desativar Telemetria do Windows",
        "category": "privacy",
        "description": "Reduz envio de dados em background → menos CPU/rede usados.",
        "impact": "medium",
        "commands": [
            'Set-ItemProperty -Path "HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\DataCollection" -Name "AllowTelemetry" -Value 0 -Type DWord -Force -ErrorAction SilentlyContinue',
            'Stop-Service "DiagTrack" -Force -ErrorAction SilentlyContinue',
            'Set-Service "DiagTrack" -StartupType Disabled -ErrorAction SilentlyContinue',
            'Stop-Service "dmwappushservice" -Force -ErrorAction SilentlyContinue',
            'Set-Service "dmwappushservice" -StartupType Disabled -ErrorAction SilentlyContinue',
        ],
    },
    {
        "id": "disable_cortana",
        "label": "Desativar Cortana",
        "category": "privacy",
        "description": "Liberta RAM e processos em background.",
        "impact": "medium",
        "commands": [
            'Set-ItemProperty -Path "HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\Windows Search" -Name "AllowCortana" -Value 0 -Type DWord -Force -ErrorAction SilentlyContinue',
        ],
    },
    {
        "id": "disable_background_apps",
        "label": "Desativar Apps em Background",
        "category": "performance",
        "description": "Impede UWP apps de correr em background.",
        "impact": "high",
        "commands": [
            'Set-ItemProperty -Path "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\BackgroundAccessApplications" -Name "GlobalUserDisabled" -Value 1 -Type DWord -Force',
            'Set-ItemProperty -Path "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Search" -Name "BackgroundAppGlobalToggle" -Value 0 -Type DWord -Force',
        ],
    },
    {
        "id": "disable_startup_bloat",
        "label": "Desativar Programas no Arranque (OneDrive, Teams, Skype)",
        "category": "startup",
        "description": "Remove os culpados mais comuns do arranque lento.",
        "impact": "high",
        "commands": [
            'Remove-ItemProperty -Path "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" -Name "OneDrive" -ErrorAction SilentlyContinue',
            'Remove-ItemProperty -Path "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" -Name "com.squirrel.Teams.Teams" -ErrorAction SilentlyContinue',
            'Remove-ItemProperty -Path "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" -Name "Skype" -ErrorAction SilentlyContinue',
            'Remove-ItemProperty -Path "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" -Name "Spotify" -ErrorAction SilentlyContinue',
        ],
    },
    {
        "id": "remove_bloatware",
        "label": "Remover Bloatware (Candy Crush, Solitaire, etc.)",
        "category": "bloatware",
        "description": "Remove apps pré-instaladas via Get-AppxPackage.",
        "impact": "medium",
        "commands": [
            'Get-AppxPackage *king.com.CandyCrush* | Remove-AppxPackage -ErrorAction SilentlyContinue',
            'Get-AppxPackage *Microsoft.MicrosoftSolitaireCollection* | Remove-AppxPackage -ErrorAction SilentlyContinue',
            'Get-AppxPackage *Microsoft.BingNews* | Remove-AppxPackage -ErrorAction SilentlyContinue',
            'Get-AppxPackage *Microsoft.GetHelp* | Remove-AppxPackage -ErrorAction SilentlyContinue',
            'Get-AppxPackage *Microsoft.Getstarted* | Remove-AppxPackage -ErrorAction SilentlyContinue',
            'Get-AppxPackage *Microsoft.YourPhone* | Remove-AppxPackage -ErrorAction SilentlyContinue',
            'Get-AppxPackage *Microsoft.ZuneMusic* | Remove-AppxPackage -ErrorAction SilentlyContinue',
            'Get-AppxPackage *Microsoft.MicrosoftStickyNotes* | Remove-AppxPackage -ErrorAction SilentlyContinue',
        ],
    },
    {
        "id": "disable_fullscreen_optimizations",
        "label": "Desativar Fullscreen Optimizations (global)",
        "category": "gaming",
        "description": "Reduz input lag em jogos fullscreen.",
        "impact": "medium",
        "commands": [
            'Set-ItemProperty -Path "HKCU:\\System\\GameConfigStore" -Name "GameDVR_DXGIHonorFSEWindowsCompatible" -Value 1 -Type DWord -Force',
            'Set-ItemProperty -Path "HKCU:\\System\\GameConfigStore" -Name "GameDVR_EFSEFeatureFlags" -Value 0 -Type DWord -Force',
        ],
    },
    {
        "id": "disable_mouse_accel",
        "label": "Desativar Aceleração do Rato",
        "category": "gaming",
        "description": "Movimento do rato 1:1 — crítico para jogos competitivos.",
        "impact": "high",
        "commands": [
            'Set-ItemProperty -Path "HKCU:\\Control Panel\\Mouse" -Name "MouseSpeed" -Value "0" -Force',
            'Set-ItemProperty -Path "HKCU:\\Control Panel\\Mouse" -Name "MouseThreshold1" -Value "0" -Force',
            'Set-ItemProperty -Path "HKCU:\\Control Panel\\Mouse" -Name "MouseThreshold2" -Value "0" -Force',
        ],
    },
    {
        "id": "clear_temp",
        "label": "Limpar Ficheiros Temporários",
        "category": "performance",
        "description": "Apaga conteúdo de %TEMP% e Windows\\Temp.",
        "impact": "low",
        "commands": [
            'Remove-Item -Path "$env:TEMP\\*" -Recurse -Force -ErrorAction SilentlyContinue',
            'Remove-Item -Path "C:\\Windows\\Temp\\*" -Recurse -Force -ErrorAction SilentlyContinue',
        ],
    },
]

# ---------------- NETWORK TWEAKS ----------------
NETWORK_TWEAKS: List[Dict] = [
    {
        "id": "dns_cloudflare",
        "label": "DNS Cloudflare (1.1.1.1)",
        "description": "Define DNS para Cloudflare — geralmente mais rápido que ISP.",
        "impact": "high",
        "commands": [
            'Get-NetAdapter -Physical | Where-Object {$_.Status -eq "Up"} | ForEach-Object { Set-DnsClientServerAddress -InterfaceIndex $_.IfIndex -ServerAddresses ("1.1.1.1","1.0.0.1") }',
        ],
    },
    {
        "id": "disable_nagle",
        "label": "Desativar Nagle's Algorithm",
        "description": "Reduz latência em jogos — envia pacotes pequenos imediatamente.",
        "impact": "high",
        "commands": [
            '$ifaces = Get-ChildItem "HKLM:\\SYSTEM\\CurrentControlSet\\Services\\Tcpip\\Parameters\\Interfaces"',
            'foreach ($iface in $ifaces) { Set-ItemProperty -Path $iface.PSPath -Name "TcpAckFrequency" -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue; Set-ItemProperty -Path $iface.PSPath -Name "TCPNoDelay" -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue; Set-ItemProperty -Path $iface.PSPath -Name "TcpDelAckTicks" -Value 0 -Type DWord -Force -ErrorAction SilentlyContinue }',
        ],
    },
    {
        "id": "disable_network_throttling",
        "label": "Desativar Network Throttling Index",
        "description": "Remove o throttling que o Windows aplica ao tráfego de rede.",
        "impact": "medium",
        "commands": [
            'Set-ItemProperty -Path "HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile" -Name "NetworkThrottlingIndex" -Value 0xFFFFFFFF -Type DWord -Force',
            'Set-ItemProperty -Path "HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile" -Name "SystemResponsiveness" -Value 0 -Type DWord -Force',
        ],
    },
    {
        "id": "tcp_autotuning",
        "label": "TCP Autotuning Normal + ECN",
        "description": "Ajusta autotuning e ativa ECN para conexões modernas.",
        "impact": "medium",
        "commands": [
            'netsh int tcp set global autotuninglevel=normal',
            'netsh int tcp set global ecncapability=enabled',
            'netsh int tcp set global timestamps=disabled',
            'netsh int tcp set global rss=enabled',
        ],
    },
    {
        "id": "flush_dns",
        "label": "Flush DNS Cache",
        "description": "Limpa cache de DNS — útil para resolver problemas de conexão.",
        "impact": "low",
        "commands": [
            'ipconfig /flushdns',
            'ipconfig /registerdns',
        ],
    },
    {
        "id": "disable_lso",
        "label": "Desativar Large Send Offload",
        "description": "LSO causa lag spikes em algumas placas de rede.",
        "impact": "medium",
        "commands": [
            'Get-NetAdapter -Physical | Where-Object {$_.Status -eq "Up"} | ForEach-Object { Disable-NetAdapterLso -Name $_.Name -ErrorAction SilentlyContinue }',
        ],
    },
]

# ---------------- GAME CONFIGS ----------------
GAME_CONFIGS: Dict[str, Dict] = {
    "cs2": {
        "name": "Counter-Strike 2",
        "file": "autoexec.cfg",
        "location": "Steam\\steamapps\\common\\Counter-Strike Global Offensive\\game\\csgo\\cfg\\",
        "content": (
            "// CS2 — Precision Fix Autoexec\n"
            "// Coloca em: Steam\\steamapps\\common\\Counter-Strike Global Offensive\\game\\csgo\\cfg\\autoexec.cfg\n"
            "// Adiciona +exec autoexec às opções de lançamento\n\n"
            "fps_max 0\n"
            "fps_max_ui 120\n"
            "cl_interp_ratio 1\n"
            "cl_interp 0\n"
            "cl_updaterate 128\n"
            "cl_cmdrate 128\n"
            "rate 786432\n"
            "engine_no_focus_sleep 0\n"
            "r_dynamic 0\n"
            "snd_mixahead 0.025\n"
            "m_rawinput 1\n"
            "m_customaccel 0\n"
            "echo \"[PRECISION FIX] autoexec carregado\"\n"
        ),
        "launch_options": "-novid -tickrate 128 -high -nojoy +exec autoexec -allow_third_party_software",
    },
    "valorant": {
        "name": "Valorant",
        "file": "GameUserSettings.ini",
        "location": "%LOCALAPPDATA%\\VALORANT\\Saved\\Config\\<id>\\Windows\\",
        "content": (
            "; Valorant — Precision Fix Settings\n"
            "; Coloca em: %LOCALAPPDATA%\\VALORANT\\Saved\\Config\\<id>\\Windows\\GameUserSettings.ini\n\n"
            "[/Script/ShooterGame.ShooterGameUserSettings]\n"
            "FrameRateLimit=0\n"
            "MaximumFrameRateAlwaysOn=True\n"
            "FrameRateLimitInBackground=30\n"
            "FrameRateLimitInMenu=144\n"
            "EnableHRTF=True\n"
            "EnableNvidiaReflex=True\n"
            "EnableNvidiaReflexBoost=True\n"
            "MaterialQuality=0\n"
            "TextureQuality=2\n"
            "DetailQuality=0\n"
            "UIQuality=2\n"
            "Vignette=False\n"
            "VSync=False\n"
            "AntiAliasing=0\n"
            "AnisotropicFiltering=0\n"
            "ImprovedClarity=False\n"
            "ExperimentalSharpness=True\n"
            "Bloom=False\n"
            "Distortion=False\n"
            "CastShadow=False\n"
        ),
        "launch_options": "",
    },
    "fortnite": {
        "name": "Fortnite",
        "file": "GameUserSettings.ini",
        "location": "%LOCALAPPDATA%\\FortniteGame\\Saved\\Config\\WindowsClient\\",
        "content": (
            "; Fortnite — Precision Fix Performance Mode\n"
            "; Coloca em: %LOCALAPPDATA%\\FortniteGame\\Saved\\Config\\WindowsClient\\GameUserSettings.ini\n\n"
            "[/Script/FortniteGame.FortGameUserSettings]\n"
            "FrameRateLimit=240.000000\n"
            "PreferredRefreshRate=240.000000\n"
            "bUseVSync=False\n"
            "bUseDynamicResolution=False\n"
            "RHIName=DX12\n"
            "[ScalabilityGroups]\n"
            "sg.ResolutionQuality=100.000000\n"
            "sg.ViewDistanceQuality=2\n"
            "sg.AntiAliasingQuality=0\n"
            "sg.ShadowQuality=0\n"
            "sg.PostProcessQuality=0\n"
            "sg.TextureQuality=1\n"
            "sg.EffectsQuality=0\n"
            "sg.FoliageQuality=0\n"
            "sg.ShadingQuality=0\n"
        ),
        "launch_options": "-NOSPLASH -nomansky -USEALLAVAILABLECORES -high",
    },
    "apex": {
        "name": "Apex Legends",
        "file": "autoexec.cfg",
        "location": "Steam\\steamapps\\common\\Apex Legends\\cfg\\",
        "content": (
            "// Apex Legends — Precision Fix Autoexec\n"
            "// Cria pasta cfg em Steam\\steamapps\\common\\Apex Legends\\ e coloca este ficheiro lá\n"
            "// Launch options: +exec autoexec +fps_max 0 -high -dev -preload\n\n"
            "fps_max 0\n"
            "mat_letterbox_aspect_goal 0\n"
            "mat_letterbox_aspect_threshold 0\n"
            "cl_ragdoll_self_collision 0\n"
            "r_dynamic 0\n"
        ),
        "launch_options": "+exec autoexec +fps_max 0 -high -dev -preload -novid",
    },
    "cod": {
        "name": "Call of Duty (Warzone / MW)",
        "file": "options.4.cod22.cst",
        "location": "Documents\\Call of Duty\\players\\",
        "content": (
            "// Call of Duty — Precision Fix Recommendations\n"
            "// Aplica manualmente in-game (Settings > Graphics):\n"
            "// - Texture Resolution: Normal\n"
            "// - Particle Quality: Low\n"
            "// - Shader Quality: Low\n"
            "// - Tessellation: Off\n"
            "// - Volumetric Quality: Low\n"
            "// - Deferred Physics: Off\n"
            "// - Weather Grid Volumes: Off\n"
            "// - VSync: Off\n"
            "// - NVIDIA Reflex Low Latency: On + Boost\n"
            "// - Render Resolution: 100\n"
            "// - Anti-Aliasing: DLSS Quality (se NVIDIA) ou FSR Quality\n"
        ),
        "launch_options": "(N/A — não suporta launch args via Battle.net/Steam)",
    },
    "lol": {
        "name": "League of Legends",
        "file": "game.cfg",
        "location": "Riot Games\\League of Legends\\Config\\",
        "content": (
            "; League of Legends — Precision Fix\n"
            "; Coloca em: Riot Games\\League of Legends\\Config\\game.cfg\n\n"
            "[General]\n"
            "WaitForVerticalSync=0\n"
            "FrameCapType=4\n"
            "ShadowQuality=0\n"
            "EnableHUDAnimations=0\n"
            "EnableLineOfSightLighting=0\n"
            "EffectsQuality=0\n"
            "EnvironmentQuality=0\n"
            "CharacterQuality=0\n"
            "Anisotropy=0\n"
            "GraphicsEnabled=1\n"
            "EnableGrassSwaying=0\n"
        ),
        "launch_options": "",
    },
    "minecraft": {
        "name": "Minecraft (Java)",
        "file": "options.txt",
        "location": "%APPDATA%\\.minecraft\\",
        "content": (
            "# Minecraft Java — Precision Fix options.txt\n"
            "# Coloca em: %APPDATA%\\.minecraft\\options.txt (sobrescreve as opções relevantes)\n\n"
            "renderDistance:8\n"
            "simulationDistance:6\n"
            "fov:0.6\n"
            "gamma:1.0\n"
            "maxFps:260\n"
            "enableVsync:false\n"
            "graphicsMode:0\n"
            "ao:false\n"
            "renderClouds:false\n"
            "particles:2\n"
            "fancyGraphics:false\n"
            "biomeBlendRadius:0\n"
            "useNativeTransport:true\n"
            "entityShadows:false\n"
            "mipmapLevels:0\n"
        ),
        "launch_options": "JVM: -Xmx4G -Xms4G -XX:+UnlockExperimentalVMOptions -XX:+UseG1GC -XX:G1NewSizePercent=20 -XX:G1ReservePercent=20 -XX:MaxGCPauseMillis=50 -XX:G1HeapRegionSize=32M",
    },
}


def build_powershell_script(tweak_ids: List[str], source: str = "windows") -> str:
    """Generate a PowerShell .ps1 script for selected tweaks."""
    pool = WINDOWS_TWEAKS if source == "windows" else NETWORK_TWEAKS
    selected = [t for t in pool if t["id"] in tweak_ids]
    if not selected:
        return "# No tweaks selected.\n"

    lines = [
        "# ============================================",
        f"# PRECISION FIX — {source.upper()} OPTIMIZATION SCRIPT",
        "# ============================================",
        "# COMO USAR:",
        "#  1. Guarda este ficheiro como precision-fix.ps1",
        "#  2. Clica direito > Executar com PowerShell (como Administrador)",
        "#  3. Se receberes erro de execution policy, abre PowerShell admin e corre:",
        "#     Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned",
        "# AVISO: Cria um System Restore Point ANTES de correr. Algumas alterações",
        "#        requerem reinício do PC para terem efeito.",
        "# ============================================",
        "",
        "Write-Host '[PRECISION FIX] A iniciar otimização...' -ForegroundColor Cyan",
        "Write-Host ''",
        "",
        "# Criar System Restore Point (best-effort)",
        "try { Enable-ComputerRestore -Drive 'C:\\' -ErrorAction SilentlyContinue; Checkpoint-Computer -Description 'PrecisionFix-Before' -RestorePointType 'MODIFY_SETTINGS' -ErrorAction SilentlyContinue } catch {}",
        "",
    ]
    for t in selected:
        lines.append(f"# --- {t['label']} ---")
        lines.append(f"# {t['description']}")
        lines.append(f"Write-Host '[+] {t['label']}' -ForegroundColor Green")
        for cmd in t["commands"]:
            lines.append(cmd)
        lines.append("")

    lines.append("Write-Host ''")
    lines.append("Write-Host '[PRECISION FIX] Concluído. Reinicia o PC para garantir que todas as alterações tomam efeito.' -ForegroundColor Cyan")
    lines.append("Read-Host 'Pressiona ENTER para fechar'")
    return "\n".join(lines) + "\n"


def build_game_config(game_id: str) -> Dict:
    return GAME_CONFIGS.get(game_id, {})


def list_windows_tweaks() -> List[Dict]:
    return [{k: v for k, v in t.items() if k != "commands"} for t in WINDOWS_TWEAKS]


def list_network_tweaks() -> List[Dict]:
    return [{k: v for k, v in t.items() if k != "commands"} for t in NETWORK_TWEAKS]


def list_games() -> List[Dict]:
    return [
        {"id": gid, "name": g["name"], "file": g["file"], "location": g["location"], "launch_options": g["launch_options"]}
        for gid, g in GAME_CONFIGS.items()
    ]
