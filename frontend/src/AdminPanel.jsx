import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Lock, SignOut, Key, Plus, Trash, Prohibit, ChartBar, Users, ClockCounterClockwise } from "@phosphor-icons/react";
import { api, saveAdminToken, getAdminToken, clearAdminToken } from "@/api";

function LoginForm({ onSuccess }) {
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const submit = async (e) => {
    e?.preventDefault();
    setLoading(true); setErr("");
    try {
      const { data } = await api.post("/admin/login", { username: u, password: p });
      saveAdminToken(data.token);
      onSuccess();
    } catch (e) { setErr(e.response?.data?.detail || "Falha no login."); }
    finally { setLoading(false); }
  };
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <form onSubmit={submit} className="pf-card p-8 max-w-sm w-full" data-testid="admin-login-form">
        <Lock size={40} weight="fill" color="#ff3b30" className="mx-auto mb-4" />
        <div className="pf-heading text-2xl text-center mb-1">ADMIN</div>
        <div className="pf-label text-center mb-6" style={{ color: "#ff3b30" }}>// AREA RESTRITA</div>
        <div className="pf-label mb-2">USERNAME</div>
        <input value={u} onChange={(e) => setU(e.target.value)} className="pf-input mb-3" autoFocus data-testid="admin-username" />
        <div className="pf-label mb-2">PASSWORD</div>
        <input type="password" value={p} onChange={(e) => setP(e.target.value)} className="pf-input mb-4" data-testid="admin-password" />
        {err && <div className="pf-mono text-sm text-[#ff3b30] mb-3">{err}</div>}
        <button type="submit" disabled={loading} className="pf-btn pf-btn-primary w-full" data-testid="admin-login-btn">{loading ? "..." : "ENTRAR"}</button>
      </form>
    </div>
  );
}

function StatCard({ label, value, color }) {
  return (
    <div className="pf-card p-4">
      <div className="pf-label" style={{ color }}>{label}</div>
      <div className="pf-heading text-3xl mt-1" style={{ color }}>{value}</div>
    </div>
  );
}

function GenerateKeyDialog({ onClose, onGenerated }) {
  const [type, setType] = useState("trial");
  const [maxPcs, setMaxPcs] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const submit = async () => {
    setLoading(true);
    try {
      const payload = { type, notes };
      if (maxPcs) payload.max_pcs = parseInt(maxPcs);
      const { data } = await api.post("/admin/keys/generate", payload);
      onGenerated(data);
      onClose();
    } catch (e) { alert(e.response?.data?.detail || "Falha"); }
    finally { setLoading(false); }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.85)" }} data-testid="gen-dialog">
      <div className="pf-card p-6 max-w-md w-full">
        <div className="pf-heading text-xl mb-4">GERAR NOVA CHAVE</div>
        <div className="pf-label mb-2">TIPO</div>
        <select value={type} onChange={(e) => setType(e.target.value)} className="pf-input mb-3" data-testid="gen-type">
          <option value="trial">TRIAL (7 dias, 1 PC)</option>
          <option value="pro">PRO (30 dias, 3 PCs)</option>
          <option value="ninety">90 DIAS (3 PCs)</option>
          <option value="lifetime">LIFETIME (5 PCs)</option>
        </select>
        <div className="pf-label mb-2">MAX PCs (vazio = default)</div>
        <input type="number" value={maxPcs} onChange={(e) => setMaxPcs(e.target.value)} className="pf-input mb-3" placeholder="Default por tipo" data-testid="gen-maxpcs" />
        <div className="pf-label mb-2">NOTAS</div>
        <input value={notes} onChange={(e) => setNotes(e.target.value)} className="pf-input mb-4" placeholder="Cliente / contexto" data-testid="gen-notes" />
        <div className="flex gap-2">
          <button onClick={onClose} className="pf-btn pf-btn-ghost flex-1">CANCELAR</button>
          <button onClick={submit} disabled={loading} className="pf-btn pf-btn-success flex-1" data-testid="gen-confirm">{loading ? "..." : "GERAR"}</button>
        </div>
      </div>
    </div>
  );
}

