'use client';

import { useParams } from 'next/navigation';
import StockChart from '@/components/charts/StockChart';
import AISignalCard from '@/components/charts/AISignalCard';

export default function StockPage() {
  const params = useParams();
  const ticker = (params?.ticker as string) ?? 'MSFT';
  
  return (
    <div className="max-w-[1440px] mx-auto px-6 py-6">
      <StockChart ticker={ticker} showPrediction showFundamentals />
      
      {/* AI Signal Card */}
      <AISignalCard 
        ticker={ticker}
        className="mt-6"
        onAddToPortfolio={() => console.log('Add to portfolio:', ticker)}
        onAddToWatchlist={() => console.log('Add to watchlist:', ticker)}
      />
    </div>
  );
}
