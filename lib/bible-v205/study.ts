// ─── v205 study states — his Write → Complete → ReStudy pipeline ────────────
// v206 — HIS RULING: "Clear them — only my app progress counts." The
// v205 build seeded this store from his Notion Studies databases and
// asserted the imported states as his progress (the Books view even
// called them "the true state of its chapters"). They were not the
// chapters he counts as studied. From v206 a chapter's state comes
// ONLY from what he did in the app: his overrides (every in-app status
// change is one) and the queues he builds himself. The Notion seed is
// empty (study-seed.ts ships inert) and chapterStatus never consults
// it. Reading a chapter changes nothing — states move only when he
// moves them.
// v228 — HIS RULING: TWO honest marks. The status pipeline above is,
// and always secretly was, the NOTES-WRITTEN track ("Complete" = the
// commentary notes for the chapter are finished; shared with the
// studio). READING is a separate track of its own — `reads` below, a
// per-chapter read date — set only by Mark as Read, never implied by
// a notes state, and implying nothing back.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCurrentBook, getLastReadPosition, loadUnifiedBible, type UnifiedBibleState } from '../bible-unified';
import type { QueueItem, StudyStatus } from './types';

export const STUDY_KEY = 'prayercircle.bible.v205.study.v1';

/** v211: the reading position, kept in THIS store — the Bible section
 * runs entirely on the new setup now (his probe: "the buttons are all
 * connected to the new setup right?"). The legacy unified store seeded
 * the position exactly once (see seedReadingPosition below) and is
 * never read for Bible position again. */
export interface LastReadMark {
  book: string;
  chapter: number;
  /** ISO date (YYYY-MM-DD) the chapter was completed; '' if unknown. */
  date: string;
}

export interface StudyState {
  /** "Book|chapter" -> status override — every state he has set in-app.
   * v228: this is the NOTES-WRITTEN track, nothing else. */
  overrides: Record<string, StudyStatus>;
  /** v228: "Book|chapter" -> ISO date (YYYY-MM-DD) he marked the
   * chapter READ. The reading track — independent of `overrides` in
   * both directions. Absent key = not read. */
  reads: Record<string, string>;
  /** v559: "Book|chapter|start-end" -> ISO date (YYYY-MM-DD) he
   * marked that SECTION read. v565 (his Dec 3 refinement): the
   * check-off unit is the SET (entry), not the section — this
   * field is now the LEGACY track, kept only so the marks made
   * under v559–v564 survive the load and can be expanded into
   * the set track (expandSectionReadsToEntries below, run by the
   * chapter page when the chapter's entries are known). Nothing
   * writes it anymore. It still rides the DATA backup inside the
   * study-state JSON exactly as `reads` does. */
  sectionReads?: Record<string, string>;
  /** v565: "Book|chapter|start-end" -> ISO date (YYYY-MM-DD) he
   * marked that SET (entry — one note grouping: a lone verse is
   * its own set) read. A set's identity is its verse range, the
   * same key shape the section track used. Sections and chapters
   * are aggregates over this track (a section stands read when
   * every set inside it stands read); marking every set of a
   * chapter completes the chapter through the chapter door
   * (applySetMark / applySectionSetToggle below). Optional in
   * the type like the other later-added fields: the seed and
   * the loader always write it, and the helpers below read an
   * absent track as empty. */
  entryReads?: Record<string, string>;
  /** Chapters he has queued to write, in the app. */
  writeQueue: QueueItem[];
  /** Chapters he has queued to re-study, in the app. */
  restudyQueue: QueueItem[];
  /** v211: the book he is currently studying (set from the Books
   * view's Current pill), or null when he has not chosen one. */
  currentBook: string | null;
  /** v211: the last chapter he completed, with the date — written
   * ONLY by a transition into Complete (rewards.ts). */
  lastRead: LastReadMark | null;
  /** True once his pre-v205 in-app check-offs have been merged in. */
  migratedUnified?: boolean;
  /** v206: true once the one-time cleanup has stripped any v205-era
   * Notion-seeded queue entries out of a stored state. */
  clearedNotionSeed?: boolean;
  /** v211: true once the reading position has been seeded from the
   * legacy unified store (a one-time import; never repeated). */
  positionSeeded?: boolean;
}

export function chapterKey(book: string, chapter: number): string {
  return `${book}|${chapter}`;
}

