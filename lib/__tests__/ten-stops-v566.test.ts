// ─── v566 — Ten Stops: Jonah registered (the twelfth tour) ─────────────────
// Jonah joins the registry in exactly the
// v508/v511/v516/v518/v555/v557/v560/v563 shape: a NotebookLM
// Deep Dive tour of Jonathan's own commentary notes, from the
// stop list he locked on 2026-12-03 — WITH the swap he picked
// at lock time (Jonah 3:10 stands as its own Stop 8 and the
// 4:6-8 seat folded into Stop 10 as its companion, so no stop
// in the locked tour is a fill) — generated, verified against
// its own transcript stop-by-stop in order, then hosted in
// the ten-stops-library release at the exact byte size pinned
// here. The NotebookLM title is "Jonah Loved Comfort More
// Than People"; its shown 23:04 stands PAST his 15–20-minute
// target — long for a four-chapter book — flagged, untrimmed,
// as generated (the Joshua and 2 Kings tours stand over the
// ceiling the same way). One steering call WAS made, his own
// pick (2026-12-03: steer the generated wording): at Stop 7
// the flagged 3:5-9 line is framed by his own resolution,
// quoted in the audio — "I don't believe a person must repent
// to receive salvation. Don't get it twisted" — and the
// transcript verifies the landing; his notes themselves went
// in whole and unedited. Everything the registry drives —
// the book pages' cards, the downloads home, the v507
// chapter indicators — lights up for Jonah from the registry
// alone, and the session carries its transcript (246
// segments) for the player's follow-along, pinned at the
// model level here; the render is pinned in
// ten-stops-v566-listen.test.tsx.
//
// Every chapter holds more than one stop: chapter 1 holds
// Stops 1–3, chapter 2 holds Stops 4–5, chapter 3 holds
// Stops 6–8 and chapter 4 holds Stops 9–10 — the chapter
// map pins the model's own rule: every stop is a mark
// (tenStopMarks), and a chapter's seat (tenStopChapterMap)
// goes to the first stop in tour order, with
// stopMarksForChapter carrying the chapter's whole list,
// exactly as the Ruth and Song of Solomon tours' shared
// chapters do.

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

// The stops exactly as the tour's stops.json file carries them
// (read from ~/workspace/devotionals/transcripts/jonah-ten-
// stops/stops.json — the announcement seconds of the verified
// run).
const JONAH_STOPS = [
  { title: 'Run Jonah, Run', passage: 'Jonah 1:1-3', startSec: 123.6 },
  { title: 'Jonah is Caught', passage: 'Jonah 1:4-10', startSec: 276.7 },
  { title: "Jonah's Solution", passage: 'Jonah 1:11-16', startSec: 399.3 },
  { title: "Jonah's Prayer", passage: 'Jonah 2:1-9', startSec: 500.4 },
  { title: 'Vomited On Land', passage: 'Jonah 2:10', startSec: 644.5 },
  { title: 'Jonah Preaches', passage: 'Jonah 3:1-4', startSec: 709.6 },
  { title: 'The People Believe', passage: 'Jonah 3:5-9', startSec: 807.6 },
  { title: 'The Lord Grants Mercy', passage: 'Jonah 3:10', startSec: 949.1 },
  { title: "Jonah's Anger", passage: 'Jonah 4:1-5', startSec: 1019.6 },
  { title: 'Pity for Life', passage: 'Jonah 4:9-11', startSec: 1134.5 },
];

// ─── The registry holds twelve tours ────────────────────────────────────────

