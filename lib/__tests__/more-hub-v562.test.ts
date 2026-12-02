/**
 * v562 — the More hub list scrolls again.
 *
 * Jonathan's phone verdict (Dec 1, late evening): "The list won't
 * let me scroll..." — the hub's bottom rows (Boss Badges, Budget)
 * were unreachable. Root cause: renderMoreScreen's two ScrollViews
 * (the main hub list and its Families state) carried
 * `marginTop: -insets.top` but no flex, so each scroller sized
 * itself to its content — the scrollable range was zero and the
 * overflow rows painted off-screen. The Settings scroller in the
 * same file carries `flex: 1` beside the same marginTop trick and
 * always scrolled.
 *
 * These pins hold:
 *  1. BOTH More hub ScrollViews (hub list + Families state) carry
 *     `flex: 1` in their style, in the Settings scroller's pattern.
 *  2. There are exactly two of them — a third More scroller added
 *     without the flex would re-open this bug silently.
 *  3. The Settings reference scroller still carries flex: 1 (the
 *     pattern these two were matched to).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "..", "..");
const source = readFileSync(join(root, "app", "(tabs)", "index.tsx"), "utf8");

// renderMoreScreen spans from its declaration to the navTab
// resolution that follows it in the shell.
const moreStart = source.indexOf("const renderMoreScreen = () => {");
const moreEnd = source.indexOf("const navTab: AppNavTab", moreStart);
const moreScreen = source.slice(moreStart, moreEnd);

const moreScrollers =
  moreScreen.match(
    /<ScrollView[^>]*onScroll=\{topFadeScrollHandler\(moreFadeScrollY\)\}[^>]*>/g,
  ) ?? [];

describe("v562 — More hub scrollers carry flex: 1", () => {
  it("renderMoreScreen is found", () => {
    expect(moreStart).toBeGreaterThan(-1);
    expect(moreEnd).toBeGreaterThan(moreStart);
  });

  it("the hub has exactly two scrollers (list + Families state)", () => {
    expect(moreScrollers).toHaveLength(2);
  });

  it("every More hub scroller carries flex: 1", () => {
    for (const scroller of moreScrollers) {
      expect(scroller).toContain(
        "style={{ flex: 1, backgroundColor: isSkinned ? undefined : pm.ground, marginTop: -insets.top }}",
      );
    }
  });

  it("the Settings reference scroller still carries flex: 1", () => {
    expect(source).toContain(
      "style={{ flex: 1, backgroundColor: sm.ground, marginTop: -insets.top }}",
    );
  });
});
