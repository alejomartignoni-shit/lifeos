import { DOMAIN_COLORS, DOMAIN_ICONS, DOMAIN_LABELS } from "../theme";

export default function DomainCard({ domain, level, xp, xpToNext, score }) {
  const color = DOMAIN_COLORS[domain];
  const pct = xpToNext > 0 ? Math.min(100, Math.round((xp / xpToNext) * 100)) : 0;

  return (
    <div style={{
      backgroundColor: "#111827",
      borderRadius: 12,
      padding: "12px 14px",
      border: `1px solid #1f2937`,
      flex: "1 1 calc(50% - 8px)",
      minWidth: 140,
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <span style={{ fontSize: 18 }}>{DOMAIN_ICONS[domain]}</span>
        <span style={{ fontSize: 11, color, fontWeight: 700 }}>Nv {level}</span>
      </div>
      <div style={{ fontSize: 12, color: "#9ca3af", marginBottom: 4 }}>{DOMAIN_LABELS[domain]}</div>
      {score !== undefined && (
        <div style={{ fontSize: 20, fontWeight: 800, color, marginBottom: 6 }}>{Math.round(score)}</div>
      )}
      <div style={{ height: 4, borderRadius: 2, backgroundColor: "#1f2937" }}>
        <div style={{ height: 4, borderRadius: 2, backgroundColor: color, width: `${pct}%`, transition: "width 0.5s" }} />
      </div>
      <div style={{ fontSize: 10, color: "#6b7280", marginTop: 3 }}>{xp}/{xpToNext} XP</div>
    </div>
  );
}
