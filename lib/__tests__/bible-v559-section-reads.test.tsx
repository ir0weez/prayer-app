/**
 * v559→v565 — per-SET read marking, rendered (his Dec 1 ask;
 * his Dec 3 refinement: the set — one note grouping — is the
 * check-off unit, the verse itself is the tap, and the lone
 * verse "needs a bubble"). The model and the chapter doors are
 * pinned in bible-v559-section-reads.test.ts; here the reader
 * itself stands up (the v550 rig: react-native-web under
 * react-test-renderer, so effects run and the page's real state
 * loads) on Hebrews 6 — a prose-format chapter whose KJV verses
 * ride inside his own commentary data, so the whole page stands
 * up offline exactly as it does on device — and on Genesis 4
 * for the lead-in pin.
 *
 * Pins:
 *  (a) the contents dress: the toggle seat beside each title is
 *      a little bubble check box (v561) — an empty ring in the
 *      book colour while the section's sets are not all read,
 *      the filled check disc in the book colour once every set
 *      inside stands read — with the section number standing
 *      beside it in both states and a ≥44px effective touch
 *      target; a fully marked section's title takes the Schedule
 *      check-off dress (line-through, colour dropped to the
 *      muted tone) and its row carries the faint book-colour
 *      wash; an unmarked row is otherwise exactly as before;
 *  (b) the quiet count at the head of the contents list and the
 *      meta row's book-colour Read pill, present only while at
 *      least one section stands fully marked;
 *  (c) in the panel, a marked SET's Scripture verses render
 *      struck + muted toward the section card's own ground —
 *      while his note text, on the same selectable-text surface,
 *      carries NO strike and NO mute;
 *  (d) the contents door end to end: tapping the last section's
 *      toggle checks its remaining sets and completes the
 *      chapter (the stored read + the Journal line, minted by
 *      the existing door); tapping a fully marked toggle
 *      unchecks its sets, clears the chapter read, and the
 *      Journal line survives;
 *  (e) v564 — position marking is GONE (his Dec 3 verdict): lay
 *      out the section cards, scroll past every section, reach
 *      the bottom — and NOTHING marks: no set marks, no chapter
 *      read, no Journal line. The negative pin, so position
 *      marking cannot creep back;
 *  (f) v565 — the reader header bubble is OUT (his verdict on
 *      v564: "I don't like it"): no band carries a toggle or any
 *      Pressable; the band is dot · range · title · chevron, and
 *      its title takes the struck + muted dress when the
 *      section's sets all stand read;
 *  (g) v565 — the SET door: a plain tap on a set's FIRST verse
 *      toggles that set (all its verses strike; the section
 *      aggregate stays open until the last set checks) — and
 *      ONLY that verse: every later verse of the set is inert
 *      (his ruling: no accidents), no set bubble stands in the
 *      reader, a second tap on the door un-marks, a long press
 *      and a moved touch never mark, and the verse door
 *      completes/un-completes the chapter exactly like the
 *      contents door;
 *  (h) v565 — native selection is untouched: a verse surface's
 *      selection-bar Note action still opens the verse-seated
 *      composer;
 *  (i) v565 — the migration, rendered: a stored legacy SECTION
 *      mark (v559–v564) expands on load into every set inside
 *      it — the contents bubble fills, the count moves, the
 *      legacy key retires;
 *  (j) v565 — a folded lead-in verse belongs to its LEAD set:
 *      in Genesis 4, tapping verse 6 marks the (6,6) set alone,
 *      and verse 7 marks its own (7,7) set.
 */
import React from 'react';
import TestRenderer, { act, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// RNW's TextInput reads document.activeElement in a layout
// effect (the note composer in pin (h) mounts one); the no-DOM
// rig supplies the one property it touches.
(globalThis as { document?: unknown }).document = { activeElement: null };

const rig = vi.hoisted(() => ({
  scheme: 'light' as 'light' | 'dark',
  accent: 'default' as string,
  skin: 'classic' as string,
}));
const store = new Map<string, string>();

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async (k: string) => store.get(k) ?? null,
    setItem: async (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: async (k: string) => {
      store.delete(k);
    },
    getAllKeys: async () => [...store.keys()],
    multiGet: async (ks: string[]) => ks.map((k: string) => [k, store.get(k) ?? null]),
  },
}));

vi.mock('react-native', async () => {
  const rnw = await import('react-native-web');
  return {
    ...rnw,
    Platform: { OS: 'android', select: (o: any) => o.android ?? o.default },
  };
});

vi.mock('react-native-svg', async () => {
  const React = await import('react');
  const { View } = await import('react-native-web');
  const Stub = (props: any) => React.createElement(View, props, props?.children);
  return {
    __esModule: true,
    default: Stub,
    Circle: Stub,
    ClipPath: Stub,
    Defs: Stub,
    G: Stub,
    LinearGradient: Stub,
    Path: Stub,
    Rect: Stub,
    Stop: Stub,
  };
});