// ─── The v206 cleanup ────────────────────────────────────────────────────────
// An install that ran v205 already persisted the imported Current/Next
// queues under STUDY_KEY. These snapshots are the EXACT lists v205
// seeded (his Next and Current databases named the same seven Johannine
// chapters) — kept here for one purpose only: recognizing the imported
// entries in a stored v205 state so the cleanup can strip them. They
// are never read as state, never shown, and once a state carries
// clearedNotionSeed this list is never consulted again. An entry he
// re-added by hand in v205 that is identical to an imported one is
// indistinguishable from the import — the ruling clears it with the
// rest, and he can re-add it in-app in one tap.
const V205_NOTION_QUEUE_SNAPSHOT: QueueItem[] = [
  { book: '3 John', chapter: 1 },
  { book: '2 John', chapter: 1 },
  { book: '1 John', chapter: 5 },
  { book: '1 John', chapter: 4 },
  { book: '1 John', chapter: 3 },
  { book: '1 John', chapter: 2 },
  { book: '1 John', chapter: 1 },
];

function isNotionSeedEntry(item: QueueItem): boolean {
  return V205_NOTION_QUEUE_SNAPSHOT.some((s) => s.book === item.book && s.chapter === item.chapter);
}

/** Pure: remove the v205 Notion-seeded queue entries from a state and
 * stamp it cleaned. Overrides and migrated completes are untouched —
 * they are his app progress. */
export function stripNotionSeedQueues(state: StudyState): StudyState {
  return {
    ...state,
    writeQueue: state.writeQueue.filter((q) => !isNotionSeedEntry(q)),
    restudyQueue: state.restudyQueue.filter((q) => !isNotionSeedEntry(q)),
    clearedNotionSeed: true,
  };
}

export function seedStudyState(): StudyState {
  // Born clean: no imported statuses, no imported queues — nothing to
  // strip, so the cleanup flag starts set. The position starts empty;
  // positionSeeded is deliberately left unset so the first load runs
  // the one-time position import (a truly fresh install imports
  // nothing — the unified store has no current book and no reads).
  return {
    overrides: {},
    reads: {},
    sectionReads: {},
    entryReads: {},
    writeQueue: [],
    restudyQueue: [],
    currentBook: null,
    lastRead: null,
    clearedNotionSeed: true,
  };
}

/** v228: normalize the stored read track — "Book|chapter" -> ISO date.
 * Anything malformed (non-record, non-string or non-date values) is
 * dropped entry by entry; a pre-v228 record has no field at all and
 * loads as an empty track. */
export function normalizeReads(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) out[key] = value;
  }
  return out;
}

/** v559: normalize a stored range-read track —
 * "Book|chapter|start-end" -> ISO date. Keys are re-built from
 * their parsed parts (book names never contain '|'), so a stored
 * key that does not parse to a real range, or whose value is not
 * an ISO date, drops entry by entry; a record from before the
 * track existed has no field at all and loads as an empty track.
 * Serves the legacy section track and (v565) the set track,
 * which share the key shape. */
export function normalizeSectionReads(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) continue;
    const match = /^(.+)\|(\d+)\|(\d+)-(\d+)$/.exec(key);
    if (!match) continue;
    const chapter = Number(match[2]);
    const start = Number(match[3]);
    const end = Number(match[4]);
    if (start < 1 || end < start) continue;
    out[`${match[1]}|${chapter}|${start}-${end}`] = value;
  }
  return out;
}

/** Normalize a stored lastRead mark; anything malformed becomes null. */
function normalizeLastRead(raw: unknown): LastReadMark | null {  if (!raw || typeof raw !== 'object') return null;
  const mark = raw as { book?: unknown; chapter?: unknown; date?: unknown };
  if (typeof mark.book !== 'string' || typeof mark.chapter !== 'number' || !Number.isFinite(mark.chapter)) return null;
  return { book: mark.book, chapter: mark.chapter, date: typeof mark.date === 'string' ? mark.date : '' };
}

