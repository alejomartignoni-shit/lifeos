import { useEffect, useState } from "react";
import { api } from "../api";
import { scoreToEmoji, scoreToColor } from "../theme";
import DomainRadar from "../components/DomainRadar";
import TrendLine from "../components/TrendLine";
import StreakBadge from "../components/StreakBadge";
import DomainCard from "../components/DomainCard";

export default function Home() {
  const [today, setToday] = useState(null);
  const [streak, setStreak] = useState(null);
  const [levels, setLevels] = useState(null);
  const [weekly, setWeekly] = useState(null);
  const [monthly, setMonthly] = useState(null);
  const [prevMonthly, setPrevMonthly] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const now = new Date();
    const thisMonth = now.toISOString().slice(0, 7);
    const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevMonth = prevDate.toISOString().slice(0, 7);

    Promise.all([
      api.today(),
      api.streak(),
      api.levels(),
      api.weeklyScores(),
      api.monthlyScores(thisMonth),
      api.monthlyScores(prevMonth),
      api.history(30),
    ]).then(([t, s, l, w, m, pm, h]) => {
      setToday(t);
      setStreak(s);
      setLevels(l);
      setWeekly(w);
      setMonthly(m);
      setPrevMonthly(pm);
      setHistory(h);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ textAlign: "center", padding: "4rem", color: "#6b7280" }}>Cargando...</div>;

  const score = today?.composite_score ?? weekly?.week_score_0_100 ?? 0;
  const domainScores = today?.domain_scores ?? weekly?.domain_breakdown ?? {};

  return (
    <div style={{ padding: "0 16px 100px" }}>
      {/* Header score */}
      <div style={{ textAlign: "center", padding: "24px 0 16px" }}>
        <div style={{ fontSize: 72, lineHeight: 1 }}>{scoreToEmoji(score)}</div>
        <div style={{
          fontSize: 64,
          fontWeight: 900,
          color: scoreToColor(score),
          lineHeight: 1.1,
        }}>
          {Math.round(score)}
        </div>
        <div style={{ fontSize: 14, color: "#6b7280", marginTop: 4 }}>Score semanal</div>
        {!today && (
          <div style={{
            marginTop: 12,
            padding: "8px 16px",
            borderRadius: 999,
            backgroundColor: "#1e3a5f",
            display: "inline-block",
            fontSize: 13,
            color: "#93c5fd",
          }}>
            ¡Hacé tu check-in de hoy!
          </div>
        )}
      </div>

      {/* Streak */}
      {streak && (
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 20 }}>
          <StreakBadge streak={streak.current_streak} active={streak.streak_active_today} />
        </div>
      )}

      {/* Domain cards */}
      {levels && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 20 }}>
          {Object.entries(levels).map(([domain, info]) => (
            <DomainCard
              key={domain}
              domain={domain}
              level={info.level}
              xp={info.xp}
              xpToNext={info.xp_to_next}
              score={domainScores[domain]}
            />
          ))}
        </div>
      )}

      {/* Radar chart */}
      <div style={{ backgroundColor: "#111827", borderRadius: 16, padding: "16px", marginBottom: 16 }}>
        <h3 style={{ fontSize: 14, color: "#9ca3af", margin: "0 0 12px 0" }}>📡 Radar mensual</h3>
        <DomainRadar
          current={monthly?.domain_averages}
          previous={prevMonthly?.domain_averages}
        />
      </div>

      {/* Trend */}
      <div style={{ backgroundColor: "#111827", borderRadius: 16, padding: "16px" }}>
        <h3 style={{ fontSize: 14, color: "#9ca3af", margin: "0 0 12px 0" }}>📈 Últimos 30 días</h3>
        <TrendLine data={history} />
      </div>
    </div>
  );
}
