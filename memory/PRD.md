# PRD — Precision Fix (FiveM Configuration Optimizer)

## Original Problem Statement
"se eu te pedir para construires uma maquina de precision fix e mandar para aqui um ficheiro que contem um exemplo tu consegues?"

Clarified: web app to optimize FiveM configuration (graphics, FPS, input lag) — accepts user config files + hardware specs, applies presets and optional AI analysis, returns downloadable optimized config.

## User Personas
- **FiveM RP Player** — wants smooth gameplay on average hardware (Low-end PC preset)
- **Competitive FiveM player** — wants max FPS / min input lag (Competitive preset)

## Core Requirements (static)
1. Upload `citizen.cfg`, `settings.xml`, or `GTAVConfig.xml`
2. Hardware form (CPU, GPU, RAM, refresh rate)
3. Two presets: Low-end PC, Competitive (max FPS / min input lag)
4. Optional AI-powered personalized recommendations (Claude Sonnet 4.5 via Emergent LLM Key)
5. Before/after comparison with explanations per tweak
6. Download optimized file

## Architecture
- **Backend**: FastAPI + emergentintegrations (Claude Sonnet 4.5)
- **Frontend**: React + Tailwind + framer-motion + @phosphor-icons/react
- **Design**: Tactical/Performance Pro aesthetic — Bebas Neue + JetBrains Mono, obsidian background, Volt Blue (#007aff) + Neon Green (#00ff66) accents

## What's Implemented (2026-01)
- `POST /api/optimize` — XML and CFG parsers, rule-based presets, optional AI layer, summary
- `POST /api/download` — content download endpoint
- Full React UI: hero, upload zone (drag/drop), hardware form, preset cards, AI toggle, results table, download button
- Auto-detection of file type (XML vs CFG)
- Auto-injection of missing recommended cfg keys
- Real Claude Sonnet 4.5 AI integration returning structured JSON recommendations
- 100% test pass (backend + frontend E2E)

## Backlog (P1/P2)
- P1: File-size cap (1MB) on upload
- P1: Replace `(str, List[Tweak])` return annotations with `Tuple[...]`
- P2: Save optimization history per session (MongoDB)
- P2: Custom preset editor / sliders for advanced users
- P2: Share-able optimization report URL
- P2: Support more FiveM client configs (`server.cfg`, `mods/update`)
- P2: Multi-file batch optimization

## Next Tasks
- Await user feedback after sending example file
- Add file-size validation
- Optionally expand preset library (Balanced, Cinematic/RP)
