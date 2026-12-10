/**
 * v568 — the Grocery door + Grocery List store pins (Jonathan,
 * Dec 9: he picked Concept 2 "The Page" from
 * grocery-list-concepts-v1.html, and added two requirements in
 * his own words: the items AUTOMATICALLY sort under their own
 * group headers, and each product carries a price that updates):
 *  - door routing matches the card's own keyword-artwork trigger,
 *    so the door and the artwork agree: a stored "Grocery" claims
 *    the card (the label createScheduleEvent stores for a
 *    "Grocery Shopping" title), a title leading with "Grocery
 *    Shopping" claims it, an unstored event whose detected label
 *    resolves to "Grocery" is claimed, and a stored non-grocery
 *    keyword still wins outright. Every other door is untouched.
 *  - the auto-sort: the dictionary files common groceries under
 *    Produce / Dairy & Eggs / Meat / Pantry / Household, unknown
 *    items land in Other, and a remembered filing beats the
 *    dictionary in every future list.
 *  - the prices: a remembered price pre-fills a new item, the
 *    hero total sums only priced items, price entry parses like
 *    money and refuses junk, and clearing a price clears the
 *    memory too.
 *  - persistence: lists are keyed per event occurrence
 *    (`${eventId}::${date}`), checks survive a save/load round
 *    trip, and malformed storage reads as empty — never a crash,
 *    never an invented item.
 */
import { readFileSync } from "fs";
import { join } from "path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const root = join(__dirname, "..", "..");
const read = (rel: string) => readFileSync(join(root, rel), "utf8");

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
    multiRemove: vi.fn(async (ks: string[]) => {
      ks.forEach((k) => store.delete(k));
    }),
    clear: vi.fn(async () => {
      store.clear();
    }),
  },
}));

import { keywordPageKindForEvent, keywordPagePath } from "../keyword-pages";
import { createScheduleEvent, detectEventKeyword } from "../schedule-data";
import { formatCents } from "../food";
import {
  EMPTY_GROCERY_MEMORY,
  GROCERY_GROUP_ORDER,
  GROCERY_LISTS_KEY,
  GROCERY_MEMORY_KEY,
  addGroceryItem,
  dictionaryGroupFor,
  groupForNewItem,
  groupGroceryItems,
  groceryListKey,
  groceryListTotals,
  loadGroceryLists,
  loadGroceryMemory,
  memoryWithFiling,
  memoryWithPrice,
  moveGroceryItem,
  parseGroceryLists,
  parseGroceryMemory,
  parsePriceToCents,
  priceForNewItem,
  removeGroceryItem,
  saveGroceryLists,
  saveGroceryMemory,
  setGroceryItemPrice,
  toggleGroceryItem,
  type GroceryListItem,
  type GroceryMemory,
} from "../grocery-list";

beforeEach(() => {
  store.clear();
});

