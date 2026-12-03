// ─── v205 shared rendering: his blocks, bands, callouts, status chips ───────
// v250 "The Bible, Material": the section band is now the head of a
// big tonal section CARD (the card itself is laid out by the chapter
// page / Stories), wearing the section's own derived hue. The meaning
// surfaces (Highlight gold, the category code) keep their dress.
//
// v311 "The Bible, to the Drawing" (approved Oct 28, 12:42 — his
// Notion layout, ruled 11:52 the same day): his note is NO LONGER the
// v250 filled seed card. Main note text flows as bare text at the
// full verse-column width; the four typed kinds — Highlight,
// Definition, Quote, Personal Story — sit BETWEEN stretches of that
// text in their family-coloured boxes with a small kind tag; Main
// Thought flows as plain text too (it was never in his boxed list).
// The v250 filled-card dress survives only in the palette derivation
// (the Stories cover field wears noteFill now).
//
// v419 (approved Nov 2 — the v3 Material box set, Studio pass -61's
// phone half): the typed kinds wear their own per-kind Material
// dresses now (box-dresses.ts holds the selection + the values),
// and Main Thought joins them in its serif headline card. Plain
// prose still flows bare; the v311 family box below survives only
// for the Someone said kind-'quote' callout, whose dress is settled.

import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { NoteCategory, StudyStatus, V205Block } from '@/lib/bible-v205/types';
import { CATEGORY_META, type CategoryMeta } from '@/lib/bible-v205/categories';
import type { PhraseHighlight, TintColor } from '@/lib/bible-v205/marks';
import { fmtStyleRanges, fmtTokens, stripFmtText, type FmtKind } from '@/lib/bible-v205/fmt-text';
import { boxDressColors, boxDressFor, definitionTerm } from '@/lib/bible-v205/box-dresses';
import { rangeLabel, useBiblePalette, type BiblePalette, type BibleSectionTone } from './palette';
import { NativeSelectableText } from './native-selectable-text';

/**
 * His color code made visible: a small labeled tag in the category's
 * own color — a colored note in his pages is a KIND of note (a
 * definition, a quote, a good thought to speak on…), not decoration.
 */
export function CategoryTag({ category, phrase }: { category: NoteCategory; phrase?: boolean }) {
  const meta = CATEGORY_META[category];
  return (
    <View style={[styles.catTag, { backgroundColor: meta.bg, borderColor: meta.color }]}>
      <View style={[styles.catDot, { backgroundColor: meta.color }]} />
      <Text style={[styles.catTagText, { color: meta.ink }]}>{phrase ? meta.phrase : meta.label}</Text>
    </View>
  );
}

export function Ornament({ palette }: { palette: BiblePalette }) {
  return (
    <View style={styles.orn}>
      <View style={[styles.ornLine, { backgroundColor: palette.band }]} />
      <Text style={[styles.ornDia, { color: palette.rasp }]}>✦</Text>
      <View style={[styles.ornLine, { backgroundColor: palette.band }]} />
    </View>
  );
}

/**
 * v250: the section card's head — the mockup's sechead, verbatim in
 * shape: the section hue's dot, the range in strong ink, the title
 * beside it, and the quiet chevron the mockup draws at the right.
 * The tonal card around it is laid out by the caller (the chapter
 * page's section wrap, the Stories section screen), in the tone
 * passed here.
 */
export function SectionBand({
  start,
  end,
  title,
  palette,
  tone,
  sectionRead,
  sectionIndex,
  onToggleSectionRead,
}: {
  start: number;
  end: number;
  title: string | null;
  palette: BiblePalette;
  tone: BibleSectionTone;
  /** v564: the section's read mark, when the caller wires the
   * completion-bubble door (the chapter page does; Stories passes
   * nothing and the band renders exactly as before). A marked
   * section's title takes the check-off dress — line-through,
   * colour dropped to the muted tone — the same dress the
   * contents-list title takes. */
  sectionRead?: boolean;
  /** The section's 0-based seat in its chapter, for the door's
   * accessibility label (the contents door's wording). */
  sectionIndex?: number;
  /** v564: the bubble's press — the SAME toggle handler the
   * contents-list bubble runs, so a mark made in either seat
   * stands in both. Absent = no bubble at all. */
  onToggleSectionRead?: () => void;
}) {
  return (
    <View style={styles.secHead}>
      {onToggleSectionRead ? (
        <Pressable
          testID={`section-read-toggle-${start}-${end}`}
          style={styles.secToggle}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          onPress={onToggleSectionRead}
          accessibilityLabel={
            sectionRead
              ? `Section ${(sectionIndex ?? 0) + 1} read — tap to unmark`
              : `Mark section ${(sectionIndex ?? 0) + 1} as read`
          }
        >
          {sectionRead ? (
            <View style={[styles.secCheckDisc, { backgroundColor: palette.rasp }]}>
              <MaterialIcons name="check" size={12} color="#FFFFFF" />
            </View>
          ) : (
            <View style={[styles.secBubble, { borderColor: palette.rasp }]} />
          )}
        </Pressable>
      ) : null}
      <View style={[styles.secDot, { backgroundColor: tone.hue }]} />
      <Text style={[styles.secRange, { color: palette.ink }]}>{rangeLabel(start, end)}</Text>
      {title ? (
        <Text
          style={[
            styles.secTitle,
            {
              color: sectionRead ? palette.inkSoft : palette.ink,
              textDecorationLine: sectionRead ? 'line-through' : 'none',
            },
          ]}
          numberOfLines={1}
        >
          {title}
        </Text>
      ) : null}
      <MaterialIcons name="expand-more" size={18} color={palette.inkFaint} style={styles.secChev} />
    </View>
  );
}