vi.mock('react-native-reanimated', async () => {
  const React = await import('react');
  const { View, Text, ScrollView } = await import('react-native-web');
  const AV = (props: any) => React.createElement(View, props, props?.children);
  const AT = (props: any) => React.createElement(Text, props, props?.children);
  const AS = (props: any) => React.createElement(ScrollView, props, props?.children);
  return {
    __esModule: true,
    default: { View: AV, Text: AT, ScrollView: AS, createAnimatedComponent: (c: any) => c },
    View: AV,
    Text: AT,
    ScrollView: AS,
    createAnimatedComponent: (c: any) => c,
    useSharedValue: (v: any) => ({ value: v }),
    makeMutable: (v: any) => ({ value: v }),
    useAnimatedStyle: (fn: any) => fn(),
    useAnimatedProps: (fn: any) => fn(),
    withTiming: (v: any) => v,
    withDelay: (_d: any, v: any) => v,
    withRepeat: (v: any) => v,
    withSpring: (v: any) => v,
    interpolate: (_v: any, _i: any, o: any) => o[0],
    Easing: {
      bezier: () => ({}),
      inOut: (f: any) => f,
      out: (f: any) => f,
      sin: {},
      steps: () => ({}),
      cubic: {},
      linear: {},
    },
    runOnJS: (f: any) => f,
  };
});

vi.mock('@/components/avatar-system', async () => {
  const React = await import('react');
  const { View } = await import('react-native-web');
  return { AvatarImage: (props: any) => React.createElement(View, props) };
});

vi.mock('expo-blur', async () => {
  const React = await import('react');
  const { View } = await import('react-native-web');
  return { BlurView: (props: any) => React.createElement(View, props, props.children) };
});

vi.mock('expo-router', async () => {
  const React = await import('react');
  return {
    useRouter: () => ({ push: () => {}, back: () => {}, replace: () => {}, navigate: () => {}, setParams: () => {} }),
    usePathname: () => '/bible-chapters',
    useLocalSearchParams: () => ({}),
    useFocusEffect: (cb: any) => {
      React.useEffect(() => {
        const cleanup = cb();
        return typeof cleanup === 'function' ? cleanup : undefined;
      }, [cb]);
    },
  };
});

vi.mock('@/hooks/use-people-material', () => ({
  usePeopleMaterial: () => ({
    card: '#FFFFFF', deep: '#4C1D95', inkSoft: '#6B6285', seed: '#7C3AED',
    tealDeep: '#0F766E', wash: '#EFE9FC', wash2: '#E3D9FA', ink: '#2A2140',
  }),
  usePeopleFrontDoor: () => ({
    card: '#FFFFFF', deep: '#4C1D95', inkSoft: '#6B6285', seed: '#7C3AED',
    tealDeep: '#0F766E', wash: '#EFE9FC', wash2: '#E3D9FA', ink: '#2A2140',
    washSub: '#6B6285', queueTeal: '#0F766E', navGround: '#FFFFFF',
    navInk: '#6B6285', navActiveInk: '#4C1D95', navInd: '#E3D9FA',
    navTick: '#7C3AED', shadow: '#2A2140',
  }),
}));

vi.mock('expo-haptics', () => ({
  impactAsync: async () => {},
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
}));

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 24, right: 0, bottom: 0, left: 0 }),
}));

vi.mock('@expo/vector-icons/MaterialIcons', async () => {
  const React = await import('react');
  const { Text } = await import('react-native-web');
  return {
    default: (props: any) =>
      React.createElement(Text, { style: { color: props.color, fontSize: props.size } }, `icon:${props.name}`),
  };
});

const effScheme = () => (rig.skin === 'terminal' ? 'dark' : rig.scheme);

vi.mock('@/hooks/use-colors', async () => {
  const { getThemedPalette } = await import('../color-themes');
  return { useColors: () => getThemedPalette(effScheme(), rig.accent as any) };
});

vi.mock('@/hooks/use-skin', async () => {
  const { getThemedPalette } = await import('../color-themes');
  const { getSkinTokens } = await import('../skin-themes');
  return {
    useSkin: () => {
      const scheme = effScheme();
      const colors = getThemedPalette(scheme, rig.accent as any);
      const tokens = getSkinTokens(rig.skin as any, scheme, colors as any);
      return {
        skin: rig.skin,
        isPaper: tokens.isPaper,
        isEightBit: tokens.isEightBit,
        isTerminal: tokens.isTerminal,
        isSkinned: tokens.isPaper || tokens.isEightBit || tokens.isTerminal,
        monoFont: undefined,
        tokens,
        motion: {
          slide: { duration: tokens.motion.slideDuration, easing: {} },
          settle: { duration: tokens.motion.settleDuration, easing: {} },
          settleDistance: tokens.motion.settleDistance,
        },
      };
    },
  };
});

import { Pressable, ScrollView, Text, View } from 'react-native';
import { ChapterPageView } from '../../components/bible-v205/chapter-page';
import { NativeSelectableText } from '../../components/bible-v205/native-selectable-text';
import { SectionBand } from '../../components/bible-v205/blocks';
import { buildBiblePalette, sectionToneFor } from '../../components/bible-v205/palette';
import { buildDisplaySections, getChapterData } from '../bible-v205/index';
import { loadChapterVerses } from '../bible-v205/verses';
import { seedStudyState, setSetRead, STUDY_KEY, type StudyState } from '../bible-v205/study';
import { getThemedPalette, mix } from '../color-themes';
import { hexToRgba } from '../bible-v205/palette-accents';
import { JOURNAL_STORAGE_KEY } from '../prayercircle-storage';