describe("v568 — the door claim matches the artwork trigger", () => {
  it("a stored Grocery label claims the card, whatever the title says", () => {
    expect(keywordPageKindForEvent({ keyword: "Grocery", title: "Anything" })).toBe("grocery");
    expect(keywordPageKindForEvent({ keyword: "Grocery", title: "News" })).toBe("grocery");
  });

  it("the label createScheduleEvent stores for 'Grocery Shopping' is the claim", () => {
    const event = createScheduleEvent({ title: "Grocery Shopping", date: "2026-12-09" });
    expect(event.keyword).toBe("Grocery");
    expect(keywordPageKindForEvent(event)).toBe("grocery");
    // The artwork trigger itself resolves the same event to Grocery.
    expect(detectEventKeyword("Grocery Shopping", "Walmart")?.label).toBe("Grocery");
  });

  it("a title leading with 'Grocery Shopping' claims an unstored event", () => {
    expect(keywordPageKindForEvent({ title: "Grocery Shopping" })).toBe("grocery");
    expect(keywordPageKindForEvent({ title: "Grocery Shopping — weekly run" })).toBe("grocery");
  });

  it("an unstored event whose detected label resolves to Grocery is claimed", () => {
    expect(keywordPageKindForEvent({ title: "Weekly groceries" }, "Grocery")).toBe("grocery");
    expect(keywordPageKindForEvent({ title: "Supermarket run" }, "Grocery")).toBe("grocery");
  });

  it("a stored non-grocery keyword still wins outright", () => {
    expect(keywordPageKindForEvent({ keyword: "Church", title: "Grocery Shopping" })).toBeNull();
    expect(keywordPageKindForEvent({ keyword: "Meal", title: "Grocery Shopping" })).toBe("food");
  });

  it("a mid-title mention without the Grocery resolution is not a door", () => {
    expect(keywordPageKindForEvent({ title: "Take the grocery bags to church" })).toBeNull();
    expect(keywordPageKindForEvent({ title: "Errands" })).toBeNull();
  });

  it("the route is the grocery list page, and the other doors are untouched", () => {
    expect(keywordPagePath("grocery")).toBe("/grocery-list");
    expect(keywordPageKindForEvent({ title: "Lunch" }, "Meal")).toBe("food");
    expect(keywordPageKindForEvent({ title: "News" })).toBe("news");
    expect(keywordPageKindForEvent({ title: "Gas" })).toBe("gas");
    expect(keywordPagePath("food")).toBe("/food");
    expect(keywordPagePath("gas")).toBe("/gas");
  });

  it("the schedule card wears the Grocery keyword wholesale for the door", () => {
    const tab = read("components/schedule-tab.tsx");
    expect(tab).toContain('pageKind === "grocery" ? "Grocery"');
  });
});

describe("v568 — the auto-sort dictionary", () => {
  it("files the mockup's own list under its headers", () => {
    expect(dictionaryGroupFor("Milk")).toBe("Dairy & Eggs");
    expect(dictionaryGroupFor("Eggs")).toBe("Dairy & Eggs");
    expect(dictionaryGroupFor("Bananas")).toBe("Produce");
    expect(dictionaryGroupFor("Chicken")).toBe("Meat");
    expect(dictionaryGroupFor("Rice")).toBe("Pantry");
    expect(dictionaryGroupFor("Tortillas")).toBe("Pantry");
    expect(dictionaryGroupFor("Cheese")).toBe("Dairy & Eggs");
    expect(dictionaryGroupFor("Coffee")).toBe("Pantry");
    expect(dictionaryGroupFor("Paper towels")).toBe("Household");
    expect(dictionaryGroupFor("Laundry soap")).toBe("Household");
  });

  it("matches case-insensitively and inside longer names", () => {
    expect(dictionaryGroupFor("MILK")).toBe("Dairy & Eggs");
    expect(dictionaryGroupFor("chicken breast")).toBe("Meat");
    expect(dictionaryGroupFor("Brown Rice")).toBe("Pantry");
    expect(dictionaryGroupFor("paper towel")).toBe("Household");
  });

  it("specific phrases beat the general word inside them", () => {
    expect(dictionaryGroupFor("Eggplant")).toBe("Produce");
    expect(dictionaryGroupFor("Peanut butter")).toBe("Pantry");
    expect(dictionaryGroupFor("Chicken broth")).toBe("Pantry");
    expect(dictionaryGroupFor("Cream cheese")).toBe("Dairy & Eggs");
    expect(dictionaryGroupFor("Shampoo")).toBe("Household");
    expect(dictionaryGroupFor("Popcorn")).toBe("Pantry");
    expect(dictionaryGroupFor("Foil")).toBe("Household");
    expect(dictionaryGroupFor("Bell peppers")).toBe("Produce");
    expect(dictionaryGroupFor("Green beans")).toBe("Produce");
  });

  it("an item the dictionary doesn't know lands in Other", () => {
    expect(dictionaryGroupFor("Flux capacitor")).toBe("Other");
    expect(dictionaryGroupFor("")).toBe("Other");
  });

  it("groups render in the page order with empty groups hidden", () => {
    const items = addGroceryItem(
      addGroceryItem(addGroceryItem([], "Rice", EMPTY_GROCERY_MEMORY), "Milk", EMPTY_GROCERY_MEMORY),
      "Bananas",
      EMPTY_GROCERY_MEMORY,
    );
    const blocks = groupGroceryItems(items);
    expect(blocks.map((b) => b.group)).toEqual(["Produce", "Dairy & Eggs", "Pantry"]);
    expect(GROCERY_GROUP_ORDER).toEqual([
      "Produce",
      "Dairy & Eggs",
      "Meat",
      "Pantry",
      "Household",
      "Other",
    ]);
  });
});

