'use client';

import { useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { Loader2 } from 'lucide-react';

import StockChart from '@/components/charts/StockChart';

type SessionUser = {
  id?: string;
  accessToken?: string;
  name?: string | null;
  email?: string | null;
};

type PortfolioResponse = {
  id: string;
  name: string;
  description?: string | null;
  totalInvested: number;
  createdAt: string;
};

type HoldingResponse = {
  id: string;
  ticker?: string | null;
  name?: string | null;
  assetName?: string | null;
  quantity: number;
  avgPrice?: number | null;
  averageBuyPrice?: number | null;
  currentPrice?: number | null;
  totalValue?: number | null;
  pnlValue?: number | null;
  pnlPercent?: number | null;
};

type HoldingRow = {
  id: string;
  ticker: string;
  name: string;
  quantity: number;
  averageBuyPrice: number;
  currentPrice: number;
  totalValue: number;
  pnlValue: number;
  pnlPercent: number;
};

function getApiUrl(): string {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;

  if (!apiUrl) {
    throw new Error('NEXT_PUBLIC_API_URL is not configured.');
  }

  return apiUrl;
}

async function parseApiError(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as {
      detail?: string;
      message?: string;
      title?: string;
      errors?: Record<string, string[]>;
    };

    if (payload.detail) {
      return payload.detail;
    }

    if (payload.message) {
      return payload.message;
    }

    if (payload.title) {
      return payload.title;
    }

    const firstValidationError = payload.errors
      ? Object.values(payload.errors).flat()[0]
      : null;

    if (firstValidationError) {
      return firstValidationError;
    }
  } catch {
    // Ignore parsing failures and fall back to the status message below.
  }

  return `Request failed with status ${response.status}.`;
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    cache: 'no-store',
    ...init,
  });

  if (!response.ok) {
    throw new Error(await parseApiError(response));
  }

  return (await response.json()) as T;
}

function buildDefaultPortfolioName(userId: string, userName?: string | null): string {
  const trimmedName = userName?.trim();

  if (trimmedName) {
    const suffix = trimmedName.endsWith('s') ? "'" : "'s";
    return `${trimmedName}${suffix} Portfolio`.slice(0, 100);
  }

  return `Portfolio ${userId.slice(0, 8)}`;
}

function createAuthHeaders(accessToken: string, includeJson = false): HeadersInit {
  const trimmedToken = accessToken.trim();

  if (!trimmedToken) {
    throw new Error('Missing access token for authenticated dashboard request.');
  }

  return {
    ...(includeJson ? { 'Content-Type': 'application/json' } : {}),
    Authorization: `Bearer ${trimmedToken}`,
  };
}

async function fetchUserPortfolios(apiUrl: string, accessToken: string): Promise<PortfolioResponse[]> {
  return fetchJson<PortfolioResponse[]>(`${apiUrl}/api/portfolios`, {
    headers: createAuthHeaders(accessToken),
  });
}

async function createDefaultPortfolio(
  apiUrl: string,
  accessToken: string,
  userId: string,
  userName?: string | null,
): Promise<PortfolioResponse> {
  return fetchJson<PortfolioResponse>(`${apiUrl}/api/portfolios`, {
    method: 'POST',
    headers: createAuthHeaders(accessToken, true),
    body: JSON.stringify({
      name: buildDefaultPortfolioName(userId, userName),
      description: 'Auto-created from the dashboard screen.',
    }),
  });
}

async function ensurePortfolioForUser(
  apiUrl: string,
  accessToken: string,
  userId: string,
  userName?: string | null,
): Promise<PortfolioResponse> {
  const portfolios = await fetchUserPortfolios(apiUrl, accessToken);
  return portfolios[0] ?? createDefaultPortfolio(apiUrl, accessToken, userId, userName);
}

async function fetchPortfolioHoldings(
  apiUrl: string,
  accessToken: string,
  portfolioId: string,
): Promise<HoldingResponse[]> {
  const headers = createAuthHeaders(accessToken);

  console.log('[Dashboard] GET /api/holdings request', {
    portfolioId,
    hasAccessToken: Boolean(accessToken.trim()),
  });

  const response = await fetchJson<HoldingResponse[]>(`${apiUrl}/api/holdings/${portfolioId}`, {
    headers,
  });

  console.log('[Dashboard] GET /api/holdings response from C#', response);

  return response;
}

