# VX OTM — Sistema de Licenciamento

## Arquitetura

```
[Teu Servidor Render]
  Backend FastAPI (com MongoDB Atlas free tier)
  - /api/license/validate       (clientes validam)
  - /api/admin/*                (apenas tu, JWT)
  - /api/checkout/*             (Stripe vendas automáticas)
  - /api/webhook/stripe         (recebe confirmações Stripe)
  - /api/optimize, /windows/*, /network/*, /games, /profile, /diagnose
    → todos gated com X-License-Key + X-HWID headers

[Teu Painel Admin]
  Web → https://<dominio-frontend>/#admin
  Desktop → mesma app, mesmo route via Tauri WebView
  Login: admin / <password do .env>

[Cliente VX OTM (.exe)]
  Tauri shell → WebView2 → React app
  1º arranque → modal "ATIVAR CHAVE" ou "COMPRAR / TRIAL"
  Headers X-License-Key + X-HWID em TODAS as requests
```

## Como deployar no Render (free tier)

### Passo 1 — Criar MongoDB grátis
1. Vai a https://www.mongodb.com/cloud/atlas/register
2. Cria um cluster M0 (free, 512 MB)
3. Database Access → adiciona user `vxotm` com password
4. Network Access → adiciona `0.0.0.0/0` (allow all, ou IPs específicos)
5. Connect → "Drivers" → copia a URI (formato `mongodb+srv://vxotm:<pwd>@cluster.mongodb.net/vxotm?retryWrites=true`)

### Passo 2 — Deploy Render
1. Vai a https://dashboard.render.com → New → Blueprint
2. Conecta o teu repo GitHub `vx--otm`
3. Render detecta `render.yaml` na raiz e cria 2 serviços automaticamente
4. Em cada serviço, preenche os env vars marcados `sync: false`:
   - **vx-otm-backend**:
     - `MONGO_URL`: a URI do MongoDB Atlas
     - `EMERGENT_LLM_KEY`: a tua key da Emergent (Profile → Universal Key)
     - `STRIPE_API_KEY`: a tua chave Stripe (sk_test_... ou sk_live_...)
     - `ADMIN_PASSWORD`: password forte só para ti
     - `DISCORD_WEBHOOK_URL`: (opcional) webhook do canal Discord
   - **vx-otm-frontend**:
     - `REACT_APP_BACKEND_URL`: URL do backend Render (`https://vx-otm-backend.onrender.com`)
5. Deploy → ~5 min

### Passo 3 — Configurar Stripe webhook
1. Stripe Dashboard → Developers → Webhooks → Add endpoint
2. Endpoint URL: `https://vx-otm-backend.onrender.com/api/webhook/stripe`
3. Events: `checkout.session.completed`
4. Copia o "Signing secret" — não é necessário usar com a lib emergentintegrations, mas se quiseres validar manualmente, podes adicionar `STRIPE_WEBHOOK_SECRET` ao env.

### Passo 4 — Testar
1. Abre o frontend Render
2. Aparece o "License Gate"
3. Tab "COMPRAR / TRIAL" → "OBTER" trial → chave aparece
4. Cola a chave em "ATIVAR CHAVE" → app desbloqueia
5. Vai a `<frontend>/#admin` → login `admin` / `<a password>`
6. Vês a chave criada no dashboard ✓

## ⚠️ Free tier Render — limitações

- **Backend sleeps após 15 min** de inatividade → primeira request demora ~30s a acordar
- **750 horas/mês grátis** → suficiente para uso ligeiro
- Para produção séria, upgrade para Starter ($7/mês) — sem sleep, sempre online

## Distribuição do .exe

O GitHub Actions já compila o `.exe`. Após teres o backend Render:

1. Atualiza `frontend/.env.production` com `REACT_APP_BACKEND_URL=https://vx-otm-backend.onrender.com`
2. Faz git push para `main` → workflow recompila o .exe com o backend correto
3. Distribui o `.msi` aos clientes
4. Cada cliente:
   - Instala o `.msi`
   - Abre VX OTM → modal pede License Key
   - Cliente já comprou (Stripe) ou pediu trial (grátis 7 dias)
   - Cola a key → app funciona

## Custos estimados

| Item | Custo |
|------|-------|
| MongoDB Atlas M0 | Grátis (até 512 MB) |
| Render free tier | Grátis (com sleep) |
| Stripe | 2.9% + €0.30 por transação |
| Emergent LLM Key | Custo por uso (Profile → Universal Key) |
| GitHub Actions | Grátis (2000 min/mês public repo) |
| **TOTAL fixo** | **$0/mês** + variável |

Para escalar: Render Starter $7/mês + Stripe scaling + LLM key top-up.