const BOOK = 'Hebrews';
const CHAPTER = 6;
const DATE = '2026-12-01';

const verseList = await loadChapterVerses(BOOK, CHAPTER);
const verses = new Map(verseList.map((v) => [v.verse, v.text]));
const chapterData = getChapterData(BOOK, CHAPTER)!;
const SECTIONS = buildDisplaySections(chapterData, verseList.length);
const colors = getThemedPalette('light', 'default' as any);
const palette = buildBiblePalette(colors as any, BOOK);
const tone0 = sectionToneFor(palette, 0);

/** The sets (entries) of one display section, as plain ranges. */
const setsOf = (s: { entries: { start: number; end: number }[] }) =>
  s.entries.map((e) => ({ start: e.start, end: e.end }));
const ALL_SETS = SECTIONS.flatMap(setsOf);
const setKeyOf = (book: string, chapter: number, s: { start: number; end: number }) =>
  `${book}|${chapter}|${s.start}-${s.end}`;

/** Genesis 4 — the v427 lead-in chapter for pin (j). Its verses
 * are not embedded (they ride the API on device), so the rig
 * seeds the loader's AsyncStorage cache — the same cache a
 * device fills after its first fetch — with plain fixture text.
 * Only the verses' POSITIONS matter to the pin. */
const GEN_BOOK = 'Genesis';
const GEN_CHAPTER = 4;
store.set(
  'prayercircle.bible.v205.verses.Genesis.4',
  JSON.stringify(
    Array.from({ length: 26 }, (_, i) => ({
      verse: i + 1,
      text: `Genesis four verse ${i + 1}, seeded for the rig.`,
    })),
  ),
);
const genVerseList = await loadChapterVerses(GEN_BOOK, GEN_CHAPTER);
const genChapterData = getChapterData(GEN_BOOK, GEN_CHAPTER)!;
const GEN_SECTIONS = buildDisplaySections(genChapterData, genVerseList.length);

/** A line of HIS writing in the first section that is not a verse
 * (the notes pin needs his prose, not a quoted verse). */
const NOTE_SNIPPET = (() => {
  const verseTexts = new Set([...verses.values()]);
  for (const entry of SECTIONS[0].entries) {
    for (const block of entry.blocks as { kind: string; text?: string }[]) {
      const text = block.text ?? '';
      if (text.length > 25 && ![...verseTexts].some((v) => v.includes(text) || text.includes(v))) {
        return text.slice(0, 40);
      }
    }
  }
  throw new Error('no prose block found in Hebrews 6 section 1');
})();

/** A verse in the second section whose text is unique in the chapter. */
const UNIQUE_SECOND_VERSE = (() => {
  const counts = new Map<string, number>();
  for (const v of verses.values()) counts.set(v, (counts.get(v) ?? 0) + 1);
  for (let v = SECTIONS[1].start; v <= SECTIONS[1].end; v++) {
    const text = verses.get(v);
    if (text && counts.get(text) === 1) return v;
  }
  throw new Error('no unique verse in Hebrews 6 section 2');
})();

/** The first verse in [start, end] whose text is unique in the
 * chapter (so a surface lookup by text names exactly one verse). */
const uniqueVerseIn = (map: Map<number, string>, start: number, end: number): number => {
  const counts = new Map<string, number>();
  for (const t of map.values()) counts.set(t, (counts.get(t) ?? 0) + 1);
  for (let v = start; v <= end; v++) {
    const t = map.get(v);
    if (t && counts.get(t) === 1) return v;
  }
  throw new Error(`no unique verse in ${start}-${end}`);
};

const flatten = (style: unknown): Record<string, unknown> => {
  if (Array.isArray(style)) return Object.assign({}, ...style.map(flatten));
  if (style && typeof style === 'object') return style as Record<string, unknown>;
  return {};
};

/** Seed the store with SET marks (the v565 track). */
function seedStore(
  marks: { start: number; end: number }[],
  chapterRead = false,
  book: string = BOOK,
  chapter: number = CHAPTER,
) {
  // The Genesis verse cache (above) survives every reseed.
  const verseCache = [...store.entries()].filter(([k]) => k.startsWith('prayercircle.bible.v205.verses.'));
  store.clear();
  for (const [k, v] of verseCache) store.set(k, v);
  let state: StudyState = { ...seedStudyState(), migratedUnified: true, positionSeeded: true };
  for (const m of marks) state = setSetRead(state, book, chapter, m.start, m.end, DATE);
  if (chapterRead) state = { ...state, reads: { ...state.reads, [`${book}|${chapter}`]: DATE } };
  store.set(STUDY_KEY, JSON.stringify(state));
}

/** Seed the store the way a v559–v564 install left it: a legacy
 * SECTION mark for Hebrews 6's first section, no set marks. */