/**
 * v390: the selection the chapter page can hand a block of his
 * commentary prose — the same shape SelfLineBlock takes for his
 * stored lines (drag-select the words; the bar offers the six
 * tints, Bubble, Note). Optional everywhere: Stories passes none
 * and renders exactly as before, the same split SelfLineBlock
 * already keeps.
 * v405: the selection is NATIVE now (native-selectable-text.tsx) —
 * the bundle carries data and actions only; the old engine's
 * drag/scroll plumbing (onDragChange) is gone with the engine.
 */
export interface BlockTextSelection {
  highlights: readonly PhraseHighlight[];
  onApplyTint: (range: { start: number; end: number }, tint: TintColor) => void;
  /** The bar's Bubble / Note — they act on the block's parent
   * verse (his ruling: bubbles dock on verses, never in notes). */
  onBubble: () => void;
  onNote: () => void;
}

/**
 * v418: his **bold** / *italic* markers as nested spans — the
 * plain-Text path's half of the fmt rendering (the selectable path
 * goes through NativeSelectableText's fmtRanges instead). Bold
 * wears fontWeight '700', the codebase's inline-bold dress;
 * italic wears fontStyle. Plain runs stay bare strings, so an
 * unmarked text renders exactly as it always did.
 */
function fmtSpanStyle(k: FmtKind): TextStyle | undefined {
  if (k === 'b') return { fontWeight: '700' };
  if (k === 'i') return { fontStyle: 'italic' };
  if (k === 'bi') return { fontWeight: '700', fontStyle: 'italic' };
  return undefined;
}

export function fmtSpans(text: string): ReactNode[] {
  return fmtTokens(text).map((t, i) =>
    t.k === '' ? (
      t.s
    ) : (
      <Text key={i} style={fmtSpanStyle(t.k)}>
        {t.s}
      </Text>
    ),
  );
}

function SelectableOrText({
  text,
  palette,
  textStyle,
  wrapStyle,
  selection,
  lead,
  format,
  termRange,
  termStyle,
}: {
  text: string;
  palette: BiblePalette;
  /** The words' font dress ONLY — margins and padding ride
   * wrapStyle, because the selectable path applies textStyle to
   * the one Text; the plain Text path used to carry them itself. */
  textStyle: TextStyle | TextStyle[];
  /** Block-level spacing (the old Text's own margins/padding),
   * applied to a wrapper so both paths lay out identically. */
  wrapStyle?: StyleProp<ViewStyle>;
  selection?: BlockTextSelection;
  /** A lead ahead of the words (the conversation prefix): nested
   * in the Text on both paths. Stored offsets never see it — the
   * native seam subtracts its length from reported ranges. */
  lead?: { text: string; style?: StyleProp<TextStyle> };
  /** v418: the words are HIS, carrying his **bold** / *italic*
   * markers (fmt-text.ts). The plain path renders the marker
   * tokens as styled spans; the selectable path hands the native
   * text the STRIPPED string plus the emphasis ranges, so the
   * words it paints and the offsets it reports are the stripped
   * coordinates every stored range addresses (the marks
   * contract). Scripture never sets this — its words stay
   * literal, markers and all. */
  format?: boolean;
  /** v419: a Definition box's term range + style, forwarded to the
   * selectable path (stripped coordinates, like the fmt ranges).
   * The plain path ignores these — the Definition dress composes
   * its term span itself there. */
  termRange?: { start: number; end: number } | null;
  termStyle?: StyleProp<TextStyle>;
}) {
  if (!selection) {
    const plain = (
      <Text style={textStyle}>
        {lead ? <Text style={lead.style}>{lead.text}</Text> : null}
        {format ? fmtSpans(text) : text}
      </Text>
    );
    return wrapStyle ? <View style={wrapStyle}>{plain}</View> : plain;
  }
  const body = (
    <NativeSelectableText
      text={format ? stripFmtText(text) : text}
      palette={palette}
      textStyle={textStyle}
      lead={lead}
      highlights={selection.highlights}
      fmtRanges={format ? fmtStyleRanges(text) : undefined}
      termRange={termRange}
      termStyle={termStyle}
      onApplyTint={selection.onApplyTint}
      onBubble={selection.onBubble}
      onNote={selection.onNote}
    />
  );
  return wrapStyle ? <View style={wrapStyle}>{body}</View> : body;
}

