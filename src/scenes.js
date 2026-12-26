// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js with `gladys.onSceneAction(key, ...)`. Fields arrive resolved; the
// returned object holds the declared scalar `outputs`. Throwing fails this
// action only. The scene TRIGGER (price_level_changed) is fired by the device,
// see src/devices/electricityPrice.js.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { refreshPrices } from './devices/electricityPrice.js';
import { TIME_ZONE } from './energyzero.js';

const logger = createLogger({ name: 'scenes' });

// Built once: Intl formatters hold native memory the GC does not see, so one
// per call made the container's memory grow.
const HOUR_FORMAT = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
});

// "14:00" on the Dutch clock, or '' when no hour is known.
export function formatHour(ms) {
  if (ms === null || ms === undefined) return '';
  return HOUR_FORMAT.format(ms);
}

export const SCENE_ACTIONS = {
  // Fetch the prices now and expose them to the following actions of the scene.
  async refresh_prices(gladys, { config }) {
    logger.info('Scene action refresh_prices');
    const analysis = await refreshPrices(gladys, config);
    return {
      current_price: analysis.current,
      level: analysis.level,
      cheapest_hour: formatHour(analysis.cheapestStart),
    };
  },
};
