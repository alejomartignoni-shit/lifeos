import { useState, useEffect } from "react";
import Home from "./pages/Home";
import CheckIn from "./pages/CheckIn";
import Finance from "./pages/Finance";
import Annual from "./pages/Annual";
import { api } from "./api";

const NAV = [
  { id: "home", icon: "🏠", label: "Home" },
  { id: "checkin", icon: "✓", label: "Check-in" },
  { id: "finance", icon: "💰", label: "Finanzas" },
  { id: "annual", icon: "📅", label: "Anual" },
];

function NavBar({ active, onNav, hasCheckin }) {
  return (
    <div style={{
      position: "fixed",
      bottom: 0,
      left: 0,
      right: 0,
      height: 64,
      backgroundColor: "#0f172a",
      borderTop: "1px solid #1e293b",
      display: "flex",
      zIndex: 100,
    }}>
      {NAV.map((item) => {
        const isActive = active === item.id;
        const isCheckin = item.id === "checkin";
        return (
          <button
            key={item.id}
            onClick={() => onNav(item.id)}
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 2,
              border: "none",
              backgroundColor: "transparent",
              color: isActive ? "#3b82f6" : "#4b5563",
              cursor: "pointer",
              position: "relative",
            }}
          >
            <span style={{ fontSize: isCheckin ? 22 : 18 }}>{item.icon}</span>
            <span style={{ fontSize: 10, fontWeight: isActive ? 700 : 400 }}>{item.label}</span>
            {isCheckin && !hasCheckin && (
              <div style={{
                position: "absolute",
                top: 8,
                right: "calc(50% - 14px)",
                width: 8,
                height: 8,
                borderRadius: "50%",
                backgroundColor: "#ef4444",
              }} />
            )}
          </button>
        );
      })}
    </div>
  );
}

export default function App() {
  const [page, setPage] = useState("home");
  const [hasCheckin, setHasCheckin] = useState(true);

  useEffect(() => {
    api.today().then((t) => setHasCheckin(t !== null)).catch(() => {});
    registerSW();
  }, []);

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
          auth: btoa(String.fromCharCode(...new Uint8Array(sub.getKey("auth")))),
        },
      });
    } catch {}
  }

  function urlBase64ToUint8Array(base64) {
    const padding = "=".repeat((4 - (base64.length % 4)) % 4);
    const b64 = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
    const raw = atob(b64);
    return new Uint8Array([...raw].map((c) => c.charCodeAt(0)));
  }

  const pages = { home: Home, checkin: CheckIn, finance: Finance, annual: Annual };
  const Page = pages[page];

  return (
    <div style={{
      maxWidth: 480,
      margin: "0 auto",
      minHeight: "100dvh",
      backgroundColor: "#030712",
      color: "#f9fafb",
      fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      position: "relative",
    }}>
      <Page />
      <NavBar active={page} onNav={setPage} hasCheckin={hasCheckin} />
    </div>
  );
}
