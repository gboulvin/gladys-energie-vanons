import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { refreshPrices, resetState } from '../src/devices/electricityPrice.js';
import { PRICES_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';

const gladys = createFakeGladys();
const config = normalizeConfig();
const widget = WIDGETS[PRICES_WIDGET];
const HOUR = 3_600_000;

beforeEach(resetState);

function mockApi(t) {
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
}

const getContent = () =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config });

test('the content is valid before the first refresh (live tiles + button)', async () => {
  const content = await getContent();
  assert.deepEqual(validateWidgetContent(content), []);
  assert.ok(content.components.some((c) => c.type === 'button'));
});

test('the content is valid with prices, and carries level, chart and live tiles', async (t) => {
  mockApi(t);
  await refreshPrices(gladys, config);
  const content = await getContent();
  assert.deepEqual(validateWidgetContent(content), []);
  assert.ok(content.components.some((c) => c.type === 'chart'));
  assert.ok(content.components.some((c) => c.type === 'status'));
});

test('the live tiles reference features the integration publishes', async () => {
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent()).components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) assert.ok(featureIds.has(tile.device_feature));
});

test('the refresh button refreshes the prices and answers a toast', async (t) => {
  mockApi(t);
  const fresh = createFakeGladys();
  const button = (await getContent()).components.find((c) => c.type === 'button');
  const message = await widget.action(fresh, { actionKey: button.action.key, params: {}, config });
  assert.ok(message.en.length <= 200);
  assert.ok(fresh.fake.states.length > 0);
});

test('an unknown widget action fails, so the user sees the error', async () => {
  await assert.rejects(widget.action(gladys, { actionKey: 'unknown', config }), /Unknown widget/);
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
