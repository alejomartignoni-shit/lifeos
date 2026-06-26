export default function StreakBadge({ streak, active }) {
  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      gap: 6,
      padding: "8px 16px",
      borderRadius: 999,
      backgroundColor: active ? "#431407" : "#1f2937",
      border: `2px solid ${active ? "#f97316" : "#374151"}`,
    }}>
      <span style={{ fontSize: 22 }}>{active ? "🔥" : "💀"}</span>
      <div>
        <div style={{ fontSize: 22, fontWeight: 800, color: active ? "#fb923c" : "#6b7280", lineHeight: 1 }}>
          {streak}
        </div>
        <div style={{ fontSize: 10, color: "#9ca3af" }}>días</div>
      </div>
    </div>
  );
}
