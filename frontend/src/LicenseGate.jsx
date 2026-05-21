import { useState, useEffect } from "react";
import { Key, Warning } from "@phosphor-icons/react";
import { api, saveLicenseKey, getOrCreateHWID } from "@/api";

export default function LicenseGate({ onUnlock }) {
  const [keyInput, setKeyInput] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { getOrCreateHWID(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto" style={{ background: "rgba(0,0,0,0.95)", backdropFilter: "blur(12px)" }} data-testid="license-gate">
      <div className="pf-card p-8 max-w-md w-full my-8" style={{ borderColor: "#007aff" }}>
        <div className="flex items-center gap-3 mb-5">
          <Key size={32} weight="fill" color="#007aff" />
          <div>
            <div className="pf-heading text-2xl">VX OTM — ACESSO</div>
            <div className="pf-label" style={{ color: "#007aff" }}>// LICENÇA NECESSÁRIA</div>
          </div>
        </div>

        <div className="pf-mono text-xs text-[#a0a0a0] mb-5 leading-relaxed">
          Introduz a tua <span className="text-white">License Key</span> para desbloquear a app. Não tens chave? Contacta o vendedor.
        </div>

        <div className="pf-label mb-2">LICENSE KEY</div>
        <input
          type="text"
          value={keyInput}
          onChange={(e) => setKeyInput(e.target.value.toUpperCase())}
          onKeyDown={(e) => e.key === "Enter" && activate()}
          placeholder="VXO-XXXX-XXXX-XXXX"
          className="pf-input mb-3 tracking-widest text-center"
          autoFocus
          data-testid="license-input"
        />
        {error && <div className="pf-mono text-sm text-[#ff3b30] mb-3 flex items-center gap-2"><Warning size={14} />{error}</div>}
        <button onClick={activate} disabled={submitting} className="pf-btn pf-btn-success w-full" data-testid="license-activate-btn">
          {submitting ? "A VALIDAR..." : "ATIVAR"}
        </button>
      </div>
    </div>
  );
}
