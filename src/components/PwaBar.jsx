import { useEffect, useState } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";

/** Offline notice and the "new version" prompt. Updates never reload without asking. */
export function PwaBar() {
  const [online, setOnline] = useState(navigator.onLine);
  const {
    needRefresh: [update],
    updateServiceWorker,
  } = useRegisterSW();
  useEffect(() => {
    const on = () => setOnline(navigator.onLine);
    window.addEventListener("online", on);
    window.addEventListener("offline", on);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", on);
    };
  }, []);
  return (
    <>
      {!online && <div className="banner-offline" role="status">You're offline. Payments and balances need a connection.</div>}
      {update && (
        <div className="banner-demo" role="status">
          A new version of Rove is ready.{" "}
          <button className="link-btn" style={{ color: "inherit", textDecoration: "underline" }} onClick={() => updateServiceWorker(true)}>
            Update now
          </button>
        </div>
      )}
    </>
  );
}
