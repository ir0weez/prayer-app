/**
 * v568 — the Grocery List page (Jonathan, Dec 9: he picked
 * Concept 2 "The Page" from grocery-list-concepts-v1.html, and
 * added two requirements in his own words: the items
 * AUTOMATICALLY sort under their own group headers, and each
 * product carries a price that updates).
 *
 * A Grocery schedule event is a door, like News, Email, Food,
 * Gas, Daily Brief and Weather: tapping its day card lands here
 * with the event's id in the params, and the "Mark shopping
 * done" bar at the foot of the page is that event's check-off
 * (lib/finish-event.ts — the same completion a day-card toggle
 * stores).
 *
 * Concept 2's anatomy, ported: a top bar (back + "Grocery
 * List"), a hero band in the grocery green family — derived
 * from the Grocery keyword's own seed, the green the day card
 * wears (lib/grocery-list.ts) — carrying the cart artwork, the
 * store from the event's location, the "N of M in the cart"
 * count and the list total; then the list itself, grouped under
 * its aisle headers (Produce, Dairy & Eggs, Meat, Pantry,
 * Household, Other — empty aisles hidden), each row with the
 * app's own check-off and its price on the right.
 *
 * The two additions are the store's work (lib/grocery-list.ts):
 * a new item files itself under its header from the category
 * dictionary, and a price he types is remembered by item name —
 * it pre-fills the next time that item is added, on any list.
 * Moving an item to another header is remembered the same way
 * and beats the dictionary from then on. Prices are his numbers
 * only: an item he never priced shows no price, and the total
 * sums only the items that carry one.
 */
import { useCallback, useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop } from "react-native-svg";

import { ScreenContainer } from "@/components/screen-container";
import { FinishedBar, KeywordPageHeader } from "@/components/keyword-page-chrome";
import { useColors } from "@/hooks/use-colors";
import { finishScheduleEvent } from "@/lib/finish-event";
import { formatCents, loadScheduleEventById } from "@/lib/food";
import {
  GROCERY_GROUP_ORDER,
  GROCERY_KEYWORD,
  addGroceryItem,
  deriveGroceryHero,
  groceryListKey,
  groceryListTotals,
  groupGroceryItems,
  loadGroceryLists,
  loadGroceryMemory,
  memoryWithFiling,
  memoryWithPrice,
  moveGroceryItem,
  parsePriceToCents,
  removeGroceryItem,
  saveGroceryLists,
  saveGroceryMemory,
  setGroceryItemPrice,
  toggleGroceryItem,
  type GroceryGroup,
  type GroceryListItem,
  type GroceryLists,
  type GroceryMemory,
} from "@/lib/grocery-list";
import { mix } from "@/lib/color-themes";
import { deriveNewsEmailMaterial } from "@/lib/news-email-material";
import type { ScheduleEvent } from "@/lib/schedule-data";

