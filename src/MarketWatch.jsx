import { useState, useEffect } from "react";
import { TrendingUp, TrendingDown, RefreshCw, AlertCircle } from "lucide-react";
import { money } from "./savings.js";
import "./MarketWatch.css";

function useGoldPrice() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  async function fetchGold() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/gold");
      if (!response.ok) throw new Error("Failed to fetch gold price");
      const result = await response.json();
      setData(result.gold);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchGold();
    const interval = setInterval(fetchGold, 5 * 60 * 1000); // Refresh every 5 mins
    return () => clearInterval(interval);
  }, []);

  return { data, loading, error, refetch: fetchGold };
}

function useCurrency(from = "INR", to = "USD") {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  async function fetchCurrency() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/currency/${from}/${to}`);
      if (!response.ok) throw new Error("Failed to fetch currency rate");
      const result = await response.json();
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchCurrency();
    const interval = setInterval(fetchCurrency, 15 * 60 * 1000); // Refresh every 15 mins
    return () => clearInterval(interval);
  }, [from, to]);

  return { data, loading, error, refetch: fetchCurrency };
}

export function MarketWatch({ state }) {
  const gold = useGoldPrice();
  const usdInr = useCurrency("USD", "INR");
  const [selectedGoal, setSelectedGoal] = useState(state.goals[0]);

  const goldPricePerGram = gold.data?.pricePerGram;
  const usdRate = usdInr.data?.rate;

  const goalInGold = selectedGoal && goldPricePerGram
    ? (selectedGoal.target / 100 / goldPricePerGram).toFixed(1)
    : null;

  const goalInUSD = selectedGoal && usdRate
    ? Math.round(selectedGoal.target / 100 / usdRate)
    : null;

  return (
    <section className="market-watch" aria-label="Market watch">
      <div className="market-header">
        <h3>Market Watch</h3>
        <span className="live-badge">
          <span className="live-dot" />
          Live
        </span>
      </div>

      <div className="market-cards">
        {/* Gold Price Card */}
        <div className="market-card gold">
          <div className="card-header">
            <span className="card-icon">🪙</span>
            <span className="card-title">Gold (24K)</span>
          </div>
          {gold.loading ? (
            <div className="card-loading">
              <RefreshCw size={16} className="spin" />
              <span>Loading...</span>
            </div>
          ) : gold.error ? (
            <div className="card-error">
              <AlertCircle size={14} />
              <span>Unavailable</span>
            </div>
          ) : (
            <>
              <div className="card-price">
                <span className="price">{money(goldPricePerGram)}</span>
                <span className="unit">/gram</span>
              </div>
              <div className="card-info">
                <span>1 oz ≈ {money(gold.data?.pricePerOz)}</span>
              </div>
            </>
          )}
        </div>

        {/* Currency Card */}
        <div className="market-card currency">
          <div className="card-header">
            <span className="card-icon">💵</span>
            <span className="card-title">USD/INR</span>
          </div>
          {usdInr.loading ? (
            <div className="card-loading">
              <RefreshCw size={16} className="spin" />
              <span>Loading...</span>
            </div>
          ) : usdInr.error ? (
            <div className="card-error">
              <AlertCircle size={14} />
              <span>Unavailable</span>
            </div>
          ) : (
            <>
              <div className="card-price">
                <span className="price">₹{usdRate?.toFixed(2)}</span>
              </div>
              <div className="card-info">
                <span>{usdInr.data?.source}</span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Goal Comparison */}
      {selectedGoal && (
        <div className="goal-comparison">
          <div className="comparison-header">
            <span className="eyebrow">YOUR GOAL IN DIFFERENT LENSES</span>
            {state.goals.length > 1 && (
              <select
                value={selectedGoal.id}
                onChange={(e) => {
                  const goal = state.goals.find((g) => g.id === e.target.value);
                  if (goal) setSelectedGoal(goal);
                }}
                className="goal-select"
              >
                {state.goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="comparison-grid">
            <div className="comparison-item">
              <span className="comparison-label">
                {selectedGoal.emoji} {selectedGoal.name}
              </span>
              <span className="comparison-value">{money(selectedGoal.target)}</span>
            </div>
            {goalInGold && (
              <div className="comparison-item">
                <span className="comparison-label">In gold</span>
                <span className="comparison-value">{goalInGold}g</span>
              </div>
            )}
            {goalInUSD && (
              <div className="comparison-item">
                <span className="comparison-label">In USD</span>
                <span className="comparison-value">${goalInUSD}</span>
              </div>
            )}
          </div>
          <p className="comparison-disclaimer">
            For informational purposes only. Not financial advice.
          </p>
        </div>
      )}

      {/* Disclaimer */}
      <p className="market-disclaimer">
        Indicative reference rates, not live trading prices. Updated periodically.
      </p>
    </section>
  );
}
