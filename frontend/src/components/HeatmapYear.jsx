import { scoreToColor } from "../theme";

const MONTHS = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
const DAY_SIZE = 11;
const DAY_GAP = 2;

export default function HeatmapYear({ data }) {
  if (!data || !data.length) return <p style={{ color: "#6b7280", textAlign: "center" }}>Sin datos</p>;

  // Group by week
  const startDate = new Date(data[0].date);
  const dayOfWeek = startDate.getDay();
  const weeks = [];
  let week = Array(dayOfWeek).fill(null);

  data.forEach((d) => {
    week.push(d);
    if (week.length === 7) {
      weeks.push(week);
      week = [];
    }
  });
  if (week.length) weeks.push([...week, ...Array(7 - week.length).fill(null)]);

  // Month labels
  const monthLabels = [];
  let lastMonth = -1;
  weeks.forEach((w, wi) => {
    const firstReal = w.find((d) => d !== null);
    if (firstReal) {
      const month = new Date(firstReal.date).getMonth();
      if (month !== lastMonth) {
        monthLabels.push({ week: wi, label: MONTHS[month] });
        lastMonth = month;
      }
    }
  });

  const totalWidth = weeks.length * (DAY_SIZE + DAY_GAP);

  return (
    <div style={{ overflowX: "auto", paddingBottom: 8 }}>
      <svg width={totalWidth + 4} height={7 * (DAY_SIZE + DAY_GAP) + 20}>
        {/* Month labels */}
        {monthLabels.map(({ week: wi, label }) => (
          <text
            key={label}
            x={wi * (DAY_SIZE + DAY_GAP)}
            y={10}
            fill="#6b7280"
            fontSize={9}
          >
            {label}
          </text>
        ))}
        {/* Day squares */}
        {weeks.map((week, wi) =>
          week.map((day, di) => {
            if (!day) return null;
            const color = scoreToColor(day.score);
            return (
              <rect
                key={`${wi}-${di}`}
                x={wi * (DAY_SIZE + DAY_GAP)}
                y={di * (DAY_SIZE + DAY_GAP) + 14}
                width={DAY_SIZE}
                height={DAY_SIZE}
                rx={2}
                fill={color}
                opacity={day.score === null ? 0.2 : 0.9}
              >
                <title>{day.date}: {day.score !== null ? `${day.score}` : "sin dato"}</title>
              </rect>
            );
          })
        )}
      </svg>
      <div style={{ display: "flex", gap: 8, marginTop: 8, alignItems: "center", fontSize: 10, color: "#6b7280" }}>
        <span>Menos</span>
        {[0, 30, 50, 70, 90].map((s) => (
          <div key={s} style={{ width: 11, height: 11, borderRadius: 2, backgroundColor: scoreToColor(s) }} />
        ))}
        <span>Más</span>
      </div>
    </div>
  );
}
