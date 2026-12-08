import React, { useEffect, useState } from 'react';
import { DEFAULT_CURRENCIES } from '../../config/defaults';
import { useCurrency } from '../../contexts/CurrencyContext';
import { getSupportedCurrencies, saveCurrency } from '../../services/firestoreService';
import type { SupportedCurrency } from '../../types/platform';
import { AdminLayout } from './AdminLayout';

export function AdminCurrenciesManager() {
  const { fxData, refreshCurrencies } = useCurrency();
  const [currencies, setCurrencies] = useState<SupportedCurrency[]>(DEFAULT_CURRENCIES);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [symbol, setSymbol] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const list = await getSupportedCurrencies(true).catch(() => DEFAULT_CURRENCIES);
    setCurrencies(list);
  };

  useEffect(() => {
    load();
  }, []);

  const toggleCurrency = async (c: SupportedCurrency) => {
    await saveCurrency({ ...c, enabled: !c.enabled });
    await load();
    await refreshCurrencies();
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim() || !symbol.trim()) return;
    setSaving(true);
    try {
      await saveCurrency({
        code: code.trim().toUpperCase(),
        name: name.trim(),
        symbol: symbol.trim(),
        enabled: true,
        sortOrder: currencies.length + 1,
      });
      setCode('');
      setName('');
      setSymbol('');
      await load();
      await refreshCurrencies();
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title="Currencies & Exchange Rates"
      subtitle="NGN (₦) remains the authoritative reference currency. Live FX rates power indicative conversions."
    >
      <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 text-xs space-y-1">
        <p className="font-medium text-[var(--text-primary)]">
          FX Provider: {fxData?.provider || 'Checking...'}
        </p>
        <p className="text-[var(--text-muted)] font-mono tabular-nums">
          Base: NGN · Last Updated: {fxData?.updatedAtIso ? new Date(fxData.updatedAtIso).toLocaleString() : 'Unavailable'}
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-medium mb-1">ISO Code (e.g. ZAR)</label>
          <input
            type="text"
            maxLength={5}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            className="w-full px-3 py-2 text-xs border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Currency Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Symbol</label>
          <input
            type="text"
            maxLength={6}
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 text-xs font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)]"
        >
          Add Currency
        </button>
      </form>

      <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[var(--border-hairline)] text-left text-[var(--text-muted)]">
              <th className="p-3 font-medium">Code</th>
              <th className="p-3 font-medium">Name</th>
              <th className="p-3 font-medium">Symbol</th>
              <th className="p-3 font-medium text-right">1 NGN Rate</th>
              <th className="p-3 font-medium text-right">Status</th>
            </tr>
          </thead>
          <tbody>
            {currencies.map((c) => (
              <tr key={c.code} className="border-b border-[var(--border-hairline)] last:border-none">
                <td className="p-3 font-mono font-medium">{c.code}</td>
                <td className="p-3">{c.name}</td>
                <td className="p-3">{c.symbol}</td>
                <td className="p-3 text-right font-mono tabular-nums">
                  {c.code === 'NGN' ? '1.0000' : fxData?.rates?.[c.code]?.toFixed(6) || '—'}
                </td>
                <td className="p-3 text-right">
                  <button
                    type="button"
                    disabled={c.code === 'NGN'}
                    onClick={() => toggleCurrency(c)}
                    className="px-3 py-1 border border-[var(--border-hairline)] disabled:opacity-50"
                  >
                    {c.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}
