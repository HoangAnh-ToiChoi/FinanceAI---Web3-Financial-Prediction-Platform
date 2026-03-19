'use client';

import {
  HubConnection,
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
} from '@microsoft/signalr';
import { useEffect, useRef, useState, useCallback } from 'react';

export interface StockUpdate {
  ticker: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  timestamp: Date;
}

export interface AlertNotification {
  id: string;
  userId: string;
  ticker: string;
  condition: 'above' | 'below';
  targetPrice: number;
  currentPrice: number;
  triggered: boolean;
  timestamp: Date;
}

export interface PortfolioUpdate {
  portfolioId: string;
  userId: string;
  holdings: {
    ticker: string;
    value: number;
    change: number;
    changePercent: number;
  }[];
  totalValue: number;
  timestamp: Date;
}

export interface Web3Update {
  address: string;
  balance: number;
  tokens: {
    symbol: string;
    balance: number;
    value: number;
  }[];
  timestamp: Date;
}

export interface UseRealtimeOptions {
  autoConnect?: boolean;
  onStockUpdate?: (update: StockUpdate) => void;
  onAlertTriggered?: (alert: AlertNotification) => void;
  onPortfolioUpdate?: (update: PortfolioUpdate) => void;
  onWeb3Update?: (update: Web3Update) => void;
  onMarketUpdate?: (updates: StockUpdate[]) => void;
}

export interface UseRealtimeReturn {
  isConnected: boolean;
  connect: () => void;
  disconnect: () => void;
  subscribeToStocks: (tickers: string[]) => void;
  unsubscribeFromStocks: (tickers: string[]) => void;
  subscribeToPortfolio: (portfolioId: string) => void;
  lastStockUpdate: StockUpdate | null;
  lastAlert: AlertNotification | null;
  lastPortfolioUpdate: PortfolioUpdate | null;
  lastWeb3Update: Web3Update | null;
}

type CallbackRefs = Pick<
  UseRealtimeOptions,
  'onStockUpdate' | 'onAlertTriggered' | 'onPortfolioUpdate' | 'onWeb3Update' | 'onMarketUpdate'
>;

function normalizeBaseUrl(rawUrl?: string): string {
  const fallbackUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
  const resolvedUrl = (rawUrl || fallbackUrl).trim().replace(/\/$/, '');

  return resolvedUrl.replace(/^ws/i, 'http');
}

function normalizeTickers(tickers: string[]): string[] {
  return Array.from(
    new Set(
      tickers
        .map((ticker) => ticker.trim().toUpperCase())
        .filter(Boolean)
    )
  );
}

function toDate(value: unknown): Date {
  if (value instanceof Date) {
    return value;
  }

  if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  return new Date();
}

function mapStockUpdate(payload: Record<string, unknown>): StockUpdate {
  return {
    ticker: String(payload.ticker ?? payload.symbol ?? '').toUpperCase(),
    price: Number(payload.price ?? 0),
    change: Number(payload.change ?? 0),
    changePercent: Number(payload.changePercent ?? payload.percentChange ?? 0),
    volume: Number(payload.volume ?? 0),
    timestamp: toDate(payload.timestamp ?? payload.ts),
  };
}

