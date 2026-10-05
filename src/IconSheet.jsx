import * as I from "./icons.jsx";

// Development-only contact sheet of Rove's icon set: open /#icons.
export default function IconSheet() {
  const names = Object.keys(I).filter((n) => n !== "TONES" && typeof I[n] === "function");
  return (
    <div style={{ padding: 14 }}>
      <b>Rove icons ({names.length})</b>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(64px, 1fr))", gap: 6, marginTop: 8 }}>
        {names.map((n) => {
          const C = I[n];
          return (
            <div key={n} style={{ display: "grid", justifyItems: "center", gap: 3, padding: "8px 2px", background: "var(--surface)", borderRadius: 10 }}>
              <C size={30} color="var(--accent)" />
              <span style={{ fontSize: 9.5, color: "var(--text-3)" }}>{n}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
