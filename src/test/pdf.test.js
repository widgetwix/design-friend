import { describe, expect, it } from 'vitest';
import { printable } from '../lib/readPdf';
import { fileName } from '../lib/savePdf';

describe('the PDF', () => {
  it('keeps what its fonts can print and drops the rest cleanly', () => {
    expect(printable('J’adore “cozy”: très bien')).toBe('J’adore “cozy”: très bien');
    expect(printable('Łódź 日本 🙂 lamp')).toBe('Lódz lamp');
  });
  it('is named after the style', () => {
    expect(fileName('Bohemian meets Moroccan Modern')).toBe('Design Friend - Bohemian meets Moroccan Modern.pdf');
    expect(fileName('Coastal Mid-Century')).toBe('Design Friend - Coastal Mid-Century.pdf');
  });
});
