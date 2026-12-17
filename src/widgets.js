// -----------------------------------------------------------------------------
// Dashboard widget: the prices of the dynamic contract at a glance.
// Declared in the manifest `widgets`, registered by index.js with
// `gladys.onWidgetGet` / `onWidgetAction`. The content is declarative (no HTML).
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import {
  FEATURE,
  electricityPrice,
  getSnapshot,
  refreshPrices,
} from './devices/electricityPrice.js';
import { formatHour } from './scenes.js';

const logger = createLogger({ name: 'widgets' });

export const PRICES_WIDGET = 'prices';
const ACTIONS = { REFRESH: 'refresh' };

const LEVELS = {
  cheap: {
    value: { en: 'Cheap', fr: 'Bas', de: 'Günstig', es: 'Barato' },
    color: WIDGET_COLORS.SUCCESS,
  },
  normal: {
    value: { en: 'Normal', fr: 'Normal', de: 'Normal', es: 'Normal' },
    color: WIDGET_COLORS.NEUTRAL,
  },
  expensive: {
    value: { en: 'Expensive', fr: 'Élevé', de: 'Teuer', es: 'Caro' },
    color: WIDGET_COLORS.DANGER,
  },
};

export const WIDGETS = {
  [PRICES_WIDGET]: {
    async get(gladys) {
      logger.debug(`onWidgetGet <- ${PRICES_WIDGET}`);
      const live = (key, label) => ({
        type: 'value',
        label,
        icon: 'zap',
        device_feature: electricityPrice.featureExternalId(gladys, key),
      });
      const components = [
        // Device-bound tiles follow the published states in real time.
        live(FEATURE.CURRENT, {
          en: 'Now €/kWh',
          fr: 'Actuel €/kWh',
          de: 'Jetzt €/kWh',
          es: 'Ahora €/kWh',
        }),
        live(FEATURE.NEXT, {
          en: 'Next hour',
          fr: 'Heure suivante',
          de: 'Nächste Stunde',
          es: 'Próxima hora',
        }),
      ];
      const snap = getSnapshot();
      if (snap) {
        components.push(
          {
            type: 'status',
            items: [
              {
                label: {
                  en: 'Price level',
                  fr: 'Niveau de prix',
                  de: 'Preisniveau',
                  es: 'Nivel de precio',
                },
                icon: 'trending-up',
                ...LEVELS[snap.level],
              },
              {
                label: {
                  en: 'Cheapest hour left',
                  fr: 'Heure la moins chère',
                  de: 'Günstigste Stunde',
                  es: 'Hora más barata',
                },
                icon: 'clock',
                value: formatHour(snap.cheapestStart) || '-',
                color: WIDGET_COLORS.INFO,
              },
            ],
          },
          {
            type: 'chart',
            chart_type: 'line',
            title: {
              en: 'Upcoming prices',
              fr: 'Prix à venir',
              de: 'Kommende Preise',
              es: 'Próximos precios',
            },
            unit: '€/kWh',
            now_marker: true,
            series: [
              {
                name: '€/kWh',
                points: snap.series
                  .slice(0, 48)
                  .map((p) => ({ t: new Date(p.start).toISOString(), v: p.price })),
              },
            ],
          },
        );
      }
      components.push({
        type: 'button',
        label: {
          en: 'Refresh prices',
          fr: 'Actualiser les prix',
          de: 'Preise aktualisieren',
          es: 'Actualizar precios',
        },
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: ACTIONS.REFRESH },
      });
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${PRICES_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        await refreshPrices(gladys, config);
        return {
          en: 'Prices refreshed.',
          fr: 'Prix actualisés.',
          de: 'Preise aktualisiert.',
          es: 'Precios actualizados.',
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