/**
 * v311: one of the typed kinds in its family box — the drawing's
 * nbox: radius 12, no border, the family ground, a small uppercase
 * kind tag in the family's ink, the words in plain ink.
 * v419: the typed kinds wear their own dresses now (below); this
 * box remains for the Someone said kind-'quote' callout only,
 * whose dress is settled and unchanged.
 */
function CategoryBox({
  meta,
  tag,
  text,
  palette,
  big,
  selection,
}: {
  meta: CategoryMeta;
  tag: string;
  text: string;
  palette: BiblePalette;
  big?: boolean;
  /** v390: when the caller supplies it, the box's words are
   * drag-selectable like the verses and his lines. */
  selection?: BlockTextSelection;
}) {
  const bg = meta.id === 'good-thought' ? palette.yellowBg : meta.bg;
  return (
    <View style={[styles.nbox, { backgroundColor: bg }]}>
      <Text style={[styles.ktag, { color: meta.ink }]}>{tag}</Text>
      <SelectableOrText
        text={text}
        palette={palette}
        textStyle={
          big
            ? [styles.nboxText, { color: palette.ink }, styles.nboxTextBig]
            : [styles.nboxText, { color: palette.ink }]
        }
        selection={selection}
        format
      />
    </View>
  );
}

// ─── v419: the box dresses (the approved v3 Material set) ───────────────────
// One dress per box kind; box-dresses.ts holds the selection and the
// values (the Studio's pass -61 is the same set at the desk). Every
// dress keeps the box's words selectable through the same helper the
// prose uses, and the surfaces stay flat Material tones with no
// offset drops, per the approved drawing.

/** The set's label: a filled pill in the kind's deep colour, white
 * bold uppercase letterspaced text, fully rounded. Quote wears no
 * pill — its big serif mark is its label. */
function BoxPill({ label, bg, ink }: { label: string; bg: string; ink: string }) {
  return (
    <View style={[styles.boxPill, { backgroundColor: bg }]}>
      <Text style={[styles.boxPillText, { color: ink }]}>{label}</Text>
    </View>
  );
}

/** Highlight — the yellow class: a warm gold card, radius 24 with
 * the top-right corner cut to 6 and a deeper-tonal fold triangle in
 * that corner; the words semibold. A good-thought paragraph wears
 * this same dress under its own label (box-dresses.ts). */
function HighlightDress({
  block,
  palette,
  label,
  selection,
}: {
  block: V205Block;
  palette: BiblePalette;
  label: string;
  selection?: BlockTextSelection;
}) {
  const c = boxDressColors('highlight', palette.isDark);
  return (
    <View style={[styles.boxCard, styles.hlCard, { backgroundColor: c.container }]}>
      <View
        pointerEvents="none"
        style={[styles.hlFold, { borderRightColor: c.fold }]}
      />
      <BoxPill label={label} bg={c.pillBg!} ink={c.pillInk!} />
      <SelectableOrText
        text={block.text}
        palette={palette}
        textStyle={[styles.hlText, { color: c.ink }]}
        wrapStyle={styles.boxBody}
        selection={selection}
        format
      />
    </View>
  );
}

/** Main Thought — a peach card, radius 24, the thought set as a
 * serif headline (19px), the way the drawing sets it apart from
 * the reading text around it. */
function MainThoughtDress({
  block,
  palette,
  selection,
}: {
  block: V205Block;
  palette: BiblePalette;
  selection?: BlockTextSelection;
}) {
  const c = boxDressColors('main-thought', palette.isDark);
  return (
    <View style={[styles.boxCard, styles.mtCard, { backgroundColor: c.container }]}>
      <BoxPill label="Main Thought" bg={c.pillBg!} ink={c.pillInk!} />
      <SelectableOrText
        text={block.text}
        palette={palette}
        textStyle={[styles.mtText, { color: c.ink }]}
        wrapStyle={styles.boxBody}
        selection={selection}
        format
      />
    </View>
  );
}

/** Definition — a quiet paper-toned card, radius 16: the pill, a
 * hairline, then the paragraph. When the entry's first paragraph
 * opens with a short term set off by a dash, the term is styled
 * INSIDE the paragraph (small-caps effect: uppercase, letterspaced,
 * extrabold) — never lifted out, so the rendered words stay
 * word-for-word what he wrote and every stored range still lands. */
function DefinitionDress({
  block,
  palette,
  selection,
  firstPara,
}: {
  block: V205Block;
  palette: BiblePalette;
  selection?: BlockTextSelection;
  firstPara: boolean;
}) {
  const c = boxDressColors('definition', palette.isDark);
  const split = firstPara ? definitionTerm(block.text) : null;
  const termStyle: TextStyle = {
    color: c.term ?? c.ink,
    fontWeight: '800',
    fontSize: 16.5,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  };
  const bodyStyle = [styles.defText, { color: c.ink }];
  return (
    <View style={[styles.boxCard, styles.defCard, { backgroundColor: c.container }]}>
      <BoxPill label="Definition" bg={c.pillBg!} ink={c.pillInk!} />
      <View style={[styles.defDivider, { backgroundColor: c.divider ?? palette.line }]} />
      {selection ? (
        <SelectableOrText
          text={block.text}
          palette={palette}
          textStyle={bodyStyle}
          selection={selection}
          format
          termRange={split ? { start: 0, end: split.termStrippedLength } : null}
          termStyle={termStyle}
        />
      ) : split ? (
        <Text style={bodyStyle}>
          <Text style={termStyle}>{fmtSpans(split.term)}</Text>
          <Text>{fmtSpans(split.dash)}</Text>
          <Text>{fmtSpans(split.rest)}</Text>
        </Text>
      ) : (
        <SelectableOrText text={block.text} palette={palette} textStyle={bodyStyle} format />
      )}
    </View>
  );
}

