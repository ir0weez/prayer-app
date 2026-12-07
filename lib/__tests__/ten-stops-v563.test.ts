// ─── v563 — Ten Stops: Song of Solomon registered (the eleventh tour) ──────
// Song of Solomon joins the registry in exactly the
// v508/v511/v516/v518/v555/v557/v560 shape: a NotebookLM Deep
// Dive tour of Jonathan's own commentary notes, from the stop
// list he locked on 2026-12-02 (the daily check-in sessions'
// verdicts on his best writing — all ten earned their seats
// on session singling-out, no fill picks needed) — generated,
// verified against its own transcript stop-by-stop in order,
// then hosted in the ten-stops-library release at the exact
// byte size pinned here. No steering calls were needed: the
// list was checked against his settled positions before
// generation and none of the ten carries a superseded one;
// his notes themselves went in whole and unedited — and the
// one flagged reserve, Song 8:6-7, was never among the ten
// and appears nowhere in the tour. The NotebookLM title is
// "Song of Solomon as a Church Blueprint"; its shown 11:43
// stands UNDER his 15-minute floor — flagged, untrimmed, as
// generated (the 1 Samuel tour stands under the floor the
// same way). Everything the registry drives — the book
// pages' cards, the downloads home, the v507 chapter
// indicators — lights up for Song of Solomon from the
// registry alone, and the session carries its transcript
// (127 segments) for the player's follow-along, pinned at
// the model level here; the render is pinned in
// ten-stops-v563-listen.test.tsx.
//
// Chapters 1–7 hold one stop each; chapter 8 holds three
// (Stops 8, 9, 10) — the chapter map pins the model's own
// rule: every stop is a mark (tenStopMarks), and a chapter's
// seat (tenStopChapterMap) goes to the first stop in tour
// order, with stopMarksForChapter carrying the chapter's
// whole list, exactly as the Ruth tour's shared chapters do.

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
const SONG = getTenStops('Song of Solomon')!;

// The stops exactly as the tour's stops.json file carries them
// (read from ~/workspace/devotionals/transcripts/song-of-
// solomon-ten-stops/stops.json — the announcement seconds of
// the verified run).
const SONG_STOPS = [
  { title: 'Looking for Sheep', passage: 'Song of Solomon 1:5-7', startSec: 92.5 },
  { title: 'A Banquet Feast', passage: 'Song of Solomon 2:3-7', startSec: 148.9 },
  { title: 'Seeking The King', passage: 'Song of Solomon 3:1-5', startSec: 226.6 },
  { title: 'The Beauty of the Bride', passage: 'Song of Solomon 4:1-8', startSec: 285.1 },
  { title: 'Lovesick', passage: 'Song of Solomon 5:2-8', startSec: 360.8 },
  { title: 'The Grooms Response', passage: 'Song of Solomon 6:4-10', startSec: 425.0 },
  { title: 'The Qualities of His Bride', passage: 'Song of Solomon 7:1-5', startSec: 474.0 },
  { title: 'Lean on Him', passage: 'Song of Solomon 8:5', startSec: 533.0 },
  { title: 'The Little Sister', passage: 'Song of Solomon 8:8-10', startSec: 579.1 },
  { title: 'Return!', passage: 'Song of Solomon 8:14', startSec: 622.6 },
];

// ─── The registry holds eleven tours ────────────────────────────────────────

