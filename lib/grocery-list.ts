/**
 * v568 — the Grocery List page's store + model (Jonathan, Dec 9:
 * he picked Concept 2 "The Page" from grocery-list-concepts-v1
 * .html, and added two requirements in his own words: the items
 * AUTOMATICALLY sort under their own group headers, and each
 * product carries a price that updates).
 *
 * A Grocery schedule event is a door, like News, Email, Food,
 * Gas, Daily Brief and Weather (lib/keyword-pages.ts): tapping
 * its day card lands on app/grocery-list.tsx with the event's id
 * in the params, and the page's "Mark shopping done" bar is that
 * event's check-off (lib/finish-event.ts).
 *
 * Stores — all `prayercircle.*` AsyncStorage keys, so they ride
 * the backup/export and restore exactly like the food stores
 * (lib/food.ts):
 *   prayercircle.grocery-lists.v1  the lists themselves, keyed
 *                                  `${eventId}::${date}` — one
 *                                  list per grocery event
 *                                  occurrence, so a different
 *                                  week's Grocery Shopping starts
 *                                  as its own list.
 *   prayercircle.grocery-memory.v1 ONE global memory: the last
 *                                  price he entered per item name,
 *                                  and the group he last filed an
 *                                  item under. Both apply to every
 *                                  future list: a remembered price
 *                                  pre-fills, a remembered filing
 *                                  beats the dictionary.
 *
 * Prices are real money, entered by him and remembered — the app
 * never invents one. An item with no price shows none, and the
 * hero total sums only the items that carry one.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

import { hexToRgba } from "@/lib/bible-v205/palette-accents";
import { mix } from "@/lib/color-themes";
import { EVENT_KEYWORD_MAP } from "@/lib/schedule-data";

export const GROCERY_LISTS_KEY = "prayercircle.grocery-lists.v1";
export const GROCERY_MEMORY_KEY = "prayercircle.grocery-memory.v1";

/* ------------------------------------------------------------------ */
/* Groups.                                                             */
/* ------------------------------------------------------------------ */

/** The page's group order — Concept 2's aisles, plus Other. */
export const GROCERY_GROUP_ORDER = [
  "Produce",
  "Dairy & Eggs",
  "Meat",
  "Pantry",
  "Household",
  "Other",
] as const;

export type GroceryGroup = (typeof GROCERY_GROUP_ORDER)[number];

function isGroceryGroup(value: unknown): value is GroceryGroup {
  return (
    typeof value === "string" &&
    (GROCERY_GROUP_ORDER as readonly string[]).includes(value)
  );
}

/* ------------------------------------------------------------------ */
/* The list items.                                                     */
/* ------------------------------------------------------------------ */

export interface GroceryListItem {
  id: string;
  name: string;
  group: GroceryGroup;
  /** Cents, or null — no price yet, and the row shows none. */
  priceCents: number | null;
  checked: boolean;
}

/** Every occurrence's list, keyed `${eventId}::${date}`. */
export type GroceryLists = Record<string, GroceryListItem[]>;

/** The per-occurrence key — the event's identity plus its date. */
export function groceryListKey(eventId: string, eventDate: string): string {
  return `${eventId}::${eventDate}`;
}

/** The name key both memory maps share: trimmed, lowered, single-spaced. */
export function groceryItemKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

