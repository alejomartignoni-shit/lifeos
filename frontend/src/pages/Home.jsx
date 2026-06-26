import { useEffect, useState } from "react";
import { api } from "../api";
import { scoreToColor, scoreToEmoji, DOMAIN_COLORS, DOMAIN_ICONS, DOMAIN_LABELS } from "../theme";
import DomainRadar from "../components/DomainRadar";
import MonthlyStrip from "../components/MonthlyStrip";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { Flame, Star, Zap, TrendingUp, AlertCircle } from "lucide-react";

/* ── SVG Score Gauge ───────────────────────── */
function ScoreGauge({ score }) {
  const R   = 72;
  const cx  = 100;
  const cy  = 100;
  const arc = Math.PI * R;
  const pct = Math.max(0, Math.min(100, score ?? 0));
  const off = arc * (1 - pct / 100);
  const col = scoreToColor(pct);

  return (
    <svg viewBox="0 0 200 115" style={{ width: "100%", maxWidth: 220, display: "block", margin: "0 auto" }}>
      {/* Track */}
      <path
        d={`M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}`}
        fill="none" stroke="#1e293b" strokeWidth={18} strokeLinecap="round"
      />
      {/* Fill */}
      <path
        d={`M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}`}
        fill="none"
        stroke={col}
        strokeWidth={18}
        strokeLinecap="round"
        strokeDasharray={arc}
        strokeDashoffset={off}
        style={{ transition: "stroke-dashoffset 1s ease, stroke 0.5s" }}
        filter={`drop-shadow(0 0 6px ${col}88)`}
      />
      {/* Score text */}
      <text x={cx} y={cy - 6} textAnchor="middle" fill="#f1f5f9"
        fontSize="40" fontWeight="900" style={{ fontFamily: "system-ui" }}>
        {Math.round(pct)}
      </text>
      <text x={cx} y={cx + 12} textAnchor="middle" fill="#64748b" fontSize="11">
        {scoreToEmoji(pct)} score
      </text>
    </svg>
  );
}

/* ── Domain Card ────────────────────────────── */
function DomainCard({ domain, level, xp, xpToNext, score }) {
  const col = DOMAIN_COLORS[domain];
  const pct = xpToNext > 0 ? Math.min(100, Math.round((xp / xpToNext) * 100)) : 0;

  return (
    <div style={{
      background: "var(--bg-surface)",
      border: `1px solid ${col}22`,
      borderRadius: "var(--radius-md)",
      padding: "14px 16px",
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
        <span style={{ fontSize: 22 }}>{DOMAIN_ICONS[domain]}</span>
        <span style={{ fontSize: 10, fontWeight: 700, color: col, background: `${col}18`, padding: "2px 8px", borderRadius: 99 }}>
          Lv {level}
        </span>
      </div>
      <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 4 }}>{DOMAIN_LABELS[domain]}</div>
      {score !== undefined && score !== null && (
        <div style={{ fontSize: 26, fontWeight: 900, color: col, lineHeight: 1, marginBottom: 8 }}>
          {Math.round(score)}
        </div>
      )}
      <div style={{ height: 4, borderRadius: 2, background: "var(--bg-elevated)", overflow: "hidden" }}>
        <div style={{ height: 4, borderRadius: 2, background: col, width: `${pct}%`, transition: "width 0.6s" }} />
      </div>
      <div style={{ fontSize: 10, color: "var(--text-muted)", marginTop: 3 }}>{xp}/{xpToNext} XP</div>
    </div>
  );
}

/* ── Stat Card ──────────────────────────────── */
function StatCard({ Icon, label, value, color = "#f1f5f9", sub }) {
  return (
    <div className="stat-card">
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        <div style={{ width: 28, height: 28, borderRadius: 7, background: `${color}18`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Icon size={15} color={color} />
        </div>
        <span style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase" }}>{label}</span>
      </div>
      <div style={{ fontSize: 28, fontWeight: 900, color, lineHeight: 1 }}>{value ?? "—"}</div>
      {sub && <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 3 }}>{sub}</div>}
    </div>
  );
}

/* ── Custom Tooltip ─────────────────────────── */
function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "#1e293b", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 12px", fontSize: 12 }}>
      <div style={{ color: "var(--text-muted)", marginBottom: 3 }}>{label}</div>
      <div style={{ fontWeight: 700, color: scoreToColor(payload[0]?.value) }}>
        {Math.round(payload[0]?.value ?? 0)} pts
      </div>
    </div>
  );
}

