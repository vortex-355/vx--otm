import { useState, useRef } from "react";
import "@/App.css";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import {
  UploadSimple,
  Cpu,
  GraphicsCard,
  Memory,
  Monitor,
  Lightning,
  Target,
  Sparkle,
  Download,
  Warning,
  CheckCircle,
  ArrowRight,
} from "@phosphor-icons/react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const PRESETS = [
  {
    id: "low_end",
    title: "LOW-END PC",
    tag: "Para PCs fracos",
    desc: "Maximiza FPS em GPUs antigas. Reduz texturas, sombras e efeitos.",
    icon: Lightning,
    color: "#007aff",
  },
  {
    id: "competitive",
    title: "COMPETITIVE",
    tag: "Max FPS / Min Input Lag",
    desc: "Otimizado para combate e movimento. Visão limpa, latência mínima.",
    icon: Target,
    color: "#00ff66",
  },
];

function Header() {
  return (
    <header className="border-b border-[#2a2a2a] bg-[#050505] sticky top-0 z-30 backdrop-blur" data-testid="app-header">
      <div className="px-4 md:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-[#007aff] flex items-center justify-center">
            <Lightning size={20} weight="fill" color="#fff" />
          </div>
          <div>
            <div className="pf-heading text-xl leading-none">PRECISION FIX</div>
            <div className="pf-label" style={{ fontSize: 9 }}>FiveM // Configuration Optimizer</div>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-2 pf-label" style={{ color: "#00ff66" }}>
          <span className="w-1.5 h-1.5 bg-[#00ff66] inline-block animate-pulse" />
          ONLINE
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-[#2a2a2a]" data-testid="hero-section">
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to bottom, rgba(0,0,0,0.55), rgba(5,5,5,0.95)), url('https://static.prod-images.emergentagent.com/jobs/4470e881-c075-436f-ae7d-5544692bf059/images/8b44a92bac81423a0e199ad68970a06947b9fc8e1b904d6acd45de58ed3fa019.png')",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div className="relative px-4 md:px-8 py-16 md:py-28 max-w-6xl">
        <div className="pf-label mb-4" style={{ color: "#00ff66" }}>// SYSTEM READY</div>
        <h1 className="pf-heading text-5xl sm:text-7xl md:text-8xl leading-[0.9] mb-6">
          AFINA O TEU<br />
          <span style={{ color: "#007aff" }}>FIVEM</span> ATÉ AO<br />
          ÚLTIMO <span style={{ color: "#00ff66" }}>FPS</span>.
        </h1>
        <p className="pf-mono text-sm md:text-base text-[#a0a0a0] max-w-xl leading-relaxed">
          Carrega o teu <span className="text-white">citizen.cfg</span>, <span className="text-white">settings.xml</span> ou{" "}
          <span className="text-white">GTAVConfig.xml</span> e recebe uma versão otimizada com explicações para cada
          ajuste. Presets táticos + análise IA opcional.
        </p>
      </div>
    </section>
  );
}

function PresetCard({ preset, active, onClick }) {
  const Icon = preset.icon;
  return (
    <div
      className={`pf-preset p-5 ${active ? "active" : ""}`}
      onClick={onClick}
      data-testid={`preset-${preset.id}`}
    >
      <div className="flex items-start justify-between mb-3">
        <Icon size={28} weight="duotone" color={preset.color} />
        {active && <CheckCircle size={20} weight="fill" color="#00ff66" data-testid={`preset-${preset.id}-active`} />}
      </div>
      <div className="pf-heading text-2xl mb-1">{preset.title}</div>
      <div className="pf-label mb-3" style={{ color: preset.color }}>{preset.tag}</div>
      <div className="pf-mono text-xs text-[#a0a0a0] leading-relaxed">{preset.desc}</div>
    </div>
  );
}

function HardwareField({ icon: Icon, label, value, onChange, placeholder, testid }) {
  return (
    <div>
      <div className="pf-label mb-2 flex items-center gap-2">
        <Icon size={14} weight="bold" />
        {label}
      </div>
      <input
        className="pf-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        data-testid={testid}
      />
    </div>
  );
}

