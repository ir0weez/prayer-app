/**
 * v559 — per-section read marking, rendered (his Dec 1 ask;
 * approved drawing section-read-mockups-v3.html). The model and
 * the chapter doors are pinned in bible-v559-section-reads.test.ts;
 * here the reader itself stands up (the v550 rig: react-native-web
 * under react-test-renderer, so effects run and the page's real
 * state loads) on Hebrews 6 — a prose-format chapter whose KJV
 * verses ride inside his own commentary data, so the whole page
 * stands up offline exactly as it does on device.
 *
 * Pins:
 *  (a) the contents dress: the toggle seat beside each title is
 *      a little bubble check box (v561) — an empty ring in the
 *      book colour while unread, the filled check disc in the
 *      book colour once read — with the section number standing
 *      beside it in both states and a ≥44px effective touch
 *      target; a marked section's title takes the Schedule
 *      check-off dress (line-through, colour dropped to the
 *      muted tone) and its row carries the faint book-colour
 *      wash; an unmarked row is otherwise exactly as before;
 *  (b) the quiet count at the head of the contents list and the
 *      meta row's book-colour Read pill, present only while at
 *      least one section stands marked;
 *  (c) in the panel, a marked section's Scripture verses render
 *      struck + muted toward the section card's own ground —
 *      while his note text, on the same selectable-text surface,
 *      carries NO strike and NO mute;
 *  (d) door 1 end to end: tapping the last unmarked section's
 *      toggle completes the chapter (the stored read + the
 *      Journal line, minted by the existing door); tapping a
 *      marked toggle on the completed chapter clears the chapter
 *      read and the Journal line survives;
 *  (e) v564 — door 2 is GONE (his Dec 3 verdict): the same scroll
 *      rig as the old auto-mark pin — lay out the section cards,
 *      scroll past a section, reach the bottom — and NOTHING
 *      marks: no section marks, no chapter read, no Journal line.
 *      The negative pin, so position marking cannot creep back;
 *  (f) v564 — the reader header bubble (the second seat of the
 *      one door): each section band's head wears the same bubble
 *      as the contents list — ring while unread, filled disc once
 *      read, ≥44px effective target — the marked band's title
 *      takes the struck + muted dress, and tapping the header
 *      bubble runs the SAME toggle: the contents seat reflects
 *      the mark, the last section completes the chapter, and
 *      un-marking from the header clears the read while the
 *      Journal line survives.
 */
