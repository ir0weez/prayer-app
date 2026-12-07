// ─── v560 — Ten Stops: Proverbs registered (the tenth tour) ─────────────────
// Proverbs joins the registry in exactly the v508/v511/v516/
// v518/v555/v557 shape: a NotebookLM Deep Dive tour of
// Jonathan's own commentary notes, from the stop list he
// locked on 2026-12-01 (the daily check-in sessions' verdicts
// on his best writing — all ten earned their seats on session
// singling-out, no fill picks needed) — generated, verified
// against its own transcript stop-by-stop in order, then
// hosted in the ten-stops-library release at the exact byte
// size pinned here. No steering calls were needed: the list
// was checked against his settled positions before
// generation and none of the ten carries a superseded one;
// his notes themselves went in whole and unedited — and the
// one watch item, Prov 3:9-10's firstfruits section, was
// bound nowhere in the assembly and appears nowhere in the
// tour. The NotebookLM title is "Rethinking Proverbs as a
// Tactical Mission"; its shown 16:06 sits inside his
// 15–20-minute target — no length flag. Everything the
// registry drives — the book pages' cards, the downloads
// home, the v507 chapter indicators — lights up for Proverbs
// from the registry alone, and the session carries its
// transcript (183 segments) for the player's follow-along,
// pinned at the model level here; the render is pinned in
// ten-stops-v560-listen.test.tsx.
//
// The stops sit in distinct chapters (like the Samuel and
// Kings tours), so each chapter map is one stop per chapter.

import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { formatClock } from '../devotionals';
import { getTenStops, tenStopsAsDevotional, tenStopsRegistry, type TenStops } from '../ten-stops';
import {
  activeTenStopsTranscriptSegment,
  tenStopsTranscript,
  tenStopsTranscriptRows,
} from '../ten-stops-transcripts';
import {
  stopMarkForChapter,
  stopMarksForChapter,
  tenStopChapterMap,
  tenStopMarks,
} from '../ten-stops-indicator';
import { bookColorsFor } from '../bible-v205/book-colors';
import {
  resetTenStopsDownloadsForTests,
  setTenStopsFileSystemForTests,
  type TenStopsFileSystem,
} from '../ten-stops-download';
import { refreshDownloads, resetDownloadsForTests } from '../downloads';

const HEBREWS = getTenStops('Hebrews')!;
const GENESIS = getTenStops('Genesis')!;
const DEUTERONOMY = getTenStops('Deuteronomy')!;
const JOSHUA = getTenStops('Joshua')!;
const RUTH = getTenStops('Ruth')!;
const FIRST_SAMUEL = getTenStops('1 Samuel')!;
const SECOND_SAMUEL = getTenStops('2 Samuel')!;
const FIRST_KINGS = getTenStops('1 Kings')!;
const SECOND_KINGS = getTenStops('2 Kings')!;
const PROVERBS = getTenStops('Proverbs')!;

// The stops exactly as the tour's stops.json file carries them
// (read from ~/workspace/devotionals/transcripts/proverbs-
// ten-stops/stops.json — the announcement seconds of the
// verified run).
const PROVERBS_STOPS = [
  { title: "Listen to God's Law", passage: 'Proverbs 3:1-8', startSec: 78.8 },
  { title: 'Compared Wisdom', passage: 'Proverbs 4:20-27', startSec: 207.4 },
  { title: 'Seven Things God Hates', passage: 'Proverbs 6:16-23', startSec: 321.5 },
  { title: 'Speak the Truth', passage: 'Proverbs 13:16-25', startSec: 410.9 },
  { title: 'Good Words, Bad Decisions', passage: 'Proverbs 15:19-23', startSec: 502.8 },
  { title: 'Friends or Fighters', passage: 'Proverbs 17:17-21', startSec: 571.0 },
  { title: "Falling Isn't Funny", passage: 'Proverbs 24:15-20', startSec: 617.1 },
  { title: 'Pouring Out & In', passage: 'Proverbs 27:8-10', startSec: 680.2 },
  { title: 'Who Is Wisdom?', passage: 'Proverbs 30:1-6', startSec: 761.0 },
  { title: 'A Virtuous Woman', passage: 'Proverbs 31:10-31', startSec: 838.6 },
];

// ─── The registry holds ten tours ───────────────────────────────────────────

