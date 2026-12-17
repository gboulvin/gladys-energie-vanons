import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig coerces numeric strings coming from a form', () => {
  const config = normalizeConfig({ cheap_threshold: '0.05', poll_frequency: '900' });
  assert.equal(config.cheap_threshold, 0.05);
  assert.equal(config.poll_frequency, 900);
});

test('normalizeConfig falls back to the default for an invalid number', () => {
  assert.equal(normalizeConfig({ expensive_threshold: 'abc' }).expensive_threshold, 0.3);
});

test('include_vat is true unless explicitly disabled', () => {
  assert.equal(normalizeConfig().include_vat, true);
  assert.equal(normalizeConfig({ include_vat: false }).include_vat, false);
  assert.equal(normalizeConfig({ include_vat: 'false' }).include_vat, false);
});
