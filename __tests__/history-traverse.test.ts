import {
  isHashOnlyTraverse,
  onHistoryTraverse,
  type Traverse,
} from '../src/services/history-traverse';

const base = 'https://www.google.com/search?q=cat&udm=2';

describe('isHashOnlyTraverse', () => {
  it('is true when only the hash changed (Google Images preview closing)', () => {
    expect(isHashOnlyTraverse({ from: `${base}#sv=abc`, to: base })).toBe(true);
    expect(isHashOnlyTraverse({ from: base, to: `${base}#sv=abc` })).toBe(true);
  });

  it('is false when the page changed', () => {
    expect(
      isHashOnlyTraverse({
        from: 'https://www.google.com/search?q=kitten&udm=2',
        to: base,
      })
    ).toBe(false);
  });

  it('is false when the URL left behind is unknown', () => {
    expect(isHashOnlyTraverse({ from: null, to: base })).toBe(false);
  });
});

describe('onHistoryTraverse', () => {
  type Listener = (e: {
    navigationType: string | null;
    from: { url: string | null };
  }) => void;

  const fakeWindow = (navigation?: object) => {
    const target = new EventTarget();
    return Object.assign(target, {
      navigation,
      location: { href: base },
    }) as unknown as Window;
  };

  it('reports only traverse entries, with the URL left behind', () => {
    let listener: Listener = () => {};
    const navigation = {
      currentEntry: { url: base },
      addEventListener: (_: string, l: Listener) => {
        listener = l;
      },
    };
    const seen: Traverse[] = [];
    onHistoryTraverse(fakeWindow(navigation), (t) => seen.push(t));

    listener({ navigationType: 'push', from: { url: base } });
    listener({ navigationType: 'replace', from: { url: `${base}#sv=a` } });
    listener({ navigationType: 'traverse', from: { url: `${base}#sv=b` } });

    expect(seen).toEqual([{ from: `${base}#sv=b`, to: base }]);
  });

  it('falls back to popstate without the Navigation API', () => {
    const win = fakeWindow();
    const seen: Traverse[] = [];
    onHistoryTraverse(win, (t) => seen.push(t));
    win.dispatchEvent(new Event('popstate'));
    expect(seen).toEqual([{ from: null, to: base }]);
  });
});
