// ─── v567 — Ten Stops: Ecclesiastes registered (the thirteenth tour) ───────
// Ecclesiastes joins the registry in exactly the
// v508/v511/v516/v518/v555/v557/v560/v563/v566 shape: a
// NotebookLM Deep Dive tour of Jonathan's own commentary
// notes, from the stop list he locked on 2026-12-07 — all
// ten earned their seats on session singling-out, no fill
// picks needed — generated, verified against its own
// transcript stop-by-stop in order, then hosted in the
// ten-stops-library release at the exact byte size pinned
// here. The NotebookLM title is "How Ecclesiastes Exposes
// Modern Vanity"; its shown 20:48 stands just PAST his
// 15–20-minute target — flagged, untrimmed, as generated
// (the Jonah, Joshua and 2 Kings tours stand over the
// target the same way). One steering call WAS made, his own
// pick (2026-12-07: steer the generated wording): at Stop 6
// the flagged Rhett and Link passage is framed by his
// settled view — trust rests on what is proven over time,
// and no one's heart can be pronounced settled from the
// outside — with his own sorrow for them quoted in the
// audio ("I do have a certain degree of sorrow for them
// though. It's not all judgment"); their interior state is
// nowhere pronounced settled fact, and the transcript
// verifies the landing. His notes themselves went in whole
// and unedited. Named honestly, from the tour's own
// stops.json: Stop 9's passage (Ecclesiastes 11:1-8) is
// announced in the audio but its title, "Right Now", is not
// spoken — the stop's content (sow now, don't rush youth
// into adulthood) is fully on-theme. Everything the
// registry drives — the book pages' cards, the downloads
// home, the v507 chapter indicators — lights up for
// Ecclesiastes from the registry alone, and the session
// carries its transcript (235 segments) for the player's
// follow-along, pinned at the model level here; the render
// is pinned in ten-stops-v567-listen.test.tsx.
//
// Ten of the book's twelve chapters hold exactly one stop
// each; chapters 3 and 7 hold none — the chapter map pins
// the model's own rule: every stop is a mark
// (tenStopMarks), a chapter's seat (tenStopChapterMap) goes
// to its stop, stopMarksForChapter carries the chapter's
// whole list, and a chapter with no stop answers null,
// exactly as every tour's unseated chapters do.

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
const JONAH = getTenStops('Jonah')!;
const ECCLESIASTES = getTenStops('Ecclesiastes')!;

// The stops exactly as the tour's stops.json file carries them
// (read from ~/workspace/devotionals/transcripts/ecclesiastes-
// ten-stops/stops.json — the announcement seconds of the
// verified run).
const ECCLESIASTES_STOPS = [
  { title: 'The Preacher King', passage: 'Ecclesiastes 1:12-18', startSec: 97.9 },
  { title: 'The End of Labor', passage: 'Ecclesiastes 2:18-23', startSec: 211.7 },
  { title: 'Oppression Speaks', passage: 'Ecclesiastes 4:1-3', startSec: 302.3 },
  { title: 'Religious Practice', passage: 'Ecclesiastes 5:1-7', startSec: 421.2 },
  { title: 'Continual Evil', passage: 'Ecclesiastes 6:1-6', startSec: 539.8 },
  { title: 'Time & Judgement', passage: 'Ecclesiastes 8:1-8', startSec: 608.9 },
  { title: 'Wisdom Saves', passage: 'Ecclesiastes 9:13-18', startSec: 764.8 },
  { title: 'Sharpening Tools', passage: 'Ecclesiastes 10:8-11', startSec: 817.2 },
  { title: 'Right Now', passage: 'Ecclesiastes 11:1-8', startSec: 951.8 },
  { title: 'The Conclusion', passage: 'Ecclesiastes 12:13-14', startSec: 1039.4 },
];

// ─── The registry holds thirteen tours ──────────────────────────────────────

