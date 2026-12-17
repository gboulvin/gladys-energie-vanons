import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzePrices, fetchPrices, parsePrices, priceLevel } from '../src/energyzero.js';
import { normalizeConfig } from '../src/config.js';

const config = normalizeConfig();
const HOUR = 3_600_000;
// 2026-12-17 12:30 in Amsterdam (UTC+1).
const NOW = Date.parse('2026-12-17T11:30:00Z');
const MIDNIGHT = Date.parse('2026-12-16T23:00:00Z'); // 00:00 Amsterdam

// 24 hours of today, price = 0.01 * hour, then tomorrow's first hour.
const day = Array.from({ length: 25 }, (_, h) => ({
  readingDate: new Date(MIDNIGHT + h * HOUR).toISOString(),
  price: 0.01 * (h % 24) + (h === 24 ? 0.5 : 0),
}));

test('parsePrices keeps valid entries, sorted, and drops the others', () => {
  const prices = parsePrices({
    Prices: [
      { readingDate: '2026-12-17T01:00:00Z', price: 0.2 },
      { readingDate: '2026-12-17T00:00:00Z', price: 0.1 },
      { readingDate: 'nope', price: 0.1 },
      { readingDate: '2026-12-17T02:00:00Z', price: null },
    ],
  });
  assert.deepEqual(
    prices.map((p) => p.price),
    [0.1, 0.2],
  );
  assert.deepEqual(parsePrices({}), []);
});

test('priceLevel uses the thresholds inclusively', () => {
  assert.equal(priceLevel(0.1, config), 'cheap');
  assert.equal(priceLevel(0.2, config), 'normal');
  assert.equal(priceLevel(0.3, config), 'expensive');
  assert.equal(priceLevel(-0.02, config), 'cheap');
});

test('analyzePrices summarizes the current Dutch day', () => {
  const analysis = analyzePrices(parsePrices({ Prices: day }), config, NOW);
  assert.equal(analysis.current, 0.12);
  assert.equal(analysis.next, 0.13);
  assert.equal(analysis.min, 0);
  assert.equal(analysis.max, 0.23);
  assert.ok(Math.abs(analysis.average - 0.115) < 1e-9);
  assert.equal(analysis.level, 'normal');
  // The cheapest hour still to come is the current one (12:00-13:00).
  assert.equal(analysis.cheapestStart, MIDNIGHT + 12 * HOUR);
});

test('analyzePrices has no next price at the end of the data, and null without data', () => {
  const last = parsePrices({ Prices: day.slice(0, 13) });
  assert.equal(analyzePrices(last, config, NOW).next, null);
  assert.equal(analyzePrices([], config, NOW), null);
});

test('fetchPrices calls EnergyZero with the VAT choice and parses the body', async (t) => {
  let requested;
  t.mock.method(globalThis, 'fetch', async (url) => {
    requested = new URL(url);
    return { ok: true, json: async () => ({ Prices: day }) };
  });
  const prices = await fetchPrices({ include_vat: false }, new Date(NOW));
  assert.equal(prices.length, 25);
  assert.equal(requested.hostname, 'api.energyzero.nl');
  assert.equal(requested.searchParams.get('inclBtw'), 'false');
  assert.equal(requested.searchParams.get('usageType'), '1');
});

test('fetchPrices rejects on an HTTP error', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: false, status: 503 }));
  await assert.rejects(fetchPrices(config), /HTTP 503/);
});
