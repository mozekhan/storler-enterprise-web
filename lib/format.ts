export function formatCurrency(amount: number | undefined | null, currency = 'NGN'): string {
  if (amount === undefined || amount === null || Number.isNaN(Number(amount))) {
    amount = 0;
  }
  try {
    return new Intl.NumberFormat(currency === 'NGN' ? 'en-NG' : 'en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(amount));
  } catch {
    return `${Number(amount).toFixed(2)} ${currency}`;
  }
}

export function formatNumber(n: number | undefined | null): string {
  return (n ?? 0).toLocaleString();
}

export function formatDate(d: string | Date | undefined | null): string {
  if (!d) return 'N/A';
  try {
    const dt = new Date(d);
    if (Number.isNaN(dt.getTime())) return 'N/A';
    return dt.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return 'N/A';
  }
}

export function formatDateTime(d: string | Date | undefined | null): string {
  if (!d) return 'N/A';
  try {
    const dt = new Date(d);
    if (Number.isNaN(dt.getTime())) return 'N/A';
    return dt.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'N/A';
  }
}

export function formatAddress(address: unknown): string {
  if (!address) return 'Address not provided';
  if (typeof address === 'string') {
    return address.trim() || 'Address not provided';
  }
  if (typeof address === 'object') {
    const val = address as Record<string, unknown>;
    const formatted = [val.street, val.city, val.state, val.zipCode, val.country]
      .filter((part) => typeof part === 'string' && part.trim().length > 0)
      .join(', ');
    return formatted || 'Address not provided';
  }
  return 'Address not provided';
}

export function safeSliceId(id: unknown, length = 8): string {
  if (typeof id !== 'string' || !id.trim()) return 'Unavailable';
  return id.slice(-length);
}