describe('v560 Ten Stops registry — ten tours', () => {
  it('exactly ten, Proverbs appended after 2 Kings, Hebrews still first', () => {
    // v563 RE-BASE (2026-12-02): Song of Solomon was generated,
    // verified and hosted the same way and registered in
    // v563, appended after Proverbs — the registry now holds
    // eleven; the ten tours of v560 still lead in the same
    // order.
    // v566 RE-BASE (2026-12-04): Jonah was generated, verified
    // and hosted the same way and registered in v566, appended
    // after Song of Solomon — the registry now holds twelve;
    // the ten tours of v560 still lead in the same order.
    // v567 RE-BASE (2026-12-07): Ecclesiastes was generated, verified
    // and hosted the same way and registered in v567, appended
    // after Jonah — the registry now holds thirteen;
    // the ten tours of v560 still lead in the same order.
    const all = tenStopsRegistry();
    expect(all.length).toBe(13);
    expect(all.map((e) => e.book)).toEqual([
      'Hebrews',
      'Genesis',
      'Deuteronomy',
      'Joshua',
      'Ruth',
      '1 Samuel',
      '2 Samuel',
      '1 Kings',
      '2 Kings',
      'Proverbs',
      'Song of Solomon',
      'Jonah',
      'Ecclesiastes',
    ]);
    expect(all[0].book).toBe('Hebrews');
  });

  it('Proverbs at its hosted facts', () => {
    expect(PROVERBS.title).toBe('Ten Stops in Proverbs');
    expect(PROVERBS.fileName).toBe('proverbs-ten-stops.m4a');
    expect(PROVERBS.sizeBytes).toBe(5102994);
    expect(PROVERBS.durationSec).toBe(966);
    expect(formatClock(PROVERBS.durationSec)).toBe('16:06');
    const url = new URL(PROVERBS.url);
    expect(url.host).toBe('github.com');
    expect(url.pathname).toBe(
      '/ir0weez/prayer-app/releases/download/ten-stops-library/proverbs-ten-stops.m4a',
    );
  });

  it('Proverbs carries exactly the transcript’s ten stops', () => {
    expect(PROVERBS.movements).toEqual(PROVERBS_STOPS);
    expect(PROVERBS.movements[0].startSec).toBe(78.8);
    expect(PROVERBS.movements[9].startSec).toBe(838.6);
  });

  it('the v508/v511/v516/v518/v555/v557 nine are untouched by the registration', () => {
    expect(HEBREWS.sizeBytes).toBe(5854696);
    expect(GENESIS.sizeBytes).toBe(7199654);
    expect(DEUTERONOMY.sizeBytes).toBe(6394966);
    expect(JOSHUA.sizeBytes).toBe(8094054);
    expect(RUTH.sizeBytes).toBe(6992442);
    expect(FIRST_SAMUEL.sizeBytes).toBe(4726980);
    expect(SECOND_SAMUEL.sizeBytes).toBe(4952875);
    expect(FIRST_KINGS.sizeBytes).toBe(6808339);
    expect(SECOND_KINGS.sizeBytes).toBe(8101694);
    expect(HEBREWS.movements).toHaveLength(10);
    expect(GENESIS.movements).toHaveLength(10);
    expect(DEUTERONOMY.movements).toHaveLength(10);
    expect(JOSHUA.movements).toHaveLength(10);
    expect(RUTH.movements).toHaveLength(10);
    expect(FIRST_SAMUEL.movements).toHaveLength(10);
    expect(SECOND_SAMUEL.movements).toHaveLength(10);
    expect(FIRST_KINGS.movements).toHaveLength(10);
    expect(SECOND_KINGS.movements).toHaveLength(10);
  });

  it('Jonah — the next written commentary, no tour — carries the null seat now', () => {
    // v563 RE-BASE (2026-12-02): this seat was Song of
    // Solomon's in v560; it has a tour now too (registered in
    // v563, pinned in ten-stops-v563.test.ts). Jonah — the
    // next written commentary after Song of Solomon, no
    // tour — carries the null seat instead.
    // v566 RE-BASE (2026-12-04): this seat was Jonah's in
    // v563; it has a tour now too (registered in v566, pinned
    // in ten-stops-v566.test.ts). Ecclesiastes — the next
    // written commentary after Jonah, no tour — carries the
    // null seat instead.
    // v567 RE-BASE (2026-12-07): this seat was Ecclesiastes'
    // in v566; it has a tour now too (registered in v567,
    // pinned in ten-stops-v567.test.ts). Isaiah — the next
    // written commentary after Ecclesiastes, no tour —
    // carries the null seat instead.
    expect(getTenStops('Isaiah')).toBeNull();
    expect(tenStopsTranscript('Isaiah')).toBeNull();
  });
});

// ─── The v507 indicators read Proverbs from the registry ────────────────────

