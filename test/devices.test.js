import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import {
  PRICE_LEVEL_TRIGGER,
  electricityPrice,
  refreshPrices,
  resetState,
} from '../src/devices/electricityPrice.js';
import { normalizeConfig } from '../src/config.js';

const config = normalizeConfig();
const HOUR = 3_600_000;
const MIDNIGHT = Date.parse('2026-12-16T23:00:00Z');
const NOW = Date.parse('2026-12-17T11:30:00Z');

// Mock EnergyZero: hour h of the day costs prices[h] (default: 0.2 all day).
function mockApi(t, priceOf = () => 0.2) {
  t.mock.method(globalThis, 'fetch', async () => ({
    ok: true,
    json: async () => ({
      Prices: Array.from({ length: 48 }, (_, h) => ({
        readingDate: new Date(MIDNIGHT + h * HOUR).toISOString(),
        price: priceOf(h),
      })),
    }),
  }));
}

beforeEach(resetState);

test('Gladys accepts the discovery payload', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
});

test('every feature carries the columns Gladys needs to create it', () => {
  const gladys = createFakeGladys();
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const feature of device.features) {
      const where = `${device.name} / ${feature.name}`;
      assert.ok(feature.name, `${where}: name`);
      assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max), `${where}: range`);
      assert.ok(feature.min <= feature.max, `${where}: min <= max`);
      assert.equal(typeof feature.read_only, 'boolean', `${where}: read_only`);
      assert.equal(typeof feature.has_feedback, 'boolean', `${where}: has_feedback`);
    }
  }
});

test('the device is polled every minute and routed to its blueprint', () => {
  const gladys = createFakeGladys();
  const [device] = buildDiscoveredDevices(gladys, config);
  assert.equal(device.should_poll, true);
  assert.equal(device.poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
  assert.equal(findBlueprintByDevice(gladys, device), electricityPrice);
});

test('refreshPrices publishes the five prices', async (t) => {
  mockApi(t);
  const gladys = createFakeGladys();
  await refreshPrices(gladys, config, NOW);
  const published = gladys.fake.states.map((s) => s.device_feature_external_id);
  assert.equal(new Set(published).size, 5);
  assert.ok(gladys.fake.states.every((s) => Math.abs(s.state - 0.2) < 1e-9));
});

test('the level trigger fires on a change only, never on the first refresh', async (t) => {
  let cheap = false;
  mockApi(t, () => (cheap ? 0.05 : 0.2));
  const gladys = createFakeGladys();
  await refreshPrices(gladys, config, NOW);
  await refreshPrices(gladys, config, NOW);
  assert.equal(gladys.fake.sceneEvents.length, 0);
  cheap = true;
  await refreshPrices(gladys, config, NOW);
  assert.equal(gladys.fake.sceneEvents.length, 1);
  assert.equal(gladys.fake.sceneEvents[0].key, PRICE_LEVEL_TRIGGER);
  assert.deepEqual(gladys.fake.sceneEvents[0].data, { level: 'cheap', price: 0.05 });
  await refreshPrices(gladys, config, NOW);
  assert.equal(gladys.fake.sceneEvents.length, 1, 'same level, no new event');
});

test('refreshPrices fails clearly when no price covers the current hour', async (t) => {
  mockApi(t);
  await assert.rejects(
    refreshPrices(createFakeGladys(), config, NOW + 5 * 24 * HOUR),
    /no price for the current hour/,
  );
});

test('the test_connection action answers in four languages', async (t) => {
  mockApi(t);
  // The action uses the real clock: serve prices around it.
  const now = Date.now();
  const start = now - (now % HOUR) - 24 * HOUR;
  t.mock.method(globalThis, 'fetch', async () => ({
    ok: true,
    json: async () => ({
      Prices: Array.from({ length: 72 }, (_, h) => ({
        readingDate: new Date(start + h * HOUR).toISOString(),
        price: 0.2,
      })),
    }),
  }));
  const message = await electricityPrice.actions.test_connection(createFakeGladys(), { config });
  for (const lang of ['en', 'fr', 'de', 'es']) assert.match(message[lang], /0\.2000/);
});

test('createPoller skips a poll inside the user interval', async (t) => {
  mockApi(t);
  const gladys = createFakeGladys();
  const [device] = buildDiscoveredDevices(gladys, config);
  const poll = createPoller();
  // The poll uses the real clock; serve prices around it.
  const now = Date.now();
  const start = now - (now % HOUR) - 24 * HOUR;
  t.mock.method(globalThis, 'fetch', async () => ({
    ok: true,
    json: async () => ({
      Prices: Array.from({ length: 72 }, (_, h) => ({
        readingDate: new Date(start + h * HOUR).toISOString(),
        price: 0.2,
      })),
    }),
  }));
  assert.equal(await poll(gladys, device, config), true);
  assert.equal(await poll(gladys, device, config), false);
});
