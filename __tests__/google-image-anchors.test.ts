import { JSDOM } from 'jsdom';
import path from 'path';
import {
  getGoogleImageResultAnchors,
  isGoogleImagePreviewOpen,
  openGoogleImagePreview,
  getGoogleSearchResults,
} from '../src/services';

describe('get Google image result anchors', () => {
  let results: HTMLDivElement[];

  beforeAll(async () => {
    const htmlPath = path.join(
      __dirname,
      '/htmls/20250614-image-château-chalon-tokyo.html'
    );
    const dom = await JSDOM.fromFile(htmlPath);
    results = getGoogleSearchResults('image', dom.window.document);
  });

  it('finds a thumbnail anchor and an external source anchor on the first result', () => {
    const { thumbnail, source } = getGoogleImageResultAnchors(results[0]);
    expect(thumbnail).not.toBeNull();
    expect(thumbnail?.getAttribute('href') ?? '').toBe('');
    expect(thumbnail?.querySelector('img')).not.toBeNull();
    expect(source?.getAttribute('href')).toMatch(/^https:\/\//);
  });

  it('finds thumbnail and source anchors on every result', () => {
    const missing = results.filter((result) => {
      const { thumbnail, source } = getGoogleImageResultAnchors(result);
      return thumbnail === null || source === null;
    });
    expect(missing.length).toBe(0);
  });
});

describe('isGoogleImagePreviewOpen', () => {
  const at = (hash: string) => ({ hash }) as Location;
  it('is true only for the #sv= hash Google sets while the preview is open', () => {
    expect(isGoogleImagePreviewOpen(at('#sv=abc'))).toBe(true);
    expect(isGoogleImagePreviewOpen(at(''))).toBe(false);
    expect(isGoogleImagePreviewOpen(at('#svx'))).toBe(false);
    expect(isGoogleImagePreviewOpen(at('#sva=1'))).toBe(false);
  });
});

describe('openGoogleImagePreview', () => {
  it('clicks the [jsaction] element inside the thumbnail anchor', () => {
    const dom = new JSDOM(
      `<div id="card"><a><div jsaction="x" id="inner"></div></a><a href="https://example.com/">src</a></div>`
    );
    const doc = dom.window.document;
    const clicked: string[] = [];
    doc.addEventListener('click', (e) =>
      clicked.push((e.target as Element).id || (e.target as Element).tagName)
    );
    expect(openGoogleImagePreview(doc.getElementById('card')!)).toBe(true);
    expect(clicked).toEqual(['inner']);
  });

  it('returns false when the card has no thumbnail anchor', () => {
    const dom = new JSDOM(
      `<div id="card"><a href="https://example.com/">src</a></div>`
    );
    expect(
      openGoogleImagePreview(dom.window.document.getElementById('card')!)
    ).toBe(false);
  });
});