/** Quote (the category — a quote BOX he wrote, not a Someone said
 * line): a rose card with one small corner, no pill — a big serif
 * quote mark stands over an italic serif body, and the author
 * byline rides under the body when the block carries one. */
function QuoteDress({
  block,
  palette,
  selection,
}: {
  block: V205Block;
  palette: BiblePalette;
  selection?: BlockTextSelection;
}) {
  const c = boxDressColors('quote', palette.isDark);
  return (
    <View style={[styles.boxCard, styles.qCard, { backgroundColor: c.container }]}>
      <Text style={[styles.qMark, { color: c.mark }]}>“</Text>
      <SelectableOrText
        text={block.text}
        palette={palette}
        textStyle={[styles.qText, { color: c.ink }]}
        selection={selection}
        format
      />
      {block.authorName ? (
        <Text style={[styles.qByline, { color: c.ink }]}>— {block.authorName}</Text>
      ) : null}
    </View>
  );
}

/** Personal Story — a white card held by a 1.5px green outline
 * (dark mode: the app's own dark surface inside the same outline):
 * his initial in a green disc beside the pill, then the story. */
function PersonalStoryDress({
  block,
  palette,
  selection,
}: {
  block: V205Block;
  palette: BiblePalette;
  selection?: BlockTextSelection;
}) {
  const c = boxDressColors('personal-story', palette.isDark);
  const surface = palette.isDark ? palette.paper2 : c.container;
  return (
    <View style={[styles.boxCard, styles.psCard, { backgroundColor: surface, borderColor: c.outline }]}>
      <View style={styles.psHead}>
        <View style={[styles.psDisc, { backgroundColor: c.pillBg }]}>
          <Text style={styles.psDiscText}>J</Text>
        </View>
        <BoxPill label="Personal Story" bg={c.pillBg!} ink={c.pillInk!} />
      </View>
      <SelectableOrText
        text={block.text}
        palette={palette}
        textStyle={[styles.psText, { color: c.ink }]}
        wrapStyle={styles.boxBody}
        selection={selection}
        format
      />
    </View>
  );
}

/** One content block of an entry: paragraph, cross-reference, or a keeper callout. */
export function BlockView({
  block,
  palette,
  big,
  selection,
  firstPara = true,
}: {
  block: V205Block;
  palette: BiblePalette;
  big?: boolean;
  /** v390: when the caller (the chapter page) supplies it, the
   * block's words render through the selection machinery — before
   * v390 every branch below was plain Text and none of his
   * commentary prose could be selected or given a tint at all.
   * Stories passes none and renders exactly as before. */
  selection?: BlockTextSelection;
  /** v419: whether this block is its entry's first paragraph —
   * the Definition dress styles a term only in the first
   * paragraph (the Studio's term rule, identical). Callers
   * rendering an entry's block list pass the real answer; a
   * standalone block (a seated box, a dropped card) is its own
   * first paragraph, hence the default. */
  firstPara?: boolean;
}) {
  if (block.kind === 'para' || block.kind === 'conversation' || block.kind === 'note') {
    // v419: a categorized block (a Studio Definition / Quote /
    // Personal Story / Good-thought box arrives as a categorized
    // paragraph) wears its kind's dress from the approved box
    // set — box-dresses.ts holds the selection. Uncategorized
    // prose flows as bare text — the note kind included (v210's
    // no-box ruling, the whole flow's rule since v311).
    const dress = boxDressFor(block);
    if (dress === 'definition') {
      return <DefinitionDress block={block} palette={palette} selection={selection} firstPara={firstPara} />;
    }
    if (dress === 'quote') {
      return <QuoteDress block={block} palette={palette} selection={selection} />;
    }
    if (dress === 'personal-story') {
      return <PersonalStoryDress block={block} palette={palette} selection={selection} />;
    }
    if (dress === 'highlight') {
      // A good-thought paragraph: the yellow class's own dress,
      // under its own label.
      return <HighlightDress block={block} palette={palette} label="Good thought" selection={selection} />;
    }
    return (
      <SelectableOrText
        text={block.text}
        palette={palette}
        textStyle={[
          styles.paraWords,
          { color: palette.ink },
          ...(block.kind === 'conversation' ? [{ fontStyle: 'italic' as const }] : []),
        ]}
        wrapStyle={
          block.kind === 'note'
            ? [styles.paraWrap, styles.notePara as ViewStyle]
            : styles.paraWrap
        }
        selection={selection}
        format
        lead={
          block.kind === 'conversation'
            ? {
                text: 'Conversation — ',
                style: { fontStyle: 'normal', fontWeight: '700', color: palette.ink },
              }
            : undefined
        }
      />
    );
  }
  if (block.kind === 'scripture') {
    return (
      <View
        style={[
          styles.callout,
          styles.scripture,
          { backgroundColor: palette.calloutPaper, borderColor: palette.greyBorder, borderLeftColor: palette.rasp },
        ]}
      >
        <SelectableOrText
          text={`“${block.text}”`}
          palette={palette}
          textStyle={[styles.scriptureQuote, { color: palette.greyInk }]}
          selection={selection}
        />
        {block.ref ? <Text style={[styles.scriptureRef, { color: palette.ink }]}>{block.ref}</Text> : null}
      </View>
    );
  }
  if (block.kind === 'highlight') {
    // v419: the Highlight wears the approved yellow dress — the
    // folded top-right corner and the filled pill (box-dresses.ts).
    return <HighlightDress block={block} palette={palette} label="Highlight" selection={selection} />;
  }
  // v223: a quote is someone else's words, shown WITH the author's name —
  // never rendered as a plain note, never dropped. v245 (his ruling,
  // 2026-10-25: "Quote should be red"): the red family. v311: the
  // drawing's red box, the author riding the tag line.
  if (block.kind === 'quote') {
    const quoteMeta = CATEGORY_META.quote;
    return (
      <CategoryBox
        meta={quoteMeta}
        tag={block.authorName ? `Quote — ${block.authorName}` : 'Quote'}
        text={block.text}
        palette={palette}
        big={big}
        selection={selection}
      />
    );
  }
  // thought — v419: the Main Thought wears its own dress in the
  // approved set (the serif headline card), superseding v311's
  // plain-flow ruling — the desk's composer has written thoughts
  // as boxes all along, and the set gives the kind its own card.
  if (block.kind === 'thought') {
    return <MainThoughtDress block={block} palette={palette} selection={selection} />;
  }
  return (
    <SelectableOrText
      text={block.text}
      palette={palette}
      textStyle={[styles.paraWords, { color: palette.ink }]}
      wrapStyle={styles.paraWrap}
      selection={selection}
      format
    />
  );
}

