'use client';

import { useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Loader2, Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/components/ui/sonner';

type HoldingType = 'stock' | 'crypto';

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

type AddHoldingFormState = {
  ticker: string;
  quantity: string;
  avgPrice: string;
  type: HoldingType;
};

const INITIAL_FORM_STATE: AddHoldingFormState = {
  ticker: '',
  quantity: '',
  avgPrice: '',
  type: 'stock',
};

function getApiUrl(): string {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;

  if (!apiUrl) {
    throw new Error('NEXT_PUBLIC_API_URL is not configured.');
  }

  return apiUrl.replace(/\/+$/, '');
}

function requireRouteSegment(value: string | null | undefined, fieldName: string): string {
  const trimmedValue = value?.trim();

  if (!trimmedValue || trimmedValue.toLowerCase() === 'undefined' || trimmedValue.toLowerCase() === 'null') {
    throw new Error(`Missing ${fieldName} for holdings request.`);
  }

  return trimmedValue;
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
    throw new Error('Missing access token for authenticated portfolio request.');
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
      description: 'Auto-created from the portfolio screen.',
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

  console.log('[Portfolio] GET /api/holdings request', {
    portfolioId,
    hasAccessToken: Boolean(accessToken.trim()),
  });

  const response = await fetchJson<HoldingResponse[]>(`${apiUrl}/api/holdings/${portfolioId}`, {
    headers,
  });

  console.log('[Portfolio] GET /api/holdings response from C#', response);

  return response;
}

async function createHolding(
  apiUrl: string,
  accessToken: string,
  portfolioId: string,
  payload: {
    ticker: string;
    quantity: number;
    avgPrice: number;
    type: HoldingType;
  },
): Promise<HoldingResponse> {
  return fetchJson<HoldingResponse>(`${apiUrl}/api/holdings/${portfolioId}`, {
    method: 'POST',
    headers: createAuthHeaders(accessToken, true),
    body: JSON.stringify(payload),
  });
}

async function deleteHolding(accessToken: string, portfolioId: string, ticker: string): Promise<void> {
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5158';
  const normalizedApiUrl = API_URL.replace(/\/+$/, '');
  const normalizedPortfolioId = requireRouteSegment(portfolioId, 'portfolioId');
  const normalizedTicker = requireRouteSegment(ticker, 'ticker');
  const deleteUrl = `${normalizedApiUrl}/api/v1/portfolios/${encodeURIComponent(normalizedPortfolioId)}/holdings/${encodeURIComponent(normalizedTicker)}`;

  console.log('[Portfolio] DELETE holdings request', {
    url: deleteUrl,
    apiUrl: normalizedApiUrl,
    portfolioId: normalizedPortfolioId,
    ticker: normalizedTicker,
  });

 const response = await fetch(
      deleteUrl,
      {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${accessToken}`
        },
      }
    );

  if (!response.ok) {
    throw new Error(await parseApiError(response));
  }
}

async function loadPortfolioData(
  apiUrl: string,
  accessToken: string,
  userId: string,
  userName?: string | null,
): Promise<{ portfolioId: string; holdings: HoldingRow[] }> {
  const portfolio = await ensurePortfolioForUser(apiUrl, accessToken, userId, userName);
  const holdings = await fetchPortfolioHoldings(apiUrl, accessToken, portfolio.id);

  return {
    portfolioId: portfolio.id,
    holdings: holdings.map(mapHoldingToRow),
  };
}

function mapHoldingToRow(holding: HoldingResponse): HoldingRow {
  const ticker = (holding.ticker ?? holding.assetName ?? '').trim().toUpperCase();
  const name = (holding.name ?? holding.assetName ?? ticker).trim();

  return {
    id: holding.id,
    ticker: ticker || 'UNKNOWN',
    name: name || ticker || 'Unknown asset',
    quantity: toRequiredNumber(holding.quantity, 'quantity'),
    averageBuyPrice: toRequiredNumber(holding.avgPrice ?? holding.averageBuyPrice, 'averageBuyPrice'),
    currentPrice: toRequiredNumber(holding.currentPrice, 'currentPrice'),
    totalValue: toRequiredNumber(holding.totalValue, 'totalValue'),
    pnlValue: toRequiredNumber(holding.pnlValue, 'pnlValue'),
    pnlPercent: toRequiredNumber(holding.pnlPercent, 'pnlPercent'),
  };
}

function toRequiredNumber(value: number | string | null | undefined, fieldName: string): number {
  if (value === null || value === undefined) {
    throw new Error(`Missing ${fieldName} in holdings response.`);
  }

  const parsedValue = Number(value);
  if (!Number.isFinite(parsedValue)) {
    throw new Error(`Invalid ${fieldName} in holdings response.`);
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

export default function PortfolioPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const sessionUser = session?.user as SessionUser | undefined;
  const accessToken = sessionUser?.accessToken;
  const userId = sessionUser?.id;
  const userName = sessionUser?.name ?? sessionUser?.email ?? null;

  const [holdings, setHoldings] = useState<HoldingRow[]>([]);
  const [portfolioId, setPortfolioId] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingTicker, setDeletingTicker] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [formState, setFormState] = useState<AddHoldingFormState>(INITIAL_FORM_STATE);

  const isBootstrappingRef = useRef(false);
  const loadedUserIdRef = useRef<string | null>(null);

  const totalCost = holdings.reduce(
    (sum, holding) => sum + holding.quantity * holding.averageBuyPrice,
    0,
  );
  const totalValue = holdings.reduce((sum, holding) => sum + holding.totalValue, 0);
  const totalPnL = totalValue - totalCost;
  const pnlPercent = totalCost > 0 ? ((totalPnL / totalCost) * 100).toFixed(2) : '0.00';

  useEffect(() => {
    if (status === 'loading') {
      return;
    }

    if (status !== 'authenticated' || !accessToken || !userId) {
      setIsLoading(false);
      setHoldings([]);
      setPortfolioId(null);
      loadedUserIdRef.current = null;
      setErrorMessage('Please sign in to load your portfolio.');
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
        const data = await loadPortfolioData(apiUrl, accessToken, userId, userName);

        if (isCancelled) {
          return;
        }

        setPortfolioId(data.portfolioId);
        setHoldings(data.holdings);
        loadedUserIdRef.current = userId;
      } catch (error) {
        if (isCancelled) {
          return;
        }

        loadedUserIdRef.current = null;
        setErrorMessage(getErrorMessage(error, 'Failed to load portfolio holdings.'));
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

  async function handleRefresh() {
    if (!accessToken || !userId) {
      const message = 'Missing session data. Please sign in again.';
      setErrorMessage(message);
      toast.error(message);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const apiUrl = getApiUrl();
      const data = await loadPortfolioData(apiUrl, accessToken, userId, userName);
      setPortfolioId(data.portfolioId);
      setHoldings(data.holdings);
      loadedUserIdRef.current = userId;
    } catch (error) {
      const message = getErrorMessage(error, 'Failed to reload holdings.');
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }

  async function resolvePortfolioId(currentAccessToken: string, currentUserId: string): Promise<string> {
    if (portfolioId) {
      return requireRouteSegment(portfolioId, 'portfolioId');
    }

    const apiUrl = getApiUrl();
    const portfolio = await ensurePortfolioForUser(apiUrl, currentAccessToken, currentUserId, userName);
    const resolvedPortfolioId = requireRouteSegment(portfolio.id, 'portfolioId');
    setPortfolioId(resolvedPortfolioId);

    return resolvedPortfolioId;
  }

  async function reloadHoldings(currentAccessToken: string, currentPortfolioId: string) {
    const apiUrl = getApiUrl();
    const data = await fetchPortfolioHoldings(apiUrl, currentAccessToken, currentPortfolioId);

    const mappedHoldings = data.map(mapHoldingToRow);
    console.log('[Portfolio] Mapped holdings rows', mappedHoldings);
    setHoldings(mappedHoldings);
  }

  async function handleDelete(ticker: string) {
    if (!accessToken || !userId) {
      const message = 'Missing session data. Please sign in again.';
      setErrorMessage(message);
      toast.error(message);
      return;
    }

    const normalizedTicker = ticker.trim().toUpperCase();
    if (!normalizedTicker) {
      toast.error('Ticker is required.');
      return;
    }

    setDeletingTicker(normalizedTicker);
    setErrorMessage(null);

    try {
      const currentPortfolioId = await resolvePortfolioId(accessToken, userId);

      await deleteHolding(accessToken, currentPortfolioId, normalizedTicker);

      console.log('[Portfolio] DELETE holding succeeded, reloading holdings', {
        portfolioId: currentPortfolioId,
        ticker: normalizedTicker,
      });
      await reloadHoldings(accessToken, currentPortfolioId);
      router.refresh();
      toast.success(`Removed ${normalizedTicker} from your portfolio.`);
    } catch (error) {
      const message = getErrorMessage(error, 'Failed to delete position.');
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setDeletingTicker(null);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!accessToken || !userId) {
      const message = 'Missing session data. Please sign in again.';
      setErrorMessage(message);
      toast.error(message);
      return;
    }

    const ticker = formState.ticker.trim().toUpperCase();
    const quantity = Number(formState.quantity);
    const avgPrice = Number(formState.avgPrice);

    if (!ticker) {
      toast.error('Ticker is required.');
      return;
    }

    if (!Number.isFinite(quantity) || quantity <= 0) {
      toast.error('Quantity must be greater than 0.');
      return;
    }

    if (!Number.isFinite(avgPrice) || avgPrice < 0) {
      toast.error('Avg price cannot be negative.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const currentPortfolioId = await resolvePortfolioId(accessToken, userId);
      const apiUrl = getApiUrl();

      await createHolding(apiUrl, accessToken, currentPortfolioId, {
        ticker,
        quantity,
        avgPrice,
        type: formState.type,
      });

      console.log('[Portfolio] POST /api/holdings succeeded, reloading holdings', {
        portfolioId: currentPortfolioId,
        ticker,
      });
      await reloadHoldings(accessToken, currentPortfolioId);
      router.refresh();

      setFormState(INITIAL_FORM_STATE);
      setIsDialogOpen(false);
      toast.success(`Added ${ticker} to your portfolio.`);
    } catch (error) {
      const message = getErrorMessage(error, 'Failed to add position.');
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-6 space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        <div className="bg-card rounded-lg p-5 card-shadow">
          <p className="text-xs text-card-foreground/50 mb-1">Total Value</p>
          <p className="text-2xl font-prompt font-bold text-card-foreground">
            {formatCurrency(totalValue)}
          </p>
        </div>
        <div className="bg-card rounded-lg p-5 card-shadow">
          <p className="text-xs text-card-foreground/50 mb-1">Total Cost</p>
          <p className="text-2xl font-prompt font-bold text-card-foreground">
            {formatCurrency(totalCost)}
          </p>
        </div>
        <div className="bg-card rounded-lg p-5 card-shadow">
          <p className="text-xs text-card-foreground/50 mb-1">Total P&amp;L</p>
          <p className={`text-2xl font-prompt font-bold ${totalPnL >= 0 ? 'text-positive' : 'text-negative'}`}>
            {totalPnL >= 0 ? '+' : ''}
            {formatCurrency(totalPnL)}
          </p>
          <p className={`text-xs mt-1 ${totalPnL >= 0 ? 'text-positive' : 'text-negative'}`}>
            ({pnlPercent}%)
          </p>
        </div>
        <div className="bg-card rounded-lg p-5 card-shadow">
          <p className="text-xs text-card-foreground/50 mb-1">Positions</p>
          <p className="text-2xl font-prompt font-bold text-card-foreground">{holdings.length}</p>
        </div>
      </div>

      <div className="bg-card rounded-lg p-5 card-shadow">
        <div className="flex flex-col gap-3 mb-4 md:flex-row md:items-start md:justify-between">
          <div>
            <h3 className="font-prompt font-semibold text-card-foreground">Holdings</h3>
            <p className="text-xs text-card-foreground/50 mt-1">
              Current price and P&amp;L are now populated from the backend holdings API. The
              backend is currently simulating a 5% unrealized gain for testing.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleRefresh()}
              disabled={isLoading || status !== 'authenticated'}
            >
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Refresh
            </Button>
            <Button
              type="button"
              onClick={() => setIsDialogOpen(true)}
              disabled={status !== 'authenticated'}
            >
              <Plus size={16} /> Add Position
            </Button>
          </div>
        </div>

        {errorMessage ? (
          <div className="mb-4 rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {errorMessage}
          </div>
        ) : null}

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-card-foreground/10 text-left">
                <th className="pb-3 pr-4 text-card-foreground/50 font-medium">Ticker</th>
                <th className="pb-3 pr-4 text-card-foreground/50 font-medium">Shares</th>
                <th className="pb-3 pr-4 text-card-foreground/50 font-medium">Avg Cost</th>
                <th className="pb-3 pr-4 text-card-foreground/50 font-medium">Current</th>
                <th className="pb-3 pr-4 text-card-foreground/50 font-medium">Value</th>
                <th className="pb-3 pr-4 text-card-foreground/50 font-medium">P&amp;L</th>
                <th className="pb-3 text-card-foreground/50 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-card-foreground/60">
                    <div className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading holdings...
                    </div>
                  </td>
                </tr>
              ) : holdings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-card-foreground/60">
                    No holdings found. Add your first position to populate this portfolio.
                  </td>
                </tr>
              ) : (
                holdings.map((holding) => {
                  return (
                    <tr key={holding.id} className="border-b border-card-foreground/5 last:border-0">
                      <td className="py-3 pr-4">
                        <div>
                          <p className="font-semibold text-card-foreground">{holding.ticker}</p>
                          <p className="text-xs text-card-foreground/50">{holding.name}</p>
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-card-foreground">{holding.quantity}</td>
                      <td className="py-3 pr-4 text-card-foreground">{formatCurrency(holding.averageBuyPrice)}</td>
                      <td className="py-3 pr-4 text-card-foreground">{formatCurrency(holding.currentPrice)}</td>
                      <td className="py-3 pr-4 text-card-foreground font-medium">{formatCurrency(holding.totalValue)}</td>
                      <td className="py-3 pr-4">
                        <div className={holding.pnlValue >= 0 ? 'text-positive' : 'text-negative'}>
                          <p className="font-medium">
                            {holding.pnlValue >= 0 ? '+' : ''}
                            {formatCurrency(holding.pnlValue)}
                          </p>
                          <p className="text-xs">({formatPercent(holding.pnlPercent)})</p>
                        </div>
                      </td>
                      <td className="py-3">
                        <button
                          type="button"
                          onClick={() => void handleDelete(holding.ticker)}
                          disabled={deletingTicker === holding.ticker || status !== 'authenticated'}
                          className="text-negative transition-colors hover:text-negative/80 disabled:cursor-not-allowed disabled:text-card-foreground/30"
                          aria-label={`Delete ${holding.ticker}`}
                        >
                          {deletingTicker === holding.ticker ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 size={16} />
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog
        open={isDialogOpen}
        onOpenChange={(open) => {
          if (isSubmitting && !open) {
            return;
          }

          if (!isSubmitting && !open) {
            setFormState(INITIAL_FORM_STATE);
          }

          setIsDialogOpen(open);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Position</DialogTitle>
            <DialogDescription>
              Submit a new holding to the authenticated portfolio using the backend holdings API.
            </DialogDescription>
          </DialogHeader>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label htmlFor="ticker">Ticker</Label>
              <Input
                id="ticker"
                placeholder="AAPL"
                value={formState.ticker}
                onChange={(event) =>
                  setFormState((current) => ({ ...current, ticker: event.target.value }))
                }
                autoComplete="off"
                disabled={isSubmitting}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="quantity">Quantity</Label>
                <Input
                  id="quantity"
                  type="number"
                  min="0.0001"
                  step="0.0001"
                  placeholder="10"
                  value={formState.quantity}
                  onChange={(event) =>
                    setFormState((current) => ({ ...current, quantity: event.target.value }))
                  }
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="avg-price">Avg Price</Label>
                <Input
                  id="avg-price"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="100"
                  value={formState.avgPrice}
                  onChange={(event) =>
                    setFormState((current) => ({ ...current, avgPrice: event.target.value }))
                  }
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Type</Label>
              <Select
                value={formState.type}
                onValueChange={(value) =>
                  setFormState((current) => ({ ...current, type: value as HoldingType }))
                }
                disabled={isSubmitting}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a holding type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="stock">stock</SelectItem>
                  <SelectItem value="crypto">crypto</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Submit
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