export async function loadStudyState(): Promise<StudyState> {
  let state: StudyState;
  let dirty = false;
  try {
    const raw = await AsyncStorage.getItem(STUDY_KEY);
    if (!raw) state = seedStudyState();
    else {
      const parsed = JSON.parse(raw) as StudyState;
      if (!parsed || typeof parsed !== 'object' || !parsed.overrides) state = seedStudyState();
      else {
        state = {
          overrides: parsed.overrides ?? {},
          // v228: pre-v228 records have no read track — it loads empty.
          reads: normalizeReads(parsed.reads),
          // v559: pre-v559 records have no section track — empty.
          sectionReads: normalizeSectionReads((parsed as { sectionReads?: unknown }).sectionReads),
          // v565: pre-v565 records have no set track — empty.
          entryReads: normalizeSectionReads((parsed as { entryReads?: unknown }).entryReads),
          writeQueue: Array.isArray(parsed.writeQueue) ? parsed.writeQueue : [],
          restudyQueue: Array.isArray(parsed.restudyQueue) ? parsed.restudyQueue : [],
          // v211: pre-v211 records have no position fields — they
          // normalize to nulls and the one-time seed below fills them.
          currentBook: typeof parsed.currentBook === 'string' ? parsed.currentBook : null,
          lastRead: normalizeLastRead(parsed.lastRead),
          migratedUnified: parsed.migratedUnified === true,
          clearedNotionSeed: parsed.clearedNotionSeed === true,
          positionSeeded: parsed.positionSeeded === true,
        };
      }
    }
  } catch {
    state = seedStudyState();
  }
  // v206 one-time cleanup: a stored v205 state still carries the
  // imported queues — strip exactly those entries, keep the rest.
  if (!state.clearedNotionSeed) {
    state = stripNotionSeedQueues(state);
    dirty = true;
  }
  if (!state.migratedUnified) {
    const merged = await migrateUnifiedProgress(state);
    state = merged.state;
    dirty = true;
  }
  // v211 one-time position seed: the last time the legacy unified
  // store is ever read for Bible position (see seedReadingPosition).
  if (!state.positionSeeded) {
    state = await seedReadingPosition(state);
    dirty = true;
  }
  if (dirty) await saveStudyState(state);
  return state;
}

export async function saveStudyState(state: StudyState): Promise<void> {
  try {
    await AsyncStorage.setItem(STUDY_KEY, JSON.stringify(state));
  } catch {
    // In-memory state still carries the session.
  }
}

/** The chapter's true current state: his in-app override, else the
 * word of a queue HE built in the app, else none. (v206: the Notion
 * seed is never consulted — there is nothing imported left to say.) */
export function chapterStatus(state: StudyState, book: string, chapter: number): StudyStatus {
  const override = state.overrides[chapterKey(book, chapter)];
  if (override) return override;
  if (state.restudyQueue.some((q) => q.book === book && q.chapter === chapter)) return 'restudy';
  if (state.writeQueue.some((q) => q.book === book && q.chapter === chapter)) return 'write';
  return 'none';
}

export function setChapterStatus(state: StudyState, book: string, chapter: number, status: StudyStatus): StudyState {
  const next: StudyState = {
    ...state,
    overrides: { ...state.overrides, [chapterKey(book, chapter)]: status },
    writeQueue: state.writeQueue.filter((q) => !(q.book === book && q.chapter === chapter)),
    restudyQueue: state.restudyQueue.filter((q) => !(q.book === book && q.chapter === chapter)),
  };
  if (status === 'write') next.writeQueue = [...next.writeQueue, { book, chapter }];
  if (status === 'restudy') next.restudyQueue = [...next.restudyQueue, { book, chapter }];
  return next;
}

export function queueContains(queue: QueueItem[], book: string, chapter: number): boolean {
  return queue.some((q) => q.book === book && q.chapter === chapter);
}

// ─── v228: the READ track — independent of the notes states ─────────────────
// A chapter is "read" when he marked it read (reader foot, book grid,
// or a studioStates import) — the date is the mark. Setting a notes
// state never creates a read mark; a read mark never moves a notes
// state. The two tracks share a store and nothing else.

/** The chapter's read date (ISO, YYYY-MM-DD), or null when unread. */
export function chapterReadDate(state: StudyState, book: string, chapter: number): string | null {
  return state.reads[chapterKey(book, chapter)] ?? null;
}

/** Pure: stamp the chapter read on the given ISO date. */
export function setChapterRead(state: StudyState, book: string, chapter: number, dateISO: string): StudyState {
  return { ...state, reads: { ...state.reads, [chapterKey(book, chapter)]: dateISO } };
}

/** Pure: remove the chapter's read mark. XP is never revoked — that
 * discipline lives in rewards.ts; this is only the mark. */
