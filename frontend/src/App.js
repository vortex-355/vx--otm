import { useState, useEffect } from "react";
import "@/App.css";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import {
  UploadSimple, Cpu, GraphicsCard, Memory, Monitor, Lightning, Target,
  Sparkle, Download, Warning, CheckCircle, ArrowRight, GameController,
  Wrench, WifiHigh, Brain, ListChecks, House, MagicWand, Key,
} from "@phosphor-icons/react";
import LicenseGate from "@/LicenseGate";
import AdminPanel from "@/AdminPanel";
import { api as apiClient, API, getLicenseKey, clearLicense } from "@/api";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
// API + BACKEND_URL are reused from /api module above

const NAV = [
  { id: "home", label: "INÍCIO", icon: House },
  { id: "profiler", label: "1-CLICK AI", icon: MagicWand },
  { id: "fivem", label: "FIVEM", icon: Lightning },
  { id: "games", label: "JOGOS", icon: GameController },
  { id: "windows", label: "WINDOWS", icon: Wrench },
  { id: "network", label: "NETWORK", icon: WifiHigh },
  { id: "diagnose", label: "AI DIAGNOSE", icon: Brain },
];

const PRESETS = [
  { id: "low_end", title: "LOW-END PC", tag: "Para PCs fracos", desc: "Maximiza FPS em GPUs antigas.", icon: Lightning, color: "#007aff" },
  { id: "competitive", title: "COMPETITIVE", tag: "Max FPS / Min Input Lag", desc: "Otimizado para combate.", icon: Target, color: "#00ff66" },
];

// ============ SHARED COMPONENTS ============
function Sidebar({ active, setActive }) {
  return (
    <aside className="hidden md:flex flex-col border-r border-[#2a2a2a] bg-[#080808] w-56 shrink-0" data-testid="sidebar">
      <div className="p-5 border-b border-[#2a2a2a] flex items-center gap-3">
        <div className="w-8 h-8 bg-[#007aff] flex items-center justify-center">
          <Lightning size={20} weight="fill" color="#fff" />
        </div>
        <div>
          <div className="pf-heading text-lg leading-none">VX</div>
          <div className="pf-heading text-lg leading-none" style={{ color: "#00ff66" }}>OTM</div>
        </div>
      </div>
      <nav className="flex-1 py-4">
        {NAV.map((n) => {
          const Icon = n.icon;
          const isActive = active === n.id;
          return (
            <button
              key={n.id}
              onClick={() => setActive(n.id)}
              data-testid={`nav-${n.id}`}
              className="w-full flex items-center gap-3 px-5 py-3 transition-all text-left"
              style={{
                background: isActive ? "#121212" : "transparent",
                borderLeft: `3px solid ${isActive ? "#007aff" : "transparent"}`,
                color: isActive ? "#fff" : "#a0a0a0",
              }}
            >
              <Icon size={18} weight={isActive ? "fill" : "regular"} />
              <span className="pf-label" style={{ color: isActive ? "#fff" : "#a0a0a0", fontSize: 11 }}>{n.label}</span>
            </button>
          );
        })}
      </nav>
      <div className="p-4 border-t border-[#2a2a2a] pf-label text-[#666]" style={{ fontSize: 9 }}>
        v1.0 — ONLINE
      </div>
    </aside>
  );
}

function MobileNav({ active, setActive }) {
  return (
    <div className="md:hidden border-b border-[#2a2a2a] bg-[#080808] flex overflow-x-auto" data-testid="mobile-nav">
      {NAV.map((n) => (
        <button
          key={n.id}
          onClick={() => setActive(n.id)}
          data-testid={`mobile-nav-${n.id}`}
          className="px-4 py-3 pf-label whitespace-nowrap"
          style={{
            color: active === n.id ? "#00ff66" : "#a0a0a0",
            borderBottom: `2px solid ${active === n.id ? "#00ff66" : "transparent"}`,
            fontSize: 10,
          }}
        >
          {n.label}
        </button>
      ))}
    </div>
  );
}

function SectionTitle({ num, title, sub }) {
  return (
    <div className="mb-6">
      <div className="flex items-baseline gap-3">
        <span className="pf-heading text-4xl text-[#007aff]">{num}</span>
        <h2 className="pf-heading text-2xl md:text-3xl">{title}</h2>
      </div>
      {sub && <div className="pf-mono text-xs text-[#a0a0a0] mt-2">{sub}</div>}
    </div>
  );
}

