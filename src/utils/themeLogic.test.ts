import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getNextTheme,
  getThemeMetaColor,
  resolveInitialTheme,
} from './themeLogic';

test('resolveInitialTheme defaults to light when no preference is stored', () => {
  assert.equal(resolveInitialTheme(null, false), 'light');
  assert.equal(resolveInitialTheme(undefined, false), 'light');
  assert.equal(resolveInitialTheme('invalid', false), 'light');
});

test('resolveInitialTheme respects stored theme over system preference', () => {
  assert.equal(resolveInitialTheme('dark', false), 'dark');
  assert.equal(resolveInitialTheme('light', true), 'light');
  assert.equal(resolveInitialTheme(null, true), 'dark');
});

test('getNextTheme toggles between light and dark', () => {
  assert.equal(getNextTheme('light'), 'dark');
  assert.equal(getNextTheme('dark'), 'light');
});

test('getThemeMetaColor returns matching header hex colors', () => {
  assert.equal(getThemeMetaColor('light'), '#ffffff');
  assert.equal(getThemeMetaColor('dark'), '#0f172a');
});
