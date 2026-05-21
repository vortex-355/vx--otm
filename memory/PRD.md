# PRD — VX OTM (Licensed SaaS)

## Status atual: SaaS licensed completo, pronto para Render deployment

## Arquitetura Final
- **Backend FastAPI** (deploy: Render free + MongoDB Atlas free)
  - License gate em todos os endpoints feature (X-License-Key + X-HWID)
  - Admin auth via JWT
  - Stripe Checkout para vendas automáticas
  - Discord webhook para notificações
- **Frontend React** (deploy: Render static)
  - `/` — app com gate de licença obrigatório
  - `/#admin` — painel admin (login + dashboard + key CRUD)
  - LicenseGate modal: ativar chave OU comprar (TRIAL grátis / PRO / 90d / LIFETIME)
- **Desktop `.exe`** (Tauri via GitHub Actions)
  - Aponta para o backend Render
  - Mesma experiência que web

## Licenças
| Tipo | Preço | Duração | Default PCs |
|------|-------|---------|-------------|
| TRIAL | Grátis | 7 dias | 1 |
| PRO | $9.99 | 30 dias | 3 |
| 90 DIAS | $19.99 | 90 dias | 3 |
| LIFETIME | $49.99 | ∞ | 5 |

## Endpoints
- Public: `/api/`, `/api/config/status`, `/api/pricing`, `/api/checkout/session`, `/api/checkout/status/{sid}`, `/api/webhook/stripe`
- Client (license-gated): `/api/license/validate`, `/api/optimize`, `/api/profile`, `/api/diagnose`, `/api/windows/tweaks`, `/api/windows/generate`, `/api/network/tweaks`, `/api/network/generate`, `/api/games`, `/api/games/{id}`
- Admin (JWT-gated): `/api/admin/login`, `/api/admin/me`, `/api/admin/dashboard`, `/api/admin/keys` (GET/POST/DELETE), `/api/admin/keys/{key}` (GET/DELETE), `/api/admin/keys/{key}/revoke`

## What's Implemented (2026-01)
- ✅ License system (4 tipos, max_pcs configurável, HWID tracking, revoke, expiry)
- ✅ Admin panel web (login, stats, generate, list, revoke, delete, detail modal com HWIDs)
- ✅ Stripe Checkout (TRIAL free auto-issue, paid via Stripe session)
- ✅ Polling de payment status + idempotência (license_key gerada 1x por session)
- ✅ Discord webhook (ativação, revogação, pagamento)
- ✅ Gate em todos os endpoints feature
- ✅ Frontend reescrito com axios interceptor para X-License-Key/X-HWID
- ✅ Render deployment config (`render.yaml`)
- ✅ Guia LICENSING.md com passos completos
- ✅ Tudo testado end-to-end via Playwright (gate → trial → app desbloqueada → admin login → dashboard)

## Backlog
- P1: Stripe webhook signature verification estrita
- P1: Heartbeat client → atualiza last_seen sem precisar de ações
- P2: Email automático com a chave ao cliente (SendGrid integration)
- P2: Stripe products fixos (price IDs) em vez de amount custom
- P2: Refresh tokens admin (atualmente JWT 7d)
- P2: HWID real via Tauri Rust command (lê MachineGuid registry)
- P2: Telegram/Discord support button no client app

## Como deployar
Ver `/app/LICENSING.md` — guia step-by-step.