export default function Home() {
  const [today,      setToday]      = useState(null);
  const [streak,     setStreak]     = useState(null);
  const [levels,     setLevels]     = useState(null);
  const [monthly,    setMonthly]    = useState(null);
  const [prevMonthly,setPrevMonthly]= useState(null);
  const [history,    setHistory]    = useState([]);
  const [loading,    setLoading]    = useState(true);
  const year = new Date().getFullYear();

  useEffect(() => {
    const now      = new Date();
    const thisM    = now.toISOString().slice(0, 7);
    const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevM    = prevDate.toISOString().slice(0, 7);

    Promise.all([
      api.today(),
      api.streak(),
      api.levels(),
      api.monthlyScores(thisM),
      api.monthlyScores(prevM),
      api.history(30),
    ]).then(([t, s, l, m, pm, h]) => {
      setToday(t);
      setStreak(s);
      setLevels(l);
      setMonthly(m);
      setPrevMonthly(pm);
      setHistory(h);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "50vh", color: "var(--text-muted)", fontSize: 14 }}>
        Cargando...
      </div>
    );
  }

  const score        = today?.composite_score ?? 0;
  const domainScores = today?.domain_scores ?? monthly?.domain_averages ?? {};
  const totalXP      = levels ? Object.values(levels).reduce((a, l) => a + l.xp, 0) : 0;
  const bestDomain   = levels ? Object.entries(domainScores).sort(([, a], [, b]) => b - a)[0] : null;
  const currentStreak = streak?.current_streak ?? 0;

  const trendData = history.map((d) => ({
    date:  d.date?.slice(5),
    score: Math.round(d.composite_score ?? 0),
  }));

  return (
    <div style={{ padding: "24px 20px 32px" }}>
      <div className="page-wrapper">

        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "#f1f5f9", letterSpacing: "-0.02em" }}>
            LifeOS Dashboard
          </h1>
          <p style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 2 }}>
            {new Date().toLocaleDateString("es-AR", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
          </p>
        </div>

        {/* Check-in prompt */}
        {!today && (
          <div style={{
            background: "linear-gradient(135deg, #1e3a5f22, #1e293b)",
            border: "1px solid #3b82f633",
            borderRadius: "var(--radius-md)",
            padding: "12px 16px",
            marginBottom: 20,
            display: "flex", alignItems: "center", gap: 10,
          }}>
            <AlertCircle size={16} color="#60a5fa" />
            <span style={{ fontSize: 13, color: "#93c5fd" }}>No hiciste el check-in de hoy todavía.</span>
          </div>
        )}

        {/* Stat cards row */}
        <div className="grid-4" style={{ marginBottom: 24 }}>
          <StatCard Icon={Star}       label="Score hoy"    value={Math.round(score)}     color={scoreToColor(score)} />
          <StatCard Icon={Flame}      label="Racha"        value={`${currentStreak}d`}   color="#f97316" />
          <StatCard Icon={TrendingUp} label="Mejor dominio" value={bestDomain ? `${DOMAIN_ICONS[bestDomain[0]]} ${Math.round(bestDomain[1])}` : "—"} color="#22c55e" />
          <StatCard Icon={Zap}        label="XP total"     value={totalXP}                color="#a855f7" sub="acumulado" />
        </div>

        {/* Main content: 2-col on desktop */}
        <div className="desktop-cols-2" style={{ marginBottom: 24 }}>

          {/* Left: Gauge + Domain cards */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="chart-panel" style={{ textAlign: "center" }}>
              <h3>Score compuesto</h3>
              <ScoreGauge score={score} />
            </div>

            {/* Domain cards */}
            {levels && (
              <div className="grid-4">
                {Object.entries(levels).map(([domain, info]) => (
                  <DomainCard
                    key={domain}
                    domain={domain}
                    level={info.level}
                    xp={info.xp}
                    xpToNext={info.xp_to_next}
                    score={domainScores[domain]}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Right: Area chart + Radar */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* 30-day trend */}
            <div className="chart-panel">
              <h3>Tendencia 30 días</h3>
              <ResponsiveContainer width="100%" height={180}>
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#3b82f6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: "#64748b", fontSize: 10 }} tickLine={false} axisLine={false} interval={6} />
                  <YAxis domain={[0, 100]} tick={{ fill: "#64748b", fontSize: 10 }} tickLine={false} axisLine={false} width={28} />
                  <Tooltip content={<ChartTooltip />} />
                  <Area
                    type="monotone" dataKey="score"
                    stroke="#3b82f6" strokeWidth={2}
                    fill="url(#scoreGrad)"
                    dot={false} activeDot={{ r: 4, fill: "#3b82f6" }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Radar */}
            <div className="chart-panel">
              <h3>Radar mensual</h3>
              <DomainRadar current={monthly?.domain_averages} previous={prevMonthly?.domain_averages} />
            </div>
          </div>
        </div>

        {/* Monthly strip */}
        <div className="chart-panel">
          <h3>Resumen anual {year}</h3>
          <MonthlyStrip year={year} />
        </div>

      </div>
    </div>
  );
}
