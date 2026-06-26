import { useEffect, useState } from "react";
import { api } from "../api";
import HeatmapYear from "../components/HeatmapYear";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { scoreToColor } from "../theme";

const MONTHS = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];

export default function Annual() {
  const [annual, setAnnual] = useState([]);
  const [monthlyBars, setMonthlyBars] = useState([]);
  const [year, setYear] = useState(new Date().getFullYear());
  const [streak, setStreak] = useState(null);

  useEffect(() => {
    api.annualScores(year).then(setAnnual);
    api.streak().then(setStreak);

    const promises = Array.from({ length: 12 }, (_, i) => {
      const m = `${year}-${String(i + 1).padStart(2, "0")}`;
      return api.monthlyScores(m).then((s) => ({
        month: MONTHS[i],
        score: s?.month_score ?? 0,
        days: s?.days_with_data ?? 0,
      }));
    });
    Promise.all(promises).then(setMonthlyBars);
  }, [year]);

  const totalDays = annual.filter((d) => d.score !== null).length;
  const avgScore = totalDays > 0
    ? Math.round(annual.filter((d) => d.score !== null).reduce((a, b) => a + b.score, 0) / totalDays)
    : 0;

  return (
    <div style={{ padding: "16px 16px 100px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: "#f9fafb", margin: 0 }}>📅 Progreso anual</h2>
        <select
          value={year}
          onChange={(e) => setYear(parseInt(e.target.value))}
          style={{ backgroundColor: "#1f2937", border: "1px solid #374151", color: "#9ca3af", padding: "6px 10px", borderRadius: 8, fontSize: 13 }}
        >
          {[2025, 2026, 2027].map((y) => <option key={y}>{y}</option>)}
        </select>
      </div>

      {/* Stats row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 20 }}>
        <div style={{ backgroundColor: "#111827", borderRadius: 12, padding: "12px 10px", textAlign: "center" }}>
          <div style={{ fontSize: 24, fontWeight: 800, color: "#3b82f6" }}>{totalDays}</div>
          <div style={{ fontSize: 10, color: "#6b7280" }}>días trackeados</div>
        </div>
        <div style={{ backgroundColor: "#111827", borderRadius: 12, padding: "12px 10px", textAlign: "center" }}>
          <div style={{ fontSize: 24, fontWeight: 800, color: scoreToColor(avgScore) }}>{avgScore}</div>
          <div style={{ fontSize: 10, color: "#6b7280" }}>score promedio</div>
        </div>
        <div style={{ backgroundColor: "#111827", borderRadius: 12, padding: "12px 10px", textAlign: "center" }}>
          <div style={{ fontSize: 24, fontWeight: 800, color: "#f97316" }}>
            {streak?.longest_streak ?? 0}
          </div>
          <div style={{ fontSize: 10, color: "#6b7280" }}>racha más larga</div>
        </div>
      </div>

      {/* Heatmap */}
      <div style={{ backgroundColor: "#111827", borderRadius: 16, padding: "16px", marginBottom: 20 }}>
        <div style={{ fontSize: 13, color: "#9ca3af", marginBottom: 12 }}>Heatmap {year}</div>
        <HeatmapYear data={annual} />
      </div>

      {/* Monthly bars */}
      <div style={{ backgroundColor: "#111827", borderRadius: 16, padding: "16px" }}>
        <div style={{ fontSize: 13, color: "#9ca3af", marginBottom: 12 }}>Score por mes</div>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={monthlyBars}>
            <XAxis dataKey="month" tick={{ fill: "#6b7280", fontSize: 10 }} />
            <YAxis domain={[0, 100]} tick={{ fill: "#6b7280", fontSize: 10 }} width={28} />
            <Tooltip
              contentStyle={{ backgroundColor: "#1f2937", border: "none" }}
              formatter={(v, name, props) => [`${v} (${props.payload.days} días)`, "Score"]}
            />
            <Bar dataKey="score" radius={[4, 4, 0, 0]}>
              {monthlyBars.map((entry, i) => (
                <Cell key={i} fill={scoreToColor(entry.score)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
