import { useEffect, useState } from "react";
import { api } from "../api";
import HeatmapYear from "../components/HeatmapYear";
import { scoreToColor, DOMAIN_COLORS, DOMAIN_LABELS, DOMAIN_ICONS } from "../theme";
import {
  ComposedChart, Bar, Line, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend,
} from "recharts";
import { Calendar, Flame, Star, Target, BarChart2 } from "lucide-react";

const MONTHS = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
const YEARS  = [2024, 2025, 2026, 2027];

function StatCard({ Icon, label, value, color }) {
  return (
    <div className="stat-card" style={{ textAlign: "center" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, marginBottom: 8 }}>
        <Icon size={14} color={color} />
        <span style={{ fontSize: 10, color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em" }}>{label}</span>
      </div>
      <div style={{ fontSize: 30, fontWeight: 900, color, lineHeight: 1 }}>{value}</div>
    </div>
  );
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "#1e293b", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 12px", fontSize: 12 }}>
      <div style={{ color: "var(--text-muted)", marginBottom: 4 }}>{label}</div>
      {payload.map((p) => (
        <div key={p.name} style={{ color: p.color ?? "#f1f5f9", fontWeight: 600 }}>
          {p.name}: {typeof p.value === "number" ? Math.round(p.value) : p.value}
          {p.name === "Score" || p.name === "Tendencia" ? " pts" : ""}
        </div>
      ))}
    </div>
  );
}

function PieTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "#1e293b", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 12px", fontSize: 12 }}>
      <div style={{ color: payload[0]?.payload?.fill, fontWeight: 700 }}>{payload[0]?.name}</div>
      <div style={{ color: "var(--text)" }}>{Math.round(payload[0]?.value)} pts</div>
    </div>
  );
}

