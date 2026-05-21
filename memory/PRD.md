# PRD — Precision Fix (PC Control Center + Desktop)

## Original Problem Statement
Iniciou como "máquina de precision fix" para FiveM. Expandiu para PC Control Center geral + 1-Click AI Profiler + scaffold desktop `.exe`.

## Core Modules
1. **Home** — overview com cards de cada módulo
2. **1-Click AI Profiler** — descrição livre → preset + windows + network tweaks automáticos (Claude Sonnet 4.5)
3. **FiveM Optimizer** (original) — upload citizen.cfg/settings.xml + presets + IA
4. **Jogos** — configs prontos para 7 jogos (CS2, Valorant, Fortnite, Apex, COD, LoL, Minecraft)
5. **Windows Tweaks** — 14 toggles → script PowerShell descarregável
6. **Network Tweaks** — 6 toggles → script PowerShell
7. **AI Diagnose** — sintomas → diagnóstico + ações priorizadas

## Architecture
- **Web**: FastAPI + React + Tailwind + emergentintegrations (Claude Sonnet 4.5)
- **Desktop** (scaffold em `/app/desktop/`): Tauri + WebView2 + sidecar Python via PyInstaller
- **Design**: tactical dark — Bebas Neue + JetBrains Mono, obsidian + Volt Blue + Neon Green

## Backend endpoints
- `/api/optimize` — FiveM
- `/api/profile` — 1-Click AI (NEW)
- `/api/diagnose` — AI Diagnose
- `/api/windows/tweaks` + `/api/windows/generate`
- `/api/network/tweaks` + `/api/network/generate`
- `/api/games` + `/api/games/{id}`

## What's Implemented (2026-01)
- ✅ Todos os 7 módulos web funcionais
- ✅ 1-Click AI: detecta tier (low/mid/high), preset, +tweaks com Claude Sonnet 4.5
- ✅ Botão "Descarregar Pack Completo" no Profiler — gera windows + network .ps1 em batch
- ✅ Sidebar nav desktop + MobileNav, 7 vistas
- ✅ 16/16 backend tests + frontend 100% (iteração 2)
- ✅ Scaffold Tauri desktop: `tauri.conf.json`, `Cargo.toml`, `main.rs` com sidecar Python, README completo com build steps
- ✅ Code review: hooks dependências resolvidas, keys estáveis em todos os maps

## Backlog (P1/P2)
- P1: Compilar e testar `.exe` real (precisa Rust toolchain — instruções em `/app/desktop/README.md`)
- P1: Ícones .ico/.png para o instalador Tauri
- P1: Rate limit em endpoints AI (`/profile`, `/diagnose`)
- P2: Auto-updater Tauri
- P2: Code-signing do `.exe` para evitar SmartScreen
- P2: Mais jogos (R6, Overwatch, Rocket League)
- P2: Histórico de optimizações por sessão (MongoDB)
- P2: Sistema de "Revert" — gera script undo via Restore Point

## Next Tasks
- Aguardar feedback após compilação do `.exe` local
- Adicionar ícones e branding para o instalador
