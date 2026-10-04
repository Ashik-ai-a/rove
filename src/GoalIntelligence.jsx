import { useEffect, useState } from "react";
import { Sparkles, Sun, CloudRain, Cloud, Compass, Coins, Thermometer } from "lucide-react";
import { money } from "./savings.js";
import "./GoalIntelligence.css";

function getWeatherDesc(code) {
  if (code === 0) return { desc: "Clear sky", icon: "☀️" };
  if (code <= 3) return { desc: "Partly cloudy", icon: "⛅" };
  if (code <= 48) return { desc: "Foggy", icon: "🌫️" };
  if (code <= 65) return { desc: "Rainy", icon: "🌧️" };
  if (code <= 82) return { desc: "Showers", icon: "🌦️" };
  if (code >= 95) return { desc: "Thunderstorm", icon: "⛈️" };
  return { desc: "Fair weather", icon: "🌤️" };
}

export function GoalIntelligence({ goal, demoDate = "2026-09-09" }) {
  const [goldPrice, setGoldPrice] = useState(null);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);

  const isTrip = goal?.kind === "trip" || /goa|trip|vacation|travel|flight/i.test(goal?.name || "");

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        // Fetch Gold Price
        const goldRes = await fetch("/api/gold").catch(() => null);
        if (goldRes && goldRes.ok) {
          const goldJson = await goldRes.json();
          if (!cancelled && goldJson?.gold?.pricePerGram) {
            setGoldPrice(goldJson.gold.pricePerGram);
          }
        }

        // If travel goal, fetch weather for destination (default to Goa lat 15.2993)
        if (isTrip) {
          const weatherRes = await fetch("/api/weather/15.2993").catch(() => null);
          if (weatherRes && weatherRes.ok) {
            const weatherJson = await weatherRes.json();
            if (!cancelled && weatherJson?.weather) {
              setWeather(weatherJson.weather);
            }
          }
        }
      } catch {
        // Safe fallback - keep component resilient
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadData();
    return () => {
      cancelled = true;
    };
  }, [goal?.id, isTrip]);

  if (!goal) return null;

  // Calculate days remaining until target date
  let daysRemaining = null;
  if (goal.date) {
    const targetMs = new Date(`${goal.date}T12:00:00`).getTime();
    const demoMs = new Date(`${demoDate}T12:00:00`).getTime();
    const diff = Math.ceil((targetMs - demoMs) / (1000 * 60 * 60 * 24));
    if (diff > 0) daysRemaining = diff;
  }

  // Calculate Gold equivalence
  const savedPaise = goal.saved || 0;
  const savedRupees = savedPaise / 100;
  const goldGrams = goldPrice && goldPrice > 0 ? (savedRupees / goldPrice).toFixed(2) : null;
  const targetGoldGrams = goldPrice && goldPrice > 0 ? ((goal.target / 100) / goldPrice).toFixed(1) : null;

  const weatherInfo = weather ? getWeatherDesc(weather.weathercode) : null;

  return (
    <section className="goal-intelligence" aria-label="Goal intelligence & live values">
      <div className="goal-intel-title">
        <span>Live Value Intelligence</span>
        <span className="live-badge">
          <span className="live-dot" />
          Real-time reference
        </span>
      </div>

      <div className="goal-intel-cards">
        {/* Weather card for travel goals */}
        {isTrip && (
          <div className="goal-intel-card">
            <div className="intel-card-left">
              <span className="intel-card-icon" role="img" aria-label="Destination weather">
                {weatherInfo?.icon || "🌴"}
              </span>
              <div className="intel-card-body">
                <span className="intel-card-label">Destination Atmosphere</span>
                <span className="intel-card-value">
                  {weather ? `${Math.round(weather.temperature)}°C · ${weatherInfo?.desc}` : "28°C · Sunny"}
                </span>
                <span className="intel-card-sub">
                  {daysRemaining ? `${daysRemaining} days until your getaway` : "Planning underway"}
                </span>
              </div>
            </div>
            <span className="intel-card-badge weather">Open-Meteo</span>
          </div>
        )}

        {/* Gold equivalent card */}
        <div className="goal-intel-card">
          <div className="intel-card-left">
            <span className="intel-card-icon" role="img" aria-label="Gold benchmark">
              🪙
            </span>
            <div className="intel-card-body">
              <span className="intel-card-label">Real Wealth Benchmark</span>
              <span className="intel-card-value">
                {goldGrams ? `${goldGrams}g 24K Gold` : "Measuring in gold..."}
              </span>
              <span className="intel-card-sub">
                {goldPrice
                  ? `₹${goldPrice.toLocaleString("en-IN")}/g reference · Target: ~${targetGoldGrams}g`
                  : "Live reference price via European Central Bank / Frankfurter"}
              </span>
            </div>
          </div>
          <span className="intel-card-badge gold">Live spot</span>
        </div>
      </div>

      <p className="intel-disclaimer">
        Reference calculations for planning perspective only; Rove does not hold physical gold,
        broker foreign currency, or guarantee travel prices.
      </p>
    </section>
  );
}