export function clearChapterRead(state: StudyState, book: string, chapter: number): StudyState {
  if (!(chapterKey(book, chapter) in state.reads)) return state;
  const reads = { ...state.reads };
  delete reads[chapterKey(book, chapter)];
  return { ...state, reads };
}

// ─── v559→v565: the SET READ track ──────────────────────────────────────────
// Per-set read marking in the reader (his Dec 1 ask; v565, his
// Dec 3 refinement, looking at Hebrews 2: within a section his
// verses stand in SETS — the note groupings — and the set is
// the check-off unit: "Can we make the verse itself tappable
// to cross off those verses?"). A set is one entry: a note
// grouping, a folded lead-in's own span, a lone verse, or one
// of the per-verse entries a bare/read-only chapter chunks
// into — every verse belongs to some set, so coverage is
// total. One door toggles a set in the reader: a plain tap on
// the set's FIRST verse (his ruling — taps landing anywhere
// else in the text stay inert, so a scroll-stopping touch can
// never silently check a set off). Sections and chapters are
// AGGREGATES over this track:
//   · a section stands read when every set inside it stands
//     read — its contents-list bubble fills then, its band
//     title takes the struck dress then, and tapping the
//     contents bubble checks/unchecks every set in the section
//     at once (applySectionSetToggle);
//   · marking the LAST unmarked set of a chapter completes
//     the chapter — the caller runs the existing chapter door
//     (markChapterRead) on the returned state, so the Journal
//     line, the header Read pill, tallies and queue behave
//     exactly as a manual mark;
//   · un-marking any set while the chapter's sets are no
//     longer all marked clears the chapter read — the caller
//     runs unmarkChapterRead; the Journal line survives (the
//     v554 rule lives in that door: un-marking never deletes
//     the line).
// Scrolling never marks anything (the v559 auto-mark door was
// removed in v564 at his word and stays removed).

/** One range's identity in the reader's own model: a section's
 * or a set's verse range. */
export interface SectionRange {
  start: number;
  end: number;
}

/** The range-read key: "Book|chapter|start-end" — the shape the
 * legacy section track and the set track share. */
export function sectionKey(book: string, chapter: number, start: number, end: number): string {
  return `${chapterKey(book, chapter)}|${start}-${end}`;
}

/** The set's read date (ISO, YYYY-MM-DD), or null when unmarked. */
export function setReadDate(
  state: StudyState,
  book: string,
  chapter: number,
  start: number,
  end: number,
): string | null {
  return state.entryReads?.[sectionKey(book, chapter, start, end)] ?? null;
}

/** Pure: stamp the set read on the given ISO date. A standing
 * mark keeps its first date (the chapter track's discipline). */
export function setSetRead(
  state: StudyState,
  book: string,
  chapter: number,
  start: number,
  end: number,
  dateISO: string,
): StudyState {
  const key = sectionKey(book, chapter, start, end);
  const track = state.entryReads ?? {};
  if (track[key]) return state;
  return { ...state, entryReads: { ...track, [key]: dateISO } };
}

/** Pure: remove the set's read mark. */
export function clearSetRead(
  state: StudyState,
  book: string,
  chapter: number,
  start: number,
  end: number,
): StudyState {
  const key = sectionKey(book, chapter, start, end);
  const track = state.entryReads ?? {};
  if (!(key in track)) return state;
  const entryReads = { ...track };
  delete entryReads[key];
  return { ...state, entryReads };
}

/** How many of the given sets stand marked. */
export function markedSetCount(
  state: StudyState,
  book: string,
  chapter: number,
  sets: SectionRange[],
): number {
  return sets.filter((s) => setReadDate(state, book, chapter, s.start, s.end) !== null).length;
}

/** True when the list is non-empty and every set stands marked. */
export function allSetsMarked(
  state: StudyState,
  book: string,
  chapter: number,
  sets: SectionRange[],
): boolean {
  return sets.length > 0 && markedSetCount(state, book, chapter, sets) === sets.length;
}

/** True when the section's own set list is non-empty and every
 * set inside it stands marked — the section aggregate the
 * contents bubble, the band dress and the count all read. */
export function sectionFullyMarked(
  state: StudyState,
  book: string,
  chapter: number,
  sectionSets: SectionRange[],
): boolean {
  return allSetsMarked(state, book, chapter, sectionSets);
}

/** How many of the given sections stand FULLY marked (every set
 * inside read) — the "n of N sections" count, computed from the
 * sets underneath, exactly the shape it always had. */
