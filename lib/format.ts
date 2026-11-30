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
    return new Date(d).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return 'N/A';
  }
}