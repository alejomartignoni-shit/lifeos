import { useState } from "react";
import { api } from "../api";
import { DOMAIN_COLORS, DOMAIN_ICONS, DOMAIN_LABELS } from "../theme";

const QUESTIONS = {
  salud: [
    { key: "ejercicio", label: "¿Hice ejercicio hoy?", type: "bool" },
    { key: "sueno_horas", label: "Horas de sueño", type: "number", placeholder: "7.5", min: 0, max: 24 },
    { key: "agua", label: "¿Tomé suficiente agua?", type: "bool" },
    { key: "comida_limpia", label: "¿Comí limpio?", type: "bool" },
  ],
  foco: [
    { key: "deep_work_horas", label: "Horas de trabajo profundo", type: "number", placeholder: "4", min: 0, max: 16 },
    { key: "sin_redes", label: "¿Sin redes sociales?", type: "bool" },
  ],
  dinero: [
    { key: "gasto_registrado", label: "¿Registré mis gastos?", type: "bool" },
    { key: "dentro_budget", label: "¿Estuve dentro del budget?", type: "bool" },
  ],
  contenido: [
    { key: "post_publicado", label: "¿Publiqué contenido hoy?", type: "bool" },
    { key: "dms_enviados", label: "DMs enviados (Fidel)", type: "number", placeholder: "5", min: 0, max: 100 },
    { key: "outreach_completado", label: "¿Completé el outreach?", type: "bool" },
  ],
};

function BoolToggle({ value, onChange }) {
  return (
    <div style={{ display: "flex", gap: 8 }}>
      {[true, false].map((v) => (
        <button
          key={String(v)}
          onClick={() => onChange(v)}
          style={{
            flex: 1,
            padding: "10px",
            borderRadius: 10,
            border: `2px solid ${value === v ? (v ? "#22c55e" : "#ef4444") : "#374151"}`,
            backgroundColor: value === v ? (v ? "#14532d" : "#450a0a") : "#111827",
            color: value === v ? (v ? "#86efac" : "#fca5a5") : "#6b7280",
            fontWeight: 700,
            fontSize: 14,
            cursor: "pointer",
          }}
        >
          {v ? "✓ Sí" : "✗ No"}
        </button>
      ))}
    </div>
  );
}

export default function CheckIn() {
  const [answers, setAnswers] = useState({ salud: {}, foco: {}, dinero: {}, contenido: {} });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const today = new Date().toISOString().slice(0, 10);

  function setAnswer(domain, key, value) {
    setAnswers((prev) => ({
      ...prev,
      [domain]: { ...prev[domain], [key]: value },
    }));
  }

  async function submit() {
    setLoading(true);
    setError(null);
    try {
      const res = await api.submitCheckin({ date: today, ...answers });
      setResult(res);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  if (result) {
    return (
      <div style={{ padding: "24px 16px 100px", textAlign: "center" }}>
        <div style={{ fontSize: 64 }}>🎉</div>
        <div style={{ fontSize: 48, fontWeight: 900, color: "#3b82f6", marginTop: 8 }}>
          {Math.round(result.composite_score)}
        </div>
        <div style={{ color: "#9ca3af", marginBottom: 16 }}>Score de hoy</div>

        {result.level_ups?.length > 0 && (
          <div style={{ backgroundColor: "#1c1917", borderRadius: 12, padding: 16, marginBottom: 16 }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: "#fbbf24" }}>⬆️ ¡Subiste de nivel!</div>
            {result.level_ups.map((lu) => (
              <div key={lu.domain} style={{ color: DOMAIN_COLORS[lu.domain], marginTop: 4 }}>
                {DOMAIN_ICONS[lu.domain]} {DOMAIN_LABELS[lu.domain]} → Nivel {lu.new_level}
              </div>
            ))}
          </div>
        )}

        <div style={{ backgroundColor: "#111827", borderRadius: 12, padding: 16, marginBottom: 20 }}>
          <div style={{ fontSize: 14, color: "#9ca3af", marginBottom: 12 }}>Scores por dominio</div>
          {Object.entries(result.domain_scores).map(([d, s]) => (
            <div key={d} style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <span style={{ color: "#9ca3af" }}>{DOMAIN_ICONS[d]} {DOMAIN_LABELS[d]}</span>
              <span style={{ color: DOMAIN_COLORS[d], fontWeight: 700 }}>{Math.round(s)}</span>
            </div>
          ))}
        </div>

        <div style={{ fontSize: 16, color: "#f97316" }}>
          🔥 Racha: {result.streak.current_streak} días
        </div>

        <button
          onClick={() => setResult(null)}
          style={{
            marginTop: 20, padding: "12px 32px", borderRadius: 10,
            backgroundColor: "#1f2937", border: "none", color: "#9ca3af",
            fontSize: 14, cursor: "pointer",
          }}
        >
          Nuevo check-in
        </button>
      </div>
    );
  }

  return (
    <div style={{ padding: "16px 16px 100px" }}>
      <div style={{ fontSize: 18, fontWeight: 700, color: "#f9fafb", marginBottom: 4 }}>
        Check-in diario
      </div>
      <div style={{ fontSize: 13, color: "#6b7280", marginBottom: 20 }}>{today}</div>

      {Object.entries(QUESTIONS).map(([domain, qs]) => (
        <div key={domain} style={{ marginBottom: 24 }}>
          <div style={{
            display: "flex", alignItems: "center", gap: 8,
            marginBottom: 12, paddingBottom: 8,
            borderBottom: `1px solid ${DOMAIN_COLORS[domain]}33`
          }}>
            <span style={{ fontSize: 20 }}>{DOMAIN_ICONS[domain]}</span>
            <span style={{ fontWeight: 700, color: DOMAIN_COLORS[domain] }}>{DOMAIN_LABELS[domain]}</span>
          </div>
          {qs.map((q) => (
            <div key={q.key} style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 13, color: "#d1d5db", marginBottom: 6 }}>{q.label}</div>
              {q.type === "bool" ? (
                <BoolToggle
                  value={answers[domain][q.key]}
                  onChange={(v) => setAnswer(domain, q.key, v)}
                />
              ) : (
                <input
                  type="number"
                  placeholder={q.placeholder}
                  min={q.min}
                  max={q.max}
                  step="0.5"
                  value={answers[domain][q.key] ?? ""}
                  onChange={(e) => setAnswer(domain, q.key, e.target.value ? parseFloat(e.target.value) : null)}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: 10,
                    border: "2px solid #374151",
                    backgroundColor: "#111827",
                    color: "#f9fafb",
                    fontSize: 16,
                    boxSizing: "border-box",
                  }}
                />
              )}
            </div>
          ))}
        </div>
      ))}

      {error && (
        <div style={{ color: "#ef4444", fontSize: 13, marginBottom: 12 }}>{error}</div>
      )}

      <button
        onClick={submit}
        disabled={loading}
        style={{
          width: "100%",
          padding: "16px",
          borderRadius: 12,
          backgroundColor: loading ? "#374151" : "#2563eb",
          border: "none",
          color: "#fff",
          fontSize: 16,
          fontWeight: 700,
          cursor: loading ? "not-allowed" : "pointer",
        }}
      >
        {loading ? "Guardando..." : "✓ Completar check-in"}
      </button>
    </div>
  );
}