function seedLegacyStore() {
  store.clear();
  const state: StudyState = {
    ...seedStudyState(),
    migratedUnified: true,
    positionSeeded: true,
    sectionReads: { [setKeyOf(BOOK, CHAPTER, SECTIONS[0])]: DATE },
    entryReads: {},
  };
  store.set(STUDY_KEY, JSON.stringify(state));
}

const storedStudy = (): StudyState => JSON.parse(store.get(STUDY_KEY) ?? '{}') as StudyState;
const storedJournal = (): { id: string; kind: string }[] =>
  JSON.parse(store.get(JOURNAL_STORAGE_KEY) ?? '[]') as { id: string; kind: string }[];

const flush = async (rounds = 30) => {
  for (let i = 0; i < rounds; i++) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
  }
};

async function renderPage(book: string = BOOK, chapter: number = CHAPTER): Promise<ReactTestRenderer> {
  let renderer!: ReactTestRenderer;
  await act(async () => {
    renderer = TestRenderer.create(
      React.createElement(ChapterPageView, {
        book,
        chapter,
        onBack: () => {},
        onOpenBook: () => {},
        onOpenQueue: () => {},
        onNavigateChapter: () => {},
      }),
    );
  });
  // The page's loads are async (study state, marks, people…); poll
  // until the contents count — which needs the study state — lands.
  for (let i = 0; i < 80; i++) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    if (renderer.root.findAllByProps({ testID: 'chapter-section-count' }).length > 0) break;
  }
  expect(renderer.root.findAllByProps({ testID: 'chapter-section-count' }).length).toBe(1);
  return renderer;
}

const toggleOf = (root: ReactTestInstance, s: { start: number; end: number }) =>
  root.findByProps({ testID: `toc-section-toggle-${s.start}-${s.end}` });

/** v565: a set's door — the verse block of its FIRST verse,
 * the only block in the set carrying the touch observer
 * (findByProps resolves the outermost carrier of the testID). */
const doorBlockOf = (root: ReactTestInstance, s: { start: number; end: number }) =>
  root.findByProps({ testID: `section-read-verse-toggle-${s.start}-${s.end}` });

/** The one selectable surface carrying exactly this verse text. */
const surfaceOf = (root: ReactTestInstance, text: string) => {
  const found = root.findAllByType(NativeSelectableText).filter((n) => n.props.text === text);
  expect(found.length).toBe(1);
  return found[0];
};

/** Drive one touch through a verse block's observer: a plain tap
 * by default (120ms, still); the guard pins stretch the time or
 * move the finger. */
const tapBlock = async (
  block: ReactTestInstance,
  opts: { dt?: number; dx?: number; dy?: number } = {},
) => {
  const { dt = 120, dx = 0, dy = 0 } = opts;
  await act(async () => {
    block.props.onTouchStart({ nativeEvent: { timestamp: 5000, pageX: 200, pageY: 200 } });
    block.props.onTouchEnd({ nativeEvent: { timestamp: 5000 + dt, pageX: 200 + dx, pageY: 200 + dy } });
  });
  await flush();
};

/** Tap a set's door verse (its first verse's block). */
const tapDoor = async (
  root: ReactTestInstance,
  s: { start: number; end: number },
  opts?: { dt?: number; dx?: number; dy?: number },
) => tapBlock(doorBlockOf(root, s), opts);

/** The disc/ring census inside a toggle seat. */
const discsIn = (seat: ReactTestInstance) =>
  seat.findAll(
    (n) => n.type === View && flatten(n.props.style).backgroundColor === palette.rasp && flatten(n.props.style).width === 20,
  ).length;
const ringsIn = (seat: ReactTestInstance) =>
  seat.findAll(
    (n) => n.type === View && flatten(n.props.style).borderColor === palette.rasp && flatten(n.props.style).width === 23,
  ).length;

beforeEach(() => {
  rig.scheme = 'light';
  rig.accent = 'default';
  rig.skin = 'classic';
});

