// ─── v367 — the Bible verse tap is retired ───────────────────────────────
// Jonathan's Oct 30 ruling, after a screen recording showed the
// verse text doubling/garbling when tapped: a plain tap on a
// verse does nothing. The per-verse chevron is the only tap door
// for the entry; text selection starts only from a long-press.
// The selection's Bubble and Note actions remain the path into
// a verse-seated composer.
// v378 addendum (same day, his ruling): "does nothing" now has
// exactly one exception — a tap that began while a selection
// was standing clears that selection (tap-outside-to-deselect).
// v405 SUPERSESSION (Nov 1): the ruling stands, carried by the
// platform instead of the engine. His pick — native selection
// everywhere — deletes the custom engine: a plain tap does
// nothing because the native text carries no tap handler at
// all; the platform's long-press raises selection with its own
// handles and menu; dismissal is the platform's own. There is
// no tapInert flag, no 350ms timer, no registry — the pins
// below hold v367's outcomes in their v405 form.
// v565 ADDENDUM (Dec 3, his order — "Can we make the verse
// itself tappable to cross off those verses?", refined the
// same day): a plain tap now DOES one thing, on ONE verse —
// the SET's (note grouping's) FIRST verse. Its block carries
// a touch OBSERVER: the block never claims the responder,
// fires only on a quick, nearly-still begin-and-end on that
// verse (350ms / 10px — under the long-press timeout, inside
// the scroll slop), and toggles the set's read mark. Every
// later verse stays inert — his reason: no accidents, a tap
// landing mid-text while stopping a scroll must never
// silently check a set off. The verse TEXT still carries no
// tap handler and never opens the composer. Every v367
// outcome below stands unchanged: selection, its menu and
// the composer behave exactly as v405 left them; the
// rendered behaviour is pinned in
// bible-v559-section-reads.test.tsx (g)+(h).

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (rel: string) => readFileSync(join(process.cwd(), rel), "utf8");
const chapter = read("components/bible-v205/chapter-page.tsx");
const nativeSel = read("components/bible-v205/native-selectable-text.tsx");

describe("v367 — a plain verse tap changes nothing (v405 form)", () => {
  it("the verse's native text carries no tap handler and no tap-to-composer prop", () => {
    expect(chapter).toContain("<NativeSelectableText");
    expect(chapter).not.toContain("tapInert");
    expect(chapter).not.toContain("onPressText={() => openComposerForVerse(v)}");
    expect(chapter).not.toContain("onPressText");
  });

  it("the entry head itself is no longer a Pressable — the chevron is the one tap toggle", () => {
    expect(chapter).toContain("<View\n        style={[styles.entryHead, hasBubbles ? styles.entryHeadBubbled : null]}");
    expect(chapter.match(/<Pressable onPress=\{\(\) => actions\.toggleOpen\(entry\)\}/g)).toHaveLength(1);
    expect(chapter).toContain("name={props.open ? 'expand-less' : 'expand-more'}");
  });
});

describe("v565 — the verse tap's seat: an observer on the set's first verse block, never the text", () => {
  it("the tap is a touch observer on the verse block, gated quick + still, routing the verse's owner", () => {
    expect(chapter).toContain("section-read-verse-toggle-");
    expect(chapter).toContain("onTouchStart");
    expect(chapter).toContain("onTouchEnd");
    expect(chapter).toContain("VERSE_TAP_MAX_MS = 350");
    expect(chapter).toContain("VERSE_TAP_SLOP_PX = 10");
    expect(chapter).toContain("props.onToggleSet!(owner)");
    expect(chapter).toContain("onToggleSet={handleToggleSet}");
  });

  it("the observer seats ONLY on the set's first printed verse — every later verse stays inert", () => {
    expect(chapter).toContain("v === Math.max(owner.start, firstVerse)");
  });

  it("no set bubble stands in the reader (his Dec 3 decision: the first verse is the only door)", () => {
    expect(chapter).not.toContain("section-read-set-toggle-");
    expect(chapter).not.toContain("setBubble");
  });
});

describe("v367 — selection and its actions are untouched (v405 form)", () => {
  it("selection starts from the platform long-press — no custom timer or drag anywhere", () => {
    expect(nativeSel).toContain("@physiotutors/react-native-selectable-text");
    expect(nativeSel).not.toContain("delayLongPress");
    expect(nativeSel).not.toContain("onLongPress");
    expect(chapter).not.toContain("delayLongPress");
  });

  it("the selection menu still seats Bubble and Note on the verse", () => {
    // v427 amendment: the tint write routes to the entry owning
    // the verse (a folded lead verse writes to the lead entry);
    // for every verse of an unfolded entry that IS `entry`.
    expect(chapter).toContain("actions.phraseTint(leadForVerse(v) ?? entry, v, range, tint)");
    expect(chapter).toContain("onBubble={() => openComposerForVerse(v, { bubble: true })}");
    expect(chapter).toContain("onNote={() => openComposerForVerse(v)}");
  });

  it("his own lines keep their separate tap-to-edit affordance", () => {
    // v405: the tap is direct again — native selection needs
    // no standing-selection guard (the platform dismisses its
    // own selection), so the v378 wrapper block is gone and
    // the tap calls editSelfLine exactly as v367 left it.
    // v427 amendment: the handler now takes its piece (host or
    // folded lead) — same direct tap, same edit door.
    expect(chapter).not.toContain("hasActiveSelection");
    expect(chapter).toContain("editSelfLine(piece, i);");
  });
});