function KeyDetailModal({ k, onClose, onRefresh }) {
  const revoke = async () => {
    if (!window.confirm(`Revogar a chave ${k.key}?`)) return;
    await api.post(`/admin/keys/${k.key}/revoke`); onRefresh(); onClose();
  };
  const del = async () => {
    if (!window.confirm(`APAGAR permanentemente ${k.key}?`)) return;
    await api.delete(`/admin/keys/${k.key}`); onRefresh(); onClose();
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto" style={{ background: "rgba(0,0,0,0.85)" }} data-testid="key-detail-modal">
      <div className="pf-card p-6 max-w-2xl w-full my-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="pf-mono text-xl text-[#00ff66]">{k.key}</div>
            <div className="pf-label text-[#a0a0a0] mt-1">{k.type?.toUpperCase()} • {k.max_pcs} PC(s)</div>
          </div>
          <button onClick={onClose} className="pf-label text-[#666] hover:text-white">FECHAR ✕</button>
        </div>
        <div className="grid grid-cols-2 gap-3 mb-4 text-xs pf-mono">
          <div><span className="text-[#666]">CRIADA: </span>{k.created_at?.slice(0, 19).replace("T", " ")}</div>
          <div><span className="text-[#666]">EXPIRA: </span>{k.expires_at ? k.expires_at.slice(0, 10) : "NUNCA"}</div>
          <div><span className="text-[#666]">REVOGADA: </span>{k.revoked ? "SIM" : "NÃO"}</div>
          <div><span className="text-[#666]">ATIVAÇÕES: </span>{k.activations?.length || 0} / {k.max_pcs}</div>
        </div>
        {k.notes && <div className="pf-mono text-xs text-[#a0a0a0] mb-4">Notas: {k.notes}</div>}
        {k.activations?.length > 0 && (
          <div className="mb-4">
            <div className="pf-label mb-2">HWIDs ATIVADOS</div>
            <div className="pf-card p-3 max-h-48 overflow-y-auto">
              {k.activations.map((a, i) => (
                <div key={`${a.hwid}-${i}`} className="pf-mono text-[10px] text-[#a0a0a0] py-1 border-b border-[#1a1a1a] last:border-0">
                  <div>{a.hwid}</div>
                  <div className="text-[#666]">Último uso: {a.last_seen?.slice(0, 19).replace("T", " ")}</div>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="flex gap-2">
          {!k.revoked && (
            <button onClick={revoke} className="pf-btn pf-btn-ghost flex-1 flex items-center justify-center gap-2" style={{ borderColor: "#ffaa00", color: "#ffaa00" }} data-testid="detail-revoke-btn">
              <Prohibit size={14} /> REVOGAR
            </button>
          )}
          <button onClick={del} className="pf-btn pf-btn-ghost flex-1 flex items-center justify-center gap-2" style={{ borderColor: "#ff3b30", color: "#ff3b30" }} data-testid="detail-delete-btn">
            <Trash size={14} /> APAGAR
          </button>
        </div>
      </div>
    </div>
  );
}

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [keys, setKeys] = useState([]);
  const [showGen, setShowGen] = useState(false);
  const [genResult, setGenResult] = useState(null);
  const [detailKey, setDetailKey] = useState(null);

  const refresh = async () => {
    const [s, k] = await Promise.all([
      api.get("/admin/dashboard").then((r) => r.data),
      api.get("/admin/keys?limit=200").then((r) => r.data.keys),
    ]);
    setStats(s); setKeys(k);
  };
  useEffect(() => { refresh(); }, []);

  const logout = () => { clearAdminToken(); window.location.reload(); };

  const tierColor = { trial: "#a0a0a0", pro: "#007aff", ninety: "#ffaa00", lifetime: "#00ff66" };

  if (!stats) return <div className="min-h-screen flex items-center justify-center pf-mono text-[#a0a0a0]">A carregar...</div>;

  return (
    <div className="min-h-screen p-6 max-w-6xl mx-auto" data-testid="admin-dashboard">
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="pf-heading text-3xl">ADMIN PANEL</div>
          <div className="pf-label" style={{ color: "#ff3b30" }}>// VX OTM CONTROL</div>
        </div>
        <button onClick={logout} className="pf-btn pf-btn-ghost flex items-center gap-2" data-testid="admin-logout">
          <SignOut size={14} /> SAIR
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard label="TOTAL" value={stats.total} color="#fff" />
        <StatCard label="ATIVAS" value={stats.active} color="#00ff66" />
        <StatCard label="EXPIRADAS" value={stats.expired} color="#ffaa00" />
        <StatCard label="REVOGADAS" value={stats.revoked} color="#ff3b30" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="pf-card p-4">
          <div className="pf-label mb-3 flex items-center gap-2"><ChartBar size={14} /> POR TIPO</div>
          {Object.entries(stats.by_type || {}).map(([t, n]) => (
            <div key={t} className="flex items-center justify-between py-1">
              <span className="pf-mono text-xs" style={{ color: tierColor[t] || "#fff" }}>{t.toUpperCase()}</span>
              <span className="pf-heading text-lg">{n}</span>
            </div>
          ))}
        </div>
        <div className="pf-card p-4">
          <div className="pf-label mb-3 flex items-center gap-2"><ClockCounterClockwise size={14} /> ATIVAÇÕES RECENTES</div>
          <div className="space-y-1 max-h-32 overflow-y-auto">
            {stats.recent_activations?.length === 0 && <div className="pf-mono text-xs text-[#666]">Sem ativações ainda.</div>}
            {stats.recent_activations?.map((r, i) => (
              <div key={`${r.key}-${r.hwid}-${i}`} className="pf-mono text-[10px] flex items-center justify-between">
                <span className="text-[#a0a0a0]">{r.key} <span style={{ color: tierColor[r.type] }}>[{r.type}]</span></span>
                <span className="text-[#666]">{r.last_seen?.slice(11, 19)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between mb-3">
        <div className="pf-heading text-xl flex items-center gap-2"><Key size={20} /> CHAVES ({keys.length})</div>
        <button onClick={() => setShowGen(true)} className="pf-btn pf-btn-success flex items-center gap-2" data-testid="open-gen-dialog">
          <Plus size={14} /> GERAR
        </button>
      </div>

      <div className="pf-card overflow-x-auto" data-testid="keys-table">
        <table className="pf-table">
          <thead><tr><th>KEY</th><th>TIPO</th><th>PCs</th><th>EXPIRA</th><th>STATUS</th><th>NOTAS</th></tr></thead>
          <tbody>
            {keys.map((k) => {
              const expired = k.expires_at && new Date(k.expires_at) < new Date();
              return (
                <tr key={k.key} onClick={() => setDetailKey(k)} className="cursor-pointer hover:bg-[#1a1a1a]" data-testid={`row-${k.key}`}>
                  <td className="text-[#00ff66] pf-mono">{k.key}</td>
                  <td style={{ color: tierColor[k.type] }}>{k.type?.toUpperCase()}</td>
                  <td>{k.activations?.length || 0}/{k.max_pcs}</td>
                  <td className="text-[#a0a0a0]">{k.expires_at ? k.expires_at.slice(0, 10) : "NUNCA"}</td>
                  <td>{k.revoked ? <span className="text-[#ff3b30]">REVOGADA</span> : expired ? <span className="text-[#ffaa00]">EXPIRADA</span> : <span className="text-[#00ff66]">ATIVA</span>}</td>
                  <td className="text-[#666] text-[10px]">{k.notes || "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {showGen && <GenerateKeyDialog onClose={() => setShowGen(false)} onGenerated={(k) => { setGenResult(k); refresh(); }} />}

      {genResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.9)" }} data-testid="gen-result-modal">
          <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="pf-card p-8 max-w-md w-full" style={{ borderColor: "#00ff66" }}>
            <div className="pf-heading text-xl text-center mb-3">CHAVE GERADA ✓</div>
            <div className="pf-card p-4 text-center mb-4" style={{ background: "#000" }}>
              <div className="pf-mono text-xl text-[#00ff66] tracking-widest">{genResult.key}</div>
            </div>
            <div className="pf-mono text-xs text-[#a0a0a0] text-center mb-4">{genResult.type?.toUpperCase()} • {genResult.max_pcs} PC(s) • {genResult.expires_at ? `Expira ${genResult.expires_at.slice(0, 10)}` : "LIFETIME"}</div>
            <button onClick={() => setGenResult(null)} className="pf-btn pf-btn-success w-full">FECHAR</button>
          </motion.div>
        </div>
      )}

      {detailKey && <KeyDetailModal k={detailKey} onClose={() => setDetailKey(null)} onRefresh={refresh} />}
    </div>
  );
}

export default function AdminPanel() {
  const [authed, setAuthed] = useState(!!getAdminToken());
  if (!authed) return <LoginForm onSuccess={() => setAuthed(true)} />;
  return <Dashboard />;
}