describe('v565 (a)+(b) — the contents dress, the count, the meta pill', () => {
  it('a fully marked row wears the disc, the struck muted title and the wash; an unmarked row wears the empty ring', async () => {
    seedStore(setsOf(SECTIONS[0]));
    const renderer = await renderPage();
    const root = renderer.root;

    // The count at the head of the list.
    expect(root.findByProps({ testID: 'chapter-section-count' }).props.children).toBe(
      `1 of ${SECTIONS.length} sections`,
    );
    // The meta row's Read pill.
    const pill = root.findByProps({ testID: 'chapter-section-read-pill' });
    expect(pill.props.accessibilityLabel).toBe(`1 of ${SECTIONS.length} sections read`);
    expect(flatten(pill.props.style).backgroundColor).toBe(palette.rasp);

    // Marked row (v561): the bubble stands FILLED — the check
    // disc in the book colour — the number stands beside it, and
    // no empty ring remains.
    const markedToggle = toggleOf(root, SECTIONS[0]);
    expect(discsIn(markedToggle)).toBe(1);
    expect(ringsIn(markedToggle)).toBe(0);
    expect(markedToggle.findAllByType(Text).filter((n) => n.props.children === 1).length).toBe(1);
    expect(markedToggle.findAllByType(Text).filter((n) => n.props.children === 'icon:check').length).toBe(1);
    // The door is a real fingertip target: bubble + number plus
    // the hit slop measures ≥44px in both axes in both states.
    expect(markedToggle.props.hitSlop).toEqual({ top: 12, bottom: 12, left: 4, right: 4 });
    // The row itself carries the faint book-colour wash.
    const markedRow = markedToggle.parent!;
    // (RNW re-formats the alpha as 0.10 — canonicalize before comparing.)
    const canon = (v: unknown) => String(v).replace(/(\.\d*?)0+\)/, '$1)');
    expect(canon(flatten(markedRow.props.style).backgroundColor)).toBe(canon(hexToRgba(palette.rasp, 0.1)));
    // The title: line-through, colour dropped to the muted tone —
    // the Schedule check-off dress.
    const markedTitle = markedRow.findAll((n) => n.type === Text && n.props.children === SECTIONS[0].title);
    expect(markedTitle.length).toBe(1);
    expect(flatten(markedTitle[0].props.style).textDecorationLine).toBe('line-through');
    expect(flatten(markedTitle[0].props.style).color).toBe(colors.muted);

    // Unmarked row (v561): the bubble stands EMPTY — a ring in
    // the book colour, no fill, no disc — the number stands
    // beside it, and the same generous hit slop rides the door.
    const plainToggle = toggleOf(root, SECTIONS[1]);
    const rings = plainToggle.findAll(
      (n) => n.type === View && flatten(n.props.style).borderColor === palette.rasp && flatten(n.props.style).width === 23,
    );
    expect(rings.length).toBe(1);
    expect(flatten(rings[0].props.style).height).toBe(23);
    expect(flatten(rings[0].props.style).borderWidth).toBe(2);
    expect(flatten(rings[0].props.style).backgroundColor).toBeUndefined();
    expect(discsIn(plainToggle)).toBe(0);
    expect(plainToggle.props.hitSlop).toEqual({ top: 12, bottom: 12, left: 4, right: 4 });
    const numbers = plainToggle.findAllByType(Text);
    expect(numbers.length).toBe(1);
    expect(numbers[0].props.children).toBe(2);
    const plainRow = plainToggle.parent!;
    expect(flatten(plainRow.props.style).backgroundColor).toBeUndefined();
    const plainTitle = plainRow.findAll((n) => n.type === Text && n.props.children === SECTIONS[1].title);
    expect(plainTitle.length).toBe(1);
    expect(flatten(plainTitle[0].props.style).textDecorationLine).toBe('none');
    expect(flatten(plainTitle[0].props.style).color).toBe(palette.ink);
  });

  it('with nothing marked there is no pill, and the count reads zero', async () => {
    seedStore([]);
    const renderer = await renderPage();
    expect(renderer.root.findAllByProps({ testID: 'chapter-section-read-pill' }).length).toBe(0);
    expect(renderer.root.findByProps({ testID: 'chapter-section-count' }).props.children).toBe(
      `0 of ${SECTIONS.length} sections`,
    );
  });
});

describe('v565 (c) — the panel: a marked set’s verses struck, his notes never', () => {
  it("a marked set's verses carry the strike and the derived mute; his prose carries neither", async () => {
    seedStore(setsOf(SECTIONS[0]));
    const renderer = await renderPage();
    const surfaces = renderer.root.findAllByType(NativeSelectableText);

    const verse1 = surfaces.filter((n) => n.props.text === verses.get(1));
    expect(verse1.length).toBe(1);
    const verseStyle = flatten(verse1[0].props.textStyle);
    expect(verseStyle.textDecorationLine).toBe('line-through');
    expect(verseStyle.color).toBe(mix(palette.ink, tone0.bg, 0.45));
    expect(flatten(verse1[0].props.lead.style).color).toBe(mix(tone0.deep, tone0.bg, 0.3));

    // An unmarked section's verse: no strike, the plain ink.
    const other = surfaces.filter((n) => n.props.text === verses.get(UNIQUE_SECOND_VERSE));
    expect(other.length).toBe(1);
    expect(flatten(other[0].props.textStyle).textDecorationLine).toBeUndefined();
    expect(flatten(other[0].props.textStyle).color).toBe(palette.ink);

    // His prose in the SAME marked section: rendered on the same
    // selectable surface, and it is never struck, never muted.
    const prose = surfaces.filter(
      (n) => typeof n.props.text === 'string' && n.props.text.includes(NOTE_SNIPPET),
    );
    expect(prose.length).toBeGreaterThan(0);
    for (const p of prose) {
      expect(flatten(p.props.textStyle).textDecorationLine).toBeUndefined();
    }
  });
});