export default function Annual() {
  const [annual,     setAnnual]     = useState([]);
  const [monthBars,  setMonthBars]  = useState([]);
  const [domainPie,  setDomainPie]  = useState([]);
  const [year,       setYear]       = useState(new Date().getFullYear());
  const [streak,     setStreak]     = useState(null);

  useEffect(() => {
    api.annualScores(year).then(setAnnual);
    api.streak().then(setStreak);

    Promise.all(
      Array.from({ length: 12 }, (_, i) => {
        const m = `${year}-${String(i + 1).padStart(2, "0")}`;
        return api.monthlyScores(m).then((s) => ({
          month:  MONTHS[i],
          score:  s?.month_score ?? 0,
          days:   s?.days_with_data ?? 0,
          salud:    s?.domain_averages?.salud    ?? 0,
          foco:     s?.domain_averages?.foco     ?? 0,
          dinero:   s?.domain_averages?.dinero   ?? 0,
          contenido: s?.domain_averages?.contenido ?? 0,
        }));
      })
    ).then((bars) => {
      setMonthBars(bars);

      // Compute per-domain yearly average for pie
      const domains = ["salud","foco","dinero","contenido"];
      const active  = bars.filter((b) => b.days > 0);
      if (active.length === 0) return;
      const pie = domains.map((d) => ({
        name:  DOMAIN_LABELS[d],
        value: parseFloat((active.reduce((a, b) => a + (b[d] ?? 0), 0) / active.length).toFixed(1)),
        fill:  DOMAIN_COLORS[d],
      }));
      setDomainPie(pie);
    });
  }, [year]);

  const scored    = annual.filter((d) => d.score !== null && d.score !== undefined);
  const totalDays = scored.length;
  const avgScore  = totalDays > 0 ? Math.round(scored.reduce((a, b) => a + b.score, 0) / totalDays) : 0;
  const best      = monthBars.reduce((a, b) => (b.score > (a?.score ?? 0) ? b : a), null);

  /* Add smooth trend line to composed chart */
  const barsWithTrend = monthBars.map((m, i, arr) => {
    const window = arr.slice(Math.max(0, i - 1), i + 2).filter((x) => x.days > 0);
    const trend  = window.length > 0 ? parseFloat((window.reduce((a, b) => a + b.score, 0) / window.length).toFixed(1)) : null;
    return { ...m, trend };
  });

  return (
    <div style={{ padding: "24px 20px 32px" }}>
      <div className="page-wrapper">

        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: "#f1f5f9", letterSpacing: "-0.02em" }}>Progreso anual</h1>
            <p style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 2 }}>Resumen de hábitos y métricas del año</p>
          </div>
          <select
            value={year}
            onChange={(e) => setYear(parseInt(e.target.value))}
            className="input-base"
            style={{ width: "auto", padding: "8px 12px" }}
          >
            {YEARS.map((y) => <option key={y}>{y}</option>)}
          </select>
        </div>

        {/* Stat cards */}
        <div className="grid-4" style={{ marginBottom: 24 }}>
          <StatCard Icon={Calendar} label="Días trackeados" value={totalDays}                      color="#3b82f6" />
          <StatCard Icon={Star}     label="Score promedio"  value={avgScore}                       color={scoreToColor(avgScore)} />
          <StatCard Icon={Flame}    label="Racha más larga" value={streak?.longest_streak ?? 0}    color="#f97316" />
          <StatCard Icon={Target}   label="Mejor mes"       value={best?.days > 0 ? best.month : "—"} color="#22c55e" />
        </div>

        {/* Heatmap */}
        <div className="chart-panel" style={{ marginBottom: 24 }}>
          <h3>Heatmap {year}</h3>
          <HeatmapYear data={annual} />
        </div>

        {/* ComposedChart + Domain Pie */}
        <div className="desktop-cols-2" style={{ marginBottom: 24 }}>

          {/* ComposedChart: bars + trend line */}
          <div className="chart-panel">
            <h3>Score mensual + tendencia</h3>
            <ResponsiveContainer width="100%" height={240}>
              <ComposedChart data={barsWithTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 10 }} tickLine={false} axisLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: "#64748b", fontSize: 10 }} tickLine={false} axisLine={false} width={28} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 11, color: "#64748b" }} />
                <Bar
                  dataKey="score" name="Score" radius={[4, 4, 0, 0]} maxBarSize={32}
                  fill="#3b82f6"
                >
                  {barsWithTrend.map((entry, i) => (
                    <Cell key={i} fill={entry.days > 0 ? scoreToColor(entry.score) : "#1e293b"} />
                  ))}
                </Bar>
                <Line
                  type="monotone" dataKey="trend" name="Tendencia"
                  stroke="#f59e0b" strokeWidth={2} dot={false}
                  strokeDasharray="5 3"
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {/* PieChart: domain breakdown */}
          <div className="chart-panel">
            <h3>Score por dominio — {year}</h3>
            {domainPie.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={domainPie}
                    cx="50%" cy="45%"
                    innerRadius={50} outerRadius={85}
                    paddingAngle={4}
                    dataKey="value"
                    label={({ name, value }) => `${name} ${value}`}
                    labelLine={{ stroke: "#475569", strokeWidth: 1 }}
                  >
                    {domainPie.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip content={<PieTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: 240, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)", fontSize: 13 }}>
                Sin datos para este año
              </div>
            )}

            {/* Domain legend */}
            {domainPie.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
                {domainPie.map((d) => (
                  <div key={d.name} style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11 }}>
                    <div style={{ width: 8, height: 8, borderRadius: 2, background: d.fill }} />
                    <span style={{ color: "var(--text-muted)" }}>{d.name}</span>
                    <span style={{ fontWeight: 700, color: d.fill }}>{d.value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Monthly breakdown table */}
        <div className="chart-panel">
          <h3>Desglose mensual</h3>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
              <thead>
                <tr>
                  {["Mes", "Score", "Días", ...["Salud","Foco","Dinero","Contenido"].map((d) => d)].map((h) => (
                    <th key={h} style={{ textAlign: "right", padding: "8px 10px", color: "var(--text-muted)", fontWeight: 600, letterSpacing: "0.03em", textTransform: "uppercase", fontSize: 10, borderBottom: "1px solid var(--border)" }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {monthBars.map((m, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid var(--border-soft)" }}>
                    <td style={{ padding: "9px 10px", fontWeight: 600, color: "var(--text)", textAlign: "right" }}>{m.month}</td>
                    <td style={{ padding: "9px 10px", fontWeight: 700, color: scoreToColor(m.score), textAlign: "right" }}>
                      {m.days > 0 ? Math.round(m.score) : "—"}
                    </td>
                    <td style={{ padding: "9px 10px", color: "var(--text-muted)", textAlign: "right" }}>{m.days > 0 ? m.days : "—"}</td>
                    {["salud","foco","dinero","contenido"].map((d) => (
                      <td key={d} style={{ padding: "9px 10px", fontWeight: 600, color: m.days > 0 ? DOMAIN_COLORS[d] : "var(--text-faint)", textAlign: "right" }}>
                        {m.days > 0 ? Math.round(m[d]) : "—"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}