describe('v567 Ten Stops registry — thirteen tours', () => {
  it('exactly thirteen, Ecclesiastes appended after Jonah, Hebrews still first', () => {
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

  it('Ecclesiastes at its hosted facts', () => {
    expect(ECCLESIASTES.title).toBe('Ten Stops in Ecclesiastes');
    expect(ECCLESIASTES.fileName).toBe('ecclesiastes-ten-stops.m4a');
    expect(ECCLESIASTES.sizeBytes).toBe(6583668);
    expect(ECCLESIASTES.durationSec).toBe(1248);
    expect(formatClock(ECCLESIASTES.durationSec)).toBe('20:48');
    const url = new URL(ECCLESIASTES.url);
    expect(url.host).toBe('github.com');
    expect(url.pathname).toBe(
      '/ir0weez/prayer-app/releases/download/ten-stops-library/ecclesiastes-ten-stops.m4a',
    );
  });

  it('Ecclesiastes carries exactly the transcript’s ten stops', () => {
    expect(ECCLESIASTES.movements).toEqual(ECCLESIASTES_STOPS);
    expect(ECCLESIASTES.movements[0].startSec).toBe(97.9);
    expect(ECCLESIASTES.movements[9].startSec).toBe(1039.4);
  });

  it('the v508/v511/v516/v518/v555/v557/v560/v563/v566 twelve are untouched by the registration', () => {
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
    expect(SONG.sizeBytes).toBe(3716267);
    expect(JONAH.sizeBytes).toBe(7303169);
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
    expect(SONG.movements).toHaveLength(10);
    expect(JONAH.movements).toHaveLength(10);
  });

  it('Isaiah — the next written commentary, no tour — carries the null seat now', () => {
    expect(getTenStops('Isaiah')).toBeNull();
    expect(tenStopsTranscript('Isaiah')).toBeNull();
  });
});

// ─── The v507 indicators read Ecclesiastes from the registry ────────────────

describe('v567 indicators — Ecclesiastes stop chapters', () => {
  it('every Ecclesiastes stop resolves to a mark, in tour order', () => {
    const marks = tenStopMarks(ECCLESIASTES);
    expect(marks).toHaveLength(10);
    expect(marks.map((m) => m.stop)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(marks.map((m) => m.chapter)).toEqual([1, 2, 4, 5, 6, 8, 9, 10, 11, 12]);
  });

  it('the chapter map seats each seated chapter’s stop — chapters 3 and 7 hold none', () => {
    const map = tenStopChapterMap(ECCLESIASTES);
    const asObj: Record<number, number> = {};
    for (const [ch, mark] of map) asObj[ch] = mark.stop;
    expect(asObj).toEqual({
      1: 1,
      2: 2,
      4: 3,
      5: 4,
      6: 5,
      8: 6,
      9: 7,
      10: 8,
      11: 9,
      12: 10,
    });
    expect(stopMarksForChapter(ECCLESIASTES, 1).map((m) => m.stop)).toEqual([1]);
    expect(stopMarksForChapter(ECCLESIASTES, 2).map((m) => m.stop)).toEqual([2]);
    expect(stopMarksForChapter(ECCLESIASTES, 4).map((m) => m.stop)).toEqual([3]);
    expect(stopMarksForChapter(ECCLESIASTES, 5).map((m) => m.stop)).toEqual([4]);
    expect(stopMarksForChapter(ECCLESIASTES, 6).map((m) => m.stop)).toEqual([5]);
    expect(stopMarksForChapter(ECCLESIASTES, 8).map((m) => m.stop)).toEqual([6]);
    expect(stopMarksForChapter(ECCLESIASTES, 9).map((m) => m.stop)).toEqual([7]);
    expect(stopMarksForChapter(ECCLESIASTES, 10).map((m) => m.stop)).toEqual([8]);
    expect(stopMarksForChapter(ECCLESIASTES, 11).map((m) => m.stop)).toEqual([9]);
    expect(stopMarksForChapter(ECCLESIASTES, 12).map((m) => m.stop)).toEqual([10]);
    expect(stopMarksForChapter(ECCLESIASTES, 3)).toEqual([]);
    expect(stopMarksForChapter(ECCLESIASTES, 7)).toEqual([]);
  });

  it('Ecclesiastes 1 carries Stop 1 — The Preacher King', () => {
    const mark = stopMarkForChapter(ECCLESIASTES, 1);
    expect(mark?.stop).toBe(1);
    expect(mark?.title).toBe('The Preacher King');
    expect(mark?.startSec).toBe(97.9);
    expect(mark?.rangeLabel).toBe('1:12–18');
  });

  it('Ecclesiastes 12 carries Stop 10 — The Conclusion, the chapter’s seat', () => {
    const mark = stopMarkForChapter(ECCLESIASTES, 12);
    expect(mark?.stop).toBe(10);
    expect(mark?.title).toBe('The Conclusion');
    expect(mark?.startSec).toBe(1039.4);
    expect(mark?.rangeLabel).toBe('12:13–14');
  });

  it('chapters 3 and 7 — and a chapter beyond the book — answer null', () => {
    expect(stopMarkForChapter(ECCLESIASTES, 3)).toBeNull();
    expect(stopMarkForChapter(ECCLESIASTES, 7)).toBeNull();
    expect(stopMarkForChapter(ECCLESIASTES, 13)).toBeNull();
  });
});

// ─── The downloads model lists all thirteen, in their book colours ──────────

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

describe('v567 downloads — all thirteen tours, disk truth and book colours', () => {
  it('lists all thirteen at their registry sizes, newest first', async () => {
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
    fake.files.set(uriFor(JONAH), { size: JONAH.sizeBytes, mtime: 1200 });
    fake.files.set(uriFor(ECCLESIASTES), { size: ECCLESIASTES.sizeBytes, mtime: 1300 });
    const items = await refreshDownloads();
    expect(items.map((i) => i.entry.book)).toEqual([
      'Ecclesiastes',
      'Jonah',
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
      ECCLESIASTES.sizeBytes,
      JONAH.sizeBytes,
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

  it('Ecclesiastes dresses in the YELLOW family — the Job–Song of Solomon band', () => {
    const ecclesiastes = bookColorsFor('Ecclesiastes', false)!;
    const job = bookColorsFor('Job', false)!;
    const song = bookColorsFor('Song of Solomon', false)!;
    const isaiah = bookColorsFor('Isaiah', false)!;
    const jonah = bookColorsFor('Jonah', false)!;
    // The v420 bands: Job–Song of Solomon is the YELLOW band,
    // and Ecclesiastes stands inside it beside Job and Song of
    // Solomon; Isaiah wears GREEN, Jonah wears BLUE.
    expect(ecclesiastes.hue).toBe('yellow');
    expect(ecclesiastes.primary).toBe(job.primary);
    expect(ecclesiastes.primary).toBe(song.primary);
    expect(ecclesiastes.primary).not.toBe(isaiah.primary);
    expect(ecclesiastes.primary).not.toBe(jonah.primary);
    expect(isaiah.hue).toBe('green');
    expect(jonah.hue).toBe('blue');
  });
});

// ─── The Ecclesiastes transcript's data and its model ───────────────────────

describe('v567 transcripts — the Ecclesiastes tour’s own words, at segment level', () => {
  it('the transcript is present at its transcribed segment count', () => {
    expect(tenStopsTranscript('Ecclesiastes')).toHaveLength(235);
  });

  it('segments open at 0 and stay in spoken order', () => {
    const segs = tenStopsTranscript('Ecclesiastes')!;
    expect(segs[0].startSec).toBe(0);
    for (let i = 1; i < segs.length; i++) {
      expect(segs[i].startSec).toBeGreaterThanOrEqual(segs[i - 1].startSec);
    }
    expect(segs.every((s) => s.text.length > 0)).toBe(true);
    expect(segs[segs.length - 1].startSec).toBeLessThan(ECCLESIASTES.durationSec);
  });

  it('the session carries its transcript through tenStopsAsDevotional', () => {
    const session = tenStopsAsDevotional(ECCLESIASTES);
    expect(session.transcriptSegments).toBe(tenStopsTranscript('Ecclesiastes'));
    expect(session.transcriptSegments).toHaveLength(235);
    expect(session.movements).toEqual(ECCLESIASTES.movements);
  });

  it('rows group pre-Stop-1 segments under Introduction, then under their stops', () => {
    const segs = tenStopsTranscript('Ecclesiastes')!;
    const rows = tenStopsTranscriptRows(segs, ECCLESIASTES.movements);
    const headers = rows.filter((r) => r.kind === 'header');
    expect(headers).toHaveLength(11); // Introduction + the ten stops
    expect(headers[0]).toEqual({ kind: 'header', label: 'Introduction' });
    expect(headers[1]).toEqual({
      kind: 'header',
      label: 'The Preacher King',
      passage: 'Ecclesiastes 1:12-18',
    });
    expect(headers[10]).toEqual({
      kind: 'header',
      label: 'The Conclusion',
      passage: 'Ecclesiastes 12:13-14',
    });
    const segRows = rows.filter((r) => r.kind === 'segment');
    expect(segRows).toHaveLength(segs.length);
    const introCount = segs.filter((s) => s.startSec < ECCLESIASTES.movements[0].startSec).length;
    const firstHeaderAt = rows.findIndex((r) => r.kind === 'header' && r.label === 'The Preacher King');
    expect(rows.slice(1, firstHeaderAt).filter((r) => r.kind === 'segment')).toHaveLength(
      introCount,
    );
  });

  it('the active segment is the last one begun at the position', () => {
    const segs = tenStopsTranscript('Ecclesiastes')!;
    expect(activeTenStopsTranscriptSegment(segs, 0)).toBe(0);
    expect(activeTenStopsTranscriptSegment(segs, -5)).toBe(-1);
    // At Stop 10's first second, the lit segment is the first one
    // at or after it — the segment the announcement opens.
    const at = activeTenStopsTranscriptSegment(segs, 1039.4);
    expect(segs[at].startSec).toBeLessThanOrEqual(1039.4);
    expect(segs[at + 1].startSec).toBeGreaterThan(1039.4);
    // Deep in the last stop, the active segment is near the end.
    const late = activeTenStopsTranscriptSegment(segs, 1245);
    expect(late).toBeGreaterThan(segs.length - 10);
  });
});
