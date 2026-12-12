import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAutoCropRect,
  getMaskZonesForOptions,
  maskSensitiveText,
} from './documentProcessing';

test('computeAutoCropRect returns full frame when disabled and crops when enabled', () => {
  const full = computeAutoCropRect(1000, 800, false);
  assert.deepEqual(full, { sx: 0, sy: 0, sw: 1000, sh: 800 });

  const inset = computeAutoCropRect(1000, 800, true);
  assert.equal(inset.sx > 0, true);
  assert.equal(inset.sy > 0, true);
  assert.equal(inset.sw < 1000, true);
  assert.equal(inset.sh < 800, true);

  const detected = computeAutoCropRect(1000, 800, true, {
    minX: 100,
    minY: 100,
    maxX: 800,
    maxY: 600,
  });
  assert.equal(detected.sw < 800, true);
  assert.equal(detected.sh < 600, true);
});

test('maskSensitiveText masks Aadhaar, phone, and long ID numbers leaving last 4 digits', () => {
  assert.equal(maskSensitiveText('4123 5678 9012'), 'XXXX XXXX 9012');
  assert.equal(maskSensitiveText('9876543210'), 'XXXXXX3210');
  assert.equal(maskSensitiveText('ABCDE1234F'), 'XXXXXX234F');
});

test('getMaskZonesForOptions yields redaction zones matching enabled mask toggles', () => {
  const both = getMaskZonesForOptions({
    maskIdNumberZone: true,
    maskPersonalDetailsZone: true,
    addWatermark: true,
  });
  assert.equal(both.length, 2);

  const none = getMaskZonesForOptions({
    maskIdNumberZone: false,
    maskPersonalDetailsZone: false,
    addWatermark: true,
  });
  assert.equal(none.length, 0);
});
