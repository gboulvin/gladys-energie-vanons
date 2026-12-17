import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { PRICE_LEVEL_TRIGGER, resetState } from '../src/devices/electricityPrice.js';
import { SCENE_ACTIONS, formatHour } from '../src/scenes.js';
import { normalizeConfig } from '../src/config.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig();
const keysOf = (list) => (list ?? []).map((entry) => entry.key);
const HOUR = 3_600_000;

beforeEach(resetState);

// Serve a flat 0.2 €/kWh around the real clock, one hour at 0.05.
function mockApi(t) {
  const now = Date.now();
  const start = now - (now % HOUR) - 24 * HOUR;
  t.mock.method(globalThis, 'fetch', async () => ({
    ok: true,
    json: async () => ({
      Prices: Array.from({ length: 72 }, (_, h) => ({
        readingDate: new Date(start + h * HOUR).toISOString(),
        price: h === 40 ? 0.05 : 0.2,
      })),
    }),
  }));
}

test('refresh_prices returns exactly the declared outputs', async (t) => {
  mockApi(t);
  const outputs = await SCENE_ACTIONS.refresh_prices(createFakeGladys(), { config });
  const declared = keysOf(manifest.scene_actions.find((a) => a.key === 'refresh_prices').outputs);
  assert.deepEqual(Object.keys(outputs).sort(), [...declared].sort());
  assert.equal(outputs.current_price, 0.2);
  assert.equal(outputs.level, 'normal');
  assert.match(outputs.cheapest_hour, /^\d{2}:\d{2}$|^$/);
});

test('refresh_prices fails the action when the service is down', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: false, status: 500 }));
  await assert.rejects(SCENE_ACTIONS.refresh_prices(createFakeGladys(), { config }), /HTTP 500/);
});

test('the trigger data only carries declared keys, with a valid level', async (t) => {
  mockApi(t);
  const gladys = createFakeGladys();
  const { refreshPrices } = await import('../src/devices/electricityPrice.js');
  await refreshPrices(gladys, config);
  // Force a change: a very high cheap threshold makes the level flip.
  await refreshPrices(gladys, { ...config, cheap_threshold: 1 });
  const [{ key, data }] = gladys.fake.sceneEvents;
  assert.equal(key, PRICE_LEVEL_TRIGGER);
  const trigger = manifest.scene_triggers.find((tr) => tr.key === key);
  const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
  for (const k of Object.keys(data)) assert.ok(declared.includes(k), `${k} undeclared`);
  const levels = trigger.fields.find((f) => f.key === 'level').options.map((o) => o.value);
  assert.ok(levels.includes(data.level));
});

test('formatHour prints the Dutch clock and tolerates no hour', () => {
  assert.equal(formatHour(Date.parse('2026-12-17T13:00:00Z')), '14:00');
  assert.equal(formatHour(null), '');
});
