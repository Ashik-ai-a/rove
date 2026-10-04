import { useEffect, useState } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";
import { Download, WifiOff, RefreshCw, X, Smartphone } from "lucide-react";
import "./phone.css";

export function PhoneApp() {
  const [online, setOnline] = useState(navigator.onLine);
  const [installEvent, setInstallEvent] = useState(null);
  const [guide, setGuide] = useState(false);
  const [installError, setInstallError] = useState("");
  const [standalone, setStandalone] = useState(
    () =>
      window.matchMedia("(display-mode: standalone)").matches ||
      navigator.standalone === true,
  );
  const [registrationError, setRegistrationError] = useState(false);
  const {
    offlineReady: [ready],
    needRefresh: [update, setUpdate],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisterError() {
      setRegistrationError(true);
    },
  });
  useEffect(() => {
    const onlineChange = () => setOnline(navigator.onLine);
    const beforeInstall = (e) => {
      e.preventDefault();
      setInstallEvent(e);
    };
    const installed = () => {
      setInstallEvent(null);
      setStandalone(true);
      setGuide(false);
    };
    window.addEventListener("online", onlineChange);
    window.addEventListener("offline", onlineChange);
    window.addEventListener("beforeinstallprompt", beforeInstall);
    window.addEventListener("appinstalled", installed);
    return () => {
      window.removeEventListener("online", onlineChange);
      window.removeEventListener("offline", onlineChange);
      window.removeEventListener("beforeinstallprompt", beforeInstall);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);
  const install = async () => {
    if (!installEvent) {
      setGuide((v) => !v);
      return;
    }
    try {
      await installEvent.prompt();
      await installEvent.userChoice;
      setInstallEvent(null);
    } catch {
      setInstallError(
        "This browser could not open installation. Use its menu, or continue in the browser.",
      );
      setGuide(true);
    }
  };
  return (
    <aside className="phone-app" aria-label="App installation and connection">
      {!online && (
        <div className="phone-offline" role="status">
          <WifiOff size={16} />
          <span>
            You are offline. Local demos can work; no bank sync or real payments
            are available.
          </span>
        </div>
      )}
      {update && (
        <div className="phone-update" role="status">
          <RefreshCw size={17} />
          <span>
            A new version is ready. Finish your edits first. Reloading discards
            unsaved forms and session-only data.
          </span>
          <button
            onClick={async () => {
              try {
                await updateServiceWorker(true);
              } catch {
                setInstallError(
                  "Update could not finish. Stay online and reload when your work is saved.",
                );
              }
            }}
          >
            Reload app
          </button>
          <button aria-label="Dismiss update" onClick={() => setUpdate(false)}>
            <X size={17} />
          </button>
        </div>
      )}
      <div className="phone-install-row">
        <span>
          <Smartphone size={15} />
          {standalone
            ? "Rove, on your home screen."
            : "Your next move. On your home screen."}
        </span>
        {!standalone && (
          <button onClick={install} aria-expanded={guide}>
            <Download size={14} />
            {installEvent ? "Install Rove" : "Get the phone app"}
          </button>
        )}
      </div>
      {guide && (
        <div className="phone-install-guide">
          <div>
            <h2>One app. Your phone.</h2>
            <button
              aria-label="Close install guide"
              onClick={() => setGuide(false)}
            >
              <X size={19} />
            </button>
          </div>
          <p>
            <strong>iPhone or iPad:</strong> open this HTTPS site in Safari, tap
            Share, then Add to Home Screen. Use Open as Web App if offered.
          </p>
          <p>
            <strong>Android:</strong> open in Chrome or another supported
            browser, then use Install app or Add to Home screen in the browser
            menu.
          </p>
          <p>
            <strong>No install option?</strong> keep using the browser.
            Availability varies by browser and device. Installation does not
            create a bank account or enable background transfers.
          </p>
          <p className="caption">
            {import.meta.env.DEV
              ? "Development preview: offline caching is disabled. Installation and offline mode require the production build on HTTPS (localhost is allowed for desktop testing)."
              : ready
                ? "The app shell is cached. Your financial demo is remembered only with your separate storage consent. Browsers may evict caches."
                : "Visit once while online to prepare the app shell. Offline availability depends on browser storage and successful caching."}
          </p>
        </div>
      )}
      {(registrationError || installError) && (
        <p className="phone-error" role="alert">
          {installError ||
            "Offline setup did not complete. The online app still works; try again on a secure connection."}
        </p>
      )}
    </aside>
  );
}
