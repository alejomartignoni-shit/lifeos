export const DOMAIN_COLORS = {
  salud: "#22c55e",
  foco: "#3b82f6",
  dinero: "#f59e0b",
  contenido: "#a855f7",
};

export const DOMAIN_LABELS = {
  salud: "Salud",
  foco: "Foco",
  dinero: "Dinero",
  contenido: "Contenido",
};

export const DOMAIN_ICONS = {
  salud: "💪",
  foco: "🧠",
  dinero: "💰",
  contenido: "🎯",
};

export function scoreToColor(score) {
  if (score === null || score === undefined) return "#1f2937";
  if (score >= 85) return "#22c55e";
  if (score >= 65) return "#3b82f6";
  if (score >= 45) return "#f59e0b";
  if (score >= 25) return "#ef4444";
  return "#374151";
}

export function scoreToEmoji(score) {
  if (score === null || score === undefined) return "❓";
  if (score >= 90) return "🐉";
  if (score >= 80) return "🦁";
  if (score >= 70) return "🦊";
  if (score >= 60) return "🐺";
  if (score >= 50) return "🐱";
  if (score >= 40) return "🐢";
  if (score >= 30) return "🐌";
  if (score >= 15) return "😵";
  return "🤡";
}
