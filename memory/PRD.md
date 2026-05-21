# PRD — Precision Fix (PC Control Center)

## Original Problem Statement
Inicialmente: "máquina de precision fix" para FiveM. Expandiu para **PC Control Center geral** mantendo FiveM como módulo.

## User Personas
- Gamer FiveM (módulo original)
- Gamer geral (CS2, Valorant, Fortnite, Apex, COD, LoL, Minecraft)
- User Windows preocupado com performance / bloatware / Game Bar
- User com problemas de rede que quer DNS/latência otimizados
- User confuso que quer "porque é que o meu PC está lento?" → AI Diagnose

## Core Requirements
1. Otimizador FiveM original (upload + presets + AI)
2. Configs prontas para 7 jogos populares
3. Gerador de scripts PowerShell para Windows tweaks (14 opções)
4. Gerador de scripts PowerShell para Network tweaks (6 opções)
5. AI Diagnose (sintomas → soluções) via Claude Sonnet 4.5
6. Sidebar Control Center com navegação entre módulos

## Architecture
- **Backend**: FastAPI + emergentintegrations (Claude Sonnet 4.5)
  - `/api/optimize` — FiveM (existente)
  - `/api/windows/tweaks` + `/api/windows/generate`
  - `/api/network/tweaks` + `/api/network/generate`
  - `/api/games` + `/api/games/{id}`
  - `/api/diagnose`
- **Frontend**: React SPA com sidebar + 6 vistas (Home, FiveM, Games, Windows, Network, Diagnose)
- **Design**: Tactical/dark — Bebas Neue + JetBrains Mono, obsidian/Volt Blue/Neon Green

## What's Implemented (2026-01)
- ✅ Módulo FiveM (original) — 100% testado
- ✅ Módulo Games — 7 jogos (CS2, Valorant, Fortnite, Apex, COD, LoL, Minecraft)
- ✅ Módulo Windows — 14 tweaks (Game Bar, Game DVR, Game Mode, Ultimate Performance, Visual Effects, Transparency, Telemetry, Cortana, Background Apps, Startup Bloat, Bloatware, Fullscreen Opt, Mouse Accel, Clear Temp)
- ✅ Módulo Network — 6 tweaks (Cloudflare DNS, anti-Nagle, throttling, TCP autotuning, flush DNS, LSO)
- ✅ Módulo AI Diagnose — Claude Sonnet 4.5 com diagnosis + root_causes + actions
- ✅ Geração de scripts PowerShell prontos a correr com header de segurança + restore point
- ✅ Sidebar navigation desktop + MobileNav
- ✅ 16/16 testes backend + frontend 100%

## Backlog (P1/P2)
- P1: File-size cap (1MB) em uploads
- P1: Rate limit em `/diagnose` (LLM cost vector)
- P1: Frontend timeout/skeleton para diagnose (15-30s blocking call)
- P2: Adicionar mais jogos (Rainbow Six, Overwatch, Rocket League, GTA5 singleplayer)
- P2: Empacotar como app desktop (.exe via Tauri/Electron) para execução direta no PC
- P2: Histórico de optimizações por sessão (MongoDB)
- P2: Botão "Reverter" — gerar script de undo a partir de System Restore Point
- P2: Página pública de leaderboard de ganhos de FPS
- P2: Refactor de complexidade (extrair hooks/componentes)

## Next Tasks
- Aguardar feedback do utilizador após teste do novo Control Center
- Considerar opção de empacotamento .exe se utilizador pedir
