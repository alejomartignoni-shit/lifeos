const BASE = import.meta.env.VITE_API_URL || "";

async function req(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Error de red");
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  health: () => req("/api/health"),
  today: () => req("/api/checkin/today"),
  submitCheckin: (data) => req("/api/checkin", { method: "POST", body: JSON.stringify(data) }),
  history: (days = 30) => req(`/api/checkin/history?days=${days}`),
  streak: () => req("/api/streak"),
  levels: () => req("/api/levels"),
  weeklyScores: () => req("/api/scores/weekly"),
  monthlyScores: (month) => req(`/api/scores/monthly?month=${month}`),
  annualScores: (year) => req(`/api/scores/annual?year=${year}`),
  financeSummary: (month) => req(`/api/finance/summary?month=${month}`),
  financeEntries: (month) => req(`/api/finance/entries?month=${month}`),
  addFinanceEntry: (data) => req("/api/finance", { method: "POST", body: JSON.stringify(data) }),
  financeGoals: () => req("/api/finance/goals"),
  addGoal: (data) => req("/api/finance/goals", { method: "POST", body: JSON.stringify(data) }),
  updateGoal: (id, data) => req(`/api/finance/goals/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  tasks: () => req("/api/tasks"),
  addTask: (data) => req("/api/tasks", { method: "POST", body: JSON.stringify(data) }),
  updateTask: (id, data) => req(`/api/tasks/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  projects: () => req("/api/projects"),
  pushPublicKey: () => req("/api/push/public-key").catch(() => null),
  subscribePush: (sub) => req("/api/push/subscribe", { method: "POST", body: JSON.stringify(sub) }),
  demoSeed: () => req("/api/demo-seed", { method: "POST" }),
};