function generateItemId(): string {
  return `gro-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/* ------------------------------------------------------------------ */
/* The category dictionary — the auto-sort.                            */
/* ------------------------------------------------------------------ */

/**
 * Contains-match, case-insensitive, FIRST match wins — so the
 * table is ordered specific-before-general wherever one word
 * lives inside another: "eggplant" before "egg", "peanut butter"
 * before "butter", "chicken broth" before "chicken", "shampoo"
 * before "ham" (shampoo is Household, ham is Meat), "paper
 * towels" before everything it touches. An item no row claims
 * lands in Other — and his own filing (the memory) beats the
 * dictionary every time.
 */
const CATEGORY_TABLE: readonly (readonly [string, GroceryGroup])[] = [
  // Specific phrases first — each beats the general word inside it.
  ["eggplant", "Produce"],
  ["butternut", "Produce"],
  ["bell pepper", "Produce"],
  ["green bean", "Produce"],
  ["sweet potato", "Produce"],
  ["salad mix", "Produce"],
  ["egg noodles", "Pantry"],
  ["peanut butter", "Pantry"],
  ["olive oil", "Pantry"],
  ["chicken broth", "Pantry"],
  ["beef broth", "Pantry"],
  ["vegetable broth", "Pantry"],
  ["canned tuna", "Pantry"],
  ["canned beans", "Pantry"],
  ["apple juice", "Pantry"],
  ["orange juice", "Pantry"],
  ["cake mix", "Pantry"],
  ["baking soda", "Pantry"],
  ["baking powder", "Pantry"],
  ["graham", "Pantry"],
  ["cream cheese", "Dairy & Eggs"],
  ["sour cream", "Dairy & Eggs"],
  ["heavy cream", "Dairy & Eggs"],
  ["whipped cream", "Dairy & Eggs"],
  ["half and half", "Dairy & Eggs"],
  ["cottage cheese", "Dairy & Eggs"],
  ["coffee creamer", "Dairy & Eggs"],
  ["ice cream", "Dairy & Eggs"],
  ["ground beef", "Meat"],
  ["hot dog", "Meat"],
  ["deli meat", "Meat"],
  ["lunch meat", "Meat"],
  ["popcorn", "Pantry"],
  ["foil", "Household"],
  ["paper towel", "Household"],
  ["toilet paper", "Household"],
  ["paper plate", "Household"],
  ["laundry soap", "Household"],
  ["laundry detergent", "Household"],
  ["dish soap", "Household"],
  ["dishwasher", "Household"],
  ["trash bag", "Household"],
  ["garbage bag", "Household"],
  ["aluminum foil", "Household"],
  ["plastic wrap", "Household"],
  ["shampoo", "Household"],
  // Produce.
  ["banana", "Produce"],
  ["avocado", "Produce"],
  ["tomato", "Produce"],
  ["potato", "Produce"],
  ["onion", "Produce"],
  ["garlic", "Produce"],
  ["carrot", "Produce"],
  ["celery", "Produce"],
  ["lettuce", "Produce"],
  ["spinach", "Produce"],
  ["kale", "Produce"],
  ["cucumber", "Produce"],
  ["broccoli", "Produce"],
  ["cauliflower", "Produce"],
  ["zucchini", "Produce"],
  ["squash", "Produce"],
  ["mushroom", "Produce"],
  ["cabbage", "Produce"],
  ["cilantro", "Produce"],
  ["parsley", "Produce"],
  ["basil", "Produce"],
  ["ginger", "Produce"],
  ["jalapeno", "Produce"],
  ["jalapeño", "Produce"],
  ["strawberr", "Produce"],
  ["blueberr", "Produce"],
  ["raspberr", "Produce"],
  ["blackberr", "Produce"],
  ["grape", "Produce"],
  ["melon", "Produce"],
  ["peach", "Produce"],
  ["pear", "Produce"],
  ["plum", "Produce"],
  ["mango", "Produce"],
  ["pineapple", "Produce"],
  ["lemon", "Produce"],
  ["lime", "Produce"],
  ["orange", "Produce"],
  ["apple", "Produce"],
  ["corn", "Produce"],
  ["peas", "Produce"],
  ["fruit", "Produce"],
  ["vegetable", "Produce"],
  ["veggie", "Produce"],
  ["herb", "Produce"],
  // Dairy & Eggs.
  ["milk", "Dairy & Eggs"],
  ["egg", "Dairy & Eggs"],
  ["cheese", "Dairy & Eggs"],
  ["butter", "Dairy & Eggs"],
  ["yogurt", "Dairy & Eggs"],
  ["mozzarella", "Dairy & Eggs"],
  ["cheddar", "Dairy & Eggs"],
  ["parmesan", "Dairy & Eggs"],
  ["creamer", "Dairy & Eggs"],
  // Meat.
  ["chicken", "Meat"],
  ["beef", "Meat"],
  ["steak", "Meat"],
  ["pork", "Meat"],
  ["bacon", "Meat"],
  ["sausage", "Meat"],
  ["ham", "Meat"],
  ["turkey", "Meat"],
  ["salmon", "Meat"],
  ["shrimp", "Meat"],
  ["tuna", "Meat"],
  ["fish", "Meat"],
  ["ribs", "Meat"],
  ["meatball", "Meat"],
  ["pepperoni", "Meat"],
  ["salami", "Meat"],
  ["burger", "Meat"],
  ["meat", "Meat"],
  // Pantry.
  ["rice", "Pantry"],
  ["pasta", "Pantry"],
  ["spaghetti", "Pantry"],
  ["noodle", "Pantry"],
  ["flour", "Pantry"],
  ["sugar", "Pantry"],
  ["tortilla", "Pantry"],
  ["bread", "Pantry"],
  ["cereal", "Pantry"],
  ["oat", "Pantry"],
  ["coffee", "Pantry"],
  ["tea", "Pantry"],
  ["honey", "Pantry"],
  ["jelly", "Pantry"],
  ["jam", "Pantry"],
  ["syrup", "Pantry"],
  ["vinegar", "Pantry"],
  ["ketchup", "Pantry"],
  ["mustard", "Pantry"],
  ["mayo", "Pantry"],
  ["sauce", "Pantry"],
  ["salsa", "Pantry"],
  ["soup", "Pantry"],
  ["beans", "Pantry"],
  ["lentil", "Pantry"],
  ["quinoa", "Pantry"],
  ["cracker", "Pantry"],
  ["chips", "Pantry"],
  ["cookie", "Pantry"],
  ["granola", "Pantry"],
  ["popcorn", "Pantry"],
  ["broth", "Pantry"],
  ["stock", "Pantry"],
  ["peanut", "Pantry"],
  ["almond", "Pantry"],
  ["raisin", "Pantry"],
  ["nuts", "Pantry"],
  ["salt", "Pantry"],
  ["pepper", "Pantry"],
  ["spice", "Pantry"],
  ["vanilla", "Pantry"],
  ["juice", "Pantry"],
  ["cocoa", "Pantry"],
  ["chocolate", "Pantry"],
  ["oil", "Pantry"],
  // Household.
  ["tissue", "Household"],
  ["detergent", "Household"],
  ["soap", "Household"],
  ["sponge", "Household"],
  ["cleaner", "Household"],
  ["bleach", "Household"],
  ["wipe", "Household"],
  ["napkin", "Household"],
  ["battery", "Household"],
  ["batteries", "Household"],
  ["light bulb", "Household"],
  ["toothpaste", "Household"],
  ["deodorant", "Household"],
  ["diaper", "Household"],
  ["foil", "Household"],
  ["parchment", "Household"],
  ["conditioner", "Household"],
  ["lotion", "Household"],
  ["razor", "Household"],
  ["floss", "Household"],
  ["mouthwash", "Household"],
];

/** The dictionary's filing for a name, before his memory speaks. */
export function dictionaryGroupFor(name: string): GroceryGroup {
  const key = groceryItemKey(name);
  if (!key) return "Other";
  for (const [needle, group] of CATEGORY_TABLE) {
    if (key.includes(needle)) return group;
  }
  return "Other";
}

/* ------------------------------------------------------------------ */
/* The global memory — remembered prices + filings.                    */
/* ------------------------------------------------------------------ */

export interface GroceryMemory {
  /** Item key → the last price he entered for it, in cents. */
  prices: Record<string, number>;
  /** Item key → the group he filed it under; beats the dictionary. */
  filings: Record<string, GroceryGroup>;
}

export const EMPTY_GROCERY_MEMORY: GroceryMemory = { prices: {}, filings: {} };

/** The group a NEW item files under: his remembered filing wins. */
export function groupForNewItem(name: string, memory: GroceryMemory): GroceryGroup {
  return memory.filings[groceryItemKey(name)] ?? dictionaryGroupFor(name);
}

/** The price a NEW item starts with: his remembered price, or none. */
export function priceForNewItem(name: string, memory: GroceryMemory): number | null {
  const price = memory.prices[groceryItemKey(name)];
  return typeof price === "number" ? price : null;
}

/** Record the last price he entered for an item (null clears it). */
export function memoryWithPrice(
  memory: GroceryMemory,
  name: string,
  priceCents: number | null,
): GroceryMemory {
  const key = groceryItemKey(name);
  if (!key) return memory;
  const prices = { ...memory.prices };
  if (priceCents === null) delete prices[key];
  else prices[key] = priceCents;
  return { ...memory, prices };
}

/** Record the group he filed an item under. */
export function memoryWithFiling(
  memory: GroceryMemory,
  name: string,
  group: GroceryGroup,
): GroceryMemory {
  const key = groceryItemKey(name);
  if (!key) return memory;
  return { ...memory, filings: { ...memory.filings, [key]: group } };
}

/* ------------------------------------------------------------------ */
/* Item operations — pure, immutable, the food store's discipline.     */
/* ------------------------------------------------------------------ */

/** A new item: auto-filed, price pre-filled from memory. */
export function createGroceryItem(name: string, memory: GroceryMemory): GroceryListItem {
  const trimmed = name.trim().replace(/\s+/g, " ");
  return {
    id: generateItemId(),
    name: trimmed,
    group: groupForNewItem(trimmed, memory),
    priceCents: priceForNewItem(trimmed, memory),
    checked: false,
  };
}

/** Add an item by name. A blank name changes nothing. */
export function addGroceryItem(
  items: GroceryListItem[],
  name: string,
  memory: GroceryMemory,
): GroceryListItem[] {
  if (!name.trim()) return items;
  return [...items, createGroceryItem(name, memory)];
}

/** Flip one item's checked state. */
export function toggleGroceryItem(
  items: GroceryListItem[],
  itemId: string,
): GroceryListItem[] {
  return items.map((item) =>
    item.id === itemId ? { ...item, checked: !item.checked } : item,
  );
}

/** Set (or clear) one item's price. */
export function setGroceryItemPrice(
  items: GroceryListItem[],
  itemId: string,
  priceCents: number | null,
): GroceryListItem[] {
  return items.map((item) =>
    item.id === itemId ? { ...item, priceCents } : item,
  );
}

/** Move one item to another group. */
export function moveGroceryItem(
  items: GroceryListItem[],
  itemId: string,
  group: GroceryGroup,
): GroceryListItem[] {
  return items.map((item) => (item.id === itemId ? { ...item, group } : item));
}

/** Take one item off the list. */
export function removeGroceryItem(
  items: GroceryListItem[],
  itemId: string,
): GroceryListItem[] {
  return items.filter((item) => item.id !== itemId);
}

export interface GroceryGroupBlock {
  group: GroceryGroup;
  items: GroceryListItem[];
}

/** The items in page order: the group order, empty groups hidden. */
export function groupGroceryItems(items: GroceryListItem[]): GroceryGroupBlock[] {
  const blocks: GroceryGroupBlock[] = [];
  for (const group of GROCERY_GROUP_ORDER) {
    const inGroup = items.filter((item) => item.group === group);
    if (inGroup.length > 0) blocks.push({ group, items: inGroup });
  }
  return blocks;
}

export interface GroceryListTotals {
  itemCount: number;
  checkedCount: number;
  /** Items carrying a price — money exists only where he priced. */
  pricedCount: number;
  /** The sum of the priced items, in cents. */
  totalCents: number;
}

/** The hero's numbers: the count, and the total of priced items. */
export function groceryListTotals(items: GroceryListItem[]): GroceryListTotals {
  let checkedCount = 0;
  let pricedCount = 0;
  let totalCents = 0;
  for (const item of items) {
    if (item.checked) checkedCount += 1;
    if (item.priceCents !== null) {
      pricedCount += 1;
      totalCents += item.priceCents;
    }
  }
  return { itemCount: items.length, checkedCount, pricedCount, totalCents };
}

/* ------------------------------------------------------------------ */
/* Price entry.                                                        */
/* ------------------------------------------------------------------ */

/**
 * Parse what he types into the price editor: "3.99", "$3.99", "3",
 * ".50" are prices; "" is no price (the row clears); anything else
 * is not a price and the editor keeps the old one. Returns cents,
 * or null for empty/unreadable — the caller tells them apart by
 * whether the text was blank.
 */
export function parsePriceToCents(text: string): number | null {
  const cleaned = text.trim().replace(/^\$/, "").trim();
  if (!cleaned) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned) && !/^\.\d{1,2}$/.test(cleaned)) return null;
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 100);
}

/* ------------------------------------------------------------------ */
/* The hero family — derived from the Grocery keyword's own green.     */
/* ------------------------------------------------------------------ */

/** The Grocery keyword entry — the very green the day card wears. */
export const GROCERY_KEYWORD =
  EVENT_KEYWORD_MAP.find((entry) => entry.label === "Grocery") ??
  EVENT_KEYWORD_MAP[0];

export interface GroceryHeroFamily {
  /** The band's top stop — the card's green, deepened a step. */
  top: string;
  /** The band's foot stop — deepened further, the mockup's shade. */
  bottom: string;
  /** Ink on the band: the keyword's own text colour. */
  ink: string;
  /** Softer ink on the band. */
  inkSoft: string;
}

/**
 * The hero band's colours, derived from the Grocery seed (the
 * keyword map's bgColor) the way every surface in this app is
 * derived — never pinned. The Classic-light instance lands on the
 * mockup's deep greens.
 */
export function deriveGroceryHero(seed: string, textOnSeed: string): GroceryHeroFamily {
  return {
    top: mix(seed, "#000000", 0.12),
    bottom: mix(seed, "#000000", 0.38),
    ink: textOnSeed,
    inkSoft: hexToRgba(textOnSeed, 0.85),
  };
}

/* ------------------------------------------------------------------ */
/* Persistence — tolerant parses, the house pattern.                   */
/* ------------------------------------------------------------------ */

function sanitizeItem(value: unknown): GroceryListItem | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  if (typeof raw.id !== "string" || !raw.id) return null;
  if (typeof raw.name !== "string" || !raw.name.trim()) return null;
  const price =
    typeof raw.priceCents === "number" && Number.isFinite(raw.priceCents) && raw.priceCents >= 0
      ? Math.round(raw.priceCents)
      : null;
  return {
    id: raw.id,
    name: raw.name,
    group: isGroceryGroup(raw.group) ? raw.group : "Other",
    priceCents: price,
    checked: raw.checked === true,
  };
}

export function parseGroceryLists(raw: string | null): GroceryLists {
  if (!raw) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {};
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
  const lists: GroceryLists = {};
  for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
    if (!Array.isArray(value)) continue;
    lists[key] = value
      .map(sanitizeItem)
      .filter((item): item is GroceryListItem => item !== null);
  }
  return lists;
}

export function parseGroceryMemory(raw: string | null): GroceryMemory {
  if (!raw) return { prices: {}, filings: {} };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { prices: {}, filings: {} };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { prices: {}, filings: {} };
  }
  const record = parsed as Record<string, unknown>;
  const prices: Record<string, number> = {};
  if (record.prices && typeof record.prices === "object" && !Array.isArray(record.prices)) {
    for (const [key, value] of Object.entries(record.prices as Record<string, unknown>)) {
      if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
        prices[groceryItemKey(key)] = Math.round(value);
      }
    }
  }
  const filings: Record<string, GroceryGroup> = {};
  if (record.filings && typeof record.filings === "object" && !Array.isArray(record.filings)) {
    for (const [key, value] of Object.entries(record.filings as Record<string, unknown>)) {
      if (isGroceryGroup(value)) filings[groceryItemKey(key)] = value;
    }
  }
  return { prices, filings };
}

export async function loadGroceryLists(): Promise<GroceryLists> {
  try {
    return parseGroceryLists(await AsyncStorage.getItem(GROCERY_LISTS_KEY));
  } catch {
    return {};
  }
}

export async function saveGroceryLists(lists: GroceryLists): Promise<void> {
  await AsyncStorage.setItem(GROCERY_LISTS_KEY, JSON.stringify(lists));
}

export async function loadGroceryMemory(): Promise<GroceryMemory> {
  try {
    return parseGroceryMemory(await AsyncStorage.getItem(GROCERY_MEMORY_KEY));
  } catch {
    return { prices: {}, filings: {} };
  }
}

export async function saveGroceryMemory(memory: GroceryMemory): Promise<void> {
  await AsyncStorage.setItem(GROCERY_MEMORY_KEY, JSON.stringify(memory));
}