describe('v560 indicators — Proverbs stop chapters', () => {
  it('every Proverbs stop resolves to a mark, in tour order, one per chapter', () => {
    const marks = tenStopMarks(PROVERBS);
    expect(marks).toHaveLength(10);
    expect(marks.map((m) => m.stop)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(marks.map((m) => m.chapter)).toEqual([3, 4, 6, 13, 15, 17, 24, 27, 30, 31]);
  });

  it('the chapter map seats each chapter’s only stop', () => {
    const map = tenStopChapterMap(PROVERBS);
    const asObj: Record<number, number> = {};
    for (const [ch, mark] of map) asObj[ch] = mark.stop;
    expect(asObj).toEqual({
      3: 1,
      4: 2,
      6: 3,
      13: 4,
      15: 5,
      17: 6,
      24: 7,
      27: 8,
      30: 9,
      31: 10,
    });
    for (const ch of [3, 4, 6, 13, 15, 17, 24, 27, 30, 31]) {
      expect(stopMarksForChapter(PROVERBS, ch)).toHaveLength(1);
    }
  });

  it('Proverbs 3 carries Stop 1 — Listen to God’s Law', () => {
    const mark = stopMarkForChapter(PROVERBS, 3);
    expect(mark?.stop).toBe(1);
    expect(mark?.title).toBe("Listen to God's Law");
    expect(mark?.startSec).toBe(78.8);
    expect(mark?.rangeLabel).toBe('3:1–8');
  });

  it('Proverbs 31 carries Stop 10 — A Virtuous Woman', () => {
    const mark = stopMarkForChapter(PROVERBS, 31);
    expect(mark?.stop).toBe(10);
    expect(mark?.title).toBe('A Virtuous Woman');
    expect(mark?.startSec).toBe(838.6);
    expect(mark?.rangeLabel).toBe('31:10–31');
  });

  it('a chapter with no stop — and one beyond the book — answer null', () => {
    expect(stopMarkForChapter(PROVERBS, 1)).toBeNull();
    expect(stopMarkForChapter(PROVERBS, 32)).toBeNull();
  });
});

// ─── The downloads model lists all ten, in their book colours ───────────────

function makeFakeFileSystem() {
  const files = new Map<string, { size: number; mtime: number }>();
  const fs: TenStopsFileSystem = {
    documentDirectory: 'file:///docs/',
    getInfoAsync: async (path: string) => {
      const f = files.get(path);
      return f ? { exists: true, size: f.size, modificationTime: f.mtime } : { exists: false };
    },
    makeDirectoryAsync: async () => undefined,
    deleteAsync: async (path: string) => {
      files.delete(path);
    },
    createDownloadResumable: () => {
      throw new Error('the downloads list never starts a transfer');
    },
  };
  return { fs, files };
}

let fake = makeFakeFileSystem();

beforeEach(() => {
  fake = makeFakeFileSystem();
  resetTenStopsDownloadsForTests();
  resetDownloadsForTests();
  setTenStopsFileSystemForTests(fake.fs);
});

afterAll(() => {
  setTenStopsFileSystemForTests(null);
  resetTenStopsDownloadsForTests();
  resetDownloadsForTests();
});

const uriFor = (e: TenStops) => `file:///docs/ten-stops/${e.fileName}`;

describe('v560 downloads — all ten tours, disk truth and book colours', () => {
  it('lists all ten at their registry sizes, newest first', async () => {
    fake.files.set(uriFor(HEBREWS), { size: HEBREWS.sizeBytes, mtime: 100 });
    fake.files.set(uriFor(GENESIS), { size: GENESIS.sizeBytes, mtime: 200 });
    fake.files.set(uriFor(DEUTERONOMY), { size: DEUTERONOMY.sizeBytes, mtime: 300 });
    fake.files.set(uriFor(JOSHUA), { size: JOSHUA.sizeBytes, mtime: 400 });
    fake.files.set(uriFor(RUTH), { size: RUTH.sizeBytes, mtime: 500 });
    fake.files.set(uriFor(FIRST_SAMUEL), { size: FIRST_SAMUEL.sizeBytes, mtime: 600 });
    fake.files.set(uriFor(SECOND_SAMUEL), { size: SECOND_SAMUEL.sizeBytes, mtime: 700 });
    fake.files.set(uriFor(FIRST_KINGS), { size: FIRST_KINGS.sizeBytes, mtime: 800 });
    fake.files.set(uriFor(SECOND_KINGS), { size: SECOND_KINGS.sizeBytes, mtime: 900 });
    fake.files.set(uriFor(PROVERBS), { size: PROVERBS.sizeBytes, mtime: 1000 });
    const items = await refreshDownloads();
    expect(items.map((i) => i.entry.book)).toEqual([
      'Proverbs',
      '2 Kings',
      '1 Kings',
      '2 Samuel',
      '1 Samuel',
      'Ruth',
      'Joshua',
      'Deuteronomy',
      'Genesis',
      'Hebrews',
    ]);
    expect(items.map((i) => i.sizeBytes)).toEqual([
      PROVERBS.sizeBytes,
      SECOND_KINGS.sizeBytes,
      FIRST_KINGS.sizeBytes,
      SECOND_SAMUEL.sizeBytes,
      FIRST_SAMUEL.sizeBytes,
      RUTH.sizeBytes,
      JOSHUA.sizeBytes,
      DEUTERONOMY.sizeBytes,
      GENESIS.sizeBytes,
      HEBREWS.sizeBytes,
    ]);
    expect(items.every((i) => i.kind === 'ten-stops')).toBe(true);
  });

  it('Proverbs dresses in the YELLOW family — the Job–Song of Solomon band', () => {
    const proverbs = bookColorsFor('Proverbs', false)!;
    const job = bookColorsFor('Job', false)!;
    const kings = bookColorsFor('2 Kings', false)!;
    const genesis = bookColorsFor('Genesis', false)!;
    // The v420 bands: Job–Song of Solomon is the YELLOW band,
    // and Proverbs sits in it beside Job; the Kings books wear
    // ORANGE, the Law books wear RED.
    expect(proverbs.hue).toBe('yellow');
    expect(proverbs.primary).toBe(job.primary);
    expect(proverbs.primary).not.toBe(kings.primary);
    expect(proverbs.primary).not.toBe(genesis.primary);
    expect(kings.hue).toBe('orange');
    expect(genesis.hue).toBe('red');
  });
});

// ─── The Proverbs transcript's data and its model ───────────────────────────

describe('v560 transcripts — the Proverbs tour’s own words, at segment level', () => {
  it('the transcript is present at its transcribed segment count', () => {
    expect(tenStopsTranscript('Proverbs')).toHaveLength(183);
  });

  it('segments open at 0 and stay in spoken order', () => {
    const segs = tenStopsTranscript('Proverbs')!;
    expect(segs[0].startSec).toBe(0);
    for (let i = 1; i < segs.length; i++) {
      expect(segs[i].startSec).toBeGreaterThanOrEqual(segs[i - 1].startSec);
    }
    expect(segs.every((s) => s.text.length > 0)).toBe(true);
    expect(segs[segs.length - 1].startSec).toBeLessThan(PROVERBS.durationSec);
  });

  it('the session carries its transcript through tenStopsAsDevotional', () => {
    const session = tenStopsAsDevotional(PROVERBS);
    expect(session.transcriptSegments).toBe(tenStopsTranscript('Proverbs'));
    expect(session.transcriptSegments).toHaveLength(183);
    expect(session.movements).toEqual(PROVERBS.movements);
  });

  it('rows group pre-Stop-1 segments under Introduction, then under their stops', () => {
    const segs = tenStopsTranscript('Proverbs')!;
    const rows = tenStopsTranscriptRows(segs, PROVERBS.movements);
    const headers = rows.filter((r) => r.kind === 'header');
    expect(headers).toHaveLength(11); // Introduction + the ten stops
    expect(headers[0]).toEqual({ kind: 'header', label: 'Introduction' });
    expect(headers[1]).toEqual({
      kind: 'header',
      label: "Listen to God's Law",
      passage: 'Proverbs 3:1-8',
    });
    expect(headers[10]).toEqual({
      kind: 'header',
      label: 'A Virtuous Woman',
      passage: 'Proverbs 31:10-31',
    });
    const segRows = rows.filter((r) => r.kind === 'segment');
    expect(segRows).toHaveLength(segs.length);
    const introCount = segs.filter((s) => s.startSec < PROVERBS.movements[0].startSec).length;
    const firstHeaderAt = rows.findIndex(
      (r) => r.kind === 'header' && r.label === "Listen to God's Law",
    );
    expect(rows.slice(1, firstHeaderAt).filter((r) => r.kind === 'segment')).toHaveLength(
      introCount,
    );
  });

  it('the active segment is the last one begun at the position', () => {
    const segs = tenStopsTranscript('Proverbs')!;
    expect(activeTenStopsTranscriptSegment(segs, 0)).toBe(0);
    expect(activeTenStopsTranscriptSegment(segs, -5)).toBe(-1);
    // At Stop 10's first second, the lit segment is the first one
    // at or after it — the segment the announcement opens.
    const at = activeTenStopsTranscriptSegment(segs, 838.6);
    expect(segs[at].startSec).toBeLessThanOrEqual(838.6);
    expect(segs[at + 1].startSec).toBeGreaterThan(838.6);
    // Deep in the last stop, the active segment is near the end.
    const late = activeTenStopsTranscriptSegment(segs, 950);
    expect(late).toBeGreaterThan(segs.length - 10);
  });
});
