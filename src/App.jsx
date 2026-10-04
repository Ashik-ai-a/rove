import { useCallback, useEffect, useState } from "react";
import { Home as HomeIcon, ScanLine, CreditCard, Sprout, Gift } from "lucide-react";
import { api, ApiFailure } from "./api.js";
import { Coin, Spinner, useToast } from "./ui.jsx";
import { Landing } from "./screens/Landing.jsx";
import { Onboarding } from "./screens/Onboarding.jsx";
import { Home } from "./screens/Home.jsx";
import { Pay } from "./screens/Pay.jsx";
import { Cards } from "./screens/Cards.jsx";
import { Grow } from "./screens/Grow.jsx";
import { Rewards } from "./screens/Rewards.jsx";
import { Sheets } from "./Sheets.jsx";
import { PwaBar } from "./components/PwaBar.jsx";

const TABS = [
  { id: "home", label: "Home", icon: HomeIcon },
  { id: "cards", label: "Cards", icon: CreditCard },
  { id: "pay", label: "Scan & pay", icon: ScanLine, center: true },
  { id: "grow", label: "Grow", icon: Sprout },
  { id: "rewards", label: "Rewards", icon: Gift },
];

function readTab() {
  const h = location.hash.replace("#", "");
  return TABS.some((t) => t.id === h) ? h : "home";
}

export default function App() {
  const [data, setData] = useState(undefined); // undefined = loading, null = signed out
  const [tab, setTabState] = useState(readTab);
  const [sheet, setSheet] = useState(null);
  const toast = useToast();

  const refresh = useCallback(async () => {
    try {
      const d = await api("/me");
      setData(d);
      return d;
    } catch (e) {
      if (e instanceof ApiFailure && e.status === 401) setData(null);
      else {
        toast(e.message, "bad");
        setData((d) => (d === undefined ? null : d));
      }
      return null;
    }
  }, [toast]);

  useEffect(() => {
    refresh();
    const onHash = () => setTabState(readTab());
    window.addEventListener("hashchange", onHash);
    // Refresh when returning to the app, e.g. from a UPI app.
    const onVis = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("hashchange", onHash);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [refresh]);

  const theme = data?.settings?.theme ?? "system";
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", getComputedStyle(root).getPropertyValue("--bg").trim() || "#f6f4ef");
  }, [theme]);

  // Badges earned since the last refresh get a moment of their own.
  useEffect(() => {
    if (data?.rewards?.freshBadges?.length) setSheet({ name: "badge", props: { ids: data.rewards.freshBadges } });
  }, [data?.rewards?.freshBadges?.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps

  const setTab = (id) => {
    history.replaceState(null, "", `#${id}`);
    setTabState(id);
    window.scrollTo({ top: 0 });
  };
  const open = (name, props = {}) => setSheet({ name, props });
  const close = () => setSheet(null);

  if (data === undefined) {
    return (
      <div className="center-screen">
        <Spinner />
      </div>
    );
  }
  if (data === null) return <Landing onSignedIn={refresh} />;
  if (!data.user.onboarded) return <Onboarding data={data} onDone={refresh} />;

  const screenProps = { data, refresh, open, setTab };
  const initials = data.user.name.slice(0, 1).toUpperCase();

  return (
    <>
      {data.user.demo && (
        <div className="banner-demo">
          Sample account with made-up data. <button className="link-btn" style={{ color: "inherit", textDecoration: "underline" }} onClick={() => open("leaveDemo")}>Create your real account</button>
        </div>
      )}
      <PwaBar />
      <div className="shell">
        <header className="topbar">
          <div className="wordmark" aria-label="Rove">
            rove<span>.</span>
          </div>
          <div className="topbar-actions">
            <button className="coin-pill" onClick={() => setTab("rewards")} aria-label={`${data.rewards.balance} Rove Coins`}>
              <Coin size={20} /> <span className="num">{data.rewards.balance.toLocaleString("en-IN")}</span>
            </button>
            <button className="avatar" onClick={() => open("profile")} aria-label="Profile and settings">
              {initials}
            </button>
          </div>
        </header>
        <main className="main" id="main">
          {tab === "home" && <Home {...screenProps} />}
          {tab === "pay" && <Pay {...screenProps} />}
          {tab === "cards" && <Cards {...screenProps} />}
          {tab === "grow" && <Grow {...screenProps} />}
          {tab === "rewards" && <Rewards {...screenProps} />}
        </main>
        <nav className="tabbar" aria-label="Main">
          {TABS.map((t) => (
            <button key={t.id} className="tab" aria-current={tab === t.id ? "page" : undefined} onClick={() => setTab(t.id)}>
              {t.center ? (
                <span className="tab-scan">
                  <t.icon size={24} />
                </span>
              ) : (
                <t.icon size={22} />
              )}
              <span>{t.label}</span>
            </button>
          ))}
        </nav>
      </div>
      {sheet && <Sheets sheet={sheet} data={data} refresh={refresh} open={open} close={close} setTab={setTab} onSignedOut={() => setData(null)} />}
    </>
  );
}