describe("v568 — remembered filings beat the dictionary", () => {
  it("a moved item files itself there in every future list", () => {
    const memory = memoryWithFiling(EMPTY_GROCERY_MEMORY, "Coffee", "Dairy & Eggs");
    expect(groupForNewItem("coffee", memory)).toBe("Dairy & Eggs");
    expect(groupForNewItem("Coffee", EMPTY_GROCERY_MEMORY)).toBe("Pantry");
    const [item] = addGroceryItem([], "Coffee", memory);
    expect(item.group).toBe("Dairy & Eggs");
  });

  it("moving an item on the list changes only that item", () => {
    const items = addGroceryItem(addGroceryItem([], "Milk", EMPTY_GROCERY_MEMORY), "Rice", EMPTY_GROCERY_MEMORY);
    const moved = moveGroceryItem(items, items[0].id, "Pantry");
    expect(moved[0].group).toBe("Pantry");
    expect(moved[1].group).toBe("Pantry");
    expect(items[0].group).toBe("Dairy & Eggs");
  });
});

describe("v568 — prices are remembered and totalled", () => {
  it("a remembered price pre-fills a new item, still his to edit", () => {
    const memory = memoryWithPrice(EMPTY_GROCERY_MEMORY, "Milk", 399);
    expect(priceForNewItem("milk", memory)).toBe(399);
    const [item] = addGroceryItem([], "Milk", memory);
    expect(item.priceCents).toBe(399);
    const repriced = setGroceryItemPrice([item], item.id, 429);
    expect(repriced[0].priceCents).toBe(429);
  });

  it("an item with no remembered price starts unpriced — never invented", () => {
    const [item] = addGroceryItem([], "Bananas", EMPTY_GROCERY_MEMORY);
    expect(item.priceCents).toBeNull();
  });

  it("clearing a price clears the memory of it too", () => {
    const memory = memoryWithPrice(
      memoryWithPrice(EMPTY_GROCERY_MEMORY, "Milk", 399),
      "Milk",
      null,
    );
    expect(priceForNewItem("Milk", memory)).toBeNull();
  });

  it("the total sums only the priced items", () => {
    let items = addGroceryItem([], "Milk", memoryWithPrice(EMPTY_GROCERY_MEMORY, "Milk", 399));
    items = addGroceryItem(items, "Eggs", memoryWithPrice(EMPTY_GROCERY_MEMORY, "Eggs", 549));
    items = addGroceryItem(items, "Bananas", EMPTY_GROCERY_MEMORY);
    const totals = groceryListTotals(items);
    expect(totals.itemCount).toBe(3);
    expect(totals.pricedCount).toBe(2);
    expect(totals.totalCents).toBe(948);
    expect(formatCents(totals.totalCents)).toBe("$9.48");
  });

  it("price entry parses like money and refuses junk", () => {
    expect(parsePriceToCents("3.99")).toBe(399);
    expect(parsePriceToCents("$3.99")).toBe(399);
    expect(parsePriceToCents("3")).toBe(300);
    expect(parsePriceToCents(".50")).toBe(50);
    expect(parsePriceToCents(" 4.5 ")).toBe(450);
    expect(parsePriceToCents("")).toBeNull();
    expect(parsePriceToCents("abc")).toBeNull();
    expect(parsePriceToCents("3.999")).toBeNull();
    expect(parsePriceToCents("-2")).toBeNull();
  });
});

