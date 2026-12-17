// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the `config_schema` of
// `gladys-assistant-integration.json` and normalized here so the rest of the
// code never deals with `undefined` or form strings.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the manifest `default` values.
export const DEFAULT_CONFIG = {
  // Prices include VAT (what the customer pays for the energy itself).
  include_vat: true,
  // Euro per kWh: at or below, the hour is "cheap"; at or above, "expensive".
  cheap_threshold: 0.1,
  expensive_threshold: 0.3,
  // Seconds between two refreshes. Gladys polls at most once a minute: slower
  // intervals are applied by skipping polls (see createPoller).
  poll_frequency: 600,
};

const numberOr = (value, fallback) => {
  const number = Number(value ?? fallback);
  return Number.isFinite(number) ? number : fallback;
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    include_vat: raw.include_vat !== false && raw.include_vat !== 'false',
    cheap_threshold: numberOr(raw.cheap_threshold, DEFAULT_CONFIG.cheap_threshold),
    expensive_threshold: numberOr(raw.expensive_threshold, DEFAULT_CONFIG.expensive_threshold),
    poll_frequency: numberOr(raw.poll_frequency, DEFAULT_CONFIG.poll_frequency),
  };
}