function ResultsTable({ tweaks }) {
  if (!tweaks?.length) return null;
  return (
    <div className="pf-card overflow-x-auto" data-testid="results-table-container">
      <table className="pf-table" data-testid="results-table">
        <thead>
          <tr>
            <th>#</th>
            <th>SETTING</th>
            <th>BEFORE</th>
            <th></th>
            <th>AFTER</th>
            <th>CATEGORIA</th>
            <th>RAZÃO</th>
          </tr>
        </thead>
        <tbody>
          {tweaks.map((t, i) => (
            <tr key={`${t.setting}-${t.category}-${i}`} data-testid={`tweak-row-${i}`}>
              <td className="text-[#666]">{String(i + 1).padStart(2, "0")}</td>
              <td className="text-white">{t.setting}</td>
              <td className="pf-before">{t.before || "—"}</td>
              <td><ArrowRight size={12} color="#666" /></td>
              <td className="pf-after">{t.after}</td>
              <td className="text-[#a0a0a0] uppercase" style={{ fontSize: 10, letterSpacing: "0.15em" }}>
                {t.category}
              </td>
              <td className="text-[#a0a0a0]">{t.reason}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function App() {
  const [file, setFile] = useState(null);
  const [preset, setPreset] = useState("competitive");
  const [useAI, setUseAI] = useState(false);
  const [hw, setHw] = useState({ cpu: "", gpu: "", ram: "", refresh_rate: "" });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef(null);

  const onPick = (f) => {
    if (!f) return;
    setError("");
    setResult(null);
    setFile(f);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const f = e.dataTransfer.files?.[0];
    onPick(f);
  };

  const submit = async () => {
    if (!file) {
      setError("Carrega um ficheiro primeiro.");
      return;
    }
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("preset", preset);
      fd.append("use_ai", useAI ? "true" : "false");
      fd.append("cpu", hw.cpu);
      fd.append("gpu", hw.gpu);
      fd.append("ram", hw.ram);
      fd.append("refresh_rate", hw.refresh_rate);
      const { data } = await axios.post(`${API}/optimize`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 60000,
      });
      setResult(data);
    } catch (e) {
      setError(e.response?.data?.detail || "Falha na otimização. Tenta novamente.");
    } finally {
      setLoading(false);
    }
  };

  const downloadFile = () => {
    if (!result) return;
    const blob = new Blob([result.optimized_content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const ext = result.file_type === "citizen_cfg" ? "cfg" : "xml";
    a.download = `precision-fix-optimized.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="App pf-grain">
      <Header />
      <Hero />

      <main className="px-4 md:px-8 py-10 md:py-14 max-w-6xl mx-auto relative z-10">
        {/* Step 1 - Upload */}
        <section className="mb-12" data-testid="step-upload">
          <div className="flex items-baseline gap-3 mb-5">
            <span className="pf-heading text-3xl text-[#007aff]">01</span>
            <h2 className="pf-heading text-2xl md:text-3xl">UPLOAD CONFIG</h2>
          </div>

          <div
            className={`pf-drop p-10 text-center ${dragActive ? "active" : ""}`}
            onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
            onDragLeave={() => setDragActive(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            data-testid="upload-zone"
          >
            <input
              ref={inputRef}
              type="file"
              accept=".cfg,.xml,.txt"
              className="hidden"
              onChange={(e) => onPick(e.target.files?.[0])}
              data-testid="upload-input"
            />
            <UploadSimple size={48} weight="duotone" color="#007aff" className="mx-auto mb-3" />
            <div className="pf-heading text-xl mb-1">
              {file ? file.name : "ARRASTA O TEU FICHEIRO"}
            </div>
            <div className="pf-mono text-xs text-[#a0a0a0]">
              citizen.cfg • settings.xml • GTAVConfig.xml • {file ? `${(file.size / 1024).toFixed(1)} KB` : "ou clica para escolher"}
            </div>
          </div>
        </section>

        {/* Step 2 - Hardware */}
        <section className="mb-12" data-testid="step-hardware">
          <div className="flex items-baseline gap-3 mb-5">
            <span className="pf-heading text-3xl text-[#007aff]">02</span>
            <h2 className="pf-heading text-2xl md:text-3xl">HARDWARE</h2>
            <span className="pf-label text-[#666]">// opcional, melhora a IA</span>
          </div>
          <div className="pf-card p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            <HardwareField icon={Cpu} label="CPU" value={hw.cpu} onChange={(v) => setHw({ ...hw, cpu: v })} placeholder="Ryzen 5 5600" testid="hw-cpu" />
            <HardwareField icon={GraphicsCard} label="GPU" value={hw.gpu} onChange={(v) => setHw({ ...hw, gpu: v })} placeholder="RTX 3060" testid="hw-gpu" />
            <HardwareField icon={Memory} label="RAM (GB)" value={hw.ram} onChange={(v) => setHw({ ...hw, ram: v })} placeholder="16" testid="hw-ram" />
            <HardwareField icon={Monitor} label="REFRESH (Hz)" value={hw.refresh_rate} onChange={(v) => setHw({ ...hw, refresh_rate: v })} placeholder="144" testid="hw-refresh" />
          </div>
        </section>

        {/* Step 3 - Preset */}
        <section className="mb-12" data-testid="step-preset">
          <div className="flex items-baseline gap-3 mb-5">
            <span className="pf-heading text-3xl text-[#007aff]">03</span>
            <h2 className="pf-heading text-2xl md:text-3xl">PRESET</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {PRESETS.map((p) => (
              <PresetCard key={p.id} preset={p} active={preset === p.id} onClick={() => setPreset(p.id)} />
            ))}
          </div>
        </section>

        {/* Step 4 - AI toggle + Submit */}
        <section className="mb-12" data-testid="step-ai">
          <div className="pf-card p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
            <div className="flex items-start gap-4">
              <Sparkle size={32} weight="duotone" color="#007aff" />
              <div>
                <div className="pf-heading text-xl">ANÁLISE IA (CLAUDE SONNET 4.5)</div>
                <div className="pf-mono text-xs text-[#a0a0a0] mt-1 max-w-md">
                  Recomendações personalizadas baseadas no teu hardware específico, no topo dos ajustes do preset.
                </div>
              </div>
            </div>
            <div
              className={`pf-switch ${useAI ? "on" : ""}`}
              onClick={() => setUseAI(!useAI)}
              data-testid="ai-toggle"
            >
              <div className="pf-switch-knob" />
            </div>
          </div>

          {error && (
            <div className="mt-4 pf-card p-4 flex items-start gap-3" style={{ borderColor: "#ff3b30" }} data-testid="error-banner">
              <Warning size={20} weight="fill" color="#ff3b30" />
              <span className="pf-mono text-sm text-[#ff3b30]">{error}</span>
            </div>
          )}

          <button
            className="pf-btn pf-btn-primary w-full mt-6 text-base flex items-center justify-center gap-3"
            onClick={submit}
            disabled={loading}
            data-testid="optimize-button"
          >
            {loading ? (
              <>
                <span className="inline-block w-3 h-3 bg-white animate-pulse" />
                A OTIMIZAR...
              </>
            ) : (
              <>
                <Lightning size={20} weight="fill" />
                EXECUTAR OTIMIZAÇÃO
              </>
            )}
          </button>
        </section>

        {/* Results */}
        <AnimatePresence>
          {result && (
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              data-testid="results-section"
            >
              <div className="flex items-baseline gap-3 mb-5">
                <span className="pf-heading text-3xl" style={{ color: "#00ff66" }}>04</span>
                <h2 className="pf-heading text-2xl md:text-3xl">RESULTADO</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="pf-card p-5">
                  <div className="pf-label mb-2">TWEAKS</div>
                  <div className="pf-heading text-4xl" style={{ color: "#00ff66" }} data-testid="stat-tweaks">
                    {result.tweaks.length}
                  </div>
                </div>
                <div className="pf-card p-5">
                  <div className="pf-label mb-2">PRESET</div>
                  <div className="pf-heading text-2xl">{result.preset.replace("_", " ").toUpperCase()}</div>
                </div>
                <div className="pf-card p-5">
                  <div className="pf-label mb-2">TIPO</div>
                  <div className="pf-heading text-2xl">{result.file_type.toUpperCase()}</div>
                </div>
                <div className="pf-card p-5">
                  <div className="pf-label mb-2">IA</div>
                  <div className="pf-heading text-2xl" style={{ color: result.used_ai ? "#007aff" : "#666" }}>
                    {result.used_ai ? "ATIVA" : "OFF"}
                  </div>
                </div>
              </div>

              <div className="pf-card p-5 mb-6 flex items-start gap-3" data-testid="result-summary">
                <CheckCircle size={22} weight="fill" color="#00ff66" />
                <div className="pf-mono text-sm">{result.summary}</div>
              </div>

              <ResultsTable tweaks={result.tweaks} />

              <button
                className="pf-btn pf-btn-success w-full mt-6 text-base flex items-center justify-center gap-3"
                onClick={downloadFile}
                data-testid="download-button"
              >
                <Download size={22} weight="bold" />
                DOWNLOAD CONFIG OTIMIZADA
              </button>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      <footer className="border-t border-[#2a2a2a] mt-16 py-8 px-4 md:px-8 text-center pf-label" data-testid="footer">
        PRECISION FIX // FIVEM CONFIG OPTIMIZER // NÃO AFILIADO COM ROCKSTAR OU CFX.RE
      </footer>
    </div>
  );
}

export default App;
