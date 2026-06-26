import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine
} from "recharts";
import { scoreToColor } from "../theme";

export default function TrendLine({ data }) {
  const chartData = data.map((d) => ({
    date: d.date.slice(5),
    score: d.composite_score ?? null,
  })).filter((d) => d.score !== null);

  if (!chartData.length) return <p style={{ color: "#6b7280", textAlign: "center", padding: "2rem" }}>Sin datos aún</p>;

  return (
    <div style={{ width: "100%", height: 160 }}>
      <ResponsiveContainer>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
          <XAxis dataKey="date" tick={{ fill: "#6b7280", fontSize: 10 }} interval="preserveStartEnd" />
          <YAxis domain={[0, 100]} tick={{ fill: "#6b7280", fontSize: 10 }} width={28} />
          <ReferenceLine y={70} stroke="#374151" strokeDasharray="4 2" />
          <Tooltip
            contentStyle={{ backgroundColor: "#111827", border: "1px solid #374151", borderRadius: 8 }}
            labelStyle={{ color: "#9ca3af" }}
            formatter={(v) => [`${v}`, "Score"]}
          />
          <Line
            type="monotone"
            dataKey="score"
            stroke="#3b82f6"
            strokeWidth={2}
            dot={{ r: 3, fill: "#3b82f6" }}
            connectNulls={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