describe('v565 (d) — the contents door: the section toggle checks/unchecks its sets at once', () => {
  it('tapping the last toggle completes the chapter; tapping a full toggle clears the read, the line survives', async () => {
    seedStore(SECTIONS.slice(0, -1).flatMap(setsOf));
    const renderer = await renderPage();
    const last = SECTIONS[SECTIONS.length - 1];

    await act(async () => {
      toggleOf(renderer.root, last).props.onPress();
    });
    await flush();
    expect(storedStudy().reads?.[`${BOOK}|${CHAPTER}`]).toBeTruthy();
    expect(Object.keys(storedStudy().entryReads ?? {}).length).toBe(ALL_SETS.length);
    expect(storedJournal().filter((e) => e.kind === 'read' && e.id === 'journal-read-Hebrews-6').length).toBe(1);

    await act(async () => {
      toggleOf(renderer.root, SECTIONS[0]).props.onPress();
    });
    await flush();
    expect(storedStudy().reads?.[`${BOOK}|${CHAPTER}`]).toBeUndefined();
    // Section 1's sets are gone; the rest stand.
    expect(Object.keys(storedStudy().entryReads ?? {}).length).toBe(ALL_SETS.length - setsOf(SECTIONS[0]).length);
    expect(storedJournal().filter((e) => e.kind === 'read' && e.id === 'journal-read-Hebrews-6').length).toBe(1);
  });
});

describe('v564 (e) — the scroll position marks NOTHING (the negative pin)', () => {
  it('scrolling past every section and reaching the bottom leaves every mark unset', async () => {
    seedStore([]);
    const renderer = await renderPage();
    const root = renderer.root;

    // Lay out the section cards at known positions through their
    // own onLayout (the band inside each card finds its card) —
    // the same rig the v559 auto-mark pin drove.
    const bands = root.findAllByType(SectionBand);
    expect(bands.length).toBe(SECTIONS.length);
    bands.forEach((band, i) => {
      // The card is the band's first ancestor carrying onLayout —
      // the View the page registers as `secwrap-<start>`.
      let card: ReactTestInstance | null = band.parent;
      while (card && typeof card.props.onLayout !== 'function') card = card.parent;
      expect(card).toBeTruthy();
      act(() => {
        card!.props.onLayout({ nativeEvent: { layout: { x: 0, y: i * 1000, width: 360, height: 900 } } });
      });
    });

    const scroller = root
      .findAllByType(ScrollView)
      .find((n) => typeof n.props.onScroll === 'function' && n.props.scrollEventThrottle === 32);
    expect(scroller).toBeTruthy();
    const scrollTo = (y: number, contentHeight = 100000) =>
      act(() => {
        scroller!.props.onScroll({
          nativeEvent: {
            contentOffset: { x: 0, y },
            contentSize: { width: 360, height: contentHeight },
            layoutMeasurement: { width: 360, height: 800 },
          },
        });
      });

    // Past the first section, then the second, then hard to the
    // bottom — under v559 each of these marked. Now: nothing.
    scrollTo(1100);
    await flush();
    scrollTo(2100);
    await flush();
    scrollTo(100000 - 800, 100000);
    await flush();
    expect(storedStudy().entryReads ?? {}).toEqual({});
    expect(storedStudy().sectionReads ?? {}).toEqual({});
    expect(storedStudy().reads?.[`${BOOK}|${CHAPTER}`]).toBeUndefined();
    expect(storedJournal().filter((e) => e.kind === 'read')).toHaveLength(0);
    // And the page still shows the unmarked dress everywhere.
    expect(renderer.root.findByProps({ testID: 'chapter-section-count' }).props.children).toBe(
      `0 of ${SECTIONS.length} sections`,
    );
    expect(renderer.root.findAllByProps({ testID: 'chapter-section-read-pill' })).toHaveLength(0);
  });
});

describe('v565 (f) — the reader header bubble is OUT', () => {
  it('no band carries a door; the band title’s dress follows the section aggregate', async () => {
    seedStore(setsOf(SECTIONS[0]));
    const renderer = await renderPage();
    const root = renderer.root;

    // No band toggle exists anywhere on the page (the set and
    // verse testIDs are different strings and must not match).
    expect(
      root.findAll(
        (n) => typeof n.props.testID === 'string' && n.props.testID.startsWith('section-read-toggle-'),
      ).length,
    ).toBe(0);
    const bands = root.findAllByType(SectionBand);
    expect(bands.length).toBe(SECTIONS.length);
    for (const band of bands) {
      expect(band.findAllByType(Pressable).length).toBe(0);
    }

    // The fully marked section's band title: struck + muted.
    const markedTitle = bands[0].findAll((n) => n.type === Text && n.props.children === SECTIONS[0].title);
    expect(markedTitle.length).toBe(1);
    expect(flatten(markedTitle[0].props.style).textDecorationLine).toBe('line-through');
    expect(flatten(markedTitle[0].props.style).color).toBe(colors.muted);
    // The unmarked section's band title: plain.
    const plainTitle = bands[1].findAll((n) => n.type === Text && n.props.children === SECTIONS[1].title);
    expect(plainTitle.length).toBe(1);
    expect(flatten(plainTitle[0].props.style).textDecorationLine).toBe('none');
    expect(flatten(plainTitle[0].props.style).color).toBe(palette.ink);
  });
});