export default function GroceryListPage() {
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ eventId?: string; eventDate?: string }>();
  const eventId = typeof params.eventId === "string" && params.eventId ? params.eventId : null;
  const paramDate = typeof params.eventDate === "string" && params.eventDate ? params.eventDate : null;

  // The page's Material family, derived from the Grocery green
  // seed (the keyword map's own bgColor) over the active palette
  // — the derive-never-pin rule, the News/Email family's shape.
  const m = useMemo(
    () =>
      deriveNewsEmailMaterial(GROCERY_KEYWORD.bgColor, {
        background: colors.background,
        surface: colors.surface,
        foreground: colors.foreground,
        muted: colors.muted,
        border: colors.border,
      }),
    [colors],
  );
  const hero = useMemo(
    () => deriveGroceryHero(GROCERY_KEYWORD.bgColor, GROCERY_KEYWORD.textColor),
    [],
  );
  const wheel = useMemo(() => mix(GROCERY_KEYWORD.bgColor, "#000000", 0.62), []);

  // undefined = still reading the stores; null = no such event.
  const [event, setEvent] = useState<ScheduleEvent | null | undefined>(undefined);
  const [lists, setLists] = useState<GroceryLists>({});
  const [memory, setMemory] = useState<GroceryMemory>({ prices: {}, filings: {} });
  const [addOpen, setAddOpen] = useState(false);
  const [addText, setAddText] = useState("");
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [priceText, setPriceText] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const refresh = useCallback(() => {
    let live = true;
    Promise.all([
      eventId ? loadScheduleEventById(eventId) : Promise.resolve(null),
      loadGroceryLists(),
      loadGroceryMemory(),
    ]).then(([loadedEvent, loadedLists, loadedMemory]) => {
      if (!live) return;
      setEvent(loadedEvent);
      setLists(loadedLists);
      setMemory(loadedMemory);
    });
    return () => {
      live = false;
    };
  }, [eventId]);

  useFocusEffect(refresh);

  const listKey = event
    ? groceryListKey(event.id, event.date)
    : eventId && paramDate
      ? groceryListKey(eventId, paramDate)
      : null;
  const items: GroceryListItem[] = listKey ? (lists[listKey] ?? []) : [];
  const totals = groceryListTotals(items);
  const groups = groupGroceryItems(items);

  const updateItems = useCallback(
    (fn: (current: GroceryListItem[]) => GroceryListItem[]) => {
      if (!listKey) return;
      setLists((prev) => {
        const next = { ...prev, [listKey]: fn(prev[listKey] ?? []) };
        void saveGroceryLists(next);
        return next;
      });
    },
    [listKey],
  );

  const updateMemory = useCallback((fn: (current: GroceryMemory) => GroceryMemory) => {
    setMemory((prev) => {
      const next = fn(prev);
      void saveGroceryMemory(next);
      return next;
    });
  }, []);

  const onMarkDone = useCallback(async () => {
    if (eventId) await finishScheduleEvent(eventId);
    router.back();
  }, [eventId, router]);

  const submitAdd = useCallback(() => {
    const name = addText.trim();
    if (!name) return;
    updateItems((current) => addGroceryItem(current, name, memory));
    setAddText("");
  }, [addText, memory, updateItems]);

  const startPriceEdit = useCallback((item: GroceryListItem) => {
    setEditingPriceId(item.id);
    // The editor's text is the display format without its sign —
    // formatCents owns the two-decimal shape (the coin-format
    // sweep keeps bare two-decimal formatting out of the app).
    setPriceText(item.priceCents !== null ? formatCents(item.priceCents).slice(1) : "");
  }, []);

  const commitPrice = useCallback(
    (item: GroceryListItem) => {
      if (editingPriceId !== item.id) return;
      const cents = parsePriceToCents(priceText);
      // Unreadable text keeps the old price — only a blank field
      // clears one, and only a real price replaces one.
      if (priceText.trim() !== "" && cents === null) {
        setEditingPriceId(null);
        return;
      }
      updateItems((current) => setGroceryItemPrice(current, item.id, cents));
      updateMemory((current) => memoryWithPrice(current, item.name, cents));
      setEditingPriceId(null);
    },
    [editingPriceId, priceText, updateItems, updateMemory],
  );

  const moveItem = useCallback(
    (item: GroceryListItem, group: GroceryGroup) => {
      updateItems((current) => moveGroceryItem(current, item.id, group));
      updateMemory((current) => memoryWithFiling(current, item.name, group));
      setExpandedId(null);
    },
    [updateItems, updateMemory],
  );

  const removeItem = useCallback(
    (item: GroceryListItem) => {
      updateItems((current) => removeGroceryItem(current, item.id));
      setExpandedId(null);
    },
    [updateItems],
  );

  const chipDate = event ? new Date(`${event.date}T12:00:00`) : new Date();
  const dateChip = chipDate.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const storeName = event?.location?.trim() || event?.title || "Grocery Shopping";

  const renderRow = (item: GroceryListItem, index: number) => {
    const done = item.checked;
    const expanded = expandedId === item.id;
    const editingPrice = editingPriceId === item.id;
    return (
      <View key={item.id}>
        <View
          style={[
            styles.row,
            index > 0 && { borderTopWidth: 1, borderTopColor: m.line },
          ]}
        >
          <Pressable
            onPress={() => updateItems((current) => toggleGroceryItem(current, item.id))}
            accessibilityRole="checkbox"
            accessibilityLabel={item.name}
            accessibilityState={{ checked: done }}
            style={styles.rowMain}
          >
            <View
              style={[
                styles.box,
                {
                  borderColor: m.seed,
                  backgroundColor: done ? m.seed : "transparent",
                },
              ]}
            >
              {done ? <MaterialIcons name="check" size={16} color={m.onSeed} /> : null}
            </View>
            <Text
              style={[
                styles.itemName,
                { color: done ? m.inkSoft : m.ink },
                done && styles.itemDone,
              ]}
            >
              {item.name}
            </Text>
          </Pressable>
          {editingPrice ? (
            <TextInput
              value={priceText}
              onChangeText={setPriceText}
              onSubmitEditing={() => commitPrice(item)}
              onBlur={() => commitPrice(item)}
              keyboardType="decimal-pad"
              autoFocus
              accessibilityLabel={`Price for ${item.name}`}
              style={[styles.priceInput, { color: m.ink, borderColor: m.line }]}
            />
          ) : (
            <Pressable
              onPress={() => startPriceEdit(item)}
              accessibilityRole="button"
              accessibilityLabel={
                item.priceCents !== null
                  ? `Price for ${item.name}: ${formatCents(item.priceCents)}. Tap to edit`
                  : `Add a price for ${item.name}`
              }
              style={styles.priceTap}
            >
              <Text
                style={[
                  styles.price,
                  { color: item.priceCents !== null ? m.ink : m.inkSoft },
                ]}
              >
                {item.priceCents !== null ? formatCents(item.priceCents) : "Add price"}
              </Text>
            </Pressable>
          )}
          <Pressable
            onPress={() => setExpandedId(expanded ? null : item.id)}
            accessibilityRole="button"
            accessibilityLabel={`Move ${item.name} to another group`}
            style={styles.moveTap}
          >
            <MaterialIcons name="swap-horiz" size={20} color={m.inkSoft} />
          </Pressable>
        </View>
        {expanded ? (
          <View style={[styles.moveStrip, { borderTopColor: m.line }]}>
            <Text style={[styles.moveLabel, { color: m.inkSoft }]}>Move to</Text>
            <View style={styles.chips}>
              {GROCERY_GROUP_ORDER.map((group) => {
                const current = group === item.group;
                return (
                  <Pressable
                    key={group}
                    onPress={() => moveItem(item, group)}
                    accessibilityRole="button"
                    accessibilityLabel={`Move ${item.name} to ${group}`}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: current ? m.seed : m.tonal,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: current ? m.onSeed : m.tonalInk },
                      ]}
                    >
                      {group}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Pressable
              onPress={() => removeItem(item)}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${item.name} from the list`}
              style={styles.removeTap}
            >
              <MaterialIcons name="close" size={16} color={m.inkSoft} />
              <Text style={[styles.removeText, { color: m.inkSoft }]}>Remove</Text>
            </Pressable>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <ScreenContainer className="p-0">
      <View style={{ flex: 1, backgroundColor: m.ground }}>
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 16,
            paddingBottom: eventId ? 168 : 110,
          }}
        >
          <KeywordPageHeader
            m={m}
            title="Grocery List"
            dateChip={dateChip}
            onBack={() => router.back()}
          />

          {event === undefined ? (
            <Text style={[styles.quiet, { color: m.inkSoft }]}>Opening your list…</Text>
          ) : !listKey ? (
            <Text style={[styles.quiet, { color: m.inkSoft }]}>
              This list belongs to a Grocery Shopping event — open it from your
              schedule.
            </Text>
          ) : (
            <>
              <View style={[styles.hero, { backgroundColor: hero.bottom }]}>
                <Svg
                  style={styles.heroGradient}
                  width="100%"
                  height="100%"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                >
                  <Defs>
                    <LinearGradient id="groceryHero" x1="0" y1="0" x2="0.35" y2="1">
                      <Stop offset="0" stopColor={hero.top} />
                      <Stop offset="1" stopColor={hero.bottom} />
                    </LinearGradient>
                  </Defs>
                  <Rect x="0" y="0" width="100" height="100" fill="url(#groceryHero)" />
                </Svg>
                <View style={styles.heroText}>
                  <View style={styles.heroStore}>
                    <MaterialIcons name="place" size={15} color={hero.ink} />
                    <Text style={[styles.heroStoreText, { color: hero.ink }]}>
                      {storeName}
                    </Text>
                  </View>
                  <Text style={[styles.heroCount, { color: hero.ink }]}>
                    {totals.checkedCount}{" "}
                    <Text style={styles.heroCountSmall}>
                      of {totals.itemCount} in the cart
                    </Text>
                  </Text>
                  {totals.pricedCount > 0 ? (
                    <Text style={[styles.heroTotal, { color: hero.inkSoft }]}>
                      Total {formatCents(totals.totalCents)}
                      {totals.pricedCount < totals.itemCount
                        ? ` · ${totals.itemCount - totals.pricedCount} without a price`
                        : ""}
                    </Text>
                  ) : null}
                </View>
                <Svg
                  width={118}
                  height={80}
                  viewBox="0 0 118 80"
                  style={styles.heroArt}
                >
                  <Rect
                    x="52"
                    y="2"
                    width="9"
                    height="26"
                    rx="4.5"
                    transform="rotate(18 56 15)"
                    fill={hero.inkSoft}
                  />
                  <Circle cx="76" cy="12" r="8" fill={hero.inkSoft} />
                  <Circle cx="92" cy="10" r="6.5" fill={hero.inkSoft} />
                  <Path
                    d="M14 22h9l7 36h62l8-28H28"
                    fill="none"
                    stroke={hero.ink}
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={0.95}
                  />
                  <Rect x="33" y="32" width="60" height="24" rx="5" fill={hero.ink} opacity={0.22} />
                  <Line x1="38" y1="40" x2="88" y2="40" stroke={hero.ink} strokeWidth="3" opacity={0.55} />
                  <Line x1="38" y1="48" x2="88" y2="48" stroke={hero.ink} strokeWidth="3" opacity={0.55} />
                  <Circle cx="44" cy="68" r="6" fill={wheel} />
                  <Circle cx="84" cy="68" r="6" fill={wheel} />
                </Svg>
              </View>

              {addOpen ? (
                <View style={[styles.addBar, { backgroundColor: m.card, borderColor: m.line }]}>
                  <TextInput
                    value={addText}
                    onChangeText={setAddText}
                    onSubmitEditing={submitAdd}
                    placeholder="Add an item"
                    placeholderTextColor={m.inkSoft}
                    autoFocus
                    returnKeyType="done"
                    accessibilityLabel="New item name"
                    style={[styles.addInput, { color: m.ink }]}
                  />
                  <Pressable
                    onPress={submitAdd}
                    accessibilityRole="button"
                    accessibilityLabel="Add item"
                    style={[styles.addButton, { backgroundColor: m.seed }]}
                  >
                    <Text style={[styles.addButtonText, { color: m.onSeed }]}>Add</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setAddOpen(false)}
                    accessibilityRole="button"
                    accessibilityLabel="Close the add bar"
                    style={styles.addClose}
                  >
                    <MaterialIcons name="close" size={20} color={m.inkSoft} />
                  </Pressable>
                </View>
              ) : null}

              {items.length === 0 ? (
                <Text style={[styles.quiet, { color: m.inkSoft }]}>
                  Nothing on the list yet — tap + to add what you need.
                </Text>
              ) : (
                groups.map((block) => (
                  <View key={block.group}>
                    <Text style={[styles.groupLabel, { color: m.inkSoft }]}>
                      {block.group}
                    </Text>
                    <View>
                      {block.items.map((item, index) => renderRow(item, index))}
                    </View>
                  </View>
                ))
              )}
            </>
          )}
        </ScrollView>

        {listKey ? (
          <Pressable
            onPress={() => setAddOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Add an item"
            style={[
              styles.fab,
              {
                backgroundColor: colors.primary,
                bottom: (eventId ? 92 : 20) + Math.max(insets.bottom, 0),
              },
            ]}
          >
            <MaterialIcons name="add" size={26} color="#FFFFFF" />
          </Pressable>
        ) : null}
      </View>
      {eventId ? (
        <FinishedBar m={m} label="Mark shopping done" onFinished={onMarkDone} />
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  quiet: { fontSize: 14.5, marginTop: 22, lineHeight: 20 },
  hero: {
    marginTop: 14,
    borderRadius: 24,
    minHeight: 118,
    padding: 18,
    overflow: "hidden",
    position: "relative",
  },
  heroGradient: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  heroText: { position: "relative" },
  heroStore: { flexDirection: "row", alignItems: "center", gap: 5 },
  heroStoreText: { fontSize: 17, fontWeight: "600" },
  heroCount: { fontSize: 40, fontWeight: "800", marginTop: 8, lineHeight: 42 },
  heroCountSmall: { fontSize: 16, fontWeight: "600" },
  heroTotal: { fontSize: 14.5, fontWeight: "600", marginTop: 6 },
  heroArt: { position: "absolute", right: 16, bottom: 12 },
  addBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 14,
  },
  addInput: { flex: 1, fontSize: 16, paddingVertical: 4 },
  addButton: { borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  addButtonText: { fontSize: 14.5, fontWeight: "700" },
  addClose: { padding: 4 },
  groupLabel: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1.2,
    textTransform: "uppercase",
    marginTop: 18,
    marginBottom: 2,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    paddingVertical: 9,
  },
  rowMain: { flex: 1, flexDirection: "row", alignItems: "center", gap: 13 },
  box: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  itemName: { flex: 1, fontSize: 16.5, fontWeight: "500" },
  itemDone: { textDecorationLine: "line-through" },
  priceTap: { paddingVertical: 6, paddingLeft: 6 },
  price: { fontSize: 15.5, fontWeight: "600" },
  priceInput: {
    width: 88,
    fontSize: 15.5,
    fontWeight: "600",
    textAlign: "right",
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  moveTap: { padding: 6 },
  moveStrip: { borderTopWidth: 1, paddingTop: 10, paddingBottom: 12 },
  moveLabel: { fontSize: 12.5, fontWeight: "700", marginBottom: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { fontSize: 13, fontWeight: "700" },
  removeTap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 12,
    alignSelf: "flex-start",
    paddingVertical: 4,
  },
  removeText: { fontSize: 13.5, fontWeight: "600" },
  fab: {
    position: "absolute",
    right: 18,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 6,
  },
});
