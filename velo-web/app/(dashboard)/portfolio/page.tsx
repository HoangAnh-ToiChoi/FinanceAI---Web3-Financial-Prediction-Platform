'use client';

import { usePortfolioStore, type Holding } from '@/store';
import { ArrowUpRight, ArrowDownLeft, Plus, Trash2 } from 'lucide-react';

export default function PortfolioPage() {
  const { holdings, cashAvailable } = usePortfolioStore();

  const totalValue = holdings.reduce((sum, h) => sum + h.shares * h.current, 0);
  const totalCost = holdings.reduce((sum, h) => sum + h.shares * h.avgCost, 0);
  const totalPnL = totalValue - totalCost;
  const pnlPercent = ((totalPnL / totalCost) * 100).toFixed(2);

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-6 space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        <div className="bg-card rounded-lg p-5 card-shadow">
          <p className="text-xs text-card-foreground/50 mb-1">Total Value</p>
          <p className="text-2xl font-prompt font-bold text-card-foreground">
            ${totalValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="bg-card rounded-lg p-5 card-shadow">
          <p className="text-xs text-card-foreground/50 mb-1">Total Cost</p>
          <p className="text-2xl font-prompt font-bold text-card-foreground">
            ${totalCost.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="bg-card rounded-lg p-5 card-shadow">
          <p className="text-xs text-card-foreground/50 mb-1">Total P&L</p>
          <p className={`text-2xl font-prompt font-bold ${totalPnL >= 0 ? 'text-positive' : 'text-negative'}`}>
            {totalPnL >= 0 ? '+' : ''}${totalPnL.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="bg-card rounded-lg p-5 card-shadow">
          <p className="text-xs text-card-foreground/50 mb-1">Cash Available</p>
          <p className="text-2xl font-prompt font-bold text-card-foreground">
            ${cashAvailable.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
        </div>
      </div>

      {/* Holdings Table */}
      <div className="bg-card rounded-lg p-5 card-shadow">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-prompt font-semibold text-card-foreground">Holdings</h3>
          <button className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium">
            <Plus size={16} /> Add Position
          </button>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-card-foreground/10 text-left">
                <th className="pb-3 pr-4 text-card-foreground/50 font-medium">Ticker</th>
                <th className="pb-3 pr-4 text-card-foreground/50 font-medium">Shares</th>
                <th className="pb-3 pr-4 text-card-foreground/50 font-medium">Avg Cost</th>
                <th className="pb-3 pr-4 text-card-foreground/50 font-medium">Current</th>
                <th className="pb-3 pr-4 text-card-foreground/50 font-medium">Value</th>
                <th className="pb-3 pr-4 text-card-foreground/50 font-medium">P&L</th>
                <th className="pb-3 text-card-foreground/50 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {holdings.map((holding) => {
                const value = holding.shares * holding.current;
                const cost = holding.shares * holding.avgCost;
                const pnl = value - cost;
                const pnlPct = ((pnl / cost) * 100).toFixed(2);
                
                return (
                  <tr key={holding.ticker} className="border-b border-card-foreground/5 last:border-0">
                    <td className="py-3 pr-4">
                      <div>
                        <p className="font-semibold text-card-foreground">{holding.ticker}</p>
                        <p className="text-xs text-card-foreground/50">{holding.name}</p>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-card-foreground">{holding.shares}</td>
                    <td className="py-3 pr-4 text-card-foreground">${holding.avgCost.toFixed(2)}</td>
                    <td className="py-3 pr-4 text-card-foreground">${holding.current.toFixed(2)}</td>
                    <td className="py-3 pr-4 text-card-foreground font-medium">${value.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                    <td className="py-3 pr-4">
                      <div className={pnl >= 0 ? 'text-positive' : 'text-negative'}>
                        <p className="font-medium">{pnl >= 0 ? '+' : ''}${pnl.toFixed(2)}</p>
                        <p className="text-xs">({pnlPct}%)</p>
                      </div>
                    </td>
                    <td className="py-3">
                      <button className="text-card-foreground/50 hover:text-negative transition-colors">
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
