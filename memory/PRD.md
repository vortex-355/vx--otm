# PRD — VX OTM (Manual License Distribution)

## Status atual: Sistema 100% manual de licenças, sem Stripe/preços no cliente

## Mudanças nesta iteração (importante!)
- ❌ **Removido**: Stripe checkout do cliente, endpoints `/pricing`, `/checkout/*`, `/webhook/stripe`
- ❌ **Removido**: Tab "COMPRAR / TRIAL" do License Gate
- ✅ **Cliente**: apenas tem campo "ATIVAR CHAVE" — sem opções de compra
- ✅ **Admin**: gera chaves com inputs totalmente custom (label, duration_days, max_pcs, price_usd, notes)
- ✅ **Presets rápidos**: 4 botões (TRIAL/PRO/90 DIAS/LIFETIME) preenchem inputs mas tudo é editável
- ✅ **Nova stat**: revenue_usd (soma de price_usd de todas as keys geradas)
- ✅ **Tabela admin**: nova coluna PREÇO ($)

## Como funciona o fluxo de vendas (manual)
1. Tu vendes a chave via Discord / WhatsApp / Instagram / etc.
2. Cobras como quiseres (transferência bancária, MB Way, PayPal, crypto, etc.)
3. Vais a `/#admin` → "GERAR" → defines label/dias/PCs/preço/notas → recebes a chave
4. Envias a chave ao cliente
5. Cliente cola em "ATIVAR CHAVE" → app desbloqueia
6. Tu vês as ativações em real-time no dashboard

## Modelo de dados de licença
```json
{
  "key": "VXO-XXXX-XXXX-XXXX",
  "label": "CUSTOM 45D",          // display string
  "duration_days": 45,             // null = lifetime
  "max_pcs": 2,
  "price_usd": 15.50,              // tracking de receita
  "notes": "Discord: user#1234",
  "expires_at": "...",             // calculado automaticamente
  "activations": [{ hwid, first_seen, last_seen, ip }],
  "revoked": false
}
```

## Endpoints
- **Client (license-gated)**: `/api/license/validate`, `/api/optimize`, `/api/profile`, `/api/diagnose`, `/api/windows/*`, `/api/network/*`, `/api/games/*`
- **Admin (JWT-gated)**: `/api/admin/login`, `/api/admin/me`, `/api/admin/dashboard`, `/api/admin/keys` (GET/POST), `/api/admin/keys/{key}` (GET/DELETE), `/api/admin/keys/{key}/revoke`
- **Removed**: `/api/pricing`, `/api/checkout/*`, `/api/webhook/stripe`

## What's Implemented
- ✅ License system (custom duration/PCs/price/label, HWID tracking, revoke, expiry)
- ✅ Admin panel web (login JWT, dashboard com stats + revenue, generate, list, revoke, delete, detail modal com HWIDs)
- ✅ Cliente ULTRA-simples: só "ATIVAR CHAVE"
- ✅ Discord webhook (ativação, revogação)
- ✅ Gate em todos os endpoints feature
- ✅ Render deployment config + LICENSING.md guide
- ✅ Lint 100% verde (Python + JS)

## Backlog (P1/P2)
- P1: HWID real via Tauri Rust (lê MachineGuid registry)
- P1: Heartbeat endpoint (refresh last_seen sem ações)
- P2: Bulk export CSV das keys
- P2: Bulk generate (gerar 10 keys de uma vez)
- P2: Email/Discord DM automático ao gerar (envia a key)
- P2: Multi-admin com bcrypt
- P2: 2FA no admin login