export function useRealtime(options: UseRealtimeOptions = {}): UseRealtimeReturn {
  const {
    autoConnect = true,
    onStockUpdate,
    onAlertTriggered,
    onPortfolioUpdate,
    onWeb3Update,
    onMarketUpdate,
  } = options;

  const callbacksRef = useRef<CallbackRefs>({});
  const connectionRef = useRef<HubConnection | null>(null);
  const startPromiseRef = useRef<Promise<void> | null>(null);
  const subscribedTickersRef = useRef<Set<string>>(new Set());
  const stockFilterActiveRef = useRef(false);
  const [isConnected, setIsConnected] = useState(false);
  const [lastStockUpdate, setLastStockUpdate] = useState<StockUpdate | null>(null);
  const [lastAlert] = useState<AlertNotification | null>(null);
  const [lastPortfolioUpdate] = useState<PortfolioUpdate | null>(null);
  const [lastWeb3Update] = useState<Web3Update | null>(null);

  const baseUrl = normalizeBaseUrl(process.env.NEXT_PUBLIC_WS_URL || process.env.NEXT_PUBLIC_API_URL);
  const hubUrl = `${baseUrl}/hubs/market`;

  useEffect(() => {
    callbacksRef.current = {
      onStockUpdate,
      onAlertTriggered,
      onPortfolioUpdate,
      onWeb3Update,
      onMarketUpdate,
    };
  }, [onStockUpdate, onAlertTriggered, onPortfolioUpdate, onWeb3Update, onMarketUpdate]);

  const syncStockSubscriptions = useCallback(async (connection: HubConnection) => {
    const tickers = Array.from(subscribedTickersRef.current);

    if (tickers.length === 0) {
      return;
    }

    if (connection.state !== HubConnectionState.Connected) {
      return;
    }

    await connection.invoke('SubscribeStock', tickers);
  }, []);

  const createConnection = useCallback(() => {
    const connection = new HubConnectionBuilder()
      .withUrl(hubUrl)
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build();

    connection.on('StockUpdate', (payload: Record<string, unknown>) => {
      const update = mapStockUpdate(payload);
      const trackedTickers = subscribedTickersRef.current;

      if (stockFilterActiveRef.current && !trackedTickers.has(update.ticker)) {
        return;
      }

      setLastStockUpdate(update);
      callbacksRef.current.onStockUpdate?.(update);
      callbacksRef.current.onMarketUpdate?.([update]);
    });

    connection.onreconnecting((error) => {
      console.error('Realtime: reconnecting', error);
      setIsConnected(false);
    });

    connection.onreconnected(async () => {
      setIsConnected(true);

      try {
        await syncStockSubscriptions(connection);
      } catch (error) {
        console.error('Realtime: failed to restore subscriptions', error);
      }
    });

    connection.onclose((error) => {
      if (error) {
        console.error('Realtime: disconnected', error);
      }
      setIsConnected(false);
    });

    return connection;
  }, [hubUrl, syncStockSubscriptions]);

  const ensureConnected = useCallback(async (): Promise<HubConnection> => {
    if (!connectionRef.current) {
      connectionRef.current = createConnection();
    }

    const connection = connectionRef.current;

    if (connection.state === HubConnectionState.Connected) {
      return connection;
    }

    if (connection.state === HubConnectionState.Connecting && startPromiseRef.current) {
      await startPromiseRef.current;
      return connection;
    }

    if (connection.state === HubConnectionState.Reconnecting) {
      throw new Error('Realtime connection is reconnecting.');
    }

    startPromiseRef.current ??= connection
      .start()
      .then(() => {
        setIsConnected(true);
      })
      .finally(() => {
        startPromiseRef.current = null;
      });

    await startPromiseRef.current;

    return connection;
  }, [createConnection]);

  const connect = useCallback(() => {
    void ensureConnected()
      .then((connection) => syncStockSubscriptions(connection))
      .catch((error) => {
        console.error('Realtime: failed to connect', error);
      });
  }, [ensureConnected, syncStockSubscriptions]);

  const disconnect = useCallback(() => {
    const connection = connectionRef.current;
    connectionRef.current = null;
    startPromiseRef.current = null;
    setIsConnected(false);

    if (!connection) {
      return;
    }

    void connection.stop().catch((error) => {
      console.error('Realtime: failed to disconnect', error);
    });
  }, []);

  const subscribeToStocks = useCallback((tickers: string[]) => {
    const normalizedTickers = normalizeTickers(tickers);

    if (normalizedTickers.length === 0) {
      return;
    }

    stockFilterActiveRef.current = true;
    for (const ticker of normalizedTickers) {
      subscribedTickersRef.current.add(ticker);
    }

    void ensureConnected()
      .then((connection) => connection.invoke('SubscribeStock', normalizedTickers))
      .catch((error) => {
        console.error('Realtime: failed to subscribe stocks', error);
      });
  }, [ensureConnected]);

  const unsubscribeFromStocks = useCallback((tickers: string[]) => {
    const normalizedTickers = normalizeTickers(tickers);

    if (normalizedTickers.length === 0) {
      return;
    }

    stockFilterActiveRef.current = true;
    for (const ticker of normalizedTickers) {
      subscribedTickersRef.current.delete(ticker);
    }
  }, []);

  const subscribeToPortfolio = useCallback((_portfolioId: string) => {
    void ensureConnected().catch((error) => {
      console.error('Realtime: failed to connect for portfolio subscription', error);
    });
  }, [ensureConnected]);

  useEffect(() => {
    if (autoConnect) {
      connect();
    }

    return () => {
      disconnect();
    };
  }, [autoConnect, connect, disconnect]);

  return {
    isConnected,
    connect,
    disconnect,
    subscribeToStocks,
    unsubscribeFromStocks,
    subscribeToPortfolio,
    lastStockUpdate,
    lastAlert,
    lastPortfolioUpdate,
    lastWeb3Update,
  };
}

export function useStockSubscription(tickers: string[], enabled: boolean = true) {
  const { subscribeToStocks, unsubscribeFromStocks, lastStockUpdate } = useRealtime({
    autoConnect: false,
  });

  useEffect(() => {
    if (enabled && tickers.length > 0) {
      subscribeToStocks(tickers);
    }

    return () => {
      if (tickers.length > 0) {
        unsubscribeFromStocks(tickers);
      }
    };
  }, [enabled, tickers, subscribeToStocks, unsubscribeFromStocks]);

  return { lastStockUpdate };
}

export function useAlertSubscription() {
  const { lastAlert } = useRealtime({
    autoConnect: true,
  });

  return { lastAlert };
}

export function usePortfolioSubscription(portfolioId: string) {
  const { subscribeToPortfolio, lastPortfolioUpdate } = useRealtime({
    autoConnect: true,
  });

  useEffect(() => {
    if (portfolioId) {
      subscribeToPortfolio(portfolioId);
    }
  }, [portfolioId, subscribeToPortfolio]);

  return { lastPortfolioUpdate };
}



