import { useEffect, useState } from "react";
import { api } from "../api";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend,
} from "recharts";
import { DollarSign, TrendingUp, TrendingDown, Zap, PiggyBank, Plus, Target } from "lucide-react";

const PIE_COLORS = ["#3b82f6","#22c55e","#f59e0b","#a855f7","#ef4444","#06b6d4","#f97316","#84cc16"];

const DEFAULT_BUDGETS = {
  Renta:   200,
  Comida:  250,
  Tools:   100,
  Fitness:  80,
  Otros:   150,
};

/* ── Helpers ────────────────────────────────── */
function fmt(n) { return (n ?? 0).toFixed(0); }

function SummaryCard({ Icon, label, value, color, sub }) {
  return (
    <div className="stat-card">
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
        <div style={{ width: 28, height: 28, borderRadius: 7, background: `${color}18`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Icon size={14} color={color} />
        </div>
        <span style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em" }}>{label}</span>
      </div>
      <div style={{ fontSize: 26, fontWeight: 900, color, lineHeight: 1 }}>${fmt(value)}</div>
      {sub && <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 3 }}>{sub}</div>}
    </div>
  );
}

function BudgetSlider({ category, label, spent, budget, onChange }) {
  const pct  = budget > 0 ? Math.min(100, (spent / budget) * 100) : 0;
  const over = pct > 100;
  const col  = over ? "#ef4444" : pct > 80 ? "#f59e0b" : "#22c55e";

  return (
    <div style={{ marginBottom: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>{label}</span>
        <span style={{ fontSize: 12, color: col, fontWeight: 700 }}>
          ${fmt(spent)} <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>/ ${budget}</span>
          {over && <span style={{ fontSize: 10, marginLeft: 4 }}>⚠️</span>}
        </span>
      </div>
      {/* Spent progress bar */}
      <div style={{ height: 5, borderRadius: 3, background: "var(--bg-elevated)", overflow: "hidden", marginBottom: 6 }}>
        <div style={{ height: 5, borderRadius: 3, background: col, width: `${Math.min(100, pct)}%`, transition: "width 0.5s" }} />
      </div>
      {/* Budget slider */}
      <input
        type="range"
        min={0} max={1000} step={10}
        value={budget}
        onChange={(e) => onChange(category, parseInt(e.target.value))}
        style={{ width: "100%", accentColor: col }}
      />
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "var(--text-muted)" }}>
        <span>$0</span>
        <span style={{ color: col }}>{Math.round(pct)}% usado</span>
        <span>$1000</span>
      </div>
    </div>
  );
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "#1e293b", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 12px", fontSize: 12 }}>
      <div style={{ color: "var(--text-muted)", marginBottom: 4 }}>{label}</div>
      {payload.map((p) => (
        <div key={p.name} style={{ color: p.color, fontWeight: 700 }}>
          {p.name}: ${fmt(p.value)}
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
      <div style={{ color: "var(--text)" }}>${fmt(payload[0]?.value)}</div>
    </div>
  );
}

export default function Finance() {
  const [summary,  setSummary]  = useState(null);
  const [entries,  setEntries]  = useState([]);
  const [goals,    setGoals]    = useState([]);
  const [months,   setMonths]   = useState([]);
  const [month,    setMonth]    = useState(new Date().toISOString().slice(0, 7));
  const [form,     setForm]     = useState({ type: "ingreso", amount: "", category: "", description: "" });
  const [showGoal, setShowGoal] = useState(false);
  const [goalForm, setGoalForm] = useState({ name: "", target_amount: "", current_amount: "", deadline: "" });
  const [budgets,  setBudgets]  = useState(() => {
    try { return JSON.parse(localStorage.getItem("lifeos-budgets") || "null") || DEFAULT_BUDGETS; }
    catch { return DEFAULT_BUDGETS; }
  });

  useEffect(() => {
    api.financeSummary(month).then(setSummary);
    api.financeEntries(month).then(setEntries);
    api.financeGoals().then(setGoals);

    const now = new Date();
    Promise.all(
      Array.from({ length: 6 }, (_, i) => {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const m = d.toISOString().slice(0, 7);
        return api.financeSummary(m).then((s) => ({
          month: m.slice(5),
          ingresos: s?.ingresos_total ?? 0,
          gastos:   s?.gastos_total   ?? 0,
          bot_pnl:  s?.bot_pnl_total  ?? 0,
        }));
      })
    ).then((r) => setMonths(r.reverse()));
  }, [month]);

  function updateBudget(category, value) {
    const next = { ...budgets, [category]: value };
    setBudgets(next);
    localStorage.setItem("lifeos-budgets", JSON.stringify(next));
  }

  async function addEntry() {
    if (!form.amount) return;
    await api.addFinanceEntry({ month, ...form, amount: parseFloat(form.amount) });
    setForm({ type: "ingreso", amount: "", category: "", description: "" });
    api.financeSummary(month).then(setSummary);
    api.financeEntries(month).then(setEntries);
  }

  async function addGoal() {
    if (!goalForm.name || !goalForm.target_amount) return;
    await api.addGoal({ ...goalForm, target_amount: parseFloat(goalForm.target_amount), current_amount: parseFloat(goalForm.current_amount || 0) });
    setGoalForm({ name: "", target_amount: "", current_amount: "", deadline: "" });
    setShowGoal(false);
    api.financeGoals().then(setGoals);
  }

  /* Derive spending by category from entries */
  const spendByCategory = entries
    .filter((e) => e.type === "gasto")
    .reduce((acc, e) => {
      const cat = e.category || "Otros";
      acc[cat] = (acc[cat] ?? 0) + e.amount;
      return acc;
    }, {});

  const pieData = Object.entries(spendByCategory)
    .sort(([, a], [, b]) => b - a)
    .map(([name, value]) => ({ name, value: parseFloat(value.toFixed(2)) }));

  const savingsRate = summary && summary.ingresos_total > 0
    ? Math.round(((summary.ingresos_total - summary.gastos_total) / summary.ingresos_total) * 100)
    : 0;

  const monthOptions = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(new Date().getFullYear(), new Date().getMonth() - i, 1);
    return d.toISOString().slice(0, 7);
  });

  return (
    <div style={{ padding: "24px 20px 32px" }}>
      <div className="page-wrapper">

        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: "#f1f5f9", letterSpacing: "-0.02em" }}>Finanzas</h1>
            <p style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 2 }}>Control de ingresos, gastos y metas</p>
          </div>
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="input-base"
            style={{ width: "auto", padding: "8px 12px" }}
          >
            {monthOptions.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </div>

        {/* Summary cards */}
        <div className="grid-4" style={{ marginBottom: 24 }}>
          <SummaryCard Icon={TrendingUp}   label="Ingresos"  value={summary?.ingresos_total}  color="#22c55e" />
          <SummaryCard Icon={TrendingDown} label="Gastos"    value={summary?.gastos_total}    color="#ef4444" />
          <SummaryCard Icon={Zap}          label="Bot P&L"   value={summary?.bot_pnl_total}   color={summary?.bot_pnl_total >= 0 ? "#3b82f6" : "#ef4444"} />
          <SummaryCard Icon={DollarSign}   label="Saldo neto" value={summary?.saldo_neto}     color={summary?.saldo_neto >= 0 ? "#22c55e" : "#ef4444"}
            sub={`Ahorro: ${savingsRate}%`} />
        </div>

        {/* Charts row */}
        <div className="desktop-cols-2" style={{ marginBottom: 24 }}>

          {/* Pie chart: spending by category */}
          <div className="chart-panel">
            <h3>Gastos por categoría — {month}</h3>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%" cy="50%"
                    innerRadius={55} outerRadius={90}
                    paddingAngle={3}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={{ stroke: "#475569", strokeWidth: 1 }}
                  >
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<PieTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: 220, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)", fontSize: 13 }}>
                Sin gastos registrados
              </div>
            )}
          </div>

          {/* Area chart: 6-month trend */}
          <div className="chart-panel">
            <h3>Tendencia 6 meses</h3>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={months}>
                <defs>
                  <linearGradient id="ingGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#22c55e" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gasGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#ef4444" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 10 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: "#64748b", fontSize: 10 }} tickLine={false} axisLine={false} width={40} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 11, color: "#64748b", paddingTop: 4 }} />
                <Area type="monotone" dataKey="ingresos" name="Ingresos" stroke="#22c55e" strokeWidth={2} fill="url(#ingGrad)" dot={false} />
                <Area type="monotone" dataKey="gastos"   name="Gastos"   stroke="#ef4444" strokeWidth={2} fill="url(#gasGrad)"   dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Budget controls */}
        <div className="chart-panel" style={{ marginBottom: 24 }}>
          <h3>Control de presupuesto mensual</h3>
          <div className="desktop-cols-2">
            {Object.entries(budgets).map(([cat, budget]) => (
              <BudgetSlider
                key={cat}
                category={cat}
                label={cat}
                spent={spendByCategory[cat] ?? 0}
                budget={budget}
                onChange={updateBudget}
              />
            ))}
          </div>
          <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 8 }}>
            Arrastrá los sliders para ajustar tu presupuesto. Se guarda automáticamente.
          </div>
        </div>

        {/* Goals */}
        <div className="chart-panel" style={{ marginBottom: 24 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h3 style={{ margin: 0 }}>Metas financieras</h3>
            <button className="btn btn-ghost" style={{ fontSize: 12 }} onClick={() => setShowGoal(!showGoal)}>
              <Plus size={13} /> Nueva meta
            </button>
          </div>

          {showGoal && (
            <div style={{ background: "var(--bg-elevated)", borderRadius: "var(--radius-sm)", padding: 16, marginBottom: 16, display: "flex", flexDirection: "column", gap: 10 }}>
              <input className="input-base" placeholder="Nombre de la meta" value={goalForm.name}
                onChange={(e) => setGoalForm({ ...goalForm, name: e.target.value })} />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <input className="input-base" type="number" placeholder="Target ($)" value={goalForm.target_amount}
                  onChange={(e) => setGoalForm({ ...goalForm, target_amount: e.target.value })} />
                <input className="input-base" type="number" placeholder="Actual ($)" value={goalForm.current_amount}
                  onChange={(e) => setGoalForm({ ...goalForm, current_amount: e.target.value })} />
              </div>
              <input className="input-base" type="date" value={goalForm.deadline}
                onChange={(e) => setGoalForm({ ...goalForm, deadline: e.target.value })} />
              <button className="btn btn-primary" onClick={addGoal}>Guardar meta</button>
            </div>
          )}

          {goals.length === 0 && !showGoal && (
            <div style={{ color: "var(--text-muted)", fontSize: 13, textAlign: "center", padding: "20px 0" }}>
              No hay metas. Agregá una.
            </div>
          )}

          {goals.map((g) => {
            const col = g.progress_pct >= 75 ? "#22c55e" : g.progress_pct >= 40 ? "#f59e0b" : "#ef4444";
            return (
              <div key={g.id} style={{ marginBottom: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Target size={13} color={col} />
                    <span style={{ fontSize: 14, fontWeight: 600, color: "var(--text)" }}>{g.name}</span>
                  </div>
                  <span style={{ fontSize: 13, fontWeight: 700, color: col }}>{g.progress_pct?.toFixed(0)}%</span>
                </div>
                <div style={{ height: 6, borderRadius: 3, background: "var(--bg-elevated)" }}>
                  <div style={{ height: 6, borderRadius: 3, background: col, width: `${Math.min(100, g.progress_pct ?? 0)}%`, transition: "width 0.5s" }} />
                </div>
                <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 3 }}>
                  ${fmt(g.current_amount)} / ${fmt(g.target_amount)}
                  {g.deadline && ` · hasta ${g.deadline}`}
                </div>
              </div>
            );
          })}
        </div>

        {/* Add entry */}
        <div className="chart-panel">
          <h3>Agregar entrada</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <select className="input-base" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="ingreso">Ingreso</option>
              <option value="gasto">Gasto</option>
              <option value="bot_pnl">Bot P&L</option>
            </select>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <input className="input-base" type="number" placeholder="Monto (USD)"
                value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
              <input className="input-base" placeholder="Categoría"
                value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            </div>
            <input className="input-base" placeholder="Descripción (opcional)"
              value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <button className="btn btn-primary" onClick={addEntry}>
              <Plus size={14} /> Guardar
            </button>
          </div>

          {/* Recent entries */}
          {entries.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em" }}>
                Últimas entradas
              </div>
              {entries.slice(0, 8).map((e) => (
                <div key={e.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border-soft)", fontSize: 13 }}>
                  <div>
                    <span style={{ color: "var(--text)" }}>{e.category || e.type}</span>
                    {e.description && <span style={{ color: "var(--text-muted)", marginLeft: 6 }}>— {e.description}</span>}
                  </div>
                  <span style={{ fontWeight: 700, color: e.type === "ingreso" ? "#22c55e" : e.type === "bot_pnl" ? "#3b82f6" : "#ef4444" }}>
                    {e.type === "gasto" ? "-" : "+"}${fmt(e.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