async function loadDashboardData(
  apiUrl: string,
  accessToken: string,
  userId: string,
  userName?: string | null,
): Promise<HoldingRow[]> {
  const portfolio = await ensurePortfolioForUser(apiUrl, accessToken, userId, userName);
  const holdings = await fetchPortfolioHoldings(apiUrl, accessToken, portfolio.id);

  return holdings.map(mapHoldingToRow);
}

function mapHoldingToRow(holding: HoldingResponse): HoldingRow {
  const ticker = (holding.ticker ?? holding.assetName ?? '').trim().toUpperCase();
  const name = (holding.name ?? holding.assetName ?? ticker).trim();

  return {
    id: holding.id,
    ticker: ticker || 'UNKNOWN',
    name: name || ticker || 'Unknown asset',
    quantity: toRequiredNumber(holding.quantity, 'quantity'),
    averageBuyPrice: toRequiredNumber(
      holding.avgPrice ?? holding.averageBuyPrice,
      'averageBuyPrice',
    ),
    currentPrice: toRequiredNumber(holding.currentPrice, 'currentPrice'),
    totalValue: toRequiredNumber(holding.totalValue, 'totalValue'),
    pnlValue: toRequiredNumber(holding.pnlValue, 'pnlValue'),
    pnlPercent: toRequiredNumber(holding.pnlPercent, 'pnlPercent'),
  };
}

function toRequiredNumber(value: number | string | null | undefined, fieldName: string): number {
  if (value === null || value === undefined) {
    throw new Error(`Missing ${fieldName} in dashboard holdings response.`);
  }

  const parsedValue = Number(value);
  if (!Number.isFinite(parsedValue)) {
    throw new Error(`Invalid ${fieldName} in dashboard holdings response.`);
  }

  return parsedValue;
}

