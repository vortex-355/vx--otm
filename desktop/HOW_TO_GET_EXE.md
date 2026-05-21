# VX OTM — Como obter o `.exe` via GitHub Actions

## Configuração escolhida
- **Nome do produto**: `VX OTM`
- **Ícone**: Joker B&W (já gerado em `/desktop/src-tauri/icons/`)
- **AI Key**: pedida no 1º arranque, gravada em `%APPDATA%\VX OTM\config.json`, **trancada** depois de definida (sem UI para alterar)

## Passos

### 1. Save to GitHub
- Clica em **"Save to GitHub"** no topo do chat
- Cria o repositório (público ou privado)

### 2. O workflow corre automaticamente
GitHub Actions detecta `.github/workflows/build-desktop.yml` e arranca o build.

Vai a: `github.com/<user>/<repo>/actions` → workflow **"Build VX OTM Desktop (.exe)"** (~25-30 min na primeira vez)

### 3. Download dos artifacts
Quando o workflow ficar verde ✅:

| Artifact | O que é |
|----------|---------|
| `VX-OTM-Installer-MSI` | **Recomendado** — `VX OTM_1.0.0_x64_en-US.msi` |
| `VX-OTM-Installer-NSIS` | Alternativa — `VX OTM_1.0.0_x64-setup.exe` |
| `VX-OTM-Portable` | `vx-otm.exe` standalone |

### 4. Release pública (opcional)
```bash
git tag v1.0.0
git push origin v1.0.0
```
Cria automaticamente uma página de Release com download público.

---

## Como funciona o 1º arranque

1. Utilizador instala o `.msi` e abre VX OTM
2. App detecta que `%APPDATA%\VX OTM\config.json` não existe
3. Mostra **modal "CONFIGURAÇÃO INICIAL"** a pedir a Emergent LLM Key
4. Avisa que a chave fica trancada — confirmar antes de submeter
5. Key gravada → app desbloqueia → módulos AI funcionam

⚠️ **Importante**: como pediste, **só TU podes gerar a chave** (a partir do painel Emergent → Profile → Universal Key). Distribui essa chave às pessoas que vão instalar o `.exe`. Depois de cada um inserir a chave no seu PC, fica trancada — não há UI para alterar.

Se precisares de "destrancar" um PC, o utilizador tem de apagar manualmente `%APPDATA%\VX OTM\config.json`.

---

## Notas

⚠️ **SmartScreen na 1ª execução** — não está assinado. "Mais info" → "Executar mesmo assim".

⚠️ **Ícones já incluídos** — Joker B&W gerado em `src-tauri/icons/` (32x32, 128x128, @2x, .ico multi-size).

---

## Fluxo visual

```
Save to GitHub → push
        ↓
GitHub Actions arranca automaticamente
        ↓
Compila: Python (PyInstaller) + React (yarn build) + Tauri (Rust)
        ↓
Artifacts disponíveis em ~25 min
        ↓
Download do .msi → instala no Windows
        ↓
1º arranque → modal pede Emergent Key → trancado
        ↓
App pronta a usar
```
