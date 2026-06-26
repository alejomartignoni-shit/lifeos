import { useState, useEffect } from "react";
import Home from "./pages/Home";
import CheckIn from "./pages/CheckIn";
import Finance from "./pages/Finance";
import Annual from "./pages/Annual";
import { api } from "./api";
import {
  Home as HomeIcon, CheckSquare, DollarSign, Calendar,
  Flame, Star, Zap, Database, ChevronRight,
} from "lucide-react";

const NAV = [
  { id: "home",    Icon: HomeIcon,    label: "Home" },
  { id: "checkin", Icon: CheckSquare, label: "Check-in" },
  { id: "finance", Icon: DollarSign,  label: "Finanzas" },
  { id: "annual",  Icon: Calendar,    label: "Anual" },
];

function Sidebar({ active, onNav, hasCheckin, streak, score, onSeedDemo, seeding }) {
  return (
    <aside className="sidebar">
      {/* Logo */}
      <div style={{ padding: "24px 20px 16px", borderBottom: "1px solid var(--border)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10,
            background: "linear-gradient(135deg, #3b82f6, #8b5cf6)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 18,
          }}>🌌</div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#f1f5f9", letterSpacing: "-0.01em" }}>LifeOS</div>
            <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 1 }}>Personal Tracker</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav style={{ flex: 1, padding: "16px 12px", display: "flex", flexDirection: "column", gap: 4 }}>
        {NAV.map(({ id, Icon, label }) => {
          const isActive = active === id;
          const needsBadge = id === "checkin" && !hasCheckin;
          return (
            <button
              key={id}
              onClick={() => onNav(id)}
              style={{
                width: "100%",
                display: "flex", alignItems: "center", gap: 10,
                padding: "10px 14px",
                borderRadius: 10,
                border: "none",
                background: isActive
                  ? "linear-gradient(135deg, rgba(59,130,246,0.15), rgba(139,92,246,0.08))"
                  : "transparent",
                color: isActive ? "#60a5fa" : "var(--text-muted)",
                fontWeight: isActive ? 700 : 500,
                fontSize: 14,
                cursor: "pointer",
                position: "relative",
                textAlign: "left",
                borderLeft: isActive ? "2px solid #3b82f6" : "2px solid transparent",
                transition: "all 0.15s",
              }}
            >
              <Icon size={17} />
              {label}
              {needsBadge && (
                <span style={{
                  marginLeft: "auto",
                  width: 7, height: 7,
                  borderRadius: "50%",
                  background: "#ef4444",
                  display: "block",
                }} />
              )}
              {isActive && <ChevronRight size={14} style={{ marginLeft: "auto", opacity: 0.5 }} />}
            </button>
          );
        })}
      </nav>

      {/* Stats */}
      <div style={{ padding: "12px 20px", borderTop: "1px solid var(--border)" }}>
        {streak !== null && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <Flame size={15} color="#f97316" />
            <span style={{ fontSize: 13, color: "var(--text-muted)" }}>Racha actual</span>
            <span style={{ marginLeft: "auto", fontWeight: 700, color: "#f97316", fontSize: 14 }}>
              {streak}d
            </span>
          </div>
        )}
        {score !== null && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
            <Star size={15} color="#f59e0b" />
            <span style={{ fontSize: 13, color: "var(--text-muted)" }}>Score hoy</span>
            <span style={{ marginLeft: "auto", fontWeight: 700, color: "#f59e0b", fontSize: 14 }}>
              {score}
            </span>
          </div>
        )}
        <button
          onClick={onSeedDemo}
          disabled={seeding}
          style={{
            width: "100%",
            padding: "9px 12px",
            borderRadius: 8,
            border: "1px solid var(--border)",
            background: seeding ? "var(--bg-elevated)" : "transparent",
            color: seeding ? "var(--text-muted)" : "#60a5fa",
            fontSize: 12,
            fontWeight: 600,
            cursor: seeding ? "not-allowed" : "pointer",
            display: "flex", alignItems: "center", gap: 8,
            transition: "all 0.15s",
          }}
        >
          <Database size={13} />
          {seeding ? "Cargando datos..." : "Load Demo Data"}
        </button>
      </div>
    </aside>
  );
}

