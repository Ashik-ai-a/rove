import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/manrope/latin-400.css";
import "@fontsource/manrope/latin-500.css";
import "@fontsource/manrope/latin-600.css";
import "@fontsource/manrope/latin-700.css";
import "./styles.css";
import "./connected.css";
import "./moneyPlan.css";
import App from "./App.jsx";
import { PhoneApp } from "./PhoneApp";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <PhoneApp />
    <App />
  </React.StrictMode>,
);
