/**
 * v559 — per-section read marking: the pure model and the chapter
 * doors (his Dec 1 ask; approved drawing section-read-mockups-v3.html;
 * the rendered dress is pinned in bible-v559-section-reads.test.tsx).
 *
 * Pins:
 *  (a) the track: keyed "Book|chapter|start-end" (a section's
 *      identity is its verse range — his sections are never
 *      re-cut); set keeps the first date; clear removes; an absent
 *      track (pre-v559 state shape) reads empty and accepts writes;
 *  (b) normalizeSectionReads — valid entries survive and are
 *      re-keyed canonically; malformed keys, inverted ranges and
 *      non-ISO values drop entry by entry;
 *  (c) the toggle door's chapter rule (applySectionMark): marking
 *      the LAST unmarked section names the chapter 'mark' door —
 *      and only then; un-marking a section while the chapter's
 *      sections are no longer all marked names 'clear'; every
 *      other toggle leaves the chapter track alone;
 *  (d) v564 — the auto-mark door is GONE (his Dec 3 verdict:
 *      "I don't like it automatically marking the verses off after
 *      I pass the section"): the model no longer exports
 *      applyAutoSectionMarks, and neither the model nor the page
 *      carries any position-to-mark wiring — negative pins, so
 *      the door cannot creep back;
 *  (e) the doors end to end, through storage: completing via the
 *      section door runs markChapterRead — the chapter read lands,
 *      the section marks persist in the SAME stored state, the
 *      Journal read line is minted exactly once; un-marking runs
 *      unmarkChapterRead — the chapter read clears and the Journal
 *      line SURVIVES (the v554 rule); re-completing never stacks
 *      a second line;
 *  (f) the backup round-trip: the section track rides the study
 *      state's stored JSON (the DATA backup's storage section,
 *      exactly as `reads` rides it) — save, read the raw value
 *      back, load, and the marks stand; a pre-v559 stored state
 *      (no section field) loads with an empty track.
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
  allSectionsMarked,
  applySectionMark,
  chapterReadDate,
  clearSectionRead,
  loadStudyState,
  markedSectionCount,
  normalizeSectionReads,
  saveStudyState,
  sectionKey,
  sectionReadDate,
  seedStudyState,
  setSectionRead,
  STUDY_KEY,
  type StudyState,
} from "../bible-v205/study";
import { normalizePrayerJournalEntries } from "../prayer-journal";
import { JOURNAL_STORAGE_KEY } from "../prayercircle-storage";

const BOOK = "Genesis";
const CHAPTER = 48;
const SECTIONS = [
  { start: 1, end: 7 },
  { start: 8, end: 14 },
  { start: 15, end: 20 },
];
const DATE = "2026-12-01";

beforeEach(() => {
  store.clear();
});

describe("v559 (a) — the section track", () => {
  it("keys on the verse range: Book|chapter|start-end", () => {
    expect(sectionKey(BOOK, CHAPTER, 1, 7)).toBe("Genesis|48|1-7");
    expect(sectionKey("2 Kings", 17, 34, 41)).toBe("2 Kings|17|34-41");
  });

  it("set stamps the date; a standing mark keeps its first date; clear removes it", () => {
    let state = seedStudyState();
    state = setSectionRead(state, BOOK, CHAPTER, 1, 7, DATE);
    expect(sectionReadDate(state, BOOK, CHAPTER, 1, 7)).toBe(DATE);
    const again = setSectionRead(state, BOOK, CHAPTER, 1, 7, "2026-12-05");
    expect(again).toBe(state);
    expect(sectionReadDate(again, BOOK, CHAPTER, 1, 7)).toBe(DATE);
    const cleared = clearSectionRead(state, BOOK, CHAPTER, 1, 7);
    expect(sectionReadDate(cleared, BOOK, CHAPTER, 1, 7)).toBeNull();
    // Clearing an unmarked section is a no-op by reference.
    expect(clearSectionRead(cleared, BOOK, CHAPTER, 1, 7)).toBe(cleared);
  });

  it("an absent track (the pre-v559 shape) reads empty and accepts writes", () => {
    const legacy = seedStudyState();
    delete legacy.sectionReads;
    expect(sectionReadDate(legacy, BOOK, CHAPTER, 1, 7)).toBeNull();
    expect(markedSectionCount(legacy, BOOK, CHAPTER, SECTIONS)).toBe(0);
    const written = setSectionRead(legacy, BOOK, CHAPTER, 8, 14, DATE);
    expect(sectionReadDate(written, BOOK, CHAPTER, 8, 14)).toBe(DATE);
  });

  it("counts and the all-marked test — an empty section list is never 'all marked'", () => {
    let state = seedStudyState();
    expect(allSectionsMarked(state, BOOK, CHAPTER, [])).toBe(false);
    state = setSectionRead(state, BOOK, CHAPTER, 1, 7, DATE);
    state = setSectionRead(state, BOOK, CHAPTER, 8, 14, DATE);
    expect(markedSectionCount(state, BOOK, CHAPTER, SECTIONS)).toBe(2);
    expect(allSectionsMarked(state, BOOK, CHAPTER, SECTIONS)).toBe(false);
    state = setSectionRead(state, BOOK, CHAPTER, 15, 20, DATE);
    expect(allSectionsMarked(state, BOOK, CHAPTER, SECTIONS)).toBe(true);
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
      "Genesis|48": DATE, // chapter key, not a section key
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

describe("v559 (c) — applySectionMark: the toggle and the chapter rule", () => {
  const withMarks = (ranges: { start: number; end: number }[], read = false): StudyState => {
    let state = seedStudyState();
    for (const s of ranges) state = setSectionRead(state, BOOK, CHAPTER, s.start, s.end, DATE);
    if (read) state = { ...state, reads: { ...state.reads, [`${BOOK}|${CHAPTER}`]: DATE } };
    return state;
  };

  it("marking one of several names no chapter door", () => {
    const result = applySectionMark(withMarks([]), BOOK, CHAPTER, SECTIONS[0], true, SECTIONS, DATE);
    expect(result.chapterDoor).toBeNull();
    expect(sectionReadDate(result.state, BOOK, CHAPTER, 1, 7)).toBe(DATE);
  });

  it("marking the LAST unmarked section names the 'mark' door", () => {
    const result = applySectionMark(
      withMarks([SECTIONS[0], SECTIONS[1]]),
      BOOK,
      CHAPTER,
      SECTIONS[2],
      true,
      SECTIONS,
      DATE,
    );
    expect(result.chapterDoor).toBe("mark");
    expect(allSectionsMarked(result.state, BOOK, CHAPTER, SECTIONS)).toBe(true);
  });

  it("completing the sections of an already-read chapter names no door (no double mark)", () => {
    const result = applySectionMark(
      withMarks([SECTIONS[0], SECTIONS[1]], true),
      BOOK,
      CHAPTER,
      SECTIONS[2],
      true,
      SECTIONS,
      DATE,
    );
    expect(result.chapterDoor).toBeNull();
  });

  it("un-marking one section of a section-completed chapter names the 'clear' door", () => {
    const result = applySectionMark(withMarks(SECTIONS, true), BOOK, CHAPTER, SECTIONS[1], false, SECTIONS, DATE);
    expect(result.chapterDoor).toBe("clear");
    expect(sectionReadDate(result.state, BOOK, CHAPTER, 8, 14)).toBeNull();
  });

  it("un-marking while the chapter is not read names no door", () => {
    const result = applySectionMark(withMarks(SECTIONS, false), BOOK, CHAPTER, SECTIONS[1], false, SECTIONS, DATE);
    expect(result.chapterDoor).toBeNull();
  });

  it("un-marking a section that is not marked changes nothing", () => {
    const state = withMarks([SECTIONS[0]], true);
    const result = applySectionMark(state, BOOK, CHAPTER, SECTIONS[1], false, SECTIONS, DATE);
    expect(result.state).toBe(state);
    expect(result.chapterDoor).toBeNull();
  });
});

describe("v564 (d) — the auto-mark door is gone, pinned shut", () => {
  it("the model exports no position-to-mark door", () => {
    expect("applyAutoSectionMarks" in studyModule).toBe(false);
    // The one manual door is the only section-mark entry point.
    expect(typeof studyModule.applySectionMark).toBe("function");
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

describe("v559 (e) — the doors end to end, through storage", () => {
  const storedJournal = () =>
    normalizePrayerJournalEntries(JSON.parse(store.get(JOURNAL_STORAGE_KEY) ?? "[]"));

  it("section completion runs the chapter door once; un-marking clears the read, never the line", async () => {
    // Two of three sections already marked; the chapter unread.
    let state = seedStudyState();
    state = setSectionRead(state, BOOK, CHAPTER, 1, 7, DATE);
    state = setSectionRead(state, BOOK, CHAPTER, 8, 14, DATE);
    await saveStudyState(state);

    // The toggle on the last section, run the way the page runs it.
    const toggle = applySectionMark(state, BOOK, CHAPTER, SECTIONS[2], true, SECTIONS, DATE);
    expect(toggle.chapterDoor).toBe("mark");
    const done = await markChapterRead(toggle.state, BOOK, CHAPTER);
    expect(done.alreadyRead).toBe(false);

    // One stored state now carries the chapter read AND all three
    // section marks — the door's save persisted both tracks.
    const stored = await loadStudyState();
    expect(chapterReadDate(stored, BOOK, CHAPTER)).not.toBeNull();
    expect(allSectionsMarked(stored, BOOK, CHAPTER, SECTIONS)).toBe(true);
    // The Journal line was minted exactly once, by the door.
    expect(storedJournal().filter((e) => e.kind === "read")).toHaveLength(1);
    expect(storedJournal()[0].id).toBe("journal-read-Genesis-48");

    // Un-mark one section: the model names 'clear', the door
    // clears the chapter read — and the Journal line survives.
    const untoggle = applySectionMark(done.state, BOOK, CHAPTER, SECTIONS[0], false, SECTIONS, DATE);
    expect(untoggle.chapterDoor).toBe("clear");
    const cleared = await unmarkChapterRead(untoggle.state, BOOK, CHAPTER);
    expect(chapterReadDate(cleared, BOOK, CHAPTER)).toBeNull();
    expect(storedJournal().filter((e) => e.kind === "read")).toHaveLength(1);

    // Re-completing through the sections never stacks a second line.
    const remark = applySectionMark(cleared, BOOK, CHAPTER, SECTIONS[0], true, SECTIONS, DATE);
    expect(remark.chapterDoor).toBe("mark");
    await markChapterRead(remark.state, BOOK, CHAPTER);
    expect(storedJournal().filter((e) => e.kind === "read")).toHaveLength(1);
  });
});

describe("v559 (f) — the backup round-trip", () => {
  it("the section track rides the stored study JSON out and back", async () => {
    let state = seedStudyState();
    state = setSectionRead(state, BOOK, CHAPTER, 1, 7, DATE);
    state = setSectionRead(state, BOOK, CHAPTER, 15, 20, "2026-11-30");
    await saveStudyState(state);
    // The DATA backup's storage section carries this raw value
    // verbatim (buildExportPayload dumps every key); a restore
    // writes it back and the loader normalizes it. That round
    // trip is what this pins.
    const raw = store.get(STUDY_KEY);
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw!).sectionReads).toEqual({
      "Genesis|48|1-7": DATE,
      "Genesis|48|15-20": "2026-11-30",
    });
    const loaded = await loadStudyState();
    expect(sectionReadDate(loaded, BOOK, CHAPTER, 1, 7)).toBe(DATE);
    expect(sectionReadDate(loaded, BOOK, CHAPTER, 15, 20)).toBe("2026-11-30");
    expect(sectionReadDate(loaded, BOOK, CHAPTER, 8, 14)).toBeNull();
  });

  it("a pre-v559 stored state (no section field) loads with an empty track", async () => {
    const legacy = seedStudyState() as unknown as Record<string, unknown>;
    delete legacy.sectionReads;
    store.set(STUDY_KEY, JSON.stringify(legacy));
    const loaded = await loadStudyState();
    expect(loaded.sectionReads).toEqual({});
    expect(markedSectionCount(loaded, BOOK, CHAPTER, SECTIONS)).toBe(0);
  });
});