function BottomNav({ active, onNav, hasCheckin }) {
  return (
    <nav className="bottom-nav">
      {NAV.map(({ id, Icon, label }) => {
        const isActive = active === id;
        const needsBadge = id === "checkin" && !hasCheckin;
        return (
          <button
            key={id}
            onClick={() => onNav(id)}
            style={{
              flex: 1,
              display: "flex", flexDirection: "column",
              alignItems: "center", justifyContent: "center",
              gap: 2, border: "none",
              background: "transparent",
              color: isActive ? "#3b82f6" : "var(--text-muted)",
              cursor: "pointer", position: "relative",
            }}
          >
            <Icon size={20} />
            <span style={{ fontSize: 10, fontWeight: isActive ? 700 : 400 }}>{label}</span>
            {needsBadge && (
              <span style={{
                position: "absolute", top: 8, right: "calc(50% - 14px)",
                width: 7, height: 7, borderRadius: "50%", background: "#ef4444",
              }} />
            )}
          </button>
        );
      })}
    </nav>
  );
}

export default function App() {
  const [page, setPage]           = useState("home");
  const [hasCheckin, setHasCheckin] = useState(true);
  const [streak, setStreak]       = useState(null);
  const [score, setScore]         = useState(null);
  const [seeding, setSeeding]     = useState(false);
  const [toast, setToast]         = useState(null);

  useEffect(() => {
    api.today()
      .then((t) => {
        setHasCheckin(t !== null);
        if (t?.composite_score != null) setScore(Math.round(t.composite_score));
      })
      .catch(() => {});
    api.streak()
      .then((s) => setStreak(s?.current_streak ?? 0))
      .catch(() => {});
    registerSW();
  }, []);

  async function seedDemo() {
    setSeeding(true);
    try {
      await api.demoSeed();
      showToast("✅ Demo data loaded! Refresh the page.");
      // Refresh streak/score
      api.streak().then((s) => setStreak(s?.current_streak ?? 0)).catch(() => {});
      api.today().then((t) => {
        if (t?.composite_score != null) setScore(Math.round(t.composite_score));
      }).catch(() => {});
    } catch (e) {
      showToast("❌ Error: " + e.message);
    } finally {
      setSeeding(false);
    }
  }

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  async function registerSW() {
    if (!("serviceWorker" in navigator)) return;
    try {
      await navigator.serviceWorker.register("/sw.js");
      const keyData = await api.pushPublicKey();
      if (!keyData?.public_key) return;
      if (Notification.permission === "default") await Notification.requestPermission();
      if (Notification.permission !== "granted") return;
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(keyData.public_key),
      });
      await api.subscribePush({
        endpoint: sub.endpoint,
        keys: {
          p256dh: btoa(String.fromCharCode(...new Uint8Array(sub.getKey("p256dh")))),
          auth:   btoa(String.fromCharCode(...new Uint8Array(sub.getKey("auth")))),
        },
      });
    } catch {}
  }

  function urlBase64ToUint8Array(base64) {
    const p = "=".repeat((4 - (base64.length % 4)) % 4);
    const b = (base64 + p).replace(/-/g, "+").replace(/_/g, "/");
    return new Uint8Array([...atob(b)].map((c) => c.charCodeAt(0)));
  }

  const PAGES = { home: Home, checkin: CheckIn, finance: Finance, annual: Annual };
  const Page  = PAGES[page];

  return (
    <div className="app-shell">
      <Sidebar
        active={page} onNav={setPage}
        hasCheckin={hasCheckin} streak={streak} score={score}
        onSeedDemo={seedDemo} seeding={seeding}
      />

      <main className="main-content">
        <Page />
      </main>

      <BottomNav active={page} onNav={setPage} hasCheckin={hasCheckin} />

      {/* Toast */}
      {toast && (
        <div style={{
          position: "fixed", bottom: 80, left: "50%",
          transform: "translateX(-50%)",
          background: "#1e293b", border: "1px solid var(--border)",
          borderRadius: 10, padding: "12px 20px",
          fontSize: 13, fontWeight: 600, color: "#f1f5f9",
          zIndex: 200, whiteSpace: "nowrap",
          boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
        }}>
          {toast}
        </div>
      )}
    </div>
  );
}