describe('v565 (g) — the set door: the first verse only', () => {
  // A section with at least two sets — his Hebrews 2 shape.
  const multiIdx = SECTIONS.findIndex((s) => s.entries.length >= 2);
  const S = SECTIONS[multiIdx];
  const setA = S.entries[0];
  // A multi-verse set (for the later-verse inertness pin).
  const multiSet = SECTIONS.flatMap(setsOf).find((s) => s.end > s.start)!;
  const laterVerse = uniqueVerseIn(verses, multiSet.start + 1, multiSet.end);

  it('every set has exactly one door — its first verse’s block, wrapping that verse alone', async () => {
    expect(multiIdx).toBeGreaterThanOrEqual(0);
    expect(multiSet).toBeTruthy();
    seedStore([]);
    const renderer = await renderPage();
    const root = renderer.root;

    // The census: one door block per set in the chapter, and each
    // door wraps exactly its own set's first verse — no later
    // verse of any set stands inside a door.
    for (const set of ALL_SETS) {
      const door = doorBlockOf(root, set);
      const texts = door.findAllByType(NativeSelectableText).map((n) => n.props.text);
      expect(texts).toEqual([verses.get(set.start)]);
    }
    // No set bubbles stand anywhere in the reader (his Dec 3
    // decision: the first verse is the only door).
    expect(
      root.findAll((n) => String(n.props.testID ?? '').includes('section-read-set-toggle')).length,
    ).toBe(0);
  });

  it('the door tap toggles its set; a later verse is inert; the section completes set by set', async () => {
    seedStore([]);
    const renderer = await renderPage();
    const root = renderer.root;

    // A touch on a LATER verse of the multi-verse set marks
    // nothing: no ancestor of its surface carries the observer —
    // the tap is inert by construction (v367's outcome).
    let node: ReactTestInstance | null = surfaceOf(root, verses.get(laterVerse)!);
    let observers = 0;
    while (node) {
      if (String(node.props.testID ?? '').startsWith('section-read-verse-toggle-')) observers++;
      node = node.parent;
    }
    expect(observers).toBe(0);
    expect(storedStudy().entryReads ?? {}).toEqual({});

    // Tap the multi-verse set's door: that set alone is marked,
    // and ALL its verses wear the strike — first and later alike.
    await tapDoor(root, multiSet);
    expect(Object.keys(storedStudy().entryReads ?? {})).toEqual([setKeyOf(BOOK, CHAPTER, multiSet)]);
    expect(flatten(surfaceOf(root, verses.get(multiSet.start)!).props.textStyle).textDecorationLine).toBe(
      'line-through',
    );
    expect(flatten(surfaceOf(root, verses.get(laterVerse)!).props.textStyle).textDecorationLine).toBe(
      'line-through',
    );

    // Complete section S door by door (skipping any set already
    // marked): the contents bubble fills only at the last set.
    for (const set of setsOf(S)) {
      if ((storedStudy().entryReads ?? {})[setKeyOf(BOOK, CHAPTER, set)]) continue;
      await tapDoor(root, set);
    }
    expect(discsIn(toggleOf(root, S))).toBe(1);
    expect(root.findByProps({ testID: 'chapter-section-count' }).props.children).toBe(
      `1 of ${SECTIONS.length} sections`,
    );

    // A second tap on set A's door un-marks set A alone — the
    // section's other sets keep their marks.
    await tapDoor(root, setA);
    expect((storedStudy().entryReads ?? {})[setKeyOf(BOOK, CHAPTER, setA)]).toBeUndefined();
    expect((storedStudy().entryReads ?? {})[setKeyOf(BOOK, CHAPTER, multiSet)]).toBeTruthy();
    expect(ringsIn(toggleOf(root, S))).toBe(1);
  });

  it('a long press and a moved touch on the door verse never read as a tap', async () => {
    seedStore([]);
    const renderer = await renderPage();
    const root = renderer.root;

    // A selection-length press (900ms — past the platform's
    // long-press timeout) marks nothing.
    await tapDoor(root, setA, { dt: 900 });
    expect(storedStudy().entryReads ?? {}).toEqual({});
    // A touch that travels (a scroll's beginning) marks nothing.
    await tapDoor(root, setA, { dy: 60 });
    expect(storedStudy().entryReads ?? {}).toEqual({});
  });

  it('the verse door completes and un-completes the chapter like the contents door', async () => {
    seedStore(ALL_SETS.filter((s) => !(s.start === setA.start && s.end === setA.end)));
    const renderer = await renderPage();
    const root = renderer.root;
    expect(storedStudy().reads?.[`${BOOK}|${CHAPTER}`]).toBeUndefined();

    await tapDoor(root, setA);
    expect(storedStudy().reads?.[`${BOOK}|${CHAPTER}`]).toBeTruthy();
    expect(Object.keys(storedStudy().entryReads ?? {}).length).toBe(ALL_SETS.length);
    expect(storedJournal().filter((e) => e.kind === 'read' && e.id === 'journal-read-Hebrews-6').length).toBe(1);

    await tapDoor(root, setA);
    expect(storedStudy().reads?.[`${BOOK}|${CHAPTER}`]).toBeUndefined();
    expect(storedJournal().filter((e) => e.kind === 'read' && e.id === 'journal-read-Hebrews-6').length).toBe(1);
  });
});

