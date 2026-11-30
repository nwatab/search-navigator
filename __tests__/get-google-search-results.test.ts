import { JSDOM } from 'jsdom';
import path from 'path';
import { getGoogleSearchResults } from '../src/services';

describe('get Google search results', () => {
  it('get results on all tab for query "quantum field theory"', async () => {
    const htmlPath = path.join(__dirname, '/htmls/20250525_all_tokyo_9.html');
    const dom = await JSDOM.fromFile(htmlPath);
    const results = getGoogleSearchResults('all', dom.window.document);
    expect(results.length).toBe(9);
  });
  it('get results on all tab for query "github closes comment pr"', async () => {
    const htmlPath = path.join(__dirname, '/htmls/20250529_all_tokyo_10.html');
    const dom = await JSDOM.fromFile(htmlPath);
    const results = getGoogleSearchResults('all', dom.window.document);
    expect(results.length).toBe(10);
  });
  it('get results on all tab for query "場の量子論"', async () => {
    const htmlPath = path.join(__dirname, '/htmls/20250529_all_tokyo_8.html');
    const dom = await JSDOM.fromFile(htmlPath);
    const results = getGoogleSearchResults('image', dom.window.document);
    expect(results.length).toBe(8);
  });
  it('get results on all tab including infinite-scroll results in #botstuff for query "something"', async () => {
    // Infinite scroll appends extra results inside #botstuff (issue #76).
    // This snapshot holds 7 results in #rso and 4 in #botstuff.
    const htmlPath = path.join(__dirname, '/htmls/20250807_all_usa_14.html');
    const dom = await JSDOM.fromFile(htmlPath);
    const results = getGoogleSearchResults('all', dom.window.document);
    expect(results.length).toBe(11);
  });
  it('get image results for query "château-chalon"', async () => {
    const htmlPath = path.join(
      __dirname,
      '/htmls/20250614-image-château-chalon-tokyo.html'
    );
    const dom = await JSDOM.fromFile(htmlPath);
    const results = getGoogleSearchResults('image', dom.window.document);
    // 200 image cards (div[data-lpage]). The <h3>-based lookup used to
    // return 201: the extra one was the "もっと見る" (more results) link.
    expect(results.length).toBe(200);
    expect(results.every((r) => r.hasAttribute('data-lpage'))).toBe(true);
  });

  it('get image results from the current grid, whose cards have no <h3>', () => {
    // Card structure as observed in Chrome on 2026-11-30 (trimmed).
    const card = (n: number) => `
      <div class="offbPb" data-lpage="https://example.com/${n}" data-docid="d${n}">
        <div><div><div><a><div jsaction="click:x">img ${n}</div></a></div></div>
          <div><a href="https://example.com/${n}"><div>title ${n}</div></a></div>
        </div>
      </div>`;
    const dom = new JSDOM(
      `<div id="search"><div id="rso">${[1, 2, 3].map(card).join('')}</div></div>`
    );
    const results = getGoogleSearchResults('image', dom.window.document);
    expect(results.map((r) => r.getAttribute('data-docid'))).toEqual([
      'd1',
      'd2',
      'd3',
    ]);
  });

  it('includes image cards appended by infinite scroll in #botstuff', () => {
    const card = (n: number) =>
      `<div data-lpage="https://example.com/${n}" data-docid="d${n}"><a><div jsaction="x"></div></a></div>`;
    const dom = new JSDOM(
      `<div id="search"><div id="rso">${card(1)}${card(2)}</div></div>
       <div id="botstuff"><div><div>${card(3)}${card(4)}</div></div></div>`
    );
    const results = getGoogleSearchResults('image', dom.window.document);
    expect(results.map((r) => r.getAttribute('data-docid'))).toEqual([
      'd1',
      'd2',
      'd3',
      'd4',
    ]);
  });

  it('does not take <h3>s from #botstuff in the older image layout', () => {
    const dom = new JSDOM(
      `<div id="search"><div id="rso">
         <div><div><h3>image 1</h3></div></div>
         <div><div><h3>image 2</h3></div></div>
       </div></div>
       <div id="botstuff"><div><div><h3>Related searches</h3></div></div></div>`
    );
    const results = getGoogleSearchResults('image', dom.window.document);
    expect(results.map((r) => r.textContent?.trim())).toEqual([
      'image 1',
      'image 2',
    ]);
  });

  it('skips hidden image cards', () => {
    const card = (n: number, attrs = '') =>
      `<div data-lpage="https://example.com/${n}" data-docid="d${n}" ${attrs}><a><div jsaction="x"></div></a></div>`;
    const dom = new JSDOM(
      `<div id="search"><div id="rso">
        ${card(1, 'style="display: none"')}
        ${card(2)}
        <div aria-hidden="true">${card(3)}</div>
        ${card(4, 'aria-hidden="true"')}
        ${card(5)}
      </div></div>`
    );
    const results = getGoogleSearchResults('image', dom.window.document);
    expect(results.map((r) => r.getAttribute('data-docid'))).toEqual([
      'd2',
      'd5',
    ]);
  });

  it('get news results for query "Schloss Johannisberg"', async () => {
    const htmlPath = path.join(
      __dirname,
      '/htmls/20250615-news-schloss-johannisberg-tokyo.html'
    );
    const dom = await JSDOM.fromFile(htmlPath);
    const results = getGoogleSearchResults('news', dom.window.document);
    expect(results.length).toBe(10);
  });
  it('get video results for query "J. Brahms Piano Concerto No.2"', async () => {
    const htmlPath = path.join(
      __dirname,
      '/htmls/20250615-video-j.brahms-piano-concerto-no.2-tokyo.html'
    );
    const dom = await JSDOM.fromFile(htmlPath);
    const results = getGoogleSearchResults('videos', dom.window.document);
    expect(results.length).toBe(10);
  });
});