function formatCurrency(value: number): string {
  return `$${value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatPercent(value: number): string {
  return `${value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}%`;
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

function LoadingBlock({ label }: { label: string }) {
  return (
    <div className="flex min-h-[164px] items-center justify-center text-sm text-card-foreground/60">
      <div className="inline-flex items-center gap-2">
        <Loader2 className="h-4 w-4 animate-spin" />
        {label}
      </div>
    </div>
  );
}

function EmptyBlock({ label }: { label: string }) {
  return (
    <div className="flex min-h-[164px] items-center justify-center text-sm text-card-foreground/60">
      {label}
    </div>
  );
}

function ErrorBlock({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
      {message}
    </div>
  );
}

function MyTopHoldingsCard({
  isLoading,
  errorMessage,
  holdings,
}: {
  isLoading: boolean;
  errorMessage: string | null;
  holdings: HoldingRow[];
}) {
  return (
    <div className="bg-card rounded-lg p-5 card-shadow">
      <h3 className="font-prompt font-semibold text-card-foreground mb-4">My Top Holdings</h3>

      {isLoading ? <LoadingBlock label="Loading holdings..." /> : null}
      {!isLoading && errorMessage ? <ErrorBlock message={errorMessage} /> : null}
      {!isLoading && !errorMessage && holdings.length === 0 ? <EmptyBlock label="No holdings yet" /> : null}
      {!isLoading && !errorMessage && holdings.length > 0 ? (
        <div className="space-y-3">
          {holdings.map((holding, index) => (
            <div key={holding.id} className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="text-muted-foreground text-xs w-4">{index + 1}</span>
                <div className="min-w-0">
                  <p className="font-medium text-card-foreground">{holding.ticker}</p>
                  <p className="truncate text-xs text-card-foreground/50">
                    {holding.quantity} units
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p className="text-sm font-medium text-card-foreground">
                  {formatCurrency(holding.totalValue)}
                </p>
                <p className={holding.pnlValue >= 0 ? 'text-positive text-xs' : 'text-negative text-xs'}>
                  {holding.pnlValue >= 0 ? '+' : ''}
                  {formatPercent(holding.pnlPercent)}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function PortfolioCard({
  isLoading,
  errorMessage,
  totalValue,
  totalCost,
  totalPnl,
  totalPnlPercent,
  positions,
}: {
  isLoading: boolean;
  errorMessage: string | null;
  totalValue: number;
  totalCost: number;
  totalPnl: number;
  totalPnlPercent: number;
  positions: number;
}) {
  return (
    <div className="bg-card rounded-lg p-5 card-shadow">
      <h3 className="font-prompt font-semibold text-card-foreground mb-4">Portfolio</h3>

      {isLoading ? <LoadingBlock label="Loading portfolio..." /> : null}
      {!isLoading && errorMessage ? <ErrorBlock message={errorMessage} /> : null}
      {!isLoading && !errorMessage ? (
        <div className="space-y-4">
          <div>
            <p className="text-xs text-card-foreground/50 mb-1">Total Value</p>
            <p className="text-2xl font-prompt font-bold text-card-foreground">
              {formatCurrency(totalValue)}
            </p>
          </div>

          <div>
            <p className="text-xs text-card-foreground/50 mb-1">Total Cost</p>
            <p className="font-medium text-card-foreground">{formatCurrency(totalCost)}</p>
          </div>

          <div>
            <p className="text-xs text-card-foreground/50 mb-1">Total P&amp;L</p>
            <p className={totalPnl >= 0 ? 'text-positive font-medium' : 'text-negative font-medium'}>
              {totalPnl >= 0 ? '+' : ''}
              {formatCurrency(totalPnl)} ({formatPercent(totalPnlPercent)})
            </p>
          </div>

          <div>
            <p className="text-xs text-card-foreground/50 mb-1">Positions</p>
            <p className="font-medium text-card-foreground">{positions}</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function TransactionsCard() {
  return (
    <div className="bg-card rounded-lg p-5 card-shadow">
      <h3 className="font-prompt font-semibold text-card-foreground mb-4">Recent Transactions</h3>
      <div className="flex min-h-[164px] items-center justify-center text-sm text-card-foreground/60">
        Coming soon.
      </div>
    </div>
  );
}

export default function DashboardClient() {
  const { data: session, status } = useSession();
  const sessionUser = session?.user as SessionUser | undefined;
  const accessToken = sessionUser?.accessToken;
  const userId = sessionUser?.id;
  const userName = sessionUser?.name ?? sessionUser?.email ?? null;

  const [holdings, setHoldings] = useState<HoldingRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isBootstrappingRef = useRef(false);
  const loadedUserIdRef = useRef<string | null>(null);

  const totalValue = holdings.reduce(
    (sum, holding) => sum + holding.quantity * holding.currentPrice,
    0,
  );
  const totalCost = holdings.reduce(
    (sum, holding) => sum + holding.quantity * holding.averageBuyPrice,
    0,
  );
  const totalPnl = totalValue - totalCost;
  const totalPnlPercent = totalCost > 0 ? (totalPnl / totalCost) * 100 : 0;
  const topHoldings = [...holdings]
    .sort((left, right) => right.totalValue - left.totalValue)
    .slice(0, 5);

  useEffect(() => {
    if (status === 'loading') {
      return;
    }

    if (status !== 'authenticated' || !accessToken || !userId) {
      setIsLoading(false);
      setHoldings([]);
      loadedUserIdRef.current = null;
      setErrorMessage('Please sign in to load your dashboard.');
      return;
    }

    if (isBootstrappingRef.current || loadedUserIdRef.current === userId) {
      return;
    }

    let isCancelled = false;

    isBootstrappingRef.current = true;
    setIsLoading(true);
    setErrorMessage(null);

    void (async () => {
      try {
        const apiUrl = getApiUrl();
        const nextHoldings = await loadDashboardData(apiUrl, accessToken, userId, userName);

        if (isCancelled) {
          return;
        }

        setHoldings(nextHoldings);
        loadedUserIdRef.current = userId;
      } catch (error) {
        if (isCancelled) {
          return;
        }

        loadedUserIdRef.current = null;
        setErrorMessage(getErrorMessage(error, 'Failed to load dashboard portfolio data.'));
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }

        isBootstrappingRef.current = false;
      }
    })();

    return () => {
      isCancelled = true;
    };
  }, [accessToken, status, userId, userName]);

  return (
    <div className="pt-14">
      <StockChart />
      <div className="max-w-[1440px] mx-auto px-6 py-6 grid grid-cols-1 md:grid-cols-3 gap-5">
        <MyTopHoldingsCard
          isLoading={isLoading}
          errorMessage={errorMessage}
          holdings={topHoldings}
        />
        <PortfolioCard
          isLoading={isLoading}
          errorMessage={errorMessage}
          totalValue={totalValue}
          totalCost={totalCost}
          totalPnl={totalPnl}
          totalPnlPercent={totalPnlPercent}
          positions={holdings.length}
        />
        <TransactionsCard />
      </div>
    </div>
  );
}
