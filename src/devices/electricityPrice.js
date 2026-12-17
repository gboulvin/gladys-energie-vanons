// -----------------------------------------------------------------------------
// Device type: ELECTRICITY PRICE of the Energie VanOns dynamic contract.
// Read-only sensors (euro per kWh) refreshed by polling, and the
// `price_level_changed` scene trigger fired when the hour changes level.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { analyzePrices, fetchPrices } from '../energyzero.js';

const DEVICE_TYPE = 'electricity-price';
const logger = createLogger({ name: DEVICE_TYPE });

// The id the platform gives to this price zone: one market, the Netherlands.
// Stable forever: Gladys keys the history and the dashboards on it.
const PLATFORM_DEVICE_ID = 'energyzero-nl-electricity';

export const PRICE_LEVEL_TRIGGER = 'price_level_changed';

// Feature keys, kept in one place so discovery and polling always agree.
export const FEATURE = {
  CURRENT: 'current',
  NEXT: 'next',
  AVERAGE: 'average',
  MIN: 'min',
  MAX: 'max',
};

const FEATURE_NAMES = {
  [FEATURE.CURRENT]: 'Current price (€/kWh)',
  [FEATURE.NEXT]: 'Next hour price (€/kWh)',
  [FEATURE.AVERAGE]: 'Average price today (€/kWh)',
  [FEATURE.MIN]: 'Lowest price today (€/kWh)',
  [FEATURE.MAX]: 'Highest price today (€/kWh)',
};

// Last analysis, shared with the scene action and the widget.
let snapshot = null;
// Level of the previous refresh, to fire the trigger on a change only.
let lastLevel = null;

export const getSnapshot = () => snapshot;

/** Forget the state (tests). */
export function resetState() {
  snapshot = null;
  lastLevel = null;
}

export const electricityPrice = {
  key: DEVICE_TYPE,
  sceneTriggers: [PRICE_LEVEL_TRIGGER],

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  featureExternalId(gladys, key) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).feature(key);
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    return {
      name: 'Energie VanOns - electricity price',
      external_id: ids.device,
      // Polled once a minute at most; the user's interval is applied by the
      // poll dispatcher (createPoller in ./index.js).
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: Object.values(FEATURE).map((key) => ({
        name: FEATURE_NAMES[key],
        external_id: ids.feature(key),
        category: DEVICE_FEATURE_CATEGORIES.CURRENCY,
        type: DEVICE_FEATURE_TYPES.CURRENCY.DECIMAL,
        unit: DEVICE_FEATURE_UNITS.EURO,
        min: -1,
        max: 5,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      })),
    };
  },

  async onPoll(gladys, config) {
    await refreshPrices(gladys, config);
  },

  // Manifest action (Configuration screen): a live request to the provider.
  actions: {
    async test_connection(gladys, { config }) {
      const result = await refreshPrices(gladys, config);
      const price = result.current.toFixed(4);
      return {
        en: `EnergyZero OK: ${price} €/kWh right now.`,
        fr: `EnergyZero OK : ${price} €/kWh actuellement.`,
        de: `EnergyZero OK: derzeit ${price} €/kWh.`,
        es: `EnergyZero OK: ${price} €/kWh ahora mismo.`,
      };
    },
  },
};

/**
 * Fetch the prices, publish the states and fire the level trigger when the
 * level changed since the previous refresh (never on the very first one).
 * @returns {Promise<object>} the analysis (see analyzePrices)
 */
export async function refreshPrices(gladys, config, now = Date.now()) {
  const prices = await fetchPrices(config, new Date(now));
  const analysis = analyzePrices(prices, config, now);
  if (!analysis) {
    throw new Error('EnergyZero returned no price for the current hour');
  }
  snapshot = analysis;
  logger.info(`Current price ${analysis.current} €/kWh (${analysis.level})`);

  const states = [
    [FEATURE.CURRENT, analysis.current],
    [FEATURE.NEXT, analysis.next],
    [FEATURE.AVERAGE, analysis.average],
    [FEATURE.MIN, analysis.min],
    [FEATURE.MAX, analysis.max],
  ]
    // The next hour is unknown until the market publishes tomorrow's prices.
    .filter(([, state]) => state !== null)
    .map(([key, state]) => ({
      device_feature_external_id: electricityPrice.featureExternalId(gladys, key),
      state,
    }));
  await gladys.publishStates(states);

  if (lastLevel !== null && lastLevel !== analysis.level) {
    await gladys.publishSceneEvent(PRICE_LEVEL_TRIGGER, {
      level: analysis.level,
      price: analysis.current,
    });
  }
  lastLevel = analysis.level;
  return analysis;
}
