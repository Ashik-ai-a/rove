import { useId } from "react";
import * as I from "./icons.jsx";

const TONES = I.TONES;

/**
 * Data across Rove (categories, bills, goals, badges) stores a short emoji code for
 * compatibility; it is only ever *rendered* through this map, as Rove's own icon set.
 */
const GLYPHS = {
  // spending categories
  "🍜": [I.Utensils, "terracotta"], "🛒": [I.Basket, "forest"], "🛺": [I.Car, "slate"],
  "🛍️": [I.Bag, "plum"], "💡": [I.Lightbulb, "gold"], "🏠": [I.Home, "ink"], "💊": [I.Pill, "forest"],
  "🎬": [I.Clapper, "plum"], "📚": [I.Book, "slate"], "🤝": [I.People, "terracotta"], "💳": [I.CreditCard, "ink"],
  "•": [I.Coins, "ink"],
  // bills
  "⚡": [I.Zap, "gold"], "📱": [I.Smartphone, "slate"], "📶": [I.Wifi, "slate"], "🔥": [I.Flame, "terracotta"],
  "💧": [I.Droplet, "slate"], "📺": [I.Tv, "plum"], "🛡️": [I.ShieldCheck, "forest"], "🏦": [I.Landmark, "ink"],
  "🎒": [I.Backpack, "slate"], "🏢": [I.Building, "ink"], "🧾": [I.Receipt, "ink"],
  // goals
  "🛟": [I.LifeBuoy, "terracotta"], "🌴": [I.Palm, "forest"], "✈️": [I.Plane, "slate"], "🏖️": [I.Umbrella, "slate"],
  "🏡": [I.Home, "forest"], "🚗": [I.Car, "ink"], "🛵": [I.Bike, "ink"], "🏍️": [I.Bike, "terracotta"], "💻": [I.Laptop, "ink"],
  "📷": [I.Camera, "ink"], "🎓": [I.Grad, "slate"], "💍": [I.Gem, "plum"], "👶": [I.Hand, "terracotta"], "🎁": [I.Gift, "terracotta"],
  "🎂": [I.Cake, "plum"], "🪔": [I.Sparkles, "gold"], "💎": [I.Gem, "slate"], "👑": [I.Crown, "gold"], "🪙": [I.Coins, "gold"],
  "💰": [I.Wallet, "forest"], "🌍": [I.Globe, "slate"], "🐶": [I.Paw, "terracotta"], "🎸": [I.Music, "plum"], "🎮": [I.Gamepad, "plum"],
  "⚽": [I.Ball, "forest"], "🧘": [I.Lotus, "plum"], "🩺": [I.Stethoscope, "forest"], "💼": [I.Briefcase, "ink"],
  "🎯": [I.Target, "terracotta"], "⭐": [I.Star, "gold"],
  // product & rewards
  "🎉": [I.PartyPopper, "gold"], "🎊": [I.PartyPopper, "gold"], "✅": [I.CheckCircle2, "forest"], "⏳": [I.Hourglass, "gold"],
  "🙅": [I.XCircle, "ink"], "📅": [I.Calendar, "slate"], "🗓️": [I.CalendarCheck, "slate"], "🏆": [I.Trophy, "gold"],
  "📉": [I.TrendingDown, "forest"], "📈": [I.TrendingUp, "forest"], "🌱": [I.Sprout, "forest"], "🫗": [I.Coins, "terracotta"],
  "👋": [I.Hand, "terracotta"], "❄️": [I.Snowflake, "slate"], "🎟️": [I.Ticket, "gold"], "🎨": [I.Palette, "plum"],
  "🔍": [I.Search, "ink"], "✨": [I.Sparkles, "gold"], "🗂️": [I.FolderOpen, "ink"], "📥": [I.Inbox, "forest"],
  "🥉": [I.Medal, "gold"], "🥈": [I.Medal, "slate"], "🥇": [I.Medal, "gold"], "🏅": [I.Award, "gold"], "⏰": [I.Alarm, "terracotta"],
  "🏔️": [I.Mountain, "slate"], "↩️": [I.Undo, "forest"], "🔒": [I.Lock, "ink"], "🌊": [I.Waves, "slate"], "🌲": [I.Tree, "forest"],
  "🌅": [I.Sunset, "terracotta"], "⚖️": [I.Scale, "ink"], "🐷": [I.PiggyBank, "terracotta"], "🧱": [I.Blocks, "slate"],
  "♟️": [I.Compass, "ink"], "💸": [I.Banknote, "forest"], "🎲": [I.Dice, "ink"], "🚀": [I.Rocket, "terracotta"], "🔁": [I.Repeat, "slate"],
  "☕": [I.Coins, "terracotta"], "🌙": [I.Sunset, "slate"], "🧭": [I.Compass, "ink"], "🕌": [I.Landmark, "ink"], "🛕": [I.Landmark, "ink"],
};

