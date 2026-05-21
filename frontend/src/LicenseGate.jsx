import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Key, ShoppingCart, ArrowRight, CheckCircle, Warning } from "@phosphor-icons/react";
import { api, saveLicenseKey, getOrCreateHWID } from "@/api";

export default function LicenseGate({ onUnlock }) {
  const [tab, setTab] = useState("activate"); // activate | buy
  const [keyInput, setKeyInput] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [packages, setPackages] = useState(null);
  const [checkoutLoading, setCheckoutLoading] = useState("");
  const [polling, setPolling] = useState(false);
  const [issuedKey, setIssuedKey] = useState("");

  useEffect(() => {
    getOrCreateHWID();
    api.get("/pricing").then((r) => setPackages(r.data.packages));
    // Check if returning from Stripe
    const params = new URLSearchParams(window.location.search);
    const sid = params.get("session_id");
    if (sid) pollStatus(sid);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activate = async () => {
    if (keyInput.trim().length < 10) { setError("Chave inválida."); return; }
    setSubmitting(true); setError("");
    try {
      saveLicenseKey(keyInput.trim());
      await api.post("/license/validate");
      onUnlock();
    } catch (e) {
      setError(e.response?.data?.detail || "Falha na validação.");
    } finally { setSubmitting(false); }
  };

  const buy = async (pkgId) => {
    setCheckoutLoading(pkgId); setError("");
    try {
      const { data } = await api.post("/checkout/session", {
        package_id: pkgId, origin_url: window.location.origin,
      });
      if (data.free && data.license_key) {
        // Trial — auto-activate
        setIssuedKey(data.license_key);
        saveLicenseKey(data.license_key);
        return;
      }
      if (data.url) window.location.href = data.url;
    } catch (e) {
      setError(e.response?.data?.detail || "Falha no checkout.");
    } finally { setCheckoutLoading(""); }
  };

  const pollStatus = async (sid, attempts = 0) => {
    if (attempts >= 10) { setError("Timeout a verificar pagamento."); setPolling(false); return; }
    setPolling(true);
    try {
      const { data } = await api.get(`/checkout/status/${sid}`);
      if (data.payment_status === "paid" && data.license_key) {
        setIssuedKey(data.license_key);
        saveLicenseKey(data.license_key);
        setPolling(false);
        // Clean URL
        window.history.replaceState({}, "", window.location.pathname);
        return;
      }
      if (data.status === "expired") { setError("Sessão expirou."); setPolling(false); return; }
      setTimeout(() => pollStatus(sid, attempts + 1), 2500);
    } catch (e) { setError("Erro a verificar pagamento."); setPolling(false); }
  };

  const tierColor = { trial: "#a0a0a0", pro: "#007aff", ninety: "#ffaa00", lifetime: "#00ff66" };

  if (issuedKey) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.95)", backdropFilter: "blur(12px)" }}>
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="pf-card p-8 max-w-lg w-full" style={{ borderColor: "#00ff66" }} data-testid="key-issued-modal">
          <CheckCircle size={48} weight="fill" color="#00ff66" className="mx-auto mb-4" />
          <div className="pf-heading text-2xl text-center mb-3">CHAVE GERADA</div>
          <div className="pf-mono text-xs text-[#a0a0a0] text-center mb-4">Guarda esta chave em local seguro. Vais precisar dela em qualquer outro PC.</div>
          <div className="pf-card p-4 mb-5 text-center" style={{ background: "#000" }}>
            <div className="pf-mono text-2xl text-[#00ff66] tracking-widest" data-testid="issued-key-value">{issuedKey}</div>
          </div>
          <button onClick={() => onUnlock()} className="pf-btn pf-btn-success w-full" data-testid="enter-app-btn">
            ENTRAR NA APP →
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto" style={{ background: "rgba(0,0,0,0.95)", backdropFilter: "blur(12px)" }} data-testid="license-gate">
      <div className="pf-card p-8 max-w-2xl w-full my-8" style={{ borderColor: "#007aff" }}>
        <div className="flex items-center gap-3 mb-5">
          <Key size={32} weight="fill" color="#007aff" />
          <div>
            <div className="pf-heading text-2xl">VX OTM — ACESSO</div>
            <div className="pf-label" style={{ color: "#007aff" }}>// LICENÇA NECESSÁRIA</div>
          </div>
        </div>

        <div className="flex gap-2 mb-5 border-b border-[#2a2a2a]">
          <button onClick={() => setTab("activate")} className="pf-label py-3 px-4" style={{ color: tab === "activate" ? "#fff" : "#666", borderBottom: `2px solid ${tab === "activate" ? "#00ff66" : "transparent"}` }} data-testid="tab-activate">
            ATIVAR CHAVE
          </button>
          <button onClick={() => setTab("buy")} className="pf-label py-3 px-4" style={{ color: tab === "buy" ? "#fff" : "#666", borderBottom: `2px solid ${tab === "buy" ? "#00ff66" : "transparent"}` }} data-testid="tab-buy">
            COMPRAR / TRIAL
          </button>
        </div>

        {tab === "activate" && (
          <div data-testid="tab-content-activate">
            <div className="pf-label mb-2">LICENSE KEY</div>
            <input
              type="text" value={keyInput} onChange={(e) => setKeyInput(e.target.value.toUpperCase())}
              placeholder="VXO-XXXX-XXXX-XXXX"
              className="pf-input mb-3 tracking-widest text-center"
              data-testid="license-input"
            />
            {error && <div className="pf-mono text-sm text-[#ff3b30] mb-3 flex items-center gap-2"><Warning size={14} />{error}</div>}
            {polling && <div className="pf-mono text-sm text-[#ffaa00] mb-3">A verificar pagamento...</div>}
            <button onClick={activate} disabled={submitting} className="pf-btn pf-btn-success w-full" data-testid="license-activate-btn">
              {submitting ? "A VALIDAR..." : "ATIVAR"}
            </button>
            <div className="pf-mono text-[10px] text-[#666] mt-4 text-center">
              Não tens chave? <button onClick={() => setTab("buy")} className="text-[#007aff] underline">Vê preços ou pede TRIAL gratuita</button>
            </div>
          </div>
        )}

        {tab === "buy" && (
          <div className="space-y-3" data-testid="tab-content-buy">
            {error && <div className="pf-mono text-sm text-[#ff3b30] mb-3 flex items-center gap-2"><Warning size={14} />{error}</div>}
            {packages && Object.entries(packages).map(([id, p]) => (
              <div key={id} className="pf-card p-4 flex items-center justify-between" style={{ borderColor: tierColor[p.type] }} data-testid={`pkg-${id}`}>
                <div>
                  <div className="pf-heading text-lg" style={{ color: tierColor[p.type] }}>{p.label}</div>
                  <div className="pf-mono text-xs text-[#a0a0a0]">{p.max_pcs} PC{p.max_pcs > 1 ? "s" : ""} • {p.price === 0 ? "GRÁTIS" : `$${p.price} USD`}</div>
                </div>
                <button onClick={() => buy(id)} disabled={checkoutLoading === id} className="pf-btn pf-btn-primary text-xs py-2 px-4 flex items-center gap-2" data-testid={`buy-${id}`}>
                  {checkoutLoading === id ? "..." : (p.price === 0 ? <>OBTER <ArrowRight size={12} /></> : <><ShoppingCart size={12} /> COMPRAR</>)}
                </button>
              </div>
            ))}
            <div className="pf-mono text-[10px] text-[#666] mt-4 text-center">
              Pagamentos via Stripe. Após pagamento recebes a key automaticamente. Já tens key? <button onClick={() => setTab("activate")} className="text-[#007aff] underline">Ativar</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
