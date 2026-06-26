import { useEffect, useState } from "react";
import { api } from "../api";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

function ProgressBar({ value, max, color }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div style={{ height: 8, backgroundColor: "#1f2937", borderRadius: 4, overflow: "hidden" }}>
      <div style={{ height: 8, width: `${pct}%`, backgroundColor: color, borderRadius: 4, transition: "width 0.4s" }} />
    </div>
  );
}

function Num({ value, positive, prefix = "$" }) {
  const color = positive ? "#22c55e" : value > 0 ? "#ef4444" : "#6b7280";
  return <span style={{ color, fontWeight: 700 }}>{prefix}{value?.toFixed(0) ?? "0"}</span>;
}

export default function Finance() {
  const [summary, setSummary] = useState(null);
  const [goals, setGoals] = useState([]);
  const [months, setMonths] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ type: "ingreso", amount: "", category: "", description: "" });
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));

  useEffect(() => {
    api.financeSummary(month).then(setSummary);
    api.financeGoals().then(setGoals);

    // Last 6 months
    const now = new Date();
    const promises = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const m = d.toISOString().slice(0, 7);
      return api.financeSummary(m).then((s) => ({ month: m.slice(5), ...s }));
    });
    Promise.all(promises).then((r) => setMonths(r.reverse()));
  }, [month]);

  async function addEntry() {
    await api.addFinanceEntry({ month, ...form, amount: parseFloat(form.amount) });
    setShowAdd(false);
    setForm({ type: "ingreso", amount: "", category: "", description: "" });
    api.financeSummary(month).then(setSummary);
  }

  return (
    <div style={{ padding: "16px 16px 100px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: "#f9fafb", margin: 0 }}>💰 Finanzas</h2>
        <select
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          style={{ backgroundColor: "#1f2937", border: "1px solid #374151", color: "#9ca3af", padding: "6px 10px", borderRadius: 8, fontSize: 13 }}
        >
          {Array.from({ length: 12 }, (_, i) => {
            const d = new Date(new Date().getFullYear(), new Date().getMonth() - i, 1);
            const v = d.toISOString().slice(0, 7);
            return <option key={v} value={v}>{v}</option>;
          })}
        </select>
      </div>

      {/* Summary cards */}
      {summary && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
          {[
            { label: "Ingresos", val: summary.ingresos_total, pos: true },
            { label: "Gastos", val: summary.gastos_total, pos: false },
            { label: "P&L Bots", val: summary.bot_pnl_total, pos: summary.bot_pnl_total >= 0 },
            { label: "Saldo neto", val: summary.saldo_neto, pos: summary.saldo_neto >= 0 },
          ].map(({ label, val, pos }) => (
            <div key={label} style={{ backgroundColor: "#111827", borderRadius: 12, padding: "14px 16px" }}>
              <div style={{ fontSize: 11, color: "#6b7280", marginBottom: 4 }}>{label}</div>
              <Num value={val} positive={pos} />
            </div>
          ))}
        </div>
      )}

      {/* Monthly bar chart */}
      {months.length > 0 && (
        <div style={{ backgroundColor: "#111827", borderRadius: 16, padding: 16, marginBottom: 20 }}>
          <div style={{ fontSize: 13, color: "#9ca3af", marginBottom: 12 }}>Últimos 6 meses</div>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={months}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="month" tick={{ fill: "#6b7280", fontSize: 10 }} />
              <YAxis tick={{ fill: "#6b7280", fontSize: 10 }} width={40} />
              <Tooltip contentStyle={{ backgroundColor: "#1f2937", border: "none" }} />
              <Bar dataKey="ingresos_total" name="Ingresos" fill="#22c55e" radius={[3, 3, 0, 0]} />
              <Bar dataKey="gastos_total" name="Gastos" fill="#ef4444" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Goals */}
      {goals.length > 0 && (
        <div style={{ backgroundColor: "#111827", borderRadius: 16, padding: 16, marginBottom: 20 }}>
          <div style={{ fontSize: 13, color: "#9ca3af", marginBottom: 12 }}>🎯 Metas</div>
          {goals.map((g) => (
            <div key={g.id} style={{ marginBottom: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ fontSize: 13, color: "#d1d5db" }}>{g.name}</span>
                <span style={{ fontSize: 12, color: "#9ca3af" }}>{g.progress_pct?.toFixed(0)}%</span>
              </div>
              <ProgressBar value={g.current_amount} max={g.target_amount} color={g.on_track ? "#22c55e" : "#f59e0b"} />
              <div style={{ fontSize: 11, color: "#6b7280", marginTop: 2 }}>
                ${g.current_amount?.toFixed(0)} / ${g.target_amount?.toFixed(0)}
                {g.deadline && ` · hasta ${g.deadline}`}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add entry */}
      <button
        onClick={() => setShowAdd(!showAdd)}
        style={{
          width: "100%", padding: "12px", borderRadius: 12,
          backgroundColor: "#1e3a5f", border: "none", color: "#93c5fd",
          fontSize: 14, fontWeight: 700, cursor: "pointer", marginBottom: showAdd ? 12 : 0,
        }}
      >
        + Agregar entrada
      </button>

      {showAdd && (
        <div style={{ backgroundColor: "#111827", borderRadius: 12, padding: 16 }}>
          <select
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
            style={{ width: "100%", padding: "10px", borderRadius: 8, backgroundColor: "#1f2937", border: "1px solid #374151", color: "#f9fafb", marginBottom: 10, fontSize: 14 }}
          >
            <option value="ingreso">Ingreso</option>
            <option value="gasto">Gasto</option>
            <option value="bot_pnl">P&L Bot</option>
          </select>
          <input
            type="number"
            placeholder="Monto (USD)"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            style={{ width: "100%", padding: "10px", borderRadius: 8, backgroundColor: "#1f2937", border: "1px solid #374151", color: "#f9fafb", marginBottom: 10, fontSize: 14, boxSizing: "border-box" }}
          />
          <input
            placeholder="Categoría (ej: Fidel, Groceries)"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            style={{ width: "100%", padding: "10px", borderRadius: 8, backgroundColor: "#1f2937", border: "1px solid #374151", color: "#f9fafb", marginBottom: 10, fontSize: 14, boxSizing: "border-box" }}
          />
          <button
            onClick={addEntry}
            style={{
              width: "100%", padding: "12px", borderRadius: 10,
              backgroundColor: "#2563eb", border: "none", color: "#fff",
              fontSize: 14, fontWeight: 700, cursor: "pointer",
            }}
          >
            Guardar
          </button>
        </div>
      )}
    </div>
  );
}