export function fullyMarkedSectionCount(
  state: StudyState,
  book: string,
  chapter: number,
  sections: { entries: SectionRange[] }[],
): number {
  return sections.filter((s) => sectionFullyMarked(state, book, chapter, s.entries)).length;
}

/** v565 migration: expand this chapter's LEGACY section marks
 * (v559–v564) into the set track — every entry inside a marked
 * section's range takes the section mark's date (he read those
 * verses; that is what his mark meant), and the legacy keys for
 * this chapter retire. A standing set mark keeps its own first
 * date. Other chapters' legacy keys are untouched — each
 * chapter migrates when it is opened and its entries are
 * known. Returns the SAME state by reference when there is
 * nothing to expand (or no entries to expand into), so callers
 * can persist only on a real change. */
export function expandSectionReadsToEntries(
  state: StudyState,
  book: string,
  chapter: number,
  entries: SectionRange[],
): StudyState {
  const legacy = state.sectionReads ?? {};
  const prefix = `${chapterKey(book, chapter)}|`;
  const legacyKeys = Object.keys(legacy).filter((k) => k.startsWith(prefix));
  if (legacyKeys.length === 0 || entries.length === 0) return state;
  let entryReads = state.entryReads ?? {};
  let copied = false;
  const sectionReads = { ...legacy };
  for (const key of legacyKeys) {
    const match = /\|(\d+)-(\d+)$/.exec(key);
    if (match) {
      const rangeStart = Number(match[1]);
      const rangeEnd = Number(match[2]);
      for (const entry of entries) {
        if (entry.start < rangeStart || entry.end > rangeEnd) continue;
        const entryKey = sectionKey(book, chapter, entry.start, entry.end);
        if (entryReads[entryKey]) continue;
        if (!copied) {
          entryReads = { ...entryReads };
          copied = true;
        }
        entryReads[entryKey] = legacy[key];
      }
    }
    delete sectionReads[key];
  }
  return { ...state, sectionReads, entryReads };
}

/** What the caller must run through the chapter door after a
 * set-track change: 'mark' completes the chapter, 'clear'
 * un-completes it, null leaves the chapter track alone. */
export type SectionChapterDoor = 'mark' | 'clear' | null;

export interface SectionMarkResult {
  /** The state with the set track applied. The chapter door
   * (when named) is run on THIS state, so its own save persists
   * the set marks with the chapter mark in one write. */
  state: StudyState;
  chapterDoor: SectionChapterDoor;
}

/** The chapter consequence of a set-track change, judged against
 * the chapter's FULL set list: completing the last unmarked set
 * of an unread chapter names 'mark'; leaving a read chapter
 * with any set unmarked names 'clear'. */
function chapterDoorFor(
  next: StudyState,
  book: string,
  chapter: number,
  allSets: SectionRange[],
): SectionChapterDoor {
  const all = allSetsMarked(next, book, chapter, allSets);
  if (all && chapterReadDate(next, book, chapter) === null) return 'mark';
  if (!all && chapterReadDate(next, book, chapter) !== null) return 'clear';
  return null;
}

/** Pure: toggle ONE set (the first-verse tap) and report the
 * chapter consequence against the chapter's full set list. */
export function applySetMark(
  state: StudyState,
  book: string,
  chapter: number,
  set: SectionRange,
  marked: boolean,
  allSets: SectionRange[],
  dateISO: string,
): SectionMarkResult {
  const next = marked
    ? setSetRead(state, book, chapter, set.start, set.end, dateISO)
    : clearSetRead(state, book, chapter, set.start, set.end);
  if (next === state) return { state, chapterDoor: null };
  return { state: next, chapterDoor: chapterDoorFor(next, book, chapter, allSets) };
}

/** Pure: the contents-list bubble's toggle — check or uncheck
 * EVERY set in the section at once. A section standing fully
 * marked unchecks; any other section checks in full (standing
 * marks keep their first dates). The chapter consequence is
 * judged against the chapter's full set list, as above. */