const lookup = (e) => GLYPHS[e] ?? GLYPHS[`${e}️`] ?? GLYPHS[String(e ?? "").replace(/️/g, "")] ?? [I.Sparkles, "ink"];

/** The brand colour for an icon code, for bars and accents that should match it. */
export const toneColor = (e) => TONES[lookup(e)[1]][0];

/** A line icon in its brand tone. `tile` adds a soft tinted square behind it. */
export function Glyph({ e, size = 20, tile = false, label }) {
  const [Icon, tone] = lookup(e);
  const [fg, bg] = TONES[tone];
  const flame = Icon === I.Flame;
  const px = tile ? Math.round(size * 0.56) : size;
  const icon = <Icon size={px} color={fg} strokeWidth={1.7} aria-label={label} />;
  if (!tile) return <span className="glyph">{icon}</span>;
  return (
    <span className="glyph glyph-tile" style={{ width: size, height: size, background: flame ? "var(--accent-soft)" : bg, borderRadius: Math.round(size * 0.32) }}>
      {icon}
    </span>
  );
}
const METALS = {
  bronze: ["#e3b38a", "#b4763f", "#7c4a22", "#fbf3ec"],
  silver: ["#f1f3f6", "#b9bfc8", "#7d838d", "#fbfbfc"],
  gold: ["#f8e2a0", "#d6a640", "#9a6c12", "#fffaf0"],
  onyx: ["#5b5d63", "#2a2b30", "#121316", "#2b2d33"],
  muted: ["#e2dfd8", "#cfcac0", "#b5afa4", "#f3f1ec"],
};

/** A struck metal medallion with a line icon at its centre — badges, levels and big moments. */
export function Medallion({ e, size = 64, metal = "gold", locked = false }) {
  const id = useId().replace(/:/g, "");
  const [Icon] = lookup(e);
  const m = METALS[locked ? "muted" : metal];
  const iconColor = locked ? "#a39d92" : metal === "onyx" ? "#e9c46a" : m[2];
  return (
    <span className="medallion" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <linearGradient id={`r${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={m[0]} />
            <stop offset="0.55" stopColor={m[1]} />
            <stop offset="1" stopColor={m[2]} />
          </linearGradient>
          <radialGradient id={`f${id}`} cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor={m[3]} />
            <stop offset="1" stopColor={m[3]} stopOpacity={metal === "onyx" && !locked ? 1 : 0.86} />
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="31" fill={`url(#r${id})`} />
        <circle cx="32" cy="32" r="25.5" fill={`url(#f${id})`} />
        <circle cx="32" cy="32" r="25.5" fill="none" stroke={m[2]} strokeOpacity="0.25" strokeWidth="1" />
        <path d="M14 22a21 21 0 0 1 14-10" fill="none" stroke="#fff" strokeOpacity={locked ? 0.3 : 0.55} strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <span className="medallion-icon">
        <Icon size={Math.round(size * 0.4)} strokeWidth={1.6} color={iconColor} />
      </span>
    </span>
  );
}

/** Rove's coin: minted gold with an engraved ₹ and a milled rim. */
export function RoveCoin({ size = 18 }) {
  const id = useId().replace(/:/g, "");
  const teeth = Array.from({ length: 36 }, (_, i) => i * 10);
  return (
    <svg className="rove-coin" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id={`c${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f9e3a3" />
          <stop offset="0.5" stopColor="#d9a744" />
          <stop offset="1" stopColor="#9b6a10" />
        </linearGradient>
        <linearGradient id={`d${id}`} x1="1" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#f6d98a" />
          <stop offset="1" stopColor="#c48e2a" />
        </linearGradient>
      </defs>
      <circle cx="16" cy="16" r="15.5" fill={`url(#c${id})`} />
      {size >= 28 && teeth.map((a) => (
        <line key={a} x1="16" y1="1.4" x2="16" y2="3" stroke="#8a5d0c" strokeOpacity="0.35" strokeWidth="0.6" transform={`rotate(${a} 16 16)`} />
      ))}
      <circle cx="16" cy="16" r="12.2" fill={`url(#d${id})`} stroke="#8a5d0c" strokeOpacity="0.45" strokeWidth="0.6" />
      <text x="16" y="21" textAnchor="middle" fontFamily="Lato, sans-serif" fontWeight="900" fontSize="13" fill="#7a520a" fillOpacity="0.85">₹</text>
      <path d="M7.5 11.5a10 10 0 0 1 6-5" fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}
