import { expect, it } from 'vitest';
import { ui } from './i18n';

it.each(Object.entries(ui))('has no empty text in %s', (_, texts) => {
  expect(Object.values(texts).filter((text) => text.trim() === '')).toEqual([]);
});