export function applySectionSetToggle(
  state: StudyState,
  book: string,
  chapter: number,
  sectionSets: SectionRange[],
  allSets: SectionRange[],
  dateISO: string,
): SectionMarkResult {
  if (sectionSets.length === 0) return { state, chapterDoor: null };
  const marking = !sectionFullyMarked(state, book, chapter, sectionSets);
  let next = state;
  for (const set of sectionSets) {
    next = marking
      ? setSetRead(next, book, chapter, set.start, set.end, dateISO)
      : clearSetRead(next, book, chapter, set.start, set.end);
  }
  if (next === state) return { state, chapterDoor: null };
  return { state: next, chapterDoor: chapterDoorFor(next, book, chapter, allSets) };
}

/** Both marks for one chapter — the book grid's data in one call:
 * the notes-written status and the read date, side by side, neither
 * derived from the other. */
export function chapterMarks(
  state: StudyState,
  book: string,
  chapter: number,
): { status: StudyStatus; readDate: string | null } {
  return { status: chapterStatus(state, book, chapter), readDate: chapterReadDate(state, book, chapter) };
}

// ─── The display model — "Read means Read" ──────────────────────────────────
// v233 (2026-10-24) ruled that a NOTELESS chapter with a stored
// Complete should DISPLAY as Read: Complete was a claim about notes,
// so on a chapter with no notes the headline fell to the read state.
// That rule predates the v305 reads store — it painted read marks
// (the grid ribbon, the "Read" pill) that Jonathan never set, driven
// by the writing channel, so the Read toggle, which controls the
// store alone, could never clear them. v329 (2026-10-28, his
// Ecclesiastes report at 23:22: "Why is marking these complete also
// marking them as read? And I can't turn it off...") supersedes that
// clause under his settled model of the same day: Complete = Written,
// Read = read — two independent channels. Now `displayRead` is true
// ONLY when a real read mark exists in the store, and the headline
// falls to 'read' only on a noteless chapter carrying NO writing
// status (none / not-started — the one unset state) whose one mark
// is the read mark. A noteless Complete presents as Complete — its
// writing status — with no read ribbon, pill, or line, exactly as a
// noted chapter does. The stored state itself is still never deleted
// or rewritten by the display: the interpretation lives here, in the
// display layer only. `noted` is computed by the caller from the data
// layer (chapterHasNotes in studio-import.ts) so this module stays a
// pure function of the study store plus that one fact.

export interface ChapterDisplayMarks {
  /** The stored notes-written status, verbatim. */
  status: StudyStatus;
  /** The stored read date, verbatim. */
  readDate: string | null;
  /** True when the chapter carries notes (shipped or imported). */
  noted: boolean;
  /** True when the chapter should present as READ: it carries a
   * real read mark in the store. Nothing else — a stored Complete,
   * noted or not, never implies read (v329). */
  displayRead: boolean;
  /** What the headline pill says: 'read' only on a noteless chapter
   * with no writing status whose one mark is a real read mark;
   * otherwise the stored notes status rules. */
  headline: 'read' | 'status';
  /** The notes-state editor renders only where notes exist. */
  showNotesEditor: boolean;
}

export function chapterDisplayMarks(
  state: StudyState,
  book: string,
  chapter: number,
  noted: boolean,
): ChapterDisplayMarks {
  const status = chapterStatus(state, book, chapter);
  const readDate = chapterReadDate(state, book, chapter);
  // v329: the v233 clause `|| (!noted && status === 'complete')` is
  // gone — Read means Read, and only a read mark says so.
  const displayRead = readDate !== null;
  return {
    status,
    readDate,
    noted,
    displayRead,
    headline:
      !noted && displayRead && (status === 'none' || status === 'not-started') ? 'read' : 'status',
    showNotesEditor: noted,
  };
}

const READ_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-10-24" -> "Oct 24, 2026" for the ✓ Read lines; '' when the
 * string is not an ISO date. Pure string work — no timezone drift. */
export function formatReadDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return '';
  const month = READ_MONTHS[Number(m[2]) - 1];
  if (!month) return '';
  return `${month} ${Number(m[3])}, ${m[1]}`;
}

// ─── Migration: his pre-v205 check-offs ──────────────────────────────────────
// The old Personal Study kept its progress in the unified Bible store
// (and, behind it, the older bibleReadingProgress id list). Those are
// HIS in-app check-offs — under the v206 ruling they are exactly what
// counts, so the merge is unchanged: every read chapter becomes
// Complete in the new states. Runs once, the first time the new study
// store loads; everything it changes is recorded so the merge is
// auditable. (v205 also recorded "conflicts" against the Notion seed;
// with the seed cleared there is nothing left to conflict with — the
// field stays in the result shape, always empty.)

