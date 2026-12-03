/**
 * v559→v565 — per-SET read marking: the pure model and the chapter
 * doors (his Dec 1 ask, refined Dec 3: within a section his verses
 * stand in sets — the note groupings — and the SET is the check-off
 * unit; the rendered dress is pinned in
 * bible-v559-section-reads.test.tsx).
 *
 * Pins:
 *  (a) the set track: keyed "Book|chapter|start-end" (a set's
 *      identity is its verse range — the same key shape the v559
 *      section track used); set keeps the first date; clear
 *      removes; an absent track (pre-v565 state shape) reads empty
 *      and accepts writes;
 *  (b) normalizeSectionReads — valid entries survive and are
 *      re-keyed canonically; malformed keys, inverted ranges and
 *      non-ISO values drop entry by entry (it normalizes both the
 *      legacy section track and the set track);
 *  (c) the set toggle's chapter rule (applySetMark): marking the
 *      LAST unmarked set names the chapter 'mark' door — and only
 *      then; un-marking a set while the chapter's sets are no
 *      longer all marked names 'clear'; every other toggle leaves
 *      the chapter track alone;
 *  (d) v564 — the auto-mark door is GONE (his Dec 3 verdict:
 *      "I don't like it automatically marking the verses off after
 *      I pass the section"): the model exports no position-to-mark
 *      door, and neither the model nor the page carries any
 *      position-to-mark wiring — negative pins, so the door cannot
 *      creep back;
 *  (e) the doors end to end, through storage: completing via the
 *      set door runs markChapterRead — the chapter read lands, the
 *      set marks persist in the SAME stored state, the Journal
 *      read line is minted exactly once; un-marking one set runs
 *      unmarkChapterRead — the chapter read clears and the Journal
 *      line SURVIVES (the v554 rule); re-completing never stacks a
 *      second line;
 *  (f) the backup round-trip: the set track rides the study
 *      state's stored JSON (the DATA backup's storage section,
 *      exactly as `reads` rides it) — save, read the raw value
 *      back, load, and the marks stand; a pre-v565 stored state
 *      (no set field) loads with an empty set track and its legacy
 *      section marks intact for the migration;
 *  (g) v565 migration (expandSectionReadsToEntries): a legacy
 *      section mark expands into every entry inside its range,
 *      carrying the section mark's date; a standing set mark keeps
 *      its own first date; the chapter's legacy keys retire;
 *      other chapters' legacy keys are untouched; nothing to
 *      expand (or no entries) returns the same state by
 *      reference;
 *  (h) the section aggregate + the contents bubble's toggle
 *      (applySectionSetToggle): a section stands read only when
 *      EVERY set inside it stands read; the toggle checks a
 *      partial section in full and unchecks a full one; the
 *      chapter door is judged against the chapter's full set
 *      list;
 *  (k) chapters with NO sets (his Dec 3 question): the unit is
 *      the display entry — on a bare chapter the ≤3-verse
 *      chunks (BARE_STORY_CHUNK), with the SAME chunk boundaries
 *      in both reader modes: With-notes' chunked fallback and
 *      read-only's merged per-verse sections produce identical
 *      entry spans, so a chunk mark means the same verses
 *      whichever mode made it. No verse is left without a unit.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const store = new Map<string, string>();
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: vi.fn(async (k: string) => store.get(k) ?? null),
    setItem: vi.fn(async (k: string, v: string) => {
      store.set(k, v);
    }),
    removeItem: vi.fn(async (k: string) => {
      store.delete(k);
    }),
    clear: vi.fn(async () => {
      store.clear();
    }),
  },
}));

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { markChapterRead, unmarkChapterRead } from "../bible-v205/rewards";
import * as studyModule from "../bible-v205/study";
import {
  allSetsMarked,
  applySectionSetToggle,
  applySetMark,
  chapterReadDate,
  clearSetRead,
  expandSectionReadsToEntries,
  fullyMarkedSectionCount,
  loadStudyState,
  normalizeSectionReads,
  saveStudyState,
  sectionFullyMarked,
  sectionKey,
  seedStudyState,
  setReadDate,
  setSetRead,
  STUDY_KEY,
  type StudyState,
} from "../bible-v205/study";
import {
  buildDisplaySections,
  buildReadOnlySections,
  mergeVerseOnlyEntries,
} from "../bible-v205/index";
import { normalizePrayerJournalEntries } from "../prayer-journal";
import { JOURNAL_STORAGE_KEY } from "../prayercircle-storage";

const BOOK = "Genesis";
const CHAPTER = 48;
// Three sections; the SETS are the note groupings inside them —
// his Hebrews 2 shape: a lone verse standing as its own set
// beside a multi-verse one.
const SECTIONS: { start: number; end: number; entries: { start: number; end: number }[] }[] = [
  { start: 1, end: 7, entries: [{ start: 1, end: 3 }, { start: 4, end: 7 }] },
  { start: 8, end: 14, entries: [{ start: 8, end: 8 }, { start: 9, end: 14 }] },
  { start: 15, end: 20, entries: [{ start: 15, end: 20 }] },
];
const ALL_SETS = SECTIONS.flatMap((s) => s.entries);
const DATE = "2026-12-01";

beforeEach(() => {
  store.clear();
});

describe("v565 (a) — the set track", () => {
  it("keys on the verse range: Book|chapter|start-end", () => {
    expect(sectionKey(BOOK, CHAPTER, 1, 7)).toBe("Genesis|48|1-7");
    expect(sectionKey("2 Kings", 17, 34, 41)).toBe("2 Kings|17|34-41");
  });

  it("set stamps the date; a standing mark keeps its first date; clear removes it", () => {
    let state = seedStudyState();
    state = setSetRead(state, BOOK, CHAPTER, 1, 3, DATE);
    expect(setReadDate(state, BOOK, CHAPTER, 1, 3)).toBe(DATE);
    const again = setSetRead(state, BOOK, CHAPTER, 1, 3, "2026-12-05");
    expect(again).toBe(state);
    expect(setReadDate(again, BOOK, CHAPTER, 1, 3)).toBe(DATE);
    const cleared = clearSetRead(state, BOOK, CHAPTER, 1, 3);
    expect(setReadDate(cleared, BOOK, CHAPTER, 1, 3)).toBeNull();
    // Clearing an unmarked set is a no-op by reference.
    expect(clearSetRead(cleared, BOOK, CHAPTER, 1, 3)).toBe(cleared);
  });

  it("an absent track (the pre-v565 shape) reads empty and accepts writes", () => {
    const legacy = seedStudyState();
    delete legacy.entryReads;
    expect(setReadDate(legacy, BOOK, CHAPTER, 1, 3)).toBeNull();
    expect(allSetsMarked(legacy, BOOK, CHAPTER, ALL_SETS)).toBe(false);
    const written = setSetRead(legacy, BOOK, CHAPTER, 9, 14, DATE);
    expect(setReadDate(written, BOOK, CHAPTER, 9, 14)).toBe(DATE);
  });
});

describe("v559 (b) — normalizeSectionReads", () => {
  it("keeps valid entries, re-keys canonically, drops the malformed", () => {
    const out = normalizeSectionReads({
      "Genesis|48|1-7": DATE,
      "2 Kings|17|34-41": "2026-11-21",
      "Genesis|48|07-9": "2026-11-30", // leading zero re-keys to 7-9
      "Genesis|48|9-7": DATE, // inverted range
      "Genesis|48|0-7": DATE, // verse 0 does not exist
      "Genesis|48": DATE, // chapter key, not a range key
      "Genesis|48|1-7x": DATE, // junk range
      "Genesis|48|8-14": "Dec 1, 2026", // not an ISO date
      "Genesis|48|15-20": 20261201, // not a string
    });
    expect(out).toEqual({
      "Genesis|48|1-7": DATE,
      "2 Kings|17|34-41": "2026-11-21",
      "Genesis|48|7-9": "2026-11-30",
    });
  });

  it("a non-record normalizes to an empty track", () => {
    expect(normalizeSectionReads(undefined)).toEqual({});
    expect(normalizeSectionReads(null)).toEqual({});
    expect(normalizeSectionReads([])).toEqual({});
    expect(normalizeSectionReads("Genesis|48|1-7")).toEqual({});
  });
});

describe("v565 (c) — applySetMark: the set toggle and the chapter rule", () => {
  const withMarks = (ranges: { start: number; end: number }[], read = false): StudyState => {
    let state = seedStudyState();
    for (const s of ranges) state = setSetRead(state, BOOK, CHAPTER, s.start, s.end, DATE);
    if (read) state = { ...state, reads: { ...state.reads, [`${BOOK}|${CHAPTER}`]: DATE } };
    return state;
  };

  it("marking one of several sets names no chapter door", () => {
    const result = applySetMark(withMarks([]), BOOK, CHAPTER, ALL_SETS[0], true, ALL_SETS, DATE);
    expect(result.chapterDoor).toBeNull();
    expect(setReadDate(result.state, BOOK, CHAPTER, 1, 3)).toBe(DATE);
  });

  it("marking the LAST unmarked set names the 'mark' door", () => {
    const result = applySetMark(
      withMarks(ALL_SETS.slice(0, -1)),
      BOOK,
      CHAPTER,
      ALL_SETS[ALL_SETS.length - 1],
      true,
      ALL_SETS,
      DATE,
    );
    expect(result.chapterDoor).toBe("mark");
    expect(allSetsMarked(result.state, BOOK, CHAPTER, ALL_SETS)).toBe(true);
  });

  it("completing the sets of an already-read chapter names no door (no double mark)", () => {
    const result = applySetMark(
      withMarks(ALL_SETS.slice(0, -1), true),
      BOOK,
      CHAPTER,
      ALL_SETS[ALL_SETS.length - 1],
      true,
      ALL_SETS,
      DATE,
    );
    expect(result.chapterDoor).toBeNull();
  });

  it("un-marking one set of a set-completed chapter names the 'clear' door", () => {
    const result = applySetMark(withMarks(ALL_SETS, true), BOOK, CHAPTER, ALL_SETS[1], false, ALL_SETS, DATE);
    expect(result.chapterDoor).toBe("clear");
    expect(setReadDate(result.state, BOOK, CHAPTER, 4, 7)).toBeNull();
  });

  it("un-marking while the chapter is not read names no door", () => {
    const result = applySetMark(withMarks(ALL_SETS, false), BOOK, CHAPTER, ALL_SETS[1], false, ALL_SETS, DATE);
    expect(result.chapterDoor).toBeNull();
  });

  it("un-marking a set that is not marked changes nothing", () => {
    const state = withMarks([ALL_SETS[0]], true);
    const result = applySetMark(state, BOOK, CHAPTER, ALL_SETS[1], false, ALL_SETS, DATE);
    expect(result.state).toBe(state);
    expect(result.chapterDoor).toBeNull();
  });
});

describe("v564 (d) — the auto-mark door is gone, pinned shut", () => {
  it("the model exports no position-to-mark door", () => {
    expect("applyAutoSectionMarks" in studyModule).toBe(false);
    // The two manual doors are the only set-mark entry points.
    expect(typeof studyModule.applySetMark).toBe("function");
    expect(typeof studyModule.applySectionSetToggle).toBe("function");
  });

  it("neither the model nor the page carries position-to-mark wiring", () => {
    const model = readFileSync(join(process.cwd(), "lib/bible-v205/study.ts"), "utf8");
    const page = readFileSync(join(process.cwd(), "components/bible-v205/chapter-page.tsx"), "utf8");
    for (const src of [model, page]) {
      expect(src).not.toContain("applyAutoSectionMarks");
      expect(src).not.toContain("passedThrough");
      expect(src).not.toContain("autoMarkRef");
      expect(src).not.toContain("autoWaterRef");
      expect(src).not.toContain("handleAutoMarkSections");
    }
    // The page's scroll handler still feeds the display stats
    // (head + progress) — it just never marks.
    expect(page).toContain("headEnd");
    expect(page).toContain("scrollStats");
  });
});

describe("v565 (e) — the doors end to end, through storage", () => {
  const storedJournal = () =>
    normalizePrayerJournalEntries(JSON.parse(store.get(JOURNAL_STORAGE_KEY) ?? "[]"));

  it("set completion runs the chapter door once; un-marking one set clears the read, never the line", async () => {
    // Every set but the last already marked; the chapter unread.
    let state = seedStudyState();
    for (const s of ALL_SETS.slice(0, -1)) state = setSetRead(state, BOOK, CHAPTER, s.start, s.end, DATE);
    await saveStudyState(state);

    // The toggle on the last set, run the way the page runs it.
    const toggle = applySetMark(state, BOOK, CHAPTER, ALL_SETS[ALL_SETS.length - 1], true, ALL_SETS, DATE);
    expect(toggle.chapterDoor).toBe("mark");
    const done = await markChapterRead(toggle.state, BOOK, CHAPTER);
    expect(done.alreadyRead).toBe(false);

    // One stored state now carries the chapter read AND all the
    // set marks — the door's save persisted both tracks.
    const stored = await loadStudyState();
    expect(chapterReadDate(stored, BOOK, CHAPTER)).not.toBeNull();
    expect(allSetsMarked(stored, BOOK, CHAPTER, ALL_SETS)).toBe(true);
    // The Journal line was minted exactly once, by the door.
    expect(storedJournal().filter((e) => e.kind === "read")).toHaveLength(1);
    expect(storedJournal()[0].id).toBe("journal-read-Genesis-48");

    // Un-mark one set: the model names 'clear', the door clears
    // the chapter read — and the Journal line survives.
    const untoggle = applySetMark(done.state, BOOK, CHAPTER, ALL_SETS[0], false, ALL_SETS, DATE);
    expect(untoggle.chapterDoor).toBe("clear");
    const cleared = await unmarkChapterRead(untoggle.state, BOOK, CHAPTER);
    expect(chapterReadDate(cleared, BOOK, CHAPTER)).toBeNull();
    expect(storedJournal().filter((e) => e.kind === "read")).toHaveLength(1);

    // Re-completing through the sets never stacks a second line.
    const remark = applySetMark(cleared, BOOK, CHAPTER, ALL_SETS[0], true, ALL_SETS, DATE);
    expect(remark.chapterDoor).toBe("mark");
    await markChapterRead(remark.state, BOOK, CHAPTER);
    expect(storedJournal().filter((e) => e.kind === "read")).toHaveLength(1);
  });
});

describe("v565 (f) — the backup round-trip", () => {
  it("the set track rides the stored study JSON out and back", async () => {
    let state = seedStudyState();
    state = setSetRead(state, BOOK, CHAPTER, 1, 3, DATE);
    state = setSetRead(state, BOOK, CHAPTER, 15, 20, "2026-11-30");
    await saveStudyState(state);
    // The DATA backup's storage section carries this raw value
    // verbatim (buildExportPayload dumps every key); a restore
    // writes it back and the loader normalizes it. That round
    // trip is what this pins.
    const raw = store.get(STUDY_KEY);
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw!).entryReads).toEqual({
      "Genesis|48|1-3": DATE,
      "Genesis|48|15-20": "2026-11-30",
    });
    const loaded = await loadStudyState();
    expect(setReadDate(loaded, BOOK, CHAPTER, 1, 3)).toBe(DATE);
    expect(setReadDate(loaded, BOOK, CHAPTER, 15, 20)).toBe("2026-11-30");
    expect(setReadDate(loaded, BOOK, CHAPTER, 9, 14)).toBeNull();
  });

  it("a pre-v565 stored state loads with an empty set track and its legacy section marks intact", async () => {
    const legacy = seedStudyState() as unknown as Record<string, unknown>;
    delete legacy.entryReads;
    legacy.sectionReads = { "Genesis|48|1-7": DATE };
    store.set(STUDY_KEY, JSON.stringify(legacy));
    const loaded = await loadStudyState();
    expect(loaded.entryReads).toEqual({});
    expect(loaded.sectionReads).toEqual({ "Genesis|48|1-7": DATE });
    expect(fullyMarkedSectionCount(loaded, BOOK, CHAPTER, SECTIONS)).toBe(0);
  });
});

describe("v565 (g) — the migration: legacy section marks expand into sets", () => {
  it("a marked section's date lands on every entry inside it, and the legacy key retires", () => {
    let state = seedStudyState();
    state = { ...state, sectionReads: { "Genesis|48|1-7": "2026-12-02" } };
    const next = expandSectionReadsToEntries(state, BOOK, CHAPTER, ALL_SETS);
    expect(next).not.toBe(state);
    expect(setReadDate(next, BOOK, CHAPTER, 1, 3)).toBe("2026-12-02");
    expect(setReadDate(next, BOOK, CHAPTER, 4, 7)).toBe("2026-12-02");
    // Entries outside the marked range take nothing.
    expect(setReadDate(next, BOOK, CHAPTER, 8, 8)).toBeNull();
    expect(setReadDate(next, BOOK, CHAPTER, 15, 20)).toBeNull();
    // The chapter's legacy keys are gone — the expansion is the mark now.
    expect(next.sectionReads).toEqual({});
    // And the section reads as fully marked from the sets underneath.
    expect(sectionFullyMarked(next, BOOK, CHAPTER, SECTIONS[0].entries)).toBe(true);
  });

  it("a standing set mark keeps its own first date over the expansion", () => {
    let state = seedStudyState();
    state = setSetRead(state, BOOK, CHAPTER, 1, 3, "2026-11-20");
    state = { ...state, sectionReads: { "Genesis|48|1-7": "2026-12-02" } };
    const next = expandSectionReadsToEntries(state, BOOK, CHAPTER, ALL_SETS);
    expect(setReadDate(next, BOOK, CHAPTER, 1, 3)).toBe("2026-11-20");
    expect(setReadDate(next, BOOK, CHAPTER, 4, 7)).toBe("2026-12-02");
  });

  it("other chapters' legacy marks are untouched; nothing to expand returns the same state", () => {
    let state = seedStudyState();
    state = { ...state, sectionReads: { "Genesis|49|1-5": DATE, "Exodus|2|1-10": DATE } };
    expect(expandSectionReadsToEntries(state, BOOK, CHAPTER, ALL_SETS)).toBe(state);
    const clean = seedStudyState();
    expect(expandSectionReadsToEntries(clean, BOOK, CHAPTER, ALL_SETS)).toBe(clean);
    // No entries to expand into: the marks wait for a real chapter.
    const withMark = { ...seedStudyState(), sectionReads: { "Genesis|48|1-7": DATE } };
    expect(expandSectionReadsToEntries(withMark, BOOK, CHAPTER, [])).toBe(withMark);
  });
});

describe("v565 (h) — the section aggregate and the contents toggle", () => {
  const withMarks = (ranges: { start: number; end: number }[], read = false): StudyState => {
    let state = seedStudyState();
    for (const s of ranges) state = setSetRead(state, BOOK, CHAPTER, s.start, s.end, DATE);
    if (read) state = { ...state, reads: { ...state.reads, [`${BOOK}|${CHAPTER}`]: DATE } };
    return state;
  };

  it("a section stands read only when every set inside it stands read", () => {
    let state = withMarks([SECTIONS[0].entries[0]]);
    expect(sectionFullyMarked(state, BOOK, CHAPTER, SECTIONS[0].entries)).toBe(false);
    expect(fullyMarkedSectionCount(state, BOOK, CHAPTER, SECTIONS)).toBe(0);
    state = withMarks(SECTIONS[0].entries);
    expect(sectionFullyMarked(state, BOOK, CHAPTER, SECTIONS[0].entries)).toBe(true);
    expect(fullyMarkedSectionCount(state, BOOK, CHAPTER, SECTIONS)).toBe(1);
    // An empty set list is never 'fully marked'.
    expect(sectionFullyMarked(state, BOOK, CHAPTER, [])).toBe(false);
  });

  it("the toggle checks a partial section in full — standing marks keep their dates", () => {
    let state = setSetRead(seedStudyState(), BOOK, CHAPTER, 1, 3, "2026-11-20");
    const result = applySectionSetToggle(state, BOOK, CHAPTER, SECTIONS[0].entries, ALL_SETS, DATE);
    expect(result.chapterDoor).toBeNull();
    expect(setReadDate(result.state, BOOK, CHAPTER, 1, 3)).toBe("2026-11-20");
    expect(setReadDate(result.state, BOOK, CHAPTER, 4, 7)).toBe(DATE);
    expect(sectionFullyMarked(result.state, BOOK, CHAPTER, SECTIONS[0].entries)).toBe(true);
  });

  it("the toggle unchecks a fully marked section, and names the chapter door at the chapter's edges", () => {
    // Completing the LAST section by toggle completes the chapter.
    const almost = withMarks([...SECTIONS[0].entries, ...SECTIONS[1].entries]);
    const completed = applySectionSetToggle(almost, BOOK, CHAPTER, SECTIONS[2].entries, ALL_SETS, DATE);
    expect(completed.chapterDoor).toBe("mark");
    // Unchecking one section of the completed, read chapter clears it.
    const read = { ...completed.state, reads: { ...completed.state.reads, [`${BOOK}|${CHAPTER}`]: DATE } };
    const unchecked = applySectionSetToggle(read, BOOK, CHAPTER, SECTIONS[0].entries, ALL_SETS, DATE);
    expect(unchecked.chapterDoor).toBe("clear");
    expect(setReadDate(unchecked.state, BOOK, CHAPTER, 1, 3)).toBeNull();
    expect(setReadDate(unchecked.state, BOOK, CHAPTER, 4, 7)).toBeNull();
    expect(setReadDate(unchecked.state, BOOK, CHAPTER, 9, 14)).toBe(DATE);
  });

  it("an empty section toggles nothing", () => {
    const state = withMarks(ALL_SETS, true);
    const result = applySectionSetToggle(state, BOOK, CHAPTER, [], ALL_SETS, DATE);
    expect(result.state).toBe(state);
    expect(result.chapterDoor).toBeNull();
  });
});

describe("v565 (k) — a chapter with no sets checks off chunk by chunk, same boundaries in both modes", () => {
  it("a bare chapter's display entries are ≤3-verse chunks, identical across modes", () => {
    // A bare chapter: no commentary data at all (null), 36 verses.
    const withNotes = buildDisplaySections(null, 36);
    const readOnly = mergeVerseOnlyEntries(buildReadOnlySections(null, 36));
    const spans = (sections: { entries: { start: number; end: number }[] }[]) =>
      sections.flatMap((s) => s.entries.map((e) => `${e.start}-${e.end}`));
    // The same chunk boundaries in both reader modes — the page
    // hands the reader exactly these merged sections in
    // read-only mode on a bare chapter (chapter-page's sections
    // memo), so the check-off units agree verse for verse.
    expect(spans(readOnly)).toEqual(spans(withNotes));
    expect(spans(withNotes)).toEqual([
      "1-3", "4-6", "7-9", "10-12", "13-15", "16-18",
      "19-21", "22-24", "25-27", "28-30", "31-33", "34-36",
    ]);
    // Coverage is total: every verse belongs to some chunk.
    const covered = new Set<number>();
    for (const s of withNotes) for (const e of s.entries) for (let v = e.start; v <= e.end; v++) covered.add(v);
    expect(covered.size).toBe(36);
  });

  it("the page takes the merged chunks for its read-only bare sections (source pin)", () => {
    const page = readFileSync(join(process.cwd(), "components/bible-v205/chapter-page.tsx"), "utf8");
    expect(page).toContain("mergeVerseOnlyEntries(buildReadOnlySections(chapterData, verseCount))");
  });
});
