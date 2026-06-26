import { useEffect, useState } from "react";
import { api } from "../api";
import { scoreToColor } from "../theme";

const MONTHS = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];

/* ── Tiny SVG Sparkline ─────────────────────── */
function Sparkline({ values, color, width = 80, height = 28 }) {
  const nums = values.filter((v) => v !== null && v !== undefined);
  if (nums.length < 2) {
    return (
      <svg width={width} height={height}>
        <line x1={0} y1={height / 2} x2={width} y2={height / 2}
          stroke="#334155" strokeWidth="1.5" strokeDasharray="3 3" />
      </svg>
    );
  }
  const max = Math.max(...nums, 1);
  const min = Math.min(...nums, 0);
  const range = max - min || 1;
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * width;
    const y = height - ((( v ?? min) - min) / range) * (height - 4) - 2;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  return (
    <svg width={width} height={height} style={{ display: "block", overflow: "visible" }}>
      <defs>
        <linearGradient id={`spark-${color.replace("#", "")}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* Area fill */}
      <polygon
        points={`0,${height} ${pts.join(" ")} ${width},${height}`}
        fill={`url(#spark-${color.replace("#", "")})`}
      />
      {/* Line */}
      <polyline
        points={pts.join(" ")}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function MonthlyStrip({ year }) {
  const [monthData, setMonthData] = useState([]);
  const [loading,   setLoading]   = useState(true);

  useEffect(() => {
    if (!year) return;
    api.annualScores(year).then((annual) => {
      const built = MONTHS.map((name, i) => {
        const pad     = String(i + 1).padStart(2, "0");
        const prefix  = `${year}-${pad}`;
        const days    = annual.filter((d) => d.date?.startsWith(prefix));
        const scored  = days.filter((d) => d.score !== null && d.score !== undefined);
        const avg     = scored.length > 0
          ? Math.round(scored.reduce((a, b) => a + (b.score ?? 0), 0) / scored.length)
          : null;
        // Weekly buckets for sparkline (4-5 points)
        const buckets = [[], [], [], []];
        scored.forEach((d) => {
          const dayNum = parseInt(d.date.slice(8), 10);
          const bucket = Math.min(3, Math.floor((dayNum - 1) / 8));
          buckets[bucket].push(d.score);
        });
        const sparkValues = buckets.map((b) =>
          b.length > 0 ? Math.round(b.reduce((a, c) => a + c, 0) / b.length) : null
        );
        return { name, score: avg, days: scored.length, sparkValues };
      });
      setMonthData(built);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [year]);

  const today = new Date();

  return (
    <div className="monthly-strip">
      {loading
        ? Array.from({ length: 12 }, (_, i) => (
            <div key={i} className="month-card" style={{ background: "var(--bg-elevated)", opacity: 0.4, height: 120 }} />
          ))
        : monthData.map((m, i) => {
            const isPast   = i < today.getMonth() || year < today.getFullYear();
            const isCurrent = i === today.getMonth() && year === today.getFullYear();
            const isFuture = i > today.getMonth() && year >= today.getFullYear();
            const hasData  = m.score !== null;
            const col      = hasData ? scoreToColor(m.score) : "#334155";

            return (
              <div
                key={m.name}
                className="month-card"
                style={{
                  background: hasData ? `${col}0d` : "var(--bg-elevated)",
                  borderColor: isCurrent ? col : hasData ? `${col}33` : "var(--border)",
                  opacity: isFuture ? 0.45 : 1,
                  boxShadow: isCurrent ? `0 0 0 1px ${col}44` : "none",
                  position: "relative",
                }}
              >
                {/* Month name */}
                <div style={{
                  fontSize: 11, fontWeight: 700, color: isFuture ? "var(--text-muted)" : col,
                  textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 6,
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                }}>
                  {m.name}
                  {isCurrent && (
                    <span style={{ width: 5, height: 5, borderRadius: "50%", background: col, display: "block" }} />
                  )}
                </div>

                {/* Score */}
                <div style={{
                  fontSize: hasData ? 24 : 18,
                  fontWeight: 900,
                  color: hasData ? col : "var(--text-faint)",
                  lineHeight: 1,
                  marginBottom: 6,
                }}>
                  {hasData ? m.score : "—"}
                </div>

                {/* Sparkline */}
                <Sparkline values={m.sparkValues} color={col} width={78} height={26} />

                {/* Days tracked */}
                <div style={{ fontSize: 10, color: "var(--text-muted)", marginTop: 4 }}>
                  {m.days > 0 ? `${m.days}d` : "sin datos"}
                </div>
              </div>
            );
          })}
    </div>
  );
}