export interface MigrationConflict {
  book: string;
  chapter: number;
  /** v205 only: what the Notion seed said. Never populated in v206. */
  seedStatus: StudyStatus;
}

export interface MigrationResult {
  state: StudyState;
  /** Chapters his in-app check-offs newly marked Complete. */
  migrated: QueueItem[];
  /** Always empty since v206 — kept for the v205 result shape. */
  conflicts: MigrationConflict[];
}

/** Pure merge — the storage wrapper below feeds it his legacy reads. */
export function mergeUnifiedReads(state: StudyState, readChapters: QueueItem[]): MigrationResult {
  let next: StudyState = { ...state, migratedUnified: true };
  const migrated: QueueItem[] = [];
  const conflicts: MigrationConflict[] = [];
  const seen = new Set<string>();
  for (const { book, chapter } of readChapters) {
    const id = `${book}|${chapter}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const before = chapterStatus(next, book, chapter);
    if (before === 'complete') continue;
    next = setChapterStatus(next, book, chapter, 'complete');
    migrated.push({ book, chapter });
  }
  return { state: next, migrated, conflicts };
}

/** Parse the oldest store's ids ("Genesis-3") back into chapters. */
export function parseLegacyReadIds(ids: unknown): QueueItem[] {
  if (!Array.isArray(ids)) return [];
  const out: QueueItem[] = [];
  for (const id of ids) {
    if (typeof id !== 'string') continue;
    const cut = id.lastIndexOf('-');
    if (cut <= 0) continue;
    const chapter = parseInt(id.slice(cut + 1), 10);
    if (Number.isFinite(chapter) && chapter >= 1) out.push({ book: id.slice(0, cut), chapter });
  }
  return out;
}

// ─── v211: the reading position lives here now ───────────────────────────────
// The pre-v211 Personal Study card derived its position (current book,
// last read, next chapter) from the LEGACY unified store, while status
// changes in the new UI wrote only this store — so completing chapters
// never advanced the card. From v211 the position is a field of THIS
// state: setCurrentBook (Books view) writes currentBook, and
// transitionChapterStatus (rewards.ts) writes lastRead on every
// transition into Complete. The unified store's only remaining role is
// the one-time seed below, which preserves the exact spot he was at
// when the switch flipped.

/** Pure: the position the legacy unified store would seed — its
 * 'current' book, and its latest read (most recent readDate wins; the
 * same computation the old card's Last time line used). */
export function deriveSeedPosition(unified: UnifiedBibleState): { currentBook: string | null; lastRead: LastReadMark | null } {
  const pos = getLastReadPosition(unified);
  return {
    currentBook: getCurrentBook(unified),
    lastRead: pos ? { book: pos.book, chapter: pos.chapter, date: pos.date ?? '' } : null,
  };
}

/** One-time import, guarded by positionSeeded: only runs while BOTH
 * position fields are still empty; either way the flag is set and the
 * unified store is never consulted for position again. */
export async function seedReadingPosition(state: StudyState): Promise<StudyState> {
  if (state.currentBook != null || state.lastRead != null) {
    return { ...state, positionSeeded: true };
  }
  try {
    const unified = await loadUnifiedBible();
    return { ...state, ...deriveSeedPosition(unified), positionSeeded: true };
  } catch {
    // A missing/corrupt legacy store seeds nothing — still one-time.
    return { ...state, positionSeeded: true };
  }
}

/** The Books view's Current pill: choose the book he is studying.
 * Pure — callers persist with saveStudyState. */
export function setCurrentBook(state: StudyState, book: string): StudyState {
  return { ...state, currentBook: book };
}

/** One-time storage migration: unified store ∪ legacy id list → new states. */
export async function migrateUnifiedProgress(state: StudyState): Promise<MigrationResult> {
  const reads: QueueItem[] = [];
  try {
    const unified = await loadUnifiedBible();
    for (const c of unified.chapters) {
      if (c.isRead) reads.push({ book: c.book, chapter: c.chapter });
    }
  } catch {
    // A missing legacy store migrates nothing.
  }
  try {
    const raw = await AsyncStorage.getItem('bibleReadingProgress');
    if (raw) reads.push(...parseLegacyReadIds(JSON.parse(raw)));
  } catch {
    // Same — nothing to migrate from a store that isn't there.
  }
  return mergeUnifiedReads(state, reads);
}