describe("v568 — persistence, per occurrence", () => {
  const KEY = groceryListKey("sch-1", "2026-12-09");

  it("keys a list by the event's identity plus its date", () => {
    expect(KEY).toBe("sch-1::2026-12-09");
    expect(groceryListKey("sch-1", "2026-12-16")).not.toBe(KEY);
  });

  it("check-offs and prices survive a save/load round trip", async () => {
    let items = addGroceryItem([], "Milk", EMPTY_GROCERY_MEMORY);
    items = toggleGroceryItem(items, items[0].id);
    items = setGroceryItemPrice(items, items[0].id, 399);
    await saveGroceryLists({ [KEY]: items });
    const loaded = await loadGroceryLists();
    expect(loaded[KEY]).toHaveLength(1);
    expect(loaded[KEY][0].checked).toBe(true);
    expect(loaded[KEY][0].priceCents).toBe(399);
    expect(store.has(GROCERY_LISTS_KEY)).toBe(true);
  });

  it("a different week's event starts as its own empty list", async () => {
    const items = addGroceryItem([], "Milk", EMPTY_GROCERY_MEMORY);
    await saveGroceryLists({ [KEY]: items });
    const loaded = await loadGroceryLists();
    expect(loaded[groceryListKey("sch-2", "2026-12-16")]).toBeUndefined();
  });

  it("the memory survives its own round trip", async () => {
    const memory: GroceryMemory = memoryWithFiling(
      memoryWithPrice(EMPTY_GROCERY_MEMORY, "Milk", 399),
      "Coffee",
      "Dairy & Eggs",
    );
    await saveGroceryMemory(memory);
    const loaded = await loadGroceryMemory();
    expect(loaded.prices["milk"]).toBe(399);
    expect(loaded.filings["coffee"]).toBe("Dairy & Eggs");
    expect(store.has(GROCERY_MEMORY_KEY)).toBe(true);
  });

  it("malformed storage reads as empty, and bad rows are dropped", () => {
    expect(parseGroceryLists(null)).toEqual({});
    expect(parseGroceryLists("not json")).toEqual({});
    expect(parseGroceryLists('{"a": "nope"}')).toEqual({});
    const parsed = parseGroceryLists(
      JSON.stringify({
        k: [
          { id: "x", name: "Milk", group: "Dairy & Eggs", priceCents: 399, checked: true },
          { id: "", name: "Ghost" },
          { id: "y", name: "Mystery", group: "Atlantis", priceCents: -5, checked: "yes" },
        ],
      }),
    );
    expect(parsed.k).toHaveLength(2);
    expect(parsed.k[0].checked).toBe(true);
    // An unknown group falls back to Other; a bad price to none.
    expect(parsed.k[1].group).toBe("Other");
    expect(parsed.k[1].priceCents).toBeNull();
    expect(parsed.k[1].checked).toBe(false);
    expect(parseGroceryMemory("nope")).toEqual({ prices: {}, filings: {} });
  });

  it("toggling and removing are plain list operations", () => {
    let items = addGroceryItem(addGroceryItem([], "Milk", EMPTY_GROCERY_MEMORY), "Eggs", EMPTY_GROCERY_MEMORY);
    items = toggleGroceryItem(items, items[1].id);
    expect(groceryListTotals(items).checkedCount).toBe(1);
    items = toggleGroceryItem(items, items[1].id);
    expect(groceryListTotals(items).checkedCount).toBe(0);
    items = removeGroceryItem(items, items[0].id);
    expect(items.map((i) => i.name)).toEqual(["Eggs"]);
    expect(addGroceryItem(items, "   ", EMPTY_GROCERY_MEMORY)).toBe(items);
  });
});

describe("v568 — the page source carries the build", () => {
  const page = read("app/grocery-list.tsx");

  it("wears Concept 2's anatomy and the 'Mark shopping done' bar", () => {
    expect(page).toContain('title="Grocery List"');
    expect(page).toContain('label="Mark shopping done"');
    expect(page).toContain("finishScheduleEvent");
    expect(page).toContain("in the cart");
  });

  it("derives its family from the Grocery seed — never a pinned green", () => {
    expect(page).toContain("GROCERY_KEYWORD.bgColor");
    expect(page).toContain("deriveNewsEmailMaterial");
    expect(page).toContain("deriveGroceryHero");
    expect(page).not.toContain("#2F7D33");
    expect(page).not.toContain("#1E5622");
  });

  it("carries the auto-sort, the price memory and the check-off dress", () => {
    expect(page).toContain("addGroceryItem");
    expect(page).toContain("memoryWithPrice");
    expect(page).toContain("memoryWithFiling");
    expect(page).toContain("textDecorationLine");
    expect(page).toContain("Add price");
  });
});