/** One box seated in a host paragraph (seat-boxes.ts decides). */
export interface SeatedBoxRender {
  block: V205Block;
  /** The box's own selection bundle — its addressed washes still
   * paint inside the seated box, exactly as in its card. */
  selection?: BlockTextSelection;
  /** The run in the host block's STRIPPED coordinates. */
  start: number;
  end: number;
}

/**
 * v418: a host paragraph with boxes seated in it. The paragraph
 * renders as pieces — the prose before a run, the box in its
 * normal standalone dress (BlockView itself), the prose after —
 * cut in ONE pass over the block's stripped text, so wash ranges
 * and seat runs share the stripped coordinates and no offset ever
 * shifts. A wash range overlapping a seated run is not painted
 * in the prose (the box takes that seat); every other wash of the
 * block paints in its piece, re-based to the piece, and a
 * selection made inside a piece reports back in full-block
 * coordinates through the host block's own bundle. The run's
 * words are NOT repeated in the prose — they live in the box.
 * A seat whose run cannot be proved against the stripped text at
 * render time falls back to its standalone card under the
 * paragraph — a box must never vanish.
 */
export function SeatedBlockView({
  block,
  palette,
  selection,
  seats,
  firstPara,
}: {
  block: V205Block;
  palette: BiblePalette;
  selection?: BlockTextSelection;
  seats: readonly SeatedBoxRender[];
  /** v419: the host block's own first-paragraph answer, forwarded
   * to the no-seat fallback render of the host itself. The seated
   * boxes are standalone blocks — each is its own first paragraph
   * and keeps BlockView's default. */
  firstPara?: boolean;
}) {
  const stripped = stripFmtText(block.text);
  // Defensive partition (computeSeatPlacements already proved
  // every seat it hands over — same inputs, same stripped text):
  // a seat whose run does not fit, or that overlaps an earlier
  // seat, falls back to its standalone card below the paragraph.
  // A box must never vanish.
  const dropped: SeatedBoxRender[] = [];
  const valid: SeatedBoxRender[] = [];
  for (const s of seats) {
    if (s.start >= 0 && s.end > s.start && s.end <= stripped.length) valid.push(s);
    else dropped.push(s);
  }
  valid.sort((a, b) => a.start - b.start);
  for (let i = valid.length - 1; i > 0; i--) {
    if (valid[i].start < valid[i - 1].end) dropped.push(...valid.splice(i, 1));
  }
  const droppedCards = dropped.map((s) => (
    <BlockView key={`card-${s.start}-${s.end}`} block={s.block} palette={palette} selection={s.selection} />
  ));
  if (valid.length === 0) {
    return (
      <>
        <BlockView block={block} palette={palette} selection={selection} firstPara={firstPara} />
        {droppedCards}
      </>
    );
  }
  const fmts = fmtStyleRanges(block.text);
  const washes = (selection?.highlights ?? []).filter(
    (w) => !valid.some((s) => w.start < s.end && s.start < w.end),
  );
  const prosePiece = (from: number, to: number): ReactNode => {
    if (to <= from) return null;
    const pieceWashes = washes
      .filter((w) => w.start >= from && w.end <= to)
      .map((w) => ({ start: w.start - from, end: w.end - from, tint: w.tint }));
    const pieceFmts = fmts
      .map((f) => ({ start: Math.max(f.start, from), end: Math.min(f.end, to), k: f.k }))
      .filter((f) => f.end > f.start)
      .map((f) => ({ start: f.start - from, end: f.end - from, k: f.k }));
    return (
      <NativeSelectableText
        key={`prose-${from}`}
        text={stripped.slice(from, to)}
        palette={palette}
        textStyle={[styles.paraWords, { color: palette.ink }]}
        highlights={pieceWashes}
        fmtRanges={pieceFmts}
        onApplyTint={
          selection
            ? (range, tint) =>
                selection.onApplyTint({ start: range.start + from, end: range.end + from }, tint)
            : undefined
        }
        onBubble={selection?.onBubble}
        onNote={selection?.onNote}
      />
    );
  };
  const pieces: ReactNode[] = [];
  let cursor = 0;
  for (const seat of valid) {
    pieces.push(prosePiece(cursor, seat.start));
    pieces.push(
      <BlockView
        key={`seat-${seat.start}`}
        block={seat.block}
        palette={palette}
        selection={seat.selection}
      />,
    );
    cursor = seat.end;
  }
  pieces.push(prosePiece(cursor, stripped.length));
  return (
    <>
      <View style={styles.paraWrap}>{pieces}</View>
      {droppedCards}
    </>
  );
}

