# PRECISION FIX — Desktop App (.exe) Build Guide

Esta pasta contém o scaffold para empacotar o Precision Fix como aplicação desktop standalone Windows (`.exe`) usando **Tauri** (mais leve que Electron, ~3MB vs ~150MB).

## Por que Tauri?
- Binário final ~3-10 MB (vs Electron ~150 MB)
- Usa o WebView2 nativo do Windows (já instalado em Win10/11)
- Backend Python pode correr embutido como sidecar
- Zero runtime extra para o utilizador

## Pré-requisitos no teu PC

1. **Rust** — instala via https://rustup.rs (15 min)
2. **Node.js 18+** — https://nodejs.org
3. **Windows Build Tools**: `npm install -g windows-build-tools` (apenas no Windows)
4. **WebView2** — já vem em Win11; em Win10 download em https://developer.microsoft.com/en-us/microsoft-edge/webview2/

## Passos para compilar o `.exe`

```bash
# 1. Copia toda a pasta /app para o teu PC (ou clona do GitHub)
git clone <repo>
cd app

# 2. Instala Tauri CLI
npm install -g @tauri-apps/cli

# 3. Cria o build de produção do frontend React
cd frontend
yarn install
yarn build
cd ..

# 4. Inicializa Tauri (apenas primeira vez)
cd desktop
npm install
npx tauri init   # responde às perguntas usando os valores em tauri.conf.json

# 5. Compila o .exe
npx tauri build
```

O ficheiro final fica em `desktop/src-tauri/target/release/bundle/msi/PrecisionFix_1.0.0_x64.msi` (instalador) e `desktop/src-tauri/target/release/precision-fix.exe` (portable).

## Arquitetura desktop

```
PrecisionFix.exe (Tauri Rust shell)
   ├── WebView2 (renderiza React build estático)
   └── Sidecar: python.exe + backend/server.py  (FastAPI local em 127.0.0.1:8001)
```

O frontend chama `http://127.0.0.1:8001` em vez do URL preview. Isto está configurado em `desktop/src-tauri/tauri.conf.json` via `REACT_APP_BACKEND_URL=http://127.0.0.1:8001` no build.

## Empacotar o backend Python no .exe

Adicionalmente, precisas de empacotar o Python:

```bash
cd backend
pip install pyinstaller
pyinstaller --onefile --name precision-backend server.py
# resultado: backend/dist/precision-backend.exe
# move para desktop/src-tauri/binaries/precision-backend-x86_64-pc-windows-msvc.exe
```

O `tauri.conf.json` em baixo regista este binário como **sidecar** — Tauri arranca-o automaticamente quando a app abre.

## Ficheiros incluídos neste scaffold

- `tauri.conf.json` — config principal Tauri (janela, ícone, sidecar)
- `package.json` — dependências npm
- `src-tauri/Cargo.toml` — dependências Rust (Tauri core)
- `src-tauri/src/main.rs` — entry point Rust mínimo

## Distribuição

Após `tauri build` tens:
- **Installer MSI**: `PrecisionFix_1.0.0_x64.msi` — partilha este (90% dos casos)
- **Portable EXE**: `precision-fix.exe` — corre sem instalar
- **Updater bundle**: se ativares auto-updates no `tauri.conf.json`

## Notas

- O `.exe` precisa de Admin para correr os tweaks Windows (já gerimos isto via PowerShell elevation no script gerado)
- Em primeira execução o Windows SmartScreen pode bloquear. Solução: assinar o `.exe` com certificado code-signing (~$200/ano) ou pedir ao utilizador "Mais info → Executar mesmo assim"
- A API local não precisa de internet **exceto** para os módulos AI (Profiler, Diagnose) que chamam Claude Sonnet 4.5 via Emergent API

## Tempo estimado para compilar

- Primeiro build: ~15-25 min (Rust compila tudo)
- Builds subsequentes: ~2-3 min (cache)

## Não consigo fazer aqui no preview porque...

O ambiente preview do Emergent não tem toolchain Rust nem permissão para correr `cargo build`. Por isso este scaffold é entregue **pronto a compilar no teu PC Windows** seguindo os passos acima. Se precisares de ajuda durante o build, fala comigo. 🚀