describe('v566 Ten Stops registry — twelve tours', () => {
  it('exactly twelve, Jonah appended after Song of Solomon, Hebrews still first', () => {
    // v567 RE-BASE (2026-12-07): Ecclesiastes was generated,
    // verified and hosted the same way and registered in
    // v567, appended after Jonah — the registry now holds
    // thirteen; the twelve tours of v566 still lead in the
    // same order.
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

  it('Jonah at its hosted facts', () => {
    expect(JONAH.title).toBe('Ten Stops in Jonah');
    expect(JONAH.fileName).toBe('jonah-ten-stops.m4a');
    expect(JONAH.sizeBytes).toBe(7303169);
    expect(JONAH.durationSec).toBe(1384);
    expect(formatClock(JONAH.durationSec)).toBe('23:04');
    const url = new URL(JONAH.url);
    expect(url.host).toBe('github.com');
    expect(url.pathname).toBe(
      '/ir0weez/prayer-app/releases/download/ten-stops-library/jonah-ten-stops.m4a',
    );
  });

  it('Jonah carries exactly the transcript’s ten stops', () => {
    expect(JONAH.movements).toEqual(JONAH_STOPS);
    expect(JONAH.movements[0].startSec).toBe(123.6);
    expect(JONAH.movements[9].startSec).toBe(1134.5);
  });

  it('the v508/v511/v516/v518/v555/v557/v560/v563 eleven are untouched by the registration', () => {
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
  });

  it('Ecclesiastes — the next written commentary, no tour — carries the null seat now', () => {
    // v567 RE-BASE (2026-12-07): Ecclesiastes has a tour now
    // too (registered in v567, pinned in
    // ten-stops-v567.test.ts). Isaiah — the next written
    // commentary, no tour — carries the null seat instead.
    expect(getTenStops('Isaiah')).toBeNull();
    expect(tenStopsTranscript('Isaiah')).toBeNull();
  });
});

// ─── The v507 indicators read Jonah from the registry ───────────────────────

describe('v566 indicators — Jonah stop chapters', () => {
  it('every Jonah stop resolves to a mark, in tour order', () => {
    const marks = tenStopMarks(JONAH);
    expect(marks).toHaveLength(10);
    expect(marks.map((m) => m.stop)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(marks.map((m) => m.chapter)).toEqual([1, 1, 1, 2, 2, 3, 3, 3, 4, 4]);
  });

  it('the chapter map seats each chapter’s first stop — every chapter holds more than one', () => {
    const map = tenStopChapterMap(JONAH);
    const asObj: Record<number, number> = {};
    for (const [ch, mark] of map) asObj[ch] = mark.stop;
    expect(asObj).toEqual({
      1: 1,
      2: 4,
      3: 6,
      4: 9,
    });
    expect(stopMarksForChapter(JONAH, 1).map((m) => m.stop)).toEqual([1, 2, 3]);
    expect(stopMarksForChapter(JONAH, 2).map((m) => m.stop)).toEqual([4, 5]);
    expect(stopMarksForChapter(JONAH, 3).map((m) => m.stop)).toEqual([6, 7, 8]);
    expect(stopMarksForChapter(JONAH, 4).map((m) => m.stop)).toEqual([9, 10]);
  });

  it('Jonah 1 carries Stop 1 — Run Jonah, Run', () => {
    const mark = stopMarkForChapter(JONAH, 1);
    expect(mark?.stop).toBe(1);
    expect(mark?.title).toBe('Run Jonah, Run');
    expect(mark?.startSec).toBe(123.6);
    expect(mark?.rangeLabel).toBe('1:1–3');
  });

  it('Jonah 4 carries Stop 9 — Jonah’s Anger, the chapter’s seat', () => {
    const mark = stopMarkForChapter(JONAH, 4);
    expect(mark?.stop).toBe(9);
    expect(mark?.title).toBe("Jonah's Anger");
    expect(mark?.startSec).toBe(1019.6);
    expect(mark?.rangeLabel).toBe('4:1–5');
  });

  it('a chapter beyond the book answers null', () => {
    expect(stopMarkForChapter(JONAH, 5)).toBeNull();
  });
});

// ─── The downloads model lists all twelve, in their book colours ────────────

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

describe('v566 downloads — all twelve tours, disk truth and book colours', () => {
  it('lists all twelve at their registry sizes, newest first', async () => {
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
    const items = await refreshDownloads();
    expect(items.map((i) => i.entry.book)).toEqual([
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

  it('Jonah dresses in the BLUE family — the Hosea–Malachi band', () => {
    const jonah = bookColorsFor('Jonah', false)!;
    const hosea = bookColorsFor('Hosea', false)!;
    const micah = bookColorsFor('Micah', false)!;
    const song = bookColorsFor('Song of Solomon', false)!;
    const isaiah = bookColorsFor('Isaiah', false)!;
    // The v420 bands: Hosea–Malachi is the BLUE band, and
    // Jonah stands inside it beside Hosea and Micah; Song of
    // Solomon wears YELLOW, Isaiah wears GREEN.
    expect(jonah.hue).toBe('blue');
    expect(jonah.primary).toBe(hosea.primary);
    expect(jonah.primary).toBe(micah.primary);
    expect(jonah.primary).not.toBe(song.primary);
    expect(jonah.primary).not.toBe(isaiah.primary);
    expect(song.hue).toBe('yellow');
    expect(isaiah.hue).toBe('green');
  });
});

// ─── The Jonah transcript's data and its model ──────────────────────────────

describe('v566 transcripts — the Jonah tour’s own words, at segment level', () => {
  it('the transcript is present at its transcribed segment count', () => {
    expect(tenStopsTranscript('Jonah')).toHaveLength(246);
  });

  it('segments open at 0 and stay in spoken order', () => {
    const segs = tenStopsTranscript('Jonah')!;
    expect(segs[0].startSec).toBe(0);
    for (let i = 1; i < segs.length; i++) {
      expect(segs[i].startSec).toBeGreaterThanOrEqual(segs[i - 1].startSec);
    }
    expect(segs.every((s) => s.text.length > 0)).toBe(true);
    expect(segs[segs.length - 1].startSec).toBeLessThan(JONAH.durationSec);
  });

  it('the session carries its transcript through tenStopsAsDevotional', () => {
    const session = tenStopsAsDevotional(JONAH);
    expect(session.transcriptSegments).toBe(tenStopsTranscript('Jonah'));
    expect(session.transcriptSegments).toHaveLength(246);
    expect(session.movements).toEqual(JONAH.movements);
  });

  it('rows group pre-Stop-1 segments under Introduction, then under their stops', () => {
    const segs = tenStopsTranscript('Jonah')!;
    const rows = tenStopsTranscriptRows(segs, JONAH.movements);
    const headers = rows.filter((r) => r.kind === 'header');
    expect(headers).toHaveLength(11); // Introduction + the ten stops
    expect(headers[0]).toEqual({ kind: 'header', label: 'Introduction' });
    expect(headers[1]).toEqual({
      kind: 'header',
      label: 'Run Jonah, Run',
      passage: 'Jonah 1:1-3',
    });
    expect(headers[10]).toEqual({
      kind: 'header',
      label: 'Pity for Life',
      passage: 'Jonah 4:9-11',
    });
    const segRows = rows.filter((r) => r.kind === 'segment');
    expect(segRows).toHaveLength(segs.length);
    const introCount = segs.filter((s) => s.startSec < JONAH.movements[0].startSec).length;
    const firstHeaderAt = rows.findIndex((r) => r.kind === 'header' && r.label === 'Run Jonah, Run');
    expect(rows.slice(1, firstHeaderAt).filter((r) => r.kind === 'segment')).toHaveLength(
      introCount,
    );
  });

  it('the active segment is the last one begun at the position', () => {
    const segs = tenStopsTranscript('Jonah')!;
    expect(activeTenStopsTranscriptSegment(segs, 0)).toBe(0);
    expect(activeTenStopsTranscriptSegment(segs, -5)).toBe(-1);
    // At Stop 10's first second, the lit segment is the first one
    // at or after it — the segment the announcement opens.
    const at = activeTenStopsTranscriptSegment(segs, 1134.5);
    expect(segs[at].startSec).toBeLessThanOrEqual(1134.5);
    expect(segs[at + 1].startSec).toBeGreaterThan(1134.5);
    // Deep in the last stop, the active segment is near the end.
    const late = activeTenStopsTranscriptSegment(segs, 1350);
    expect(late).toBeGreaterThan(segs.length - 10);
  });
});