/**
 * v217: one of HIS OWN marks lines, rendered in the text flow (the
 * author split: his words live in the text; other people's words are
 * bubbles). v311 (his Notion layout, ruled Oct 28): a Note — and a
 * Main Thought, which flows as text too — renders UNBOXED: a small
 * attribution head (face + name + "on v. N", no badge chips) over
 * bare text at the full column width. A Highlight keeps its yellow
 * box (the drawing's bubble-highlight: the head rides inside the
 * box). Without a face, lines fall back to BlockView's dresses.
 */
export function SelfLineBlock({
  kind,
  text,
  palette,
  authorName,
  face,
  spanText,
  selection,
}: {
  kind: 'note' | 'highlight' | 'thought';
  text: string;
  palette: BiblePalette;
  /** v250: the author's name for the flow head. The face itself
   * arrives as a rendered node — this module stays out of the
   * bubbles component tree (its reanimated import is not every
   * surface's to carry); both callers already render AuthorFace. */
  authorName?: string;
  face?: ReactNode;
  /** "on v. 11" — the span the line rides on, as drawn. */
  spanText?: string;
  /**
   * v361: drag-selection inside the line's own words (the chapter
   * page supplies it for his faced lines; Stories leaves it off and
   * renders exactly as before). The tint action carries the range;
   * Bubble and Note act on the line's parent VERSE — his ruling:
   * bubbles are a verse-level thing, full stop — so they take none.
   * v418: the line's words render STRIPPED of his bold/italic
   * markers (fmt-text.ts), with the emphasis as styled spans — the
   * stored line ranges address the stripped string, so the
   * selectable path is handed the stripped text, never the raw.
   */
  selection?: {
    highlights: readonly PhraseHighlight[];
    onApplyTint: (range: { start: number; end: number }, tint: TintColor) => void;
    onBubble: () => void;
    onNote: () => void;
  };
}) {
  if (kind === 'highlight') {
    // v311: the drawing's bubble-highlight — the yellow box with the
    // attribution head inside it; without a face, the kind tag alone.
    return (
      <View style={[styles.nbox, { backgroundColor: palette.yellowBg }]}>
        {face ? (
          <View style={styles.flowHead}>
            {face}
            <Text style={[styles.flowName, { color: palette.ink }]} numberOfLines={1}>
              {authorName ?? ''}
            </Text>
            {spanText ? <Text style={[styles.flowSpan, { color: palette.yellowInk }]}>{spanText}</Text> : null}
          </View>
        ) : (
          <Text style={[styles.ktag, { color: CATEGORY_META['good-thought'].ink }]}>Highlight</Text>
        )}
        {selection ? (
          <NativeSelectableText
            text={stripFmtText(text)}
            palette={palette}
            textStyle={[styles.nboxText, { color: palette.ink }]}
            highlights={selection.highlights}
            fmtRanges={fmtStyleRanges(text)}
            onApplyTint={selection.onApplyTint}
            onBubble={selection.onBubble}
            onNote={selection.onNote}
          />
        ) : (
          <Text style={[styles.nboxText, { color: palette.ink }]}>{fmtSpans(text)}</Text>
        )}
      </View>
    );
  }
  if (face) {
    // v311: the unboxed note flow — attribution head, then the words
    // as bare text. No card, no background, no tag chip (the v250
    // filled seed card is retired by his Oct 28 ruling).
    // v361: when the caller hands over selection, the words render
    // through the selectable path — same bare dress, now natively
    // drag-selectable, his phrase highlights washing the words
    // they were made on (v405: NativeSelectableText).
    return (
      <View style={styles.flowWrap}>
        <View style={styles.flowHead}>
          {face}
          <Text style={[styles.flowName, { color: palette.ink }]} numberOfLines={1}>
            {authorName ?? ''}
          </Text>
          {spanText ? <Text style={[styles.flowSpan, { color: palette.inkSoft }]}>{spanText}</Text> : null}
        </View>
        {selection ? (
          <NativeSelectableText
            text={stripFmtText(text)}
            palette={palette}
            textStyle={[styles.flowText, { color: palette.ink }]}
            highlights={selection.highlights}
            fmtRanges={fmtStyleRanges(text)}
            onApplyTint={selection.onApplyTint}
            onBubble={selection.onBubble}
            onNote={selection.onNote}
          />
        ) : (
          <Text style={[styles.flowText, { color: palette.ink }]}>{fmtSpans(text)}</Text>
        )}
      </View>
    );
  }
  // v405: the no-face fallback takes the selection too — his lines
  // are selectable everywhere, not only where a face renders.
  return <BlockView block={{ kind, text }} palette={palette} selection={selection} />;
}

