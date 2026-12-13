const DMY_REGEX = /^\d{2}\/\d{2}\/\d{4}$/;
const DMY_HM_REGEX = /^\d{2}\/\d{2}\/\d{4}\s+\d{2}:\d{2}$/;
const DMY_HMS_REGEX = /^\d{2}\/\d{2}\/\d{4}\s+\d{2}:\d{2}:\d{2}$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

function parseDateValue(raw?: string | number | null): Date | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') {
    if (raw <= 0) return null;
    const ms = raw < 10_000_000_000 ? raw * 1000 : raw;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (ISO_DATE_REGEX.test(trimmed)) {
    const [y, m, d] = trimmed.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  // Handle SQL-style "YYYY-MM-DD HH:mm:ss" as UTC like Android DateFormatUtils
  const sqlNormalized = /^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2}$/.test(trimmed)
    ? `${trimmed.replace(' ', 'T')}Z`
    : trimmed;

  const parsed = new Date(sqlNormalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatDate(raw?: string | number | null): string {
  if (raw === null || raw === undefined) return '—';
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return '—';
    if (DMY_REGEX.test(trimmed)) return trimmed;
    if (DMY_HM_REGEX.test(trimmed) || DMY_HMS_REGEX.test(trimmed)) {
      return trimmed.slice(0, 10);
    }
    const d = parseDateValue(trimmed);
    if (!d) return trimmed;
    return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
  }
  const d = parseDateValue(raw);
  if (!d) return '—';
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function formatDateTime(
  raw?: string | number | null,
  includeSeconds = false
): string {
  if (raw === null || raw === undefined) return '—';
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return '—';
    if (ISO_DATE_REGEX.test(trimmed) || DMY_REGEX.test(trimmed)) {
      return formatDate(trimmed);
    }
    if (DMY_HMS_REGEX.test(trimmed)) {
      return includeSeconds ? trimmed : trimmed.slice(0, 16);
    }
    if (DMY_HM_REGEX.test(trimmed)) {
      return includeSeconds ? `${trimmed}:00` : trimmed;
    }
  }
  const d = parseDateValue(raw);
  if (!d) return typeof raw === 'string' ? raw.trim() || '—' : '—';
  const datePart = `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
  const timePart = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  return includeSeconds ? `${datePart} ${timePart}:${pad2(d.getSeconds())}` : `${datePart} ${timePart}`;
}

export function parseIsoTimestampMillis(raw?: string | null): number | null {
  if (!raw || !raw.trim()) return null;
  const trimmed = raw.trim();
  if (ISO_DATE_REGEX.test(trimmed)) {
    const d = new Date(`${trimmed}T00:00:00Z`);
    return Number.isNaN(d.getTime()) ? null : d.getTime();
  }
  const d = parseDateValue(trimmed);
  return d ? d.getTime() : null;
}

export function formatAmount(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const hasDecimals = Math.abs(safe % 1) > 0.0001;
  try {
    return new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: hasDecimals ? 2 : 0,
      maximumFractionDigits: hasDecimals ? 2 : 0,
    }).format(safe);
  } catch {
    return hasDecimals ? safe.toFixed(2) : Math.round(safe).toString();
  }
}