describe('v563 Ten Stops registry — eleven tours', () => {
  it('exactly eleven, Song of Solomon appended after Proverbs, Hebrews still first', () => {
    // v566 RE-BASE (2026-12-04): Jonah was generated, verified
    // and hosted the same way and registered in v566, appended
    // after Song of Solomon — the registry now holds twelve;
    // the eleven tours of v563 still lead in the same order.
    // v567 RE-BASE (2026-12-07): Ecclesiastes was generated, verified
    // and hosted the same way and registered in v567, appended
    // after Jonah — the registry now holds thirteen;
    // the eleven tours of v563 still lead in the same order.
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

  it('Song of Solomon at its hosted facts', () => {
    expect(SONG.title).toBe('Ten Stops in Song of Solomon');
    expect(SONG.fileName).toBe('song-of-solomon-ten-stops.m4a');
    expect(SONG.sizeBytes).toBe(3716267);
    expect(SONG.durationSec).toBe(703);
    expect(formatClock(SONG.durationSec)).toBe('11:43');
    const url = new URL(SONG.url);
    expect(url.host).toBe('github.com');
    expect(url.pathname).toBe(
      '/ir0weez/prayer-app/releases/download/ten-stops-library/song-of-solomon-ten-stops.m4a',
    );
  });

  it('Song of Solomon carries exactly the transcript’s ten stops', () => {
    expect(SONG.movements).toEqual(SONG_STOPS);
    expect(SONG.movements[0].startSec).toBe(92.5);
    expect(SONG.movements[9].startSec).toBe(622.6);
  });

  it('the v508/v511/v516/v518/v555/v557/v560 ten are untouched by the registration', () => {
    expect(HEBREWS.sizeBytes).toBe(5854696);
    expect(GENESIS.sizeBytes).toBe(7199654);
    expect(DEUTERONOMY.sizeBytes).toBe(6394966);
    expect(JOSHUA.sizeBytes).toBe(8094054);
    expect(RUTH.sizeBytes).toBe(6992442);
    expect(FIRST_SAMUEL.sizeBytes).toBe(4726980);
    expect(SECOND_SAMUEL.sizeBytes).toBe(4952875);
    expect(FIRST_KINGS.sizeBytes).toBe(6808339);
    expect(SECOND_KINGS.sizeBytes).toBe(8101694);
    expect(PROVERBS.sizeBytes).toBe(5102994);
    expect(HEBREWS.movements).toHaveLength(10);
    expect(GENESIS.movements).toHaveLength(10);
    expect(DEUTERONOMY.movements).toHaveLength(10);
    expect(JOSHUA.movements).toHaveLength(10);
    expect(RUTH.movements).toHaveLength(10);
    expect(FIRST_SAMUEL.movements).toHaveLength(10);
    expect(SECOND_SAMUEL.movements).toHaveLength(10);
    expect(FIRST_KINGS.movements).toHaveLength(10);
    expect(SECOND_KINGS.movements).toHaveLength(10);
    expect(PROVERBS.movements).toHaveLength(10);
  });

  it('Jonah — the next written commentary, no tour — carries the null seat now', () => {
    // v566 RE-BASE (2026-12-04): Jonah has a tour now too
    // (registered in v566, pinned in ten-stops-v566.test.ts).
    // Ecclesiastes — the next written commentary, no tour —
    // carries the null seat instead.
    // v567 RE-BASE (2026-12-07): Ecclesiastes has a tour now
    // too (registered in v567, pinned in
    // ten-stops-v567.test.ts). Isaiah — the next written
    // commentary, no tour — carries the null seat instead.
    expect(getTenStops('Isaiah')).toBeNull();
    expect(tenStopsTranscript('Isaiah')).toBeNull();
  });
});

// ─── The v507 indicators read Song of Solomon from the registry ─────────────

describe('v563 indicators — Song of Solomon stop chapters', () => {
  it('every Song of Solomon stop resolves to a mark, in tour order', () => {
    const marks = tenStopMarks(SONG);
    expect(marks).toHaveLength(10);
    expect(marks.map((m) => m.stop)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(marks.map((m) => m.chapter)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 8, 8]);
  });

  it('the chapter map seats each chapter’s first stop — chapter 8 holds three', () => {
    const map = tenStopChapterMap(SONG);
    const asObj: Record<number, number> = {};
    for (const [ch, mark] of map) asObj[ch] = mark.stop;
    expect(asObj).toEqual({
      1: 1,
      2: 2,
      3: 3,
      4: 4,
      5: 5,
      6: 6,
      7: 7,
      8: 8,
    });
    for (const ch of [1, 2, 3, 4, 5, 6, 7]) {
      expect(stopMarksForChapter(SONG, ch)).toHaveLength(1);
    }
    expect(stopMarksForChapter(SONG, 8).map((m) => m.stop)).toEqual([8, 9, 10]);
  });

  it('Song of Solomon 1 carries Stop 1 — Looking for Sheep', () => {
    const mark = stopMarkForChapter(SONG, 1);
    expect(mark?.stop).toBe(1);
    expect(mark?.title).toBe('Looking for Sheep');
    expect(mark?.startSec).toBe(92.5);
    expect(mark?.rangeLabel).toBe('1:5–7');
  });

  it('Song of Solomon 8 carries Stop 8 — Lean on Him, the chapter’s seat', () => {
    const mark = stopMarkForChapter(SONG, 8);
    expect(mark?.stop).toBe(8);
    expect(mark?.title).toBe('Lean on Him');
    expect(mark?.startSec).toBe(533.0);
    expect(mark?.rangeLabel).toBe('8:5');
  });

  it('a chapter beyond the book answers null', () => {
    expect(stopMarkForChapter(SONG, 9)).toBeNull();
  });
});

// ─── The downloads model lists all eleven, in their book colours ────────────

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

describe('v563 downloads — all eleven tours, disk truth and book colours', () => {
  it('lists all eleven at their registry sizes, newest first', async () => {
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
    fake.files.set(uriFor(SONG), { size: SONG.sizeBytes, mtime: 1100 });
    const items = await refreshDownloads();
    expect(items.map((i) => i.entry.book)).toEqual([
      'Song of Solomon',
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
      SONG.sizeBytes,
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

  it('Song of Solomon dresses in the YELLOW family — the Job–Song of Solomon band', () => {
    const song = bookColorsFor('Song of Solomon', false)!;
    const job = bookColorsFor('Job', false)!;
    const proverbs = bookColorsFor('Proverbs', false)!;
    const kings = bookColorsFor('2 Kings', false)!;
    const genesis = bookColorsFor('Genesis', false)!;
    // The v420 bands: Job–Song of Solomon is the YELLOW band,
    // and Song of Solomon closes it beside Job and Proverbs;
    // the Kings books wear ORANGE, the Law books wear RED.
    expect(song.hue).toBe('yellow');
    expect(song.primary).toBe(job.primary);
    expect(song.primary).toBe(proverbs.primary);
    expect(song.primary).not.toBe(kings.primary);
    expect(song.primary).not.toBe(genesis.primary);
    expect(kings.hue).toBe('orange');
    expect(genesis.hue).toBe('red');
  });
});

// ─── The Song of Solomon transcript's data and its model ────────────────────

describe('v563 transcripts — the Song of Solomon tour’s own words, at segment level', () => {
  it('the transcript is present at its transcribed segment count', () => {
    expect(tenStopsTranscript('Song of Solomon')).toHaveLength(127);
  });

  it('segments open at 0 and stay in spoken order', () => {
    const segs = tenStopsTranscript('Song of Solomon')!;
    expect(segs[0].startSec).toBe(0);
    for (let i = 1; i < segs.length; i++) {
      expect(segs[i].startSec).toBeGreaterThanOrEqual(segs[i - 1].startSec);
    }
    expect(segs.every((s) => s.text.length > 0)).toBe(true);
    expect(segs[segs.length - 1].startSec).toBeLessThan(SONG.durationSec);
  });

  it('the session carries its transcript through tenStopsAsDevotional', () => {
    const session = tenStopsAsDevotional(SONG);
    expect(session.transcriptSegments).toBe(tenStopsTranscript('Song of Solomon'));
    expect(session.transcriptSegments).toHaveLength(127);
    expect(session.movements).toEqual(SONG.movements);
  });

  it('rows group pre-Stop-1 segments under Introduction, then under their stops', () => {
    const segs = tenStopsTranscript('Song of Solomon')!;
    const rows = tenStopsTranscriptRows(segs, SONG.movements);
    const headers = rows.filter((r) => r.kind === 'header');
    expect(headers).toHaveLength(11); // Introduction + the ten stops
    expect(headers[0]).toEqual({ kind: 'header', label: 'Introduction' });
    expect(headers[1]).toEqual({
      kind: 'header',
      label: 'Looking for Sheep',
      passage: 'Song of Solomon 1:5-7',
    });
    expect(headers[10]).toEqual({
      kind: 'header',
      label: 'Return!',
      passage: 'Song of Solomon 8:14',
    });
    const segRows = rows.filter((r) => r.kind === 'segment');
    expect(segRows).toHaveLength(segs.length);
    const introCount = segs.filter((s) => s.startSec < SONG.movements[0].startSec).length;
    const firstHeaderAt = rows.findIndex(
      (r) => r.kind === 'header' && r.label === 'Looking for Sheep',
    );
    expect(rows.slice(1, firstHeaderAt).filter((r) => r.kind === 'segment')).toHaveLength(
      introCount,
    );
  });

  it('the active segment is the last one begun at the position', () => {
    const segs = tenStopsTranscript('Song of Solomon')!;
    expect(activeTenStopsTranscriptSegment(segs, 0)).toBe(0);
    expect(activeTenStopsTranscriptSegment(segs, -5)).toBe(-1);
    // At Stop 10's first second, the lit segment is the first one
    // at or after it — the segment the announcement opens.
    const at = activeTenStopsTranscriptSegment(segs, 622.6);
    expect(segs[at].startSec).toBeLessThanOrEqual(622.6);
    expect(segs[at + 1].startSec).toBeGreaterThan(622.6);
    // Deep in the last stop, the active segment is near the end.
    const late = activeTenStopsTranscriptSegment(segs, 690);
    expect(late).toBeGreaterThan(segs.length - 10);
  });
});