function downloadText(content, filename) {
  const blob = new Blob([content], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

// ============ HOME ============
function HomeView({ setActive }) {
  const cards = [
    { id: "profiler", title: "1-CLICK AI", desc: "Descreve o teu PC em texto livre → IA escolhe tudo por ti.", color: "#ff00aa", icon: MagicWand },
    { id: "fivem", title: "FIVEM", desc: "Otimiza citizen.cfg / settings.xml.", color: "#007aff", icon: Lightning },
    { id: "games", title: "JOGOS", desc: "Configs para CS2, Valorant, Fortnite, Apex, COD, LoL, Minecraft.", color: "#00ff66", icon: GameController },
    { id: "windows", title: "WINDOWS", desc: "Desativa Game Bar, telemetria, bloatware. Gera .ps1 pronto a correr.", color: "#ff3b30", icon: Wrench },
    { id: "network", title: "NETWORK", desc: "DNS Cloudflare, anti-Nagle, throttling off.", color: "#ffaa00", icon: WifiHigh },
    { id: "diagnose", title: "AI DIAGNOSE", desc: "Descreve sintomas → diagnóstico Claude Sonnet 4.5.", color: "#a855f7", icon: Brain },
  ];
  return (
    <div data-testid="home-view">
      <section className="relative overflow-hidden border-b border-[#2a2a2a] mb-10">
        <div className="absolute inset-0" style={{
          backgroundImage: "linear-gradient(to bottom, rgba(0,0,0,0.55), rgba(5,5,5,0.95)), url('https://static.prod-images.emergentagent.com/jobs/4470e881-c075-436f-ae7d-5544692bf059/images/8b44a92bac81423a0e199ad68970a06947b9fc8e1b904d6acd45de58ed3fa019.png')",
          backgroundSize: "cover", backgroundPosition: "center",
        }} />
        <div className="relative px-6 py-16 md:py-24 max-w-5xl">
          <div className="pf-label mb-4" style={{ color: "#00ff66" }}>// CONTROL CENTER</div>
          <h1 className="pf-heading text-5xl sm:text-7xl leading-[0.9] mb-5">
            AFINA O TEU<br />
            <span style={{ color: "#007aff" }}>PC</span> ATÉ AO<br />
            ÚLTIMO <span style={{ color: "#00ff66" }}>FPS</span>.
          </h1>
          <p className="pf-mono text-sm md:text-base text-[#a0a0a0] max-w-xl">
            Suite completa: configs de jogos, scripts Windows/PowerShell, network tuning e diagnóstico IA.
          </p>
        </div>
      </section>
      <div className="px-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 pb-10" data-testid="home-cards">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <button key={c.id} onClick={() => setActive(c.id)} className="pf-card p-6 text-left transition-all hover:border-white/40" data-testid={`home-card-${c.id}`}>
              <Icon size={32} weight="duotone" color={c.color} />
              <div className="pf-heading text-2xl mt-4 mb-1">{c.title}</div>
              <div className="pf-mono text-xs text-[#a0a0a0] leading-relaxed">{c.desc}</div>
              <div className="pf-label mt-4 flex items-center gap-2" style={{ color: c.color, fontSize: 10 }}>
                ABRIR <ArrowRight size={12} />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ============ FIVEM (existing flow, condensed) ============
function FiveMView() {
  const [file, setFile] = useState(null);
  const [preset, setPreset] = useState("competitive");
  const [useAI, setUseAI] = useState(false);
  const [hw, setHw] = useState({ cpu: "", gpu: "", ram: "", refresh_rate: "" });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const submit = async () => {
    if (!file) { setError("Carrega um ficheiro primeiro."); return; }
    setLoading(true); setError(""); setResult(null);
    try {
      const fd = new FormData();
      fd.append("file", file); fd.append("preset", preset);
      fd.append("use_ai", useAI ? "true" : "false");
      Object.entries(hw).forEach(([k, v]) => fd.append(k, v));
      const { data } = await axios.post(`${API}/optimize`, fd, { timeout: 60000 });
      setResult(data);
    } catch (e) { setError(e.response?.data?.detail || "Falha na otimização."); }
    finally { setLoading(false); }
  };

  return (
    <div className="px-6 py-8 max-w-5xl" data-testid="fivem-view">
      <SectionTitle num="01" title="FIVEM OPTIMIZER" sub="Upload citizen.cfg / settings.xml / GTAVConfig.xml" />

      <label className="pf-drop p-8 text-center block cursor-pointer mb-6" data-testid="fivem-upload">
        <input type="file" accept=".cfg,.xml,.txt" className="hidden" onChange={(e) => { setFile(e.target.files?.[0]); setResult(null); }} data-testid="fivem-upload-input" />
        <UploadSimple size={40} weight="duotone" color="#007aff" className="mx-auto mb-3" />
        <div className="pf-heading text-xl">{file ? file.name : "ARRASTA O FICHEIRO"}</div>
        <div className="pf-mono text-xs text-[#a0a0a0] mt-1">citizen.cfg • settings.xml • GTAVConfig.xml</div>
      </label>

      <div className="pf-card p-5 grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { k: "cpu", label: "CPU", icon: Cpu, placeholder: "Ryzen 5 5600" },
          { k: "gpu", label: "GPU", icon: GraphicsCard, placeholder: "RTX 3060" },
          { k: "ram", label: "RAM (GB)", icon: Memory, placeholder: "16" },
          { k: "refresh_rate", label: "REFRESH", icon: Monitor, placeholder: "144" },
        ].map((f) => {
          const Icon = f.icon;
          return (
            <div key={f.k}>
              <div className="pf-label mb-2 flex items-center gap-2"><Icon size={12} />{f.label}</div>
              <input className="pf-input" value={hw[f.k]} onChange={(e) => setHw({ ...hw, [f.k]: e.target.value })} placeholder={f.placeholder} data-testid={`fivem-hw-${f.k}`} />
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {PRESETS.map((p) => {
          const Icon = p.icon;
          return (
            <button key={p.id} onClick={() => setPreset(p.id)} className={`pf-preset p-5 text-left ${preset === p.id ? "active" : ""}`} data-testid={`fivem-preset-${p.id}`}>
              <Icon size={24} weight="duotone" color={p.color} />
              <div className="pf-heading text-xl mt-2">{p.title}</div>
              <div className="pf-label" style={{ color: p.color, fontSize: 10 }}>{p.tag}</div>
              <div className="pf-mono text-xs text-[#a0a0a0] mt-2">{p.desc}</div>
            </button>
          );
        })}
      </div>

      <div className="pf-card p-5 flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Sparkle size={24} weight="duotone" color="#007aff" />
          <div>
            <div className="pf-heading text-lg">ANÁLISE IA (Claude Sonnet 4.5)</div>
            <div className="pf-mono text-xs text-[#a0a0a0]">Recomendações personalizadas ao hardware.</div>
          </div>
        </div>
        <div className={`pf-switch ${useAI ? "on" : ""}`} onClick={() => setUseAI(!useAI)} data-testid="fivem-ai-toggle">
          <div className="pf-switch-knob" />
        </div>
      </div>

      {error && <div className="pf-card p-3 mb-4" style={{ borderColor: "#ff3b30" }}><span className="pf-mono text-sm text-[#ff3b30]">{error}</span></div>}

      <button onClick={submit} disabled={loading} className="pf-btn pf-btn-primary w-full flex items-center justify-center gap-3" data-testid="fivem-optimize-btn">
        <Lightning size={18} weight="fill" />
        {loading ? "A OTIMIZAR..." : "EXECUTAR OTIMIZAÇÃO"}
      </button>

      <AnimatePresence>
        {result && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-8" data-testid="fivem-results">
            <div className="pf-card p-4 mb-4 flex items-center gap-3">
              <CheckCircle size={20} weight="fill" color="#00ff66" />
              <span className="pf-mono text-sm">{result.summary}</span>
            </div>
            <div className="pf-card overflow-x-auto mb-4">
              <table className="pf-table">
                <thead><tr><th>#</th><th>SETTING</th><th>BEFORE</th><th></th><th>AFTER</th><th>CAT</th><th>RAZÃO</th></tr></thead>
                <tbody>
                  {result.tweaks.map((t, i) => (
                    <tr key={`${t.setting}-${i}`}>
                      <td className="text-[#666]">{String(i + 1).padStart(2, "0")}</td>
                      <td>{t.setting}</td>
                      <td className="pf-before">{t.before || "—"}</td>
                      <td><ArrowRight size={12} color="#666" /></td>
                      <td className="pf-after">{t.after}</td>
                      <td className="text-[#a0a0a0]" style={{ fontSize: 10 }}>{t.category.toUpperCase()}</td>
                      <td className="text-[#a0a0a0]">{t.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button className="pf-btn pf-btn-success w-full flex items-center justify-center gap-3" onClick={() => downloadText(result.optimized_content, `precision-fix.${result.file_type === "citizen_cfg" ? "cfg" : "xml"}`)} data-testid="fivem-download-btn">
              <Download size={18} weight="bold" /> DOWNLOAD CONFIG OTIMIZADA
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ============ KEY SETUP MODAL ============
function KeySetupModal({ onDone }) {
  const [key, setKey] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    if (key.trim().length < 10) { setError("Chave inválida."); return; }
    setSubmitting(true); setError("");
    try {
      await axios.post(`${API}/config/key`, { key: key.trim() });
      onDone();
    } catch (e) {
      setError(e.response?.data?.detail || "Falha a gravar chave.");
    } finally { setSubmitting(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.92)", backdropFilter: "blur(12px)" }} data-testid="key-modal">
      <div className="pf-card p-8 max-w-lg w-full" style={{ borderColor: "#00ff66" }}>
        <div className="flex items-center gap-3 mb-5">
          <Key size={32} weight="fill" color="#00ff66" />
          <div>
            <div className="pf-heading text-2xl">CONFIGURAÇÃO INICIAL</div>
            <div className="pf-label" style={{ color: "#00ff66" }}>// CHAVE NECESSÁRIA PARA AI</div>
          </div>
        </div>
        <div className="pf-mono text-sm text-[#a0a0a0] mb-5 leading-relaxed">
          O VX OTM precisa de uma <span className="text-white">Emergent LLM Key</span> para usar os módulos AI (1-Click Profiler + AI Diagnose). Os outros módulos funcionam sem chave.
        </div>
        <div className="pf-card p-3 mb-5" style={{ borderColor: "#ffaa00" }}>
          <div className="pf-mono text-xs text-[#ffaa00] leading-relaxed">
            ⚠️ <span className="text-white">ATENÇÃO:</span> a chave é gravada localmente em <span className="pf-mono text-[#00ff66]">%APPDATA%\VX OTM\config.json</span> e <span className="text-white">não pode ser alterada</span> depois de definida. Tem a certeza antes de submeter.
          </div>
        </div>
        <div className="pf-label mb-2">EMERGENT LLM KEY</div>
        <input
          type="password"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder="sk-emergent-..."
          className="pf-input mb-4"
          data-testid="key-modal-input"
        />
        {error && <div className="pf-mono text-sm text-[#ff3b30] mb-3">{error}</div>}
        <button onClick={save} disabled={submitting} className="pf-btn pf-btn-success w-full flex items-center justify-center gap-3" data-testid="key-modal-save">
          <CheckCircle size={18} weight="fill" /> {submitting ? "A GRAVAR..." : "GRAVAR E ARRANCAR"}
        </button>
        <div className="pf-mono text-[10px] text-[#666] mt-4 leading-relaxed">
          A chave é gerada no painel Emergent → Profile → Universal Key. Para suporte, contacta o admin.
        </div>
      </div>
    </div>
  );
}

// ============ PROFILER (1-CLICK AI) ============
function ProfilerView({ goTo }) {
  const [desc, setDesc] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [winLabels, setWinLabels] = useState({});
  const [netLabels, setNetLabels] = useState({});
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    axios.get(`${API}/windows/tweaks`).then((r) => {
      const map = {};
      r.data.tweaks.forEach((t) => { map[t.id] = t.label; });
      setWinLabels(map);
    });
    axios.get(`${API}/network/tweaks`).then((r) => {
      const map = {};
      r.data.tweaks.forEach((t) => { map[t.id] = t.label; });
      setNetLabels(map);
    });
  }, []);

  const run = async () => {
    if (desc.length < 15) { setError("Descreve melhor o teu PC e uso (mínimo 15 chars)."); return; }
    setLoading(true); setError(""); setResult(null);
    try {
      const { data } = await axios.post(`${API}/profile`, { description: desc }, { timeout: 90000 });
      setResult(data);
    } catch (e) { setError("Falha no profiler IA."); }
    finally { setLoading(false); }
  };

  const downloadFullPack = async () => {
    if (!result) return;
    setDownloading(true);
    try {
      const reqs = [];
      if (result.windows_tweak_ids?.length) {
        reqs.push(axios.post(`${API}/windows/generate`, { tweak_ids: result.windows_tweak_ids }));
      }
      if (result.network_tweak_ids?.length) {
        reqs.push(axios.post(`${API}/network/generate`, { tweak_ids: result.network_tweak_ids }));
      }
      const responses = await Promise.all(reqs);
      responses.forEach((r) => downloadText(r.data.script, r.data.filename));
    } catch (e) { setError("Falha a gerar scripts."); }
    finally { setDownloading(false); }
  };

  const tierColor = { low: "#ff3b30", mid: "#ffaa00", high: "#00ff66" };

  return (
    <div className="px-6 py-8 max-w-4xl" data-testid="profiler-view">
      <SectionTitle num="00" title="1-CLICK AI OPTIMIZER" sub="Descreve o teu PC e uso em texto livre. A IA escolhe preset + Windows tweaks + Network tweaks automaticamente." />

      <div className="pf-card p-5 mb-4">
        <div className="pf-label mb-2">DESCRIÇÃO DO TEU PC + USO</div>
        <textarea
          value={desc} onChange={(e) => setDesc(e.target.value)}
          placeholder="Ex: Tenho um portátil Acer Nitro 5 com Ryzen 5 4600H, GTX 1650 e 16GB RAM. Jogo CS2, Valorant e FiveM. Quero o máximo de FPS e não me importo de perder qualidade gráfica."
          className="pf-input w-full" rows={5} data-testid="profiler-desc"
        />
      </div>

      {error && <div className="pf-card p-3 mb-4" style={{ borderColor: "#ff3b30" }}><span className="pf-mono text-sm text-[#ff3b30]">{error}</span></div>}

      <button onClick={run} disabled={loading} className="pf-btn pf-btn-primary w-full flex items-center justify-center gap-3" data-testid="profiler-run-btn">
        <MagicWand size={18} weight="fill" /> {loading ? "A ANALISAR..." : "ANALISAR E RECOMENDAR"}
      </button>

      <AnimatePresence>
        {result && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-6 space-y-4" data-testid="profiler-result">
            <div className="pf-card p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="pf-label" style={{ color: "#00ff66" }}>// RECOMENDAÇÃO IA</div>
                {result.detected_tier && (
                  <span className="pf-label" style={{ color: tierColor[result.detected_tier], fontSize: 10 }}>
                    TIER: {result.detected_tier.toUpperCase()}
                  </span>
                )}
              </div>
              <div className="pf-mono text-sm mb-4">{result.summary}</div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="pf-card p-3" style={{ borderColor: "#007aff" }}>
                  <div className="pf-label mb-1">PRESET FIVEM</div>
                  <div className="pf-heading text-xl">{result.preset?.replace("_", " ").toUpperCase()}</div>
                </div>
                <div className="pf-card p-3" style={{ borderColor: "#ff3b30" }}>
                  <div className="pf-label mb-1">WINDOWS TWEAKS</div>
                  <div className="pf-heading text-xl" style={{ color: "#ff3b30" }}>{result.windows_tweak_ids?.length || 0}</div>
                </div>
                <div className="pf-card p-3" style={{ borderColor: "#ffaa00" }}>
                  <div className="pf-label mb-1">NETWORK TWEAKS</div>
                  <div className="pf-heading text-xl" style={{ color: "#ffaa00" }}>{result.network_tweak_ids?.length || 0}</div>
                </div>
              </div>
            </div>

            {result.windows_tweak_ids?.length > 0 && (
              <div className="pf-card p-5">
                <div className="pf-label mb-3" style={{ color: "#ff3b30" }}>WINDOWS — A APLICAR</div>
                <ul className="space-y-1">
                  {result.windows_tweak_ids.map((id) => (
                    <li key={`w-${id}`} className="pf-mono text-xs text-[#a0a0a0] flex items-center gap-2">
                      <CheckCircle size={12} weight="fill" color="#00ff66" />{winLabels[id] || id}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {result.network_tweak_ids?.length > 0 && (
              <div className="pf-card p-5">
                <div className="pf-label mb-3" style={{ color: "#ffaa00" }}>NETWORK — A APLICAR</div>
                <ul className="space-y-1">
                  {result.network_tweak_ids.map((id) => (
                    <li key={`n-${id}`} className="pf-mono text-xs text-[#a0a0a0] flex items-center gap-2">
                      <CheckCircle size={12} weight="fill" color="#00ff66" />{netLabels[id] || id}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <button onClick={downloadFullPack} disabled={downloading} className="pf-btn pf-btn-success w-full flex items-center justify-center gap-3" data-testid="profiler-download-pack">
              <Download size={18} weight="bold" /> {downloading ? "A GERAR..." : "DESCARREGAR PACK COMPLETO (.PS1)"}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ============ TWEAK PICKER (Windows & Network) ============
function TweaksView({ kind, num, title, endpoint, generateEndpoint, color, testidPrefix }) {
  const [tweaks, setTweaks] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [loading, setLoading] = useState(false);
  const [generated, setGenerated] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    axios.get(`${API}${endpoint}`).then((r) => {
      setTweaks(r.data.tweaks);
      setSelected(new Set(r.data.tweaks.filter((t) => t.impact === "high").map((t) => t.id)));
    }).catch(() => setError("Falha a carregar tweaks."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint]);

  const toggle = (id) => {
    const s = new Set(selected); s.has(id) ? s.delete(id) : s.add(id); setSelected(s);
  };
  const selectAll = () => setSelected(new Set(tweaks.map((t) => t.id)));
  const clearAll = () => setSelected(new Set());

  const generate = async () => {
    if (selected.size === 0) { setError("Seleciona pelo menos 1 tweak."); return; }
    setLoading(true); setError(""); setGenerated(null);
    try {
      const { data } = await axios.post(`${API}${generateEndpoint}`, { tweak_ids: Array.from(selected) });
      setGenerated(data);
    } catch (e) { setError("Falha a gerar script."); }
    finally { setLoading(false); }
  };

  const impactColor = { high: "#00ff66", medium: "#ffaa00", low: "#a0a0a0" };

  return (
    <div className="px-6 py-8 max-w-5xl" data-testid={`${kind}-view`}>
      <SectionTitle num={num} title={title} sub="Seleciona tweaks → gera script .ps1 para correr no teu PC (Admin)." />

      <div className="flex gap-2 mb-5">
        <button onClick={selectAll} className="pf-btn pf-btn-ghost text-xs py-2 px-4" data-testid={`${testidPrefix}-select-all`}>SELECIONAR TUDO</button>
        <button onClick={clearAll} className="pf-btn pf-btn-ghost text-xs py-2 px-4" data-testid={`${testidPrefix}-clear-all`}>LIMPAR</button>
        <div className="ml-auto pf-label flex items-center" style={{ color }}>{selected.size}/{tweaks.length} SELECIONADOS</div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
        {tweaks.map((t) => {
          const isOn = selected.has(t.id);
          return (
            <label key={t.id} className={`pf-card p-4 cursor-pointer ${isOn ? "border-[#007aff]" : ""}`} data-testid={`${testidPrefix}-tweak-${t.id}`}>
              <div className="flex items-start gap-3">
                <input type="checkbox" checked={isOn} onChange={() => toggle(t.id)} className="mt-1 accent-[#007aff]" />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <div className="pf-heading text-base">{t.label}</div>
                    <span className="pf-label" style={{ color: impactColor[t.impact], fontSize: 9 }}>{t.impact.toUpperCase()}</span>
                  </div>
                  <div className="pf-mono text-xs text-[#a0a0a0] mt-1 leading-relaxed">{t.description}</div>
                </div>
              </div>
            </label>
          );
        })}
      </div>

      {error && <div className="pf-card p-3 mb-4" style={{ borderColor: "#ff3b30" }}><span className="pf-mono text-sm text-[#ff3b30]">{error}</span></div>}

      <button onClick={generate} disabled={loading} className="pf-btn pf-btn-primary w-full flex items-center justify-center gap-3" data-testid={`${testidPrefix}-generate-btn`}>
        <ListChecks size={18} weight="bold" /> {loading ? "A GERAR..." : `GERAR SCRIPT POWERSHELL (${selected.size})`}
      </button>

      <AnimatePresence>
        {generated && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-6" data-testid={`${testidPrefix}-result`}>
            <div className="pf-card p-4 mb-3 flex items-center gap-3">
              <CheckCircle size={20} weight="fill" color="#00ff66" />
              <span className="pf-mono text-sm">Script gerado com {selected.size} tweaks. Tamanho: {generated.script.length} chars.</span>
            </div>
            <pre className="pf-card p-4 text-[10px] text-[#a0a0a0] overflow-auto max-h-64 mb-3" style={{ fontFamily: "JetBrains Mono, monospace" }}>{generated.script.slice(0, 800)}{generated.script.length > 800 ? "\n..." : ""}</pre>
            <button onClick={() => downloadText(generated.script, generated.filename)} className="pf-btn pf-btn-success w-full flex items-center justify-center gap-3" data-testid={`${testidPrefix}-download-btn`}>
              <Download size={18} weight="bold" /> DOWNLOAD {generated.filename}
            </button>
            <div className="pf-mono text-[10px] text-[#666] mt-3 leading-relaxed">
              💡 Após o download: clica direito no .ps1 → Executar com PowerShell (Administrador). Se der erro de política, abre PowerShell Admin e corre: <span className="text-[#00ff66]">Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ============ GAMES VIEW ============
function GamesView() {
  const [games, setGames] = useState([]);
  const [selected, setSelected] = useState(null);
  const [cfg, setCfg] = useState(null);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { axios.get(`${API}/games`).then((r) => setGames(r.data.games)); }, []);
  useEffect(() => {
    if (!selected) { setCfg(null); return; }
    axios.get(`${API}/games/${selected}`).then((r) => setCfg(r.data));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  return (
    <div className="px-6 py-8 max-w-5xl" data-testid="games-view">
      <SectionTitle num="02" title="JOGOS" sub="Configs otimizados para os jogos mais populares." />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {games.map((g) => (
          <button key={g.id} onClick={() => setSelected(g.id)} className={`pf-preset p-4 text-left ${selected === g.id ? "active" : ""}`} data-testid={`game-${g.id}`}>
            <GameController size={20} weight="duotone" color="#00ff66" />
            <div className="pf-heading text-base mt-2">{g.name}</div>
            <div className="pf-mono text-[10px] text-[#666] mt-1 truncate">{g.file}</div>
          </button>
        ))}
      </div>

      {cfg && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} data-testid="game-config-detail">
          <div className="pf-card p-5 mb-4">
            <div className="pf-label mb-2">LOCALIZAÇÃO</div>
            <div className="pf-mono text-sm text-[#00ff66] break-all mb-3">{cfg.location}</div>
            <div className="pf-label mb-2">FICHEIRO</div>
            <div className="pf-mono text-sm text-white mb-3">{cfg.file}</div>
            {cfg.launch_options && (
              <>
                <div className="pf-label mb-2">LAUNCH OPTIONS</div>
                <div className="pf-mono text-xs text-[#a0a0a0] bg-black/50 p-3 break-all">{cfg.launch_options}</div>
              </>
            )}
          </div>
          <pre className="pf-card p-4 text-xs text-[#a0a0a0] overflow-auto max-h-96 mb-3" style={{ fontFamily: "JetBrains Mono, monospace" }}>{cfg.content}</pre>
          <button onClick={() => downloadText(cfg.content, cfg.file)} className="pf-btn pf-btn-success w-full flex items-center justify-center gap-3" data-testid="game-download-btn">
            <Download size={18} weight="bold" /> DOWNLOAD {cfg.file}
          </button>
        </motion.div>
      )}

      {!selected && <div className="pf-card p-6 text-center pf-mono text-sm text-[#a0a0a0]">Escolhe um jogo acima para ver o config otimizado.</div>}
    </div>
  );
}

// ============ DIAGNOSE VIEW ============
function DiagnoseView() {
  const [symptoms, setSymptoms] = useState("");
  const [hw, setHw] = useState({ cpu: "", gpu: "", ram: "", os: "Windows 11" });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const run = async () => {
    if (symptoms.length < 10) { setError("Descreve melhor os sintomas (mín. 10 chars)."); return; }
    setLoading(true); setError(""); setResult(null);
    try {
      const { data } = await axios.post(`${API}/diagnose`, { symptoms, ...hw }, { timeout: 90000 });
      setResult(data);
    } catch (e) { setError("Falha no diagnóstico IA."); }
    finally { setLoading(false); }
  };

  const prioColor = { high: "#ff3b30", medium: "#ffaa00", low: "#a0a0a0" };

  return (
    <div className="px-6 py-8 max-w-4xl" data-testid="diagnose-view">
      <SectionTitle num="05" title="AI DIAGNOSE" sub="Descreve o problema → Claude Sonnet 4.5 sugere soluções práticas." />

      <div className="pf-card p-5 mb-4">
        <div className="pf-label mb-2">SINTOMAS / PROBLEMA</div>
        <textarea
          value={symptoms} onChange={(e) => setSymptoms(e.target.value)}
          placeholder="Ex: O meu PC está lento a abrir aplicações, faz barulho alto, no FiveM tenho 25 FPS apesar de ter RTX 3060..."
          className="pf-input w-full" rows={4} data-testid="diagnose-symptoms"
        />
      </div>

      <div className="pf-card p-5 grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        {[["cpu","CPU","Ryzen 5 5600"],["gpu","GPU","RTX 3060"],["ram","RAM (GB)","16"],["os","OS","Windows 11"]].map(([k,l,p]) => (
          <div key={k}>
            <div className="pf-label mb-2">{l}</div>
            <input className="pf-input" value={hw[k]} onChange={(e) => setHw({...hw,[k]:e.target.value})} placeholder={p} data-testid={`diagnose-${k}`} />
          </div>
        ))}
      </div>

      {error && <div className="pf-card p-3 mb-4" style={{ borderColor: "#ff3b30" }}><span className="pf-mono text-sm text-[#ff3b30]">{error}</span></div>}

      <button onClick={run} disabled={loading} className="pf-btn pf-btn-primary w-full flex items-center justify-center gap-3" data-testid="diagnose-run-btn">
        <Brain size={18} weight="fill" /> {loading ? "A ANALISAR..." : "DIAGNOSTICAR"}
      </button>

      <AnimatePresence>
        {result && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-6 space-y-4" data-testid="diagnose-result">
            <div className="pf-card p-5">
              <div className="pf-label mb-2" style={{ color: "#00ff66" }}>// DIAGNÓSTICO</div>
              <div className="pf-mono text-sm">{result.diagnosis}</div>
            </div>
            {result.root_causes?.length > 0 && (
              <div className="pf-card p-5">
                <div className="pf-label mb-3">CAUSAS PROVÁVEIS</div>
                <ul className="space-y-2">
                  {result.root_causes.map((c, i) => (
                    <li key={`cause-${i}-${String(c).slice(0, 20)}`} className="pf-mono text-xs text-[#a0a0a0] flex gap-2">
                      <span className="text-[#007aff]">›</span>{c}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {result.actions?.map((a, i) => (
              <div key={`action-${i}-${a.title || ""}`} className="pf-card p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="pf-heading text-lg">{a.title}</div>
                  <span className="pf-label" style={{ color: prioColor[a.priority], fontSize: 10 }}>{a.priority?.toUpperCase()}</span>
                </div>
                <ol className="space-y-2">
                  {a.steps?.map((s, j) => (
                    <li key={`step-${i}-${j}`} className="pf-mono text-xs text-[#a0a0a0] flex gap-2">
                      <span className="text-[#00ff66]">{j + 1}.</span>{s}
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ============ APP ============
function App() {
  const [active, setActive] = useState("home");
  const [licValid, setLicValid] = useState(null); // null=checking, true=ok, false=needs gate
  const [route, setRoute] = useState(window.location.hash);

  useEffect(() => {
    const onHash = () => setRoute(window.location.hash);
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (route === "#admin") return; // skip license check on admin route
    const key = getLicenseKey();
    if (!key) { setLicValid(false); return; }
    apiClient.post("/license/validate")
      .then(() => setLicValid(true))
      .catch(() => { clearLicense(); setLicValid(false); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);

  // Admin route — totally separate
  if (route === "#admin") return <AdminPanel />;

  if (licValid === null) {
    return <div className="min-h-screen flex items-center justify-center pf-mono text-[#a0a0a0]" data-testid="loading-screen">A validar licença...</div>;
  }

  const renderView = () => {
    switch (active) {
      case "home": return <HomeView setActive={setActive} />;
      case "profiler": return <ProfilerView goTo={setActive} />;
      case "fivem": return <FiveMView />;
      case "games": return <GamesView />;
      case "windows": return <TweaksView kind="windows" num="03" title="WINDOWS TWEAKS" endpoint="/windows/tweaks" generateEndpoint="/windows/generate" color="#007aff" testidPrefix="win" />;
      case "network": return <TweaksView kind="network" num="04" title="NETWORK TWEAKS" endpoint="/network/tweaks" generateEndpoint="/network/generate" color="#ffaa00" testidPrefix="net" />;
      case "diagnose": return <DiagnoseView />;
      default: return <HomeView setActive={setActive} />;
    }
  };

  return (
    <div className="App pf-grain min-h-screen flex flex-col md:flex-row">
      {!licValid && <LicenseGate onUnlock={() => setLicValid(true)} />}
      <Sidebar active={active} setActive={setActive} />
      <main className="flex-1 overflow-x-hidden">
        <MobileNav active={active} setActive={setActive} />
        {renderView()}
        <footer className="border-t border-[#2a2a2a] mt-16 py-6 px-6 text-center pf-label text-[#666]" style={{ fontSize: 10 }}>
          VX OTM // PC CONTROL CENTER // NÃO AFILIADO COM MICROSOFT, ROCKSTAR, RIOT, VALVE OU CFX.RE
        </footer>
      </main>
    </div>
  );
}

export default App;
