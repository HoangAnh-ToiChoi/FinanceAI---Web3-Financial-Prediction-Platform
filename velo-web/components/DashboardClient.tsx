'use client';

import StockChart from '@/components/charts/StockChart';

// Placeholder components - will be migrated from Loveable
const TrendingCard = () => (
  <div className="bg-card rounded-lg p-5 card-shadow">
    <h3 className="font-prompt font-semibold text-card-foreground mb-4">Trending Stocks</h3>
    <div className="space-y-3">
      {['NVDA', 'AAPL', 'MSFT', 'TSLA', 'AMZN'].map((ticker, i) => (
        <div key={ticker} className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-muted-foreground text-xs w-4">{i + 1}</span>
            <span className="font-medium text-card-foreground">{ticker}</span>
          </div>
          <span className="text-positive text-sm">+{Math.random() * 5 + 1}%</span>
        </div>
      ))}
    </div>
  </div>
);

const PortfolioCard = () => (
  <div className="bg-card rounded-lg p-5 card-shadow">
    <h3 className="font-prompt font-semibold text-card-foreground mb-4">Portfolio</h3>
    <div className="space-y-4">
      <div>
        <p className="text-xs text-card-foreground/50 mb-1">Total Value</p>
        <p className="text-2xl font-prompt font-bold text-card-foreground">$22,310.44</p>
      </div>
      <div>
        <p className="text-xs text-card-foreground/50 mb-1">Today's Change</p>
        <p className="text-positive font-medium">+$1,234.56 (+5.86%)</p>
      </div>
    </div>
  </div>
);

const TransactionsCard = () => (
  <div className="bg-card rounded-lg p-5 card-shadow">
    <h3 className="font-prompt font-semibold text-card-foreground mb-4">Recent Transactions</h3>
    <div className="space-y-3">
      {[
        { type: 'buy', ticker: 'NVDA', amount: '+5', price: '$3,401.00' },
        { type: 'sell', ticker: 'AAPL', amount: '-10', price: '$1,925.00' },
        { type: 'buy', ticker: 'MSFT', amount: '+3', price: '$1,622.10' },
      ].map((tx, i) => (
        <div key={i} className="flex items-center justify-between">
          <div>
            <p className="font-medium text-card-foreground text-sm">{tx.type === 'buy' ? 'Bought' : 'Sold'} {tx.ticker}</p>
            <p className="text-xs text-card-foreground/50">{tx.amount} shares</p>
          </div>
          <span className={tx.type === 'buy' ? 'text-positive' : 'text-negative'}>{tx.price}</span>
        </div>
      ))}
    </div>
  </div>
);

export default function DashboardClient() {
  return (
    <div className="pt-14">
      <StockChart />
      <div className="max-w-[1440px] mx-auto px-6 py-6 grid grid-cols-1 md:grid-cols-3 gap-5">
        <TrendingCard />
        <PortfolioCard />
        <TransactionsCard />
      </div>
    </div>
  );
}
