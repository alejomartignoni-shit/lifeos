import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Legend, Tooltip
} from "recharts";
import { DOMAIN_LABELS } from "../theme";

export default function DomainRadar({ current, previous }) {
  const domains = ["salud", "foco", "dinero", "contenido"];
  const data = domains.map((d) => ({
    domain: DOMAIN_LABELS[d],
    este_mes: Math.round(current?.[d] ?? 0),
    mes_anterior: Math.round(previous?.[d] ?? 0),
  }));

  return (
    <div style={{ width: "100%", height: 260 }}>
      <ResponsiveContainer>
        <RadarChart data={data}>
          <PolarGrid stroke="#374151" />
          <PolarAngleAxis dataKey="domain" tick={{ fill: "#9ca3af", fontSize: 12 }} />
          <PolarRadiusAxis angle={90} domain={[0, 100]} tick={false} />
          {previous && (
            <Radar
              name="Mes anterior"
              dataKey="mes_anterior"
              stroke="#4b5563"
              fill="#4b5563"
              fillOpacity={0.2}
            />
          )}
          <Radar
            name="Este mes"
            dataKey="este_mes"
            stroke="#3b82f6"
            fill="#3b82f6"
            fillOpacity={0.4}
          />
          <Tooltip
            contentStyle={{ backgroundColor: "#1f2937", border: "1px solid #374151", borderRadius: 8 }}
            labelStyle={{ color: "#f9fafb" }}
          />
          <Legend wrapperStyle={{ fontSize: 12, color: "#9ca3af" }} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
