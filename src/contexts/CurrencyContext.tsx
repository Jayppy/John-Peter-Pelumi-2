import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_CURRENCIES } from '../config/defaults';
import { fetchExchangeRates } from '../services/apiClient';
import { getSupportedCurrencies } from '../services/firestoreService';
import type { ExchangeRateData, SupportedCurrency } from '../types/platform';

interface CurrencyContextValue {
  selectedCurrency: string;
  setSelectedCurrency: (code: string) => void;
  currencies: SupportedCurrency[];
  fxData: ExchangeRateData | null;
  fxLoading: boolean;
  formatProductPrice: (priceNgn: number | null) => {
    primaryDisplay: string;
    referenceDisplay: string;
    isConverted: boolean;
    isUnavailable: boolean;
  };
  refreshCurrencies: () => Promise<void>;
}

const CurrencyContext = createContext<CurrencyContextValue | undefined>(undefined);

function formatNumber(amount: number, currencyCode: string, symbol: string): string {
  try {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: currencyCode,
      maximumFractionDigits: currencyCode === 'NGN' ? 0 : 2,
    }).format(amount);
  } catch {
    return `${symbol}${amount.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  }
}

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currencies, setCurrencies] = useState<SupportedCurrency[]>(DEFAULT_CURRENCIES);
  const [selectedCurrency, setSelectedCurrencyState] = useState<string>(() => {
    if (typeof window === 'undefined') return 'NGN';
    return localStorage.getItem('jpp_currency') || 'NGN';
  });
  const [fxData, setFxData] = useState<ExchangeRateData | null>(null);
  const [fxLoading, setFxLoading] = useState<boolean>(true);

  const refreshCurrencies = useCallback(async () => {
    try {
      const list = await getSupportedCurrencies(false);
      setCurrencies(list);
    } catch {
      setCurrencies(DEFAULT_CURRENCIES);
    }
  }, []);

  useEffect(() => {
    refreshCurrencies();
    let cancelled = false;
    setFxLoading(true);
    fetchExchangeRates('NGN')
      .then((data) => {
        if (!cancelled) setFxData(data);
      })
      .catch(() => {
        if (!cancelled) {
          setFxData({
            base: 'NGN',
            provider: 'Unavailable (NGN reference only)',
            rates: { NGN: 1 },
            updatedAtIso: '',
            isFallback: true,
          });
        }
      })
      .finally(() => {
        if (!cancelled) setFxLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshCurrencies]);

  const setSelectedCurrency = (code: string) => {
    const upper = code.toUpperCase();
    setSelectedCurrencyState(upper);
    try {
      localStorage.setItem('jpp_currency', upper);
    } catch {
      // ignore
    }
  };

  const formatProductPrice = useCallback(
    (priceNgn: number | null) => {
      if (priceNgn === null || priceNgn === undefined || Number.isNaN(priceNgn)) {
        return {
          primaryDisplay: 'Price set by store',
          referenceDisplay: 'NGN price pending configuration',
          isConverted: false,
          isUnavailable: false,
        };
      }

      const ngnFormatted = formatNumber(priceNgn, 'NGN', '₦');
      if (selectedCurrency === 'NGN') {
        return {
          primaryDisplay: ngnFormatted,
          referenceDisplay: ngnFormatted,
          isConverted: false,
          isUnavailable: false,
        };
      }

      const rate = fxData?.rates?.[selectedCurrency];
      const targetMeta = currencies.find((c) => c.code === selectedCurrency);
      if (!rate || rate <= 0) {
        return {
          primaryDisplay: ngnFormatted,
          referenceDisplay: `${ngnFormatted} (FX rate for ${selectedCurrency} unavailable)`,
          isConverted: false,
          isUnavailable: true,
        };
      }

      const converted = priceNgn * rate;
      return {
        primaryDisplay: `~${formatNumber(converted, selectedCurrency, targetMeta?.symbol || selectedCurrency)}`,
        referenceDisplay: `Reference: ${ngnFormatted}`,
        isConverted: true,
        isUnavailable: false,
      };
    },
    [selectedCurrency, fxData, currencies]
  );

  return (
    <CurrencyContext.Provider
      value={{
        selectedCurrency,
        setSelectedCurrency,
        currencies,
        fxData,
        fxLoading,
        formatProductPrice,
        refreshCurrencies,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error('useCurrency must be used inside CurrencyProvider');
  return ctx;
}
