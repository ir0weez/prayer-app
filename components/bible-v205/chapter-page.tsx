// ─── v205 chapter page ───────────────────────────────────────────────────────
// His polished Notion chapter, in the app: sticky topbar with the reading
// hairline, the slim study-status strip, Chapter 01 cover, the Stories
// doorway, Previously/Introduction, Contents, pink section bands, one
// toggle per verse entry, his blocks (callouts where he put them), the
// markup bar on every entry, the raspberry Verses FAB, and the index
// sheet behind it. Noteless chapters render the same page with the whole
// chapter as verse-only entries — the reader, index, search and marking
// tools all stay live.
//
// ─── v250 "The Bible, Material" ─────────────────────────────────────────────
// Concept 1 "Expressive Cards" (his pick, Oct 25 15:50), every hue
// derived from his chosen palette: the sticky header gains the
// mockup's shimmering chapter-progress card (real scroll data — the
// fill is the page's read fraction, the label names the section at
// the scroll head); the mode control is a tonal segmented pill; the
// Stories/Contents doorways are the mockup's amber/teal tonal pills;
// every section is a big tonal CARD in its own derived hue with
// chunky verse numerals in that hue's deep shade; his own Note is
// the filled seed card (SelfLineBlock); Mark as Read is the seed's
// near-black pill with the gold +25 XP chip. Behavior — scroll,
// bubbles, marks, the two tracks — is untouched.
//
// ─── v304 "Room to Read" ─────────────────────────────────────────────
// His word (Oct 28 10:05, Leviticus 23): the header stack "is taking
// up a lot of space... clean this up a bit so I have more room to
// read." Compression, not redesign: the v250 progress CARD collapses
// into a 4px thread at the header's bottom edge (same scroll
// fraction, same seed fill, same shimmer), and its verse-range label
// moves onto ONE slim row shared with a slimmed With notes / Read
// only segmented control. The title row is untouched, every control
// survives, and the v251 measured-header machinery is untouched —
// it simply measures a shorter header now.
//
// ─── v559: per-section read marking ──────────────────────────────────
// His Dec 1 ask ("Is there a way to mark off a section I've finished
// reading?"), approved drawing section-read-mockups-v3.html. Two
// doors mark a section in the study store's section track: tapping
// its NUMBER in the Contents list, and the v405 scroll head passing
// it (the same tracking behind the "Ver. X–Y" meta — no new scroll
// machinery). A marked section's contents row wears the check-off
// dress (check disc in the book colour, title struck to the muted
// tone, faint wash), the contents head gains a quiet "n of N
// sections" count, the meta row gains the small book-colour Read
// pill, and inside the section card the Scripture verses — never
// his notes — render struck and muted toward the card's own
// ground. Marking the last unmarked section completes the chapter
// through the existing chapter door; un-marking one clears the
// chapter read the same way (the Journal line survives). Marking
// is instant and still — no animation.

import { memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Alert,
  Animated,
  BackHandler,
  Dimensions,
  Easing as RNEasing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Easing } from 'react-native-reanimated';
import type { Person } from '@/lib/prayercircle-data';
import {
  buildDisplaySections,
  buildReadOnlySections,
  chapterCountFor,
  flattenEntries,
  foldLeadInEntries,
  getBookData,
  isBareChapter,
  mergeVerseOnlyEntries,
  parseHashVerseRef,
  splitSectionsByHashNotes,
  suppressRepeatedVersePrints,
  type DisplayEntry,
  type DisplaySection,
} from '@/lib/bible-v205/index';
import { entryKey, type NoteCategory, type StudyStatus, type V205Entry } from '@/lib/bible-v205/types';
import { entrySourceCategory } from '@/lib/bible-v205/categories';
import { fmtStyleRanges, stripFmtText } from '@/lib/bible-v205/fmt-text';
import { computeSeatPlacements } from '@/lib/bible-v205/seat-boxes';
import { loadUserLabels, type UserLabels } from '@/lib/bible-v205/user-labels';
import {
  addKeeperLine,
  applyBlockPhraseHighlight,
  applyLinePhraseHighlight,
  applyVersePhraseHighlight,
  blockHighlightsFor,
  CHAPTER_PROSE_SPAN,
  isKept,
  lineHighlightsFor,
  loadMarks,
  marksFor,
  rankedAuthorIds,
  removeKeeperLineAt,
  resolvePhraseHighlights,
  resolveTintFields,
  saveMarks,
  scrubPhraseHighlights,
  toggleKept,
  updateKeeperLineAt,
  withMarks,
  type BlockSurface,
  type EntryMarks,
  type LineAuthor,
  type MarksMap,
  type TintColor,
  type VersePhraseHighlight,
} from '@/lib/bible-v205/marks';
import {
  buildBubblePieces,
  loadPeopleList,
  loadProfileIdentity,
  resolveBubbleAuthor,
  type BubblePiece,
  type LineStorageTarget,
  type ProfileIdentity,
} from '@/lib/bible-v205/bubbles';
import {
  applySectionSetToggle,
  applySetMark,
  chapterDisplayMarks,
  chapterReadDate,
  chapterStatus,
  expandSectionReadsToEntries,
  formatReadDate,
  fullyMarkedSectionCount,
  loadStudyState,
  saveStudyState,
  sectionFullyMarked,
  setReadDate,
  type SectionMarkResult,
  type StudyState,
} from '@/lib/bible-v205/study';
import { formatDateLocal } from '@/lib/date-utils';
import { mix } from '@/lib/color-themes';
import { hexToRgba } from '@/lib/bible-v205/palette-accents';
import { markChapterRead, unmarkChapterRead } from '@/lib/bible-v205/rewards';
import {
  chapterHasNotes,
  loadStudioImports,
  resolveChapterData,
  type StudioImportsMap,
} from '@/lib/bible-v205/studio-import';
import { embeddedVerses, loadChapterVerses, type VerseText } from '@/lib/bible-v205/verses';
import {
  assembleChapterPdfData,
  pdfThemeFromSeed,
  shareChapterPdf,
} from '@/lib/bible-v205/pdf-export';
import {
  loadNoteCollapse,
  recordedNoteOpen,
  saveNoteCollapse,
} from '@/lib/bible-v205/note-collapse';
import { PaperSettle } from '@/components/paper-motion';
import { BitSettle } from '@/components/bit-motion';
import { useSkin } from '@/hooks/use-skin';
import { BlockView, CategoryTag, Ornament, ReadChip, SeatedBlockView, SectionBand, SelfLineBlock, StatusChip, type BlockTextSelection } from './blocks';
// v405: native selection (his Nov 1 pick) — one native text
// element per surface, the platform menu carrying Highlight /
// Note / Bubble / Copy. The v361 per-word engine is deleted.
import { NativeSelectableText } from './native-selectable-text';
import { AuthorFace, AuthorPicker, LivingBubbles, kindLabelFor, spanLabelFor, type BloomTiming } from './bubbles';
import { IndexSheet } from './index-sheet';
import { StoriesView } from './stories-view';
import {
  chapterLabel,
  rangeLabel,
  sectionToneFor,
  tintWashFor,
  useBiblePalette,
  useBookBiblePalette,
  verseTintFor,
  type BiblePalette,
  type BibleSectionTone,
} from './palette';
import { getDevotional } from '@/lib/devotionals';
import { refreshDevotionalDownload } from '@/lib/devotional-download';
import { DevotionalDoor } from '@/components/devotional-door';
import { getTenStops } from '@/lib/ten-stops';
import {
  stopMarkRoles,
  stopMarksForChapter,
  type StopMarkRole,
  type TenStopMark,
} from '@/lib/ten-stops-indicator';
import { TenStopsRouteStrip, openTenStopsAtStop } from '@/components/ten-stops-indicator';
import { refreshTenStopsDownload } from '@/lib/ten-stops-download';

export interface ChapterPageProps {
  book: string;
  chapter: number;
  /** Open straight into Stories mode (book view's "Read as Stories"). */
  initialStories?: boolean;
  onBack: () => void;
  onOpenBook: () => void;
  onOpenQueue: () => void;
  onNavigateChapter: (chapter: number) => void;
  /** v230 → v293: open this chapter's devotional in the player (only
   * wired when the devotional registry has an entry for this
   * chapter). Doors: beside "Read as Stories" at the chapter's top,
   * and at the start of the Stories slides — both registry-driven. */
  onListen?: () => void;
  /** v259: the app tab bar rides over the reader now — the height
   * it occupies at the screen's foot. The scroll's end spacer
   * grows past it, the Verses FAB lifts above it, and Stories
   * pads its root by it. Absent (0) if ever mounted without it. */
  tabBarHeight?: number;
  /** v265: when the reader lives inside the shell's Study pane,
   * the shell's ScreenContainer has already applied the top
   * safe-area inset — the page must not apply it a second time.
   * The pane passes 0; route mode leaves it undefined (the real
   * inset). */
  topInsetOverride?: number;
}

/** App-level read-mode preference ("With notes" is the default). */
export const READ_MODE_KEY = 'prayercircle.bible.v205.readmode.v1';

/**
 * v251 — the header clearance is MEASURED, never guessed (the v246
 * lesson, applied to this page after his v250 screenshot: the
 * doorway hero's "Chapter 01" rendered UNDER the sticky header —
 * only its bottom ~28px peeked out below the segmented pill,
 * because the header was an in-flow block whose bottom edge the
 * cover's layout never actually cleared on his device). The header
 * is now a measured overlay (the Schedule tab's proven pattern):
 * it reports its own height through onLayout, the ScrollView's
 * content opens with a spacer of exactly that height, and the
 * three scroll consumers that used to carry stale magic constants
 * (scrollToY's −128, the head-section line's +190, the bubble
 * dock's insets.top + 118) all read the same measured height — so
 * the hero clears the header BY CONSTRUCTION at any header height:
 * Listen pill present or not, progress label wrapped or not, any
 * font scale. This estimate only sizes the spacer for the first
 * frame, before the header's own onLayout lands the true height.
 */
export function estimateChapterHeaderHeight(insetsTop: number): number {
  // topbar (insets + 8 pad + ~37 row + 4 pad = 49) + the v477
  // segmented control's own row (8 pad + 39 control + 6 pad = 53)
  // + the verse row (8 pad + ~30 verse actions + 8 pad = 46) +
  // the 4px progress thread + the 1px rule ≈ insets + 153.
  // (v304: the progress card's ~62 and the old mode row's ~52
  // collapsed into one 48 meta row + 4 thread. v477: Concept 1
  // gives the segmented control its own row and moves the verse
  // actions into the range row — the header grows back by the
  // second row, ~51, and the measured onLayout still corrects
  // the spacer to the true height on device.)
  return insetsTop + 153;
}

/** Where a scrollToY landing stops, relative to the header's
 * measured bottom edge — a small breathing gap under the rule. */
export const CHAPTER_HEADER_LAND_GAP = 8;

/**
 * v250: the mockup's progress bar, born as a card under the app bar.
 * v304: the same progress, compressed to a 4px thread at the
 * header's bottom edge — the fill is still the ScrollView's measured
 * read fraction in the seed colour, the shimmer still sweeps it
 * (calm 1.5s pass, long rest, still under reduce-motion); only the
 * card chrome and its label row are gone. The label's information
 * (the verse range at the scroll head) rides the slim meta row
 * beside the mode control instead.
 */
function ChapterProgressThread({
  palette,
  progress,
}: {
  palette: BiblePalette;
  progress: number;
}) {
  // v342 (his ruling, Oct 29 14:47, on the Leviticus 23 reader
  // screenshot — the wavy thread "is obviously glitched out"):
  // the chapter thread leaves the wavy set entirely and returns
  // to its pre-v341 form below — a REGULAR straight 4px thread
  // whose fill is the ScrollView's measured read fraction, with
  // the v304 shimmer sweep (calm 1.5s pass, long rest, still
  // under reduce-motion). The wavy rendering also explains the
  // screenshot's sliced labels: the shared component paints an
  // 8px canvas centred on a 4px seat and renders nothing until
  // its width measures, so in this slim header the wave spilled
  // over the meta row and popped in late. The straight thread
  // paints inside its seat from the first frame.
  const shimmer = useRef(new Animated.Value(0)).current;
  const [trackW, setTrackW] = useState(0);
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((r) => {
        if (live) setReduced(r);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    if (reduced || trackW === 0) return;
    shimmer.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, {
          toValue: 1,
          duration: 1500,
          easing: RNEasing.inOut(RNEasing.ease),
          useNativeDriver: true,
        }),
        Animated.delay(2400),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, trackW, shimmer]);
  const pct = Math.max(0, Math.min(100, Math.round(progress * 100)));
  return (
    <View
      testID="chapter-progress-thread"
      style={[styles.progThread, { backgroundColor: palette.raspTint }]}
      onLayout={(e) => setTrackW(e.nativeEvent.layout.width)}
    >
      <View style={[styles.progThreadFill, { backgroundColor: palette.rasp, width: `${pct}%` }]} />
      {!reduced && trackW > 0 ? (
        <Animated.View
          style={[
            styles.progShimmer,
            {
              transform: [
                {
                  translateX: shimmer.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-trackW * 0.55, trackW * 1.08],
                  }),
                },
              ],
            },
          ]}
        />
      ) : null}
    </View>
  );
}

// ─── v405: scroll stats live OUTSIDE the page's state ─────────────
// The header's two scroll readers (the progress thread, the
// verse-range label) subscribe to a tiny external store the
// ScrollView's handler writes; the page component itself holds
// NO scroll state any more, so a scroll stream can never
// re-render the chapter tree (the v403 quantization survives —
// progress commits only on a 0.2% step — it just commits to the
// store, not to setState).
export interface ChapterScrollStats {
  progress: number;
  headEnd: number | null;
}

function ScrollProgressThread({
  palette,
  subscribe,
  getSnapshot,
}: {
  palette: BiblePalette;
  subscribe: (cb: () => void) => () => void;
  getSnapshot: () => ChapterScrollStats;
}) {
  const stats = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return <ChapterProgressThread palette={palette} progress={stats.progress} />;
}

function ScrollHeadLabel({
  palette,
  verseCount,
  fallbackEnd,
  subscribe,
  getSnapshot,
}: {
  palette: BiblePalette;
  verseCount: number;
  fallbackEnd: number | undefined;
  subscribe: (cb: () => void) => () => void;
  getSnapshot: () => ChapterScrollStats;
}) {
  const stats = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return (
    <Text testID="chapter-verse-range" style={[styles.metaRange, { color: palette.inkSoft }]} numberOfLines={1}>
      {verseCount > 0 ? `Ver. 1–${stats.headEnd ?? fallbackEnd ?? verseCount} of ${verseCount} verses` : ''}
    </Text>
  );
}