describe('v565 (h) — native selection is untouched', () => {
  it('a verse surface’s Note action still opens the verse-seated composer', async () => {
    seedStore([]);
    const renderer = await renderPage();
    const root = renderer.root;
    const surface = surfaceOf(root, verses.get(UNIQUE_SECOND_VERSE)!);
    await act(async () => {
      surface.props.onNote();
    });
    await flush();
    const inputs = root.findAllByProps({ placeholder: 'A plain note, in your own words…' });
    expect(inputs.length).toBeGreaterThanOrEqual(1);
  });
});

describe('v565 (i) — the migration, rendered', () => {
  it('a legacy section mark expands into its sets on load; the legacy key retires', async () => {
    seedLegacyStore();
    const renderer = await renderPage();
    const root = renderer.root;
    await flush();

    const entryReads = storedStudy().entryReads ?? {};
    for (const s of setsOf(SECTIONS[0])) {
      expect(entryReads[setKeyOf(BOOK, CHAPTER, s)]).toBe(DATE);
    }
    // No set outside the marked section was touched.
    expect(Object.keys(entryReads).length).toBe(setsOf(SECTIONS[0]).length);
    // The legacy key for this chapter retired.
    expect(
      Object.keys(storedStudy().sectionReads ?? {}).filter((k) => k.startsWith(`${BOOK}|${CHAPTER}|`)).length,
    ).toBe(0);
    // And the page shows the section as read.
    expect(discsIn(toggleOf(root, SECTIONS[0]))).toBe(1);
    expect(root.findByProps({ testID: 'chapter-section-count' }).props.children).toBe(
      `1 of ${SECTIONS.length} sections`,
    );
  });
});

describe('v565 (j) — a lead-in verse belongs to its lead set (Genesis 4)', () => {
  it('tapping verse 6 marks the (6,6) set alone; verse 7 marks its own set', async () => {
    const section = GEN_SECTIONS.find(
      (s) =>
        s.entries.some((e) => e.start === 6 && e.end === 6) &&
        s.entries.some((e) => e.start === 7 && e.end === 7),
    );
    expect(section).toBeTruthy();
    seedStore([], false, GEN_BOOK, GEN_CHAPTER);
    const renderer = await renderPage(GEN_BOOK, GEN_CHAPTER);
    const root = renderer.root;

    // The lead set's door is verse 6 itself — the first verse
    // of the folded passage (findByProps resolves the outermost
    // carrier of the door's testID).
    await tapBlock(root.findByProps({ testID: 'section-read-verse-toggle-6-6' }));
    expect(Object.keys(storedStudy().entryReads ?? {})).toEqual(['Genesis|4|6-6']);

    await tapBlock(root.findByProps({ testID: 'section-read-verse-toggle-7-7' }));
    expect(Object.keys(storedStudy().entryReads ?? {}).sort()).toEqual(['Genesis|4|6-6', 'Genesis|4|7-7']);
  });
});

describe('v565 — source pins for the seats the render cannot reach', () => {
  const page = readFileSync(join(process.cwd(), 'components/bible-v205/chapter-page.tsx'), 'utf8');
  const blocks = readFileSync(join(process.cwd(), 'components/bible-v205/blocks.tsx'), 'utf8');

  it('v564: the scroll handler never marks — no position-to-mark wiring remains', () => {
    // Exactly one onScroll in the page — the reader's own, feeding
    // the display stats only — and no trace of the removed door.
    expect(page.split('onScroll={').length - 1).toBe(1);
    expect(page).not.toContain('passedThrough');
    expect(page).not.toContain('autoMarkRef');
    expect(page).not.toContain('autoWaterRef');
    expect(page).not.toContain('applyAutoSectionMarks');
    expect(page).not.toContain('handleAutoMarkSections');
  });

  it('v565: the reader band carries NO door — the v564 header bubble is out of both files', () => {
    expect(page).not.toContain('onToggleSectionRead');
    expect(blocks).not.toContain('section-read-toggle-');
    expect(blocks).not.toContain('onToggleSectionRead');
    expect(blocks).not.toContain('secBubble');
  });

  it('v565: the first-verse door is wired to the one set toggle — and no set bubble exists', () => {
    expect(page).toContain('section-read-verse-toggle-');
    expect(page).toContain('v === Math.max(owner.start, firstVerse)');
    expect(page).toContain('props.onToggleSet!(owner)');
    expect(page).toContain('onToggleSet={handleToggleSet}');
    // The reader set bubble (first cut) is out — the first verse
    // is the only door (his Dec 3 decision).
    expect(page).not.toContain('section-read-set-toggle-');
    expect(page).not.toContain('setBubble');
  });

  it('marking carries no animation — no timing/spring is wired to the door', () => {
    const doorBlock = page.slice(page.indexOf('const studyStateRef'), page.indexOf('const [pdfBusy'));
    expect(doorBlock.length).toBeGreaterThan(0);
    expect(doorBlock).not.toContain('Animated');
    expect(doorBlock).not.toContain('withTiming');
    expect(doorBlock).not.toContain('withSpring');
    expect(doorBlock).not.toContain('Easing');
  });
});
