// -----------------------------------------------------------------------------
// Client of the EnergyZero price API, the public source of the Energie VanOns
// dynamic contract (Energie VanOns resells EnergyZero's hourly market prices).
// No account, no API key. Node's native `fetch` is enough.
//
// The parsing and the analysis are pure functions, tested without the network.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'energyzero' });

const API_URL = 'https://api.energyzero.nl/v1/energyprices';
const HOUR_MS = 3_600_000;
// The market days follow the Dutch clock.
export const TIME_ZONE = 'Europe/Amsterdam';

// API parameters: `interval=4` is the hourly price, `usageType=1` electricity.
const INTERVAL_HOURLY = 4;
const USAGE_ELECTRICITY = 1;

/**
 * Fetch the hourly electricity prices around now (yesterday evening to the end
 * of tomorrow, which the market publishes in the afternoon).
 * @param {{ include_vat: boolean }} config
 * @param {Date} [now]
 * @returns {Promise<Array<{ start: number, price: number }>>} sorted, `start` in ms
 */
export async function fetchPrices({ include_vat: includeVat }, now = new Date()) {
  const from = new Date(now.getTime() - 26 * HOUR_MS).toISOString();
  const till = new Date(now.getTime() + 48 * HOUR_MS).toISOString();
  const url =
    `${API_URL}?fromDate=${encodeURIComponent(from)}&tillDate=${encodeURIComponent(till)}` +
    `&interval=${INTERVAL_HOURLY}&usageType=${USAGE_ELECTRICITY}&inclBtw=${includeVat !== false}`;
  logger.debug('EnergyZero request ->', url);
  const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  if (!response.ok) {
    throw new Error(`EnergyZero HTTP ${response.status}`);
  }
  return parsePrices(await response.json());
}

/**
 * Turn the API body into a sorted list of hourly prices (euro per kWh).
 * Entries that are not a finite price at a valid date are ignored.
 */
export function parsePrices(body) {
  const prices = [];
  for (const entry of body?.Prices ?? []) {
    const start = Date.parse(entry?.readingDate);
    const price = Number(entry?.price);
    if (Number.isFinite(start) && Number.isFinite(price) && entry.price !== null) {
      prices.push({ start, price });
    }
  }
  return prices.sort((a, b) => a.start - b.start);
}

// Built once: Intl formatters hold native memory the GC does not see, so one
// per call made the container's memory grow.
const DAY_FORMAT = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

// The calendar day ("2026-12-17") of a timestamp on the Dutch clock.
function dayOf(ms) {
  return DAY_FORMAT.format(ms);
}

/**
 * Classify a price against the user's thresholds.
 * @returns {'cheap' | 'normal' | 'expensive'}
 */
export function priceLevel(price, { cheap_threshold: cheap, expensive_threshold: expensive }) {
  if (price <= cheap) return 'cheap';
  if (price >= expensive) return 'expensive';
  return 'normal';
}

/**
 * Summarize the prices at a given moment: current and next hour, statistics of
 * the current Dutch day, and the cheapest hour still to come today.
 * @returns {null | object} null when no price covers the current hour
 */
export function analyzePrices(prices, config, now = Date.now()) {
  const current = prices.find((p) => p.start <= now && now < p.start + HOUR_MS);
  if (!current) {
    return null;
  }
  const next = prices.find((p) => p.start === current.start + HOUR_MS) ?? null;
  const today = dayOf(now);
  const todayPrices = prices.filter((p) => dayOf(p.start) === today);
  const values = todayPrices.map((p) => p.price);
  const upcoming = todayPrices.filter((p) => p.start + HOUR_MS > now);
  const cheapest = upcoming.reduce((best, p) => (!best || p.price < best.price ? p : best), null);
  return {
    current: current.price,
    next: next?.price ?? null,
    average: values.reduce((sum, v) => sum + v, 0) / values.length,
    min: Math.min(...values),
    max: Math.max(...values),
    level: priceLevel(current.price, config),
    cheapestStart: cheapest?.start ?? null,
    cheapestPrice: cheapest?.price ?? null,
    // The rest of today (and tomorrow once published), for the widget chart.
    series: prices.filter((p) => p.start + HOUR_MS > now),
  };
}