export function ChapterPageView(props: ChapterPageProps) {
  const { book, chapter } = props;
  // v207: top safe-area inset, as the rest of the app applies.
  const insets = useSafeAreaInsets();
  // v265: inside the Study pane the shell already applied this
  // inset — the override (0) keeps the header from double-stepping.
  const topInset = props.topInsetOverride ?? insets.top;
  // v420: the chapter page is the book's own surface — its palette
  // is the book's ROYGBIV palette (sections in the book's two
  // tints, accents in its primary/deep). The seed palette stands
  // beside it for the one thing that must not follow the book: the
  // in-app PDF's theme.
  const palette = useBookBiblePalette(book);
  const seedPalette = useBiblePalette();
  // v230: this chapter's devotional, if the registry carries one.
  const devotional = useMemo(() => getDevotional(book, chapter), [book, chapter]);
  // v527: the devotional is a download now — disk truth is asked
  // on mount, the TenStopsCard's pattern, so the Devotional door
  // (components/devotional-door.tsx — it reads its own download
  // state for its glyph, v535) knows whether the chapter is on
  // this phone.
  useEffect(() => {
    if (devotional) void refreshDevotionalDownload(devotional);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book, chapter]);
  // v535: the Devotional door's pill morph — the page's half of
  // the fold-back contract. The door reports its morph standing
  // through onMorphChange (into the ref; no re-render for a
  // touch), stamps every touch that begins on it into the stamp
  // ref, and the page root (below) raises the fold signal for
  // any touch that did NOT begin on the door — a tap anywhere
  // else folds the question back, unchanged.
  const devotionalMorphedRef = useRef(false);
  const devotionalTouchStampRef = useRef(0);
  const [devotionalFoldSignal, setDevotionalFoldSignal] = useState(0);
  const handleDevotionalMorphChange = useCallback((morphed: boolean) => {
    devotionalMorphedRef.current = morphed;
  }, []);
  // v507: this book's Ten Stops tour, if the registry carries one
  // (lib/ten-stops) — where one exists, the chapter wears the
  // picked blend's indicator: the route strip under the cover and
  // the margin marker at this chapter's stop passage (both below).
  // Every other book's chapter renders exactly as before — both
  // surfaces key off this one lookup. The download store is asked
  // for its disk truth on mount, the TenStopsCard's pattern, so a
  // disc tap later in the read knows whether the tour is here.
  const router = useRouter();
  const tenStops = useMemo(() => getTenStops(book), [book]);
  useEffect(() => {
    if (tenStops) void refreshTenStopsDownload(tenStops);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book]);
  const chapterStopMarks = useMemo(
    () => (tenStops ? stopMarksForChapter(tenStops, chapter) : []),
    [tenStops, chapter],
  );
  // The discs' door (the blend's tap behaviour): the tour opens in
  // the player AT the stop; a tour that isn't on this phone sends
  // the reader to the book page, where the Ten Stops card's
  // Download lives — never a silent nothing.
  const handleStopDoor = useCallback(
    (mark: TenStopMark) => {
      if (!tenStops) return;
      if (openTenStopsAtStop(tenStops, mark)) {
        router.push({ pathname: '/devotional', params: {} });
      } else {
        props.onOpenBook();
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tenStops, router],
  );
  const { skin, motion: skinMotion, isSkinned } = useSkin();
  // v222: studio-imported chapter data (Settings → DATA → Import studio
  // pack), when one exists for this chapter; the shipped chapter stands
  // otherwise. Declared before chapterData, which resolves through it.
  const [studioImports, setStudioImports] = useState<StudioImportsMap>({});
  const chapterData = useMemo(
    () => resolveChapterData(book, chapter, studioImports),
    [book, chapter, studioImports],
  );
  const totalChapters = chapterCountFor(book);

  // v405: verses seed SYNCHRONOUSLY from the embedded text when
  // the book ships it — the first render already carries the
  // chapter, so embedded books never build the tree twice (empty
  // sections first, verses second). Fetch-only books (Genesis /
  // Psalms, no embedded verses) keep the async path below.
  const [verses, setVerses] = useState<VerseText[]>(() => embeddedVerses(book, chapter) ?? []);
  const [versesLoaded, setVersesLoaded] = useState<boolean>(() => embeddedVerses(book, chapter) !== null);
  const [marks, setMarks] = useState<MarksMap>({});
  const [studyState, setStudyState] = useState<StudyState | null>(null);
  const [readOnly, setReadOnly] = useState(false);
  const [labels, setLabels] = useState<UserLabels | null>(null);
  const [openMap, setOpenMap] = useState<Record<string, boolean> | null>(null);
  // v391: whether the persisted note open/closed record (the
  // note-collapse store) has landed. Writes to the store wait for
  // it (see the write-through below); rendering does not — this
  // page paints its note bodies ungated on first render like every
  // other store here (marks, study state, read mode all hydrate
  // into state after mount), and the record lands inside that same
  // settle, ahead of the verses' own async load in practice.
  const [collapseReady, setCollapseReady] = useState(false);
  const [sheet, setSheet] = useState<null | 'verses' | 'search'>(null);
  // v477: the top bar's overflow (⋮) menu — the chapter PDF's new
  // home under Concept 1 ("One bar, one card, one row").
  const [menuOpen, setMenuOpen] = useState(false);
  // v405: native selection owns its own gestures now — there is
  // no drag state, no standing-selection registry, and NO SCROLL
  // LOCK anywhere on this page (the v361/v381 lock machinery is
  // deleted with the engine it served). The platform's selection
  // handles and the ScrollView divide the touches the way every
  // native reader does.
  // v390: a verse-seat request from the page's own prose — the
  // chapter opener's and Previously's selection bars carry the
  // same Bubble / Note actions as every other surface, and those
  // actions live in an EntryView's composer (homed on a verse).
  // Chapter prose anchors on verse 1: the request names the entry
  // covering it, and that entry's view seats its composer there
  // when the nonce lands (the flashKey pattern, page → entry).
  const [seatRequest, setSeatRequest] = useState<{
    entryKey: string;
    verse: number;
    bubble: boolean;
    nonce: number;
  } | null>(null);
  // v361: composer-seat extents — each entry whose mark cluster is
  // standing reports the cluster's bottom edge within the entry,
  // so the seat check below can keep the unfurled composer's
  // Cancel/Save row clear of the floating Verses pill (his
  // screenshot, 2026-10-30: Cancel half-buried, Save unreachable).
  const seatExtentsRef = useRef(new Map<string, number>());
  const [seatSpacer, setSeatSpacer] = useState(0);
  // v214: the Living Bubble layer — the People list (the same stored
  // list the Journal's @mentions read, so author ids mean the same
  // person in both places), his profile identity for his own face,
  // and the one entry whose bubbles are open (mutual exclusion).
  const [people, setPeople] = useState<Person[]>([]);
  const [profile, setProfile] = useState<ProfileIdentity>({ name: '' });
  const [openBubblesKey, setOpenBubblesKey] = useState<string | null>(null);
  const scrollYRef = useRef(0);
  // v405: the scroll-stats store (see ScrollProgressThread /
  // ScrollHeadLabel above) — written by onScroll, read by the two
  // header subscribers, never by the page's own render.
  const scrollStatsRef = useRef<{ value: ChapterScrollStats; listeners: Set<() => void> }>({
    value: { progress: 0, headEnd: null },
    listeners: new Set(),
  });
  const scrollStats = scrollStatsRef.current;
  const subscribeScrollStats = useCallback((cb: () => void) => {
    scrollStats.listeners.add(cb);
    return () => {
      scrollStats.listeners.delete(cb);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const getScrollStats = useCallback(() => scrollStats.value, []);
  const progressRef = useRef(0);
  // v251: the sticky header's MEASURED height — the header reports
  // it through onLayout; the ref mirrors it for the scroll
  // callbacks, which must never read a stale render's state.
  const [headerH, setHeaderH] = useState(() => estimateChapterHeaderHeight(topInset));
  const headerHRef = useRef(headerH);
  const [stories, setStories] = useState(!!props.initialStories);
  // v405: progress + the head-section label are NOT page state
  // any more — they live in the scroll-stats store above, and
  // only the header's two subscribers re-render when they move.
  const [flashKey, setFlashKey] = useState<string | null>(null);
  const flashAnim = useRef(new Animated.Value(0)).current;
  const scrollRef = useRef<ScrollView>(null);
  const yByKey = useRef(new Map<string, number>());
  const viewHeight = useRef(0);
  const contentHeight = useRef(0);

  // v405: this effect loads ONCE per (book, chapter). The old
  // deps carried chapterData — which DERIVES from studioImports,
  // a state this very effect sets — so the effect ran twice per
  // chapter and each of the six landings re-rendered the whole
  // tree separately (~12 commits before the reader settled). Now:
  // verses seed synchronously from the embedded text (the state
  // initializer) and re-confirm through loadChapterVerses; the
  // other five stores land TOGETHER in one Promise.all commit.
  useEffect(() => {
    let live = true;
    const embedded = embeddedVerses(book, chapter);
    if (embedded !== null) {
      setVerses(embedded);
      setVersesLoaded(true);
    } else {
      setVersesLoaded(false);
    }
    loadChapterVerses(book, chapter)
      .then((v) => {
        if (!live) return;
        setVerses(v);
        setVersesLoaded(true);
      })
      .catch(() => {
        // Offline or unconfigured KJV fetch: the page, his notes, the
        // index and the marking tools still stand; verses fill in when
        // the text can be reached.
        if (!live) return;
        setVerses([]);
        setVersesLoaded(true);
      });
    Promise.all([loadMarks(), loadStudyState(), loadStudioImports(), loadPeopleList(), loadProfileIdentity()])
      .then(([m, s, si, p, pi]) => {
        if (!live) return;
        setMarks(m);
        setStudyState(s);
        setStudioImports(si);
        setPeople(p);
        setProfile(pi);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [book, chapter]);

  // v423: the load above runs once per (book, chapter) — a studio
  // import applied while this screen sat open underneath (Settings
  // lives on another tab) never reached it, and an already-open
  // chapter kept showing its shipped text. Regaining focus re-reads
  // the imports store alone, so an imported chapter shows the moment
  // he comes back to it.
  useFocusEffect(
    useCallback(() => {
      let live = true;
      loadStudioImports()
        .then((si) => {
          if (live) setStudioImports(si);
        })
        .catch(() => undefined);
      return () => {
        live = false;
      };
    }, []),
  );

  // The read-mode preference is app-level: the page reopens the way he
  // left it. Switching modes never touches notes, marks, or states.
  useEffect(() => {
    let live = true;
    AsyncStorage.getItem(READ_MODE_KEY)
      .then((v) => live && setReadOnly(v === 'read-only'))
      .catch(() => undefined);
    loadUserLabels().then((l) => live && setLabels(l));
    return () => {
      live = false;
    };
  }, []);
  const chooseReadMode = (only: boolean) => {
    setReadOnly(only);
    AsyncStorage.setItem(READ_MODE_KEY, only ? 'read-only' : 'with-notes').catch(() => undefined);
  };

  // v391: the note open/closed states are app-level too — the page
  // restores each note the way he left it (his place in the study).
  // The stored record loads once and sits UNDER anything this
  // session has already set, so an early toggle is never clobbered
  // by the landing read.
  useEffect(() => {
    let live = true;
    loadNoteCollapse().then((stored) => {
      if (!live) return;
      setOpenMap((m) => ({ ...stored, ...(m ?? {}) }));
      setCollapseReady(true);
    });
    return () => {
      live = false;
    };
  }, []);

  // v391: every change to the open map writes through to the store —
  // but only once the stored record has landed, so a toggle made in
  // the first moments can never overwrite notes from other chapters
  // he isn't looking at.
  useEffect(() => {
    if (!collapseReady || openMap === null) return;
    saveNoteCollapse(openMap);
  }, [collapseReady, openMap]);

  const verseCount = verses.length ? verses[verses.length - 1].verse : 0;
  const rawNotesSections: DisplaySection[] = useMemo(
    () => buildDisplaySections(chapterData, verseCount),
    [chapterData, verseCount],
  );
  // v210: '#' verse splitting — render-time only. His marks stay stored
  // on the parent entry key; the split sections carry derived records at
  // the piece keys, and displayMarks is the map every render lookup
  // below resolves against. The stored map is never written from here.
  const notesSplit = useMemo(
    () => splitSectionsByHashNotes(rawNotesSections, marks, book, chapter),
    [rawNotesSections, marks, book, chapter],
  );
  const notesSections = notesSplit.sections;
  const sections: DisplaySection[] = useMemo(
    () =>
      readOnly
        ? isBareChapter(chapterData)
          ? // v565 (his Dec 3 ruling): a chapter with no sets checks
            // off CHUNK by chunk in both modes — the reader's
            // read-only sections on a bare chapter are the merged
            // ≤3-verse chunks, the same boundaries With-notes'
            // chunked fallback builds, so a set mark means the
            // same verses whichever mode he made it in.
            mergeVerseOnlyEntries(buildReadOnlySections(chapterData, verseCount))
          : buildReadOnlySections(chapterData, verseCount)
        : notesSections,
    [readOnly, chapterData, verseCount, notesSections],
  );
  const displayMarks: MarksMap = readOnly ? marks : notesSplit.marks;
  // v207: Stories on a bare chapter (no notes, no groupings) paces by
  // ≤3-verse slides in BOTH modes. With-notes gets them from
  // buildDisplaySections' chunked fallback; read-only sections stay
  // per-verse for the reader, so Stories alone receives the merged
  // sections — same chunk boundaries, so kept marks agree across modes.
  // v565: on a bare chapter the read-only READER now takes the merged
  // sections too (the check-off unit ruling above), so this merge is
  // already applied there and simply re-affirms it — idempotent.
  const storyBase: DisplaySection[] = useMemo(
    () => (readOnly && isBareChapter(chapterData) ? mergeVerseOnlyEntries(sections) : sections),
    [readOnly, chapterData, sections],
  );
  // v427: the lead-in fold, computed once per sections change. Each
  // section's render rows pair a real entry with the synthetic
  // lead-in fills folded into its passage (foldLeadInEntries — the
  // entries themselves are never re-spanned, so every key below is
  // computed from the same spans as before). Read-only sections
  // carry no gapFill flags, so their rows all come back lead-less.
  // v550: the first-print pass runs over the folded rows — where
  // his sections overlap, a later row's opening verses already
  // printed in an earlier section and are suppressed there (the
  // row's printFrom stamp; its notes render untouched). Read-only
  // sections tile the chapter without overlap, so every read-only
  // row's printFrom is its own first verse and nothing changes.
  const foldedSections = useMemo(
    () =>
      suppressRepeatedVersePrints(
        sections.map((section) => ({ section, folded: foldLeadInEntries(section.entries) })),
      ),
    [sections],
  );
  // v507: the margin marker's seat, resolved over the folded rows
  // this page actually renders: each row's passage span is its
  // leads plus its host entry, and the rows a chapter stop's range
  // touches take the marker roles (lib/ten-stops-indicator) — the
  // head row carries the disc and the stop's name, the rail runs
  // through the rest. Keyed by the host entry's key, which is the
  // key the render map already speaks. Chapters with no stop (and
  // books with no tour) get an empty map and render untouched.
  const stopRoles = useMemo(() => {
    const out = new Map<string, { mark: TenStopMark; role: StopMarkRole }>();
    if (!tenStops || chapterStopMarks.length === 0) return out;
    const spans: { key: string; start: number; end: number }[] = [];
    for (const { folded } of foldedSections) {
      for (const f of folded) {
        const start = f.leads.length
          ? Math.min(f.entry.start, ...f.leads.map((l) => l.start))
          : f.entry.start;
        spans.push({ key: entryKey(book, chapter, f.entry.start, f.entry.end), start, end: f.entry.end });
      }
    }
    for (const mark of chapterStopMarks) {
      for (const [rowIdx, role] of stopMarkRoles(spans, mark)) {
        const key = spans[rowIdx].key;
        if (!out.has(key)) out.set(key, { mark, role });
      }
    }
    return out;
  }, [foldedSections, tenStops, chapterStopMarks, book, chapter]);
  // v427: the per-host lead bundles are computed below, beside
  // entryDerived (they resolve FROM it) — see leadBundles there.
  // v210: Stories consumes the same splits as the page. With-notes
  // sections arrive already split; read-only Stories re-chunks first
  // (mergeVerseOnlyEntries above), so its split runs AFTER that step.
  const storySplit = useMemo(
    () =>
      readOnly
        ? splitSectionsByHashNotes(storyBase, marks, book, chapter)
        : // With-notes Stories walks the very sections + split the
          // page renders (storyBase === notesSections in this mode).
          notesSplit,
    [readOnly, storyBase, marks, book, chapter, notesSplit],
  );

  // v214/v217: the line pieces of this chapter — derived from the
  // WITH-notes split in both modes, partitioned by authorship (his
  // own lines render in flow; other people's anchor as margin
  // faces). With-notes renders each piece on its own entry;
  // Read-only (per-verse entries) anchors a piece's lines on the
  // verse where the piece starts.
  const bubblePieces = useMemo(
    () => buildBubblePieces(notesSplit, book, chapter),
    [notesSplit, book, chapter],
  );
  const bubbleByStart = useMemo(() => {
    const map = new Map<number, BubblePiece>();
    for (const piece of bubblePieces.values()) map.set(piece.start, piece);
    return map;
  }, [bubblePieces]);
  // v356: the note composer's Top 5, ranked from the attribution
  // stored across the WHOLE marks map (every book, every chapter).
  const topAuthorIds = useMemo(() => rankedAuthorIds(marks), [marks]);
  // The bloom's timing: the locked mockup numbers in the default
  // skin (380ms, cubic-bezier(0.22, 1, 0.36, 1)); material skins
  // speak their own settle dialect for the same morph, the way the
  // Journal's composer morph does (v213).
  const bloom: BloomTiming = useMemo(
    () =>
      isSkinned
        ? skinMotion.settle
        : { duration: 380, easing: Easing.bezier(0.22, 1, 0.36, 1) },
    [isSkinned, skinMotion],
  );
  const storySections = storySplit.sections;

  // v214 (his ask, 2026-10-23 18:04): while any bubbles are open, the
  // Android back action — button or edge-swipe gesture — folds them
  // shut and is consumed; it never leaves the chapter. With nothing
  // open, back behaves exactly as before (no listener registered).
  useEffect(() => {
    if (!openBubblesKey || stories || sheet) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setOpenBubblesKey(null);
      return true;
    });
    return () => sub.remove();
  }, [openBubblesKey, stories, sheet]);

  const flat = useMemo(() => flattenEntries(sections), [sections]);
  // The read-only kept fallback walks COVERING with-notes entries; it
  // reads the unsplit sections so a verse's covering entry is the one
  // its marks were actually stored on.
  const notesFlat = useMemo(() => flattenEntries(rawNotesSections), [rawNotesSections]);
  const verseText = useMemo(() => new Map(verses.map((v) => [v.verse, v.text])), [verses]);
  // v405: the v403 progressive entry slicing is REMOVED. It existed
  // to spread one impossible mount — the per-word selection
  // engine's ~20,000 components for a chapter like 1 John 2 — over
  // frames. With native selection each surface is ONE text element
  // (the same chapter is ~113 elements now), so the whole chapter
  // mounts in a single commit and the slicing is dead weight: no
  // budget, no rAF ladder, no mount gate in the entry map.
  const status: StudyStatus = studyState ? chapterStatus(studyState, book, chapter) : 'none';
  // v228: the READ track, displayed on this page but never derived
  // from the notes status above — the two marks are independent.
  const readDate: string | null = studyState ? chapterReadDate(studyState, book, chapter) : null;
  // The display model — on a chapter with NO notes and NO writing
  // status the strip headlines READ off a real read mark, never off
  // a notes state (chapterDisplayMarks in study.ts; v329).
  const display = studyState
    ? chapterDisplayMarks(studyState, book, chapter, chapterHasNotes(book, chapter, studioImports))
    : null;
  // v559→v565: how many of this mode's sections stand FULLY
  // marked read (every set inside read — the count keeps its
  // shape, computed from the sets underneath) — drives the meta
  // row's Read pill and (in With-notes mode) the contents
  // list's count line and row dress.
  const markedCount = studyState ? fullyMarkedSectionCount(studyState, book, chapter, sections) : 0;
  // v565: this chapter's marked SET keys ("start-end") — the
  // per-set read lookup every EntryView strikes and bubbles by.
  const markedSetKeys = useMemo(() => {
    const out = new Set<string>();
    const track = studyState?.entryReads;
    if (track) {
      const prefix = `${book}|${chapter}|`;
      for (const key of Object.keys(track)) {
        if (key.startsWith(prefix)) out.add(key.slice(prefix.length));
      }
    }
    return out;
  }, [studyState, book, chapter]);

  const keptTotal = flat.filter((f) =>
    isKept(displayMarks, book, chapter, f.entry.start, f.entry.end, f.entry.blocks.some((b) => b.kind === 'highlight')),
  ).length;

  const isOpen = (e: V205Entry) => {
    const key = entryKey(book, chapter, e.start, e.end);
    // v391: openMap is backed by the persisted note-collapse store —
    // a recorded state is the way he left the note; no record means
    // the standing defaults below, untouched.
    const recorded = recordedNoteOpen(openMap, key);
    if (recorded !== null) return recorded;
    if (readOnly) return true;
    return e.blocks.length > 0;
  };
  const toggleOpen = (e: V205Entry) => {
    const key = entryKey(book, chapter, e.start, e.end);
    setOpenMap((m) => ({ ...(m ?? {}), [key]: !isOpen(e) }));
  };

  const entryStatus = useMemo(() => {
    const map = new Map<string, { kept: boolean; hasHighlight: boolean; hasScripture: boolean; category: NoteCategory | null }>();
    for (const f of flat) {
      const key = entryKey(book, chapter, f.entry.start, f.entry.end);
      const m = displayMarks[key];
      let kept = isKept(displayMarks, book, chapter, f.entry.start, f.entry.end, f.entry.blocks.some((b) => b.kind === 'highlight'));
      if (readOnly && !kept) {
        // A kept grouped entry in With-notes mode keeps its verses in
        // Read-only too — the marks layer is one layer in both modes.
        const covering = notesFlat.find((nf) => f.entry.start >= nf.entry.start && f.entry.start <= nf.entry.end);
        if (covering) {
          kept = isKept(displayMarks, book, chapter, covering.entry.start, covering.entry.end, covering.entry.blocks.some((b) => b.kind === 'highlight'));
        }
      }
      map.set(key, {
        kept,
        hasHighlight: f.entry.blocks.some((b) => b.kind === 'highlight') || (m?.highlights.length ?? 0) > 0,
        hasScripture: f.entry.blocks.some((b) => b.kind === 'scripture'),
        category: m?.category ?? entrySourceCategory(f.entry.blocks),
      });
    }
    return map;
  }, [flat, notesFlat, displayMarks, book, chapter, readOnly]);

  const userCategories = useMemo(() => {
    const map = new Map<string, NoteCategory | null>();
    for (const [key, m] of Object.entries(displayMarks)) map.set(key, m.category ?? null);
    return map;
  }, [displayMarks]);

  // v405: per-entry resolved render data, computed ONCE per
  // (flat, displayMarks) change instead of inline in the entry
  // map on every render (resolveTintFields alone was being called
  // twice per entry per render). Stable per-entry identities are
  // what let the memoized EntryView skip unchanged entries.
  const entryDerived = useMemo(() => {
    const map = new Map<
      string,
      {
        marksEntry: EntryMarks;
        entryTint: TintColor | null;
        verseTints: Record<number, TintColor>;
        phraseHighlights: VersePhraseHighlight[];
        blockSpan: { start: number; end: number };
      }
    >();
    for (const f of flat) {
      const key = entryKey(book, chapter, f.entry.start, f.entry.end);
      const tints = resolveTintFields(displayMarks, book, chapter, f.entry.start, f.entry.end);
      // v390: the blocks this entry renders live on the PARENT
      // entry's record when the entry is a split piece (the split
      // deals the blocks whole to its first piece), else on the
      // entry's own record.
      const prov = notesSplit.provenance[key];
      map.set(key, {
        marksEntry: marksFor(displayMarks, book, chapter, f.entry.start, f.entry.end),
        entryTint: tints.tint,
        verseTints: tints.verseTints,
        phraseHighlights: resolvePhraseHighlights(displayMarks, book, chapter, f.entry.start, f.entry.end),
        blockSpan: prov ? { start: prov.parentStart, end: prov.parentEnd } : { start: f.entry.start, end: f.entry.end },
      });
    }
    return map;
  }, [flat, displayMarks, notesSplit, book, chapter]);

  // v427: per-host lead bundles — everything an EntryView needs to
  // render its folded lead verses with their OWN identity: the lead
  // entries (per-verse write routing), their resolved verse tints
  // and phrase highlights (resolved per lead span above, exactly as
  // the lead entries' own views resolved them), their bubble pieces
  // (his lines on the lead spans render in the passage, never
  // dropped), and their kept state. Keyed by the HOST entry's key.
  const leadBundles = useMemo(() => {
    const map = new Map<string, LeadBundle>();
    for (const { folded } of foldedSections) {
      for (const f of folded) {
        if (!f.leads.length) continue;
        const verseTints: Record<number, TintColor> = {};
        const phraseHighlights: VersePhraseHighlight[] = [];
        const pieces: BubblePiece[] = [];
        let kept = false;
        for (const le of f.leads) {
          const lk = entryKey(book, chapter, le.start, le.end);
          const ld = entryDerived.get(lk);
          if (ld) {
            for (let v = le.start; v <= le.end; v++) {
              if (ld.verseTints[v]) verseTints[v] = ld.verseTints[v];
            }
            phraseHighlights.push(
              ...ld.phraseHighlights.filter((h) => h.verse >= le.start && h.verse <= le.end),
            );
          }
          const lp = readOnly ? undefined : bubblePieces.get(lk);
          if (lp) pieces.push(lp);
          if (entryStatus.get(lk)?.kept) kept = true;
        }
        map.set(entryKey(book, chapter, f.entry.start, f.entry.end), {
          entries: f.leads,
          verseTints,
          phraseHighlights,
          pieces,
          kept,
        });
      }
    }
    return map;
  }, [foldedSections, entryDerived, bubblePieces, entryStatus, readOnly, book, chapter]);

  // v405: section tones are objects — memoize them per
  // (sections, palette) so an entry's tone prop is identity-stable
  // across unrelated re-renders (EntryView is memoized now).
  const sectionTones = useMemo(
    () => sections.map((_, i) => sectionToneFor(palette, i)),
    [sections, palette],
  );

  const scrollToY = (y: number) => {
    // v251: the landing offset is the header's MEASURED height
    // (+ a small gap), not the old hard-coded 128 — the header is
    // taller than that since the v250 progress card, and a stale
    // constant is what buried landings under the pill.
    scrollRef.current?.scrollTo({
      y: Math.max(0, y - headerHRef.current - CHAPTER_HEADER_LAND_GAP),
      animated: true,
    });
  };
  // v361: the composer seat check. An entry with a standing mark
  // cluster reports the cluster's bottom edge (content coordinates
  // via yByKey + the within-entry extent); whenever a report lands,
  // if that bottom would sit under the floating Verses pill's band
  // (tab bar + the pill's own seat), scroll just far enough to lift
  // it clear — growing the foot spacer first when the chapter's own
  // scroll range cannot reach (a composer near the foot). When no
  // cluster stands, the spacer goes home.
  const ensureSeatVisible = () => {
    if (seatExtentsRef.current.size === 0) {
      setSeatSpacer(0);
      return;
    }
    const vh = viewHeight.current > 0 ? viewHeight.current : Dimensions.get('window').height;
    const reserve = (props.tabBarHeight ?? 0) + SEAT_FAB_CLEARANCE_PX;
    let worst = 0;
    for (const [key, bottomWithin] of seatExtentsRef.current) {
      const entryY = yByKey.current.get(key);
      if (entryY === undefined) continue;
      const need = entryY + bottomWithin + 10 - (vh - reserve);
      if (need > worst) worst = need;
    }
    if (worst <= scrollYRef.current + 1) return;
    const maxScroll = Math.max(0, contentHeight.current - vh);
    if (worst > maxScroll) {
      setSeatSpacer(Math.ceil(worst - maxScroll) + 8);
    }
    setTimeout(() => {
      scrollRef.current?.scrollTo({ y: worst, animated: true });
    }, 60);
  };
  const landOnVerse = (verse: number) => {
    setSheet(null);
    const found = flat.find((f) => verse >= f.entry.start && verse <= f.entry.end);
    if (!found) return;
    // v427: a verse inside a folded lead span lands on the HOST
    // entry — the passage that renders it (opening, flashing, and
    // scrolling all address the rendered view, never the fill).
    let target = found;
    if (found.entry.gapFill) {
      for (const { folded } of foldedSections) {
        const host = folded.find((f) =>
          f.leads.some((le) => le.start === found.entry.start && le.end === found.entry.end),
        );
        if (host) {
          target = { ...found, entry: host.entry };
          break;
        }
      }
    }
    const key = entryKey(book, chapter, target.entry.start, target.entry.end);
    if (!isOpen(target.entry)) {
      setOpenMap((m) => ({ ...(m ?? {}), [key]: true }));
    }
    // Give the opened body one frame to lay out, then land + flash.
    setTimeout(() => {
      const y = yByKey.current.get(key);
      if (y !== undefined) scrollToY(y);
      setFlashKey(key);
      flashAnim.setValue(1);
      Animated.timing(flashAnim, { toValue: 0, duration: 1600, useNativeDriver: false }).start(() =>
        setFlashKey(null),
      );
    }, 60);
  };

  const handleToggleKept = async (start: number, end: number, sourceHasHighlight: boolean) => {
    // v210: on a split piece (no record stored at the piece key yet) the
    // toggle flips the RESOLVED kept the reader sees — which may have
    // been inherited from the parent entry's record — and stores the
    // flip at the piece key, where the display merge lets it win.
    const key = entryKey(book, chapter, start, end);
    const next = marks[key]
      ? toggleKept(marks, book, chapter, start, end, sourceHasHighlight)
      : withMarks(marks, book, chapter, start, end, {
          kept: !(entryStatus.get(key)?.kept ?? sourceHasHighlight),
        });
    setMarks(next);
    await saveMarks(next);
  };
  const handleAddLine = async (
    start: number,
    end: number,
    kind: 'highlight' | 'thought' | 'note',
    text: string,
    author?: LineAuthor | null,
  ) => {
    const next = addKeeperLine(marks, book, chapter, start, end, kind, text, author ?? null);
    setMarks(next);
    await saveMarks(next);
  };
  // v214: bubble edits write through the line's STORAGE target (a
  // line displayed on a split piece may live on the parent entry's
  // record — see resolveLineStorage).
  const handleUpdateLine = async (target: LineStorageTarget, patch: { text?: string; author?: LineAuthor | null }) => {
    const next = updateKeeperLineAt(marks, book, chapter, target.start, target.end, target.field, target.index, patch);
    setMarks(next);
    await saveMarks(next);
  };
  const handleRemoveLine = async (target: LineStorageTarget) => {
    const next = removeKeeperLineAt(marks, book, chapter, target.start, target.end, target.field, target.index);
    setMarks(next);
    await saveMarks(next);
  };
  // v212: the span a tint write for a rendered entry lands on. In
  // Read-only the rendered span is a single verse, but its marks live
  // on the covering with-notes entry; in With-notes the rendered span
  // is the entry (or split piece) itself.
  const tintWriteSpan = (start: number, end: number): { start: number; end: number } => {
    if (!readOnly) return { start, end };
    const covering = notesFlat.find((nf) => start >= nf.entry.start && start <= nf.entry.end);
    return covering ? { start: covering.entry.start, end: covering.entry.end } : { start, end };
  };
  // v361: a tint chosen from the selection bar on a VERSE's words.
  // The write discipline is the v212 one, at phrase grain: resolve
  // the span's ranges against the DISPLAY map (split pieces carry
  // their partitions there), apply onto that list, write the result
  // to the covering entry's record (tintWriteSpan), then scrub the
  // range's overlaps off every OTHER record covering the verse, so
  // no resolution path can repaint what the bar just changed — and
  // no toggled-off range resurrects from a parent record.
  const handlePhraseTint = async (
    start: number,
    end: number,
    verse: number,
    range: { start: number; end: number },
    tint: TintColor,
  ) => {
    const span = tintWriteSpan(start, end);
    const resolved = resolvePhraseHighlights(displayMarks, book, chapter, span.start, span.end);
    const nextList = applyVersePhraseHighlight(resolved, { verse, start: range.start, end: range.end, tint });
    let next = withMarks(marks, book, chapter, span.start, span.end, { phraseHighlights: nextList });
    next = scrubPhraseHighlights(
      next,
      book,
      chapter,
      verse,
      range.start,
      range.end,
      entryKey(book, chapter, span.start, span.end),
    );
    setMarks(next);
    await saveMarks(next);
  };
  // v361: a tint chosen from the selection bar inside one of HIS
  // lines. The line's storage target IS the address — the write
  // lands on the record the line lives on, nowhere else, and the
  // render looks the ranges up through the same target.
  const handleLinePhraseTint = async (
    target: LineStorageTarget,
    range: { start: number; end: number },
    tint: TintColor,
  ) => {
    const rec = marksFor(marks, book, chapter, target.start, target.end);
    const nextList = applyLinePhraseHighlight(rec.lineHighlights, target, { ...range, tint });
    const next = withMarks(marks, book, chapter, target.start, target.end, { lineHighlights: nextList });
    setMarks(next);
    await saveMarks(next);
  };
  // v390: a tint chosen from the selection bar inside his
  // commentary prose — an entry block, the chapter opener, a
  // Previously paragraph. The line handler's discipline, at block
  // grain: the write lands on the record that hosts the block
  // (the parent entry's record for 'blocks', the CHAPTER_PROSE_
  // SPAN record for chapter prose), addressed by surface + index,
  // and the render reads the ranges back through the same address.
  const handleBlockPhraseTint = async (
    span: { start: number; end: number },
    surface: BlockSurface,
    index: number,
    range: { start: number; end: number },
    tint: TintColor,
  ) => {
    const rec = marksFor(marks, book, chapter, span.start, span.end);
    const nextList = applyBlockPhraseHighlight(rec.blockHighlights, { surface, index }, { ...range, tint });
    const next = withMarks(marks, book, chapter, span.start, span.end, { blockHighlights: nextList });
    setMarks(next);
    await saveMarks(next);
  };
  // v390: the selection bundle for a piece of CHAPTER prose (the
  // opener, Previously). Tint writes to the prose record; Bubble
  // and Note seat the verse-1 entry's composer (chapter prose has
  // no verse of its own — verse 1 is its head).
  const proseSelection = (surface: BlockSurface, index: number): BlockTextSelection => ({
    highlights: blockHighlightsFor(marks, book, chapter, CHAPTER_PROSE_SPAN, surface, index),
    onApplyTint: (range, tint) => handleBlockPhraseTint(CHAPTER_PROSE_SPAN, surface, index, range, tint),
    onBubble: () => requestProseSeat(true),
    onNote: () => requestProseSeat(false),
  });
  const requestProseSeat = (bubble: boolean) => {
    const host = sections
      .flatMap((s) => s.entries)
      .find((e) => e.start <= 1 && e.end >= 1);
    if (!host) return;
    setSeatRequest({
      entryKey: entryKey(book, chapter, host.start, host.end),
      verse: 1,
      bubble,
      nonce: Date.now(),
    });
  };
  // v405: EntryView is memoized — its callbacks ride ONE stable
  // actions object (below) whose methods forward through this ref
  // to the CURRENT render's handlers, so an entry's props change
  // only when its data does. The ref is re-pointed every render;
  // the actions object's identity never changes.
  const entryHandlersRef = useRef<EntryActions | null>(null);
  entryHandlersRef.current = {
    toggleOpen: (e) => toggleOpen(e),
    toggleKept: (e) => handleToggleKept(e.start, e.end, e.blocks.some((b) => b.kind === 'highlight')),
    addLine: (e, kind, text, author) => handleAddLine(e.start, e.end, kind, text, author),
    updateLine: (target, patch) => handleUpdateLine(target, patch),
    removeLine: (target) => handleRemoveLine(target),
    phraseTint: (e, verse, range, tint) => handlePhraseTint(e.start, e.end, verse, range, tint),
    linePhraseTint: (target, range, tint) => handleLinePhraseTint(target, range, tint),
    blockPhraseTint: (span, surface, index, range, tint) => handleBlockPhraseTint(span, surface, index, range, tint),
    bubbleToggle: (key, next) => setOpenBubblesKey(next && key ? key : null),
    clusterExtent: (e, bottom) => {
      const key = entryKey(book, chapter, e.start, e.end);
      if (bottom === null) seatExtentsRef.current.delete(key);
      else seatExtentsRef.current.set(key, bottom);
      ensureSeatVisible();
    },
    registerY: (e, sectionStart, y) => {
      yByKey.current.set(
        entryKey(book, chapter, e.start, e.end),
        (yByKey.current.get(`secwrap-${sectionStart}`) ?? 0) + y,
      );
    },
    verseSeatOpen: (e, yWithinEntry) => {
      const key = entryKey(book, chapter, e.start, e.end);
      const entryY = yByKey.current.get(key);
      if (entryY === undefined) return;
      const verseTop = entryY + yWithinEntry;
      const screenTop = verseTop - scrollYRef.current;
      const vh = viewHeight.current > 0 ? viewHeight.current : Dimensions.get('window').height;
      if (
        screenTop < headerHRef.current + CHAPTER_HEADER_LAND_GAP ||
        screenTop > vh - VERSE_COMPOSER_ROOM_PX
      ) {
        scrollToY(verseTop);
      }
    },
  };
  const entryActions = useMemo<EntryActions>(
    () => ({
      toggleOpen: (e) => entryHandlersRef.current?.toggleOpen(e),
      toggleKept: (e) => entryHandlersRef.current?.toggleKept(e),
      addLine: (e, kind, text, author) => entryHandlersRef.current?.addLine(e, kind, text, author),
      updateLine: (target, patch) => entryHandlersRef.current?.updateLine(target, patch),
      removeLine: (target) => entryHandlersRef.current?.removeLine(target),
      phraseTint: (e, verse, range, tint) => entryHandlersRef.current?.phraseTint(e, verse, range, tint),
      linePhraseTint: (target, range, tint) => entryHandlersRef.current?.linePhraseTint(target, range, tint),
      blockPhraseTint: (span, surface, index, range, tint) =>
        entryHandlersRef.current?.blockPhraseTint(span, surface, index, range, tint),
      bubbleToggle: (key, next) => entryHandlersRef.current?.bubbleToggle(key, next),
      clusterExtent: (e, bottom) => entryHandlersRef.current?.clusterExtent(e, bottom),
      registerY: (e, sectionStart, y) => entryHandlersRef.current?.registerY(e, sectionStart, y),
      verseSeatOpen: (e, yWithinEntry) => entryHandlersRef.current?.verseSeatOpen(e, yWithinEntry),
    }),
    [],
  );
  // v228 — the reader's ONLY mark control (his ruling): Mark as Read.
  // The notes-written state is set from the book grid's editor and
  // the studio, never here — a Complete button on the reading surface
  // is exactly where the two marks got confused.
  const handleMarkRead = async () => {
    if (!studyState) return;
    const result = await markChapterRead(studyState, book, chapter, undefined, studioImports);
    setStudyState(result.state);
  };
  const handleClearRead = async () => {
    if (!studyState) return;
    setStudyState(await unmarkChapterRead(studyState, book, chapter));
  };
  // v273: one toggle for the Stories end screen's Mark as Read —
  // the same two handlers above, chosen by the chapter's current
  // read mark. No second mark implementation lives in Stories.
  const handleToggleRead = async () => {
    if (readDate !== null) await handleClearRead();
    else await handleMarkRead();
  };
  // ─── v559→v565: per-SET read marking (his Dec 1 ask; his
  // Dec 3 refinement) ────────────────────────────────────────────
  // The check-off unit is the SET — one note grouping (entry).
  // Within a section (Hebrews 2 was his example) verse 1 stands
  // alone as one set and verses 2–4 together as the next; a tap
  // crosses off THAT set's verses, not the whole section's. The
  // doors land in the study store's pure model (applySetMark /
  // applySectionSetToggle), which also names the chapter
  // consequence: marking the last unmarked SET completes the
  // chapter through the SAME doors above (the Journal line,
  // header pill, tallies and queue follow for free), and
  // un-marking any set of a set-completed chapter clears the
  // chapter read through unmarkChapterRead — the Journal line
  // survives, per the v554 rule inside that door. Marking is
  // instant and still — no animation (his rule: record things
  // stay still).
  //
  // v564 REMOVED the v559 auto-mark: the reading position used
  // to mark each section as the scroll head passed it, and he
  // does not want that ("I don't like it automatically marking
  // the verses off after I pass the section"). Sets now mark
  // ONLY by hand. The scroll head still feeds the header's
  // "Ver. X–Y" meta and the progress thread — display only,
  // never a mark.
  //
  // v565 (his Dec 3 verdict on the v564 reader header bubble —
  // "I don't like it... Can we make the verse itself tappable
  // to cross off those verses?"): the header bubble is OUT. The
  // set's one reader door is its FIRST VERSE (his follow-up
  // ruling, same day: taps toggle only there — a tap landing
  // anywhere else in the text while he stops a scroll must
  // never silently check a set off; every later verse stays
  // inert, exactly as v367 left it). A brief set-start bubble
  // stood beside that verse in the first cut and came out the
  // same day — one doorstep is enough; the strike across the
  // set is the state display. The contents-list bubble (v561)
  // keeps its seat and its meaning at the section level: it
  // fills when every set in the section stands read, and
  // tapping it checks or unchecks the section's sets all at
  // once (its own handler below). One state under every door.
  //
  // The set ops run one at a time through a promise chain and
  // read the latest state from a ref, so two quick taps can
  // never save over each other. The refs are assigned during
  // render — the composerCloseRef discipline.
  const studyStateRef = useRef<StudyState | null>(null);
  studyStateRef.current = studyState;
  const sectionsRef = useRef(sections);
  sectionsRef.current = sections;
  const sectionOpsRef = useRef<Promise<void>>(Promise.resolve());
  const enqueueSectionOp = useCallback((op: () => Promise<void>) => {
    sectionOpsRef.current = sectionOpsRef.current.then(op, op);
  }, []);
  /** Run one computed set-mark result: the chapter door when
   * the model names one (its own save persists the set marks
   * with the chapter mark in one write), else a plain store
   * save. */
  const runSectionResult = async (result: SectionMarkResult) => {
    if (result.chapterDoor === 'mark') {
      const done = await markChapterRead(result.state, book, chapter, undefined, studioImports);
      studyStateRef.current = done.state;
      setStudyState(done.state);
    } else if (result.chapterDoor === 'clear') {
      const done = await unmarkChapterRead(result.state, book, chapter);
      studyStateRef.current = done;
      setStudyState(done);
    } else if (result.state !== studyStateRef.current) {
      await saveStudyState(result.state);
      studyStateRef.current = result.state;
      setStudyState(result.state);
    }
  };
  const sectionOpsRefLatest = useRef({ runSectionResult });
  sectionOpsRefLatest.current = { runSectionResult };
  /** The SET toggle door: a plain tap on the set's FIRST verse
   * in the reader (EntryView seats the tap observer on that
   * verse's block alone). EntryView hands up the entry that
   * OWNS the tapped verse (the v427 routing: a folded lead-in
   * verse belongs to its lead entry, every other verse to its
   * host entry). Stable across renders (refs only), so the
   * memoized EntryView never re-renders for this prop's sake. */
  const handleToggleSet = useCallback(
    (owner: { start: number; end: number }) => {
      enqueueSectionOp(async () => {
        const state = studyStateRef.current;
        if (!state) return;
        const marked = setReadDate(state, book, chapter, owner.start, owner.end) !== null;
        const allSets = sectionsRef.current.flatMap((s) => s.entries);
        const result = applySetMark(
          state,
          book,
          chapter,
          owner,
          !marked,
          allSets,
          formatDateLocal(new Date()),
        );
        await sectionOpsRefLatest.current.runSectionResult(result);
      });
    },
    [book, chapter, enqueueSectionOp],
  );
  /** The SECTION toggle door: the bubble beside the section's
   * title in the contents list (the rest of that row still
   * jumps). It checks or unchecks every set in the section at
   * once, against the same state the set doors write. */
  const handleToggleSection = (section: { start: number; end: number }) => {
    enqueueSectionOp(async () => {
      const state = studyStateRef.current;
      if (!state) return;
      const full = sectionsRef.current.find((s) => s.start === section.start && s.end === section.end);
      if (!full) return;
      const allSets = sectionsRef.current.flatMap((s) => s.entries);
      const result = applySectionSetToggle(
        state,
        book,
        chapter,
        full.entries,
        allSets,
        formatDateLocal(new Date()),
      );
      await sectionOpsRefLatest.current.runSectionResult(result);
    });
  };
  // v565 migration: this chapter's legacy SECTION marks
  // (v559–v564) expand into the set track the first time the
  // chapter opens with its entries known — every entry inside
  // a marked section's range takes the mark (he read them;
  // that is what his mark meant), and the legacy keys retire.
  // Runs against the With-notes entries (his note groupings —
  // the sets his marks were made among), whatever mode the
  // reader is showing. The model returns the same state by
  // reference once there is nothing left to expand, so this
  // settles after one pass.
  useEffect(() => {
    if (!studyState || !versesLoaded) return;
    const entries = notesSections.flatMap((s) => s.entries);
    const next = expandSectionReadsToEntries(studyState, book, chapter, entries);
    if (next === studyState) return;
    studyStateRef.current = next;
    setStudyState(next);
    void saveStudyState(next);
  }, [studyState, notesSections, versesLoaded, book, chapter]);
  // v404: the chapter as a PDF (his pick, Nov 1 — Concept 1, "The
  // Chapter Page, Printed"). The export gathers THIS page's own
  // resolved model — the studio-resolved chapter data, the stored
  // marks, the People and profile already loaded for the bubble
  // layer — and runs the one shared gather+generate+share path;
  // the book screen's chapter panel runs the same path from its
  // own load. A failure speaks once and leaves the page untouched.
  const [pdfBusy, setPdfBusy] = useState(false);
  const handleExportPdf = async () => {
    if (pdfBusy) return;
    setPdfBusy(true);
    try {
      const vs = verses.length ? verses : await loadChapterVerses(book, chapter).catch(() => verses);
      const data = assembleChapterPdfData({
        book,
        chapter,
        chapterData,
        marks,
        verses: vs,
        people,
        profile,
      });
      await shareChapterPdf({
        data,
        theme: pdfThemeFromSeed(seedPalette.rasp),
        authorName: profile.name || 'Jonathan Roberts',
      });
    } catch {
      Alert.alert('Could not make the PDF', 'Something went wrong building this chapter’s PDF. Please try again.');
    } finally {
      setPdfBusy(false);
    }
  };
  const allComplete =
    studyState !== null &&
    totalChapters > 0 &&
    Array.from({ length: totalChapters }, (_, i) => i + 1).every(
      (c) => chapterStatus(studyState, book, c) === 'complete',
    );
  // v206: the strip's state words come from the app alone — the v205
  // strings that credited "the database" are gone with the seed.
  const stripText =
    status === 'complete'
      ? `Chapter ${chapter} — notes finished${allComplete ? `; all ${totalChapters} chapters of ${book} are Complete.` : '.'}`
      : status === 'in-progress'
        ? `Chapter ${chapter} — notes in progress.`
        : status === 'write'
          ? `Chapter ${chapter} — on the Next list, waiting to be written.`
          : status === 'restudy'
            ? `Chapter ${chapter} — on the Current list, waiting to be re-studied.`
            : status === 'edit'
              ? `Chapter ${chapter} — notes finished, marked for editing.`
              : status === 'not-started'
              ? `Chapter ${chapter} — marked not started yet.`
              : `Chapter ${chapter} — no notes state recorded yet. It is set from the book grid, not here.`;

  const content = stories ? (
    <StoriesView
      book={book}
      display={book}
      chapter={chapter}
      chapterData={chapterData}
      sections={storySections}
      verses={verses}
      marks={storySplit.marks}
      palette={palette}
      people={people}
      profile={profile}
      onToggleKept={handleToggleKept}
      possessive={labels?.possessive ?? 'Your'}
      possessiveLower={labels?.possessiveLower ?? 'your'}
      bottomInset={props.tabBarHeight}
      devotional={devotional}
      onListenDevotional={props.onListen}
      onExit={() => setStories(false)}
      onNextChapter={chapter < totalChapters ? () => props.onNavigateChapter(chapter + 1) : null}
      readDate={readDate}
      onToggleRead={studyState ? handleToggleRead : null}
    />
  ) : (
    <View
      style={[{ flex: 1, backgroundColor: palette.paper }, palette.screenDress]}
      onTouchStart={(e) => {
        // v535: a touch beginning anywhere else on the page
        // folds the Devotional door's morph back. The door
        // stamps its own touches (the same event's timestamp),
        // so its segments never trip this; the ref keeps a
        // resting page from re-rendering on every touch.
        if (
          devotionalMorphedRef.current &&
          e.nativeEvent.timestamp !== devotionalTouchStampRef.current
        ) {
          setDevotionalFoldSignal((n) => n + 1);
        }
      }}
    >
      {/* ── topwrap ── v251: a measured overlay (styles.topwrap is
          absolute); it reports its true height here, and the
          ScrollView below opens its content with a spacer of
          exactly that height — the hero can never slide under it. */}
      <View
        style={[styles.topwrap, { backgroundColor: palette.paper, borderBottomColor: palette.line }]}
        onLayout={(e) => {
          const h = e.nativeEvent.layout.height;
          if (Math.abs(h - headerHRef.current) > 0.5) {
            headerHRef.current = h;
            setHeaderH(h);
          }
        }}
      >
        <View style={[styles.topbar, { paddingTop: topInset + 8 }]}>
          <Pressable onPress={props.onBack} hitSlop={10} style={styles.topBtn}>
            <MaterialIcons name="arrow-back" size={21} color={palette.ink} />
          </Pressable>
          <Text style={[styles.topTitle, { color: palette.ink }]} numberOfLines={1}>
            {book} · {chapterLabel(chapter)}
          </Text>
          {/* v477 (Concept 1, "One bar, one card, one row"): the
              bar carries plain icon buttons only — no filled
              containers. The kept count and the verse grid move
              down to the verse row; the v404 PDF door moves into
              the overflow menu below. The v313 read pill stays
              where it was: a passive status chip, not one of the
              bar's action buttons. */}
          {readDate ? (
            <View
              testID="chapter-header-read-pill"
              style={[styles.keptPill, { backgroundColor: palette.raspDeep }]}
              accessibilityLabel={`Chapter read ${formatReadDate(readDate)}`}
            >
              <MaterialIcons name="bookmark" size={14} color="#FFFFFF" />
              <Text style={[styles.keptPillText, { color: '#FFFFFF' }]}>Read</Text>
            </View>
          ) : null}
          <Pressable
            onPress={() => setSheet('search')}
            hitSlop={8}
            style={styles.topIconBtn}
            accessibilityLabel="Search this chapter"
          >
            <MaterialIcons name="search" size={21} color={palette.ink} />
          </Pressable>
          <Pressable
            onPress={() => setMenuOpen(true)}
            hitSlop={8}
            style={styles.topIconBtn}
            accessibilityLabel="More actions"
          >
            <MaterialIcons name="more-vert" size={21} color={palette.ink} />
          </Pressable>
        </View>
        {/* v477 (Concept 1): the mode control stands on its OWN
            row now — the same segmented pill, stretched across
            the row, wired to chooseReadMode exactly as before.
            (v304 had it sharing the range's row; the Concept 1
            drawing gives each its own line.) */}
        <View style={styles.segRow}>
          <View style={[styles.modeSeg, { borderColor: palette.line }]}>
            <Pressable
              style={[styles.modeBtn, styles.modeBtnGrow, !readOnly ? { backgroundColor: palette.band } : null]}
              onPress={() => chooseReadMode(false)}
            >
              <Text style={[styles.modeBtnText, { color: !readOnly ? palette.raspDeep : palette.inkSoft }]}>With notes</Text>
            </Pressable>
            <Pressable
              style={[styles.modeBtn, styles.modeBtnGrow, readOnly ? { backgroundColor: palette.band } : null]}
              onPress={() => chooseReadMode(true)}
            >
              <Text style={[styles.modeBtnText, { color: readOnly ? palette.raspDeep : palette.inkSoft }]}>Read only</Text>
            </Pressable>
          </View>
        </View>
        {/* v477: the verse row — the scroll range label keeps the
            left; the two quiet text buttons the top bar gave up
            sit at its right: Verses (the old grid button's sheet,
            the floating Verses pill's replacement) and the kept
            count (display-only, as the old pill was). */}
        <View style={styles.metaRow}>
          <ScrollHeadLabel
            palette={palette}
            verseCount={verseCount}
            fallbackEnd={sections[0]?.end}
            subscribe={subscribeScrollStats}
            getSnapshot={getScrollStats}
          />
          <Pressable
            onPress={() => setSheet('verses')}
            hitSlop={8}
            style={styles.verseAct}
            accessibilityLabel="Verse index"
          >
            <MaterialIcons name="grid-view" size={16} color={palette.raspDeep} />
            <Text style={[styles.verseActText, { color: palette.raspDeep }]}>Verses</Text>
          </Pressable>
          <View style={styles.verseAct} accessibilityLabel={`${keptTotal} verses kept`}>
            <MaterialIcons name="favorite" size={15} color={palette.rasp} />
            <Text style={[styles.verseActText, { color: palette.inkSoft }]}>{keptTotal} kept</Text>
          </View>
          {/* v559: the meta row's Read pill (the approved drawing's
              small book-colour pill) — present only while at least
              one section stands marked. It reports the section
              track; the chapter's own Read pill lives in the header
              above and is untouched. */}
          {markedCount > 0 ? (
            <View
              testID="chapter-section-read-pill"
              style={[styles.secReadPill, { backgroundColor: palette.rasp }]}
              accessibilityLabel={`${markedCount} of ${sections.length} sections read`}
            >
              <MaterialIcons name="check" size={11} color="#FFFFFF" />
              <Text style={styles.secReadPillText}>Read</Text>
            </View>
          ) : null}
        </View>
        {/* v304: the progress thread — the card's scroll-fraction
            fill on a 4px line spanning the header's bottom edge.
            v405: it subscribes to the scroll-stats store; the page
            itself never re-renders for scroll. */}
        <ScrollProgressThread palette={palette} subscribe={subscribeScrollStats} getSnapshot={getScrollStats} />
      </View>

      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={styles.page}
        // v249 (his ruling, 2026-10-25 15:17): the page scrolls
        // while a bubble thread is open — the v244 lock is gone.
        // The bubble layer rides in this content's own coordinates,
        // anchored to its entry, so it travels with the chapter and
        // stays on its verses; the blur strips over-cover so the
        // greyout and tap-to-close survive the travel, and the
        // thread's own region still scrolls internally when a
        // conversation is tall.
        onScroll={(e) => {
          const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
          viewHeight.current = layoutMeasurement.height;
          contentHeight.current = contentSize.height;
          scrollYRef.current = contentOffset.y;
          const max = contentSize.height - layoutMeasurement.height;
          // v403: progress commits only when it has moved a
          // visible step (or lands exactly on an end) — the 0.2%
          // quantization. v405: the commit goes to the SCROLL-
          // STATS STORE, not page state, so the chapter tree
          // never re-renders for scroll; only the header's two
          // subscribers (thread + range label) repaint.
          const nextProgress = max > 0 ? Math.min(1, contentOffset.y / max) : 0;
          let next = scrollStats.value;
          if (
            Math.abs(nextProgress - progressRef.current) >= 0.002 ||
            nextProgress === 0 ||
            nextProgress === 1
          ) {
            progressRef.current = nextProgress;
            next = { ...next, progress: nextProgress };
          }
          // v250: the section at the scroll head, from the measured
          // section positions — the last section whose top has
          // scrolled up to the header line. v251: the header line is
          // the header's MEASURED bottom edge (this was a hard-coded
          // +190 that no longer matched the real header).
          let headEnd: number | null = null;
          sections.forEach((s) => {
            const y = yByKey.current.get(`secwrap-${s.start}`);
            if (y !== undefined && y <= contentOffset.y + headerHRef.current) {
              headEnd = s.end;
            }
          });
          if (headEnd !== next.headEnd) next = { ...next, headEnd };
          if (next !== scrollStats.value) {
            scrollStats.value = next;
            for (const cb of scrollStats.listeners) cb();
          }
          // v564: NOTHING else rides this head tracking. The v559
          // auto-mark — sections marking themselves as the head
          // passed them — is removed at his word (Dec 3): the head
          // and the progress are display only (the meta label and
          // the thread above), and a section marks only when he
          // taps its bubble by hand.
        }}
        scrollEventThrottle={32}
        // v405: NO scroll lock, ever — native selection and the
        // ScrollView divide touches the platform way (the v361 /
        // v381 selection scroll lock is deleted with its engine).
      >
        {/* v251: the measured header spacer — the content's first
            box is exactly the overlay header's measured height, so
            at rest the status strip and the doorway hero begin
            below the header's bottom edge BY CONSTRUCTION (the
            Schedule tab's spacer pattern). Nothing is allowed to
            render above this line. */}
        <View pointerEvents="none" style={{ height: headerH }} />
        {/* ── slim status strip — v228: passive display only. The
            notes chip and words describe the notes-written track;
            the read mark rides beside them when present. Nothing on
            this strip changes a state any more — the Queue link only
            navigates. v234: the strip's two marks wear the same two
            family labels as the book panel — COMMENTARY for the
            notes-written line, STUDY for the read line — so the two
            tracks never blur into one another here either.
            v477 (Concept 1): on a RESTUDY chapter the strip stands
            down — the ReStudy surface card below is the same status
            said once, with its doors; the strip + card pair was the
            duplication in his screenshot. The card's own render
            condition (status === 'restudy') gates this, so the two
            can never disagree. Every other state keeps the strip:
            it is their only status surface. ── */}
        {status !== 'restudy' ? (
        <View style={[styles.strip, { backgroundColor: palette.raspTint }, palette.cardDress]}>
          <View style={styles.stripMain}>
            {display?.headline === 'read' ? (
              <View style={styles.stripLine}>
                <Text style={[styles.stripLabel, { color: palette.inkSoft }]}>Study</Text>
                <ReadChip palette={palette} />
                <Text style={[styles.stripText, { color: palette.ink }]}>
                  {/* v329: headline 'read' now implies a real read
                      mark, so the date always stands here. The v233
                      fallback sentence ("a Complete here counts as
                      Read") is retired — Complete counts as Written. */}
                  {readDate
                    ? `Chapter ${chapter} — read ${formatReadDate(readDate)}. No notes for this chapter — reading is the whole mark.`
                    : `Chapter ${chapter} — read. No notes for this chapter — reading is the whole mark.`}
                </Text>
              </View>
            ) : (
              <>
                <View style={styles.stripLine}>
                  <Text style={[styles.stripLabel, { color: palette.inkSoft }]}>Commentary</Text>
                  <StatusChip status={status} palette={palette} />
                  <Text style={[styles.stripText, { color: palette.ink }]}>{stripText}</Text>
                </View>
                {readDate ? (
                  <View style={styles.stripLine}>
                    <Text style={[styles.stripLabel, { color: palette.inkSoft }]}>Study</Text>
                    <Text style={[styles.stripText, { color: palette.inkSoft, fontWeight: '700' }]}>{`✓ Read ${formatReadDate(readDate)}`}</Text>
                  </View>
                ) : null}
              </>
            )}
          </View>
          <Pressable onPress={props.onOpenQueue} hitSlop={8}>
            <Text style={[styles.stripLink, { color: palette.raspDeep }]}>Queue ›</Text>
          </Pressable>
        </View>
        ) : null}

        {/* ── cover ── */}
        <View style={styles.cover}>
          <Text style={[styles.kicker, { color: palette.rasp }]}>{readOnly || !chapterData ? 'King James Version' : 'Commentary'}</Text>
          <Text style={[styles.coverH, { color: palette.ink }]}>{chapterLabel(chapter)}</Text>
          <Text style={[styles.coverBook, { color: palette.inkSoft }]}>{getBookData(book)?.display ?? book}</Text>
          <Ornament palette={palette} />
          <Text style={[styles.coverNote, { color: palette.inkSoft }]}>
            {readOnly || !chapterData
              ? 'The chapter itself, read straight through — marking tools and the index work here too.'
              : 'Every verse, with your notes exactly as written — tap a verse to open your words.'}
          </Text>
        </View>

        {/* ── v507: the Ten Stops route strip — the picked blend's
            Tour Route, seated under the cover where the drawing
            puts it (title, then the route, then the reading).
            Only a toured book renders it; its dots are doors to
            the tour at each stop (handleStopDoor). ── */}
        {tenStops ? (
          <TenStopsRouteStrip
            entry={tenStops}
            chapter={chapter}
            palette={palette}
            onStopPress={handleStopDoor}
          />
        ) : null}

        {/* ── ReStudy surface card ── */}
        {status === 'restudy' ? (
          <View style={[styles.surfCard, { backgroundColor: palette.paper2 }, palette.cardDress]}>
            <View style={styles.surfHead}>
              <StatusChip status="restudy" palette={palette} />
              <Text style={[styles.surfTitle, { color: palette.ink }]}>Due another read</Text>
            </View>
            <Text style={[styles.surfBody, { color: palette.inkSoft }]}>
              This chapter sits in your Current list — notes finished, waiting for a second pass on the same ground.
            </Text>
            <View style={styles.surfBtns}>
              <Pressable
                style={[styles.surfBtn, styles.surfBtnPrimary, { backgroundColor: palette.rasp }, palette.btnDress]}
                onPress={props.onOpenQueue}
              >
                <Text style={styles.surfBtnPrimaryText}>Open in Queue</Text>
              </Pressable>
              <Pressable style={[styles.surfBtn, { borderColor: palette.lineDark }, palette.btnDress]} onPress={() => scrollToY(0)}>
                <Text style={{ color: palette.ink, fontWeight: '700', fontSize: 13 }}>Read Chapter</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {/* ── Stories doorway ── */}
        {/* v313: the drawing's doorway — the doors themselves, no
            explanatory paragraph above or below them (his standing
            no-captions rule; the drawing shows the two pills alone).
            Both doors wear the drawing's secondary-container dress.
            v477 (Concept 1): ONE even row of three tonal buttons at
            equal widths — Stories (its label shortens per the
            drawing), Devotional (primary-container tonal now, not
            the solid fill; still registry-conditional), Contents.
            The wrap that scattered Contents onto its own centred
            line is gone. Handlers untouched. */}
        <View style={styles.doorway}>
          <View style={styles.doorBtns}>
            <Pressable
              style={[styles.doorBtn, { backgroundColor: palette.band }]}
              onPress={() => {
                setOpenBubblesKey(null);
                setStories(true);
              }}
            >
              <MaterialIcons name="list" size={18} color={palette.raspDeep} />
              <Text style={[styles.doorBtnText, { color: palette.raspDeep }]}>Stories</Text>
            </Pressable>
            {/* v293: the Devotional door — right beside Stories at the
                chapter's top, and ONLY when the devotional registry
                carries this chapter (purely registry-driven).
                v535: the door is its own part now
                (components/devotional-door.tsx) — same pill, same
                dress, same tap; it also carries the pill morph:
                hold it while the chapter is on this phone and it
                stretches into the Remove / Keep question. */}
            {props.onListen && devotional ? (
              <DevotionalDoor
                devotional={devotional}
                palette={palette}
                onListen={props.onListen}
                foldSignal={devotionalFoldSignal}
                onMorphChange={handleDevotionalMorphChange}
                touchStampRef={devotionalTouchStampRef}
              />
            ) : null}
            <Pressable
              style={[styles.doorBtn, { backgroundColor: palette.band }]}
              onPress={() => {
                const y = yByKey.current.get('contents');
                if (y !== undefined) scrollToY(y);
              }}
            >
              <MaterialIcons name="menu-book" size={18} color={palette.raspDeep} />
              <Text style={[styles.doorBtnText, { color: palette.raspDeep }]}>Contents</Text>
            </Pressable>
          </View>
        </View>

        {/* ── Previously ── */}
        {!readOnly && chapterData?.previously?.length ? (
          <View style={styles.block}>
            <Text style={[styles.label, { color: palette.inkFaint }]}>Previously</Text>
            {chapterData.previously.map((p, i) => (
              <View key={i} style={styles.paraGap}>
                <NativeSelectableText
                  text={stripFmtText(p)}
                  fmtRanges={fmtStyleRanges(p)}
                  palette={palette}
                  textStyle={[styles.bodyWords, { color: palette.ink }]}
                  {...proseSelection('previously', i)}
                />
              </View>
            ))}
          </View>
        ) : null}

        {/* ── Chapter opener (v311: the drawing's opener — his face
            and name, the plain CHAPTER OPENER word at the right, no
            badge chip, no drop cap; his words flow full width) ── */}
        {!readOnly && chapterData?.intro.length ? (
          <View style={styles.block}>
            <View style={styles.openerHead}>
              <AuthorFace author={resolveBubbleAuthor(null, people, profile)} size={30} palette={palette} />
              <Text style={[styles.openerName, { color: palette.ink }]} numberOfLines={1}>
                {resolveBubbleAuthor(null, people, profile).name}
              </Text>
              <Text style={[styles.openerTag, { color: palette.inkSoft }]}>Chapter opener</Text>
            </View>
            {chapterData.intro.map((b, i) =>
              b.kind === 'para' ? (
                <View key={i} style={styles.paraGap}>
                  <NativeSelectableText
                    text={stripFmtText(b.text)}
                    fmtRanges={fmtStyleRanges(b.text)}
                    palette={palette}
                    textStyle={[styles.openerWords, { color: palette.ink }]}
                    {...proseSelection('intro', i)}
                  />
                </View>
              ) : (
                <BlockView
                  key={i}
                  block={b}
                  palette={palette}
                  selection={proseSelection('intro', i)}
                  firstPara={!chapterData.intro.slice(0, i).some((x) => x.kind === 'para')}
                />
              ),
            )}
          </View>
        ) : null}

        {/* ── Outline (his recorded chapter outline, where the source has one) ── */}
        {!readOnly && chapterData?.outline.length ? (
          <View style={styles.block}>
            <Text style={[styles.label, { color: palette.inkFaint }]}>Outline</Text>
            {chapterData.outline.map((o, i) => {
              const startNum = parseInt(o.range.match(/\d+/)?.[0] ?? '', 10);
              return (
                <Pressable
                  key={i}
                  style={styles.tocRow}
                  onPress={() => {
                    if (!Number.isNaN(startNum)) landOnVerse(startNum);
                  }}
                >
                  <Text style={[styles.tocNum, { color: palette.rasp }]}>{i + 1}</Text>
                  <Text style={[styles.tocTitle, { color: palette.ink }]}>{o.title}</Text>
                  <View style={[styles.leader, { borderBottomColor: palette.lineDark }]} />
                  <Text style={[styles.tocRange, { color: palette.inkSoft }]}>{o.range}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {/* ── Contents ── */}
        {!readOnly ? (
        <View
          style={styles.block}
          onLayout={(e) => yByKey.current.set('contents', e.nativeEvent.layout.y)}
        >
          <View style={styles.contentsHead}>
            <Text style={[styles.label, { color: palette.inkFaint }]}>Contents</Text>
            <Text style={[styles.tocNote, { color: palette.inkFaint }]}>Tap a line to jump ↓</Text>
          </View>
          {/* v559: the quiet count at the head of the list (the
              approved drawing's "n of N sections"). */}
          {sections.length > 0 ? (
            <Text testID="chapter-section-count" style={[styles.secCount, { color: palette.inkSoft }]}>
              {`${markedCount} of ${sections.length} sections`}
            </Text>
          ) : null}
          {sections.map((s, i) => {
            // v559: a marked section wears the check-off dress —
            // the title takes the Schedule check-off dress
            // (line-through, colour dropped to the muted tone,
            // weight unchanged), and a faint book-colour wash lies
            // across the row. The rest of the row still jumps, as
            // it always did.
            // v561: the toggle door is a little bubble check box
            // beside the title cluster (his words) with the number
            // standing beside it — an empty ring in the book colour
            // while unread, the filled check disc once read — and
            // the pressable covering bubble + number carries a
            // generous hit slop, so the door is a real fingertip
            // target (v559 made the bare number alone the door,
            // and it was too small to hit).
            // v565: "marked" here is the section AGGREGATE — the
            // bubble fills when every SET inside the section
            // stands read, and the tap checks or unchecks all of
            // the section's sets at once (handleToggleSection).
            const marked = studyState
              ? sectionFullyMarked(studyState, book, chapter, s.entries)
              : false;
            return (
            <View
              key={s.start}
              style={[
                styles.tocRow,
                styles.tocRowPad,
                marked ? { backgroundColor: hexToRgba(palette.rasp, 0.1), borderRadius: 12 } : null,
              ]}
            >
              <Pressable
                testID={`toc-section-toggle-${s.start}-${s.end}`}
                style={styles.tocToggle}
                hitSlop={{ top: 12, bottom: 12, left: 4, right: 4 }}
                onPress={() => handleToggleSection({ start: s.start, end: s.end })}
                accessibilityLabel={
                  marked
                    ? `Section ${i + 1} read — tap to unmark`
                    : `Mark section ${i + 1} as read`
                }
              >
                {marked ? (
                  <View style={[styles.tocCheckDisc, { backgroundColor: palette.rasp }]}>
                    <MaterialIcons name="check" size={12} color="#FFFFFF" />
                  </View>
                ) : (
                  <View style={[styles.tocBubble, { borderColor: palette.rasp }]} />
                )}
                <Text style={[styles.tocNum, { color: palette.rasp }]}>{i + 1}</Text>
              </Pressable>
              <Pressable
                style={styles.tocJump}
                onPress={() => {
                  const y = yByKey.current.get(`secwrap-${s.start}`);
                  if (y !== undefined) scrollToY(y);
                }}
              >
                <Text
                  style={[
                    styles.tocTitle,
                    {
                      color: marked ? palette.inkSoft : palette.ink,
                      textDecorationLine: marked ? 'line-through' : 'none',
                    },
                  ]}
                >
                  {s.title ?? rangeLabel(s.start, s.end)}
                </Text>
                <View style={[styles.leader, { borderBottomColor: palette.lineDark }]} />
                <Text style={[styles.tocRange, { color: palette.inkSoft }]}>{rangeLabel(s.start, s.end)}</Text>
              </Pressable>
            </View>
            );
          })}
        </View>
        ) : null}

        {/* ── Sections + entries ── */}
        {foldedSections.map(({ section, folded }, sIdx) => {
          // v250: every section is a tonal CARD in its own derived
          // hue — the family cycles by section index, and the tone
          // rides into the band and every entry inside it.
          const tone = sectionTones[sIdx];
          return (
          <View
            key={section.start}
            style={[
              styles.sectionCard,
              readOnly
                ? { backgroundColor: palette.paper2, borderWidth: 1, borderColor: palette.line }
                : { backgroundColor: tone.bg },
            ]}
            onLayout={(e) => yByKey.current.set(`secwrap-${section.start}`, e.nativeEvent.layout.y)}
          >
            <SectionBand start={section.start} end={section.end} title={section.title} palette={palette} tone={tone}
              sectionRead={
                studyState
                  ? sectionFullyMarked(studyState, book, chapter, section.entries)
                  : false
              }
            />
            {folded.map(({ entry, printFrom }) => {
              // v405: the whole chapter mounts in one commit (no
              // v403 slicing gate) and every entry renders through
              // the memoized EntryView with pre-resolved data +
              // the one stable actions object.
              const key = entryKey(book, chapter, entry.start, entry.end);
              const derived = entryDerived.get(key);
              if (!derived) return null;
              // v214: the bubble piece riding on this rendered entry —
              // in With-notes the entry IS the piece; in Read-only the
              // piece whose span starts at this verse anchors here.
              const piece = readOnly
                ? bubbleByStart.get(entry.start)
                : bubblePieces.get(entryKey(book, chapter, entry.start, entry.end));
              const pieceKey = piece ? entryKey(book, chapter, piece.start, piece.end) : null;
              const entryY = yByKey.current.get(entryKey(book, chapter, entry.start, entry.end));
              // v507: this row's margin-marker seat, if the
              // chapter's stop passage touches it.
              const stopSeat = stopRoles.get(key);
              return (
              <EntryView
                key={entry.start}
                entry={entry}
                printFrom={printFrom}
                markedSets={markedSetKeys}
                stopMark={stopSeat?.mark ?? null}
                stopMarkRole={stopSeat?.role}
                onStopMarkPress={handleStopDoor}
                book={book}
                chapter={chapter}
                verseText={verseText}
                marksEntry={derived.marksEntry}
                entryTint={derived.entryTint}
                verseTints={derived.verseTints}
                phraseHighlights={derived.phraseHighlights}
                marksMap={marks}
                kept={entryStatus.get(entryKey(book, chapter, entry.start, entry.end))?.kept ?? false}
                open={isOpen(entry)}
                flash={flashKey === entryKey(book, chapter, entry.start, entry.end)}
                flashAnim={flashAnim}
                palette={palette}
                tone={tone}
                bubblePiece={piece}
                people={people}
                profile={profile}
                bubbleOpen={pieceKey !== null && openBubblesKey === pieceKey}
                bloom={bloom}
                viewportHeight={viewHeight.current > 0 ? viewHeight.current : Dimensions.get('window').height}
                topChrome={headerH}
                bottomReserve={112}
                entryScreenTop={entryY !== undefined ? entryY - scrollYRef.current : null}
                sectionStart={section.start}
                onToggleSet={handleToggleSet}
                blockSpan={derived.blockSpan}
                seatRequest={seatRequest}
                actions={entryActions}
                topAuthorIds={topAuthorIds}
                lead={leadBundles.get(key)}
                leadBubbleOpenKey={leadBundles.has(key) ? openBubblesKey : undefined}
              />
              );
            })}
          </View>
          );
        })}

        {!versesLoaded ? (
          <Text style={[styles.loading, { color: palette.inkSoft }]}>Loading the chapter…</Text>
        ) : null}

        <Text style={[styles.footNote, { color: palette.inkFaint }]}>
          {chapter >= totalChapters
            ? `End of ${book} — the index and search work on every chapter.`
            : `End of ${book} ${chapter} — the next chapter's outline sits at the top of its own page.`}
        </Text>

        {/* v228 — the foot carries the READ mark only (his ruling:
            the reader is for reading; the v222 complete-button that
            stood here is gone, with every other notes-state control
            on this surface — the notes-written state is set from the
            book grid's editor and the studio). Unread shows the
            button; read shows its date with an undo, mirroring the
            old line's honesty pattern. */}
        {studyState !== null && readDate === null ? (
          <Pressable
            style={[styles.markReadBtn, { backgroundColor: palette.readPill }, palette.btnDress]}
            accessibilityLabel={`Mark ${book} ${chapter} as read`}
            onPress={handleMarkRead}
          >
            <Text style={[styles.markReadText, { color: palette.readPillInk }]}>Mark as Read</Text>
            {/* v250: the mockup's gold chip — the reward made visible
                on the button that earns it (+25 XP is the reader's
                real reward for a chapter read, rewards.ts). */}
            <View style={[styles.xpChip, { backgroundColor: palette.xpGold }]}>
              <Text style={[styles.xpChipText, { color: palette.xpGoldInk }]}>+25 XP</Text>
            </View>
          </Pressable>
        ) : null}
        {studyState !== null && readDate !== null ? (
          <View style={styles.footRead}>
            {/* v313: the done state is the drawing's foot pill —
                secondary-container dress, bookmark + "Read · {date}"
                as one quiet confirmation, clear kept beneath it. */}
            <View style={[styles.footReadPill, { backgroundColor: palette.band }]}>
              <MaterialIcons name="bookmark" size={16} color={palette.raspDeep} />
              <Text style={[styles.footReadLine, { color: palette.raspDeep }]}>Read · {formatReadDate(readDate)}</Text>
            </View>
            <Pressable onPress={handleClearRead} hitSlop={8} accessibilityLabel={`Clear the read mark for ${book} ${chapter}`}>
              <Text style={[styles.footReadSub, { color: palette.inkFaint, textDecorationLine: 'underline' }]}>
                Clear the read mark
              </Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.chapterNav}>
          <Pressable
            style={[styles.navBtn, { borderColor: palette.lineDark, backgroundColor: palette.paper2 }, palette.btnDress, chapter <= 1 ? styles.navOff : null]}
            disabled={chapter <= 1}
            onPress={() => props.onNavigateChapter(chapter - 1)}
          >
            <Text style={{ color: palette.ink, fontWeight: '700', fontSize: 13.5 }}>‹ {chapterLabel(chapter - 1)}</Text>
          </Pressable>
          <Pressable
            style={[styles.navBtn, { borderColor: palette.lineDark, backgroundColor: palette.paper2 }, palette.btnDress, chapter >= totalChapters ? styles.navOff : null]}
            disabled={chapter >= totalChapters}
            onPress={() => props.onNavigateChapter(chapter + 1)}
          >
            <Text style={{ color: palette.ink, fontWeight: '700', fontSize: 13.5 }}>{chapterLabel(chapter + 1)} ›</Text>
          </Pressable>
        </View>
        {/* v259: the foot clears the tab bar riding over the
            reader (its occupied height + breathing room), never
            less than the old FAB-clearing 96. v361: while a
            composer's seat needs more room than the chapter's own
            scroll range has, the spacer grows to lend it (the seat
            check above spends it) and shrinks back on close. */}
        <View style={{ height: Math.max(96, (props.tabBarHeight ?? 0) + 24, seatSpacer) }} />
      </ScrollView>

      {/* ── v342: NO top fade on the reader — the fade belongs
          on main tab screens and headerless scrollers only (his
          Oct 29 scope ruling); the chapter page has a definite
          header, so the topwrap's solid paper fill (removed in
          v334 for the fade) is restored above: the header stands
          solid and the verses end at its edge, as they did
          before v334. ── */}

      {/* ── v477: the floating Verses FAB is GONE (Concept 1) —
          its sheet now opens from the verse row's Verses text
          button in the header, the same setSheet('verses') call. */}

      <IndexSheet
        visible={sheet !== null}
        focusSearch={sheet === 'search'}
        book={book}
        chapter={chapter}
        sections={sections}
        verses={verses}
        entryStatus={entryStatus}
        userCategories={userCategories}
        palette={palette}
        onClose={() => setSheet(null)}
        onLand={landOnVerse}
      />

      {/* ── v477: the top bar's overflow menu — anchored under the
          ⋮ button, one item: the chapter PDF (the v404 door, moved
          out of the bar; handleExportPdf itself untouched). The
          scrim closes it; choosing the item closes it first. ── */}
      {menuOpen ? (
        <>
          <Pressable style={styles.menuScrim} onPress={() => setMenuOpen(false)} accessibilityLabel="Close menu" />
          <View style={[styles.menuCard, { backgroundColor: palette.paper2, borderColor: palette.line, top: topInset + 56 }]}>
            <Pressable
              style={styles.menuItem}
              disabled={pdfBusy}
              onPress={() => {
                setMenuOpen(false);
                handleExportPdf();
              }}
              accessibilityLabel={`Export ${book} chapter ${chapter} as a PDF`}
            >
              <MaterialIcons name="picture-as-pdf" size={18} color={palette.raspDeep} />
              <Text style={[styles.menuItemText, { color: palette.ink, opacity: pdfBusy ? 0.55 : 1 }]}>
                {pdfBusy ? 'Building PDF…' : 'Chapter PDF'}
              </Text>
            </Pressable>
          </View>
        </>
      ) : null}

    </View>
  );

  // v246: screenRoot — a whole screen's paint is never gated on
  // the settle's fade (see components/paper-motion.tsx).
  if (skin === 'paper') return <PaperSettle screenRoot>{content}</PaperSettle>;
  if (skin === '8bit') return <BitSettle screenRoot>{content}</BitSettle>;
  return content;
}


// ─── One verse entry: toggle + his blocks + the markup bar ──────────────────

/** v356: the unfurl's duration — the verse-seated composer grows
 * out of its verse and collapses back into it on this one timing. */
export const VERSE_COMPOSER_UNFURL_MS = 280;

/** v356: the room a verse-open wants beneath the verse before the
 * page bothers to scroll — roughly the unfurled cluster's height,
 * so verse and box are visible together. */
export const VERSE_COMPOSER_ROOM_PX = 360;

/** v361: the band at the foot of the viewport a standing composer's
 * action row must clear — the floating Verses pill rides 24px above
 * the tab bar at ~40px tall; this is its seat plus working room, so
 * Cancel and Save land fully visible and tappable above it. */
export const SEAT_FAB_CLEARANCE_PX = 76;

/**
 * v356 — the unfurl itself (his ruling, 2026-10-29 22:55: "I want
 * the text box to unfurl from the verse I tap"). The verse-seated
 * mark cluster grows downward out of the tapped verse's bottom
 * edge — animated height + opacity, the growth's origin at its
 * top — and collapses back into the verse on close, calling
 * onExited when it has fully folded so the owner can clear the
 * composer. JS-DRIVEN by house rule (useNativeDriver: false —
 * height is a layout property, and nothing on this path rides the
 * native animated graph), VERSE_COMPOSER_UNFURL_MS on a gentle
 * ease-out cubic; no bounce, no spring. Under the OS
 * reduce-motion setting it opens and closes instantly, the same
 * discipline as the chapter progress thread (v304). The content
 * rides absolutely inside the growing frame and reports its
 * natural height through onLayout (the collapsible pattern), so
 * the frame's height is the only layout the animation drives.
 */
function VerseUnfurl(props: {
  closing: boolean;
  onExited: () => void;
  children: ReactNode;
}) {
  const grow = useRef(new Animated.Value(0)).current;
  const growValueRef = useRef(0);
  const [naturalH, setNaturalH] = useState(0);
  const [reduced, setReduced] = useState<boolean | null>(null);
  const exitedRef = useRef(false);
  const liveRef = useRef(true);
  const onExitedRef = useRef(props.onExited);
  onExitedRef.current = props.onExited;
  useEffect(() => {
    liveRef.current = true;
    const sub = grow.addListener(({ value }) => {
      growValueRef.current = value;
    });
    return () => {
      liveRef.current = false;
      grow.removeListener(sub);
    };
  }, [grow]);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((r) => {
        if (live) setReduced(r);
      })
      .catch(() => {
        if (live) setReduced(false);
      });
    return () => {
      live = false;
    };
  }, []);
  // Settle open: on mount (grow starts folded), and again if a
  // collapse was interrupted by re-tapping the same verse — grow
  // back out from wherever the fold had reached.
  useEffect(() => {
    if (props.closing || reduced === null || naturalH <= 0) return;
    if (reduced) {
      grow.setValue(1);
      return;
    }
    if (growValueRef.current >= 1) return;
    const anim = Animated.timing(grow, {
      toValue: 1,
      duration: VERSE_COMPOSER_UNFURL_MS,
      easing: RNEasing.out(RNEasing.cubic),
      useNativeDriver: false,
    });
    anim.start();
    return () => anim.stop();
  }, [props.closing, reduced, naturalH, grow]);
  // The collapse: fold back into the verse, then hand back so the
  // owner clears the composer. Instant under reduce-motion.
  useEffect(() => {
    if (!props.closing || exitedRef.current || reduced === null) return;
    const finish = () => {
      if (exitedRef.current || !liveRef.current) return;
      exitedRef.current = true;
      onExitedRef.current();
    };
    if (reduced) {
      grow.setValue(0);
      finish();
      return;
    }
    const anim = Animated.timing(grow, {
      toValue: 0,
      duration: VERSE_COMPOSER_UNFURL_MS,
      easing: RNEasing.out(RNEasing.cubic),
      useNativeDriver: false,
    });
    anim.start(({ finished }) => {
      if (finished) finish();
    });
    return () => anim.stop();
  }, [props.closing, reduced, grow]);
  return (
    <Animated.View
      style={{
        height: naturalH > 0 ? grow.interpolate({ inputRange: [0, 1], outputRange: [0, naturalH] }) : 0,
        opacity: grow,
        overflow: 'hidden',
      }}
    >
      <View
        style={{ position: 'absolute', top: 0, left: 0, right: 0 }}
        onLayout={(e) => {
          const h = e.nativeEvent.layout.height;
          if (h > 0 && Math.abs(h - naturalH) > 0.5) setNaturalH(h);
        }}
      >
        {props.children}
      </View>
    </Animated.View>
  );
}

/**
 * v427: one EntryView's folded lead-ins, pre-resolved by the page
 * (leadBundles in ChapterPageView). The lead entries keep their own
 * spans throughout: their verses paint from the lead spans'
 * resolved tints/highlights, their selection writes route to the
 * lead entries themselves, and their lines ride as their own
 * pieces — only the RENDER folds them into the host's passage.
 */
export interface LeadBundle {
  /** The folded synthetic lead-in entries, in verse order. */
  entries: DisplayEntry[];
  /** Verse tints resolved per lead span (lead verses only). */
  verseTints: Record<number, TintColor>;
  /** Phrase highlights resolved per lead span (lead verses only). */
  phraseHighlights: VersePhraseHighlight[];
  /** Bubble pieces keyed on the lead spans, in verse order. */
  pieces: BubblePiece[];
  /** True when any lead span's record is kept. */
  kept: boolean;
}

/**
 * v405: everything an EntryView can ask the page to do, behind
 * ONE stable object (see entryActions in ChapterPageView). The
 * entry itself rides as the first argument so no per-entry
 * closures are ever created in the entry map — that, plus the
 * pre-resolved data props, is what makes the memo below real.
 */
export interface EntryActions {
  toggleOpen: (entry: V205Entry) => void;
  toggleKept: (entry: V205Entry) => void;
  addLine: (entry: V205Entry, kind: 'highlight' | 'thought' | 'note', text: string, author: LineAuthor | null) => void;
  updateLine: (target: LineStorageTarget, patch: { text?: string; author?: LineAuthor | null }) => void;
  removeLine: (target: LineStorageTarget) => void;
  /** A tint picked from a verse's native selection bar. */
  phraseTint: (entry: V205Entry, verse: number, range: { start: number; end: number }, tint: TintColor) => void;
  /** A tint picked from the selection bar inside his line. */
  linePhraseTint: (target: LineStorageTarget, range: { start: number; end: number }, tint: TintColor) => void;
  /** A tint picked from the selection bar inside a commentary block. */
  blockPhraseTint: (
    span: { start: number; end: number },
    surface: BlockSurface,
    index: number,
    range: { start: number; end: number },
    tint: TintColor,
  ) => void;
  bubbleToggle: (pieceKey: string | null, open: boolean) => void;
  /** The standing mark cluster's bottom edge within the entry
   * (the page's seat check keeps the composer's action row clear
   * of the Verses pill); null when no cluster stands. */
  clusterExtent: (entry: V205Entry, bottomWithinEntry: number | null) => void;
  registerY: (entry: V205Entry, sectionStart: number, y: number) => void;
  /** A verse's selection action seated its composer — the verse's
   * top within the entry, so the page can land the verse (with
   * room beneath it for the unfurling box) on screen. */
  verseSeatOpen: (entry: V205Entry, yWithinEntry: number) => void;
}

/** v565: what counts as a PLAIN tap on a verse block (his Dec 3
 * order: the verse itself is the SET check-off tap). The
 * verse block only OBSERVES touches — it never claims the
 * responder — so the platform's long-press selection, its menu
 * and its handle drags run exactly as they always have (v405);
 * the observer fires the toggle only when a touch both begins
 * and ends on the same verse, quickly and nearly still: under
 * the platform's long-press timeout (~500ms), so a selection
 * press can never read as a tap, and within the scroll slop, so
 * a scroll's first movement can never read as one either. */
const VERSE_TAP_MAX_MS = 350;
const VERSE_TAP_SLOP_PX = 10;

/** v565: the check-off door's wording for one SET — carried by
 * the set's first verse, its one door in the reader: "Mark
 * verses 2–4 as read" / "Verses 2–4 read — tap to unmark"; a
 * lone verse reads "Mark verse 6 as read" / "Verse 6 read —
 * tap to unmark". */
function setToggleLabel(owner: { start: number; end: number }, marked: boolean): string {
  const noun = owner.start === owner.end ? `verse ${owner.start}` : `verses ${owner.start}–${owner.end}`;
  return marked
    ? `${noun.charAt(0).toUpperCase()}${noun.slice(1)} read — tap to unmark`
    : `Mark ${noun} as read`;
}

const EntryView = memo(function EntryView(props: {
  entry: V205Entry;
  /** v550: the first verse of this row's passage that prints —
   * the page's first-print stamp (suppressRepeatedVersePrints).
   * Verses before it already printed earlier in the chapter and
   * are suppressed here; this entry's notes, lines, hearts and
   * fold render exactly as before. Absent (every pre-v550 caller)
   * the passage prints from its first verse. */
  printFrom?: number;
  /** v565: the chapter's marked SET keys ("start-end") — a set
   * stands marked when its key is in the set. Each verse's
   * struck dress reads its OWN set's mark from it (the v427
   * owner routing decides which set a verse belongs to). His
   * note blocks render through BlockView/SeatedBlockView and
   * never see this — his writing is never struck. */
  markedSets?: ReadonlySet<string>;
  book: string;
  chapter: number;
  verseText: Map<number, string>;
  marksEntry: EntryMarks;
  /** v212: the entry tint + per-verse tints as this entry should show
   * them (resolved by the page: split-piece partitions in With-notes,
   * covering grouped records in Read-only). */
  entryTint: TintColor | null;
  verseTints: Record<number, TintColor>;
  /** v361: this span's selected phrase ranges on the verses,
   * resolved by the page like the tint fields above them. */
  phraseHighlights: VersePhraseHighlight[];
  /** v361: the RAW marks map — his lines' phrase ranges are looked
   * up through their storage targets (lineHighlightsFor), which
   * only the raw map can answer. */
  marksMap: MarksMap;
  kept: boolean;
  open: boolean;
  flash: boolean;
  flashAnim: Animated.Value;
  palette: BiblePalette;
  /** v250: the tone of the section card this entry sits in — its
   * numerals wear the tone's deep shade. */
  tone: BibleSectionTone;
  /** v214/v217: the line piece riding on this entry, partitioned by
   * authorship (undefined = the entry carries no user lines). */
  bubblePiece?: BubblePiece;
  /** v427: the lead-in bundle folded into this entry's passage —
   * the synthetic fills before this entry, with their own resolved
   * data (undefined for almost every entry; see LeadBundle). */
  lead?: LeadBundle;
  /** v427: the page's open-bubble key, so a LEAD piece's thread
   * knows when it is the open one (the host's rides bubbleOpen). */
  leadBubbleOpenKey?: string | null;
  /** v507: the Ten Stops margin marker (the picked blend): on the
   * first row of a stop's passage this carries the stop itself —
   * the row renders the disc + head; `stopMarkRole` seats the
   * rail on every row the passage touches (head/body/tail/
   * single). Both absent on every other row of every chapter, and
   * the entry renders exactly as before. The marker lives INSIDE
   * the entry's root on purpose: the root's own onLayout is what
   * registerY measures, so the marker can never shift a landing. */
  stopMark?: TenStopMark | null;
  stopMarkRole?: StopMarkRole;
  onStopMarkPress?: (mark: TenStopMark) => void;
  people: Person[];
  profile: ProfileIdentity;
  bubbleOpen: boolean;
  bloom: BloomTiming;
  viewportHeight: number;
  topChrome: number;
  bottomReserve: number;
  entryScreenTop: number | null;
  /** The start verse of the section this entry sits in (the
   * registerY anchor's other half). */
  sectionStart: number;
  /** v565: the SET toggle door — a plain tap on a SET'S FIRST
   * verse hands up the entry that OWNS that verse (the v427
   * lead routing: a folded lead-in verse's owner is its lead
   * entry, every other verse's owner is its host entry) and
   * the page toggles THAT SET's mark. Every later verse of the
   * set carries no tap at all (his ruling: no accidents).
   * Absent, the verses carry no tap. */
  onToggleSet?: (owner: { start: number; end: number }) => void;
  /** v390: the span of the record that hosts this entry's
   * commentary blocks — the PARENT entry's span when a '#' split
   * dealt the blocks to this piece, else the entry's own. Block
   * phrase ranges are written to and read from that record. */
  blockSpan: { start: number; end: number };
  /** v390: a verse-seat request routed from the page's chapter
   * prose (the opener / Previously bars' Bubble and Note actions);
   * honoured only by the entry whose key it names. */
  seatRequest?: { entryKey: string; verse: number; bubble: boolean; nonce: number } | null;
  /** v405: the page's one stable actions object. */
  actions: EntryActions;
  /** v356: the composer's Top 5 — people most often credited on
   * his stored notes (rankedAuthorIds over the whole marks map). */
  topAuthorIds?: string[];
}) {
  const { entry, palette } = props;
  const actions = props.actions;
  // v405: this entry's bubble piece key, for the actions object.
  const pieceKey = props.bubblePiece
    ? entryKey(props.book, props.chapter, props.bubblePiece.start, props.bubblePiece.end)
    : null;
  // v427: the folded lead-ins riding on this entry. A lead verse
  // keeps its own entry for everything keyed — selection writes
  // route to the lead entry itself, exactly as they did when the
  // fill rendered as its own view; only the passage is shared.
  const lead = props.lead;
  const leadForVerse = (v: number): DisplayEntry | null => {
    if (!lead) return null;
    return lead.entries.find((le) => v >= le.start && v <= le.end) ?? null;
  };
  // v550: the passage's first verse, and the first verse of it
  // that PRINTS in this row. Where an earlier section already
  // printed this row's opening verses, the print starts later —
  // the verse text stands at its first print only — while the
  // entry itself, its notes and its state are untouched.
  const passageStart = lead?.entries.length ? lead.entries[0].start : entry.start;
  const printStart = Math.max(passageStart, props.printFrom ?? passageStart);
  // v427: while a line edit is open, the key of the piece it came
  // from (host or lead) — the delete path closes THAT piece's
  // bubble, not blindly the host's.
  const [editingPieceKey, setEditingPieceKey] = useState<string | null>(null);
  const [composer, setComposer] = useState<null | 'highlight' | 'thought' | 'note'>(null);
  const [draft, setDraft] = useState('');
  // v214: the composer's "Who said this?" pick (null = Me) and, when
  // the composer was opened from an open bubble's pencil, the storage
  // target of the line being edited.
  const [composerAuthor, setComposerAuthor] = useState<LineAuthor | null>(null);
  const [editingTarget, setEditingTarget] = useState<LineStorageTarget | null>(null);
  // v356: the verse seat. A composer opened by a verse selection
  // action is homed on that verse (its number rides here) and the
  // whole mark cluster — markbar, category chips, the note box —
  // renders directly beneath THAT verse in the head's verse flow,
  // unfurling out of it (VerseUnfurl below), instead of sitting at
  // the entry body's tail verses away (his Leviticus 26 report:
  // he tapped verse 2, the box opened below verse 3). null = the
  // body seat, exactly where the cluster has always lived. While a
  // verse-seated close is collapsing back into its verse,
  // composerClosing rides true and the clear is deferred to the
  // unfurl's exit (finishCloseComposer).
  const [composerVerse, setComposerVerse] = useState<number | null>(null);
  const [composerClosing, setComposerClosing] = useState(false);
  const closingRef = useRef(false);
  // v357: whether a verse seat is what OPENED this entry. Entries
  // group verses (a bare chapter chunks three to an entry), so a
  // verse-seated composer force-opens the entry and its body —
  // placeholder, markbar, chips — renders at the entry's tail,
  // below verse 3. v356 cleared only the composer on close,
  // leaving that expanded body standing under the wrong verse
  // (his Leviticus 26 report: he opened verse 1, backed out, and
  // verse 3 wore the seat). finishCloseComposer now folds the
  // entry back whenever THIS verse seat opened it, so a close by
  // any path — Cancel, Save, Android back — leaves the page
  // exactly as the selection action found it. v367: that seat is
  // reached from the selection bar, never from a plain verse tap.
  const openedEntryForVerseRef = useRef(false);
  // v356: the latest closeComposer, for the back handler below
  // (assigned every render, so the handler never closes stale).
  const composerCloseRef = useRef<() => void>(() => {});
  // v356: each verse block's top within the entry (onLayout-cached:
  // the verse's y inside entryVerses, plus the entryVerses box's own
  // y inside the head), so a verse-open can ask the page to land the
  // verse — with room beneath it for the box — on screen.
  const verseYRef = useRef(new Map<number, number>());
  const versesBoxYRef = useRef(0);
  // v565: the verse tap's touch-start record — which verse the
  // current touch began on, when, and where (see VERSE_TAP_MAX_MS
  // above). One record is enough: a plain tap is one finger, and
  // a second finger's start simply replaces the record, so no
  // multi-touch gesture can ever read as a tap.
  const verseTapStartRef = useRef<{ verse: number; t: number; x: number; y: number } | null>(null);
  // v361: this entry's root and its standing mark cluster, for the
  // seat report — the cluster's bottom edge measured against the
  // entry root (measureLayout), handed to the page's seat check so
  // the unfurled composer's Cancel/Save row never again lands
  // under the floating Verses pill (his 2026-10-30 screenshot).
  const entryRootRef = useRef<View | null>(null);
  const clusterRef = useRef<View | null>(null);
  const reportClusterExtent = () => {
    // Only a standing COMPOSER needs the seat kept clear — the
    // bare markbar is short and rides anywhere (reporting it would
    // scroll the page merely for opening an entry near the foot).
    if (!composer) {
      actions.clusterExtent(entry, null);
      return;
    }
    const root = entryRootRef.current as unknown as View | null;
    const cluster = clusterRef.current;
    if (!root || !cluster) return;
    cluster.measureLayout(
      root,
      (_x, y, _w, h) => actions.clusterExtent(entry, y + h),
      () => {},
    );
  };
  // v361: when the composer folds away entirely, the seat report
  // clears — nothing stands, nothing to keep clear of the pill.
  useEffect(() => {
    if (!composer) actions.clusterExtent(entry, null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [composer]);
  // v361: whether this composer was opened by the selection bar's
  // Bubble action — it is framed as what it is ("Someone said"),
  // and saving it credited to another person is what births the
  // bubble at the verse's dock, exactly as bubbles are born today.
  const [composerBubble, setComposerBubble] = useState(false);
  const openComposer = (kind: 'highlight' | 'thought' | 'note') => {
    setComposer(kind);
    setDraft('');
    setComposerAuthor(null);
    setEditingTarget(null);
    setComposerBubble(false);
  };
  // v352: the selection bar's Note/Bubble actions open the note
  // composer homed on that verse — the body opens first if it was
  // closed, and the draft carries the '#<verse>' prefix of his
  // own notation (parseHashVerseRef / splitEntryByHashNotes: the
  // saved line renders riding exactly that verse, write-back
  // origins included). v367: a plain tap on the verse text no
  // longer reaches this path; only a long-press selection does.
  const openComposerForVerse = (verse: number, opts?: { bubble?: boolean }) => {
    // v357: a FRESH verse seat records whether it is the action
    // that opens the entry (a retarget rides the seat already open
    // and keeps the first action's record).
    if (composerVerse === null) openedEntryForVerseRef.current = !props.open;
    if (!props.open) actions.toggleOpen(entry);
    setComposer('note');
    setDraft(`#${verse} `);
    setComposerAuthor(null);
    setEditingTarget(null);
    // v361: the selection bar's Bubble action seats this same
    // composer — framed "Someone said", since crediting another
    // person in the picker below IS the bubble flow (v214: there
    // is no separate bubble composer; authorship decides where a
    // saved line renders, and a bubble renders at the verse dock).
    setComposerBubble(!!opts?.bubble);
    // v356: home the composer on this verse — the cluster unfurls
    // directly beneath it in the verse flow (see the verse map),
    // retargeting cleanly if another verse's box was open or still
    // collapsing. And ask the page to land the verse on screen
    // with room beneath it, so verse and box stay visible together.
    closingRef.current = false;
    setComposerClosing(false);
    // v550: a verse this row no longer prints (it stands at its
    // first print, in an earlier section) cannot hold the seat —
    // the composer takes the body seat instead, exactly as a line
    // edit does. The draft's '#<verse>' prefix is untouched, so a
    // saved line still addresses the verse itself.
    setComposerVerse(verse >= printStart ? verse : null);
    actions.verseSeatOpen(entry, versesBoxYRef.current + (verseYRef.current.get(verse) ?? 0));
  };
  // v390: the page routes its chapter prose's Bubble / Note
  // actions here — the request names an entry key and a verse;
  // the named entry seats its composer on that verse, once per
  // nonce. Every other entry ignores it.
  const lastSeatNonceRef = useRef(0);
  useEffect(() => {
    const req = props.seatRequest;
    if (!req || req.nonce === lastSeatNonceRef.current) return;
    // v427: a request naming a folded lead span's key is honoured
    // here too — this view is the one rendering that verse.
    const hostKey = entryKey(props.book, props.chapter, entry.start, entry.end);
    const isLeadKey =
      lead?.entries.some(
        (le) => entryKey(props.book, props.chapter, le.start, le.end) === req.entryKey,
      ) ?? false;
    if (req.entryKey !== hostKey && !isLeadKey) return;
    lastSeatNonceRef.current = req.nonce;
    openComposerForVerse(req.verse, { bubble: req.bubble });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.seatRequest]);
  const finishCloseComposer = () => {
    closingRef.current = false;
    setComposerClosing(false);
    setComposerVerse(null);
    setComposer(null);
    setEditingTarget(null);
    setEditingPieceKey(null);
    setComposerAuthor(null);
    setComposerBubble(false);
    // v357: the seat is fully cleared — and an entry this verse
    // tap opened folds back with it, so no expanded markbar is
    // left standing at the entry's tail under another verse.
    // (His own saved lines render whether the entry is open or
    // closed, so a Save loses nothing by folding.)
    if (openedEntryForVerseRef.current) {
      openedEntryForVerseRef.current = false;
      if (props.open) actions.toggleOpen(entry);
    }
  };
  const closeComposer = () => {
    // v356: a verse-seated composer collapses back into its verse
    // first — VerseUnfurl runs the collapse and calls
    // handleUnfurlExited, which lands here as finishCloseComposer.
    // A body-seated composer closes as it always has, at once.
    if (composerVerse !== null) {
      closingRef.current = true;
      setComposerClosing(true);
      return;
    }
    finishCloseComposer();
  };
  const handleUnfurlExited = () => {
    // A retarget mid-collapse clears closingRef first, so a late
    // exit from the old verse's unfurl lands as a no-op.
    if (!closingRef.current) return;
    finishCloseComposer();
  };
  composerCloseRef.current = closeComposer;
  // v356 (his ruling, 2026-10-29 23:09): while THIS entry's
  // composer is open, the Android back gesture/button folds the
  // composer shut — through closeComposer itself, so back does
  // exactly what Cancel does (same close path, same draft fate,
  // verse-seat collapse included) — instead of stranding the box
  // open until he leaves the chapter. Registered only while a
  // composer is open; with none open, back is the page's own
  // business and behaves exactly as it always has. (The prayer
  // session's deliberate back-block is a different surface and is
  // not touched.)
  const composerOpen = composer !== null;
  useEffect(() => {
    if (!composerOpen) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      composerCloseRef.current();
      return true;
    });
    return () => sub.remove();
  }, [composerOpen]);
  // v427: the line handlers take their piece — a folded lead
  // piece's lines edit, re-face, and delete through the same paths
  // as the host's, addressed by the piece's own key throughout.
  const editBubbleLine = (piece: BubblePiece, lineIndex: number) => {
    const line = piece.lines[lineIndex];
    const target = piece.targets[lineIndex];
    if (!line || !target) return;
    // v244: studio quote lines are edited in the studio, never here
    // (their card shows no pencil either — this is the belt to its
    // braces, and it keeps the sentinel target away from the marks).
    if (line.source === 'quote' || line.kind === 'quote') return;
    // v356: line edits keep the body seat they have always had —
    // a verse seat never carries an edit.
    closingRef.current = false;
    setComposerClosing(false);
    setComposerVerse(null);
    openedEntryForVerseRef.current = false;
    setComposerBubble(false);
    setComposer(line.kind);
    setDraft(line.text);
    setComposerAuthor(line.author);
    setEditingTarget(target);
    setEditingPieceKey(entryKey(props.book, props.chapter, piece.start, piece.end));
    actions.bubbleToggle(entryKey(props.book, props.chapter, piece.start, piece.end), false);
    if (!props.open) actions.toggleOpen(entry);
  };
  // v217: tapping one of his in-flow lines opens the SAME composer,
  // prefilled with its words and its face pick — saving an edit, a
  // re-face (to someone else it becomes a bubble; a bubble line
  // re-faced to Me lands here), or the composer's Delete all write
  // through the line's storage target, '#' provenance included.
  const editSelfLine = (piece: BubblePiece, lineIndex: number) => {
    const line = piece.selfLines[lineIndex];
    const target = piece.selfTargets[lineIndex];
    if (!line || !target) return;
    // Self lines are marks lines by construction (v217) — a quote
    // kind can never land here; the check is the type's seatbelt.
    if (line.kind === 'quote') return;
    // v356: line edits keep the body seat they have always had —
    // a verse seat never carries an edit.
    closingRef.current = false;
    setComposerClosing(false);
    setComposerVerse(null);
    openedEntryForVerseRef.current = false;
    setComposerBubble(false);
    setComposer(line.kind);
    setDraft(line.text);
    setComposerAuthor(line.author);
    setEditingTarget(target);
    setEditingPieceKey(entryKey(props.book, props.chapter, piece.start, piece.end));
    actions.bubbleToggle(entryKey(props.book, props.chapter, piece.start, piece.end), false);
    if (!props.open) actions.toggleOpen(entry);
  };
  const deleteEditingLine = () => {
    if (!editingTarget) return;
    actions.removeLine(editingTarget);
    actions.bubbleToggle(editingPieceKey ?? pieceKey, false);
    closeComposer();
  };
  const removeBubbleLine = (piece: BubblePiece, lineIndex: number) => {
    // v244: a studio quote is never removed from the reading surface.
    if (piece.lines[lineIndex]?.source === 'quote') return;
    const target = piece.targets[lineIndex];
    if (!target) return;
    actions.removeLine(target);
    if (piece.lines.length <= 1)
      actions.bubbleToggle(entryKey(props.book, props.chapter, piece.start, piece.end), false);
  };
  // v212: the entry tint washes the whole entry container — head and
  // body, open or closed. (The jump-flash still wins while it runs.)
  const wash = tintWashFor(palette, props.entryTint);
  // v250: the flash is the seed's own tint now — the last fixed pink
  // rgba in this file is gone with the fixed palette.
  const flashBg = props.flash
    ? props.flashAnim.interpolate({ inputRange: [0, 1], outputRange: [palette.flashTintClear, palette.flashTint] })
    : (wash ?? 'transparent');

  // v356: the mark cluster — markbar and the composer box when one
  // is open — is ONE unit with ONE seat. Its home seat is the entry
  // body (rendered there below, exactly as it always has been); a
  // verse-opened composer carries the whole cluster up into the
  // verse flow, directly beneath the tapped verse (see the verse
  // map). Never both at once.
  // v361: the cluster is SLIMMED to his approved model — the kind
  // chips, the Main Thought and Highlight buttons, and the tint row
  // are gone from this surface (colour now lives on the selection
  // bar, on the words themselves). Keep and Note remain. Stored
  // typed entries are untouched by the slimming: they keep
  // rendering, editing through this same box (the edit paths set
  // the composer's kind from the line itself), and round-tripping
  // to the Studio exactly as before. The wrapper measures the
  // cluster's bottom edge for the page's seat check (v361 seat fix).
  const renderMarkCluster = () => (
    <View ref={clusterRef} onLayout={reportClusterExtent}>
      <View style={[styles.markbar, { borderTopColor: palette.line }]}>
        <Pressable style={styles.markBtn} onPress={() => actions.toggleKept(entry)}>
          <Text style={{ color: props.kept ? palette.rose : palette.inkSoft, fontSize: 13 }}>♥</Text>
          <Text style={[styles.markBtnText, { color: palette.inkSoft }]}>{props.kept ? 'Kept' : 'Keep'}</Text>
        </Pressable>
        <Pressable style={styles.markBtn} onPress={() => openComposer('note')}>
          <Text style={[styles.markBtnText, { color: palette.inkSoft }]}>Note</Text>
        </Pressable>
      </View>

      {composer ? (
        <View style={[styles.composer, { borderColor: palette.bandLine, backgroundColor: palette.paper2 }, palette.cardDress]}>
          <Text style={[styles.composerLabel, { color: composer === 'highlight' ? palette.yellowLabel : palette.greyLabel }]}>
            {editingTarget
              ? `Editing ${kindLabelFor(composer)}`
              : composerBubble
                ? 'Someone said'
                : composer === 'highlight' ? '✦ Your Highlight' : composer === 'note' ? 'Your Note' : 'Main Thought'}
          </Text>
          <TextInput
            style={[styles.composerInput, { color: palette.ink }]}
            placeholder={composer === 'highlight' ? 'The line that stays with you…' : composer === 'note' ? 'A plain note, in your own words…' : 'The one thought to carry…'}
            placeholderTextColor={palette.inkFaint}
            value={draft}
            onChangeText={setDraft}
            multiline
            autoFocus
          />
          <Text style={[styles.composerHint, { color: palette.inkFaint }]}>
            Tip: start a note with #11-12 to set those verses apart with it.
          </Text>
          {/* v214: every line can wear a face — his own by
              default, or anyone from his People when they said
              the thing worth keeping. Re-picking here re-faces
              an existing line just as it faces a new one. */}
          <AuthorPicker
            people={props.people}
            profile={props.profile}
            value={composerAuthor}
            palette={palette}
            onChange={setComposerAuthor}
            topPeopleIds={props.topAuthorIds}
          />
          <View style={styles.composerBtns}>
            {editingTarget ? (
              // v217: a line opened for editing — from a bubble
              // OR from the flow — can be deleted right here.
              <Pressable onPress={deleteEditingLine} style={styles.composerDelete}>
                <Text style={{ color: palette.raspDeep, fontWeight: '700', fontSize: 13 }}>Delete</Text>
              </Pressable>
            ) : null}
            <Pressable onPress={closeComposer}>
              <Text style={{ color: palette.inkSoft, fontWeight: '600', fontSize: 13 }}>Cancel</Text>
            </Pressable>
            <Pressable
              style={[styles.addBtn, { backgroundColor: palette.rasp }, palette.btnDress]}
              onPress={() => {
                const text = draft.trim();
                if (text) {
                  if (editingTarget) actions.updateLine(editingTarget, { text, author: composerAuthor });
                  else {
                    // v427: a fresh line composed at a verse living
                    // in a folded lead is saved onto the LEAD entry
                    // — the record it would have landed on when the
                    // fill rendered as its own view.
                    const saveEntry =
                      composerVerse != null ? (leadForVerse(composerVerse) ?? entry) : entry;
                    actions.addLine(saveEntry, composer, text, composerAuthor);
                  }
                } else if (editingTarget) {
                  // An author-only change (re-face) still saves
                  // with the text untouched.
                  actions.updateLine(editingTarget, { author: composerAuthor });
                }
                closeComposer();
              }}
            >
              <Text style={styles.addBtnText}>{editingTarget ? 'Save' : 'Add'}</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );

  // v244: the entry head's height — where this entry's verses end.
  // The Living Bubble layer docks its open thread below that line
  // (measured here, where the head actually lays out).
  const [headH, setHeadH] = useState<number | null>(null);

  // v217 (his ruling): authorship splits the rendering. HIS OWN
  // lines render in this flow, directly under the entry's verses —
  // always visible, in both modes; OTHER PEOPLE's lines live in the
  // margin as Living Bubbles (below). The body keeps the commentary
  // blocks only; imported blocks are untouched.
  // v244: a studio quote block carrying a speaker id is NOT rendered
  // as a block any more — it lives in the margin as that person's
  // face bubble (buildBubblePieces picks it up from the same entry).
  // A name-only quote keeps its ❝ callout here, untouched.
  // v390: the rendered blocks keep their index into the PARENT
  // entry's blocks array — that index is the block's storage
  // address for its phrase highlights (blockSpan's record).
  const renderBlocks = entry.blocks
    .map((b, idx) => ({ b, idx }))
    .filter(({ b }) => !(b.kind === 'quote' && b.authorId));
  const blocks = renderBlocks.map(({ b }) => b);
  // v418: seat placement (seat-boxes.ts) — a box block whose words
  // are a highlighted run inside an earlier prose block of this
  // entry renders IN that paragraph, not as a card at the note's
  // end. Computed over the PARENT blocks array (the indices the
  // marks record addresses); unproved boxes keep their cards.
  const blockSelectionFor = (idx: number): BlockTextSelection => ({
    // v390: the block's own words are selectable — ranges read off
    // the parent record (marksMap is the RAW map; the display
    // record's block list stays empty by the split's design),
    // Bubble and Note act on the entry's first verse, the same
    // anchor his lines fall back to.
    highlights: blockHighlightsFor(props.marksMap, props.book, props.chapter, props.blockSpan, 'blocks', idx),
    onApplyTint: (range, tint) => actions.blockPhraseTint(props.blockSpan, 'blocks', idx, range, tint),
    onBubble: () => openComposerForVerse(entry.start, { bubble: true }),
    onNote: () => openComposerForVerse(entry.start),
  });
  const seatPlacements = computeSeatPlacements(entry.blocks, (idx) =>
    blockHighlightsFor(props.marksMap, props.book, props.chapter, props.blockSpan, 'blocks', idx),
  );
  const seatsByHostIdx = new Map<number, typeof seatPlacements>();
  const seatedBoxIdx = new Set<number>();
  for (const p of seatPlacements) {
    seatedBoxIdx.add(p.boxIndex);
    const list = seatsByHostIdx.get(p.hostIndex) ?? [];
    list.push(p);
    seatsByHostIdx.set(p.hostIndex, list);
  }
  const selfLines = props.bubblePiece?.selfLines ?? [];
  // `lines` on the piece is other people's lines only (v217), so an
  // entry carrying solely his own words gets NO bubble inset.
  // v427: a folded lead piece's other-people lines count too — the
  // passage carries their bubbles exactly as its own view did.
  const hasBubbles =
    (!!props.bubblePiece && props.bubblePiece.lines.length > 0) ||
    (lead?.pieces.some((p) => p.lines.length > 0) ?? false);

  // v427: the folded passage runs the lead verses first, then the
  // entry's own. Painting resolves per owning span: lead verses
  // paint from the lead bundle (resolved on the lead spans' own
  // records), host verses from this entry's props, as before.
  // v550: the passage PRINTS from printStart — any verse before it
  // already stands at its first print earlier in the chapter.
  const firstVerse = printStart;
  const mergedVerseTints = lead ? { ...props.verseTints, ...lead.verseTints } : props.verseTints;
  const mergedHighlights = lead
    ? [...lead.phraseHighlights, ...props.phraseHighlights]
    : props.phraseHighlights;

  // v427: his own in-flow lines render per piece — lead pieces
  // first, in verse order, then the host's — through the one
  // renderer both have always used, addressed by each piece's own
  // targets, spans, and parent verses.
  const renderPieceSelfLines = (piece: BubblePiece) =>
    piece.selfLines.map((line, i) => {
      // Self lines are marks lines by construction (v217) —
      // a quote kind can never land in this group.
      if (line.kind === 'quote') return null;
      const target = piece.selfTargets[i];
      // v361: the line's parent verse — its own '#ref' head
      // when it carries one, else the piece's first verse.
      const anchorVerse = parseHashVerseRef(line.text)?.start ?? piece.start;
      const author = resolveBubbleAuthor(line.author, props.people, props.profile);
      return (
        <Pressable
          key={`${piece.start}-${line.kind}-${line.fieldIndex}-${i}`}
          onPress={() => {
            // v405: a plain tap is the edit door it has always
            // been — native selection needs no outside-tap
            // clearing (the platform owns and dismisses it).
            editSelfLine(piece, i);
          }}
          hitSlop={4}
        >
          <SelfLineBlock
            kind={line.kind}
            text={line.text}
            palette={palette}
            authorName={author.name}
            face={<AuthorFace author={author} size={34} palette={palette} />}
            spanText={spanLabelFor(piece.start, piece.end)}
            selection={
              target
                ? {
                    highlights: lineHighlightsFor(props.marksMap, props.book, props.chapter, target),
                    onApplyTint: (range, tint) => actions.linePhraseTint(target, range, tint),
                    onBubble: () => openComposerForVerse(anchorVerse, { bubble: true }),
                    onNote: () => openComposerForVerse(anchorVerse),
                  }
                : undefined
            }
          />
        </Pressable>
      );
    });
  const leadSelfLines = lead ? lead.pieces.flatMap((p) => renderPieceSelfLines(p)) : [];
  const hostSelfLines = props.bubblePiece ? renderPieceSelfLines(props.bubblePiece) : [];

  // v507: the margin marker's rail geometry, from this row's role
  // in the stop's passage — the drawing's rail starts 8px into the
  // passage on its first row and ends 6px short on its last, and
  // runs unbroken through the rows between.
  const stopRole = props.stopMarkRole;
  const stopRailTop = stopRole === 'body' || stopRole === 'tail' ? 0 : 8;
  const stopRailBottom = stopRole === 'head' || stopRole === 'body' ? 0 : 6;
  const stopHeaded = stopRole === 'head' || stopRole === 'single';

  return (
    <Animated.View
      ref={entryRootRef as never}
      style={[styles.entry, { backgroundColor: flashBg }, props.bubbleOpen ? styles.entryOpen : null, stopRole ? styles.entryStopPad : null]}
      onLayout={(e) => {
        actions.registerY(entry, props.sectionStart, e.nativeEvent.layout.y);
        // v427: the folded lead spans register at the same top —
        // the passage's head IS their verses, so a jump or scroll
        // addressed to a lead verse lands on the passage that
        // renders it.
        if (lead)
          for (const le of lead.entries)
            actions.registerY(le, props.sectionStart, e.nativeEvent.layout.y);
      }}
    >
      {/* ── v507: the Ten Stops margin marker (the picked blend's
          Margin Marker) — a rail in the book's primary down the
          passage's left, the stop's numbered disc at its head, and
          the stop's name above its first verse. The disc is the
          door: the tour, opened at this stop. ── */}
      {stopRole ? (
        <View
          testID={props.stopMark ? `ten-stop-rail-${props.stopMark.stop}` : undefined}
          pointerEvents="none"
          style={[
            styles.stopRail,
            { backgroundColor: palette.rasp, top: stopRailTop, bottom: stopRailBottom },
          ]}
        />
      ) : null}
      {stopHeaded && props.stopMark ? (
        <>
          <Pressable
            testID={`ten-stop-disc-${props.stopMark.stop}`}
            accessibilityLabel={`Play Ten Stops stop ${props.stopMark.stop} — ${props.stopMark.title}`}
            onPress={() => props.onStopMarkPress?.(props.stopMark!)}
            style={[styles.stopDisc, { backgroundColor: palette.rasp }]}
          >
            <Text style={styles.stopDiscNum}>{props.stopMark.stop}</Text>
          </Pressable>
          <Text style={[styles.stopHead, { color: palette.rasp }]}>
            {`Stop ${props.stopMark.stop} · ${props.stopMark.title}`}
          </Text>
        </>
      ) : null}
      <View
        style={[styles.entryHead, hasBubbles ? styles.entryHeadBubbled : null]}
        onLayout={(e) => {
          const h = e.nativeEvent.layout.height;
          setHeadH((prev) => (prev !== null && Math.abs(prev - h) < 1 ? prev : h));
        }}
      >
        <View style={styles.heartSlot}>
          {/* v427: a kept lead span shows the passage's heart too —
              its record is part of this passage now. */}
          {props.kept || lead?.kept ? (
            <Text style={{ color: palette.rose, fontSize: 14 }}>♥</Text>
          ) : null}
        </View>
        <View
          style={styles.entryVerses}
          onLayout={(e) => {
            versesBoxYRef.current = e.nativeEvent.layout.y;
          }}
        >
          {Array.from({ length: entry.end - firstVerse + 1 }, (_, i) => firstVerse + i).map((v) => {
            const verseBg = verseTintFor(palette, mergedVerseTints[v]);
            const verseStr = props.verseText.get(v) ?? '';
            // v565: the set this verse belongs to — the v427
            // ownership routing decides (a folded lead-in verse
            // belongs to its lead entry; every other verse to
            // its host entry). The set is the check-off unit:
            // its mark drives this verse's struck dress, the
            // bubble at the set's first verse, and the verse
            // tap's toggle.
            const owner = leadForVerse(v) ?? entry;
            const setMarked = props.markedSets?.has(`${owner.start}-${owner.end}`) ?? false;
            // v559→v565: the struck dress for a marked SET's
            // verses — line-through, the ink muted toward THIS
            // section card's own ground (the panel's muted tone,
            // derived from the book family through the tone,
            // never a pinned hex), the numeral muted with it.
            // Verses only: his note blocks render elsewhere and
            // never see this.
            const struckVerse = setMarked
              ? { color: mix(palette.ink, props.tone.bg, 0.45), textDecorationLine: 'line-through' as const }
              : null;
            const struckNum = setMarked ? { color: mix(props.tone.deep, props.tone.bg, 0.3) } : null;
            // v425 (Jonathan's order, Nov 3): "I want them to be
            // together based on my notes. I put the verses together
            // and wrote notes for those sets of verses." The entry's
            // verses now render as ONE flowing passage in the
            // entryVerses flow (row + wrap, no block gap) — the way
            // his Commentary Studio desk renders a set — instead of
            // v352's one-block-per-verse separation. The join is at
            // the BLOCK level only: each verse still renders through
            // its own NativeSelectableText (v405), so stored phrase
            // ranges, whole-verse tints and the platform selection
            // keep addressing exactly the verse's own words.
            // v427: the passage may open with folded lead-in
            // verses (the entry-less verses before this entry's
            // note anchor — his desk groups them into this entry).
            // They flow through this same map: same selectable
            // text, same per-verse identity, selection writes
            // routed to the lead entry that owns the verse.
            // v367: a plain tap on the verse TEXT is inert; the
            // selection actions are what open the note composer
            // homed on that verse (openComposerForVerse).
            // v565 (his Dec 3 order, refined the same day): the
            // SET check-off tap seats on the set's FIRST VERSE
            // alone — the first verse of the set as it prints in
            // this passage (a lead set's door is its first lead
            // verse; a set whose opening verses printed in an
            // earlier row doors at its first printed verse
            // here). His reason: no accidents — a tap landing
            // anywhere else while he stops a scroll must never
            // silently check a set off, so every later verse's
            // block is a bare View, inert exactly as v367 left
            // it. The door verse's block carries no handler on
            // the text either, and never claims the responder:
            // it only observes the touch as it passes
            // (onTouchStart / onTouchEnd) and fires on a quick,
            // nearly-still begin-and-end on this same verse —
            // so the native long-press selection, its menu
            // (Note / Bubble / tints) and its handle drags are
            // untouched on every verse, exactly as v367/v405
            // left them. The toggle routes by the v427
            // ownership computed above: the owner handed up is
            // the verse's set.
            // v356: the verse item also caches its top inside
            // entryVerses (onLayout), for the verse-open scroll —
            // in the flow that is the top of the line the verse
            // starts on, which is what the scroll landing needs.
            const isSetDoor = props.onToggleSet != null && v === Math.max(owner.start, firstVerse);
            const verseBlock = (
              <View
                key={v}
                style={styles.verseBlock}
                onLayout={(e) => verseYRef.current.set(v, e.nativeEvent.layout.y)}
                {...(isSetDoor
                  ? {
                      testID: `section-read-verse-toggle-${owner.start}-${owner.end}`,
                      accessibilityLabel: setToggleLabel(owner, setMarked),
                      onTouchStart: (e: { nativeEvent: { timestamp: number; pageX: number; pageY: number } }) => {
                        verseTapStartRef.current = {
                          verse: v,
                          t: e.nativeEvent.timestamp,
                          x: e.nativeEvent.pageX,
                          y: e.nativeEvent.pageY,
                        };
                      },
                      onTouchEnd: (e: { nativeEvent: { timestamp: number; pageX: number; pageY: number } }) => {
                        const start = verseTapStartRef.current;
                        verseTapStartRef.current = null;
                        if (!start || start.verse !== v) return;
                        const dt = e.nativeEvent.timestamp - start.t;
                        const dx = e.nativeEvent.pageX - start.x;
                        const dy = e.nativeEvent.pageY - start.y;
                        if (
                          dt >= 0 &&
                          dt <= VERSE_TAP_MAX_MS &&
                          dx * dx + dy * dy <= VERSE_TAP_SLOP_PX * VERSE_TAP_SLOP_PX
                        ) {
                          props.onToggleSet!(owner);
                        }
                      },
                      onTouchCancel: () => {
                        if (verseTapStartRef.current?.verse === v) verseTapStartRef.current = null;
                      },
                    }
                  : null)}
              >
                {verseStr ? (
                  <NativeSelectableText
                    text={verseStr}
                    palette={palette}
                    textStyle={[styles.entryVerse, { color: palette.ink }, struckVerse]}
                    wholeTint={verseBg}
                    highlights={mergedHighlights.filter((h) => h.verse === v)}
                    lead={{ text: `${v} `, style: [styles.supTap, { color: props.tone.deep }, struckNum] }}
                    onApplyTint={(range, tint) =>
                      // v427: a lead verse's selection writes to
                      // the LEAD entry — its own record, exactly
                      // as when the fill stood alone.
                      actions.phraseTint(leadForVerse(v) ?? entry, v, range, tint)
                    }
                    onBubble={() => openComposerForVerse(v, { bubble: true })}
                    onNote={() => openComposerForVerse(v)}
                  />
                ) : (
                  <Text
                    style={[
                      styles.entryVerse,
                      { color: palette.ink },
                      verseBg ? { backgroundColor: verseBg } : null,
                      struckVerse,
                    ]}
                  >
                    <Text style={[styles.supTap, { color: props.tone.deep }, struckNum]}>
                      {v}{' '}
                    </Text>
                    {verseStr}
                  </Text>
                )}
              </View>
            );
            // v356: the verse seat. When this verse holds the
            // composer, the whole mark cluster renders DIRECTLY
            // BENEATH it, here in the verse flow — VerseUnfurl
            // grows it out of the verse's bottom edge and folds
            // it back on close. The seat's wrapper claims the
            // responder for its dead space so taps inside the box
            // stay local to the composer (its buttons and input
            // claim their own, like the verse blocks above them).
            // v425: in the flowed head the seat wrapper takes a
            // full-width flex basis, so the passage splits exactly
            // here — the cluster stands on its own line immediately
            // after this verse's element, before the next verse
            // flows on beneath it. The Oct 30 substance is
            // unchanged: the box seats only under the tapped verse.
            const seat =
              composerVerse === v ? (
                <View
                  key={`verse-composer-${v}`}
                  style={styles.verseSeatFlow}
                  onStartShouldSetResponder={() => true}
                >
                  <VerseUnfurl closing={composerClosing} onExited={handleUnfurlExited}>
                    {renderMarkCluster()}
                  </VerseUnfurl>
                </View>
              ) : null;
            return [verseBlock, seat];
          })}
        </View>
        {/* v425: the entry's ONE fold chevron, at the head's tail.
            v357 put a chevron on every verse row (it toggled this
            same body from every row); Jonathan's Nov 3 order joins
            the verses into one passage, and the duplication ends
            with the rows — this single chevron is now the only tap
            door for opening or folding the entry's notes body
            (v367's substance: no other head tap toggles). */}
        <View style={styles.chevSlot}>
          <Pressable onPress={() => actions.toggleOpen(entry)} hitSlop={6} style={{ marginTop: 3 }}>
            <MaterialIcons
              name={props.open ? 'expand-less' : 'expand-more'}
              size={19}
              color={palette.inkFaint}
            />
          </Pressable>
        </View>
      </View>

      {/* v217: HIS OWN lines, in the flow directly under the verses
          — rendered whether the entry body is open or closed, in
          With-notes and Read-only alike (his words are part of the
          text). A tap opens his composer on that line.
          v427: lead pieces' lines lead the host's, in verse order —
          a note he wrote on a lead verse stays in the passage. */}
      {leadSelfLines.length + hostSelfLines.length ? (
        <View style={styles.selfLines}>
          {leadSelfLines}
          {hostSelfLines}
        </View>
      ) : null}

      {props.open ? (
        <View style={styles.entryBody}>
          {(() => {
            const cat = props.marksEntry?.category ?? entrySourceCategory(entry.blocks);
            return cat ? (
              <View style={{ marginBottom: 10 }}>
                <CategoryTag category={cat} />
              </View>
            ) : null;
          })()}
          {blocks.length === 0 && !hasBubbles && selfLines.length === 0 && leadSelfLines.length === 0 ? (
            // v357 (his ruling, 2026-10-30): the old italic
            // no-notes placeholder line is deleted. An expanded
            // verse with no notes gets ONE
            // quiet, tappable invitation in the tonal language —
            // no explanation, just the door — and tapping it opens
            // this entry's note composer, the body's own seat.
            <Pressable
              style={[styles.addNoteRow, { backgroundColor: palette.paper2, borderColor: palette.line }]}
              onPress={() => openComposer('note')}
            >
              <Text style={[styles.addNoteText, { color: palette.inkSoft }]}>+ Add a note</Text>
            </Pressable>
          ) : (
            renderBlocks.map(({ b, idx }) => {
              // v418: a seated box renders no card of its own — it
              // sits in its host paragraph (SeatedBlockView, below).
              if (seatedBoxIdx.has(idx)) return null;
              // v419: the Definition term rule styles a term only in
              // the entry's first paragraph — no para before this one.
              const isFirstPara = !entry.blocks.slice(0, idx).some((x) => x.kind === 'para');
              const seats = seatsByHostIdx.get(idx);
              if (seats) {
                return (
                  <SeatedBlockView
                    key={idx}
                    block={b}
                    palette={palette}
                    selection={blockSelectionFor(idx)}
                    firstPara={isFirstPara}
                    seats={seats.map((p) => ({
                      block: entry.blocks[p.boxIndex],
                      selection: blockSelectionFor(p.boxIndex),
                      start: p.start,
                      end: p.end,
                    }))}
                  />
                );
              }
              return (
                <BlockView
                  key={idx}
                  block={b}
                  palette={palette}
                  selection={blockSelectionFor(idx)}
                  firstPara={isFirstPara}
                />
              );
            })
          )}

          {/* v356: the mark cluster renders here only while no verse
              seat holds it — a verse-opened composer carries the
              cluster up beneath its verse in the head (see the verse
              map + renderMarkCluster). One cluster, one seat. */}
          {composerVerse === null ? renderMarkCluster() : null}
        </View>
      ) : null}

      {/* v214/v217: the Living Bubble layer — OTHER PEOPLE's faces
          in the right margin, blooming over the verses. Rendered in
          both modes and whether the entry body is open or closed. */}
      {hasBubbles && props.bubblePiece ? (
        <LivingBubbles
          piece={props.bubblePiece}
          people={props.people}
          profile={props.profile}
          palette={palette}
          open={props.bubbleOpen}
          bloom={props.bloom}
          versesBottom={headH}
          viewportHeight={props.viewportHeight}
          topChrome={props.topChrome}
          bottomReserve={props.bottomReserve}
          entryScreenTop={props.entryScreenTop}
          onToggle={(next) => actions.bubbleToggle(pieceKey, next)}
          onEditLine={(i) => {
            if (props.bubblePiece) editBubbleLine(props.bubblePiece, i);
          }}
          onRemoveLine={(i) => {
            if (props.bubblePiece) removeBubbleLine(props.bubblePiece, i);
          }}
        />
      ) : null}
      {/* v427: each folded lead piece with other-people lines gets
          its own bubble layer in the same right margin, keyed and
          toggled by its own span — nothing written on a lead verse
          is hidden by the fold. */}
      {lead?.pieces.map((p) => {
        if (p.lines.length === 0) return null;
        const pk = entryKey(props.book, props.chapter, p.start, p.end);
        return (
          <LivingBubbles
            key={`lead-bubbles-${p.start}-${p.end}`}
            piece={p}
            people={props.people}
            profile={props.profile}
            palette={palette}
            open={props.leadBubbleOpenKey === pk}
            bloom={props.bloom}
            versesBottom={headH}
            viewportHeight={props.viewportHeight}
            topChrome={props.topChrome}
            bottomReserve={props.bottomReserve}
            entryScreenTop={props.entryScreenTop}
            onToggle={(next) => actions.bubbleToggle(pk, next)}
            onEditLine={(i) => editBubbleLine(p, i)}
            onRemoveLine={(i) => removeBubbleLine(p, i)}
          />
        );
      })}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  // v251: the header is a measured OVERLAY — absolute over the
  // ScrollView, its height reported through onLayout. elevation
  // lifts it above the scrolled content's own raised cards on
  // Android; zIndex covers iOS.
  topwrap: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 30, elevation: 10, borderBottomWidth: 1 },
  topbar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingTop: 8, paddingBottom: 4 },
  topBtn: { padding: 2 },
  topTitle: { fontSize: 18, fontWeight: '700', letterSpacing: -0.2, flex: 1 },
  // v477: the bar's plain icon buttons — a 40px round touch
  // target with NO fill (the v313 tonal app-bar squares and the
  // v404 PDF pill retired with the filled cluster they dressed).
  topIconBtn: { width: 40, height: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  keptPill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingVertical: 7, paddingHorizontal: 12 },
  keptPillText: { fontSize: 12.5, fontWeight: '700' },
  // v477: the overflow menu — a plain card anchored under the ⋮
  // button (its top is set inline from the safe-area inset), and
  // the full-screen scrim that closes it.
  menuScrim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 39 },
  menuCard: { position: 'absolute', right: 12, zIndex: 40, elevation: 12, borderWidth: 1, borderRadius: 14, paddingVertical: 6, minWidth: 188 },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, paddingHorizontal: 14 },
  menuItemText: { fontSize: 14, fontWeight: '600' },
  // v304: the card's chrome is gone — the progress is a 4px thread
  // spanning the header's full width at its bottom edge (track and
  // fill colors inline, as the card's were); the shimmer survives.
  progThread: { height: 4, overflow: 'hidden', position: 'relative' },
  progThreadFill: { height: 4 },
  progShimmer: { position: 'absolute', top: 0, bottom: 0, width: '45%', backgroundColor: 'rgba(255,255,255,0.45)' },
  // v477: the segmented control's own row (the control itself —
  // modeSeg/modeBtn below — keeps its v313 dress; the row only
  // seats it full-width under the bar).
  segRow: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 6 },
  modeBtnGrow: { flex: 1, alignItems: 'center' },
  // v304: the slim row — v477: the range label at its left, the
  // verse row's two quiet text buttons at its right.
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8 },
  metaRange: { flex: 1, fontSize: 12, fontWeight: '600' },
  verseAct: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 6, paddingHorizontal: 4 },
  verseActText: { fontSize: 12.5, fontWeight: '600' },
  // v313: the drawing's segmented control — an OUTLINE track, the
  // chosen half in secondary-container dress (colors inline).
  modeSeg: { flexDirection: 'row', borderRadius: 999, borderWidth: 1, padding: 3, gap: 2 },
  modeBtn: { borderRadius: 999, paddingVertical: 7, paddingHorizontal: 14 },
  modeBtnText: { fontSize: 12.5, fontWeight: '600' },
  page: { paddingHorizontal: 16, paddingTop: 0, paddingBottom: 8 },
  strip: { flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 24, paddingVertical: 12, paddingHorizontal: 16, marginTop: 12 },
  // v234: the strip's family lines — a narrow label rail keeps the
  // COMMENTARY and STUDY chips aligned line over line.
  stripMain: { flex: 1, gap: 4 },
  stripLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stripLabel: { fontSize: 9.5, fontWeight: '800', letterSpacing: 1.1, textTransform: 'uppercase', width: 78 },
  stripText: { fontSize: 12.5, lineHeight: 17, flex: 1 },
  stripLink: { fontWeight: '800', fontSize: 12.5 },
  cover: { alignItems: 'center', paddingTop: 34, paddingBottom: 8 },
  kicker: { fontSize: 10.5, letterSpacing: 2.4, textTransform: 'uppercase', fontWeight: '800', textAlign: 'center' },
  coverH: { fontSize: 47, fontWeight: '800', letterSpacing: -1.4, marginTop: 10, textAlign: 'center' },
  coverBook: { fontStyle: 'italic', fontSize: 19, marginTop: 8, textAlign: 'center' },
  coverNote: { fontSize: 13, lineHeight: 20, textAlign: 'center', marginTop: 16, paddingHorizontal: 12 },
  surfCard: { borderRadius: 28, padding: 16, marginTop: 18 },
  surfHead: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  surfTitle: { fontSize: 15, fontWeight: '800' },
  surfBody: { fontSize: 13.5, lineHeight: 20, marginTop: 8 },
  surfBtns: { flexDirection: 'row', gap: 9, marginTop: 12 },
  surfBtn: { borderWidth: 1.5, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14, alignItems: 'center' },
  surfBtnPrimary: { borderWidth: 0 },
  surfBtnPrimaryText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  doorway: { marginTop: 14, paddingHorizontal: 16 },
  // v313: the drawing's doors — secondary-container pills at
  // 10/15 padding, 13.5/600 (colors inline). v477: one even row —
  // no wrap, no centring; each door takes an equal share (flex 1)
  // and centres its own contents.
  doorBtns: { flexDirection: 'row', gap: 8 },
  doorBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 999, paddingVertical: 10, paddingHorizontal: 8 },
  doorBtnText: { fontSize: 13.5, fontWeight: '600' },
  block: { marginTop: 30 },
  label: { fontSize: 10.5, letterSpacing: 2.2, textTransform: 'uppercase', fontWeight: '800', marginBottom: 12 },
  bodyPara: { fontSize: 15, lineHeight: 25.5, marginBottom: 12 },
  // v390: the font-only halves of bodyPara / openerPara for the
  // selectable path (the one native Text carries textStyle —
  // margins ride the styles.paraGap wrapper instead).
  bodyWords: { fontSize: 15, lineHeight: 25.5 },
  paraGap: { marginBottom: 12 },
  // v311: the chapter opener's head — face + name, the plain
  // CHAPTER OPENER word right-aligned (text, never a badge chip).
  openerHead: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 10 },
  openerName: { fontSize: 13.5, fontWeight: '700', flexShrink: 1 },
  openerTag: { marginLeft: 'auto', fontSize: 11, fontWeight: '700', letterSpacing: 1.6, textTransform: 'uppercase' },
  openerPara: { fontSize: 16, lineHeight: 25, marginBottom: 12 },
  openerWords: { fontSize: 16, lineHeight: 25 },
  refCallout: { borderLeftWidth: 3, borderRadius: 4, paddingVertical: 12, paddingHorizontal: 15, marginVertical: 12 },
  refQuote: { fontStyle: 'italic', fontSize: 14, lineHeight: 23 },
  contentsHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  tocNote: { fontSize: 11 },
  tocRow: { flexDirection: 'row', alignItems: 'baseline', gap: 9, paddingVertical: 7 },
  tocNum: { fontWeight: '800', fontSize: 12.5, width: 22 },
  tocTitle: { fontWeight: '600', fontSize: 14.5 },
  leader: { flex: 1, borderBottomWidth: 1, borderStyle: 'dotted', minWidth: 14 },
  tocRange: { fontSize: 11.5 },
  // v559: the section-read dress at the approved drawing's measure
  // (section-read-mockups-v3.html) — the contents rows gain the
  // drawing's 6px inset so the marked row's wash has its ground;
  // the disc is the drawing's 20px filled check; the count line
  // and the meta Read pill sit at the drawing's sizes.
  // v561: the toggle seat is a cluster — the bubble (a 23px ring
  // in the book colour while unread, the 20px filled disc once
  // read) with the number standing beside it, centred against the
  // row; with its hit slop the door measures ≥44px in both axes
  // in both states.
  tocRowPad: { paddingHorizontal: 6 },
  tocToggle: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', gap: 6 },
  tocBubble: { width: 23, height: 23, borderRadius: 999, borderWidth: 2 },
  tocCheckDisc: { width: 20, height: 20, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  tocJump: { flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: 9 },
  secCount: { fontSize: 12, textAlign: 'right', paddingTop: 8, paddingRight: 2 },
  secReadPill: { flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: 999, paddingVertical: 3, paddingLeft: 7, paddingRight: 9 },
  secReadPillText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '700' },
  // v311: the section card at the drawing's measure (r16, 18px
  // padding) — tonal in With-notes, plain card in Read-only.
  sectionCard: { borderRadius: 16, paddingTop: 18, paddingHorizontal: 18, paddingBottom: 10, marginTop: 14 },
  entry: { borderRadius: 10 },
  // v507: the margin marker's furniture, at the drawing's measure —
  // the passage indents 30px, the 3px rail rides at its left with
  // its centre under the 23px disc's centre, and the head is the
  // drawing's small caps line in the book's primary.
  entryStopPad: { paddingLeft: 30 },
  stopRail: { position: 'absolute', left: 10, width: 3, borderRadius: 3 },
  stopDisc: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 23,
    height: 23,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  stopDiscNum: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '800' },
  stopHead: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: 1,
    marginBottom: 5,
  },
  // v214: an entry whose bubbles are open lifts above its neighbours
  // so the bloomed cards paint over the verses below, mockup-style.
  // v217: zIndex only — the v214 elevation: 30 made Android paint a
  // hard-edged shadow silhouette of the whole (transparent) entry,
  // which read on his phone as a white slab behind the open card.
  entryOpen: { zIndex: 30 },
  entryHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 13, paddingHorizontal: 2 },
  // v214: entries carrying bubbles indent their verses to clear the
  // margin faces (the mockup's 44px entry inset). v244: the faces
  // grew to 51, so the inset grows with them.
  entryHeadBubbled: { paddingRight: 66 },
  heartSlot: { width: 20, alignItems: 'center', paddingTop: 5 },
  // v352: the rail styles (vnumBig / vnumRange / vnumTap) are gone
  // with the rail itself — the inline supTap span is the only
  // numeral the head carries now, in both modes.
  // v352: the verses stood as separate blocks (a 12 gap between
  // verse blocks). v425 supersedes the separation, by Jonathan's
  // Nov 3 order: the head's verses FLOW as one passage — a row
  // container with wrap, the verse items packing left to right
  // and wrapping at verse seams; the 5 column gap is the single
  // space the desk puts between verses. No row gap: the text's
  // own 26.5 leading carries the lines.
  entryVerses: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', columnGap: 5 },
  // v425: a verse's seat in the flow — it shrinks as its line
  // demands (a long verse wraps inside its own element), and it
  // never grows: the passage's measure belongs to the words as
  // written, verse after verse.
  verseBlock: { flexShrink: 1 },
  // v425: the verse seat in the flow — a full-width basis splits
  // the passage at the tapped verse: the composer stands on its
  // own line immediately after that verse's element.
  verseSeatFlow: { flexBasis: '100%', flexShrink: 0 },
  // v425: the head's tail slot for the entry's one fold chevron —
  // the heartSlot's mirror (25 wide against its 20: the chevron
  // glyph is 19 with its hitSlop riding free).
  chevSlot: { width: 25, alignItems: 'center' },
  // v313: the verse type at the drawing's weight — 17.5 at
  // fontWeight 450 (RN steps to 500); the size and leading were
  // already the drawing's.
  entryVerse: { fontSize: 17.5, fontWeight: '500', lineHeight: 26.5 },
  // v217: the tint-selection handle is now an inline superscript
  // span inside the verse text (see the head render) — a text style,
  // no longer an in-flow rail with width of its own.
  supTap: { fontSize: 10.5, fontWeight: '800' },
  // v217: his own lines' in-flow column — the same measure as the
  // entry body, at the full text width (no bubble inset, ever).
  // v352: the measure moved with the rail's removal — verses now
  // start at x=32 in the entry (was 82: rail 40 + its gap 10 are
  // gone), and the notes keep their exact relationship, beginning
  // one head-gap (10) left of the verse text: 72 -> 22.
  selfLines: { marginLeft: 22, paddingRight: 4, paddingBottom: 6 },
  entryBody: { marginLeft: 22, paddingRight: 4, paddingBottom: 14 },
  // v357: the empty verse's one quiet door to a note.
  addNoteRow: { borderWidth: 1, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12, marginBottom: 10 },
  addNoteText: { fontSize: 13.5, fontWeight: '600' },
  markbar: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', borderTopWidth: 1, paddingTop: 11, marginTop: 4 },
  markBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 6, paddingHorizontal: 9, borderRadius: 999 },
  markBtnText: { fontSize: 12.5, fontWeight: '700' },
  swatches: { flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 'auto' },
  swatch: { width: 19, height: 19, borderRadius: 999 },
  tintLabel: { fontSize: 11, fontWeight: '600' },
  catRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  catChip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderRadius: 999, paddingVertical: 4, paddingHorizontal: 9 },
  catDot: { width: 8, height: 8, borderRadius: 4 },
  catChipText: { fontSize: 11, fontWeight: '700' },
  composer: { borderWidth: 1, borderRadius: 24, padding: 14, marginTop: 12 },
  composerLabel: { fontSize: 10.5, fontWeight: '800', letterSpacing: 1.6, textTransform: 'uppercase', marginBottom: 8 },
  composerInput: { fontSize: 14.5, lineHeight: 21, minHeight: 44, textAlignVertical: 'top' },
  composerHint: { fontSize: 11.5, lineHeight: 16, marginTop: 8 },
  composerBtns: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 14, marginTop: 8 },
  composerDelete: { marginRight: 'auto', paddingVertical: 4 },
  addBtn: { borderRadius: 999, paddingVertical: 7, paddingHorizontal: 16 },
  addBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  loading: { textAlign: 'center', fontSize: 13.5, marginTop: 26 },
  footNote: { fontSize: 12, lineHeight: 18, marginTop: 34, textAlign: 'center' },
  // v250: the mockup's dark pill — near-black in the seed's hue
  // (background inline), carrying the gold XP chip.
  markReadBtn: {
    marginTop: 20,
    // v313: the drawing's read button spans the text width.
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 22,
    paddingVertical: 16,
    borderRadius: 999,
  },
  markReadText: { fontWeight: '700', fontSize: 15.5 },
  xpChip: { borderRadius: 999, paddingVertical: 4, paddingHorizontal: 10 },
  xpChipText: { fontSize: 12.5, fontWeight: '800' },
  footRead: { marginTop: 20, alignItems: 'stretch' },
  footReadPill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 999, paddingVertical: 16 },
  footReadLine: { fontWeight: '700', fontSize: 15.5 },
  footReadSub: { fontSize: 12, lineHeight: 18, marginTop: 8, textAlign: 'center' },
  chapterNav: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 18, gap: 10 },
  navBtn: { borderWidth: 1.5, borderRadius: 999, paddingVertical: 9, paddingHorizontal: 16 },
  navOff: { opacity: 0.35 },
  // v477: the Verses FAB styles are gone with the FAB itself.
});
