import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/lato/latin-400.css";
import "@fontsource/lato/latin-700.css";
import "@fontsource/lato/latin-900.css";
import "./styles/app.css";
import App from "./App.jsx";
import { BurstProvider, ToastProvider } from "./ui.jsx";

const IconSheet = import.meta.env.DEV && location.hash === "#icons" ? (await import("./IconSheet.jsx")).default : null;

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ToastProvider>
      <BurstProvider>{IconSheet ? <IconSheet /> : <App />}</BurstProvider>
    </ToastProvider>
  </React.StrictMode>,
);
