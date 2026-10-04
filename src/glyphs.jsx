import { useId } from "react";
import {
  AlarmClock, Award, Backpack, Banknote, Bike, Blocks, BookOpen, Briefcase, Building2, Cake, CalendarCheck, CalendarDays,
  Camera, Car, CarFront, CheckCircle2, Circle, Clapperboard, Coffee, Coins, Compass, CreditCard, Crown, Dices, Dog,
  Droplet, Flame, Flower2, FolderOpen, Gamepad2, Gem, Gift, Globe, GraduationCap, Guitar, Hand, Handshake, Hourglass, House,
  Inbox, Landmark, Laptop, LifeBuoy, Lightbulb, Lock, Medal, Moon, Mountain, Palette, Palmtree, PartyPopper, PiggyBank, Pill,
  Plane, Receipt, Repeat, Rocket, Scale, Search, ShieldCheck, ShoppingBag, ShoppingBasket, Smartphone, Snowflake, Sparkles,
  Sprout, Star, Stethoscope, Sunset, Target, Ticket, TreePine, TrendingDown, TrendingUp, Trophy, Tv, Umbrella, Undo2, Users,
  UtensilsCrossed, Volleyball, Wallet, Waves, Wifi, XCircle, Zap,
} from "lucide-react";

// A restrained palette: every glyph is a fine line icon in one of six brand tones.
const TONES = {
  ink: ["var(--text)", "var(--surface-2)"],
  terracotta: ["var(--accent)", "var(--accent-soft)"],
  forest: ["var(--good)", "var(--good-soft)"],
  gold: ["var(--gold)", "var(--gold-soft)"],
  slate: ["var(--info)", "var(--info-soft)"],
  plum: ["#7a4a6e", "#f1e6ee"],
};

/**
 * Data across Rove (categories, bills, goals, badges) still stores a short emoji code for
 * compatibility; it's only ever *rendered* through this map as a line icon.
 */
const GLYPHS = {
  // spending categories
  "🍜": [UtensilsCrossed, "terracotta"], "🛒": [ShoppingBasket, "forest"], "🛺": [CarFront, "slate"],
  "🛍️": [ShoppingBag, "plum"], "💡": [Lightbulb, "gold"], "🏠": [House, "ink"], "💊": [Pill, "forest"],
  "🎬": [Clapperboard, "plum"], "📚": [BookOpen, "slate"], "🤝": [Handshake, "terracotta"], "💳": [CreditCard, "ink"],
  "•": [Circle, "ink"],
  // bills
  "⚡": [Zap, "gold"], "📱": [Smartphone, "slate"], "📶": [Wifi, "slate"], "🔥": [Flame, "terracotta"],
  "💧": [Droplet, "slate"], "📺": [Tv, "plum"], "🛡️": [ShieldCheck, "forest"], "🏦": [Landmark, "ink"],
  "🎒": [Backpack, "slate"], "🏢": [Building2, "ink"], "🧾": [Receipt, "ink"],
  // goals
  "🛟": [LifeBuoy, "terracotta"], "🌴": [Palmtree, "forest"], "✈️": [Plane, "slate"], "🏖️": [Umbrella, "slate"],
  "🏡": [House, "forest"], "🚗": [Car, "ink"], "🛵": [Bike, "ink"], "🏍️": [Bike, "terracotta"], "💻": [Laptop, "ink"],
  "📷": [Camera, "ink"], "🎓": [GraduationCap, "slate"], "💍": [Gem, "plum"], "👶": [Hand, "terracotta"], "🎁": [Gift, "terracotta"],
  "🎂": [Cake, "plum"], "🪔": [Flame, "gold"], "💎": [Gem, "slate"], "👑": [Crown, "gold"], "🪙": [Coins, "gold"],
  "💰": [Wallet, "forest"], "🌍": [Globe, "slate"], "🐶": [Dog, "terracotta"], "🎸": [Guitar, "plum"], "🎮": [Gamepad2, "plum"],
  "⚽": [Volleyball, "forest"], "🧘": [Flower2, "plum"], "🩺": [Stethoscope, "forest"], "💼": [Briefcase, "ink"],
  "🎯": [Target, "terracotta"], "⭐": [Star, "gold"],
  // product & rewards
  "🎉": [PartyPopper, "gold"], "🎊": [PartyPopper, "gold"], "✅": [CheckCircle2, "forest"], "⏳": [Hourglass, "gold"],
  "🙅": [XCircle, "ink"], "📅": [CalendarDays, "slate"], "🗓️": [CalendarCheck, "slate"], "🏆": [Trophy, "gold"],
  "📉": [TrendingDown, "forest"], "📈": [TrendingUp, "forest"], "🌱": [Sprout, "forest"], "🫗": [Coins, "terracotta"],
  "👋": [Hand, "terracotta"], "❄️": [Snowflake, "slate"], "🎟️": [Ticket, "gold"], "🎨": [Palette, "plum"],
  "🔍": [Search, "ink"], "✨": [Sparkles, "gold"], "🗂️": [FolderOpen, "ink"], "📥": [Inbox, "forest"],
  "🥉": [Medal, "gold"], "🥈": [Medal, "slate"], "🥇": [Medal, "gold"], "🏅": [Award, "gold"], "⏰": [AlarmClock, "terracotta"],
  "🏔️": [Mountain, "slate"], "↩️": [Undo2, "forest"], "🔒": [Lock, "ink"], "🌊": [Waves, "slate"], "🌲": [TreePine, "forest"],
  "🌅": [Sunset, "terracotta"], "⚖️": [Scale, "ink"], "🐷": [PiggyBank, "terracotta"], "🧱": [Blocks, "slate"],
  "♟️": [Compass, "ink"], "💸": [Banknote, "forest"], "🎲": [Dices, "ink"], "🚀": [Rocket, "terracotta"], "🔁": [Repeat, "slate"],
  "☕": [Coffee, "terracotta"], "🌙": [Moon, "slate"], "🧭": [Compass, "ink"], "🕌": [Landmark, "ink"], "🛕": [Landmark, "ink"],
};

const lookup = (e) => GLYPHS[e] ?? GLYPHS[`${e}️`] ?? GLYPHS[String(e ?? "").replace(/️/g, "")] ?? [Sparkles, "ink"];

/** A line icon in its brand tone. `tile` adds a soft tinted square behind it. */
export function Glyph({ e, size = 20, tile = false, label }) {
  const [Icon, tone] = lookup(e);
  const [fg, bg] = TONES[tone];
  const icon = <Icon size={tile ? Math.round(size * 0.52) : size} strokeWidth={1.75} color={fg} aria-hidden={label ? undefined : "true"} aria-label={label} />;
  if (!tile) return <span className="glyph">{icon}</span>;
  return (
    <span className="glyph glyph-tile" style={{ width: size, height: size, background: bg, borderRadius: Math.round(size * 0.3) }}>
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
        <Icon size={Math.round(size * 0.38)} strokeWidth={1.6} color={iconColor} />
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