// ─── Study status chips (his Notion words, the study-system mockup) ─────────

export const STATUS_LABEL: Record<StudyStatus, string> = {
  complete: '✓ Complete',
  'in-progress': 'In progress',
  write: 'Write',
  restudy: '↻ ReStudy',
  // v552: plain word — the pill/chip renders the pencil glyph from
  // the icon set beside it (StatusChip below, the book sheet's
  // headline pill), the way Complete's check is carried.
  edit: 'Edit',
  'not-started': 'Not started',
  none: 'None',
};

/** v233: the READ headline chip — a noteless chapter's finished
 * state ("Read means Read"). Dressed exactly like the Complete chip:
 * on a noteless chapter, Read IS the finished mark. */
export function ReadChip({ palette }: { palette: BiblePalette }) {
  return (
    <View style={[styles.chip, { backgroundColor: palette.rasp, borderColor: palette.rasp }]}>
      <Text style={[styles.chipText, { color: '#FFFFFF' }]}>✓ Read</Text>
    </View>
  );
}

export function StatusChip({ status, palette }: { status: StudyStatus; palette: BiblePalette }) {
  // v311: the chip families match the drawing's two-channel system —
  // in-progress wears the tonal seed container (it was keeper
  // yellow), ReStudy the teal family, Write the outlined card.
  // v552: Edit wears the amber family (palette.accentAmber — the
  // same derived tone cellDressFor seats), with the pencil glyph
  // from the app's icon set beside the word.
  const style =
    status === 'complete'
      ? { backgroundColor: palette.rasp, borderColor: palette.rasp, color: '#FFFFFF' }
      : status === 'in-progress'
        ? { backgroundColor: palette.progBg, borderColor: palette.progBg, color: palette.progInk }
        : status === 'write'
          ? { backgroundColor: palette.paper2, borderColor: palette.bandBorder, color: palette.raspDeep }
          : status === 'restudy'
            ? { backgroundColor: palette.accentTeal.bg, borderColor: palette.accentTeal.bg, color: palette.accentTeal.deep }
            : status === 'edit'
              ? { backgroundColor: palette.accentAmber.bg, borderColor: palette.accentAmber.bg, color: palette.accentAmber.deep }
              : { backgroundColor: palette.greyBg, borderColor: palette.greyBorder, color: palette.greyLabel };
  return (
    <View
      style={[
        styles.chip,
        { backgroundColor: style.backgroundColor, borderColor: style.borderColor },
        status === 'edit' ? styles.chipWithGlyph : null,
      ]}
    >
      {status === 'edit' ? <MaterialIcons name="edit" size={11} color={style.color} /> : null}
      <Text style={[styles.chipText, { color: style.color }]}>{STATUS_LABEL[status]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  orn: { flexDirection: 'row', alignItems: 'center', gap: 10, justifyContent: 'center', marginTop: 18, maxWidth: 210, alignSelf: 'center', width: '100%' },
  ornLine: { flex: 1, height: 2, borderRadius: 1 },
  ornDia: { fontSize: 11 },
  // v250 section-card head (the mockup's sechead): hue dot, strong
  // range, title, quiet chevron — the card around it carries the tone.
  secHead: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 4 },
  // v564: the completion bubble at the band's head — the contents
  // list's own bubble at the same measure (a 23px ring in the book
  // colour while unread, the 20px filled check disc once read);
  // with its hit slop the door measures ≥44px in both axes in
  // both states (23+24 across, 20+24 across).
  secToggle: { alignItems: 'center', justifyContent: 'center' },
  secBubble: { width: 23, height: 23, borderRadius: 999, borderWidth: 2 },
  secCheckDisc: { width: 20, height: 20, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  secDot: { width: 9, height: 9, borderRadius: 5 },
  secRange: { fontWeight: '800', fontSize: 15 },
  secTitle: { fontWeight: '700', fontSize: 15, flexShrink: 1 },
  secChev: { marginLeft: 'auto', opacity: 0.45 },
  // v311 typed-kind box (the drawing's nbox): radius 12, no border,
  // family ground, small uppercase kind tag over the words.
  nbox: { borderRadius: 12, paddingVertical: 13, paddingHorizontal: 15, marginTop: 12, marginBottom: 12 },
  ktag: { fontSize: 10.5, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 5 },
  nboxText: { fontSize: 15, lineHeight: 23.5 },
  // v419: the box dresses — flat Material cards in the flow's own
  // margins, a filled pill for a label, no shadows anywhere.
  boxCard: { marginTop: 12, marginBottom: 12, paddingTop: 13, paddingBottom: 14, paddingHorizontal: 16 },
  boxPill: { alignSelf: 'flex-start', height: 26, borderRadius: 999, paddingHorizontal: 12, justifyContent: 'center' },
  boxPillText: { fontSize: 10, fontWeight: '800', letterSpacing: 1.3, textTransform: 'uppercase' },
  boxBody: { marginTop: 9 },
  hlCard: { borderRadius: 24, borderTopRightRadius: 6, overflow: 'hidden' },
  hlFold: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 0,
    height: 0,
    borderRightWidth: 22,
    borderBottomWidth: 22,
    borderBottomColor: 'transparent',
  },
  hlText: { fontSize: 16, lineHeight: 24, fontWeight: '600' },
  mtCard: { borderRadius: 24 },
  mtText: { fontFamily: 'serif', fontSize: 19, lineHeight: 27.5 },
  defCard: { borderRadius: 16 },
  defDivider: { height: 1, marginTop: 9, marginBottom: 9 },
  defText: { fontSize: 15, lineHeight: 23 },
  qCard: { borderRadius: 22, borderBottomLeftRadius: 6 },
  qMark: { fontFamily: 'serif', fontSize: 36, lineHeight: 24, marginTop: 4, marginBottom: 4 },
  qText: { fontFamily: 'serif', fontStyle: 'italic', fontSize: 16.5, lineHeight: 24.75 },
  qByline: { fontSize: 12.5, opacity: 0.75, marginTop: 7 },
  psCard: { borderRadius: 24, borderWidth: 1.5 },
  psHead: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  psDisc: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  psDiscText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  psText: { fontSize: 15, lineHeight: 23.5 },
  nboxTextBig: { fontSize: 20.5, lineHeight: 31, fontWeight: '700' },
  // v311 unboxed note flow: attribution head over bare text.
  flowWrap: { marginTop: 14, marginBottom: 12 },
  flowHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 5 },
  flowName: { fontSize: 13, fontWeight: '700', flexShrink: 1 },
  flowSpan: { fontSize: 12.5, fontWeight: '500' },
  flowText: { fontSize: 15.5, lineHeight: 24 },
  para: { fontSize: 15, lineHeight: 25.5, marginBottom: 12, paddingHorizontal: 5, marginLeft: -5 },
  // v390: styles.para split for the selectable path — the words'
  // font dress and the block's spacing travel separately (see
  // SelectableOrText); together they equal styles.para exactly.
  paraWords: { fontSize: 15, lineHeight: 25.5 },
  paraWrap: { marginBottom: 12, paddingHorizontal: 5, marginLeft: -5 },
  // v313: his Notion rule in its final form — the note's main text
  // sits at the SAME width as the verses it belongs to; the old 8px
  // inset (a v5-era narrowing he ruled against) is gone.
  notePara: {},
  callout: { borderRadius: 6, paddingVertical: 15, paddingHorizontal: 17, marginVertical: 14, borderWidth: 1 },
  scripture: { borderLeftWidth: 3, borderTopLeftRadius: 0, borderBottomLeftRadius: 0 },
  scriptureQuote: { fontStyle: 'italic', fontSize: 14, lineHeight: 23 },
  scriptureRef: { fontWeight: '800', fontSize: 13.5, marginTop: 7 },
  calloutLabel: { fontSize: 10.5, fontWeight: '800', letterSpacing: 1.8, textTransform: 'uppercase', marginBottom: 6 },
  calloutText: { fontSize: 14.5, lineHeight: 23, fontWeight: '600' },
  calloutTextBig: { fontSize: 20.5, lineHeight: 31, fontWeight: '700' },
  chip: { borderWidth: 1.5, borderRadius: 999, paddingVertical: 4, paddingHorizontal: 9, alignSelf: 'flex-start' },
  // v552: the Edit chip's glyph + word ride in one row.
  chipWithGlyph: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  chipText: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.7, textTransform: 'uppercase' },
  catTag: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 999, paddingVertical: 3, paddingHorizontal: 9, alignSelf: 'flex-start' },
  catDot: { width: 8, height: 8, borderRadius: 4 },
  catTagText: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.7, textTransform: 'uppercase' },
});
