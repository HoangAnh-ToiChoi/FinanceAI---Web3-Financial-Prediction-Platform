import { create } from "zustand";

// Portfolio Store
export interface Holding {
  ticker: string;
  name: string;
  shares: number;
  avgCost: number;
  current: number;
}

interface PortfolioState {
  holdings: Holding[];
  cashAvailable: number;
  addHolding: (h: Holding) => void;
  removeHolding: (ticker: string) => void;
  updatePrice: (ticker: string, price: number) => void;
}

export const usePortfolioStore = create<PortfolioState>((set) => ({
  holdings: [
    { ticker: "NVDA", name: "NVIDIA Corp", shares: 15, avgCost: 280.5, current: 680.2 },
    { ticker: "AAPL", name: "Apple Inc", shares: 25, avgCost: 155.3, current: 192.5 },
    { ticker: "MSFT", name: "Microsoft", shares: 12, avgCost: 380.0, current: 540.7 },
    { ticker: "TSLA", name: "Tesla Inc", shares: 8, avgCost: 245.0, current: 178.3 },
    { ticker: "AMZN", name: "Amazon", shares: 20, avgCost: 145.0, current: 185.6 },
    { ticker: "GOOGL", name: "Alphabet", shares: 18, avgCost: 132.0, current: 171.4 },
  ],
  cashAvailable: 22310.44,
  addHolding: (h) => set((s) => ({ holdings: [...s.holdings, h] })),
  removeHolding: (ticker) => set((s) => ({ holdings: s.holdings.filter((h) => h.ticker !== ticker) })),
  updatePrice: (ticker, price) =>
    set((s) => ({
      holdings: s.holdings.map((h) => (h.ticker === ticker ? { ...h, current: price } : h)),
    })),
}));

// Alerts Store
export interface Alert {
  id: number;
  asset: string;
  condition: "above" | "below";
  price: string;
  enabled: boolean;
}

interface AlertsState {
  alerts: Alert[];
  addAlert: (a: Omit<Alert, "id">) => void;
  toggleAlert: (id: number) => void;
  deleteAlert: (id: number) => void;
}

export const useAlertsStore = create<AlertsState>((set) => ({
  alerts: [
    { id: 1, asset: "NVDA", condition: "above", price: "$700.00", enabled: true },
    { id: 2, asset: "TSLA", condition: "below", price: "$150.00", enabled: true },
    { id: 3, asset: "BTC", condition: "above", price: "$100,000", enabled: false },
    { id: 4, asset: "ETH", condition: "below", price: "$3,000", enabled: true },
  ],
  addAlert: (a) => set((s) => ({ alerts: [...s.alerts, { ...a, id: Date.now() }] })),
  toggleAlert: (id) =>
    set((s) => ({ alerts: s.alerts.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)) })),
  deleteAlert: (id) => set((s) => ({ alerts: s.alerts.filter((a) => a.id !== id) })),
}));

// Theme Store
interface ThemeState {
  theme: "dark" | "light";
  toggleTheme: () => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: "dark",
  toggleTheme: () => set((s) => ({ theme: s.theme === "dark" ? "light" : "dark" })),
}));