import React from 'react';
import TestRenderer, { act, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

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
import { seedStudyState, setSectionRead, STUDY_KEY, type StudyState } from '../bible-v205/study';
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

const flatten = (style: unknown): Record<string, unknown> => {
  if (Array.isArray(style)) return Object.assign({}, ...style.map(flatten));
  if (style && typeof style === 'object') return style as Record<string, unknown>;
  return {};
};

function seedStore(marks: { start: number; end: number }[], chapterRead = false) {
  store.clear();
  let state: StudyState = { ...seedStudyState(), migratedUnified: true, positionSeeded: true };
  for (const m of marks) state = setSectionRead(state, BOOK, CHAPTER, m.start, m.end, DATE);
  if (chapterRead) state = { ...state, reads: { ...state.reads, [`${BOOK}|${CHAPTER}`]: DATE } };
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

async function renderPage(): Promise<ReactTestRenderer> {
  let renderer!: ReactTestRenderer;
  await act(async () => {
    renderer = TestRenderer.create(
      React.createElement(ChapterPageView, {
        book: BOOK,
        chapter: CHAPTER,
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

/** v564: the second seat of the same door — the bubble at the
 * head of the section's own header row in the reader. */
const headToggleOf = (root: ReactTestInstance, s: { start: number; end: number }) =>
  root.findByProps({ testID: `section-read-toggle-${s.start}-${s.end}` });

beforeEach(() => {
  rig.scheme = 'light';
  rig.accent = 'default';
  rig.skin = 'classic';
});

describe('v559 (a)+(b) — the contents dress, the count, the meta pill', () => {
  it('a marked row wears the disc, the struck muted title and the wash; an unmarked row wears the empty ring', async () => {
    seedStore([SECTIONS[0]]);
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
    const discs = markedToggle.findAll(
      (n) => n.type === View && flatten(n.props.style).backgroundColor === palette.rasp && flatten(n.props.style).width === 20,
    );
    expect(discs.length).toBe(1);
    expect(
      markedToggle.findAll(
        (n) => n.type === View && flatten(n.props.style).borderColor === palette.rasp && flatten(n.props.style).width === 23,
      ).length,
    ).toBe(0);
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
    expect(
      plainToggle.findAll(
        (n) => n.type === View && flatten(n.props.style).backgroundColor === palette.rasp && flatten(n.props.style).width === 20,
      ).length,
    ).toBe(0);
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

describe('v559 (c) — the panel: verses struck, his notes never', () => {
  it("a marked section's verses carry the strike and the derived mute; his prose carries neither", async () => {
    seedStore([SECTIONS[0]]);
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

describe('v559 (d) — door 1: the bubble tap completes and un-completes the chapter', () => {
  it('tapping the last toggle runs the chapter door once; tapping a marked toggle clears the read, the line survives', async () => {
    seedStore(SECTIONS.slice(0, -1));
    const renderer = await renderPage();
    const last = SECTIONS[SECTIONS.length - 1];

    await act(async () => {
      toggleOf(renderer.root, last).props.onPress();
    });
    await flush();
    expect(storedStudy().reads?.[`${BOOK}|${CHAPTER}`]).toBeTruthy();
    expect(Object.keys(storedStudy().sectionReads ?? {}).length).toBe(SECTIONS.length);
    expect(storedJournal().filter((e) => e.kind === 'read' && e.id === 'journal-read-Hebrews-6').length).toBe(1);

    await act(async () => {
      toggleOf(renderer.root, SECTIONS[0]).props.onPress();
    });
    await flush();
    expect(storedStudy().reads?.[`${BOOK}|${CHAPTER}`]).toBeUndefined();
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

describe('v564 (f) — the reader header bubble: the second seat of the one door', () => {
  it('the band head wears the ring while unread and the disc once read; the marked title is struck + muted', async () => {
    seedStore([SECTIONS[0]]);
    const renderer = await renderPage();
    const root = renderer.root;
    const bands = root.findAllByType(SectionBand);
    expect(bands.length).toBe(SECTIONS.length);

    // Marked band: the bubble stands FILLED — the check disc in
    // the book colour — and no empty ring remains.
    const markedToggle = headToggleOf(root, SECTIONS[0]);
    expect(
      markedToggle.findAll(
        (n) => n.type === View && flatten(n.props.style).backgroundColor === palette.rasp && flatten(n.props.style).width === 20,
      ).length,
    ).toBe(1);
    expect(
      markedToggle.findAll(
        (n) => n.type === View && flatten(n.props.style).borderColor === palette.rasp && flatten(n.props.style).width === 23,
      ).length,
    ).toBe(0);
    expect(markedToggle.findAllByType(Text).filter((n) => n.props.children === 'icon:check').length).toBe(1);
    // The door is a real fingertip target: bubble + hit slop
    // measures ≥44px in both axes in both states (23px ring or
    // 20px disc, +12 slop on every side).
    expect(markedToggle.props.hitSlop).toEqual({ top: 12, bottom: 12, left: 12, right: 12 });
    expect(markedToggle.props.accessibilityLabel).toBe('Section 1 read — tap to unmark');
    // The band's title takes the check-off dress.
    const markedTitle = bands[0].findAll((n) => n.type === Text && n.props.children === SECTIONS[0].title);
    expect(markedTitle.length).toBe(1);
    expect(flatten(markedTitle[0].props.style).textDecorationLine).toBe('line-through');
    expect(flatten(markedTitle[0].props.style).color).toBe(colors.muted);

    // Unmarked band: the bubble stands EMPTY — a ring in the book
    // colour, no fill, no disc — and the title is plain.
    const plainToggle = headToggleOf(root, SECTIONS[1]);
    const rings = plainToggle.findAll(
      (n) => n.type === View && flatten(n.props.style).borderColor === palette.rasp && flatten(n.props.style).width === 23,
    );
    expect(rings.length).toBe(1);
    expect(flatten(rings[0].props.style).height).toBe(23);
    expect(flatten(rings[0].props.style).borderWidth).toBe(2);
    expect(flatten(rings[0].props.style).backgroundColor).toBeUndefined();
    expect(
      plainToggle.findAll(
        (n) => n.type === View && flatten(n.props.style).backgroundColor === palette.rasp && flatten(n.props.style).width === 20,
      ).length,
    ).toBe(0);
    expect(plainToggle.props.hitSlop).toEqual({ top: 12, bottom: 12, left: 12, right: 12 });
    expect(plainToggle.props.accessibilityLabel).toBe('Mark section 2 as read');
    const plainTitle = bands[1].findAll((n) => n.type === Text && n.props.children === SECTIONS[1].title);
    expect(plainTitle.length).toBe(1);
    expect(flatten(plainTitle[0].props.style).textDecorationLine).toBe('none');
    expect(flatten(plainTitle[0].props.style).color).toBe(palette.ink);
  });

  it('tapping the header bubble runs the same door: both seats reflect it, the last completes, un-marking clears', async () => {
    seedStore(SECTIONS.slice(0, -1));
    const renderer = await renderPage();
    const last = SECTIONS[SECTIONS.length - 1];

    await act(async () => {
      headToggleOf(renderer.root, last).props.onPress();
    });
    await flush();
    expect(storedStudy().reads?.[`${BOOK}|${CHAPTER}`]).toBeTruthy();
    expect(Object.keys(storedStudy().sectionReads ?? {}).length).toBe(SECTIONS.length);
    expect(storedJournal().filter((e) => e.kind === 'read' && e.id === 'journal-read-Hebrews-6').length).toBe(1);
    // The contents seat reflects the header tap: its toggle for
    // the same section now wears the filled disc.
    const tocSeat = toggleOf(renderer.root, last);
    expect(
      tocSeat.findAll(
        (n) => n.type === View && flatten(n.props.style).backgroundColor === palette.rasp && flatten(n.props.style).width === 20,
      ).length,
    ).toBe(1);
    // And the header seat itself now wears the disc too.
    expect(
      headToggleOf(renderer.root, last).findAll(
        (n) => n.type === View && flatten(n.props.style).backgroundColor === palette.rasp && flatten(n.props.style).width === 20,
      ).length,
    ).toBe(1);

    // Un-marking from the header seat clears the chapter read;
    // the Journal line survives (the v554 rule, through this door
    // exactly as through the contents door).
    await act(async () => {
      headToggleOf(renderer.root, SECTIONS[0]).props.onPress();
    });
    await flush();
    expect(storedStudy().reads?.[`${BOOK}|${CHAPTER}`]).toBeUndefined();
    expect(storedJournal().filter((e) => e.kind === 'read' && e.id === 'journal-read-Hebrews-6').length).toBe(1);
  });
});

describe('v559 — source pins for the seats the render cannot reach', () => {
  const page = readFileSync(join(process.cwd(), 'components/bible-v205/chapter-page.tsx'), 'utf8');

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

  it('v564: the reader band carries the bubble door, wired to the one toggle', () => {
    expect(page).toContain('onToggleSectionRead={() => handleToggleSection(');
    const blocks = readFileSync(join(process.cwd(), 'components/bible-v205/blocks.tsx'), 'utf8');
    expect(blocks).toContain('section-read-toggle-');
    expect(blocks).toContain('onToggleSectionRead');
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
