import AsyncStorage from "@react-native-async-storage/async-storage";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Haptics from "expo-haptics";
import { setAudioModeAsync, useAudioPlayer } from "expo-audio";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useIsFocused } from "@react-navigation/native";
import { memo, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useThemeContext, normalizeAppearancePreference, type AppearancePreference } from "@/lib/theme-provider";
import { APP_ICONS, getAppIconDef, isIconUnlocked, loadSelectedAppIconId, saveSelectedAppIconId } from "@/lib/app-icons";
import { setAppIcon as setNativeAppIcon, getAppIcon as getNativeAppIcon, isAppIconSwitchingAvailable } from "@/modules/expo-app-icon/src/index";
import { useColors } from "@/hooks/use-colors";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { AccessibilityInfo, Alert, Animated, AppState, BackHandler, Easing as RnEasing, FlatList, Image, InteractionManager, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, Switch, Text, TextInput, View, type ViewStyle } from "react-native";
import Svg, { Defs, LinearGradient, Path, Rect as SvgRect, Stop } from "react-native-svg";
import ReAnimated, { FadeIn, FadeInUp, FadeOut, SlideInDown, SlideInUp, SlideOutUp, ZoomIn, ZoomOut, interpolate, interpolateColor, Extrapolation, withTiming, withSpring, withSequence, withDelay, withRepeat, Easing, useSharedValue, useAnimatedStyle, useAnimatedReaction, runOnJS } from "react-native-reanimated";

import { ScreenContainer } from "@/components/screen-container";
import { AvatarImage, AvatarPicker } from "@/components/avatar-system";
import { PrayerSession } from "@/components/prayer-session";
import { AttentionBell } from "@/components/attention-bell";
import { AppTabBar, useTabBarOccupiedHeight, type AppNavTab } from "@/components/app-tab-bar";
import { TopFade, topFadeScrollHandler, useTopFadeScrollY } from "@/components/top-fade";
import { ScheduleFabHost } from "@/components/schedule-fab-host";
import { JournalFabHost } from "@/components/journal-fab-host";
import { ScheduleFab, useFabPageScale } from "@/components/schedule-fab";
import { BiblePane } from "@/components/bible-pane";
import {
  biblePanePop,
  biblePanePush,
  biblePaneReplaceTop,
  biblePaneStackForRequest,
  bibleRouteFromShellParams,
  BIBLE_PANE_ROOT_ROUTE,
  type BiblePaneNav,
  type BiblePaneRoute,
} from "@/lib/bible-pane";
import { PeopleEntrance, EmergencyLiveDot, EmergencyBreathGlow, PEOPLE_ENTRANCE_EASING, PEOPLE_ENTRANCE_RISE, PEOPLE_ENTRANCE_STAGGER_CAP } from "@/components/people-entrance";
import { useJournalMaterial } from "@/hooks/use-journal-material";
import { usePeopleFrontDoor, usePeopleMaterial } from "@/hooks/use-people-material";
import { queueFaceStatus, queueFirstName, sortQueueFaces } from "@/lib/people-queue";
import { EDITOR_HEADER_CLOSE_HITSLOP, EDITOR_HEADER_SAVE_HITSLOP } from "@/lib/editor-header";
import { PEOPLE_EMERGENCY_RED, PEOPLE_GOLD_PILL_INK, derivePraiseBirthdayFamily } from "@/lib/people-material";
import { bibleAccentInk, hexToRgba } from "@/lib/bible-v205/palette-accents";
import type { PeopleFrontDoorFamily } from "@/lib/people-material";
import { nextPageIndex, shouldAutoAdvance } from "@/lib/people-carousel";
import { PeopleStreakCard } from "@/components/people-streak-card";
import { WavyProgress } from "@/components/wavy-progress";
import { getPraiseDisplay, getPraiseJournalText } from "@/lib/praise-display";
import { buildPraiseUnit } from "@/lib/praise-unit";
import { PraiseBirthdayConfetti } from "@/components/praise-birthday-confetti";
import { formatHoursLeft } from "@/lib/bell-header";
import { EMERGENCY_ROW_MOTION_MS, emergencyRowKey, nextEmergencyCardSurfaceSize, reconcileEmergencyRows, type EmergencyCardSurfaceSize, type EmergencyEntry } from "@/lib/emergency-rows";
import { getDueReachOut, reachOutCardSubline } from "@/lib/reach-out";
import { getWhatsNext, type WhatsNextItem } from "@/lib/whats-next";
import { paperKeywordSceneFor } from "@/components/paper-keyword-scenes";
import { pixelKeywordSceneFor } from "@/components/pixel-keyword-scenes";
import { terminalKeywordSceneFor } from "@/components/terminal-keyword-scenes";
import { SHINY_ACHIEVEMENTS, SHINY_AVATARS, getLevelUnlockedCharacterShinyIds } from "@/lib/avatar-system";
import { getCompletedBookAvatarIds } from "@/lib/book-avatars";
import { auraWashColor, getAvatarAura } from "@/lib/avatar-aura";
import { DEFAULT_ACHIEVEMENT_STATE, loadAchievementState, qualifyAchievements, unlockQualifiedAchievements, type AchievementState } from "@/lib/avatar-achievements";
import { ScheduleTab } from "@/components/schedule-tab";
import { StampCollectionModal } from "@/components/reached-stamp-row";
import { PrayerJournalTab } from "@/components/prayer-journal-tab";
import { restorePhotoBackup } from "@/lib/photo-backup";
import { partitionBackupStorage } from "@/lib/backup-restore";
import {
  cancelPersonReminderNotifications,
  cancelScheduledEventNotifications,
  clearAllScheduledNotifications,
  dismissPrayerTrayNotifications,
  getNotificationPermissionStatus,
  normalizeQuietHoursRange,
  quietHoursRangeDef,
  QUIET_HOURS_RANGES,
  scheduleTestNotification,
  syncBudgetReminderNotifications,
  syncPrayerReminderNotifications,
  syncScheduledEventNotifications,
  type QuietHoursRange,
} from "@/lib/notification-scheduler";
import { deriveSettingsMaterial } from "@/lib/settings-material";
import {
  RECAP_AUTO_OPEN_TIMES,
  normalizeRecapAutoOpenTime,
  type RecapAutoOpenTimeId,
} from "@/lib/recap-auto-open";
import { normalizeTextSizePreference, type TextSizePreference } from "@/lib/text-scale";
import Constants from "expo-constants";
import * as Linking from "expo-linking";

import { PulsingGlow } from "@/components/pulsing-glow";
import { EntranceAnimation } from "@/components/entrance-animation";
import { PaperSettle, paperPressedLift } from "@/components/paper-motion";
import { BitSettle, bitPressedSnap } from "@/components/bit-motion";
import { HapticTab } from "@/components/haptic-tab";
import { UndoCountdownTimer } from "@/components/undo-countdown-timer";
import { StackedAvatar } from "@/components/stacked-avatar";
import { StatusModal } from "@/components/status-modal";
import { EmergencyPrayerPill } from "@/components/emergency-prayer-pill";
import { FamilyGroupUnit, FamilyPourContext, FamilyPourText } from "@/components/family-pour";
import {
  isNativePrayerTimerAvailable,
  startEmergencyNotification,
  updateEmergencyNotification,
  stopEmergencyNotification,
  addEmergencyDismissListener,
  consumePendingEmergencyDismiss,
} from "@/modules/expo-prayer-timer/src/index";
import { AnimatedTodoItem } from "@/components/animated-todo-item";
import { DailySummaryCard } from "@/components/daily-summary-card";
import { FastFlame, FastSummaryCard } from "@/components/fast-tracker";
import { getPreviousFast } from "@/lib/fast-tracker";
import {
  addPerson,
  addEmergencyPrayer,
  activatePraise,
  clearPraise,
  formatDaysSinceLastPrayer,
  formatIsoDateForDisplay,
  formatLastReachedSummary,
  getDailyPrayerProgress,
  getDaysSinceLastPrayed,
  getInitialState,
  getLastReachedAccentColor,
  getPrayTodayList,
  sortPrayTodayListByPriority,
  getTodayISOString,
  getUrgentPrayerItems,
  hasPersonCompletedPrayerToday,
  shouldKeepVisibleInPrayToday,
  markPersonPrayed,
  unmarkPersonPrayed,
  normalizePeopleForStorage,
  resetDailyPrayerCompletionsIfNeeded,
  type Person,
  type LifeVerseRef,
  type RelationshipType,
  type FamilyType,
  relationshipColors,
  groupIntoFamily,
  getFamilyGroups,
  buildFamiliesHubList,
  sortFamilyMembers,
  ungroupFromFamily,
  removePerson,
  getLapsedTimedPrayers,
  renewEmergencyPrayer,
  renewPraise,
  renewPraisedItem,
  clearPraisedItem,
  type LapsedTimedPrayer,
  getEmergencyPrayerTimeRemaining,
  formatEmergencyPrayerCountdown,
  getEmergencyPrayerProgress,
  getAllActiveEmergencyPrayers,
  getNotifiableActiveEmergencyPrayers,
  clearEmergencyPrayerItem,
  getDuePersonalTodos,
  getNextPersonalTodo,
  completePersonalTodo,
  getPersonalContacts,
  getIconForTodo,
  togglePrayerItemDone,
  togglePrayerItemUrgent,
} from "@/lib/prayercircle-data";
import {
  LIFE_VERSE_BOOKS,
  formatLifeVerseReference,
  normalizeLifeVerse,
  resolveLifeVerseText,
} from "@/lib/life-verse";
import { chapterCountFor } from "@/lib/bible-v205/index";
import { loadChapterVerses } from "@/lib/bible-v205/verses";
import { SCHEDULE_EVENTS_KEY, SCHEDULE_MINISTRIES_KEY, SCHEDULE_TODOS_KEY } from "@/lib/schedule-data";
import { getBudgetMonthTotals, normalizeRecurringExpenses } from "@/lib/budget-data";
import {
  calculateFastStreak,
  createPersonalFast,
  FAST_DURATIONS,
  FAST_TYPES,
  formatIsoToMmDdYyyy,
  getActiveFast,
  getFastCalendarDays,
  getFastEndDate,
  getFastProgress,
  getCurrentFastDay,
  normalizeFastDateInput,
  parseIsoDateFromMmDdYyyy,
  parseStoredFasts,
  type FastDayStatus,
  type FastType,
  type PersonalFast,
  upsertFastDayStatus,
} from "@/lib/prayercircle-fasting";
import { APP_SETTINGS_STORAGE_KEY, FASTS_STORAGE_KEY, JOURNAL_STORAGE_KEY, LAST_EXPORT_STORAGE_KEY, PEOPLE_STORAGE_KEY, PRAYER_STREAK_STORAGE_KEY, PROFILE_STORAGE_KEY, REACHED_STAMPS_STORAGE_KEY } from "@/lib/prayercircle-storage";
import { refreshAndPushWidgets } from "@/lib/widget-push";
import { parseWidgetPrayParams } from "@/lib/widget-snapshots";
import { normalizeReachedStamps, upsertReachedStamp, type ReachedStamp } from "@/lib/reached-stamps";
import { loadStudyState, normalizeReads, saveStudyState, STUDY_KEY } from "@/lib/bible-v205/study";
import { applyStudioStatesReads } from "@/lib/bible-v205/studio-states";
import { transitionChapterStatus } from "@/lib/bible-v205/rewards";
import {
  applyScheduleTombstones,
  applyStudioChapters,
  attemptStudioSection,
  emptyStudioApplyCounts,
  formatStudioImportSummary,
  formatStudioSectionFailures,
  loadStudioImports,
  mergeStudioSchedule,
  mergeStudioScheduleMinistries,
  parseStudioFileFull,
  saveStudioImports,
  type StudioApplyCounts,
  type StudioFilePlan,
  type StudioImportsMap,
  type StudioSectionFailure,
} from "@/lib/bible-v205/studio-import";
import { storeEmailDigestForwardOnly } from "@/lib/email-digest";
import { storeGasSnapshotForwardOnly } from "@/lib/gas-prices";
import { storeNewsBriefingForwardOnly } from "@/lib/news-briefing";
import { storeWeatherSnapshotForwardOnly } from "@/lib/weather-snapshot";
import {
  applyStudioPeoplePack,
  loadStoredJournal,
  loadStoredPeople,
} from "@/lib/bible-v205/studio-people";
import {
  applyStudioMinistriesPack,
  loadStoredMinistries,
} from "@/lib/bible-v205/studio-ministries";
import { applyStudioMarkChanges } from "@/lib/bible-v205/studio-marks";
import type { StudyStatus } from "@/lib/bible-v205/types";
import {
  applyHeldItem,
  checkDriveFolder,
  dismissHeldItem,
  heldItemLabel,
  linkDriveFolder,
  loadDriveJournal,
  loadDriveLink,
  loadHeldItems,
  saveDriveLink,
  type DriveJournal,
  type DriveLink,
  type HeldItem,
} from "@/lib/bible-v205/drive-folder";
import {
  DRIVE_EXPORT_FILENAME,
  driveFolderCanWrite,
  writeExportToDriveFolder,
} from "@/lib/bible-v205/drive-export";
import { buildExportPayload } from "@/lib/bible-v205/export-payload";
import {
  autoExportStatusLine,
  loadAutoExportRecord,
  setAutoExportEnabled,
  type AutoExportRecord,
} from "@/lib/bible-v205/auto-export";
import { syncAutoExportRegistration } from "@/lib/bible-v205/auto-export-task";
import type { ScheduleEvent, ScheduleMinistry, ScheduleTodo } from "@/lib/schedule-data";
import { getReadingPosition, readingPositionDisplay } from "@/lib/bible-v205/position";
import { createPrayerJournalEntry, normalizePrayerJournalEntries, reconcileReadJournalEntries, reconcileReachedJournalEntries, type PrayerJournalEntry } from "@/lib/prayer-journal";
import { advancePrayerStreak, getPreviousDate, normalizePrayerStreakRecord, type PrayerStreakRecord } from "@/lib/prayer-streak";
import { MONUMENT_STORAGE_KEY, parseMonuments, pickRandomMonument } from "@/lib/monuments";
import { COINS_STORAGE_KEY, parseCoins, applyCoinsDelta } from "@/lib/hometown";
import { awardXP, awardCustomXP, DEFAULT_XP_STATE, getXPLevelBadgeFrame, getXPLevelTitle, getXPProgress, loadXPState, loseHeart, maxHeartsForLevel, restoreHeart, revokeXP, type XpAction, type XpGainPosition, type XpState } from "@/lib/xp-engine";
import { ACCENT_THEMES, getAccentThemeDefinition, mix, normalizeAccentThemeId, type AccentThemeId } from "@/lib/color-themes";
import { BIT_ON_DUSK, BIT_ON_DUSK_FAINT, BIT_PANEL, BIT_PURPLE, SKIN_THEMES, TERM_BG, TERM_DIM, TERM_MID, TERM_PANEL, TERM_PHOS, TERM_SOFT, bitButtonInk, bitButtonStyle, getSkinThemeDefinition, normalizeSkinThemeId, peopleHeaderInset, skinText, termButtonInk, termButtonStyle, type SkinThemeId, type SkinTokens } from "@/lib/skin-themes";
import { useSkin } from "@/hooks/use-skin";
import { PaperGrainOverlay } from "@/components/paper-grain";

type AppTab = "home" | "people" | "schedule" | "journal" | "settings" | "bible" | "more";

function VerifiedBadge() {
  const scale = useSharedValue(0.2);
  const opacity = useSharedValue(0);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 70 });
    scale.value = withSequence(
      withTiming(1.38, { duration: 120, easing: Easing.out(Easing.cubic) }),
      withSpring(1, { damping: 5, stiffness: 260, mass: 0.55 }),
    );
  }, [opacity, scale]);

  const badgeStyle = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ scale: scale.value }] }));

  return (
    <ReAnimated.View style={[{ marginLeft: 6, alignItems: "center", justifyContent: "center" }, badgeStyle]}>
      <MaterialIcons name="verified" size={21} color="#1D9BF0" />
    </ReAnimated.View>
  );
}


type RelationshipSection = {
  title: RelationshipType;
  people: Person[];
  familyGroups?: Person[][];
};

// Panel that shows a household's members under its card.
//
// v367 — Jonathan's Oct 30 device verdict on the v362 height
// travel was "slow and laggy." The panel is therefore plain
// layout again: it mounts at natural height in one frame, with
// fully opaque member rows and no height value, timing,
// clipping window, stagger, or entrance animation. Expansion
// state is a direct mount/unmount decision in the family row;
// there is no closing phase for a later callback or timeout to
// complete. The roster skeleton — groups, nesting, and the +N
// circle — is unchanged.
function FamilyPanel({ children, outerStyle }: { children: React.ReactNode; outerStyle?: { paddingTop?: number; paddingBottom?: number; [key: string]: unknown } }) {
  const { paddingTop, paddingBottom, ...frameStyle } = outerStyle ?? {};
  return (
    <View style={[frameStyle, { overflow: "hidden" }]}>
      <View style={{ paddingTop, paddingBottom }}>{children}</View>
    </View>
  );
}

type AppSettings = {
  demoMode: boolean;
  colorTheme: AccentThemeId;
  skinTheme: SkinThemeId;
  // v315: the appearance preference (Light / System / Dark on the
  // Settings page's palette wall), mirrored into the theme provider
  // and read back by it at launch from this same blob.
  appearance: AppearancePreference;
  whiteSpaceEnabled: boolean;
  holidaysEnabled: boolean;
  prayerRemindersEnabled: boolean;
  emergencyPraiseNotificationsEnabled: boolean;
  eventRemindersEnabled: boolean;
  defaultEventReminderMinutes: number;
  budgetRemindersEnabled: boolean;
  budgetReminderDaysBefore: number;
  // v315: quiet hours — persisted here, enforced (honestly, per
  // trigger kind) in lib/notification-scheduler.ts.
  quietHoursEnabled: boolean;
  quietHoursRange: QuietHoursRange;
  // v316: text size — persisted here, mirrored into the theme
  // provider; lib/text-scale.tsx applies the factor to every
  // Text in the app.
  textSize: TextSizePreference;
  // v465: the Weekly Recap's Saturday auto-open (his ask, Nov 7:
  // the recap opens itself once a week, and the time is a
  // Settings choice, not a constant). Read by the trigger in
  // app/_layout.tsx straight from this blob
  // (lib/recap-auto-open.ts owns the decision + the marker).
  weeklyRecapAutoOpen: boolean;
  weeklyRecapAutoOpenTime: RecapAutoOpenTimeId;
};

type PersonalProfile = {
  name: string;
  photoUri?: string;
  avatarAsset?: string;
  auraId?: string;
  birthday?: string;
  fastingStreak: number;
  personalPrayerStreak: number;
  fastingStatus: "completed" | "skipped" | "missed" | "not-set";
  lastFastingDate?: string | null;
  lastPersonalPrayerDate?: string | null;
  statusText?: string;
  statusPhotoUri?: string;
  statusColor?: string;
  statusExpiresAt?: string | null;
  statusHighlight?: string;
};

const RELATIONSHIP_ORDER: RelationshipType[] = ["Family", "Friends", "Ministry", "Unministry", "Prospect"];
const AVATAR_PALETTE = ["#E6E6FA"]; // Consistent light purple for all blank avatars
const UNDO_COUNTDOWN_MS = 5000;
// v494: the praise unit's rotating box advances every 4 seconds.
const PRAISE_ROTATE_MS = 4000;
/** v262: the queue tray's open/close motion — one timing, no springs. */
const QUEUE_TRAY_DURATION_MS = 320;

const DEFAULT_SETTINGS: AppSettings = {
  demoMode: false,
  colorTheme: "default",
  skinTheme: "classic",
  appearance: "system",
  whiteSpaceEnabled: true,
  holidaysEnabled: true,
  prayerRemindersEnabled: true,
  emergencyPraiseNotificationsEnabled: true,
  eventRemindersEnabled: true,
  defaultEventReminderMinutes: 0,
  budgetRemindersEnabled: true,
  budgetReminderDaysBefore: 1,
  quietHoursEnabled: false,
  quietHoursRange: "10-7",
  textSize: "default",
  weeklyRecapAutoOpen: true,
  weeklyRecapAutoOpenTime: "9:00 AM",
};
const DEFAULT_PROFILE: PersonalProfile = { name: "Your Profile", photoUri: undefined, avatarAsset: undefined, auraId: undefined, fastingStreak: 0, personalPrayerStreak: 0, fastingStatus: "not-set", lastFastingDate: null, lastPersonalPrayerDate: null, statusText: undefined, statusPhotoUri: undefined, statusColor: "#0A86B8", statusExpiresAt: null };

function iconName(name: string) {
  return name as keyof typeof MaterialIcons.glyphMap;
}

function normalizeBirthdayInput(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  // Accept MM/DD/YYYY or MM/DD (year optional), with slashes or dashes
  const mmddyyyy = /^(\d{2})[\/\-](\d{2})[\/\-](\d{4})$/.exec(trimmed);
  if (mmddyyyy) {
    const [, month, day, year] = mmddyyyy;
    const iso = `${year}-${month}-${day}`;
    const date = new Date(`${iso}T00:00:00Z`);
    if (!Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso)) return `${month}/${day}/${year}`;
  }
  const mmdd = /^(\d{2})[\/\-](\d{2})$/.exec(trimmed);
  if (mmdd) {
    const [, month, day] = mmdd;
    const m = parseInt(month, 10), d = parseInt(day, 10);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) return `${month}/${day}`;
  }
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (iso) {
    const [, year, month, day] = iso;
    const date = new Date(`${year}-${month}-${day}T00:00:00Z`);
    if (!Number.isNaN(date.getTime()) && date.toISOString().startsWith(`${year}-${month}-${day}`)) return `${month}/${day}/${year}`;
  }
  return null;
}

function getBirthdayText(person: Person) {
  return person.birthday ? ` • Birthday ${person.birthday}` : "";
}

function getAvatarText(person: Person) {
  return person.avatarLabel ?? person.initials ?? person.name.substring(0, 2).toUpperCase();
}

function getAvatarPaletteColor(person: Person) {
  const seed = person.id || person.name;
  const total = seed.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return AVATAR_PALETTE[total % AVATAR_PALETTE.length];
}

function getReachProgressRatio(daysSince: number) {
  if (daysSince === 999 || daysSince <= 0) return 0;
  return Math.min(daysSince, 30) / 30;
}


function parseStoredStreak(value: string | null): PrayerStreakRecord {
  if (!value) return { streak: 0, lastCompletedDate: null };
  try {
    return normalizePrayerStreakRecord(JSON.parse(value), getTodayISOString());
  } catch {
    return { streak: 0, lastCompletedDate: null };
  }
}

function parseStoredSettings(value: string | null): AppSettings {
  if (!value) return DEFAULT_SETTINGS;
  try {
    const parsed = JSON.parse(value) as Partial<AppSettings>;
    const colorTheme = normalizeAccentThemeId(parsed.colorTheme);
    const skinTheme = normalizeSkinThemeId(parsed.skinTheme);
    const validAdvanceMinutes = [0, 5, 15, 30, 60];
    const defaultEventReminderMinutes = Number(parsed.defaultEventReminderMinutes);
    return {
      demoMode: Boolean(parsed.demoMode),
      colorTheme,
      skinTheme,
      appearance: normalizeAppearancePreference(parsed.appearance),
      whiteSpaceEnabled: parsed.whiteSpaceEnabled !== false,
      holidaysEnabled: parsed.holidaysEnabled !== false,
      prayerRemindersEnabled: parsed.prayerRemindersEnabled !== false,
      emergencyPraiseNotificationsEnabled: parsed.emergencyPraiseNotificationsEnabled !== false,
      eventRemindersEnabled: parsed.eventRemindersEnabled !== false,
      defaultEventReminderMinutes: validAdvanceMinutes.includes(defaultEventReminderMinutes) ? defaultEventReminderMinutes : 0,
      budgetRemindersEnabled: parsed.budgetRemindersEnabled !== false,
      budgetReminderDaysBefore: Number(parsed.budgetReminderDaysBefore) === 0 ? 0 : 1,
      quietHoursEnabled: parsed.quietHoursEnabled === true,
      quietHoursRange: normalizeQuietHoursRange(parsed.quietHoursRange),
      textSize: normalizeTextSizePreference(parsed.textSize),
      weeklyRecapAutoOpen: parsed.weeklyRecapAutoOpen !== false,
      weeklyRecapAutoOpenTime: normalizeRecapAutoOpenTime(parsed.weeklyRecapAutoOpenTime),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function parseStoredProfile(value: string | null): PersonalProfile {
  if (!value) return DEFAULT_PROFILE;
  try {
    const parsed = JSON.parse(value) as Partial<PersonalProfile>;
    const fastingStatus = parsed.fastingStatus === "completed" || parsed.fastingStatus === "skipped" || parsed.fastingStatus === "missed" ? parsed.fastingStatus : "not-set";
    return {
      name: typeof parsed.name === "string" && parsed.name.trim() ? parsed.name.trim() : DEFAULT_PROFILE.name,
      photoUri: typeof parsed.photoUri === "string" && parsed.photoUri.trim() ? parsed.photoUri.trim() : undefined,
      avatarAsset: typeof parsed.avatarAsset === "string" && parsed.avatarAsset.trim() ? parsed.avatarAsset.trim() : undefined,
      auraId: typeof parsed.auraId === "string" && parsed.auraId.trim() ? parsed.auraId.trim() : undefined,
      fastingStreak: typeof parsed.fastingStreak === "number" && parsed.fastingStreak > 0 ? Math.floor(parsed.fastingStreak) : 0,
      personalPrayerStreak: typeof parsed.personalPrayerStreak === "number" && parsed.personalPrayerStreak > 0 ? Math.floor(parsed.personalPrayerStreak) : 0,
      fastingStatus,
      lastFastingDate: typeof parsed.lastFastingDate === "string" ? parsed.lastFastingDate : null,
      lastPersonalPrayerDate: typeof parsed.lastPersonalPrayerDate === "string" ? parsed.lastPersonalPrayerDate : null,
      statusText: typeof parsed.statusText === "string" ? parsed.statusText : undefined,
      statusPhotoUri: typeof parsed.statusPhotoUri === "string" ? parsed.statusPhotoUri : undefined,
      statusExpiresAt: typeof parsed.statusExpiresAt === "string" ? parsed.statusExpiresAt : undefined,
      statusColor: typeof parsed.statusColor === "string" ? parsed.statusColor : undefined,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

/* v339: the old AnimatedWavyProgressBar prototype that lived
   here — an unused, perpetually-looping wave — is retired. Every
   bar in the app now renders the shared WavyProgress, whose only
   motion is the sweep when its value changes. */

// Duolingo-style count-up: number ticks smoothly from old to new.
function CountUpNumber({ value, textStyle }: { value: number; textStyle: any }) {
  const animatedValue = useSharedValue(value);
  const [display, setDisplay] = useState(value);
  useAnimatedReaction(
    () => animatedValue.value,
    (current) => {
      runOnJS(setDisplay)(Math.round(current));
    }
  );
  useEffect(() => {
    animatedValue.value = withTiming(value, { duration: 700, easing: Easing.out(Easing.ease) });
  }, [value]);
  return <Text style={textStyle}>{display}</Text>;
}

// Flame with twinkling sparks (Joi-style).
function Sparkle({ delay, size, style }: { delay: number; size: number; style: any }) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 900, easing: Easing.inOut(Easing.ease) }),
          withTiming(0, { duration: 900, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      )
    );
  }, [delay]);
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value * 0.9,
    transform: [{ scale: 0.4 + progress.value * 0.6 }],
  }));
  return (
    <ReAnimated.View style={[style, animatedStyle]}>
      <MaterialIcons name="auto-awesome" size={size} color="#FFFFFF" />
    </ReAnimated.View>
  );
}

// Material 3 Basic Dialog: 28dp radius, tonal buttons.
function M3Dialog({
  visible,
  title,
  message,
  confirmLabel,
  onConfirm,
  onDismiss,
  destructive = false,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onDismiss: () => void;
  destructive?: boolean;
}) {
  const colors = useColors();
  if (!visible) return null;
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onDismiss}>
      <Pressable style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.32)", justifyContent: "center", alignItems: "center", padding: 24 }} onPress={onDismiss}>
        {/* v202: under Paper the dialog card is a sheet laid down in
            the middle of the screen (PaperSettle); other skins keep
            the bare Pressable card inside the Modal's own fade. */}
        <PaperSettle style={{ width: "100%", maxWidth: 400 }}>
<BitSettle>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={{
            backgroundColor: colors.surface,
            borderRadius: 28,
            padding: 24,
            width: "100%",
            maxWidth: 400,
            elevation: 3,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.15,
            shadowRadius: 12,
          }}
        >
          <Text style={{ fontSize: 22, fontWeight: "500", color: colors.foreground, marginBottom: 12 }}>{title}</Text>
          <Text style={{ fontSize: 15, lineHeight: 22, color: colors.muted, marginBottom: 20 }}>{message}</Text>
          <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
            <Pressable
              onPress={onDismiss}
              style={({ pressed }) => [{
                paddingHorizontal: 16,
                paddingVertical: 10,
                borderRadius: 20,
              }, pressed && { opacity: 0.7 }]}
            >
              <Text style={{ fontSize: 15, fontWeight: "600", color: colors.primary }}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={() => { onConfirm(); onDismiss(); }}
              style={({ pressed }) => [{
                paddingHorizontal: 16,
                paddingVertical: 10,
                borderRadius: 20,
                backgroundColor: destructive ? "#EF4444" : colors.primary,
              }, pressed && { opacity: 0.8 }]}
            >
              <Text style={{ fontSize: 15, fontWeight: "600", color: "#FFFFFF" }}>{confirmLabel}</Text>
            </Pressable>
          </View>
        </Pressable>
        </BitSettle>
</PaperSettle>
      </Pressable>
    </Modal>
  );
}

// Material 3 Switch: 52x32 track, animated thumb with check icon.
function M3Switch({ value, onValueChange }: { value: boolean; onValueChange: (v: boolean) => void }) {
  const colors = useColors();
  const progress = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    progress.value = withTiming(value ? 1 : 0, { duration: 200, easing: Easing.out(Easing.ease) });
  }, [value]);
  const trackStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [colors.border, colors.primary]
    ),
    borderColor: interpolateColor(
      progress.value,
      [0, 1],
      [colors.muted, colors.primary]
    ),
  }));
  const thumbStyle = useAnimatedStyle(() => ({
    width: 16 + progress.value * 8,
    height: 16 + progress.value * 8,
    transform: [{ translateX: progress.value * 20 }],
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [colors.muted, "#FFFFFF"]
    ),
  }));
  const iconStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));
  return (
    <Pressable
      onPress={() => onValueChange(!value)}
      hitSlop={8}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
    >
      <ReAnimated.View style={[{
        width: 52,
        height: 32,
        borderRadius: 16,
        borderWidth: 2,
        justifyContent: "center",
        paddingHorizontal: 4,
      }, trackStyle]}>
        <ReAnimated.View style={[{
          borderRadius: 12,
          alignItems: "center",
          justifyContent: "center",
        }, thumbStyle]}>
          <ReAnimated.View style={iconStyle}>
            <MaterialIcons name={iconName("check")} size={12} color={colors.primary} />
          </ReAnimated.View>
        </ReAnimated.View>
      </ReAnimated.View>
    </Pressable>
  );
}

function FlameSpark({ size = 18 }: { size?: number }) {
  const flicker = useSharedValue(0);
  useEffect(() => {
    flicker.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 900, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 900, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
  }, []);
  const flickerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + flicker.value * 0.08 }],
    opacity: 1 - flicker.value * 0.12,
  }));
  return (
    <View style={{ width: size + 4, height: size + 4, justifyContent: "center", alignItems: "center" }}>
      <ReAnimated.View style={flickerStyle}>
        <MaterialIcons name={iconName("local-fire-department")} size={size} color="#FFFFFF" />
      </ReAnimated.View>
      <Sparkle delay={0} size={8} style={{ position: "absolute", top: 0, right: 1 }} />
      <Sparkle delay={600} size={6} style={{ position: "absolute", top: size * 0.4, left: 0 }} />
      <Sparkle delay={1200} size={7} style={{ position: "absolute", bottom: 1, right: size * 0.3 }} />
    </View>
  );
}


/** v254: the Classic household card's chevron — rotates 0↔180 as
 * the card unfurls/collapses (Material standard easing, native
 * driver, no spring).
 * v491: inside a group unit the rotation rides the pour itself —
 * interpolated from the unit's shared value on the UI thread, so
 * the chevron turns on the gesture's own 550ms clock and lands
 * exactly when the pour lands. Through v490 it spun on RN
 * Animated's separate 320ms timing: a second driver, landing
 * ~230ms early. That standing clock survives only as the
 * fallback for a chevron outside a unit (none in the app today —
 * the roster's family rows are its only seat, all inside units). */
function FamilyChevron({ expanded, color, wash }: { expanded: boolean; color: string; wash: string }) {
  const pourContext = useContext(FamilyPourContext);
  const spin = useRef(new Animated.Value(expanded ? 1 : 0)).current;
  useEffect(() => {
    if (pourContext) return;
    Animated.timing(spin, {
      toValue: expanded ? 1 : 0,
      // v267: the chevron rides the SAME clock as the unfurl it
      // announces (320ms, the family's interactive duration) — at
      // 220ms it used to land before the panel finished moving.
      duration: QUEUE_TRAY_DURATION_MS,
      easing: RnEasing.bezier(0.2, 0, 0, 1),
      useNativeDriver: true,
    }).start();
  }, [expanded, spin, pourContext]);
  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  });
  // v491: the pour-driven rotation — closed 0deg, open 180deg,
  // read off the pour's travel itself (interpolating the shared
  // value inside the animated style, on the UI thread).
  const pourRotateStyle = useAnimatedStyle(() => ({
    transform: [
      {
        rotate: pourContext
          ? `${interpolate(pourContext.pour.value, [0, 1], [180, 0])}deg`
          : "0deg",
      },
    ],
  }));
  // v481: as the pour's fill covers the card, a twin circle
  // crossfades over the standing one on the pour's own value, read
  // from the group unit's context. Outside a unit there is no pour
  // and the chevron is exactly its old self.
  // v483 (device verdict on v482): the twin's first dress —
  // translucent white (rgba(255,255,255,0.22)) with a white glyph —
  // washed out on the violet fill and the chevron was barely
  // visible on a closed card. The twin is now a SOLID white circle
  // carrying the glyph in the group's own accent (the `color`
  // prop, pmf.deep), which reads clearly at 17px on the fill. The
  // crossfade range and the open state are unchanged.
  const flipStyle = useAnimatedStyle(() => ({
    opacity: pourContext ? interpolate(pourContext.faceFillFrac.value, [0.55, 1], [0, 1], Extrapolation.CLAMP) : 0,
  }));
  // v491: inside a unit, both circles' glyphs rotate on the pour
  // (pourRotateStyle above) — one clock for the whole gesture.
  // The dress is the standing one: the wash circle, and over it
  // the solid white twin crossfading in on the face fraction.
  if (pourContext) {
    return (
      <View style={{ width: 30, height: 30 }}>
        <ReAnimated.View
          style={{
            width: 30,
            height: 30,
            borderRadius: 15,
            backgroundColor: wash,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ReAnimated.View style={pourRotateStyle}>
            <MaterialIcons name="expand-more" size={17} color={color} />
          </ReAnimated.View>
        </ReAnimated.View>
        <ReAnimated.View
          pointerEvents="none"
          style={[
            {
              position: "absolute",
              left: 0,
              top: 0,
              width: 30,
              height: 30,
              borderRadius: 15,
              backgroundColor: "#FFFFFF",
              alignItems: "center",
              justifyContent: "center",
            },
            flipStyle,
          ]}
        >
          <ReAnimated.View style={pourRotateStyle}>
            <MaterialIcons name="expand-more" size={17} color={color} />
          </ReAnimated.View>
        </ReAnimated.View>
      </View>
    );
  }
  return (
    <View style={{ width: 30, height: 30 }}>
      <Animated.View
        style={{
          width: 30,
          height: 30,
          borderRadius: 15,
          backgroundColor: wash,
          alignItems: "center",
          justifyContent: "center",
          transform: [{ rotate }],
        }}
      >
        <MaterialIcons name="expand-more" size={17} color={color} />
      </Animated.View>
    </View>
  );
}

// ─── v267: roster row shells ────────────────────────────────────────
// The People screen re-renders as a whole far more often than any
// single row changes: the emergency/praise countdown tick lands a
// fresh state object every second, and a household toggle flips
// screen-level state. renderItem is a fresh closure on every one of
// those renders, so FlatList re-ran EVERY visible household and
// person row's full render subtree each time — the toggle paid for a
// whole-roster re-render on top of its own animation, which is the
// machinery behind "closing the people groups is laggy". The screen's
// render helpers stay exactly where they are (the suite's pins slice
// them by name); what changes is that each cell's CONTENT is produced
// inside a React.memo whose comparator reads a semantic fingerprint:
// the row's stable data references (identity ids via WeakMap), its
// OWN expanded/closing/dragged state, the countdown values the row
// itself displays, and the theme key. A render whose fingerprint
// matches returns the previous element — a row never re-renders for
// another row's tick, toggle, or drag.
const rosterRefIds = new WeakMap<object, number>();
let rosterRefSeq = 0;
function rosterRefId(target: object): number {
  let id = rosterRefIds.get(target);
  if (id === undefined) {
    rosterRefSeq += 1;
    id = rosterRefSeq;
    rosterRefIds.set(target, id);
  }
  return id;
}

// v300: the Classic roster's household gap. The two card kinds
// carry their spacing on opposite edges: the household card owns
// its gap as marginTop (gap-before, this value) and no
// marginBottom, while a single-person card owns its gap as
// marginBottom (styles.singlePersonCard) and no marginTop. RN
// margins never collapse, so the card-to-card gap is
// prev.marginBottom + next.marginTop — household→household 9,
// single→single 8, but household→single 0: at the seam neither
// side owned the gap and the first single tucked flush against
// the last household (his Oct 28 report: Madrid Family → Eva
// Sandoval, Palacios Family → William Fren). The seam single
// supplies the household's own gap value as its marginTop, so
// the seam gap equals the household-run gap by construction.
// An expanded household needs no seam margin: its unfurl panel
// already trails marginBottom 10.
const ROSTER_HOUSEHOLD_GAP = 9;

type RosterRowShellProps = {
  rowKey: string;
  fingerprint: string;
  renderRow: () => React.ReactNode;
};
const RosterRowShell = memo(
  function RosterRowShell({ renderRow }: RosterRowShellProps) {
    return <>{renderRow()}</>;
  },
  (prev, next) => prev.rowKey === next.rowKey && prev.fingerprint === next.fingerprint,
);

export default function HomeScreen() {
  // v342: the shell's top inset — the fades anchor at the screen's
  // literal top and cover the tray zone (his edge-to-edge ruling).
  const insets = useSafeAreaInsets();
  const verifiedPopPlayer = useAudioPlayer(require("@/assets/verified-pop.wav"));
  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true });
  }, []);
  const playVerifiedPop = () => {
    verifiedPopPlayer.volume = 1;
    verifiedPopPlayer.seekTo(0);
    verifiedPopPlayer.play();
  };
  const router = useRouter();
  const routeParams = useLocalSearchParams<{ editPersonId?: string | string[]; notificationPersonId?: string | string[]; notificationAction?: string | string[]; notificationScheduleAction?: string | string[]; notificationScheduleKind?: string | string[]; notificationScheduleId?: string | string[]; navTab?: string | string[]; bibleTarget?: string | string[]; bibleBook?: string | string[]; bibleChapter?: string | string[]; bibleStories?: string | string[]; bibleOpenNav?: string | string[]; servePersonId?: string | string[]; widgetPrayPersonId?: string | string[]; widgetPrayKind?: string | string[] }>();
  const editPersonIdParam = Array.isArray(routeParams.editPersonId) ? routeParams.editPersonId[0] : routeParams.editPersonId;
  const notificationPersonIdParam = Array.isArray(routeParams.notificationPersonId) ? routeParams.notificationPersonId[0] : routeParams.notificationPersonId;
  // v343: the café board's SERVE lands here (serveRouteForTicket).
  const servePersonIdParam = Array.isArray(routeParams.servePersonId) ? routeParams.servePersonId[0] : routeParams.servePersonId;
  // v436: the home-screen widgets' pray intent (lib/widget-snapshots'
  // widgetPrayUri lands here carrying the person + kind).
  const widgetPrayPersonIdParam = Array.isArray(routeParams.widgetPrayPersonId) ? routeParams.widgetPrayPersonId[0] : routeParams.widgetPrayPersonId;
  const widgetPrayKindParam = Array.isArray(routeParams.widgetPrayKind) ? routeParams.widgetPrayKind[0] : routeParams.widgetPrayKind;
  const notificationActionParam = Array.isArray(routeParams.notificationAction) ? routeParams.notificationAction[0] : routeParams.notificationAction;
  const notificationScheduleActionParam = Array.isArray(routeParams.notificationScheduleAction) ? routeParams.notificationScheduleAction[0] : routeParams.notificationScheduleAction;
  const notificationScheduleKindParam = Array.isArray(routeParams.notificationScheduleKind) ? routeParams.notificationScheduleKind[0] : routeParams.notificationScheduleKind;
  const notificationScheduleIdParam = Array.isArray(routeParams.notificationScheduleId) ? routeParams.notificationScheduleId[0] : routeParams.notificationScheduleId;
  const navTabParam = Array.isArray(routeParams.navTab) ? routeParams.navTab[0] : routeParams.navTab;
  // v265: the Study pane's landing params — an external entry (the
  // legacy Bible route shells, the profile Bible button) names the
  // pane route it wants; lib/bible-pane parses the set.
  const bibleTargetParam = Array.isArray(routeParams.bibleTarget) ? routeParams.bibleTarget[0] : routeParams.bibleTarget;
  const bibleBookParam = Array.isArray(routeParams.bibleBook) ? routeParams.bibleBook[0] : routeParams.bibleBook;
  const bibleChapterParam = Array.isArray(routeParams.bibleChapter) ? routeParams.bibleChapter[0] : routeParams.bibleChapter;
  const bibleStoriesParam = Array.isArray(routeParams.bibleStories) ? routeParams.bibleStories[0] : routeParams.bibleStories;
  const bibleOpenNavParam = Array.isArray(routeParams.bibleOpenNav) ? routeParams.bibleOpenNav[0] : routeParams.bibleOpenNav;
  const handledEditPersonId = useRef<string | null>(null);
  const handledNotificationAction = useRef<string | null>(null);
  // v338: the top fades' scroll links — one offset per shell
  // screen (People / Settings / More), each fed natively by its
  // own scroller (useTopFadeScrollY / topFadeScrollHandler). At
  // rest each sits at 0 and its fade paints nothing at all.
  const peopleFadeScrollY = useTopFadeScrollY();
  const settingsFadeScrollY = useTopFadeScrollY();
  const moreFadeScrollY = useTopFadeScrollY();
  const today = getTodayISOString();
  const todayDate = new Date();
  const todayDayOfWeek = todayDate.getDay();
  const todayDayOfMonth = todayDate.getDate();
  const [expirationRefresh, setExpirationRefresh] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setExpirationRefresh((prev) => prev + 1);
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  const getExpirationTime = (expiresAt: string | undefined) => {
    if (!expiresAt) return null;
    const now = new Date();
    const expiry = new Date(expiresAt);
    const diffMs = expiry.getTime() - now.getTime();
    if (diffMs <= 0) return null;
    const totalHours = Math.ceil(diffMs / (1000 * 60 * 60));
    return `${totalHours}H`;
  };

  const initialState = useMemo(() => getInitialState(), []);
  const [people, setPeople] = useState<Person[]>(() => initialState.people);
  const [journal, setJournal] = useState<PrayerJournalEntry[]>([]);
  const { setColorScheme } = useThemeContext();
  const [showAddPerson, setShowAddPerson] = useState(false);
  // v473: the People FAB's open state (the Circle morph + spring
  // menu — the page's one add door since Nov 8; it replaces the
  // roster head's + and the Family head's New family pill).
  const [peopleFabOpen, setPeopleFabOpen] = useState(false);
  const [editingPersonId, setEditingPersonId] = useState<string | null>(null);
  const [newPersonName, setNewPersonName] = useState("");
  const [newPersonRelationship, setNewPersonRelationship] = useState<RelationshipType>("family" as RelationshipType);
  const [newPersonCustomRelationship, setNewPersonCustomRelationship] = useState("");
  const [newPersonBirthday, setNewPersonBirthday] = useState("");
  const [newPersonPhotoUri, setNewPersonPhotoUri] = useState<string | undefined>(undefined);
  const [newPersonAvatarAsset, setNewPersonAvatarAsset] = useState<string | undefined>(undefined);
  const [showPersonAvatarPicker, setShowPersonAvatarPicker] = useState(false);
  const [showPrayerSession, setShowPrayerSession] = useState(false);
  // v256: a Pray now aimed at one person (the emergency banner's
  // per-page button) starts the session at that person; every other
  // launcher leaves this null and the session order is untouched.
  const [prayerSessionStartId, setPrayerSessionStartId] = useState<string | null>(null);
  // v269 "A Prayer Just for Them" (his pick, Oct 26 11:45): a Pray
  // now on an emergency or praise card opens a FOCUSED session —
  // exactly that person, built from the full people record, even
  // when they were already prayed today (the v256 rotation filtered
  // them out and the session opened on the wrong list, or on the
  // empty "0 people" complete screen when the day was done). The
  // waiting count is the others still waiting at launch — it deals
  // the focused complete screen its Keep praying door.
  const [prayerSessionFocusId, setPrayerSessionFocusId] = useState<string | null>(null);
  const [prayerSessionFocusKind, setPrayerSessionFocusKind] = useState<"emergency" | "praise" | null>(null);
  const [prayerSessionFocusWaiting, setPrayerSessionFocusWaiting] = useState(0);
  // v269: bumped when the session's list is swapped mid-flight
  // (Keep praying out of a focused session) so PrayerSession's
  // reset re-runs over the new list without the session closing.
  const [sessionResetNonce, setSessionResetNonce] = useState(0);
  // v254: the People stage's Material family (seed-derived tokens).
  const pm = usePeopleMaterial();
  // v256: the front door's own family — DERIVED from the live seed
  // × the appearance (derivePeopleFrontDoor; the mockup supplies
  // the structure and the Classic-light instance). The pmf token
  // source is resolved below, once the skin tokens exist.
  const frontDoorFamily = usePeopleFrontDoor();
  // v347: the Journal family's ground, resolved here as well so
  // the shell can hand ScreenContainer the active screen's own
  // ground (see shellGround at the return below). The Journal
  // tab derives the same family from the same palette, so the
  // two always agree.
  const jm = useJournalMaterial();
  // v260: Today's prayer list — collapsed scroll row ⇄ expanded grid.
  const [queueExpanded, setQueueExpanded] = useState(false);
  // v262 "The Tray Learns to Move" (his Oct 26 device verdict on
  // v260/v261, with a screen recording: "There's absolutely no
  // animation for the 'Pray today' tray" — the expand chevron
  // swapped the grid in instantly and the cards below jumped). The
  // tray now MOVES: ONE 320ms timing on PEOPLE_ENTRANCE_EASING (the
  // people-entrance / v261-morph curve), no springs, no bounce. A
  // single progress value drives the whole gesture — the clipping
  // window's height (measured, below), the header chevron's
  // rotation, and the grid faces' staggered fade/rise — so a tap
  // mid-flight simply reverses every part of it from wherever it
  // stands. Reduced motion keeps v260's instant swap, exactly.
  const [queueTrayReducedMotion, setQueueTrayReducedMotion] = useState(false);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => { if (live) setQueueTrayReducedMotion(value); })
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setQueueTrayReducedMotion);
    return () => { live = false; subscription.remove(); };
  }, []);
  const queueTrayProgress = useRef(new Animated.Value(0)).current;
  const queueTrayHeight = useRef(new Animated.Value(0)).current;
  const [queueTrayHeightLocked, setQueueTrayHeightLocked] = useState(false);
  // v267: true while the tray window is mid-flight (see toggleQueueExpanded).
  const [queueTrayRasterize, setQueueTrayRasterize] = useState(false);
  const queueExpandedRef = useRef(false);
  queueExpandedRef.current = queueExpanded;
  const queueTrayRowHeightRef = useRef(0);
  const queueTrayPendingRef = useRef(false);
  const queueTrayAnimatingRef = useRef(false);
  const queueTrayHeightAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const queueTrayProgressAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  // The one toggle behind BOTH the header chevron and the +N tile.
  const toggleQueueExpanded = () => {
    const next = !queueExpandedRef.current;
    if (queueTrayReducedMotion) {
      queueTrayProgress.setValue(next ? 1 : 0);
      setQueueExpanded(next);
      return;
    }
    // Reverse from current: stop any in-flight motion and keep its
    // values — the new timing picks up exactly where things stand.
    queueTrayHeightAnimRef.current?.stop();
    queueTrayProgressAnimRef.current?.stop();
    if (!queueTrayAnimatingRef.current && queueTrayRowHeightRef.current > 0) {
      // From rest: lock the tray window at the row's height BEFORE
      // the content swap commits, so the grid can't flash tall for
      // a frame. (Mid-flight reversals keep the animated height.)
      queueTrayHeight.setValue(queueTrayRowHeightRef.current);
    }
    queueTrayAnimatingRef.current = true;
    setQueueTrayHeightLocked(true);
    // v267: rasterize the tray's clipping window while it moves
    // (released when the height timing finishes, below).
    setQueueTrayRasterize(true);
    queueTrayPendingRef.current = true;
    queueTrayProgressAnimRef.current = Animated.timing(queueTrayProgress, {
      toValue: next ? 1 : 0,
      duration: QUEUE_TRAY_DURATION_MS,
      easing: RnEasing.bezier(...PEOPLE_ENTRANCE_EASING),
      useNativeDriver: false,
    });
    queueTrayProgressAnimRef.current.start();
    setQueueExpanded(next);
  };
  // The tray content reports its natural height from inside the
  // clipping window. At rest this just keeps the row's height
  // fresh; right after a toggle it is the pending animation's
  // target — the timing runs the window from its current height
  // to the content's real height, so the cards below glide in
  // normal page flow, then the window unlocks back to auto.
  const handleQueueTrayContentLayout = (height: number) => {
    if (!queueExpandedRef.current && !queueTrayPendingRef.current) {
      queueTrayRowHeightRef.current = height;
    }
    if (!queueTrayPendingRef.current || height <= 0) return;
    queueTrayPendingRef.current = false;
    queueTrayHeightAnimRef.current = Animated.timing(queueTrayHeight, {
      toValue: height,
      duration: QUEUE_TRAY_DURATION_MS,
      easing: RnEasing.bezier(...PEOPLE_ENTRANCE_EASING),
      useNativeDriver: false,
    });
    queueTrayHeightAnimRef.current.start(({ finished }) => {
      if (finished) {
        queueTrayAnimatingRef.current = false;
        setQueueTrayHeightLocked(false);
        setQueueTrayRasterize(false);
      }
    });
  };
  // v261: the queue card's own ref — the footer's Start praying
  // measures this card in the window and the session's container
  // transform grows out of that rect. The origin is set fresh by
  // every footer launch and cleared when the session closes, so
  // the pill / emergency / bell launches never inherit one.
  const queueCardRef = useRef<View>(null);
  const [sessionMorphOrigin, setSessionMorphOrigin] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  // v261: the completed card's What's Next — settled from the three
  // schedule stores the way the bell settles (mount, foreground,
  // and whenever a session closes and time has moved on).
  const [whatsNext, setWhatsNext] = useState<WhatsNextItem | null>(null);
  useEffect(() => {
    let live = true;
    const settleWhatsNext = async () => {
      try {
        const [eventsRaw, todosRaw, ministriesRaw] = await Promise.all([
          AsyncStorage.getItem(SCHEDULE_EVENTS_KEY),
          AsyncStorage.getItem(SCHEDULE_TODOS_KEY),
          AsyncStorage.getItem(SCHEDULE_MINISTRIES_KEY),
        ]);
        if (!live) return;
        const parseRows = <T,>(raw: string | null): T[] => {
          try {
            const value = raw ? JSON.parse(raw) : [];
            return Array.isArray(value) ? (value as T[]) : [];
          } catch {
            return [];
          }
        };
        setWhatsNext(getWhatsNext(parseRows<ScheduleEvent>(eventsRaw), parseRows<ScheduleTodo>(todosRaw), parseRows<ScheduleMinistry>(ministriesRaw), new Date()));
      } catch {
        // Best-effort: the completed card falls back to its skinny form.
      }
    };
    void settleWhatsNext();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void settleWhatsNext();
    });
    return () => { live = false; subscription.remove(); };
  }, [showPrayerSession]);
  // v254: group builder state (Piece C — a new flow on groupIntoFamily).
  const [showGroupBuilder, setShowGroupBuilder] = useState(false);
  const [builderStep, setBuilderStep] = useState<1 | 2>(1);
  const [builderAnchorId, setBuilderAnchorId] = useState<string | null>(null);
  const [builderName, setBuilderName] = useState("");
  const [builderMemberIds, setBuilderMemberIds] = useState<string[]>([]);
  const [builderRoles, setBuilderRoles] = useState<Record<string, FamilyType | undefined>>({});
  const [builderSearch, setBuilderSearch] = useState("");
  const [newPersonShowInPrayerCheckIns, setNewPersonShowInPrayerCheckIns] = useState(true);
  const [selectedFamilyMemberIds, setSelectedFamilyMemberIds] = useState<string[]>([]);
  const [newPersonFamilyType, setNewPersonFamilyType] = useState<"Spouse" | "Child" | "Other" | undefined>(undefined);
  // v310: the Life Verse draft (drawing frame 3) — a reference
  // only; the text always resolves from the KJV data. A null book
  // means no life verse. lifeVerseVerseCount is the loaded
  // chapter's real verse count once it lands (the FROM/TO
  // pickers' ceiling); 60 stands in while it loads.
  const [newPersonLifeVerseBook, setNewPersonLifeVerseBook] = useState<string | null>(null);
  const [newPersonLifeVerseChapter, setNewPersonLifeVerseChapter] = useState(1);
  const [newPersonLifeVerseStart, setNewPersonLifeVerseStart] = useState(1);
  const [newPersonLifeVerseEnd, setNewPersonLifeVerseEnd] = useState(1);
  const [lifeVersePreviewText, setLifeVersePreviewText] = useState<string | null>(null);
  const [lifeVerseVerseCount, setLifeVerseVerseCount] = useState<number | null>(null);
  const [familyRolesByPersonId, setFamilyRolesByPersonId] = useState<Record<string, FamilyType | undefined>>({});
  const [showCustomRelationshipInput, setShowCustomRelationshipInput] = useState(false);
  const [activeTab, setActiveTab] = useState<AppTab>("people");
  // v204: while the Journal's composer morph is open, its box
  // takes the tab bar's place — the bar hides (opacity + no touch)
  // for exactly that span, on that tab only.
  const [journalComposing, setJournalComposing] = useState(false);
  useEffect(() => {
    if (activeTab !== "journal") setJournalComposing(false);
  }, [activeTab]);
  const tabTransition = useSharedValue(1);
  // ─── v265: Study is a real tab ─────────────────────────────────
  // "bible" is a first-class activeTab value now, and the whole
  // Bible section lives in a pane inside this screen (components/
  // bible-pane.tsx) with its own small route stack — the model in
  // lib/bible-pane.ts. The shell owns the stack; the pane renders
  // it. Once warmed, the pane NEVER unmounts (the other panes keep
  // their lazy mount/unmount; Study is the exception his verdict
  // bought): leaving and returning is a display toggle, so the
  // section's scroll, open book, and open chapter survive tab
  // hops, and no data load ever sits on the switch path again.
  const [bibleStack, setBibleStack] = useState<BiblePaneRoute[]>(() => [BIBLE_PANE_ROOT_ROUTE]);
  const [bibleWarmed, setBibleWarmed] = useState(false);
  const [bibleBookNavNonce, setBibleBookNavNonce] = useState(0);
  // The tab he was on before Study — the Books root's back chevron
  // (pane "exit") returns there, the way popping the old route
  // revealed the shell exactly as he'd left it.
  const lastNonBibleTabRef = useRef<AppTab>("people");
  useEffect(() => {
    if (activeTab !== "bible") lastNonBibleTabRef.current = activeTab;
  }, [activeTab]);
  // Pre-warm: mount the pane once the shell's first render has
  // settled, so even the FIRST Study tap lands on a warm section.
  // The pane mounts hidden (display: none on its wrapper in
  // renderContent) and its data loads run there, off the switch.
  useEffect(() => {
    const task = InteractionManager.runAfterInteractions(() => setBibleWarmed(true));
    return () => task.cancel();
  }, []);
  const bibleNav: BiblePaneNav = {
    openBook: (book) => setBibleStack((s) => biblePanePush(s, { name: "book", book })),
    openChapter: (book, chapter, stories) =>
      setBibleStack((s) => biblePanePush(s, { name: "chapter", book, chapter, ...(stories ? { stories: true } : {}) })),
    openQueue: () => setBibleStack((s) => biblePanePush(s, { name: "queue" })),
    openDownloads: () => setBibleStack((s) => biblePanePush(s, { name: "downloads" })),
    openBooks: () => setBibleStack([BIBLE_PANE_ROOT_ROUTE]),
    replaceChapter: (book, chapter) =>
      setBibleStack((s) => biblePaneReplaceTop(s, { name: "chapter", book, chapter })),
    back: () => setBibleStack((s) => biblePanePop(s)),
    exit: () => setActiveTab(lastNonBibleTabRef.current),
  };
  // An EXTERNAL entry (Schedule's Personal Study card, the legacy
  // route shells' redirects, the profile Bible button): land the
  // pane on the requested route with its natural ancestry under
  // it, warm the pane, and switch to the Study tab.
  const openBibleRequest = useCallback((route: BiblePaneRoute) => {
    setBibleStack(biblePaneStackForRequest(route));
    if (route.name === "books" && route.openBookNav) {
      setBibleBookNavNonce((n) => n + 1);
    }
    setBibleWarmed(true);
    setActiveTab("bible");
  }, []);
  // Preserve Schedule UI state across lazy tab mounts.
  const [scheduleSelectedDate, setScheduleSelectedDate] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });
  const scheduleScrollY = useRef(0);
  // M3 dialog state for Danger Zone confirmations.
  // v315: the old dangerDialog state is retired — the Warning door's
  // two-step confirm (dangerArmed) replaced the three dialogs.

  const [showWorshipAlbumForm, setShowWorshipAlbumForm] = useState(false);
  const [showStampCollection, setShowStampCollection] = useState(false);
  const [achievementState, setAchievementState] = useState<AchievementState>(DEFAULT_ACHIEVEMENT_STATE);
  const [xpState, setXpState] = useState<XpState>(DEFAULT_XP_STATE);
  const [levelUpNumber, setLevelUpNumber] = useState<number | null>(null);

  // Handle back gesture/button: go to People tab if on another tab.
  // v215 (his report, Oct 23): this handler used to be registered
  // unconditionally — and this screen STAYS MOUNTED under every
  // pushed root-stack screen (chapter page, profile, hometown…),
  // so the first swipe on those screens silently flipped the hidden
  // tab here to People, and the second swipe popped the screen onto
  // People instead of where he came from. It is now registered ONLY
  // while this screen is the focused route: under a pushed screen
  // it does not exist, and back belongs to that screen alone (the
  // chapter page's own bubble handler, v214, included). While
  // focused, the chain runs: Modal dismissal (native, automatic) →
  // Journal composer (its own handler in prayer-journal-tab, which
  // registers later and so fires first) → People → Android default.
  const tabsFocused = useIsFocused();
  useEffect(() => {
    if (!tabsFocused) return;
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      // v265: inside Study, hardware back pops the PANE first —
      // the in-section back the chevrons take — and only at the
      // pane root does it fall through to the tab rule below.
      if (activeTab === 'bible' && bibleStack.length > 1) {
        setBibleStack((s) => biblePanePop(s));
        return true;
      }
      if (activeTab !== 'people' && activeTab !== 'home') {
        setActiveTab('people');
        return true; // Prevent default (exit app)
      }
      return false; // Let default behavior happen (exit app from People tab)
    });
    return () => backHandler.remove();
  }, [tabsFocused, activeTab, bibleStack]);
  const [hasHydratedPeople, setHasHydratedPeople] = useState(false);
  const [streakRecord, setStreakRecord] = useState<PrayerStreakRecord>({ streak: 0, lastCompletedDate: null });
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [profile, setProfile] = useState<PersonalProfile>(DEFAULT_PROFILE);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [isEditingStatusInline, setIsEditingStatusInline] = useState(false);
  const [draftStatusText, setDraftStatusText] = useState("");
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [fasts, setFasts] = useState<PersonalFast[]>([]);
  // v436: the home-screen widgets mirror this screen's live state —
  // whenever people/fasts settle after hydration, push fresh
  // snapshots built from them (lib/widget-push dedupes identical
  // sets, so unrelated re-renders don't churn the home screen).
  useEffect(() => {
    if (!hasHydratedPeople) return;
    void refreshAndPushWidgets({ people, fasts });
  }, [fasts, hasHydratedPeople, people]);
  useEffect(() => {
    if (!hasHydratedPeople) return;
    let active = true;
    Promise.all([loadAchievementState(), AsyncStorage.getItem("WORSHIP_ALBUMS_KEY"), AsyncStorage.getItem(SCHEDULE_EVENTS_KEY), AsyncStorage.getItem(SCHEDULE_TODOS_KEY), AsyncStorage.getItem(SCHEDULE_MINISTRIES_KEY)]).then(async ([storedState, albumsRaw, eventsRaw, todosRaw, ministriesRaw]) => {
      let savedAlbumCount = 0;
      try { savedAlbumCount = albumsRaw ? (JSON.parse(albumsRaw) as Array<{ isSaved?: boolean }>).filter((album) => album.isSaved).length : 0; } catch { savedAlbumCount = 0; }
      const personalTodos = people.flatMap((person) => person.personalTodos || []);
      const parseList = (raw: string | null) => { try { return raw ? JSON.parse(raw) as Array<{ tag?: string }> : []; } catch { return []; } };
      const scheduledItems = [...parseList(eventsRaw), ...parseList(todosRaw), ...parseList(ministriesRaw)];
      const result = await unlockQualifiedAchievements(storedState, qualifyAchievements({
        todos: [...scheduledItems, ...personalTodos.map(() => ({ tag: "personal" }))],
        savedAlbumCount,
        streak: streakRecord.streak,
        fasts,
        tags: [...scheduledItems.map((item) => item.tag).filter((tag): tag is string => Boolean(tag)), ...(personalTodos.length ? ["personal"] : [])],
      }));
      if (!active) return;
      setAchievementState(result.state);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [fasts, hasHydratedPeople, people, streakRecord.streak]);
  const [showThemeSheet, setShowThemeSheet] = useState(false);
  const [showSkinSheet, setShowSkinSheet] = useState(false);
  const [showAppIconSheet, setShowAppIconSheet] = useState(false);
  // v315: the rebuilt Settings page's in-place expansions — the
  // palette wall inside its row, the Drive expander, the Warning
  // door, and the one destructive action currently armed for its
  // second confirming tap.
  const [settingsColorExpanded, setSettingsColorExpanded] = useState(false);
  const [driveExpanded, setDriveExpanded] = useState(false);
  const [warningExpanded, setWarningExpanded] = useState(false);
  const [dangerArmed, setDangerArmed] = useState<"reset" | "notifications" | "clear" | null>(null);
  // v315: the real last-export stamp (LAST_EXPORT_STORAGE_KEY) — null
  // until the first export this build records.
  const [lastExportAt, setLastExportAt] = useState<string | null>(null);
  useEffect(() => {
    AsyncStorage.getItem(LAST_EXPORT_STORAGE_KEY).then(setLastExportAt).catch(() => undefined);
  }, []);
  // v408: the nightly auto-export record — the DATA & BACKUP switch
  // reads it, and it is the same record the background task writes
  // (lib/bible-v205/auto-export.ts), so the row can show his switch
  // and the last night's truth from one small store.
  const [autoExportRecord, setAutoExportRecord] = useState<AutoExportRecord | null>(null);
  useEffect(() => {
    loadAutoExportRecord().then(setAutoExportRecord).catch(() => undefined);
  }, []);
  // v315: the update check's honest state — "current"/"available" are
  // only ever set from a real release comparison; anything else is
  // idle, checking, unknown (fetched but uncomparable), or failed.
  const [updateCheck, setUpdateCheck] = useState<
    | { status: "idle" }
    | { status: "checking" }
    | { status: "current"; latestBuild: number }
    | { status: "available"; latestBuild: number; latestTag: string }
    | { status: "unknown"; latestBuild: number }
    | { status: "failed" }
  >({ status: "idle" });
  const [selectedAppIconId, setSelectedAppIconId] = useState("original");
  const [iconSwitchError, setIconSwitchError] = useState<string | null>(null);
  const [iconToast, setIconToast] = useState<string | null>(null);
  const iconToastOpacity = useRef(new Animated.Value(0)).current;

  // Load the persisted app icon choice on mount. The launcher is the
  // source of truth: if a past switch was saved but never actually
  // applied (the v162 crash), adopt the icon the phone really shows and
  // persist that, so the picker never claims a change that didn't happen.
  useEffect(() => {
    let active = true;
    (async () => {
      const stored = await loadSelectedAppIconId().catch(() => "original");
      if (!active) return;
      let effective = stored;
      if (isAppIconSwitchingAvailable()) {
        const native = await getNativeAppIcon().catch(() => stored);
        if (!active) return;
        if (native !== stored) {
          effective = native;
          await saveSelectedAppIconId(native).catch(() => undefined);
        }
      }
      if (active) setSelectedAppIconId(effective);
    })();
    return () => { active = false; };
  }, []);

  // Brief fade toast for app icon changes (opacity only, no bounce).
  const showIconToast = useCallback((message: string) => {
    setIconToast(message);
    Animated.timing(iconToastOpacity, { toValue: 1, duration: 200, useNativeDriver: true }).start(() => {
      setTimeout(() => {
        Animated.timing(iconToastOpacity, { toValue: 0, duration: 300, useNativeDriver: true }).start(() => {
          setIconToast(null);
        });
      }, 2200);
    });
  }, [iconToastOpacity]);
  // v223: the same quiet fade for Drive checks — a notice, never a
  // blocking alert on launch.
  const [driveToast, setDriveToast] = useState<string | null>(null);
  const driveToastOpacity = useRef(new Animated.Value(0)).current;
  const showDriveToast = useCallback((message: string) => {
    setDriveToast(message);
    Animated.timing(driveToastOpacity, { toValue: 1, duration: 200, useNativeDriver: true }).start(() => {
      setTimeout(() => {
        Animated.timing(driveToastOpacity, { toValue: 0, duration: 300, useNativeDriver: true }).start(() => {
          setDriveToast(null);
        });
      }, 2600);
    });
  }, [driveToastOpacity]);
  const [showProfileEditor, setShowProfileEditor] = useState(false);
  const [draftProfileName, setDraftProfileName] = useState(DEFAULT_PROFILE.name);
  const [draftProfilePhotoUri, setDraftProfilePhotoUri] = useState<string | undefined>(undefined);
  const [draftProfileAvatarAsset, setDraftProfileAvatarAsset] = useState<string | undefined>(undefined);
  const [showProfileAvatarPicker, setShowProfileAvatarPicker] = useState(false);
  const [profilePickerInitialTab, setProfilePickerInitialTab] = useState<"90s" | "Shiny" | "Books">("90s");
  const [showFastCreator, setShowFastCreator] = useState(false);
  const [draftFastName, setDraftFastName] = useState("");
  const [draftFastStartDate, setDraftFastStartDate] = useState(formatIsoToMmDdYyyy(today));
  const [draftFastDuration, setDraftFastDuration] = useState<number>(40);
  const [draftFastType, setDraftFastType] = useState<FastType>("Health");
  const [draftFastFocusInput, setDraftFastFocusInput] = useState("");
  const [expandedTodoStack, setExpandedTodoStack] = useState(false);
  const [draftFastFocusItems, setDraftFastFocusItems] = useState<string[]>([]);
  const todoStackScale = useSharedValue(0);

  // Animate todo stack expansion
  useEffect(() => {
    todoStackScale.value = withSpring(expandedTodoStack ? 1 : 0, {
      damping: 8,
      mass: 1,
      overshootClamping: false,
    });
  }, [expandedTodoStack, todoStackScale]);

  const todoStackAnimatedStyle = useAnimatedStyle(() => ({
    opacity: todoStackScale.value,
    transform: [{ scale: todoStackScale.value }],
  }));
  const [showFastEditor, setShowFastEditor] = useState(false);
  const [editingFastId, setEditingFastId] = useState<string | null>(null);
  const [pendingPrayerIds, setPendingPrayerIds] = useState<string[]>([]);
  const [pendingFastAction, setPendingFastAction] = useState<{ action: 'completed' | 'missed'; timestamp: number } | null>(null);
  const [draggedPersonId, setDraggedPersonId] = useState<string | null>(null);
  const [emergencyCountdowns, setEmergencyCountdowns] = useState<Record<string, number>>({});
  // Tracks the native emergency pill: last posted key + last progress update.
  const emergencyPillRef = useRef<{ key: string | null; lastUpdate: number }>({ key: null, lastUpdate: 0 });
  // v309: mirrors the "Emergency & praise notifications" setting into the
  // 1Hz pill interval (whose deps are just [people]) so flipping the
  // toggle stops the pill on the next tick, and the toggle-off effect
  // below stops it immediately.
  const emergencyPraiseEnabledRef = useRef(true);
  const [praiseCountdowns, setPraiseCountdowns] = useState<Record<string, number>>({});
  // v494: the praise unit's rotating seat — which extra praise the
  // small box under the hero is showing. Advances on a plain 4s
  // interval while the People door is focused and motion is
  // allowed (the carousel helpers' gate, reused); reduced motion
  // parks it on the first extra (the dots still advance it by
  // tap). The seat is clamped at render, so a shrinking praise set
  // can never park it past the end.
  // v498: the praise unit's composition (hero + rotating box) is
  // the pure model in lib/praise-unit.ts — on a person's birthday
  // it seats a VIRTUAL birthday praise in the hero (date-derived,
  // never stored); ordinary days are exactly the standing order.
  // The rotation count is the model's box, so on a birthday day
  // the box (manual praises + any further birthday people) rotates
  // like any other set of extras.
  const praiseUnitModel = useMemo(() => buildPraiseUnit(people, today), [people, today]);
  const [praiseHeroHeight, setPraiseHeroHeight] = useState(0);
  const [praiseRotateIndex, setPraiseRotateIndex] = useState(0);
  const [praiseRotateReducedMotion, setPraiseRotateReducedMotion] = useState(false);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => { if (live) setPraiseRotateReducedMotion(value); })
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setPraiseRotateReducedMotion);
    return () => { live = false; subscription.remove(); };
  }, []);
  const praiseExtraCount = praiseUnitModel.box.length;
  const peopleDoorFocused = activeTab === "people" || activeTab === "home";
  useEffect(() => {
    if (!shouldAutoAdvance({ count: praiseExtraCount, focused: peopleDoorFocused, reducedMotion: praiseRotateReducedMotion })) return;
    const timer = setInterval(() => {
      setPraiseRotateIndex((current) => nextPageIndex(current, praiseExtraCount));
    }, PRAISE_ROTATE_MS);
    return () => clearInterval(timer);
  }, [praiseExtraCount, peopleDoorFocused, praiseRotateReducedMotion]);
  const [expandedFamilyId, setExpandedFamilyId] = useState<string | null>(null);

  // Card color fill: the accent pours in from the bottom as the group closes,
  // and drains back down as it opens. Only the active card renders the overlay.
  const cardFillProgress = useSharedValue(1);
  // v267: the fill rides the family's one interactive clock (320ms,
  // Material standard easing), where it used to run 380ms out-quad
  // on its own. v367: this header fill is not a panel animation;
  // the member panel itself now mounts and unmounts instantly.
  const fillEasing = Easing.bezier(0.2, 0, 0, 1);

  // v367: toggle a family group by changing only its expanded
  // identity. Opening mounts the member panel in the same render;
  // closing unmounts it in the same render. There is no closing
  // state, completion callback, or timeout.
  const toggleFamilyExpanded = (familyId: string) => {
    if (expandedFamilyId === familyId) {
      setExpandedFamilyId(null);
      cardFillProgress.value = withTiming(1, { duration: QUEUE_TRAY_DURATION_MS, easing: fillEasing });
    } else {
      setExpandedFamilyId(familyId);
      cardFillProgress.value = 1;
      cardFillProgress.value = withTiming(0, { duration: QUEUE_TRAY_DURATION_MS, easing: fillEasing });
    }
  };

  const [familyActionMembers, setFamilyActionMembers] = useState<Person[] | null>(null);
  const [expandedPersonId, setExpandedPersonId] = useState<string | null>(null);
  const [avatarComposer, setAvatarComposer] = useState<{ personId: string; kind: "praise" | "emergency" } | null>(null);
  const [avatarComposerText, setAvatarComposerText] = useState("");
  const [scheduleTodos, setScheduleTodos] = useState<any[]>([]);
  const [reachedStamps, setReachedStamps] = useState<ReachedStamp[]>([]);
  // v558: the study store's read track, held the way the stamps
  // are held — hydrated with the rest, re-read from storage on
  // focus — so the Journal's read reconcile below works over the
  // record, exactly as the reached reconcile works over stamps.
  const [studyReads, setStudyReads] = useState<Record<string, string>>({});
  const [reachedStampEditor, setReachedStampEditor] = useState<{ personId: string; personName: string; date: string; stampId?: string } | null>(null);
  const [reachedStampNote, setReachedStampNote] = useState("");

  const undoTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const pendingPrayerPositions = useRef<Record<string, XpGainPosition | undefined>>({});
  const fastAvatarPulse = useRef(new Animated.Value(1)).current;
  const xpShimmer = useRef(new Animated.Value(0)).current;
  const { colorScheme, setAccentTheme, setSkinTheme, setAppearance, setTextSize } = useThemeContext();

  const awardExperience = useCallback(async (action: XpAction, idempotencyKey: string, position?: XpGainPosition) => {
    try {
      const result = await awardXP(action, idempotencyKey, position);
      if (!result.awarded) return;
      setXpState(result.state);
      if (result.levelUp) setLevelUpNumber(result.state.level);
    } catch {
      // XP is additive and must never interrupt the action that earned it.
    }
  }, []);
  const awardBonusXP = useCallback(async (points: number, idempotencyKey: string, position?: XpGainPosition) => {
    try {
      const result = await awardCustomXP(points, idempotencyKey, position);
      if (!result.awarded) return;
      setXpState(result.state);
      if (result.levelUp) setLevelUpNumber(result.state.level);
    } catch {
      // Bonus XP must never interrupt the action that earned it.
    }
  }, []);
  const revokeExperience = useCallback(async (action: XpAction, idempotencyKey: string, position?: XpGainPosition) => {
    try {
      const result = await revokeXP(action, idempotencyKey, position);
      if (result.awarded) setXpState(result.state);
    } catch {
      // Cosmetic reversal feedback must never block the underlying action.
    }
  }, []);

  const loseHeartExperience = useCallback(async (idempotencyKey: string, position?: XpGainPosition) => {
    try {
      const result = await loseHeart(idempotencyKey, today, position);
      setXpState(result.state);
    } catch {
      // Heart loss is cosmetic and must never interrupt the action.
    }
  }, [today]);
  const restoreHeartExperience = useCallback(async (idempotencyKey: string, position?: XpGainPosition) => {
    try {
      const result = await restoreHeart(idempotencyKey, today, position);
      setXpState(result.state);
    } catch {
      // Heart restore is cosmetic and must never interrupt the action.
    }
  }, [today]);
  useEffect(() => {
    if (!hasHydratedPeople) return;
    loadXPState(today).then(setXpState).catch(() => undefined);
  }, [hasHydratedPeople, today]);

  useEffect(() => {
    if (hasHydratedPeople) setAccentTheme(settings.colorTheme);
  }, [hasHydratedPeople, setAccentTheme, settings.colorTheme]);

  useEffect(() => {
    if (hasHydratedPeople) setSkinTheme(settings.skinTheme);
  }, [hasHydratedPeople, setSkinTheme, settings.skinTheme]);

  // v315: appearance mirrors into the provider the same way accent
  // and skin do; the provider also reads it straight from the blob
  // at launch, so the two never disagree for long.
  useEffect(() => {
    if (hasHydratedPeople) setAppearance(settings.appearance);
  }, [hasHydratedPeople, setAppearance, settings.appearance]);

  // v316: text size mirrors the same way. The provider pushes
  // the factor into the text-scale store, and every Text in the
  // app re-renders at the new size live.
  useEffect(() => {
    if (hasHydratedPeople) setTextSize(settings.textSize);
  }, [hasHydratedPeople, setTextSize, settings.textSize]);

  useEffect(() => {
    let isMounted = true;

    Promise.all([AsyncStorage.getItem(PEOPLE_STORAGE_KEY), AsyncStorage.getItem(PRAYER_STREAK_STORAGE_KEY), AsyncStorage.getItem(APP_SETTINGS_STORAGE_KEY), AsyncStorage.getItem(PROFILE_STORAGE_KEY), AsyncStorage.getItem(FASTS_STORAGE_KEY), AsyncStorage.getItem(SCHEDULE_TODOS_KEY), AsyncStorage.getItem(JOURNAL_STORAGE_KEY), AsyncStorage.getItem(REACHED_STAMPS_STORAGE_KEY), AsyncStorage.getItem(STUDY_KEY)])
      .then(([storedPeople, storedStreak, storedSettings, storedProfile, storedFasts, storedScheduleTodos, storedJournal, storedReachedStamps, storedStudy]) => {
        if (!isMounted) return;
        if (storedPeople) {
          const parsedPeople = JSON.parse(storedPeople) as Person[];
          setPeople(Array.isArray(parsedPeople) ? resetDailyPrayerCompletionsIfNeeded(normalizePeopleForStorage(parsedPeople), today) : []);
        } else {
          setPeople(resetDailyPrayerCompletionsIfNeeded(initialState.people, today));
        }
        setStreakRecord(parseStoredStreak(storedStreak));
        setSettings(parseStoredSettings(storedSettings));
        setProfile(parseStoredProfile(storedProfile));
        if (storedFasts) {
          // v326: heal-and-persist, same as Profile's load — when
          // normalization repairs a stored record, the healed array
          // is written back once so no reader of the key keeps the
          // malformed value.
          const stored = parseStoredFasts(storedFasts);
          setFasts(stored.fasts);
          if (stored.healedJson) {
            AsyncStorage.setItem(FASTS_STORAGE_KEY, stored.healedJson).catch(() => undefined);
          }
        }
        if (storedScheduleTodos) setScheduleTodos(JSON.parse(storedScheduleTodos));
        if (storedJournal) setJournal(normalizePrayerJournalEntries(JSON.parse(storedJournal)));
        if (storedReachedStamps) setReachedStamps(normalizeReachedStamps(JSON.parse(storedReachedStamps)));
        if (storedStudy) setStudyReads(normalizeReads((JSON.parse(storedStudy) as { reads?: unknown } | null)?.reads));
      })
      .catch(() => {
        if (isMounted) setPeople(resetDailyPrayerCompletionsIfNeeded(initialState.people, today));
      })
      .finally(() => {
        if (isMounted) setHasHydratedPeople(true);
      });

    return () => {
      isMounted = false;
    };
  }, [initialState.people, today]);

  // Auto-clear expired status
  useEffect(() => {
    if (profile.statusExpiresAt) {
      const expiry = new Date(profile.statusExpiresAt);
      const now = new Date();
      if (expiry <= now) {
        setProfile((prev) => ({ ...prev, statusText: "", statusHighlight: "", statusExpiresAt: undefined, statusColor: undefined }));
      }
    }
  }, [expirationRefresh, profile.statusExpiresAt]);

  useFocusEffect(
    useCallback(() => {
      if (!hasHydratedPeople) return undefined;
      let isActive = true;
      Promise.all([AsyncStorage.getItem(PEOPLE_STORAGE_KEY), AsyncStorage.getItem(FASTS_STORAGE_KEY), AsyncStorage.getItem(PROFILE_STORAGE_KEY)])
        .then(([storedPeople, storedFasts, storedProfile]) => {
          if (!isActive) return;
          if (storedPeople) {
            const parsedPeople = JSON.parse(storedPeople) as Person[];
            if (Array.isArray(parsedPeople)) {
              // v284: expired emergency items are NO LONGER swept
              // away on this reload — a lapsed emergency/praise is
              // derived from its stored stamp (getLapsedTimedPrayers)
              // and waits on People for his Renew or Delete. Deleting
              // the record here would destroy the very thing the
              // skinny card shows.
              setPeople(resetDailyPrayerCompletionsIfNeeded(normalizePeopleForStorage(parsedPeople), today));
            }
          }
          if (storedFasts) {
            // v326: heal-and-persist, same as the hydration load
            // above and Profile's load.
            const stored = parseStoredFasts(storedFasts);
            setFasts(stored.fasts);
            if (stored.healedJson) {
              AsyncStorage.setItem(FASTS_STORAGE_KEY, stored.healedJson).catch(() => undefined);
            }
          }
          if (storedProfile) {
            setProfile(parseStoredProfile(storedProfile));
          }
        })
        .catch(() => undefined);
      loadXPState().then(setXpState).catch(() => undefined);
      return () => {
        isActive = false;
      };
    }, [hasHydratedPeople, today]),
  );

  useFocusEffect(
    useCallback(() => {
      AsyncStorage.getItem(REACHED_STAMPS_STORAGE_KEY)
        .then((stored) => {
          if (stored) setReachedStamps(normalizeReachedStamps(JSON.parse(stored)));
        })
        .catch(() => undefined);
    }, []),
  );

  // v558: the read track's focus re-read, the stamps' twin — the
  // read doors (book page, chapter page) write the study store
  // from their own screens, so the shell's copy converges here.
  useFocusEffect(
    useCallback(() => {
      AsyncStorage.getItem(STUDY_KEY)
        .then((stored) => {
          if (stored) setStudyReads(normalizeReads((JSON.parse(stored) as { reads?: unknown } | null)?.reads));
        })
        .catch(() => undefined);
    }, []),
  );

  useEffect(() => {
    if (!hasHydratedPeople) return;
    AsyncStorage.setItem(PEOPLE_STORAGE_KEY, JSON.stringify(people)).catch(() => undefined);
  }, [hasHydratedPeople, people]);

  useEffect(() => {
    if (!hasHydratedPeople) return;
    AsyncStorage.setItem(REACHED_STAMPS_STORAGE_KEY, JSON.stringify(reachedStamps)).catch(() => undefined);
  }, [hasHydratedPeople, reachedStamps]);

  useEffect(() => {
    if (!hasHydratedPeople) return;
    AsyncStorage.setItem(JOURNAL_STORAGE_KEY, JSON.stringify(journal)).catch(() => undefined);
  }, [hasHydratedPeople, journal]);

  useEffect(() => {
    if (!hasHydratedPeople) return;
    AsyncStorage.setItem(PRAYER_STREAK_STORAGE_KEY, JSON.stringify(streakRecord)).catch(() => undefined);
  }, [hasHydratedPeople, streakRecord]);

  useEffect(() => {
    if (!hasHydratedPeople) return;
    AsyncStorage.setItem(APP_SETTINGS_STORAGE_KEY, JSON.stringify(settings)).catch(() => undefined);
  }, [hasHydratedPeople, settings]);



  useEffect(() => {
    if (!hasHydratedPeople) return;
    AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile)).catch(() => undefined);
  }, [hasHydratedPeople, profile]);

  useEffect(() => {
    if (!hasHydratedPeople) return;
    AsyncStorage.setItem(FASTS_STORAGE_KEY, JSON.stringify(fasts)).catch(() => undefined);
  }, [fasts, hasHydratedPeople]);

  useEffect(() => {
    const timers = undoTimers.current;
    return () => {
      Object.values(timers).forEach(clearTimeout);
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      const newEmergencyCountdowns: Record<string, number> = {};
      const newPraiseCountdowns: Record<string, number> = {};
      people.forEach((person) => {
        person.prayerItems.forEach((item) => {
          if (item.isEmergency && item.emergencyExpiresAt) {
            const remaining = getEmergencyPrayerTimeRemaining(item.emergencyExpiresAt);
            if (remaining > 0) {
              newEmergencyCountdowns[item.id] = remaining;
            }
          }
        });
        // Track person-level praise countdown
        if (person.isPraised && person.praiseExpiresAt) {
          const remaining = new Date(person.praiseExpiresAt).getTime() - new Date().getTime();
          if (remaining > 0) {
            newPraiseCountdowns[person.id] = remaining;
          }
        }
      });
      setEmergencyCountdowns(newEmergencyCountdowns);
      setPraiseCountdowns(newPraiseCountdowns);

      // Sync the native emergency live pill (progress bar + countdown + actions).
      // Show the first active emergency; refresh progress at most every 30s.
      // v329: the pill's candidates are the NOTIFIABLE emergencies —
      // a person he muted never raises the pill (their in-app
      // emergency is untouched; every other surface still reads the
      // unfiltered list). The master toggle below still gates all.
      try {
        if (isNativePrayerTimerAvailable()) {
          const active = getNotifiableActiveEmergencyPrayers(people);
          const pill = emergencyPillRef.current;
          if (!emergencyPraiseEnabledRef.current) {
            // v309: "Emergency & praise notifications" is off — the
            // timer pill is the only emergency notification, so off
            // means the pill comes down and stays down.
            if (pill.key !== null) {
              stopEmergencyNotification();
              pill.key = null;
            }
          } else if (active.length === 0) {
            if (pill.key !== null) {
              stopEmergencyNotification();
              pill.key = null;
            }
          } else {
            const { person, item } = active[0];
            const key = `${person.id}:${item.id}`;
            const remaining = getEmergencyPrayerTimeRemaining(item.emergencyExpiresAt);
            const total = 24 * 60 * 60 * 1000;
            const now = Date.now();
            if (pill.key !== key) {
              startEmergencyNotification(person.name, remaining, total);
              pill.key = key;
              pill.lastUpdate = now;
            } else if (now - pill.lastUpdate > 30000 && remaining > 0) {
              updateEmergencyNotification(person.name, remaining, total);
              pill.lastUpdate = now;
            }
          }
        }
      } catch {
        // Best-effort
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [people]);

  const colors = useColors();
  const { tokens: skinTokens, motion: skinMotion } = useSkin();
  // The surface kit gates on ANY material skin (Paper or 8-bit);
  // skin-specific art branches read the tokens' own flags.
  const isSkinned = skinTokens.isPaper || skinTokens.isEightBit;
  // v267: the stylesheet was rebuilt from scratch on EVERY render
  // of this screen — including the 1Hz countdown tick and every
  // household toggle. It depends only on the theme inputs; memoize.
  const styles = useMemo(() => createStyles(colors, skinTokens), [colors, skinTokens]);
  // v256: pmf — the token source for the People page's front door,
  // roster, app-bar bell, and (under Classic) the tab bar. Under
  // the Classic skin it is the DERIVED front-door family (seed ×
  // light/dark — the mockup's hexes are its Classic-light instance
  // at the violet seed, never a pin); under the material skins it
  // falls back to pm, so their pages keep their own dress while the
  // front door's STRUCTURE (no story bar, the queue, the stacked
  // slip rows, full-text lines) is shared by every skin.
  const isClassicSkin = skinTokens.id === "classic";
  const pmf: PeopleFrontDoorFamily = isClassicSkin
    ? frontDoorFamily
    : { ...pm, washSub: pm.inkSoft, queueTeal: pm.tealDeep, navGround: pm.card, navInk: pm.inkSoft, navActiveInk: pm.deep, navInd: pm.wash2, navTick: pm.seed, container: pm.wash };
  // v332: the Pray Today pill's Classic seat derives from the bar's
  // occupied height, like the sibling seats (schedule FAB, journal
  // FAB). Its hardcoded 103 predates v306, which raised the Classic
  // bar by the safe-area inset — on gesture-nav devices the bar's
  // top edge now rides above 103 and the pill overlapped it.
  const tabBarOccupied = useTabBarOccupiedHeight();

  // Emergency notification "Dismiss" button: clear the active emergency prayer.
  // Uses a ref so the listener always sees the latest people list.
  const peopleRef = useRef(people);
  peopleRef.current = people;
  emergencyPraiseEnabledRef.current = settings.emergencyPraiseNotificationsEnabled;
  const setPeopleRef = useRef(setPeople);
  setPeopleRef.current = setPeople;
  useEffect(() => {
    if (!isNativePrayerTimerAvailable()) return;
    // Clean up if the app was launched from Dismiss while JS was dead.
    if (consumePendingEmergencyDismiss()) {
      stopEmergencyNotification();
    }
    const sub = addEmergencyDismissListener(() => {
      const current = peopleRef.current;
      // v329: Dismiss answers the pill, and the pill only ever shows
      // a notifiable emergency — clear the one it is showing.
      const active = getNotifiableActiveEmergencyPrayers(current);
      if (active.length === 0) {
        stopEmergencyNotification();
        return;
      }
      const { person, item } = active[0];
      setPeopleRef.current((prev: Person[]) =>
        prev.map((p) => (p.id === person.id ? clearEmergencyPrayerItem(p, item.id) : p))
      );
      stopEmergencyNotification();
      emergencyPillRef.current.key = null;
    });
    return () => sub?.remove();
  }, []);
  const xpProgress = useMemo(() => getXPProgress(xpState), [xpState]);
  const levelBadgeFrame = useMemo(() => getXPLevelBadgeFrame(xpProgress.level), [xpProgress.level]);
  const levelBadgeFrameColor = levelBadgeFrame === "ornate" || levelBadgeFrame === "radiant" ? "#D4A72C" : colors.primary;

  useEffect(() => {
    const animation = Animated.loop(Animated.timing(xpShimmer, { toValue: 1, duration: 1800, useNativeDriver: true }));
    animation.start();
    return () => animation.stop();
  }, [xpShimmer]);
  const prayTodayList = useMemo(() => getPrayTodayList(people, todayDayOfWeek, todayDayOfMonth), [people, todayDayOfMonth, todayDayOfWeek]);
  // v284: the lapsed timed prayers (emergency/praise past their 24
  // hours), derived from the stored stamps — these wait on the front
  // door as skinny Renew/Delete cards until he acts.
  const lapsedTimedPrayers = useMemo(() => getLapsedTimedPrayers(people), [people]);
  const personalContacts = useMemo(() => getPersonalContacts(people), [people]);
  const visiblePrayTodayList = useMemo(
    () => sortPrayTodayListByPriority(
      prayTodayList.filter((person) => shouldKeepVisibleInPrayToday(person, today, pendingPrayerIds.includes(person.id))),
      new Date(),
    ),
    [pendingPrayerIds, prayTodayList, today],
  );
  // People who still need prayer (not completed, not pending) — drives Prayer Time button + session
  const prayablePrayTodayList = useMemo(
    () => visiblePrayTodayList.filter((person) => !hasPersonCompletedPrayerToday(person, today) && !pendingPrayerIds.includes(person.id)),
    [visiblePrayTodayList, pendingPrayerIds, today],
  );
  // v256: the session's list — the prayable list rotated to start at
  // prayerSessionStartId when a per-person Pray now set one (and that
  // person is still waiting); otherwise the list exactly as it was.
  // v269: a FOCUSED launch stands in front of the rotation — the
  // session is exactly the one person, read from the full people
  // record so an already-prayed person is still prayable here.
  const sessionPeople = useMemo(() => {
    if (prayerSessionFocusId) {
      const focused = people.find((person) => person.id === prayerSessionFocusId);
      if (focused) return [focused];
    }
    if (!prayerSessionStartId) return prayablePrayTodayList;
    const at = prayablePrayTodayList.findIndex((person) => person.id === prayerSessionStartId);
    if (at <= 0) return prayablePrayTodayList;
    return [...prayablePrayTodayList.slice(at), ...prayablePrayTodayList.slice(0, at)];
  }, [people, prayerSessionFocusId, prayablePrayTodayList, prayerSessionStartId]);
  // The reach-out card's due set — the bell lib's reach entries
  // (a real last-reached date, 14+ days old; never-reached is never
  // due), ordered most overdue first by lib/reach-out. v412: the
  // card seats ONE person (the most overdue) however many are due;
  // the rest wait on the Due page. (The Daily Summary's Reach area
  // keeps its own rotation; that is a different surface.)
  const reachEntries = useMemo(() => getDueReachOut(people, new Date()), [people]);
  // v339: the queue bar's v255 shine loop is retired — the bar
  // wears the wavy fill now, and its only motion is the sweep when
  // the prayed share changes (his Oct 29 ruling).

  const duePersonalTodos = useMemo(() => {
    // Only show personal to-dos after all prayer requests are completed
    if (visiblePrayTodayList.length > 0) {
      return []; // Don't show to-dos until prayers are done
    }
    const todos: Array<{ contact: Person; todo: any }> = [];
    personalContacts.forEach((contact) => {
      const dueTodos = getDuePersonalTodos(contact);
      dueTodos.forEach((todo) => {
        todos.push({ contact, todo });
      });
    });
    return todos;
  }, [personalContacts, visiblePrayTodayList]);

  // Get next personal to-do (even if not due yet) to show in speech bubble
  const nextPersonalTodo = useMemo(() => {
    if (visiblePrayTodayList.length > 0) {
      return null; // Don't show to-dos until prayers are done
    }
    // If there are due to-dos, return the first one
    if (duePersonalTodos.length > 0) {
      return duePersonalTodos[0];
    }
    // Otherwise, find the next to-do in the schedule
    for (const contact of personalContacts) {
      const nextTodo = getNextPersonalTodo(contact);
      if (nextTodo) {
        return { contact, todo: nextTodo };
      }
    }
    return null;
  }, [personalContacts, visiblePrayTodayList, duePersonalTodos]);
  const dailyPrayerProgress = useMemo(() => getDailyPrayerProgress(prayTodayList, todayDayOfWeek, todayDayOfMonth), [prayTodayList, todayDayOfWeek, todayDayOfMonth]);
  const pendingPrayerCount = pendingPrayerIds.filter((personId) => prayTodayList.some((person) => person.id === personId)).length;
  const streak = streakRecord.streak;
  const prayedTodayCount = Math.min(dailyPrayerProgress.total, dailyPrayerProgress.prayed + pendingPrayerCount);
  const remainingPrayTodayCount = Math.max(0, dailyPrayerProgress.total - prayedTodayCount);
  const reminderCount = people.filter((person) => (person.reminderFrequency ?? "none") !== "none").length;
  const activeFast = useMemo(() => getActiveFast(fasts, today), [fasts, today]);
  const fastUndoTimeRemaining = useMemo(() => {
    if (!pendingFastAction) return 0;
    const elapsed = Date.now() - pendingFastAction.timestamp;
    return Math.max(0, UNDO_COUNTDOWN_MS - elapsed);
  }, [pendingFastAction]);
  const activeFastProgress = useMemo(() => activeFast ? getFastProgress(activeFast) : null, [activeFast]);
  const isActiveFastEnded = useMemo(() => (activeFast ? getFastEndDate(activeFast) < today : false), [activeFast, today]);
  const prevFast = useMemo(() => (activeFast ? getPreviousFast(fasts, activeFast, today) : null), [activeFast, fasts, today]);
  const prevFastProgress = useMemo(() => (prevFast ? getFastProgress(prevFast) : null), [prevFast]);
  // Note: activeFastStreak is now kept in sync with profile.fastingStreak via useEffect
  const activeFastStreak = profile.fastingStreak;
  const activeFastTypeInfo = activeFast ? FAST_TYPES.find((entry) => entry.type === activeFast.type) : null;
  const profileAura = useMemo(() => getAvatarAura(profile.avatarAsset, profile.auraId), [profile.avatarAsset, profile.auraId]);
  const activeFastTodayStatus = activeFast?.dayStatuses[today];

  // Derive fast avatar color from the persisted fast status
  const getStatusColor = (status?: FastDayStatus) => {
    if (status === "completed") return "#22C55E"; // Green
    if (status === "skipped") return "#F59E0B"; // Yellow
    if (status === "missed") return "#EF4444"; // Red
    return colors.primary;
  };

  const fastAvatarColorFromStatus = useMemo(() => {
    if (!activeFast) return null;
    return getStatusColor(activeFastTodayStatus);
  }, [activeFast, activeFastTodayStatus]);

  useEffect(() => {
    if (fastAvatarColorFromStatus) {
      const animation = Animated.loop(
        Animated.sequence([
          Animated.timing(fastAvatarPulse, {
            toValue: 1.1,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(fastAvatarPulse, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
        ])
      );
      animation.start();
      return () => animation.stop();
    } else {
      fastAvatarPulse.setValue(1);
    }
  }, [fastAvatarColorFromStatus, fastAvatarPulse]);

  useEffect(() => {
    if (!hasHydratedPeople || !activeFast) return;
    const newStreak = calculateFastStreak(activeFast, today);
    if (newStreak !== profile.fastingStreak) {
      setProfile((previous) => ({ ...previous, fastingStreak: newStreak }));
    }
  }, [activeFast, today, hasHydratedPeople, profile.fastingStreak]);

  // v315: quiet-hours fields ride along so flipping them re-runs the
  // sync (the persist effect above has already landed the new blob —
  // it is declared before this one — so the scheduler reads the fresh
  // window). v316: event/todo/ministry plans now re-sync from
  // Settings too (the effect after budget below) — v315 left them
  // to the Schedule tab's next mount.
  useEffect(() => {
    if (!hasHydratedPeople) return;
    syncPrayerReminderNotifications(people).catch(() => undefined);
  }, [hasHydratedPeople, people, settings.prayerRemindersEnabled, settings.quietHoursEnabled, settings.quietHoursRange]);

  // v309: the plain sticky tray cards no longer exist — the native
  // timer pill is the only emergency notification and praise posts
  // none. This just heals the shade: any tray card an older build left
  // presented (or pending) is dismissed/cancelled.
  useEffect(() => {
    if (!hasHydratedPeople) return;
    dismissPrayerTrayNotifications().catch(() => undefined);
  }, [hasHydratedPeople]);

  // v309: flipping "Emergency & praise notifications" off takes the
  // native pill down right away (the 1Hz interval also honors the
  // toggle via emergencyPraiseEnabledRef) and clears any pending
  // legacy tray notifications.
  useEffect(() => {
    if (!hasHydratedPeople) return;
    if (!settings.emergencyPraiseNotificationsEnabled) {
      stopEmergencyNotification();
      emergencyPillRef.current.key = null;
      dismissPrayerTrayNotifications().catch(() => undefined);
    }
  }, [hasHydratedPeople, settings.emergencyPraiseNotificationsEnabled]);

  // The Schedule tab is lazily mounted, so its own re-sync effect doesn't run
  // when the toggle is flipped from Settings. Cancel immediately on toggle-off;
  // re-enabling re-schedules via the Schedule tab's effect on next mount.
  useEffect(() => {
    if (!hasHydratedPeople) return;
    if (!settings.eventRemindersEnabled) {
      cancelScheduledEventNotifications().catch(() => undefined);
    }
  }, [hasHydratedPeople, settings.eventRemindersEnabled]);

  // Per-person reminders from the People tab bypass the main prayer scheduler,
  // so cancel them here too when the prayer toggle goes off.
  useEffect(() => {
    if (!hasHydratedPeople) return;
    if (!settings.prayerRemindersEnabled) {
      cancelPersonReminderNotifications().catch(() => undefined);
    }
  }, [hasHydratedPeople, settings.prayerRemindersEnabled]);

  useEffect(() => {
    if (!hasHydratedPeople) return;
    AsyncStorage.getItem("monthlyBudgetExpenses")
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) void syncBudgetReminderNotifications(normalizeRecurringExpenses(parsed));
      })
      .catch(() => undefined);
  }, [hasHydratedPeople, settings.budgetRemindersEnabled, settings.budgetReminderDaysBefore, settings.quietHoursEnabled, settings.quietHoursRange]);

  // v316: the schedule families re-sync from Settings too. The
  // Schedule tab is lazily mounted, so in v315 a quiet-hours flip
  // (or a toggle/alert-time change) only reached event/todo/
  // ministry plans when the tab next synced. The lists live in
  // storage — the tab persists them on every change before its
  // own sync — so Settings reads the same keys and re-plans
  // immediately, mirroring the budget effect above. When the tab
  // IS mounted both syncs run; they cancel and rebuild the same
  // identifier space, so the last one in simply re-states the
  // same plan set.
  useEffect(() => {
    if (!hasHydratedPeople) return;
    const parseList = (raw: string | null): unknown[] => {
      if (!raw) return [];
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    };
    Promise.all([
      AsyncStorage.getItem(SCHEDULE_EVENTS_KEY),
      AsyncStorage.getItem(SCHEDULE_TODOS_KEY),
      AsyncStorage.getItem(SCHEDULE_MINISTRIES_KEY),
    ])
      .then(([rawEvents, rawTodos, rawMinistries]) => {
        void syncScheduledEventNotifications(
          parseList(rawEvents) as ScheduleEvent[],
          parseList(rawTodos) as ScheduleTodo[],
          parseList(rawMinistries) as ScheduleMinistry[],
        );
      })
      .catch(() => undefined);
  }, [hasHydratedPeople, settings.eventRemindersEnabled, settings.defaultEventReminderMinutes, settings.quietHoursEnabled, settings.quietHoursRange]);

  // Separate family groups from individual people
  const familyGroups = useMemo(() => {
    const grouped = new Map<string, Person[]>();
    people.forEach((person) => {
      if (person.familyId) {
        const members = grouped.get(person.familyId) || [];
        members.push(person);
        grouped.set(person.familyId, members);
      }
    });
    return Array.from(grouped.values()).map(sortFamilyMembers);
  }, [people]);

  const ungroupedPeople = useMemo(() => people.filter((p) => !p.familyId), [people]);

  const relationshipSections: RelationshipSection[] = useMemo(() => {
    const renderedFamilyIds = new Set<string>();
    return RELATIONSHIP_ORDER.map((relationship) => {
      const ungroupedInRelationship = ungroupedPeople.filter((person) => person.relationship === relationship);
      const familyGroupsInRelationship = familyGroups.filter((group) => {
        if (group.length === 0) return false;
        const firstMember = group[0];
        const familyId = firstMember?.familyId;
        // Only render family in the first member's relationship section, and only once
        if (familyId && !renderedFamilyIds.has(familyId) && firstMember?.relationship === relationship) {
          renderedFamilyIds.add(familyId);
          return true;
        }
        return false;
      });

      return {
        title: relationship,
        people: ungroupedInRelationship,
        familyGroups: familyGroupsInRelationship,
      };
    }).filter((section) => section.people.length > 0 || (section.familyGroups && section.familyGroups.length > 0));
  }, [ungroupedPeople, familyGroups]);
  const peopleRows = useMemo(() => relationshipSections.flatMap((section) => [
    { key: `section-${section.title}`, kind: "section" as const, section },
    ...(section.familyGroups ?? []).map((familyMembers) => ({ key: `family-${familyMembers[0]?.familyId ?? familyMembers[0]?.id ?? section.title}`, kind: "family" as const, section, familyMembers })),
    ...section.people.map((person, index) => ({ key: `person-${person.id}`, kind: "person" as const, section, person, index })),
  ]), [relationshipSections]);


  const resetAddPersonForm = () => {
    setEditingPersonId(null);
    setNewPersonName("");
    setNewPersonRelationship("Family");
    setNewPersonCustomRelationship("");
    setNewPersonBirthday("");
    setNewPersonPhotoUri(undefined);
    setNewPersonAvatarAsset(undefined);
    setNewPersonShowInPrayerCheckIns(true);
    setNewPersonLifeVerseBook(null);
    setNewPersonLifeVerseChapter(1);
    setNewPersonLifeVerseStart(1);
    setNewPersonLifeVerseEnd(1);
    setLifeVersePreviewText(null);
    setLifeVerseVerseCount(null);
    setSelectedFamilyMemberIds([]);
    setNewPersonFamilyType(undefined);
    setFamilyRolesByPersonId({});
    setShowCustomRelationshipInput(false);
  };

  const openPersonEditor = (person: Person) => {
    setActiveTab("people");
    setEditingPersonId(person.id);
    setNewPersonName(person.name);
    setNewPersonRelationship(person.relationship);
    setNewPersonCustomRelationship(RELATIONSHIP_ORDER.includes(person.relationship) ? "" : person.relationship);
    setNewPersonBirthday(person.birthday ? formatIsoDateForDisplay(person.birthday) : "");
    setNewPersonPhotoUri(person.photoUri);
    setNewPersonAvatarAsset(person.avatarAsset);
    setNewPersonLifeVerseBook(person.lifeVerse?.book ?? null);
    setNewPersonLifeVerseChapter(person.lifeVerse?.chapter ?? 1);
    setNewPersonLifeVerseStart(person.lifeVerse?.verseStart ?? 1);
    setNewPersonLifeVerseEnd(person.lifeVerse?.verseEnd ?? 1);
    setNewPersonShowInPrayerCheckIns(person.showInPrayerCheckIns !== false);
    setShowCustomRelationshipInput(!RELATIONSHIP_ORDER.includes(person.relationship));
    const familyMembers = people.filter((candidate) => candidate.familyId && candidate.familyId === person.familyId);
    setSelectedFamilyMemberIds(familyMembers.filter((candidate) => candidate.id !== person.id).map((candidate) => candidate.id));
    setNewPersonFamilyType(person.familyType);
    setFamilyRolesByPersonId(Object.fromEntries(familyMembers.map((member) => [member.id, member.familyType])));
    // Defer the screen switch by one tick when launched from an action sheet.
    // This prevents the sheet dismissal from swallowing the editor transition on web.
    setTimeout(() => setShowAddPerson(true), 0);
  };

  useEffect(() => {
    if (!editPersonIdParam) {
      handledEditPersonId.current = null;
      return;
    }
    if (!hasHydratedPeople || showAddPerson || handledEditPersonId.current === editPersonIdParam) return;
    const person = people.find((candidate) => candidate.id === editPersonIdParam);
    if (!person) return;
    handledEditPersonId.current = editPersonIdParam;
    openPersonEditor(person);
    router.setParams({ editPersonId: undefined });
  }, [editPersonIdParam, hasHydratedPeople, people, router, showAddPerson]);

  // v310: the Life Verse editor's live text. The chapter loads
  // through the Bible's own loader; its verse count becomes the
  // FROM/TO pickers' ceiling (clamping any pick past the end),
  // and the picked range resolves to the words shown beneath the
  // pickers — the same resolve the session's quiet line uses.
  useEffect(() => {
    if (!showAddPerson || !newPersonLifeVerseBook) {
      setLifeVerseVerseCount(null);
      setLifeVersePreviewText(null);
      return;
    }
    let live = true;
    loadChapterVerses(newPersonLifeVerseBook, newPersonLifeVerseChapter)
      .then((verses) => {
        if (live && verses.length > 0) setLifeVerseVerseCount(verses.length);
      })
      .catch(() => undefined);
    const draft = normalizeLifeVerse({
      book: newPersonLifeVerseBook,
      chapter: newPersonLifeVerseChapter,
      verseStart: newPersonLifeVerseStart,
      verseEnd: newPersonLifeVerseEnd,
    });
    if (draft) {
      resolveLifeVerseText(draft).then((text) => {
        if (live) setLifeVersePreviewText(text);
      });
    } else {
      setLifeVersePreviewText(null);
    }
    return () => { live = false; };
  }, [showAddPerson, newPersonLifeVerseBook, newPersonLifeVerseChapter, newPersonLifeVerseStart, newPersonLifeVerseEnd]);

  useEffect(() => {
    if (lifeVerseVerseCount == null) return;
    if (newPersonLifeVerseStart > lifeVerseVerseCount) setNewPersonLifeVerseStart(lifeVerseVerseCount);
    if (newPersonLifeVerseEnd > lifeVerseVerseCount) setNewPersonLifeVerseEnd(lifeVerseVerseCount);
  }, [lifeVerseVerseCount, newPersonLifeVerseStart, newPersonLifeVerseEnd]);

  const handlePickNewPersonPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setNewPersonPhotoUri(result.assets[0].uri);
      setNewPersonAvatarAsset(undefined);
    }
  };

  const handleSavePerson = () => {
    if (!newPersonName.trim()) return;
    const normalizedBirthday = normalizeBirthdayInput(newPersonBirthday);
    if (normalizedBirthday === null) {
      Alert.alert("Check birthday", "Use MM/DD/YYYY or just MM/DD, such as 03/15/1990 or 03/15.");
      return;
    }

    // Use custom relationship if provided, otherwise use selected preset
    const finalRelationship = newPersonCustomRelationship.trim() || newPersonRelationship;
    // v310: the life verse draft, validated against the canon —
    // a malformed pick saves as no verse rather than a bad record.
    const draftLifeVerse: LifeVerseRef | undefined = newPersonLifeVerseBook
      ? normalizeLifeVerse({ book: newPersonLifeVerseBook, chapter: newPersonLifeVerseChapter, verseStart: newPersonLifeVerseStart, verseEnd: newPersonLifeVerseEnd })
      : undefined;
    let updatedPeople: Person[];
    if (editingPersonId) {
      updatedPeople = people.map((person) => person.id === editingPersonId
        ? { ...person, name: newPersonName.trim(), relationship: finalRelationship as RelationshipType, birthday: normalizedBirthday || undefined, photoUri: newPersonAvatarAsset ? undefined : newPersonPhotoUri, avatarAsset: newPersonPhotoUri ? undefined : newPersonAvatarAsset, avatarLabel: newPersonName.split(" ").map((part) => part[0]).join("").toUpperCase().slice(0, 2), familyType: newPersonFamilyType, showInPrayerCheckIns: newPersonShowInPrayerCheckIns, lifeVerse: draftLifeVerse }
        : person);
      updatedPeople = selectedFamilyMemberIds.length > 0
        ? groupIntoFamily(updatedPeople, [editingPersonId, ...selectedFamilyMemberIds], Object.fromEntries([editingPersonId, ...selectedFamilyMemberIds].map((id) => [id, id === editingPersonId ? newPersonFamilyType : familyRolesByPersonId[id] ?? updatedPeople.find((person) => person.id === id)?.familyType])))
        : ungroupFromFamily(updatedPeople, editingPersonId);
    } else {
      updatedPeople = addPerson(people, newPersonName, finalRelationship as RelationshipType, {
        birthday: normalizedBirthday,
        reminderFrequency: "none",
        reminderDaysOfWeek: [],
        photoUri: newPersonAvatarAsset ? undefined : newPersonPhotoUri,
        avatarAsset: newPersonPhotoUri ? undefined : newPersonAvatarAsset,
        showInPrayerCheckIns: newPersonShowInPrayerCheckIns,
        lifeVerse: draftLifeVerse,
        avatarLabel: newPersonName.split(" ").map((part) => part[0]).join("").toUpperCase().slice(0, 2),
      });
      const createdPerson = updatedPeople.find((person) => !people.some((existing) => existing.id === person.id));
      if (createdPerson && selectedFamilyMemberIds.length > 0) {
        updatedPeople = groupIntoFamily(updatedPeople, [createdPerson.id, ...selectedFamilyMemberIds], Object.fromEntries([createdPerson.id, ...selectedFamilyMemberIds].map((id) => [id, id === createdPerson.id ? newPersonFamilyType : familyRolesByPersonId[id]])));
      }
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setPeople(updatedPeople);
    AsyncStorage.setItem(PEOPLE_STORAGE_KEY, JSON.stringify(updatedPeople)).catch(() => undefined);
    resetAddPersonForm();
    setActiveTab("people");
    setShowAddPerson(false);
  };

  const handleDeleteEditedPerson = () => {
    if (!editingPersonId) return;
    const person = people.find((candidate) => candidate.id === editingPersonId);
    Alert.alert("Delete contact?", `Remove ${person?.name || "this contact"} from your prayer circle?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => {
        const updatedPeople = removePerson(people, editingPersonId);
        setPeople(updatedPeople);
        AsyncStorage.setItem(PEOPLE_STORAGE_KEY, JSON.stringify(normalizePeopleForStorage(updatedPeople))).catch(() => undefined);
        resetAddPersonForm();
        setShowAddPerson(false);
      } },
    ]);
  };

  const maybeAdvanceStreak = useCallback((updatedPeople: Person[]) => {
    const updatedPrayTodayList = getPrayTodayList(updatedPeople, todayDayOfWeek, todayDayOfMonth);
    const isDayComplete = updatedPrayTodayList.length > 0 && updatedPrayTodayList.every((person) => hasPersonCompletedPrayerToday(person, today));
    if (!isDayComplete) return;

    setStreakRecord((previousRecord) => {
      if (previousRecord.lastCompletedDate === today) return previousRecord;
      const next = advancePrayerStreak(previousRecord, today);
      // If streak reset due to a missed day (had a streak, now back to 1), lose a heart
      if (next.streak === 1 && previousRecord.streak > 1 && previousRecord.lastCompletedDate) {
        const heartKey = `prayer-missed:${previousRecord.lastCompletedDate}`;
        void loseHeart(heartKey, today).catch(() => undefined);
      }
      return next;
    });
    // Check for monument (testimony) — all four complete
    void maybeAwardMonument(updatedPeople);
    // Coin for praying through the ENTIRE list (all people, not just Pray Today)
    void maybeAwardFullPrayerCoin(updatedPeople);
  }, [today, todayDayOfMonth, todayDayOfWeek]);

  const maybeAwardFullPrayerCoin = useCallback(async (updatedPeople: Person[]) => {
    const todayStr = getTodayISOString();
    try {
      // Already awarded today?
      const awardedKey = `prayer-full-coin:${todayStr}`;
      const awardedRaw = await AsyncStorage.getItem(awardedKey);
      if (awardedRaw) return;

      // Everyone prayed for?
      if (updatedPeople.length === 0) return;
      const allDone = updatedPeople.every((p) => hasPersonCompletedPrayerToday(p, todayStr));
      if (!allDone) return;

      // Award 1 coin — via the canonical ledger (v167): a serialized
      // delta against the freshest stored record.
      await applyCoinsDelta(1, "none");
      await AsyncStorage.setItem(awardedKey, "1");
    } catch {}
  }, []);

  const maybeAwardMonument = useCallback(async (updatedPeople: Person[]) => {
    const todayStr = getTodayISOString();
    try {
      const stored = await AsyncStorage.getItem(MONUMENT_STORAGE_KEY);
      const monuments = parseMonuments(stored ? JSON.parse(stored) : {});
      if (monuments[todayStr]) return; // already have one today

      // 1. Pray Today complete?
      const prayList = getPrayTodayList(updatedPeople, todayDayOfWeek, todayDayOfMonth);
      const prayComplete = prayList.length > 0 && prayList.every((p) => hasPersonCompletedPrayerToday(p, todayStr));
      if (!prayComplete) return;

      // 2. All todos done?
      const todosRaw = await AsyncStorage.getItem(SCHEDULE_TODOS_KEY);
      const todos = todosRaw ? JSON.parse(todosRaw) : [];
      const todayTodos = todos.filter((t: any) => t.date === todayStr);
      if (todayTodos.length > 0 && !todayTodos.every((t: any) => t.isDone)) return;

      // 3. All events done/passed?
      const eventsRaw = await AsyncStorage.getItem(SCHEDULE_EVENTS_KEY);
      const events = eventsRaw ? JSON.parse(eventsRaw) : [];
      const todayEvents = events.filter((e: any) => e.date === todayStr);
      if (todayEvents.length > 0 && !todayEvents.every((e: any) => e.isDone)) return;

      // 4. Fast day green?
      const fastsRaw = await AsyncStorage.getItem(FASTS_STORAGE_KEY);
      const fasts = fastsRaw ? JSON.parse(fastsRaw) : [];
      const hasGreenFast = fasts.some((f: any) => f.dayStatuses?.[todayStr] === "completed");
      if (!hasGreenFast) return;

      // All four! Award monument + 50 XP
      const design = pickRandomMonument();
      monuments[todayStr] = design;
      await AsyncStorage.setItem(MONUMENT_STORAGE_KEY, JSON.stringify(monuments));
      await awardCustomXP(50, `monument:${todayStr}`);
    } catch {}
  }, [today, todayDayOfWeek, todayDayOfMonth]);

  const commitPrayTodayPerson = useCallback((personId: string, position?: XpGainPosition) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    playVerifiedPop();
    setPeople((previousPeople) => {
      const updatedPeople = markPersonPrayed(previousPeople, personId);
      maybeAdvanceStreak(updatedPeople);
      return updatedPeople;
    });
    setPendingPrayerIds((previousIds) => previousIds.filter((id) => id !== personId));
    delete undoTimers.current[personId];
    void awardExperience("scheduled-prayer", `${today}:${personId}`, position ?? pendingPrayerPositions.current[personId]);
    delete pendingPrayerPositions.current[personId];
  }, [awardExperience, maybeAdvanceStreak, today]);

  // v269: the ordinary launchers (the bell's Pray Today, the
  // floating pill, the complete card's pray-again) share one door,
  // and it stays shut over an empty list — a session must never
  // open onto the fake "Prayer Time Complete — 0 people" screen
  // (his Oct 26 screenshot). Focused launches build their own
  // one-person list and never pass through here.
  const openPrayerSession = useCallback(() => {
    if (prayablePrayTodayList.length === 0) return;
    setSessionMorphOrigin(null);
    setShowPrayerSession(true);
  }, [prayablePrayTodayList]);

  // v269: a card's Pray now — a prayer just for that person, even
  // if they were already prayed today. The waiting count is
  // captured NOW, at launch: it is the focused complete screen's
  // Keep praying condition, not a live count.
  const openFocusedPrayerSession = useCallback((personId: string, kind: "emergency" | "praise") => {
    setPrayerSessionFocusWaiting(prayablePrayTodayList.filter((person) => person.id !== personId).length);
    setPrayerSessionFocusId(personId);
    setPrayerSessionFocusKind(kind);
    setShowPrayerSession(true);
  }, [prayablePrayTodayList]);

  // v269: Keep praying from a focused complete screen — the focus
  // clears, the session's list falls back to whoever is still
  // waiting, and the nonce re-deals the open session over them.
  const keepPrayingFromFocus = useCallback(() => {
    setPrayerSessionFocusId(null);
    setPrayerSessionFocusKind(null);
    setPrayerSessionFocusWaiting(0);
    setSessionResetNonce((nonce) => nonce + 1);
  }, []);

  const handleMarkPrayTodayPerson = (personId: string, position?: XpGainPosition) => {
    const targetPerson = people.find((person) => person.id === personId);
    if (!targetPerson || pendingPrayerIds.includes(personId) || hasPersonCompletedPrayerToday(targetPerson, today)) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    pendingPrayerPositions.current[personId] = position;
    setPendingPrayerIds((previousIds) => [...previousIds, personId]);
    undoTimers.current[personId] = setTimeout(() => commitPrayTodayPerson(personId), UNDO_COUNTDOWN_MS);
  };

  const handleUndoPrayTodayPerson = (personId: string) => {
    if (undoTimers.current[personId]) {
      clearTimeout(undoTimers.current[personId]);
      delete undoTimers.current[personId];
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPendingPrayerIds((previousIds) => previousIds.filter((id) => id !== personId));
  };

  const commitFastAction = useCallback((action: 'completed' | 'missed') => {
    if (!activeFast) return;
    const status: FastDayStatus = action === 'completed' ? 'completed' : 'missed';
    const updatedFasts = upsertFastDayStatus(fasts, activeFast.id, today, status);
    setFasts(updatedFasts);
    setPendingFastAction(null);
    delete undoTimers.current['fast'];
    if (action === "completed") {
      void awardExperience("fasting-day", `${activeFast.id}:${today}`);
      // v280: the board's special-space bonus (Grace/Wilderness/
      // Trivia) is gone with the board — a kept day pays the fast's
      // own +25 XP only, here as on the fasting page.
      // Marking successful after a miss gives the heart back.
      void restoreHeartExperience(`fasting-day-missed:${activeFast.id}:${today}`);
    }
    else void loseHeartExperience(`fasting-day-missed:${activeFast.id}:${today}`);
  }, [activeFast, awardBonusXP, awardExperience, fasts, loseHeartExperience, restoreHeartExperience, today]);

  const handleCompleteFast = () => {
    if (!activeFast || pendingFastAction) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setPendingFastAction({ action: 'completed', timestamp: Date.now() });
    undoTimers.current['fast'] = setTimeout(() => commitFastAction('completed'), UNDO_COUNTDOWN_MS);
  };

  const handleMissFast = () => {
    if (!activeFast || pendingFastAction) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setPendingFastAction({ action: 'missed', timestamp: Date.now() });
    undoTimers.current['fast'] = setTimeout(() => commitFastAction('missed'), UNDO_COUNTDOWN_MS);
  };

  const handleUndoFastAction = () => {
    if (undoTimers.current['fast']) {
      clearTimeout(undoTimers.current['fast']);
      delete undoTimers.current['fast'];
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPendingFastAction(null);
  };

  const handleReachedStampsChange = useCallback((nextStamps: ReachedStamp[]) => {
    const previousIds = new Set(reachedStamps.map((stamp) => stamp.id));
    nextStamps.filter((stamp) => !previousIds.has(stamp.id)).forEach((stamp) => {
      void awardExperience("reached-stamp", stamp.id);
    });
    reachedStamps.filter((stamp) => !nextStamps.some((next) => next.id === stamp.id)).forEach((stamp) => {
      void revokeExperience("reached-stamp", stamp.id);
    });
    setReachedStamps(nextStamps);
  }, [awardExperience, reachedStamps, revokeExperience]);

  // v440: the Journal's reached lines mirror the stamps. Every
  // stamp write lands in this one state — the in-shell doors
  // through setReachedStamps / handleReachedStampsChange above,
  // the routed doors (person page, Due page) through the focus
  // re-read of the stamps key — so the sync reconciles over the
  // record here, the same convergence the XP door already diffs.
  // v452: the reconcile is an ensure, not a change-watch — v440's
  // first-sight baseline swallowed every stamp that predated the
  // feature (Novalee's Nov 5 stamp among them: reached that
  // morning, invisible to the Journal all day), so now every
  // standing stamp simply has its line, whenever it was written.
  useEffect(() => {
    if (!hasHydratedPeople) return;
    const next = reconcileReachedJournalEntries(journal, reachedStamps, people);
    if (next !== journal) setJournal(next);
  }, [hasHydratedPeople, journal, people, reachedStamps]);

  // v558: the Journal's read lines get the same ensure over
  // THEIR record — the study store's read track, held in state
  // above and re-read on focus, the stamps pattern exactly.
  // v554's door minted lines only for chapters marked from that
  // build on; this reconcile backfills the whole standing
  // history onto its saved days (his Nov 24 ruling). It never
  // prunes: un-marking a chapter keeps its line (the answered
  // rule), so a settled journal returns by reference and the
  // effect goes quiet.
  useEffect(() => {
    if (!hasHydratedPeople) return;
    const next = reconcileReadJournalEntries(journal, studyReads);
    if (next !== journal) setJournal(next);
  }, [hasHydratedPeople, journal, studyReads]);

  const handlePraise = (personId: string, note = "") => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setPeople((previousPeople) => {
      const markedPeople = markPersonPrayed(previousPeople, personId);
      const updatedPeople = markedPeople.map((person) => {
        if (person.id === personId) {
          // v258: this quick flow carries one field — it stays the
          // praise NOTE (under the headline), exactly as before; the
          // title is set on the profile praise form. Re-activation
          // overwrites both, via activatePraise.
          return activatePraise(person, undefined, note);
        }
        return person;
      });
      maybeAdvanceStreak(updatedPeople);
      AsyncStorage.setItem(PEOPLE_STORAGE_KEY, JSON.stringify(normalizePeopleForStorage(updatedPeople))).catch(() => undefined);
      return updatedPeople;
    });
    void awardExperience("scheduled-prayer", `${today}:${personId}`);
  };

  const handleUndoPraise = (personId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    void revokeExperience("scheduled-prayer", `${today}:${personId}`);
    setPeople((previousPeople) => {
      const updatedPeople = previousPeople.map((person) => {
        if (person.id === personId) {
          return clearPraise(person);
        }
        return person;
      });
      AsyncStorage.setItem(PEOPLE_STORAGE_KEY, JSON.stringify(normalizePeopleForStorage(updatedPeople))).catch(() => undefined);
      return updatedPeople;
    });
  };

  const handleEmergencyPrayer = (personId: string, note = "") => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    setPeople((previousPeople) => {
      const markedPeople = markPersonPrayed(previousPeople, personId);
      const updatedPeople = markedPeople.map((person) =>
        person.id === personId ? addEmergencyPrayer(person, note.trim() || "24-hour emergency prayer", 24) : person,
      );
      maybeAdvanceStreak(updatedPeople);
      AsyncStorage.setItem(PEOPLE_STORAGE_KEY, JSON.stringify(normalizePeopleForStorage(updatedPeople))).catch(() => undefined);
      return updatedPeople;
    });
    void awardExperience("scheduled-prayer", `${today}:${personId}`);
  };

  // v284: Renew / Delete on a lapsed timed prayer's skinny card.
  // Renew re-posts through the shared fresh-post path (renewEmergency
  // Prayer / renewPraise / renewPraisedItem in prayercircle-data);
  // Delete is the standing clear for that record. The people persist
  // effect carries the change to storage, and every derived surface
  // (queue, bell, tray, café board) settles from the new stamps.
  const handleRenewLapsed = (entry: LapsedTimedPrayer) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setPeople((previousPeople) =>
      previousPeople.map((person) => {
        if (person.id !== entry.person.id) return person;
        if (entry.item) {
          return entry.kind === "emergency"
            ? renewEmergencyPrayer(person, entry.item.id)
            : renewPraisedItem(person, entry.item.id);
        }
        return renewPraise(person);
      }),
    );
  };

  const handleDeleteLapsed = (entry: LapsedTimedPrayer) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPeople((previousPeople) =>
      previousPeople.map((person) => {
        if (person.id !== entry.person.id) return person;
        if (entry.item) {
          return entry.kind === "emergency"
            ? clearEmergencyPrayerItem(person, entry.item.id)
            : clearPraisedItem(person, entry.item.id);
        }
        return clearPraise(person);
      }),
    );
  };

  const handleRemoveEmergencyPrayer = (personId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    void revokeExperience("scheduled-prayer", `${today}:${personId}`);
    setPeople((previousPeople) => {
      const now = Date.now();
      const updatedPeople = previousPeople.map((person) =>
        person.id === personId
          ? {
              ...person,
              prayerItems: person.prayerItems.filter((item) => {
                if (!item.isEmergency || !item.emergencyExpiresAt) return true;
                return new Date(item.emergencyExpiresAt).getTime() <= now;
              }),
            }
          : person,
      );
      AsyncStorage.setItem(PEOPLE_STORAGE_KEY, JSON.stringify(normalizePeopleForStorage(updatedPeople))).catch(() => undefined);
      return updatedPeople;
    });
  };

  const submitAvatarComposer = () => {
    if (!avatarComposer) return;
    if (avatarComposer.kind === "praise") handlePraise(avatarComposer.personId, avatarComposerText);
    else handleEmergencyPrayer(avatarComposer.personId, avatarComposerText);
    setAvatarComposer(null);
    setAvatarComposerText("");
  };

  // Ending a prayer session from its notification ("End prayer" button).
  useEffect(() => {
    if (!hasHydratedPeople || notificationActionParam !== "prayer-end-session") return;
    setShowPrayerSession(false);
    router.setParams({ notificationAction: undefined });
  }, [hasHydratedPeople, notificationActionParam, router]);

  useEffect(() => {
    if (!hasHydratedPeople || !notificationPersonIdParam || !notificationActionParam) return;
    const actionKey = `${notificationPersonIdParam}:${notificationActionParam}`;
    if (handledNotificationAction.current === actionKey) return;
    const person = people.find((candidate) => candidate.id === notificationPersonIdParam);
    if (!person) return;
    handledNotificationAction.current = actionKey;
    setActiveTab("people");
    setShowAddPerson(false);
    if (notificationActionParam === "prayer-prayed") {
      setPeople((previousPeople) => {
        const updatedPeople = markPersonPrayed(previousPeople, person.id);
        maybeAdvanceStreak(updatedPeople);
        return updatedPeople;
      });
    } else if (notificationActionParam === "prayer-praise") {
      setAvatarComposer({ personId: person.id, kind: "praise" });
      setAvatarComposerText("");
    } else if (notificationActionParam === "prayer-emergency") {
      setAvatarComposer({ personId: person.id, kind: "emergency" });
      setAvatarComposerText("");
    }
    router.setParams({ notificationPersonId: undefined, notificationAction: undefined });
  }, [hasHydratedPeople, maybeAdvanceStreak, notificationActionParam, notificationPersonIdParam, people, router]);

  useEffect(() => {
    if (!notificationScheduleActionParam || !notificationScheduleKindParam || !notificationScheduleIdParam) return;
    setActiveTab("schedule");
    router.setParams({ notificationScheduleAction: undefined, notificationScheduleKind: undefined, notificationScheduleId: undefined });
  }, [notificationScheduleActionParam, notificationScheduleKindParam, notificationScheduleIdParam, router]);

  // v343 — SERVE (the café board): the ticket's Serve button routes
  // here carrying the person; when they are on today's prayable
  // list, the prayer session opens starting with them — serving IS
  // praying for that person in the app's own session (the same
  // start-id plumbing a per-person Pray now uses). The param is
  // consumed and cleared either way, so a stale serve can never
  // re-fire or strand the session on someone not prayable today.
  useEffect(() => {
    if (!hasHydratedPeople || !servePersonIdParam) return;
    const person = people.find((candidate) => candidate.id === servePersonIdParam);
    const prayable =
      !!person &&
      getPrayTodayList(people, todayDayOfWeek, todayDayOfMonth).some((p) => p.id === person.id);
    router.setParams({ servePersonId: undefined });
    if (!person || !prayable) return;
    setActiveTab("people");
    setShowAddPerson(false);
    setPrayerSessionStartId(person.id);
    setShowPrayerSession(true);
  }, [hasHydratedPeople, servePersonIdParam, people, router, todayDayOfWeek, todayDayOfMonth]);

  // v436 — the home-screen widgets' Pray now lands here (an
  // OPEN_URI deep link carrying widgetPrayPersonId/widgetPrayKind,
  // built by lib/widget-snapshots' widgetPrayUri). Open-to-act
  // only: an emergency tap opens that person's focused session
  // (the v435 banner rows' own action); a Pray Today tap opens the
  // session starting with them, the serve door's plumbing. The
  // params are consumed and cleared either way, so a stale widget
  // link can never re-fire.
  useEffect(() => {
    if (!hasHydratedPeople || !widgetPrayPersonIdParam) return;
    const intent = parseWidgetPrayParams({
      widgetPrayPersonId: widgetPrayPersonIdParam,
      widgetPrayKind: widgetPrayKindParam,
    });
    router.setParams({ widgetPrayPersonId: undefined, widgetPrayKind: undefined });
    if (!intent) return;
    const person = people.find((candidate) => candidate.id === intent.personId);
    if (!person) return;
    setActiveTab("people");
    setShowAddPerson(false);
    if (intent.kind === "emergency") {
      openFocusedPrayerSession(person.id, "emergency");
    } else if (
      getPrayTodayList(people, todayDayOfWeek, todayDayOfMonth).some((p) => p.id === person.id)
    ) {
      // The serve door's guard, kept: a Pray Today widget tap only
      // opens the session for someone actually on today's list —
      // a stale widget can land him on People, never strand the
      // session on someone not prayable today.
      setPrayerSessionStartId(person.id);
      setShowPrayerSession(true);
    }
  }, [hasHydratedPeople, widgetPrayPersonIdParam, widgetPrayKindParam, people, router, openFocusedPrayerSession, todayDayOfWeek, todayDayOfMonth]);

  // v259: the Bible section's tab bar sends the shell home carrying
  // the destination it should open on — consumed once and cleared,
  // the notification params' pattern above.
  // v265: navTab "bible" is the external Study entry now (the
  // legacy route shells redirect here; the profile Bible button
  // navigates here). With no bibleTarget it just opens the warm
  // pane where it stands; with one, the pane lands on the named
  // route (lib/bible-pane parses the param set).
  useEffect(() => {
    if (!navTabParam) return;
    if (navTabParam === "people" || navTabParam === "schedule" || navTabParam === "journal" || navTabParam === "more") {
      setActiveTab(navTabParam);
      setShowAddPerson(false);
    } else if (navTabParam === "bible") {
      const target = bibleRouteFromShellParams({
        bibleTarget: bibleTargetParam,
        bibleBook: bibleBookParam,
        bibleChapter: bibleChapterParam,
        bibleStories: bibleStoriesParam,
        bibleOpenNav: bibleOpenNavParam,
      });
      if (target) openBibleRequest(target);
      else {
        setBibleWarmed(true);
        setActiveTab("bible");
      }
      setShowAddPerson(false);
    }
    router.setParams({ navTab: undefined, bibleTarget: undefined, bibleBook: undefined, bibleChapter: undefined, bibleStories: undefined, bibleOpenNav: undefined });
  }, [navTabParam, bibleTargetParam, bibleBookParam, bibleChapterParam, bibleStoriesParam, bibleOpenNavParam, openBibleRequest, router]);

  const renderAvatar = (person: Person, size: number, story = false) => {
    return <AvatarImage id={person.id} name={person.name} gender={person.gender} avatarAsset={person.avatarAsset} photoUri={person.photoUri} size={size} thumbnail fallbackColor={person.accentColor} />;
  };

  const handleReorderPeople = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    const newPeople = [...people];
    const [movedPerson] = newPeople.splice(fromIndex, 1);
    newPeople.splice(toIndex, 0, movedPerson);
    setPeople(newPeople);
    AsyncStorage.setItem(PEOPLE_STORAGE_KEY, JSON.stringify(normalizePeopleForStorage(newPeople))).catch(() => undefined);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleContactLongPress = (person: Person) => {
    Alert.alert(person.name, "What would you like to do?", [
      { text: "Cancel", style: "cancel" },
      { text: "Edit", onPress: () => openPersonEditor(person) },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => setPeople((previousPeople) => previousPeople.filter((candidate) => candidate.id !== person.id)),
      },
    ]);
  };

  const handleFamilyLongPress = (familyMembers: Person[]) => {
    setFamilyActionMembers(familyMembers);
  };

  // Animated styles for the active card's color fill (defined here where `colors` exists).
  const cardFillOverlayStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: `${(1 - cardFillProgress.value) * 100}%` }],
  }));
  const cardFillTitleStyle = useAnimatedStyle(() => {
    const t = interpolate(cardFillProgress.value, [0.7, 0.9], [0, 1], Extrapolation.CLAMP);
    return { color: interpolateColor(t, [0, 1], [colors.foreground, "#FFFFFF"]) };
  });
  const cardFillMetaStyle = useAnimatedStyle(() => {
    const t = interpolate(cardFillProgress.value, [0.5, 0.7], [0, 1], Extrapolation.CLAMP);
    return { color: interpolateColor(t, [0, 1], [colors.foreground, "#FFFFFF"]) };
  });
  const cardFillSubStyle = useAnimatedStyle(() => {
    const t = interpolate(cardFillProgress.value, [0.3, 0.5], [0, 1], Extrapolation.CLAMP);
    return { color: interpolateColor(t, [0, 1], [colors.muted, "#FFFFFF"]) };
  });
  const cardFillAvatarStyle = useAnimatedStyle(() => ({
    opacity: interpolate(cardFillProgress.value, [0.5, 1], [0, 1], Extrapolation.CLAMP),
  }));
  const renderFamilyCard = (familyMembers: Person[], index?: number, isExpanded?: boolean) => {
    if (familyMembers.length === 0) return null;
    const familyName = familyMembers[0]?.familyName || "Family";
    const familyId = familyMembers[0]?.familyId || "";
    const mostRecentPerson = familyMembers.reduce((prev, current) => {
      const prevDays = getDaysSinceLastPrayed(prev.lastPrayedDate);
      const currentDays = getDaysSinceLastPrayed(current.lastPrayedDate);
      return currentDays < prevDays ? current : prev;
    });
    const activeEmergencies = getAllActiveEmergencyPrayers(people);
    const familyEmergency = activeEmergencies.find((ep) => familyMembers.some((m) => m.id === ep.person.id));
    const emergencyCountdown = familyEmergency ? emergencyCountdowns[familyEmergency.item.id] : undefined;
    const daysSince = getDaysSinceLastPrayed(mostRecentPerson.lastPrayedDate);
    const reachColor = emergencyCountdown ? "#EF4444" : daysSince === 999 ? "#E7E0EE" : getLastReachedAccentColor(mostRecentPerson);
    const reachText = emergencyCountdown ? formatEmergencyPrayerCountdown(emergencyCountdown) : daysSince === 999 ? "—" : formatDaysSinceLastPrayer(daysSince);
    const emergencyProgress = familyEmergency ? getEmergencyPrayerProgress(familyEmergency.item.emergencyExpiresAt) : 0;
    const reachProgress = emergencyCountdown ? emergencyProgress : getReachProgressRatio(daysSince);
    const familyIndex = index ?? 0;
    const familyRelationship = relationshipColors[familyMembers[0]?.relationship] ?? relationshipColors.Family;
    const completedMembers = familyMembers.filter((member) => hasPersonCompletedPrayerToday(member, today)).length;
    const isFamilyComplete = completedMembers === familyMembers.length;
    const lastReachedDate = familyMembers
      .map((member) => member.lastPrayedDate)
      .filter((date): date is string => Boolean(date))
      .sort()
      .at(-1);

    // v254 (Classic): the household as the People concept draws it —
    // one white card: stacked faces, the family's freshest reach as
    // the headline, urgency riding in place (an emergency countdown
    // pill, else the freshest member's reach pill), and the chevron
    // in its seed-wash circle. Skinned rendering keeps the legacy
    // full-accent card below.
    if (!isSkinned) {
      const reachedLabel = lastReachedDate
        ? `Reached ${new Date(`${lastReachedDate}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`
        : "Never reached";
      const meta = `${reachedLabel} · ${completedMembers} of ${familyMembers.length} prayed today`;
      const stackMembers = familyMembers.slice(0, 3);
      const overflow = familyMembers.length - stackMembers.length;
      // v255: the head row is the mockup's — stacked faces, name,
      // the FULL-TEXT sub-line (no numberOfLines, no ellipsis), and
      // the chevron (v272: the emergency countdown moved out of this
      // row to a little draining pill under the chevron). The 0d/1d
      // day pill v254 carried here is gone; the reach reads in the
      // sub-line's words, as drawn.
      // v489: the head row alone. The group unit's root is the
      // card now (one surface — see renderPeopleFamilyRow), so
      // the face carries no wrapper, no background and no fill of
      // its own: the unit's ONE fill paints behind this row, and
      // the name/meta flips ride its fraction exactly as the
      // retired interior fill's did. The row is also header-only
      // (v487: the progress block rides in the panel — Jonathan
      // never asked for it on the face, and its height on every
      // closed card is what made the groups feel huge).
      return (
          <Pressable onLongPress={() => handleFamilyLongPress(familyMembers)} onPress={() => toggleFamilyExpanded(familyId)} style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 11, paddingHorizontal: 14, paddingVertical: 12 }, pressed && { opacity: 0.85 }]}>
            <View style={{ flexDirection: "row", flex: 0 }}>
              {stackMembers.map((member, stackIdx) => (
                <View key={member.id} style={{ marginLeft: stackIdx === 0 ? 0 : -11, borderWidth: 2.5, borderColor: pmf.card, borderRadius: 20, zIndex: stackMembers.length - stackIdx }}>
                  <AvatarImage id={member.id} name={member.name} gender={member.gender} avatarAsset={member.avatarAsset} photoUri={member.photoUri} size={38} thumbnail fallbackColor={member.accentColor} />
                </View>
              ))}
              {overflow > 0 ? (
                <View style={{ marginLeft: -11, width: 38, height: 38, borderRadius: 19, borderWidth: 2.5, borderColor: pmf.card, backgroundColor: pmf.wash2, alignItems: "center", justifyContent: "center", zIndex: 0 }}>
                  <Text style={{ fontSize: 12, fontWeight: "800", color: pmf.deep }}>+{overflow}</Text>
                </View>
              ) : null}
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <FamilyPourText variant="name" fromColor={pmf.ink} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ fontSize: 15.5, fontWeight: "800", flexShrink: 1 }}>{familyName}</FamilyPourText>
                {isFamilyComplete && <VerifiedBadge />}
              </View>
              <FamilyPourText variant="meta" fromColor={pmf.inkSoft} style={{ fontSize: 12, fontWeight: "600", marginTop: 1 }}>{meta}</FamilyPourText>
            </View>
            {/* v272: the countdown leaves the head row — the little
                draining pill rides in the trailing zone, stacked
                under the chevron, so the name and meta keep the
                column's full width. */}
            <View style={{ alignItems: "center", gap: 5 }}>
              <FamilyChevron expanded={!!isExpanded} color={pmf.deep} wash={pmf.wash} />
              {familyEmergency && emergencyCountdown ? (
                <EmergencyPrayerPill millisRemaining={emergencyCountdown} />
              ) : null}
            </View>
          </Pressable>
      );
    }

    return (
      <ReAnimated.View key={familyId} entering={isSkinned ? FadeInUp.duration(skinMotion.settle.duration).delay(familyIndex * 50).easing(skinMotion.settle.easing) : FadeInUp.duration(300).delay(Math.min(familyIndex, 6) * 35).easing(Easing.bezier(0.2, 0, 0, 1))}>
        <Pressable onLongPress={() => handleFamilyLongPress(familyMembers)} onPress={() => toggleFamilyExpanded(familyId)} style={({ pressed }) => [styles.personCard, { backgroundColor: isExpanded ? (isSkinned ? skinTokens.surface ?? colors.surface : colors.surface) : familyRelationship.accent, overflow: isExpanded ? "hidden" : "visible", borderColor: isExpanded ? `${familyRelationship.accent}55` : familyRelationship.accent, borderWidth: 1.5 }, skinTokens.frame, isExpanded && { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }, pressed && styles.pressed]}>
        {/* Paper: the family card is colored stock — full-strength
            accent, matte grain over it, never a tan wash. */}
        {isSkinned ? <PaperGrainOverlay tone={isExpanded ? "ink" : "light"} /> : null}
        {isExpanded && (
          <ReAnimated.View
            pointerEvents="none"
            style={[
              {

                position: "absolute",

                left: 0,

                right: 0,

                top: 0,

                bottom: 0,

                backgroundColor: familyRelationship.accent,

              },

              cardFillOverlayStyle,
            ]}
          />
        )}
        <View style={styles.personInfo}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <ReAnimated.Text numberOfLines={1} style={[styles.personName, isExpanded ? cardFillTitleStyle : { color: "#FFFFFF" }, { fontSize: 13, lineHeight: 17 }, skinTokens.isEightBit && skinTokens.displayFont ? { fontFamily: skinTokens.displayFont, fontSize: 10, lineHeight: 16 } : null]}>{familyName}</ReAnimated.Text>
            {isFamilyComplete && <VerifiedBadge />}
          </View>
          <ReAnimated.Text numberOfLines={1} style={[styles.personMeta, isExpanded ? cardFillMetaStyle : { color: "#FFFFFF" }, { fontSize: 17, lineHeight: 21, fontWeight: "800", marginTop: 1 }]}>
            {lastReachedDate ? formatIsoDateForDisplay(lastReachedDate) : `${completedMembers} of ${familyMembers.length} complete`}
          </ReAnimated.Text>
          {lastReachedDate && <ReAnimated.Text numberOfLines={1} style={[isExpanded ? cardFillSubStyle : { color: "#FFFFFF" }, { fontSize: 10, lineHeight: 14, fontWeight: "600" }]}>{completedMembers} of {familyMembers.length} complete</ReAnimated.Text>}
        </View>
        {isExpanded ? (
          <View style={{ marginLeft: 8, marginRight: 20, width: 150, height: 58, alignSelf: "center", justifyContent: "center", alignItems: "flex-end" }}>
            <ReAnimated.View style={cardFillAvatarStyle}>
              <StackedAvatar people={familyMembers} size={46} />
            </ReAnimated.View>
          </View>
        ) : (
          <View style={{ marginLeft: 8, marginRight: 20, width: 150, height: 58, alignSelf: "center", justifyContent: "center", alignItems: "flex-end" }}><StackedAvatar people={familyMembers} size={46} /></View>
        )}
        </Pressable>
      </ReAnimated.View>
    );
  };

  const renderPersonCard = (person: Person, index?: number, array?: Person[], seamAfterFamily = false) => {
    const activeEmergencies = getAllActiveEmergencyPrayers(people);
    const personEmergency = activeEmergencies.find((ep) => ep.person.id === person.id);
    const emergencyCountdown = personEmergency ? emergencyCountdowns[personEmergency.item.id] : undefined;
    const daysSince = getDaysSinceLastPrayed(person.lastPrayedDate);
    const reachColor = emergencyCountdown ? "#EF4444" : daysSince === 999 ? "#E7E0EE" : getLastReachedAccentColor(person);
    const reachText = emergencyCountdown ? formatEmergencyPrayerCountdown(emergencyCountdown) : daysSince === 999 ? "—" : formatDaysSinceLastPrayer(daysSince);
    const emergencyProgress = personEmergency ? getEmergencyPrayerProgress(personEmergency.item.emergencyExpiresAt) : 0;
    const reachProgress = emergencyCountdown ? emergencyProgress : getReachProgressRatio(daysSince);
    const isDragged = draggedPersonId === person.id;
    const isExpanded = expandedPersonId === person.id;
    const personIndex = index ?? 0;
    const totalCount = array?.length ?? 1;
    const relationshipStyle = relationshipColors[person.relationship] ?? relationshipColors.Friends;

    return (
      <ReAnimated.View key={person.id} style={[isDragged && { opacity: 0.6 }, seamAfterFamily && { marginTop: ROSTER_HOUSEHOLD_GAP }]} entering={isSkinned ? FadeInUp.duration(skinMotion.settle.duration).delay(personIndex * 50).easing(skinMotion.settle.easing) : FadeInUp.duration(300).delay(Math.min(personIndex, 6) * 35).easing(Easing.bezier(0.2, 0, 0, 1))}>
        <Pressable
          onLongPress={() => handleContactLongPress(person)}
          onPress={() => !isDragged && router.push({ pathname: "/person", params: { personId: person.id } })}
          style={({ pressed }) => [styles.personCard, styles.singlePersonCard, { backgroundColor: isSkinned ? skinTokens.surface ?? colors.surface : colors.surface, borderColor: `${relationshipStyle.accent}65`, borderWidth: 1 }, skinTokens.frame, pressed && !isDragged && styles.pressed, isDragged && { backgroundColor: colors.background }, !isSkinned && { borderRadius: 22, borderWidth: 0, paddingVertical: 11, paddingHorizontal: 14, backgroundColor: pmf.card, shadowColor: pmf.shadow, shadowOpacity: 1, shadowRadius: 5, shadowOffset: { width: 0, height: 2 }, elevation: 2 }]}
        >
          {isSkinned ? <PaperGrainOverlay /> : null}
          {renderAvatar(person, isSkinned ? 48 : 52)}
          <View style={styles.personInfo}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.personName, styles.singlePersonName, skinTokens.displayFont ? { fontFamily: skinTokens.displayFont, fontSize: 11, lineHeight: 17 } : null, !isSkinned ? { color: pmf.ink } : null]}>{person.name}</Text>
              {hasPersonCompletedPrayerToday(person, today) && <VerifiedBadge />}
            </View>
            <Text style={[styles.personMeta, styles.singlePersonMeta, !isSkinned ? { color: pmf.inkSoft } : null]}>
              {formatLastReachedSummary(person)}
            </Text>
          </View>
          <View style={styles.personActions}>
            {!isDragged && (
              <>
                {emergencyCountdown ? (
                  <EmergencyPrayerPill millisRemaining={emergencyCountdown} />
                ) : (
                  <View style={[styles.reachPill, daysSince === 999 && styles.reachPillEmpty, !isSkinned && { backgroundColor: pmf.wash, borderColor: pmf.line }]}>
                    <View style={[styles.reachPillFill, { backgroundColor: reachColor, width: reachProgress === 1 ? "100%" : `${Math.round(reachProgress * 100)}%` }]} />
                    <Text style={[styles.reachPillText, (daysSince === 999 || reachProgress < 0.42) && styles.reachPillTextMuted, !isSkinned ? { color: (daysSince === 999 || reachProgress < 0.42) ? pmf.inkSoft : pmf.ink } : null]}>{reachText}</Text>
                  </View>
                )}
                <Pressable
                  onPress={(event) => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    const position = { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY };
                    const completed = hasPersonCompletedPrayerToday(person, today);
                    if (!completed) { playVerifiedPop(); void awardExperience("scheduled-prayer", `${today}:${person.id}`, position); }
                    else void revokeExperience("scheduled-prayer", `${today}:${person.id}`, position);
                    setPeople((previousPeople) => completed ? unmarkPersonPrayed(previousPeople, person.id) : markPersonPrayed(previousPeople, person.id));
                  }}
                  hitSlop={8}
                  style={({ pressed }) => [{ width: isSkinned ? 22 : 25, height: isSkinned ? 22 : 25, borderRadius: isSkinned ? 11 : 12.5, borderWidth: isSkinned ? 1.5 : 2, borderColor: relationshipStyle.accent, backgroundColor: !isSkinned && hasPersonCompletedPrayerToday(person, today) ? relationshipStyle.accent : "transparent", alignItems: "center", justifyContent: "center" }, pressed && { opacity: 0.65 }]}
                >
                  {hasPersonCompletedPrayerToday(person, today) && <MaterialIcons name={iconName("check")} size={14} color={!isSkinned ? "#FFFFFF" : relationshipStyle.accent} />}
                </Pressable>
              </>
            )}
            {isDragged && (
              <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                <Pressable disabled={personIndex === 0} onPress={() => { handleReorderPeople(personIndex, personIndex - 1); setDraggedPersonId(null); }} style={({ pressed }) => [pressed && { opacity: 0.6 }, personIndex === 0 && { opacity: 0.3 }]}>
                  <MaterialIcons name="arrow-upward" size={28} color="#8B5CF6" />
                </Pressable>
                <Pressable disabled={personIndex === totalCount - 1} onPress={() => { handleReorderPeople(personIndex, personIndex + 1); setDraggedPersonId(null); }} style={({ pressed }) => [pressed && { opacity: 0.6 }, personIndex === totalCount - 1 && { opacity: 0.3 }]}>
                  <MaterialIcons name="arrow-downward" size={28} color="#8B5CF6" />
                </Pressable>
                <Pressable onPress={() => setDraggedPersonId(null)} style={({ pressed }) => [pressed && { opacity: 0.6 }]}>
                  <MaterialIcons name="close" size={24} color="#8B8199" />
                </Pressable>
              </View>
            )}
          </View>
        </Pressable>
      </ReAnimated.View>
    );
  };

  // ─── v254 group builder (Piece C) ───────────────────────────────────────
  // A new flow on the real model: anchor + members + roles + an
  // editable name, created through groupIntoFamily (min 2 enforced
  // there and in the Create button's disabled state; one family per
  // person — people already grouped are disabled rows, as both
  // existing grouping UIs do). Entry: the "New family" item in
  // the People FAB's spring menu (v473 — the Family section
  // head's pill it replaced is gone).
  const derivedFamilyName = (person: Person | undefined) => {
    if (!person) return "";
    const parts = person.name.trim().split(/\s+/);
    return `${parts.length > 1 ? parts[parts.length - 1] : parts[0]} Family`;
  };

  const openGroupBuilder = () => {
    setBuilderStep(1);
    setBuilderAnchorId(null);
    setBuilderName("");
    setBuilderMemberIds([]);
    setBuilderRoles({});
    setBuilderSearch("");
    setShowGroupBuilder(true);
  };

  const pickBuilderAnchor = (person: Person) => {
    setBuilderAnchorId(person.id);
    setBuilderName(derivedFamilyName(person));
    setBuilderRoles((current) => ({ ...current, [person.id]: current[person.id] ?? "Spouse" }));
  };

  const toggleBuilderMember = (personId: string) => {
    setBuilderMemberIds((current) => current.includes(personId) ? current.filter((id) => id !== personId) : [...current, personId]);
    setBuilderRoles((current) => ({ ...current, [personId]: current[personId] ?? "Other" }));
  };

  const createBuilderFamily = () => {
    if (!builderAnchorId || builderMemberIds.length < 1) return;
    const ids = [builderAnchorId, ...builderMemberIds];
    const types: Record<string, FamilyType | undefined> = {};
    ids.forEach((id) => { types[id] = builderRoles[id]; });
    const next = groupIntoFamily(people, ids, types, builderName);
    setPeople(next);
    AsyncStorage.setItem(PEOPLE_STORAGE_KEY, JSON.stringify(normalizePeopleForStorage(next))).catch(() => undefined);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setShowGroupBuilder(false);
  };

  const renderGroupBuilder = () => {
    if (!showGroupBuilder) return null;
    const anchor = people.find((person) => person.id === builderAnchorId);
    const builderPeople = people.slice().sort((a, b) => a.name.localeCompare(b.name));
    const searchNeedle = builderSearch.trim().toLowerCase();
    const matchesSearch = (person: Person) => !searchNeedle || person.name.toLowerCase().includes(searchNeedle);
    const roleBar = (personId: string) => (
      <View style={{ flexDirection: "row", gap: 6, marginLeft: 58, marginTop: 9, marginBottom: 2 }}>
        {(["Spouse", "Child", "Other"] as const).map((role) => {
          const selected = (builderRoles[personId] ?? "Other") === role;
          return (
            <Pressable key={role} onPress={() => setBuilderRoles((current) => ({ ...current, [personId]: role }))} style={({ pressed }) => [{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1.5, borderColor: pm.seed, backgroundColor: selected ? pm.seed : "transparent" }, pressed && { opacity: 0.75 }]}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: selected ? "#FFFFFF" : pm.deep }}>{role}</Text>
            </Pressable>
          );
        })}
      </View>
    );
    const personRow = (person: Person, mode: "anchor" | "member") => {
      const inFamily = Boolean(person.familyId);
      const selected = mode === "anchor" ? builderAnchorId === person.id : builderMemberIds.includes(person.id);
      const disabled = inFamily || (mode === "member" && person.id === builderAnchorId);
      return (
        <View key={person.id}>
          <Pressable
            disabled={disabled}
            onPress={() => mode === "anchor" ? pickBuilderAnchor(person) : toggleBuilderMember(person.id)}
            style={({ pressed }) => [{
              flexDirection: "row", alignItems: "center", gap: 12,
              backgroundColor: pm.card, borderRadius: 20, paddingHorizontal: 13, paddingVertical: 11, marginBottom: 9,
              borderWidth: 1.5, borderColor: selected ? pm.seed : "transparent",
              opacity: disabled ? 0.48 : 1,
              shadowColor: pm.shadow, shadowOpacity: 1, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 1,
            }, pressed && { opacity: 0.8 }]}
          >
            <AvatarImage id={person.id} name={person.name} gender={person.gender} avatarAsset={person.avatarAsset} photoUri={person.photoUri} size={46} thumbnail fallbackColor={person.accentColor} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={{ fontSize: 15.5, fontWeight: "700", color: pm.ink }}>{person.name}</Text>
              <Text numberOfLines={1} style={{ fontSize: 12.5, fontWeight: "600", color: pm.inkSoft, marginTop: 1 }}>{inFamily ? (person.familyName || "In a family") : `${person.relationship} · ${formatLastReachedSummary(person)}`}</Text>
            </View>
            {inFamily ? (
              <View style={{ backgroundColor: pm.wash, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 }}>
                <Text style={{ fontSize: 10.5, fontWeight: "800", letterSpacing: 0.5, color: pm.deep }}>IN A FAMILY</Text>
              </View>
            ) : mode === "anchor" ? (
              <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2.2, borderColor: selected ? pm.seed : pm.wash2, alignItems: "center", justifyContent: "center" }}>
                {selected ? <View style={{ width: 13, height: 13, borderRadius: 6.5, backgroundColor: pm.seed }} /> : null}
              </View>
            ) : person.id === builderAnchorId ? (
              <View style={{ backgroundColor: pm.wash, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 }}>
                <Text style={{ fontSize: 10.5, fontWeight: "800", letterSpacing: 0.5, color: pm.deep }}>HEAD</Text>
              </View>
            ) : (
              <View style={{ width: 26, height: 26, borderRadius: 9, borderWidth: 2.2, borderColor: selected ? pm.seed : pm.wash2, backgroundColor: selected ? pm.seed : "transparent", alignItems: "center", justifyContent: "center" }}>
                {selected ? <MaterialIcons name="check" size={15} color="#FFFFFF" /> : null}
              </View>
            )}
          </Pressable>
          {mode === "member" && selected ? roleBar(person.id) : null}
        </View>
      );
    };

    return (
      <Modal visible={showGroupBuilder} animationType="slide" onRequestClose={() => setShowGroupBuilder(false)}>
        <View style={{ flex: 1, backgroundColor: pm.ground }}>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 24 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingBottom: 12 }}>
              <Pressable onPress={() => builderStep === 2 ? setBuilderStep(1) : setShowGroupBuilder(false)} style={({ pressed }) => [{ width: 38, height: 38, borderRadius: 19, backgroundColor: pm.wash, alignItems: "center", justifyContent: "center" }, pressed && { opacity: 0.75 }]}>
                <MaterialIcons name="chevron-left" size={22} color={pm.deep} />
              </Pressable>
              <Text style={{ flex: 1, fontSize: 20, fontWeight: "800", color: pm.ink }}>{builderStep === 1 ? "New Family" : "Add Members"}</Text>
              <Pressable onPress={() => setShowGroupBuilder(false)} style={({ pressed }) => [{ width: 38, height: 38, borderRadius: 19, backgroundColor: pm.wash, alignItems: "center", justifyContent: "center" }, pressed && { opacity: 0.75 }]}>
                <MaterialIcons name="close" size={20} color={pm.deep} />
              </Pressable>
            </View>

            <PeopleEntrance key={`builder-step-${builderStep}`} fromX={builderStep === 2 ? 30 : -30}>
            {builderStep === 1 ? (
              <>
                <Text style={{ fontSize: 11.5, fontWeight: "800", letterSpacing: 1.1, color: pm.inkSoft, marginHorizontal: 2, marginTop: 4, marginBottom: 8 }}>START WITH — THE HEAD OF THE FAMILY</Text>
                {builderPeople.filter(matchesSearch).map((person) => personRow(person, "anchor"))}
                <Text style={{ fontSize: 11.5, fontWeight: "800", letterSpacing: 1.1, color: pm.inkSoft, marginHorizontal: 2, marginTop: 16, marginBottom: 8 }}>FAMILY NAME</Text>
                <View style={{ backgroundColor: pm.card, borderWidth: 1.6, borderColor: pm.seed, borderRadius: 14, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 10 }}>
                  <Text style={{ position: "absolute", top: -8, left: 10, backgroundColor: pm.ground, paddingHorizontal: 5, fontSize: 11, fontWeight: "700", letterSpacing: 0.4, color: pm.deep }}>NAME</Text>
                  <TextInput value={builderName} onChangeText={setBuilderName} placeholder="Family name" placeholderTextColor={pm.inkSoft} returnKeyType="done" style={{ fontSize: 17, fontWeight: "700", color: pm.ink, padding: 0 }} />
                  <Text style={{ fontSize: 12, fontWeight: "600", color: pm.inkSoft, marginTop: 2 }}>{anchor ? `From ${anchor.name}'s last name — tap to rename` : "Pick the head and the name fills in"}</Text>
                </View>
                <Text style={{ fontSize: 11.5, fontWeight: "800", letterSpacing: 1.1, color: pm.inkSoft, marginHorizontal: 2, marginTop: 16, marginBottom: 8 }}>KIND OF GROUP</Text>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: pm.seed, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9 }}>
                    <MaterialIcons name="home" size={15} color="#FFFFFF" />
                    <Text style={{ fontSize: 13.5, fontWeight: "700", color: "#FFFFFF" }}>Family</Text>
                  </View>
                  <View style={{ backgroundColor: pm.wash, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9 }}>
                    <Text style={{ fontSize: 13.5, fontWeight: "700", color: pm.inkSoft }}>Only kind of group</Text>
                  </View>
                </View>
                <Pressable disabled={!builderAnchorId} onPress={() => setBuilderStep(2)} style={({ pressed }) => [{ marginTop: 22, backgroundColor: pm.seed, borderRadius: 999, paddingVertical: 15, alignItems: "center", opacity: !builderAnchorId ? 0.45 : pressed ? 0.85 : 1, shadowColor: pm.shadow, shadowOpacity: 1, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 3 }]}>
                  <Text style={{ fontSize: 15, fontWeight: "800", color: "#FFFFFF" }}>Continue — add members</Text>
                </Pressable>
              </>
            ) : (
              <>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 9, backgroundColor: pm.wash, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 11, marginBottom: 12 }}>
                  <MaterialIcons name="search" size={18} color={pm.inkSoft} />
                  <TextInput value={builderSearch} onChangeText={setBuilderSearch} placeholder="Search your people…" placeholderTextColor={pm.inkSoft} returnKeyType="search" style={{ flex: 1, fontSize: 14, fontWeight: "600", color: pm.ink, padding: 0 }} />
                </View>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 6 }}>
                  {anchor ? (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: pm.wash, borderRadius: 999, paddingLeft: 5, paddingRight: 11, paddingVertical: 5 }}>
                      <AvatarImage id={anchor.id} name={anchor.name} gender={anchor.gender} avatarAsset={anchor.avatarAsset} photoUri={anchor.photoUri} size={26} thumbnail fallbackColor={anchor.accentColor} />
                      <Text style={{ fontSize: 13, fontWeight: "700", color: pm.washInk }}>{anchor.name.split(" ")[0]} · Head</Text>
                    </View>
                  ) : null}
                  {builderMemberIds.map((id) => people.find((person) => person.id === id)).filter(Boolean).map((person) => (
                    <PeopleEntrance key={person!.id}>
                      <Pressable onPress={() => toggleBuilderMember(person!.id)} style={{ flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: pm.wash, borderRadius: 999, paddingLeft: 5, paddingRight: 11, paddingVertical: 5 }}>
                        <AvatarImage id={person!.id} name={person!.name} gender={person!.gender} avatarAsset={person!.avatarAsset} photoUri={person!.photoUri} size={26} thumbnail fallbackColor={person!.accentColor} />
                        <Text style={{ fontSize: 13, fontWeight: "700", color: pm.washInk }}>{person!.name.split(" ")[0]}</Text>
                        <MaterialIcons name="close" size={14} color={pm.deep} />
                      </Pressable>
                    </PeopleEntrance>
                  ))}
                </View>
                {anchor ? (
                  <View style={{ marginBottom: 4 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: pm.wash, borderRadius: 20, paddingHorizontal: 13, paddingVertical: 11 }}>
                      <AvatarImage id={anchor.id} name={anchor.name} gender={anchor.gender} avatarAsset={anchor.avatarAsset} photoUri={anchor.photoUri} size={46} thumbnail fallbackColor={anchor.accentColor} />
                      <View style={{ flex: 1 }}>
                        <Text numberOfLines={1} style={{ fontSize: 15.5, fontWeight: "700", color: pm.ink }}>{anchor.name}</Text>
                        <Text style={{ fontSize: 12.5, fontWeight: "600", color: pm.inkSoft, marginTop: 1 }}>Head of the family</Text>
                      </View>
                    </View>
                    {roleBar(anchor.id)}
                  </View>
                ) : null}
                <Text style={{ fontSize: 11.5, fontWeight: "800", letterSpacing: 1.1, color: pm.inkSoft, marginHorizontal: 2, marginTop: 10, marginBottom: 8 }}>YOUR PEOPLE</Text>
                {builderPeople.filter((person) => person.id !== builderAnchorId).filter(matchesSearch).map((person) => personRow(person, "member"))}
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginHorizontal: 2, marginTop: 14, marginBottom: 10 }}>
                  <Text style={{ fontSize: 14, fontWeight: "800", color: pm.ink }}><Text style={{ color: pm.deep }}>{1 + builderMemberIds.length}</Text> people in this family</Text>
                  <Text style={{ fontSize: 14, fontWeight: "700", color: pm.inkSoft }}>{builderName}</Text>
                </View>
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <Pressable onPress={() => setBuilderStep(1)} style={({ pressed }) => [{ flex: 0, paddingHorizontal: 26, backgroundColor: pm.wash, borderRadius: 999, paddingVertical: 15, alignItems: "center" }, pressed && { opacity: 0.85 }]}>
                    <Text style={{ fontSize: 15, fontWeight: "800", color: pm.deep }}>Back</Text>
                  </Pressable>
                  <Pressable disabled={builderMemberIds.length < 1} onPress={createBuilderFamily} style={({ pressed }) => [{ flex: 1, backgroundColor: pm.seed, borderRadius: 999, paddingVertical: 15, alignItems: "center", opacity: builderMemberIds.length < 1 ? 0.45 : pressed ? 0.85 : 1, shadowColor: pm.shadow, shadowOpacity: 1, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 3 }]}>
                    <Text style={{ fontSize: 15, fontWeight: "800", color: "#FFFFFF" }}>Create Family</Text>
                  </Pressable>
                </View>
              </>
            )}
            </PeopleEntrance>
          </ScrollView>
        </View>
      </Modal>
    );
  };

  // ─── v254 front door (People concept v2) ────────────────────────────────
  // The state cards ride ABOVE the roster: the roster keeps its own
  // order (types, households) and these cards carry the day's state.
  const renderPeopleAppBar = () => (
    <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", paddingHorizontal: 18, paddingTop: 4, paddingBottom: 10 }}>
      <View>
        <Text style={{ fontSize: 27, fontWeight: "800", letterSpacing: -0.5, color: pmf.ink }}>People</Text>
        <Text style={{ fontSize: 12.5, fontWeight: "600", color: pmf.inkSoft, marginTop: 1 }}>
          {todayDate.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
        </Text>
      </View>
      <AttentionBell
        people={people}
        family={pmf}
        onOpenPerson={(personId) => router.push({ pathname: "/person", params: { personId } })}
        onPrayToday={openPrayerSession}
      />
    </View>
  );

  // v284: the skinny cards — a lapsed emergency/praise waits in its
  // own slot (under the live banner of its kind) at a fraction of the
  // full card's height: face, name, kind + title, and his two doors,
  // Renew and Delete. The dress is the kind's own family washed over
  // the card (redWash / goldTint from the derived People family —
  // seed × appearance, never a pinned full-strength card), muted the
  // way a waiting thing should be. The swap on Renew/Delete is
  // instant and state-derived: renew the stamp and the full banner
  // above takes the person back; the skinny card simply stops
  // deriving. No animation gate stands between him and the record.
  // v494 (his Nov 11 pick — renew-card-v1, last frame): the kind's
  // skinny rows share ONE box now — the wash surface at radius 20,
  // rows separated by a hairline in a deeper tint of the same wash
  // ("Emergency with emergency, and praise with praise"). The row
  // content, dress and doors are v284's exactly; only the container
  // changed. A lone entry gets the same box, one row, no hairline.
  const renderLapsedCards = (kind: "emergency" | "praise") => {
    const entries = lapsedTimedPrayers.filter((entry) => entry.kind === kind);
    if (entries.length === 0) return null;
    const wash = kind === "emergency" ? pmf.redWash : pmf.goldTint;
    const hairline = kind === "emergency" ? mix(pmf.redWash, PEOPLE_EMERGENCY_RED, 0.18) : mix(pmf.goldTint, pmf.gold, 0.35);
    return (
      <View testID={`lapsed-group-${kind}`} style={{ backgroundColor: wash, borderRadius: 20, overflow: "hidden", marginHorizontal: 16, marginTop: 12 }}>
        {entries.map((entry, entryIndex) => {
          const isEmergency = entry.kind === "emergency";
          const deep = isEmergency ? bibleAccentInk(PEOPLE_EMERGENCY_RED, pmf.redWash) : pmf.goldDeep;
          const title = isEmergency ? entry.title : getPraiseDisplay(entry.person).headline;
          return (
            <View
              key={`${entry.person.id}:${entry.kind}:${entry.item?.id ?? "person"}`}
              style={{ paddingHorizontal: 14, paddingVertical: 11, flexDirection: "row", alignItems: "center", gap: 11, borderTopWidth: entryIndex === 0 ? 0 : 1, borderTopColor: hairline }}
            >
              <AvatarImage id={entry.person.id} name={entry.person.name} gender={entry.person.gender} avatarAsset={entry.person.avatarAsset} photoUri={entry.person.photoUri} size={36} thumbnail fallbackColor={entry.person.accentColor} style={{ borderRadius: 18 }} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text numberOfLines={1} style={{ fontSize: 13.5, fontWeight: "800", color: pmf.ink }}>{entry.person.name}</Text>
                <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: "700", color: deep, marginTop: 1 }}>
                  {isEmergency ? "Emergency" : "Praise"} · {title}
                </Text>
              </View>
              <Pressable
                onPress={() => handleRenewLapsed(entry)}
                style={({ pressed }) => [{ backgroundColor: isEmergency ? PEOPLE_EMERGENCY_RED : pmf.gold, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 }, pressed && { opacity: 0.85 }]}
              >
                <Text style={{ fontSize: 12.5, fontWeight: "800", color: isEmergency ? "#FFFFFF" : PEOPLE_GOLD_PILL_INK }}>Renew</Text>
              </Pressable>
              <Pressable
                onPress={() => handleDeleteLapsed(entry)}
                style={({ pressed }) => [{ backgroundColor: pmf.card, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 }, pressed && { opacity: 0.85 }]}
              >
                <Text style={{ fontSize: 12.5, fontWeight: "800", color: pmf.inkSoft }}>Delete</Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    );
  };

  // v435 — the emergency banner's row motion (EC-4, his Nov 4
  // pick): a row opens or closes on ONE 300ms timing over
  // PEOPLE_ENTRANCE_EASING as an emergency arrives or expires —
  // no other motion — and reduced motion swaps the set instantly.
  // The bookkeeping mirrors the v262 tray's arrangement: values
  // and measurements in refs, the rendered row set in state. The
  // active set itself is recomputed from `people` on every render
  // (the read the v256 banner always made, soonest-expiring
  // first); a closing row keeps its last entry in a ref so the
  // close never renders a hole.
  const [emergencyRowsReducedMotion, setEmergencyRowsReducedMotion] = useState(false);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => { if (live) setEmergencyRowsReducedMotion(value); })
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setEmergencyRowsReducedMotion);
    return () => { live = false; subscription.remove(); };
  }, []);
  const activeEmergencyEntries = getAllActiveEmergencyPrayers(people)
    .slice()
    .sort((a, b) => new Date(a.item.emergencyExpiresAt ?? 0).getTime() - new Date(b.item.emergencyExpiresAt ?? 0).getTime());
  const activeEmergencyKeys = activeEmergencyEntries.map((entry) => emergencyRowKey(entry)).join("|");
  const [emergencyRenderedKeys, setEmergencyRenderedKeys] = useState<string[]>([]);
  const [emergencyRowPhases, setEmergencyRowPhases] = useState<Record<string, "entering" | "leaving">>({});
  const emergencyRenderedKeysRef = useRef<string[]>([]);
  const emergencyRowPhasesRef = useRef<Record<string, "entering" | "leaving">>({});
  const emergencyRowDataRef = useRef(new Map<string, EmergencyEntry>());
  const emergencyRowHeightRef = useRef(new Map<string, Animated.Value>());
  const emergencyRowOpacityRef = useRef(new Map<string, Animated.Value>());
  const emergencyRowNaturalRef = useRef(new Map<string, number>());
  const emergencyRowAnimRef = useRef(new Map<string, Animated.CompositeAnimation>());
  const emergencyRowStartedRef = useRef(new Set<string>());
  activeEmergencyEntries.forEach((entry) => {
    emergencyRowDataRef.current.set(emergencyRowKey(entry), entry);
  });
  const setEmergencyRowPhase = (key: string, phase: "entering" | "leaving" | undefined) => {
    if (phase) emergencyRowPhasesRef.current[key] = phase;
    else delete emergencyRowPhasesRef.current[key];
    setEmergencyRowPhases({ ...emergencyRowPhasesRef.current });
  };
  const emergencyRowValues = (key: string, fromHeight: number) => {
    let height = emergencyRowHeightRef.current.get(key);
    if (!height) {
      height = new Animated.Value(fromHeight);
      emergencyRowHeightRef.current.set(key, height);
    }
    let opacity = emergencyRowOpacityRef.current.get(key);
    if (!opacity) {
      opacity = new Animated.Value(fromHeight === 0 ? 0 : 1);
      emergencyRowOpacityRef.current.set(key, opacity);
    }
    return { height, opacity };
  };
  const startEmergencyRowOpen = (key: string) => {
    if (emergencyRowStartedRef.current.has(key)) return;
    const natural = emergencyRowNaturalRef.current.get(key);
    if (!natural) return;
    emergencyRowStartedRef.current.add(key);
    emergencyRowAnimRef.current.get(key)?.stop();
    const { height, opacity } = emergencyRowValues(key, 0);
    const anim = Animated.parallel([
      Animated.timing(height, { toValue: natural, duration: EMERGENCY_ROW_MOTION_MS, easing: RnEasing.bezier(...PEOPLE_ENTRANCE_EASING), useNativeDriver: false }),
      Animated.timing(opacity, { toValue: 1, duration: EMERGENCY_ROW_MOTION_MS, easing: RnEasing.bezier(...PEOPLE_ENTRANCE_EASING), useNativeDriver: false }),
    ]);
    emergencyRowAnimRef.current.set(key, anim);
    anim.start(({ finished }) => {
      if (emergencyRowAnimRef.current.get(key) === anim) emergencyRowAnimRef.current.delete(key);
      emergencyRowStartedRef.current.delete(key);
      if (finished && emergencyRowPhasesRef.current[key] === "entering") setEmergencyRowPhase(key, undefined);
    });
  };
  const startEmergencyRowClose = (key: string) => {
    emergencyRowAnimRef.current.get(key)?.stop();
    emergencyRowAnimRef.current.delete(key);
    emergencyRowStartedRef.current.delete(key);
    const natural = emergencyRowNaturalRef.current.get(key) ?? 0;
    const { height, opacity } = emergencyRowValues(key, natural);
    setEmergencyRowPhase(key, "leaving");
    const anim = Animated.parallel([
      Animated.timing(height, { toValue: 0, duration: EMERGENCY_ROW_MOTION_MS, easing: RnEasing.bezier(...PEOPLE_ENTRANCE_EASING), useNativeDriver: false }),
      Animated.timing(opacity, { toValue: 0, duration: EMERGENCY_ROW_MOTION_MS, easing: RnEasing.bezier(...PEOPLE_ENTRANCE_EASING), useNativeDriver: false }),
    ]);
    emergencyRowAnimRef.current.set(key, anim);
    anim.start(({ finished }) => {
      if (emergencyRowAnimRef.current.get(key) === anim) emergencyRowAnimRef.current.delete(key);
      if (!finished) return;
      setEmergencyRowPhase(key, undefined);
      emergencyRowDataRef.current.delete(key);
      emergencyRowHeightRef.current.delete(key);
      emergencyRowOpacityRef.current.delete(key);
      emergencyRowNaturalRef.current.delete(key);
      const next = emergencyRenderedKeysRef.current.filter((renderedKey) => renderedKey !== key);
      emergencyRenderedKeysRef.current = next;
      setEmergencyRenderedKeys(next);
    });
  };
  const handleEmergencyRowLayout = (key: string, height: number) => {
    if (height <= 0) return;
    emergencyRowNaturalRef.current.set(key, height);
    if (emergencyRowPhasesRef.current[key] === "entering") startEmergencyRowOpen(key);
  };
  useEffect(() => {
    const activeKeys = activeEmergencyKeys === "" ? [] : activeEmergencyKeys.split("|");
    const { keys, entering, leaving } = reconcileEmergencyRows(emergencyRenderedKeysRef.current, activeKeys);
    emergencyRenderedKeysRef.current = keys;
    setEmergencyRenderedKeys(keys);
    if (emergencyRowsReducedMotion) {
      // Instant settle: entering rows simply stand; leaving rows
      // unmount now, their data released.
      if (leaving.length > 0) {
        const settled = keys.filter((key) => !leaving.includes(key));
        emergencyRenderedKeysRef.current = settled;
        setEmergencyRenderedKeys(settled);
        leaving.forEach((key) => {
          emergencyRowAnimRef.current.get(key)?.stop();
          emergencyRowAnimRef.current.delete(key);
          emergencyRowDataRef.current.delete(key);
          setEmergencyRowPhase(key, undefined);
        });
      }
      return;
    }
    leaving.forEach((key) => startEmergencyRowClose(key));
    entering.forEach((key) => {
      emergencyRowAnimRef.current.get(key)?.stop();
      emergencyRowAnimRef.current.delete(key);
      emergencyRowStartedRef.current.delete(key);
      const { height, opacity } = emergencyRowValues(key, 0);
      height.setValue(0);
      opacity.setValue(0);
      setEmergencyRowPhase(key, "entering");
    });
    // A row that came back mid-close reopens from where it stands.
    keys.forEach((key) => {
      if (!entering.includes(key) && !leaving.includes(key) && emergencyRowPhasesRef.current[key] === "leaving") {
        setEmergencyRowPhase(key, "entering");
        startEmergencyRowOpen(key);
      }
    });
    // The row helpers above are render-scope closures over refs —
    // they are stable in every way that matters here; the effect
    // keys on the active set and the reduced-motion flag alone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeEmergencyKeys, emergencyRowsReducedMotion]);

  // v521: the card's red surface takes the shell's MEASURED size
  // (lib/emergency-rows has the whole story): the shell's onLayout
  // records every box the content reaches — the first layout, and
  // each height the card grows through as renewed rows open — and
  // the fill below is handed that size explicitly, so it covers
  // every row the shell contains. Until the first measurement the
  // fill keeps the plain percentage form (its first layout is the
  // one a fresh start makes); the size clears when the banner
  // unmounts, so a later banner measures fresh.
  const [emergencyCardSurfaceSize, setEmergencyCardSurfaceSize] = useState<EmergencyCardSurfaceSize | null>(null);
  const handleEmergencyCardLayout = (width: number, height: number) => {
    setEmergencyCardSurfaceSize((prev) => nextEmergencyCardSurfaceSize(prev, { width, height }));
  };
  useEffect(() => {
    if (emergencyRenderedKeys.length === 0) setEmergencyCardSurfaceSize(null);
  }, [emergencyRenderedKeys]);

  const renderEmergencyBanner = () => {
    const emergencies = activeEmergencyEntries;
    if (emergencyRenderedKeys.length === 0) return null;
    // v435 (his Nov 4 pick — EC-3 Concept 2, EC-4 motion): the
    // banner is ONE card and every active emergency stands in it
    // as a row — avatar, person, need, its own countdown, its own
    // Pray now — soonest-expiring first, the order the entries
    // arrive in. The v256–v434 carousel is retired for this card
    // (the praise banner below keeps the shell): with emergencies
    // this few, everything urgent stays where he can see it, and
    // nothing rotates. The card body was never a tap target under
    // the carousel — only its Pray now acted — and the rows keep
    // exactly that: row bodies are inert, each row's Pray now
    // opens the focused session for that row's person. One active
    // emergency = the same box with one row; none = no banner.
    const peopleFocused = activeTab === "people" || activeTab === "home";
    return (
      <PeopleEntrance index={0} emphasis>
        <View style={{ marginHorizontal: 16 }}>
          <View
            onLayout={(event) => handleEmergencyCardLayout(event.nativeEvent.layout.width, event.nativeEvent.layout.height)}
            style={{ borderRadius: 26, overflow: "hidden", shadowColor: "#991B1B", shadowOpacity: 0.32, shadowRadius: 13, shadowOffset: { width: 0, height: 6 }, elevation: 6 }}
          >
            {/* v521: once the shell has been measured, the fill is
                sized by that measurement outright — never left as
                a percentage of the shell it must cover (the renew
                break: the percentage surface kept its first,
                header + one-row size while renewed rows grew the
                card beneath it). */}
            <Svg style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} {...(emergencyCardSurfaceSize ? { width: emergencyCardSurfaceSize.width, height: emergencyCardSurfaceSize.height } : {})}>
              <Defs>
                <LinearGradient id="v254EmergencyGrad" x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0" stopColor="#B91C1C" />
                  <Stop offset="0.55" stopColor="#991B1B" />
                  <Stop offset="1" stopColor="#7F1D1D" />
                </LinearGradient>
              </Defs>
              <SvgRect x="0" y="0" width="100%" height="100%" fill="url(#v254EmergencyGrad)" />
            </Svg>
            <View pointerEvents="none" style={{ position: "absolute", top: -46, right: -30, width: 150, height: 150, borderRadius: 75, backgroundColor: "rgba(255,255,255,0.10)" }} />
            {/* v267: the card LIVES — a soft red edge glow
                breathing inside the clip, and the status dot
                pulsing in its halo (kit components; calm,
                native driver, static under reduced motion or
                when People isn't the focused tab). */}
            <EmergencyBreathGlow active={peopleFocused} />
            <View style={{ paddingHorizontal: 18, paddingTop: 16, paddingBottom: 15 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: "rgba(252,165,165,0.28)", alignItems: "center", justifyContent: "center" }}>
                  <EmergencyLiveDot active={peopleFocused} />
                </View>
                <Text style={{ fontSize: 11, fontWeight: "800", letterSpacing: 1.4, color: "#FFFFFF" }}>
                  EMERGENCY · {emergencies.length} ACTIVE
                </Text>
              </View>
              {emergencyRenderedKeys.map((key, rowIndex) => {
                const entry = emergencyRowDataRef.current.get(key);
                if (!entry) return null;
                const phase = emergencyRowPhases[key];
                const leftRaw = formatHoursLeft(entry.item.emergencyExpiresAt ?? "", new Date());
                const leftText = `${leftRaw.charAt(0).toUpperCase()}${leftRaw.slice(1)} of 24`;
                const rowBody = (
                  <View
                    onLayout={(event) => handleEmergencyRowLayout(key, event.nativeEvent.layout.height)}
                    style={{ flexDirection: "row", gap: 11, paddingVertical: 11, borderTopWidth: rowIndex === 0 ? 0 : 1, borderTopColor: "rgba(255,255,255,0.22)" }}
                  >
                    <AvatarImage id={entry.person.id} name={entry.person.name} gender={entry.person.gender} avatarAsset={entry.person.avatarAsset} photoUri={entry.person.photoUri} size={44} thumbnail fallbackColor={entry.person.accentColor} style={{ borderWidth: 2, borderColor: "rgba(255,255,255,0.75)", borderRadius: 22 }} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text numberOfLines={1} style={{ fontSize: 11, fontWeight: "800", letterSpacing: 1.1, color: "rgba(255,255,255,0.85)" }}>{entry.person.name.toUpperCase()}</Text>
                      <Text numberOfLines={2} style={{ fontSize: 16.5, fontWeight: "800", lineHeight: 21, color: "#FFFFFF" }}>{entry.item.title}</Text>
                      {!!entry.item.note && (
                        <Text numberOfLines={2} style={{ fontSize: 13, fontWeight: "600", lineHeight: 17, color: "#FEE2E2", marginTop: 2 }}>{entry.item.note}</Text>
                      )}
                      <Text style={{ fontSize: 12.5, fontWeight: "600", color: "#FECACA", marginTop: 1 }}>{leftText}</Text>
                    </View>
                    <Pressable onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); openFocusedPrayerSession(entry.person.id, "emergency"); }} style={({ pressed }) => [{ alignSelf: "center", backgroundColor: "#FFFFFF", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7, shadowColor: "#000", shadowOpacity: 0.18, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 3 }, pressed && { opacity: 0.85 }]}>
                      <Text style={{ fontSize: 12.5, fontWeight: "800", color: "#991B1B" }}>Pray now</Text>
                    </Pressable>
                  </View>
                );
                if (!phase) {
                  return <View key={key}>{rowBody}</View>;
                }
                const { height, opacity } = emergencyRowValues(key, phase === "entering" ? 0 : (emergencyRowNaturalRef.current.get(key) ?? 0));
                return (
                  <Animated.View key={key} style={{ height, opacity, overflow: "hidden" }}>
                    {rowBody}
                  </Animated.View>
                );
              })}
            </View>
          </View>
        </View>
      </PeopleEntrance>
    );
  };

  // v261: the What's Next thumbnail — the item's bespoke keyword
  // scene through the ACTIVE SKIN's own scene router (the schedule's
  // routing, shrunk into a 40px rounded-square container). Classic
  // wears the keyword map's own artwork language: the entry's color
  // + icon. No keyword (or a todo's own icon only) falls back to a
  // tonal container with an icon — never a blank box.
  const renderWhatsNextThumb = (item: WhatsNextItem) => {
    const thumbFrame = { width: 40, height: 40, borderRadius: 12, overflow: "hidden" as const };
    if (item.keyword) {
      const scene = skinTokens.isPaper
        ? paperKeywordSceneFor(item.keyword.label, item.title)
        : skinTokens.isEightBit
          ? pixelKeywordSceneFor(item.keyword.label, item.title)
          : skinTokens.isTerminal
            ? terminalKeywordSceneFor(item.keyword.label, item.title)
            : null;
      if (scene) {
        return <View style={thumbFrame}>{scene}</View>;
      }
      return (
        <View style={[thumbFrame, { backgroundColor: item.keyword.bgColor, alignItems: "center", justifyContent: "center" }]}>
          <MaterialIcons name={item.keyword.icon as any} size={20} color="#FFFFFF" />
        </View>
      );
    }
    return (
      <View style={[thumbFrame, { backgroundColor: pmf.wash, alignItems: "center", justifyContent: "center" }]}>
        <MaterialIcons name={(item.icon as any) ?? "calendar-month"} size={20} color={pmf.deep} />
      </View>
    );
  };

  // v261 "The Card Becomes the Prayer" (mockup praytoday-action-
  // card-v3, Stage 3): when the day's whole list is prayed, the
  // queue card's resting form is the ANNOUNCEMENT — a check chip,
  // "Pray Today complete", the count. With a next timed thing left
  // today it carries the What's Next row under a hairline and the
  // whole card doors to Schedule; with nothing left it is just the
  // slim stadium bar, and tapping it reopens the session (the
  // pray-again path). Derived from dailyPrayerProgress at render —
  // un-mark someone and the face-row card simply returns.
  const renderQueueCompleteCard = (prayed: number, total: number) => {
    const headerRow = (
      <View style={{ flexDirection: "row", alignItems: "center", gap: 11 }}>
        <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: "#2E7D4F", alignItems: "center", justifyContent: "center" }}>
          <MaterialIcons name="check" size={16} color="#FFFFFF" />
        </View>
        <Text style={{ flex: 1, fontSize: 14.5, fontWeight: "800", color: pmf.ink }}>Pray Today complete</Text>
        <Text style={{ fontSize: 12, fontWeight: "600", color: pmf.inkSoft }}>{prayed} of {total}</Text>
      </View>
    );
    if (!whatsNext) {
      return (
        <PeopleEntrance index={1}>
          <Pressable
            onPress={openPrayerSession}
            style={({ pressed }) => [{ backgroundColor: pmf.card, borderRadius: 999, paddingHorizontal: 17, paddingVertical: 16, marginHorizontal: 16, marginTop: 12, shadowColor: pmf.shadow, shadowOpacity: 1, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 4 }, pressed && { opacity: 0.85 }]}
          >
            {headerRow}
          </Pressable>
        </PeopleEntrance>
      );
    }
    return (
      <PeopleEntrance index={1}>
        <Pressable
          onPress={() => setActiveTab("schedule")}
          style={({ pressed }) => [{ backgroundColor: pmf.card, borderRadius: 26, paddingHorizontal: 17, paddingVertical: 15, marginHorizontal: 16, marginTop: 12, shadowColor: pmf.shadow, shadowOpacity: 1, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 4 }, pressed && { opacity: 0.85 }]}
        >
          {headerRow}
          <View style={{ height: 1, backgroundColor: pmf.line, marginTop: 13 }} />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 13 }}>
            {renderWhatsNextThumb(whatsNext)}
            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={{ alignSelf: "flex-start", backgroundColor: pmf.seed, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 }}>
                <Text style={{ fontSize: 10, fontWeight: "900", letterSpacing: 0.8, color: "#FFFFFF" }}>UP NEXT</Text>
              </View>
              <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: "800", color: pmf.ink, marginTop: 5 }}>{whatsNext.title}</Text>
              <Text style={{ fontSize: 12, fontWeight: "600", color: pmf.inkSoft, marginTop: 1 }}>{whatsNext.timeLabel}</Text>
            </View>
            <MaterialIcons name="chevron-right" size={22} color={pmf.inkSoft} />
          </View>
        </Pressable>
      </PeopleEntrance>
    );
  };

  const renderQueueCard = () => {
    const { prayed, total } = dailyPrayerProgress;
    if (total === 0 && prayTodayList.length === 0) return null;
    const pct = total > 0 ? Math.round((prayed / total) * 100) : 0;
    // v255: the queue is the FULL pray-today list (getPrayTodayList),
    // prayed faces included with their "Prayed" status — as drawn.
    // v254 read the story bar's visible list, which settles people
    // out as they are prayed, so the queue emptied as the day was
    // finished. v256: the story bar is GONE (his call — it duplicated
    // this card), so the queue is the page's one face row and its
    // faces carry the bar's tap: tap marks prayed with the pending
    // undo, exactly the bar's semantics.
    const queueFaces = sortQueueFaces(prayTodayList, today);
    // v260 "See Everyone on the List" (his Oct 26 ask — he couldn't
    // see who the +14 were): the static +N tile is GONE. Collapsed,
    // the face row is a horizontal ScrollView over the FULL list —
    // fixed-width columns, so the next face peeks half-cut at the
    // card's right edge as the scroll cue. The header's expand
    // button (only when the list runs past five) swaps the row for
    // a wrapped 5-column grid of everyone; the card grows and the
    // page scroll carries it. ONE shared face renderer serves both
    // modes — same ring, same check, same first name/status, same
    // tap (mark prayed / pending undo). All colors stay pmf roles:
    // derive, never pin.
    // v262: two corrections from his device verdict. (1) The +N
    // circle RETURNS at the end of the collapsed row — he liked it;
    // what he hated was that it was dead. It is the pre-v260 tile
    // again (dashed pmf.wash2 ring, "+{length − 5}", "More") but a
    // Pressable now: tapping it opens the tray, same toggle as the
    // header chevron. (2) The swap itself now ANIMATES — the tray
    // window's height is one 320ms timing on the entrance curve
    // (toggleQueueExpanded / handleQueueTrayContentLayout, above),
    // the chevron rotates on the same progress instead of swapping
    // glyphs, and grid faces stagger in on per-face slices of that
    // progress. The v261 footer below is untouched.
    // v261: a finished day swaps the face row for the announcement
    // card (mockup Stage 3) — renderQueueCompleteCard, above.
    if (total > 0 && prayed >= total) {
      return renderQueueCompleteCard(prayed, total);
    }
    const canExpandQueue = queueFaces.length > 5;
    // v262: the returned tile's count — the faces past the first
    // five (his 19-person day reads +14, the number he asked about).
    const moreCount = queueFaces.length - 5;
    const renderQueueFace = (person: Person, columnStyle: ViewStyle) => {
      const done = hasPersonCompletedPrayerToday(person, today);
      const isPending = pendingPrayerIds.includes(person.id);
      const faceBody = (
        <>
          <View style={{ width: 47, height: 47, borderRadius: 23.5, borderWidth: 2, borderColor: done || isPending ? pmf.seed : pmf.wash2, alignItems: "center", justifyContent: "center" }}>
            <AvatarImage id={person.id} name={person.name} gender={person.gender} avatarAsset={person.avatarAsset} photoUri={person.photoUri} size={43} thumbnail fallbackColor={person.accentColor} />
            {done || isPending ? (
              <View style={{ position: "absolute", bottom: -2, right: -2, width: 17, height: 17, borderRadius: 8.5, backgroundColor: "#2E7D4F", borderWidth: 2, borderColor: pmf.card, alignItems: "center", justifyContent: "center" }}>
                <MaterialIcons name="check" size={9} color="#FFFFFF" />
              </View>
            ) : null}
          </View>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ fontSize: 11, fontWeight: "700", color: pmf.ink, marginTop: 5 }}>{queueFirstName(person.name)}</Text>
          {isPending ? (
            <View style={{ marginTop: 2 }}>
              <UndoCountdownTimer color={pmf.deep} variant="pill" />
            </View>
          ) : (
            <Text numberOfLines={1} style={{ fontSize: 10, fontWeight: "600", color: pmf.inkSoft }}>{queueFaceStatus(person, done)}</Text>
          )}
        </>
      );
      // v262: in the grid, each face rides its own staggered slice
      // of the tray's shared open progress (the people-entrance
      // pattern: capped per-item offset, fade + rise, no springs) —
      // as the window's height opens, the faces settle in one by
      // one; on collapse the row returns and they simply ride down.
      const staggerStart = Math.min(queueFaces.indexOf(person), PEOPLE_ENTRANCE_STAGGER_CAP) * 0.045;
      const staggerRange: [number, number] = [staggerStart, Math.min(1, staggerStart + 0.55)];
      return (
        <Pressable
          key={person.id}
          onPress={() => (isPending ? handleUndoPrayTodayPerson(person.id) : handleMarkPrayTodayPerson(person.id))}
          style={({ pressed }) => [columnStyle, { alignItems: "center" }, pressed && { opacity: 0.75 }]}
        >
          {queueExpanded ? (
            <Animated.View
              style={{
                alignItems: "center",
                opacity: queueTrayProgress.interpolate({ inputRange: staggerRange, outputRange: [0, 1], extrapolate: "clamp" }),
                transform: [{ translateY: queueTrayProgress.interpolate({ inputRange: staggerRange, outputRange: [PEOPLE_ENTRANCE_RISE, 0], extrapolate: "clamp" }) }],
              }}
            >
              {faceBody}
            </Animated.View>
          ) : (
            faceBody
          )}
        </Pressable>
      );
    };
    return (
      <PeopleEntrance index={1}>
        <View ref={queueCardRef} style={{ backgroundColor: pmf.card, borderRadius: 26, paddingHorizontal: 17, paddingVertical: 15, marginHorizontal: 16, marginTop: 12, shadowColor: pmf.shadow, shadowOpacity: 1, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 4 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <Text style={{ fontSize: 14.5, fontWeight: "800", color: pmf.ink }}>Today's prayer list</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 1 }}>
              <Text style={{ fontSize: 12, fontWeight: "600", color: pmf.inkSoft, flexShrink: 1 }}>{prayed} of {total} prayed · {Math.max(0, total - prayed)} to go</Text>
              {canExpandQueue ? (
                <Pressable
                  onPress={toggleQueueExpanded}
                  accessibilityLabel={queueExpanded ? "Collapse the prayer list" : "Expand the prayer list"}
                  style={({ pressed }) => [{ width: 30, height: 30, borderRadius: 15, backgroundColor: pmf.wash, alignItems: "center", justifyContent: "center" }, pressed && { opacity: 0.75 }]}
                >
                  {/* v262: ONE glyph, rotated by the tray's shared
                      progress (down ↔ up on the same 320ms timing)
                      — never a glyph swap. */}
                  <Animated.View style={{ transform: [{ rotate: queueTrayProgress.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "180deg"] }) }] }}>
                    <MaterialIcons name="expand-more" size={20} color={pmf.deep} />
                  </Animated.View>
                </Pressable>
              ) : null}
            </View>
          </View>
          {/* v339: the queue bar wears the wavy fill (his Oct 29
              ruling) on the wash track — same seat, prayed share,
              and the v254 seed → queue-teal gradient (the wave's
              stroke carries it); the v255 shine loop retires. */}
          <View style={{ marginTop: 11 }}>
            <WavyProgress value={pct / 100} color={pmf.seed} colorEnd={pmf.queueTeal} trackColor={pmf.wash} height={8} />
          </View>
          {/* v262: the tray window — a clipping Animated.View whose
              height IS the open/close motion. At rest the height is
              auto; a toggle locks it at the current height, the
              incoming content measures itself (onLayout), and one
              320ms timing runs the window to the new height, so the
              cards below glide with it instead of jumping. The +N
              tile rides the collapsed row's right end, as before. */}
          <Animated.View
            style={[{ marginTop: 13, overflow: "hidden" }, queueTrayHeightLocked ? { height: queueTrayHeight } : null]}
            // v267: while the tray moves, its clipping window
            // rasterizes — the grid inside composites as one GPU
            // texture instead of re-drawing through every frame of
            // the JS-driven height. Released at settle (the height
            // timing's completion, in handleQueueTrayContentLayout).
            renderToHardwareTextureAndroid={queueTrayRasterize}
            shouldRasterizeIOS={queueTrayRasterize}
          >
            {queueExpanded ? (
              <View onLayout={(event) => handleQueueTrayContentLayout(event.nativeEvent.layout.height)} style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 12 }}>
                {queueFaces.map((person) => renderQueueFace(person, { width: "20%" }))}
              </View>
            ) : (
              <View onLayout={(event) => handleQueueTrayContentLayout(event.nativeEvent.layout.height)} style={{ flexDirection: "row", gap: 9 }}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ flexDirection: "row", gap: 9 }}>
                  {queueFaces.map((person) => renderQueueFace(person, { width: 56 }))}
                </ScrollView>
                {canExpandQueue ? (
                  <Pressable
                    onPress={toggleQueueExpanded}
                    accessibilityLabel="Show everyone on today's prayer list"
                    style={({ pressed }) => [{ width: 56, alignItems: "center" }, pressed && { opacity: 0.75 }]}
                  >
                    <View style={{ width: 47, height: 47, borderRadius: 23.5, backgroundColor: pmf.wash, borderWidth: 2, borderStyle: "dashed", borderColor: pmf.wash2, alignItems: "center", justifyContent: "center" }}>
                      <Text style={{ fontSize: 13, fontWeight: "800", color: pmf.deep }}>+{moreCount}</Text>
                    </View>
                    <Text numberOfLines={1} style={{ fontSize: 11, fontWeight: "700", color: pmf.ink, marginTop: 5 }}>More</Text>
                    <Text style={{ fontSize: 10 }}> </Text>
                  </Pressable>
                ) : null}
              </View>
            )}
          </Animated.View>
          {/* v261 (mockup Stage 1): the action footer — the floating
              pill's count chip as a tonal chip on the left, the
              deep-seed filled Start/Keep praying pill on the right.
              Its press measures THIS card and launches the session
              with the rect as the morph origin (one container
              transform, no stop in between). Shows under the grid
              too — the footer belongs to the card, not the row. */}
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 14 }}>
            <View style={{ backgroundColor: pmf.wash, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
              <Text style={{ fontSize: 11.5, fontWeight: "800", color: pmf.deep }}>{Math.max(0, total - prayed)} left</Text>
            </View>
            <Pressable
              onPress={() => {
                // v269: the morph launch is a non-focused launch —
                // it never opens over an empty waiting list.
                if (prayablePrayTodayList.length === 0) return;
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                const card = queueCardRef.current;
                if (card) {
                  card.measureInWindow((x, y, width, height) => {
                    setSessionMorphOrigin(width > 0 && height > 0 ? { x, y, width, height } : null);
                    setShowPrayerSession(true);
                  });
                } else {
                  setSessionMorphOrigin(null);
                  setShowPrayerSession(true);
                }
              }}
              style={({ pressed }) => [{ backgroundColor: pmf.seed, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9, shadowColor: pmf.shadow, shadowOpacity: 1, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 3 }, pressed && { opacity: 0.85 }]}
            >
              <Text style={{ fontSize: 13, fontWeight: "800", color: "#FFFFFF" }}>{prayed > 0 ? "Keep praying" : "Start praying"}</Text>
            </Pressable>
          </View>
        </View>
      </PeopleEntrance>
    );
  };

  // v257 "The Streak Card" (streak-on-people-v3, his placement call
  // 21:33): the fasting streak's home on People, DIRECTLY under the
  // queue card. Display + door only — it ALWAYS renders, even when
  // the queue card above it is hidden on an empty day, and it never
  // carries day-marking or hearts (both live on the Fasting
  // Tracker page — its own route since v360, so the door lands
  // there now, not on My Profile).
  const renderStreakCard = () => (
    <PeopleEntrance index={2}>
      <PeopleStreakCard
        family={pmf}
        fastingStreak={profile.fastingStreak}
        activeFast={activeFast}
        today={today}
        profileName={profile.name}
        profileAvatarAsset={profile.avatarAsset}
        profilePhotoUri={profile.photoUri}
        profileLevel={xpProgress.level}
        onPress={() => router.push("/fasting-tracker")}
      />
    </PeopleEntrance>
  );

  const renderPraiseCard = () => {
    const unit = praiseUnitModel;
    if (!unit.hero) return null;
    // v494 (his Nov 11 pick — praise-concepts-v4, "One box,
    // connected"): the peek carousel is gone. ONE Keepsake unit
    // takes its place: the hero — photo seat with the star badge
    // pinned to its corner, the "PRAISE · {NAME}" eyebrow, the
    // headline, his note as the detail line, and Pray now + Post
    // to Journal side by side at full readable width (the
    // carousel's peek clipped that button mid-word — one of his
    // three named faults). The "{N}h left to
    // celebrate" countdown line is REMOVED (another named fault: a countdown dresses a
    // praise like an expiring task). Every further praise waits in
    // the small rotating box attached underneath, inside the same
    // card — one at a time, in the same order, advancing on the
    // v494 seat above; with exactly one extra the box carries no
    // dots and no footer, and with none there is no band at all.
    // Handlers are the card's own, unchanged, for hero and
    // rotating entries alike: Pray now opens the focused praise
    // session for the person it names, Post to Journal posts that
    // person's praise text.
    // v496 (his Nov 11 correction, from his own phone): the
    // note seats in the header column directly under the
    // headline, aligned with the eyebrow — on its own
    // full-width line under the photo row it read as
    // isolated. Dress unchanged; only the seat moved.
    // v498 (his Nov 11 pick — praise-birthday-concepts-v7 — plus
    // his amendment: "The birthday should count as a Praise. It
    // should automatically show up the entire 24 hours of the day
    // of their birthday."): the composition comes from the pure
    // model in lib/praise-unit.ts. On a person's birthday the hero
    // is a VIRTUAL birthday praise — date-derived, never stored —
    // and the card leaves the praise gold for the birthday
    // person's own accent family (derivePraiseBirthdayFamily,
    // calibrated on the mockup's two instances): tonal surface,
    // the gold star badge kept, faded confetti falling behind the
    // content, and a wish row under the buttons riding the Reach
    // Out card's own path (the person's page). Pray now and Post
    // to Journal stay the hero's standing handlers keyed to the
    // person — the virtual praise's journal body is the model's
    // "Birthday — Today", composed by the same display rules, and
    // nothing is written back to the person's record. Further
    // birthday people wait in the rotating box wearing their own
    // accent family (confetti is hero-only). Ordinary days: the
    // model is the standing order and every paint below is the
    // v497 gold family from pmf.
    // v500 (his Nov 11 phone verdict on v498: "I don't think it
    // should say 'Birthday Today' twice..."): v498's standalone
    // BIRTHDAY TODAY line under the hero eyebrow is REMOVED — the
    // headline "Birthday" and the detail "Today" already say it.
    // In the box the marker survives only on MANUAL rows, whose
    // headline is their own praise's words; a virtual birthday
    // row's headline is "Birthday" too, so it drops the marker
    // for the same reason.
    const praisedPerson = unit.hero.person;
    const heroIsBirthday = unit.hero.kind === "birthday";
    const praiseDisplay = unit.hero.display;
    const text = unit.hero.journalText;
    const extras = unit.box.map((entry) => entry.person);
    const scheme = colorScheme === "dark" ? "dark" : "light";
    const birthdayFamily = heroIsBirthday ? derivePraiseBirthdayFamily(praisedPerson.accentColor, scheme) : null;
    const shownExtraEntry = extras.length > 0 ? unit.box[Math.min(praiseRotateIndex, extras.length - 1)] : null;
    const shownExtra = shownExtraEntry ? shownExtraEntry.person : null;
    const shownExtraFamily = shownExtraEntry?.birthdayDress && shownExtra ? derivePraiseBirthdayFamily(shownExtra.accentColor, scheme) : null;
    const goldBand = mix(pmf.goldTint, pmf.gold, 0.22);
    const bandGold = shownExtraFamily ? shownExtraFamily.surface : goldBand;
    const bandLine = shownExtraFamily ? shownExtraFamily.tonal : mix(pmf.goldTint, pmf.gold, 0.45);
    // The Pray now fill: goldDeep walked a step toward the ink —
    // the mockup's deep-gold pill register, derived from family
    // tokens so both appearances keep pale-text contrast (in dark
    // the pair inverts: light gold fill, deep tint text). In the
    // birthday state the fill is the family's own (the accent,
    // inverted the same way at night).
    const deepGoldFill = mix(pmf.goldDeep, pmf.ink, 0.3);
    const heroSurface = birthdayFamily ? birthdayFamily.surface : pmf.goldTint;
    const heroInk = birthdayFamily ? birthdayFamily.ink : pmf.ink;
    const heroAccentInk = birthdayFamily ? birthdayFamily.accent : pmf.goldDeep;
    const heroRing = birthdayFamily ? birthdayFamily.accent : pmf.gold;
    const heroBadgeBorder = birthdayFamily ? birthdayFamily.surface : pmf.goldTint;
    const heroFill = birthdayFamily ? birthdayFamily.fill : deepGoldFill;
    const heroFillInk = birthdayFamily ? birthdayFamily.fillInk : pmf.goldTint;
    const heroTonal = birthdayFamily ? birthdayFamily.tonal : goldBand;
    const heroTonalInk = birthdayFamily ? birthdayFamily.deep : pmf.goldDeep;
    const boxFill = shownExtraFamily ? shownExtraFamily.fill : deepGoldFill;
    const boxFillInk = shownExtraFamily ? shownExtraFamily.fillInk : pmf.goldTint;
    const boxEyebrow = shownExtraFamily ? shownExtraFamily.deep : pmf.goldDeep;
    const boxInk = shownExtraFamily ? shownExtraFamily.ink : pmf.ink;
    const boxRing = shownExtraFamily ? shownExtraFamily.accent : pmf.gold;
    const shownExtraText = shownExtraEntry && shownExtra ? (shownExtraEntry.kind === "birthday" ? shownExtraEntry.journalText : getPraiseJournalText(shownExtra)) : "";
    return (
      <PeopleEntrance index={3}>
        <View testID="praise-unit" style={{ backgroundColor: heroSurface, borderRadius: 28, overflow: "hidden", marginHorizontal: 16, marginTop: 12, shadowColor: pmf.shadow, shadowOpacity: 1, shadowRadius: 11, shadowOffset: { width: 0, height: 5 }, elevation: 4 }}>
          <View onLayout={(event) => setPraiseHeroHeight(event.nativeEvent.layout.height)} style={{ paddingHorizontal: 18, paddingTop: 16, paddingBottom: 15 }}>
            {birthdayFamily ? <PraiseBirthdayConfetti family={birthdayFamily} travel={praiseHeroHeight > 0 ? praiseHeroHeight + 24 : 264} /> : null}
            <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
              <View>
                <AvatarImage id={praisedPerson.id} name={praisedPerson.name} gender={praisedPerson.gender} avatarAsset={praisedPerson.avatarAsset} photoUri={praisedPerson.photoUri} size={58} thumbnail fallbackColor={praisedPerson.accentColor} style={{ borderWidth: 2.5, borderColor: heroRing, borderRadius: 29 }} />
                <View style={{ position: "absolute", right: -4, bottom: -4, width: 21, height: 21, borderRadius: 11, backgroundColor: pmf.gold, borderWidth: 2, borderColor: heroBadgeBorder, alignItems: "center", justifyContent: "center" }}>
                  <MaterialIcons name="star" size={11} color="#FFFFFF" />
                </View>
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <MaterialIcons name="star" size={14} color={heroAccentInk} />
                  <Text numberOfLines={1} style={{ fontSize: 11, fontWeight: "800", letterSpacing: 1.4, color: heroAccentInk }}>PRAISE · {praisedPerson.name.toUpperCase()}</Text>
                </View>
                <Text numberOfLines={2} style={{ fontSize: 23, fontWeight: "800", lineHeight: 27, color: heroInk, marginTop: 3 }}>{praiseDisplay.headline}</Text>
                {!!praiseDisplay.note && (
                  <Text numberOfLines={2} style={{ fontSize: 13.5, fontWeight: "600", color: heroAccentInk, marginTop: 10 }}>{praiseDisplay.note}</Text>
                )}
              </View>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 13 }}>
              <Pressable
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); openFocusedPrayerSession(praisedPerson.id, "praise"); }}
                style={({ pressed }) => [{ backgroundColor: heroFill, borderRadius: 999, paddingHorizontal: 18, paddingVertical: 11 }, pressed && { opacity: 0.85 }]}
              >
                <Text style={{ fontSize: 13.5, fontWeight: "800", color: heroFillInk }}>Pray now</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  // v281 (D2): a posted praise is kind
                  // "praise" — the Journal renders it as
                  // the frame's gold praise post.
                  setJournal((previous) => createPrayerJournalEntry(previous, { body: text, taggedPeople: [praisedPerson], kind: "praise" }, `journal-praise-${Date.now()}`));
                  setActiveTab("journal");
                }}
                style={({ pressed }) => [{ backgroundColor: heroTonal, borderRadius: 999, paddingHorizontal: 18, paddingVertical: 11 }, pressed && { opacity: 0.85 }]}
              >
                <Text style={{ fontSize: 13.5, fontWeight: "800", color: heroTonalInk }}>Post to Journal</Text>
              </Pressable>
            </View>
            {birthdayFamily ? (
              <>
                <View style={{ height: 1, backgroundColor: hexToRgba(birthdayFamily.deep, 0.25), marginTop: 14 }} />
                <Pressable
                  testID="praise-birthday-wish"
                  onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push({ pathname: "/person", params: { personId: praisedPerson.id } }); }}
                  style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 8 }, pressed && { opacity: 0.85 }]}
                >
                  <Text style={{ fontSize: 14.5, fontWeight: "700", color: birthdayFamily.deep }}>Wish {praisedPerson.name.trim().split(/\s+/)[0]} a happy birthday</Text>
                  <MaterialIcons name="arrow-forward" size={15} color={birthdayFamily.deep} />
                </Pressable>
              </>
            ) : null}
          </View>
          {shownExtra ? (
            <View testID="praise-rotating-box" style={{ backgroundColor: bandGold, borderTopWidth: 1, borderTopColor: bandLine, paddingHorizontal: 14, paddingTop: 11, paddingBottom: 12 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 11 }}>
                <AvatarImage id={shownExtra.id} name={shownExtra.name} gender={shownExtra.gender} avatarAsset={shownExtra.avatarAsset} photoUri={shownExtra.photoUri} size={38} thumbnail fallbackColor={shownExtra.accentColor} style={{ borderWidth: 2, borderColor: boxRing, borderRadius: 19 }} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text numberOfLines={1} style={{ fontSize: 13.5, fontWeight: "800", color: boxInk }}>
                    <Text style={{ color: boxEyebrow }}>PRAISE · </Text>
                    {shownExtra.name}
                    {shownExtraEntry?.birthdayDress && shownExtraEntry.kind === "manual" && shownExtraFamily ? <Text style={{ color: shownExtraFamily.deep }}> · BIRTHDAY TODAY</Text> : null}
                  </Text>
                  <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: "600", color: boxEyebrow, marginTop: 1 }}>{shownExtraText}</Text>
                </View>
                <Pressable
                  onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); openFocusedPrayerSession(shownExtra.id, "praise"); }}
                  style={({ pressed }) => [{ backgroundColor: boxFill, borderRadius: 999, paddingHorizontal: 13, paddingVertical: 8 }, pressed && { opacity: 0.85 }]}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: "800", color: boxFillInk }}>Pray now</Text>
                </Pressable>
              </View>
              {extras.length > 1 ? (
                <View style={{ flexDirection: "row", alignItems: "center", marginTop: 9 }}>
                  <Text style={{ flex: 1, fontSize: 10.5, fontWeight: "800", letterSpacing: 0.8, color: boxEyebrow }}>{extras.length} MORE TO CELEBRATE</Text>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                    {extras.map((extra, extraIndex) => {
                      const isShown = extraIndex === Math.min(praiseRotateIndex, extras.length - 1);
                      return (
                        <Pressable key={extra.id} onPress={() => setPraiseRotateIndex(extraIndex)} hitSlop={6}>
                          <View style={{ width: isShown ? 16 : 6, height: 6, borderRadius: 3, backgroundColor: isShown ? boxEyebrow : hexToRgba(boxEyebrow, 0.3) }} />
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </PeopleEntrance>
    );
  };
  const renderSlipCard = () => {
    if (reachEntries.length === 0) return null;
    // v412 (his Nov 2 pick — Concept 1 + the approved multi-person
    // behavior, reach-out-card-concepts-v1/v2): ONE tonal card
    // however many are due. The seat holds the most overdue person;
    // the next two wait in one slim row at the foot, and the full
    // list lives on the Due page — the card never becomes a list,
    // and with nobody due it isn't on the page at all (the early
    // return above). The Reach out pill keeps its standing action:
    // it opens the person's page.
    const lead = reachEntries[0];
    const leadPerson = lead.person;
    const others = reachEntries.slice(1, 3);
    return (
      <PeopleEntrance index={4}>
        <View style={{ backgroundColor: pmf.wash2, borderRadius: 28, paddingHorizontal: 16, paddingTop: 15, paddingBottom: 14, marginHorizontal: 16, marginTop: 12 }}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <View style={{ backgroundColor: pmf.seed, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
              <Text style={{ fontSize: 10, fontWeight: "800", letterSpacing: 1.4, color: "#FFFFFF" }}>REACH OUT</Text>
            </View>
            <Text style={{ marginLeft: "auto", fontSize: 11, fontWeight: "800", letterSpacing: 1, color: pmf.deep }}>{reachEntries.length} DUE TODAY</Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 13 }}>
            <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", shadowColor: pmf.shadow, shadowOpacity: 1, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 3 }}>
              <AvatarImage id={leadPerson.id} name={leadPerson.name} gender={leadPerson.gender} avatarAsset={leadPerson.avatarAsset} photoUri={leadPerson.photoUri} size={54} thumbnail fallbackColor={leadPerson.accentColor} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={{ fontSize: 17, fontWeight: "800", color: pmf.washInk }}>{leadPerson.name}</Text>
              <Text numberOfLines={2} style={{ fontSize: 12, fontWeight: "600", color: pmf.washSub, marginTop: 2, lineHeight: 16 }}>{reachOutCardSubline(lead)}</Text>
            </View>
            <Pressable onPress={() => router.push({ pathname: "/person", params: { personId: leadPerson.id } })} style={({ pressed }) => [{ backgroundColor: pmf.seed, borderRadius: 999, paddingHorizontal: 18, paddingVertical: 12, shadowColor: pmf.shadow, shadowOpacity: 1, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 3 }, pressed && { opacity: 0.85 }]}>
              <Text style={{ fontSize: 13.5, fontWeight: "800", color: "#FFFFFF" }}>Reach out</Text>
            </Pressable>
          </View>
          {reachEntries.length > 1 ? (
            <Pressable
              onPress={() => router.push("/due-to-reach")}
              style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 13, paddingTop: 11, borderTopWidth: 1, borderTopColor: `${pmf.deep}2E` }, pressed && { opacity: 0.85 }]}
            >
              {others.map((entry) => (
                <AvatarImage key={entry.person.id} id={entry.person.id} name={entry.person.name} gender={entry.person.gender} avatarAsset={entry.person.avatarAsset} photoUri={entry.person.photoUri} size={26} thumbnail fallbackColor={entry.person.accentColor} />
              ))}
              <Text numberOfLines={1} style={{ flex: 1, minWidth: 0, fontSize: 12, fontWeight: "700", color: pmf.washSub }}>{others.map((entry) => entry.person.name).join(" · ")}</Text>
              <Text style={{ fontSize: 12, fontWeight: "800", color: pmf.deep }}>SEE ALL</Text>
              <MaterialIcons name="chevron-right" size={13} color={pmf.deep} />
            </Pressable>
          ) : null}
        </View>
      </PeopleEntrance>
    );
  };

  const renderRosterHead = () => (
    <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginHorizontal: 18, marginTop: 22, marginBottom: 2 }}>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Text style={{ fontSize: 17, fontWeight: "800", color: pmf.ink }}>Your people</Text>
        {/* v473: the head's + is gone — Add Person's door is the
            People FAB now (bottom right, the Circle morph). */}
      </View>
      <Text style={{ fontSize: 12.5, fontWeight: "700", color: pmf.inkSoft }}>{people.length} in the circle</Text>
    </View>
  );

  const renderPeopleFrontDoor = () => (
    <View>
      {renderPeopleAppBar()}
      {renderEmergencyBanner()}
      {renderLapsedCards("emergency")}
      {renderQueueCard()}
      {renderStreakCard()}
      {renderPraiseCard()}
      {renderLapsedCards("praise")}
      {renderSlipCard()}
      {renderRosterHead()}
    </View>
  );

  const renderExpandedFamily = (familyMembers: Person[], section: RelationshipSection) => {
    const familyId = familyMembers[0]?.familyId || "";
    const accent = relationshipColors[section.title].accent;
    const completedMembers = familyMembers.filter((member) => hasPersonCompletedPrayerToday(member, today)).length;
    // v254 (Classic): the unfurl as the concept draws it — the panel
    // joins the household card as one surface: a "prayed today"
    // progress head, member rows with urgency in place (DUE TO REACH
    // badge, emergency pill), children nested smaller on a rail, and
    // the filled Mark as Complete. Same handlers as the legacy panel.
    // v487: the progress head is home — v486 moved it into the card
    // (the mockup's internal layout), Jonathan overruled that seat
    // ("It can just appear when the group is open"), and it returns
    // here rendered plain, folding with the panel and covered by
    // the pour's rising fill exactly like the rows below it.
    // v489: the panel is content now, not a sheet — the one card
    // (the group unit's root) supplies the surface, so the sheet's
    // own background, bottom radii, −14 tuck under the header
    // card, trailing margin and top padding are all gone; the
    // content simply lives inside the card. The one outerStyle
    // value that survives is the content's bottom padding — the
    // mockup card's own bottom padding, worn by the content so
    // it measures into the panel height the pour reads.
    if (!isSkinned) {
      const pct = Math.round((completedMembers / familyMembers.length) * 100);
      const renderMemberRow = (member: Person, kid: boolean) => {
        const emergency = getAllActiveEmergencyPrayers(people).find((entry) => entry.person.id === member.id);
        const emergencyCountdown = emergency ? emergencyCountdowns[emergency.item.id] : undefined;
        const daysSince = getDaysSinceLastPrayed(member.lastPrayedDate);
        const complete = hasPersonCompletedPrayerToday(member, today);
        const dueToReach = !complete && daysSince >= 14 && daysSince !== 999;
        return (
          <Pressable key={member.id} onPress={() => router.push({ pathname: "/person", params: { personId: member.id } })} style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 11, paddingVertical: 10, paddingHorizontal: 14, paddingLeft: kid ? 15 : 16 }, pressed && { backgroundColor: `${accent}10` }]}>
            {renderAvatar(member, kid ? 40 : 52)}
            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ fontSize: kid ? 13.5 : 14.5, fontWeight: "800", color: pmf.ink, flexShrink: 1 }}>{member.name}</Text>
                {dueToReach ? (
                  <View style={{ backgroundColor: pmf.amberWash, borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2.5, marginLeft: 7 }}>
                    <Text style={{ fontSize: 9.5, fontWeight: "800", letterSpacing: 0.9, color: pmf.amberDeep }}>DUE TO REACH</Text>
                  </View>
                ) : null}
              </View>
              <Text style={{ fontSize: 12, fontWeight: "600", color: pmf.inkSoft, marginTop: 1 }}>{member.familyType ?? "Other"} · {formatLastReachedSummary(member)}</Text>
            </View>
            {emergencyCountdown ? (
              <EmergencyPrayerPill millisRemaining={emergencyCountdown} />
            ) : !kid ? (
              <View style={{ width: 46, height: 22, borderRadius: 999, backgroundColor: pmf.wash, overflow: "hidden", alignItems: "center", justifyContent: "center" }}>
                <View style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${Math.round(getReachProgressRatio(daysSince) * 100)}%`, backgroundColor: daysSince === 999 ? pmf.wash2 : getLastReachedAccentColor(member), borderRadius: 999 }} />
                <Text style={{ fontSize: 11, fontWeight: "800", color: pmf.ink }}>{daysSince === 999 ? "—" : formatDaysSinceLastPrayer(daysSince)}</Text>
              </View>
            ) : null}
            <Pressable
              onPress={(event) => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); const position = { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY }; const count = familyMembers.filter((familyMember) => hasPersonCompletedPrayerToday(familyMember, today)).length; if (!complete && count === familyMembers.length - 1) playVerifiedPop(); if (complete) void revokeExperience("scheduled-prayer", `${today}:${member.id}`, position); else void awardExperience("scheduled-prayer", `${today}:${member.id}`, position); setPeople((previousPeople) => complete ? unmarkPersonPrayed(previousPeople, member.id) : markPersonPrayed(previousPeople, member.id)); }}
              hitSlop={8}
              style={({ pressed }) => [{ width: 25, height: 25, borderRadius: 12.5, borderWidth: 2, borderColor: accent, backgroundColor: complete ? accent : pmf.card, alignItems: "center", justifyContent: "center" }, pressed && { opacity: 0.65 }]}
            >
              {complete && <MaterialIcons name="check" size={13} color="#FFFFFF" />}
            </Pressable>
          </Pressable>
        );
      };
      const adults = familyMembers.filter((member) => member.familyType !== "Child");
      const kids = familyMembers.filter((member) => member.familyType === "Child");
      return (
        <FamilyPanel outerStyle={{ paddingBottom: 14 }}>
          {/* v487: the progress block, back at the panel's top in
              its pre-v486 plain dress (standing colours, no pour
              flip) — it appears when the group opens and folds
              away with the members. */}
          <View testID="family-pour-progress" style={{ paddingHorizontal: 16 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ fontSize: 11.5, fontWeight: "800", color: pmf.ink }}>{completedMembers} of {familyMembers.length} prayed today</Text>
              <Text style={{ fontSize: 11.5, fontWeight: "800", color: accent }}>{pct}%</Text>
            </View>
            {/* v339: the household's prayed-today bar wears the
                wavy fill in the household accent — same seat. */}
            <View style={{ marginTop: 6 }}>
              <WavyProgress value={pct / 100} color={accent} trackColor={pmf.wash} height={8} />
            </View>
          </View>
          <View style={{ marginTop: 6 }}>
            {adults.map((member) => renderMemberRow(member, false))}
            {kids.length > 0 ? (
              <View style={{ marginLeft: 41, borderLeftWidth: 2, borderLeftColor: pmf.wash2 }}>
                {kids.map((member) => renderMemberRow(member, true))}
              </View>
            ) : null}
          </View>
          <Pressable onPress={() => setPeople((previousPeople) => familyMembers.reduce((updatedPeople, member) => markPersonPrayed(updatedPeople, member.id), previousPeople))} style={({ pressed }) => [{ marginHorizontal: 14, marginTop: 8, borderRadius: 13, backgroundColor: accent, paddingVertical: 11, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 }, pressed && { opacity: 0.85 }]}>
            <MaterialIcons name="check" size={14} color="#FFFFFF" />
            <Text style={{ color: "#FFFFFF", fontSize: 13, fontWeight: "800" }}>Mark as Complete</Text>
          </Pressable>
        </FamilyPanel>
      );
    }
    return <FamilyPanel outerStyle={{ marginHorizontal: 12, marginTop: -10, marginBottom: 10, backgroundColor: isSkinned ? skinTokens.surface ?? colors.background : colors.background, borderBottomLeftRadius: skinTokens.isEightBit ? 2 : 12, borderBottomRightRadius: skinTokens.isEightBit ? 2 : 12, borderWidth: skinTokens.isEightBit ? 3 : 1, borderTopWidth: 0, borderColor: skinTokens.isEightBit ? skinTokens.border : `${accent}45` }}>
      {isSkinned ? <PaperGrainOverlay /> : null}
      <View style={{ paddingHorizontal: 14, paddingTop: 10, paddingBottom: 6 }}><View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><Text style={{ color: colors.foreground, fontSize: 13, fontWeight: "800", ...(skinTokens.isEightBit && skinTokens.displayFont ? { fontFamily: skinTokens.displayFont, fontSize: 9, lineHeight: 15 } : {}) }}>{completedMembers} of {familyMembers.length} complete</Text><Text style={{ color: accent, fontSize: 12, fontWeight: "800" }}>{Math.round((completedMembers / familyMembers.length) * 100)}%</Text></View><View style={{ marginTop: 8 }}><WavyProgress value={familyMembers.length ? completedMembers / familyMembers.length : 0} color={accent} trackColor={`${accent}18`} height={8} /></View></View>
      {familyMembers.map((member, memberIdx) => {
        const emergency = getAllActiveEmergencyPrayers(people).find((entry) => entry.person.id === member.id);
        const emergencyCountdown = emergency ? emergencyCountdowns[emergency.item.id] : undefined;
        const daysSince = getDaysSinceLastPrayed(member.lastPrayedDate);
        const complete = hasPersonCompletedPrayerToday(member, today);
        // v367: no entering animation of the row's own — the
        // panel is plain layout and the members are present and
        // fully opaque in the first frame.
        return <View key={member.id}>
          <Pressable onPress={() => router.push({ pathname: "/person", params: { personId: member.id } })} style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: memberIdx === familyMembers.length - 1 ? 0 : 1, borderBottomColor: colors.border, backgroundColor: pressed ? colors.primary + "15" : "transparent" }]}>
          {renderAvatar(member, 48)}<View style={{ flex: 1, marginLeft: 12 }}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.personName, skinTokens.isEightBit && skinTokens.displayFont ? { fontFamily: skinTokens.displayFont, fontSize: 11, lineHeight: 17 } : null]}>{member.name}</Text><Text numberOfLines={1} style={styles.personMeta}>{formatLastReachedSummary(member)}</Text></View>
          {emergencyCountdown ? <EmergencyPrayerPill millisRemaining={emergencyCountdown} /> : <View style={[styles.reachPill, daysSince === 999 && styles.reachPillEmpty]}><View style={[styles.reachPillFill, { backgroundColor: daysSince === 999 ? "#E7E0EE" : getLastReachedAccentColor(member), width: `${Math.round(getReachProgressRatio(daysSince) * 100)}%` }]} /><Text style={[styles.reachPillText, (daysSince === 999 || getReachProgressRatio(daysSince) < 0.42) && styles.reachPillTextMuted]}>{daysSince === 999 ? "—" : formatDaysSinceLastPrayer(daysSince)}</Text></View>}
          <Pressable onPress={(event) => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); const position = { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY }; const count = familyMembers.filter((familyMember) => hasPersonCompletedPrayerToday(familyMember, today)).length; if (!complete && count === familyMembers.length - 1) playVerifiedPop(); if (complete) void revokeExperience("scheduled-prayer", `${today}:${member.id}`, position); else void awardExperience("scheduled-prayer", `${today}:${member.id}`, position); setPeople((previousPeople) => complete ? unmarkPersonPrayed(previousPeople, member.id) : markPersonPrayed(previousPeople, member.id)); }} hitSlop={8} style={({ pressed }) => [{ width: 24, height: 24, marginLeft: 10, borderRadius: 12, borderWidth: 1.5, borderColor: accent, alignItems: "center", justifyContent: "center" }, pressed && { opacity: 0.65 }]}>{complete && <MaterialIcons name={iconName("check")} size={16} color={accent} />}</Pressable>
        </Pressable>
        </View>;
      })}
      <Pressable onPress={() => setPeople((previousPeople) => familyMembers.reduce((updatedPeople, member) => markPersonPrayed(updatedPeople, member.id), previousPeople))} style={({ pressed }) => [{ marginHorizontal: 14, marginTop: 6, marginBottom: 12, minHeight: 38, borderRadius: 8, backgroundColor: accent, alignItems: "center", justifyContent: "center", ...(bitButtonStyle(skinTokens, "primary") ?? {}), ...(termButtonStyle(skinTokens, "primary") ?? {}) }, pressed && { opacity: 0.8 }]}><Text style={{ color: skinTokens.isTerminal ? termButtonInk("primary") : skinTokens.isEightBit ? bitButtonInk("primary") : "#FFFFFF", fontSize: 13, fontWeight: "800" }}>✓  Mark as Complete</Text></Pressable>
    </FamilyPanel>;
  };

  const renderPeopleSectionRow = (item: Extract<(typeof peopleRows)[number], { kind: "section" }>) => {
    {
      const accent = relationshipColors[item.section.title].accent;
      const sectionCount = item.section.people.length + (item.section.familyGroups ?? []).reduce((sum, group) => sum + group.length, 0);
      // v473: the Family head's "New family" pill is gone — its
      // door is the People FAB's New family item now (same
      // openGroupBuilder, new seat).
      if (isSkinned) {
        return (
          <View style={[styles.sectionBlock, { flexDirection: "row", alignItems: "center" }]}>
            <Text style={[styles.relationshipTitle, { color: relationshipColors[item.section.title].accent }, skinTokens.isEightBit && skinTokens.displayFont ? { fontFamily: skinTokens.displayFont, fontSize: 11, lineHeight: 17 } : null]}>{item.section.title.toUpperCase()}</Text>
          </View>
        );
      }
      return (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginHorizontal: 2, marginTop: 20, marginBottom: 9 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: accent }} />
          <Text style={{ fontSize: 12.5, fontWeight: "800", letterSpacing: 1.8, color: accent }}>{item.section.title.toUpperCase()}</Text>
          <View style={{ backgroundColor: pmf.card, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2.5, shadowColor: pmf.shadow, shadowOpacity: 1, shadowRadius: 5, shadowOffset: { width: 0, height: 2 }, elevation: 2 }}>
            <Text style={{ fontSize: 11, fontWeight: "800", color: pmf.ink }}>{sectionCount}</Text>
          </View>
          <View style={{ flex: 1, height: 1.5, borderRadius: 1, backgroundColor: accent, opacity: 0.28 }} />
        </View>
      );
    }
  };

  const renderPeopleFamilyRow = (item: Extract<(typeof peopleRows)[number], { kind: "family" }>) => {
    const familyId = item.familyMembers[0]?.familyId || "";
    const isExpanded = expandedFamilyId === familyId;
    // v481: the row's card + panel ride inside the group unit,
    // which owns the pour (components/family-pour.tsx) — the
    // expanded identity still flips here in the same render, and
    // the unit keeps a closing group's members mounted for the
    // fold from its own cached copy of the panel element.
    // v489: on the Classic path the unit's root wears the ONE
    // card surface — the approved drawing's card (radius 28, the
    // roster's gap on top, the palette's card + shadow) — and
    // the header and panel are content inside it. Skinned rows
    // pass no surface: their header keeps its own card, exactly
    // as before.
    const familyCardSurface = !isSkinned ? { backgroundColor: pmf.card, borderRadius: 28, marginHorizontal: 12, marginTop: ROSTER_HOUSEHOLD_GAP, shadowColor: pmf.shadow, shadowOpacity: 1, shadowRadius: 5, shadowOffset: { width: 0, height: 2 }, elevation: 2 } : undefined;
    return (
      <FamilyGroupUnit
        expanded={isExpanded}
        accent={relationshipColors[item.section.title].accent}
        cardStyle={familyCardSurface}
        header={renderFamilyCard(item.familyMembers, undefined, isExpanded)}
        panel={isExpanded && renderExpandedFamily(item.familyMembers, item.section)}
      />
    );
  };

  // v267: FlatList's renderItem. Each cell's content is produced
  // inside a RosterRowShell (module level, above) whose fingerprint
  // carries exactly the inputs that row's content reads — so a
  // household toggle, the 1Hz countdown tick, or a drag re-renders
  // only the rows whose own inputs actually changed, never the
  // whole visible roster.
  const renderPeopleRow = ({ item }: { item: (typeof peopleRows)[number] }) => {
    const themeKey = `${skinTokens.id}|${colorScheme}|${pmf.seed}`;
    if (item.kind === "section") {
      return (
        <RosterRowShell
          rowKey={item.key}
          fingerprint={`s|${rosterRefId(item.section)}|${themeKey}`}
          renderRow={() => renderPeopleSectionRow(item)}
        />
      );
    }
    if (item.kind === "person") {
      const personEmergency = getAllActiveEmergencyPrayers(people).find((ep) => ep.person.id === item.person.id);
      const countdown = personEmergency ? emergencyCountdowns[personEmergency.item.id] : undefined;
      // v300: the household→single seam (see ROSTER_HOUSEHOLD_GAP).
      // This row is the seam single when it is the section's first
      // single and households precede it.
      // v489: the margin is owed in BOTH household states now.
      // Through v487 it was owed only while the household above
      // rested collapsed, because an expanded household's panel
      // trailed marginBottom 10 and carried the gap itself; the
      // one card trails no margin (the sheet and its trailing
      // margin are gone), so the seam single always supplies the
      // household gap, open or closed.
      const sectionFamilies = item.section.familyGroups ?? [];
      const seamAfterFamily = !isSkinned && item.index === 0 && sectionFamilies.length > 0;
      return (
        <RosterRowShell
          rowKey={item.key}
          fingerprint={`p|${rosterRefId(item.person)}|${draggedPersonId === item.person.id ? 1 : 0}|${expandedPersonId === item.person.id ? 1 : 0}|${seamAfterFamily ? 1 : 0}|${countdown ?? ""}|${themeKey}`}
          renderRow={() => renderPersonCard(item.person, item.index, item.section.people, seamAfterFamily)}
        />
      );
    }
    const familyId = item.familyMembers[0]?.familyId || item.key;
    const memberCountdowns = item.familyMembers
      .map((member) => {
        const memberEmergency = getAllActiveEmergencyPrayers(people).find((ep) => ep.person.id === member.id);
        return memberEmergency ? emergencyCountdowns[memberEmergency.item.id] ?? "" : "";
      })
      .join(",");
    return (
      <RosterRowShell
        rowKey={item.key}
        fingerprint={`f|${rosterRefId(item.familyMembers)}|${expandedFamilyId === familyId ? 1 : 0}|${memberCountdowns}|${themeKey}`}
        renderRow={() => renderPeopleFamilyRow(item)}
      />
    );
  };

  // v255: the floating header's pill machinery (pillVisible,
  // statsProgress, the show/hide scroll handler) is removed with
  // the header itself — see renderPeopleScreen below.





  // v255: the floating "PrayerCircle — N/N prayed today" header
  // card and the big streak pill are GONE from this page — the
  // mockup opens straight on "People" + the date with the bell at
  // top right, and the in-flow app bar (renderPeopleAppBar, the
  // list header's first element) is the top of the page. The
  // streak and the counts themselves live elsewhere in the app;
  // only this page's header furniture was removed.
  const renderPeopleScreen = () => (
    <View style={[styles.peopleScreen, { backgroundColor: isClassicSkin ? pmf.ground : (skinTokens.isEightBit || skinTokens.isTerminal) ? "transparent" : isSkinned ? skinTokens.background ?? colors.background : colors.background }, null]}>
      <FlatList
        data={peopleRows}
        renderItem={renderPeopleRow}
        keyExtractor={(item) => item.key}
        ListHeaderComponent={<View>{renderPeopleFrontDoor()}</View>}
        ListEmptyComponent={<View style={styles.emptyStateCard}><MaterialIcons name={iconName("groups")} size={46} color={colors.primary} /><Text style={styles.emptyTitle}>No people yet</Text><Text style={styles.emptyDescription}>Your first download starts clean. Tap the purple plus button to add someone to your prayer circle.</Text></View>}
        // v347: edge-to-edge — the roster's frame reaches the
        // screen's literal top (marginTop −insets.top) so rows
        // scroll INTO the tray zone and ghost under the fade;
        // the content padding grows by the same inset, so at
        // rest every row sits exactly where it sat.
        style={{ flex: 1, marginTop: -insets.top }}
        contentContainerStyle={[styles.peopleContent, { paddingTop: 10 + insets.top, paddingBottom: isClassicSkin ? 118 : 132 }]}
        scrollEventThrottle={16}
        onScroll={topFadeScrollHandler(peopleFadeScrollY)}
        showsVerticalScrollIndicator={false}
        initialNumToRender={4}
        maxToRenderPerBatch={4}
        windowSize={5}
        updateCellsBatchingPeriod={40}
        // v282: clipped-subview removal is OFF for the roster.
        // A household cell's height changes when its panel
        // mounts; on Android the clipped-subview machinery works
        // from the cell's recorded frame and clipped the grown
        // panel away (his Oct 27 report — chevron up, members
        // laid out, nothing visible). The list is windowed and
        // its rows are memo-shelled (v267), so the scroll cost
        // this was bought for is already paid elsewhere.
        removeClippedSubviews={false}
        keyboardShouldPersistTaps="handled"
      />
      {/* v334: the top fade — the roster dissolves under the page's
          own ground colour at the top edge instead of cutting off
          hard (his Oct 29 ruling, all pages). The colour is the
          very ground this screen paints: the front-door family's
          ground under Classic, the skin token background (or the
          palette's) under a skin. v338: SCROLL-LINKED to the
          roster's own offset — at rest it paints nothing, and
          there is no other bar to paint: the app bar above
          (renderPeopleAppBar) is a bare row with no fill, and this
          screen's root paints only the uniform ground. */}
      <TopFade color={isClassicSkin ? pmf.ground : skinTokens.background ?? colors.background} scrollY={peopleFadeScrollY} topInset={insets.top} />
    </View>
  );

  const renderSimpleScreen = (title: string, icon: string, description: string) => (
    <View style={[styles.simpleScreen, { backgroundColor: colors.background }]}>
      <MaterialIcons name={iconName(icon)} size={54} color={colors.primary} />
      <Text style={styles.simpleTitle}>{title}</Text>
      <Text style={styles.simpleDescription}>{description}</Text>
    </View>
  );

  const renderSettingsRow = (icon: string, title: string, subtitle: string, tone: "normal" | "danger" = "normal", right?: React.ReactNode) => (
    <View style={styles.settingsRow}>
      <View style={[styles.settingsIconTile, { backgroundColor: tone === "danger" ? "#FFF0F2" : colors.surface }]}>
        <MaterialIcons name={iconName(icon)} size={23} color={tone === "danger" ? "#D3384A" : colors.primary} />
      </View>
      <View style={styles.settingsRowText}>
        <Text style={[styles.settingsRowTitle, tone === "danger" && styles.settingsRowTitleDanger]}>{title}</Text>
        <Text style={styles.settingsRowSubtitle}>{subtitle}</Text>
      </View>
      {right ?? <MaterialIcons name={iconName("chevron-right")} size={24} color={colors.muted} />}
    </View>
  );

  const handleSetFastingStatus = (status: FastDayStatus) => {
    if (!activeFast) {
      setShowFastCreator(true);
      return;
    }
    setFasts((previousFasts) => upsertFastDayStatus(previousFasts, activeFast.id, today, status));
    setProfile((previous) => ({
      ...previous,
      fastingStatus: status,
      fastingStreak: status === "missed" ? 0 : status === "completed" ? Math.max(previous.fastingStreak, activeFastStreak + 1) : previous.fastingStreak,
      lastFastingDate: today,
    }));
  };

  const openProfileEditor = () => {
    setDraftProfileName(profile.name);
    setDraftProfilePhotoUri(profile.photoUri);
    setDraftProfileAvatarAsset(profile.avatarAsset);
    setShowProfileEditor(true);
  };

  const handlePickProfilePhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (!result.canceled && result.assets[0]?.uri) { setDraftProfilePhotoUri(result.assets[0].uri); setDraftProfileAvatarAsset(undefined); }
  };

  const handleSaveProfile = () => {
    const name = draftProfileName.trim();
    if (!name) {
      Alert.alert("Add your name", "Enter a name before saving your profile.");
      return;
    }
    setProfile((previous) => ({ ...previous, name, photoUri: draftProfileAvatarAsset ? undefined : draftProfilePhotoUri, avatarAsset: draftProfilePhotoUri ? undefined : draftProfileAvatarAsset, auraId: draftProfileAvatarAsset?.endsWith("-shiny") || draftProfileAvatarAsset?.startsWith("book-") ? draftProfileAvatarAsset : undefined }));
    setShowProfileEditor(false);
  };

  const openFastEditor = (fastId: string) => {
    const fast = fasts.find((f) => f.id === fastId);
    if (!fast) return;
    setEditingFastId(fastId);
    setDraftFastName(fast.name);
    setDraftFastStartDate(formatIsoToMmDdYyyy(fast.startDate));
    setDraftFastDuration(fast.durationDays);
    setDraftFastType(fast.type);
    setDraftFastFocusItems([...fast.focusItems]);
    setShowFastEditor(true);
  };

  const handleSaveFastEdit = () => {
    if (!editingFastId) return;
    const trimmedName = draftFastName.trim();
    if (!trimmedName) {
      Alert.alert("Add a name", "Enter a fast name before saving.");
      return;
    }
    const parsedStartDate = parseIsoDateFromMmDdYyyy(draftFastStartDate);
    if (!parsedStartDate) {
      Alert.alert("Check start date", "Use MM/DD/YYYY format, such as 05/01/2026.");
      return;
    }
    setFasts((previousFasts) =>
      previousFasts.map((fast) =>
        fast.id === editingFastId
          ? {
              ...fast,
              name: trimmedName,
              startDate: parsedStartDate,
              durationDays: draftFastDuration,
              type: draftFastType,
              focusItems: draftFastFocusItems.filter((item) => item.trim()),
            }
          : fast,
      ),
    );
    setShowFastEditor(false);
    setEditingFastId(null);
  };

  const confirmDeleteFast = (fastId: string) => {
    const fast = fasts.find((f) => f.id === fastId);
    if (!fast) return;
    Alert.alert(
      `Delete "${fast.name}"?`,
      "This removes the fast and all its daily tracking data.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            setFasts((previousFasts) => previousFasts.filter((f) => f.id !== fastId));
            setShowFastEditor(false);
            setEditingFastId(null);
          },
        },
      ],
    );
  };

  const resetFastCreator = () => {
    setDraftFastName("");
    setDraftFastStartDate(formatIsoToMmDdYyyy(today));
    setDraftFastDuration(40);
    setDraftFastType("Health");
    setDraftFastFocusInput("");
    setDraftFastFocusItems([]);
  };

  const addDraftFastFocusItem = () => {
    const item = draftFastFocusInput.trim();
    if (!item) return;
    setDraftFastFocusItems((previousItems) => previousItems.includes(item) ? previousItems : [...previousItems, item]);
    setDraftFastFocusInput("");
  };

  const handleCreateFast = () => {
    const focusItems = draftFastFocusInput.trim() ? [...draftFastFocusItems, draftFastFocusInput.trim()] : draftFastFocusItems;
    const fast = createPersonalFast({
      name: draftFastName || `${draftFastDuration}-Day ${draftFastType} Fast`,
      startDate: draftFastStartDate,
      durationDays: draftFastDuration,
      type: draftFastType,
      focusItems,
      existingCount: fasts.length,
    });
    if (!fast || !normalizeFastDateInput(draftFastStartDate)) {
      Alert.alert("Check fast details", "Use MM-DD-YYYY for the start date and choose a duration.");
      return;
    }
    setFasts((previousFasts) => [fast, ...previousFasts]);
    setShowFastCreator(false);
    resetFastCreator();
  };

  const handleCompletePersonalPrayer = () => {
    setProfile((previous) => {
      if (previous.lastPersonalPrayerDate === today) return previous;
      const nextStreak = previous.lastPersonalPrayerDate === getPreviousDate(today) ? previous.personalPrayerStreak + 1 : 1;
      return { ...previous, personalPrayerStreak: nextStreak, lastPersonalPrayerDate: today };
    });
  };

  // react-native-web's Alert.alert is a no-op, so on web/Electron builds the
  // backup import/export confirmations use the browser's native dialogs.
  // Native iOS/Android keeps the Alert.alert button flows.
  const notifyAlert = (title: string, message: string): void => {
    const dialog = (globalThis as any).alert;
    if (typeof dialog === "function") dialog(`${title}\n\n${message}`);
    else Alert.alert(title, message);
  };
  const confirmDialog = (title: string, message: string): boolean => {
    const dialog = (globalThis as any).confirm;
    if (typeof dialog === "function") return dialog(`${title}\n\n${message}`);
    return true;
  };

  // v315: every completed export stamps the last-export record the
  // Settings Backup row reads. Called only on paths where the backup
  // actually left the app (written to Drive, or written to a file and
  // handed to the share sheet) — never on the failure path.
  const recordLastExport = () => {
    const stamp = new Date().toISOString();
    setLastExportAt(stamp);
    AsyncStorage.setItem(LAST_EXPORT_STORAGE_KEY, stamp).catch(() => undefined);
  };

  // v408: the Nightly auto-export switch — persist his choice to
  // the task's own record, then bring the OS registration in line
  // (register while on, unregister while off).
  const handleAutoExportToggle = (next: boolean) => {
    void (async () => {
      const saved = await setAutoExportEnabled(next).catch(() => null);
      if (saved) setAutoExportRecord(saved);
      await syncAutoExportRegistration(next);
    })();
  };

  const handleExportData = async () => {
    try {
      const payload = await buildExportPayload();
      // v235 — "One Export, Overwritten": when the Drive folder is
      // linked with export writing enabled, the export overwrites the
      // ONE fixed file there (prayercircle-export.json) instead of the
      // share flow producing a new dated copy every time. The payload
      // above is byte-for-byte the same backup as always — only the
      // destination changed. Anything short of a written outcome falls
      // back to the share/save flow below, unchanged, with a one-line
      // hint about the folder after it completes.
      const driveExport = await writeExportToDriveFolder(payload);
      if (driveExport.status === "written") {
        recordLastExport();
        notifyAlert("Export saved", `Export saved to ${driveExport.folderName} — ${DRIVE_EXPORT_FILENAME}, overwritten in place. The same file is replaced every time you export.`);
        return;
      }
      const filename = `prayercircle-backup-${getTodayISOString()}.json`;
      const uri = `${FileSystem.cacheDirectory}${filename}`;
      await FileSystem.writeAsStringAsync(uri, payload, { encoding: FileSystem.EncodingType.UTF8 });
      if (Platform.OS !== "web" && await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: "application/json", dialogTitle: "Export PrayerCircle backup" });
      } else {
        await Share.share({ title: filename, message: payload });
      }
      if (driveExport.status === "unlinked") {
        notifyAlert("Export shared", `Tip: link your Drive folder under Drive folder in DATA & BACKUP and Export overwrites one file there (${DRIVE_EXPORT_FILENAME}) instead of making a new file each time.`);
      } else if (driveExport.status === "not-enabled") {
        notifyAlert("Export shared", `Tip: tap "Enable export writing" under Drive folder in DATA & BACKUP and Export overwrites one file there (${DRIVE_EXPORT_FILENAME}) instead of making a new file each time.`);
      } else if (driveExport.status === "failed") {
        notifyAlert("Export shared", "PrayerCircle could not write to the linked folder, so this export was shared instead. The folder link in DATA & BACKUP may need a refresh.");
      }
      recordLastExport();
    } catch (error) {
      console.error("PrayerCircle export failed", error);
      notifyAlert("Export failed", "PrayerCircle could not create the backup file. Please try again.");
    }
  };

  const handleTestNotification = async () => {
    const scheduled = await scheduleTestNotification();
    if (scheduled) {
      Alert.alert("Test scheduled", "A test notification should appear in about 10 seconds. Leave the app or lock the screen to test background delivery.");
      return;
    }
    const status = await getNotificationPermissionStatus();
    Alert.alert(
      "Notifications are blocked",
      status?.canAskAgain === false
        ? "Android has blocked notifications for PrayerCircle. Open the phone’s Settings, choose PrayerCircle, and turn Notifications on, then try again."
        : "PrayerCircle could not get notification permission on this device. Check the system notification settings and try again.",
    );
  };

  // v480 — ONE import door (Jonathan: "can we just make all imports
  // through one door then? That way we don't have two different import
  // styles?"). DATA & BACKUP carried two rows — "Import data" (a
  // backup restore) and "Import Studio Pack" (the v222 door) — each
  // with its own picker, its own parse, its own failure alerts. They
  // are one row and one handler now: pick the file once, parse it
  // once, and sniff what it IS. A backup (format
  // "prayercircle-backup") walks the restore below; anything else
  // walks the Studio Pack apply. Both branches keep their internals
  // exactly — this is a door merge, not an apply rewrite. The
  // Drive-folder door (checkDriveFolder) is separate and untouched.
  const handleImport = async () => {
    let raw: string | null;
    try {
      raw = await pickImportText();
    } catch (error) {
      console.error("PrayerCircle import failed", error);
      notifyAlert("Import failed", "PrayerCircle could not read that file.");
      return;
    }
    if (raw === null) return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      notifyAlert("Import failed", "That file is not valid JSON.");
      return;
    }
    if (parsed && typeof parsed === "object" && (parsed as { format?: unknown }).format === "prayercircle-backup") {
      await restoreBackup(parsed as Record<string, unknown>);
    } else {
      await applyStudioPackFile(parsed);
    }
  };

  // The restore half of the one door: the standing validation, the
  // standing destructive confirm, and the v480-fixed doRestore
  // (partition → photo restore → the library through saveStudioImports
  // → batched multiSet, with an honest partial alert).
  const restoreBackup = async (parsed: Record<string, unknown>) => {
    try {
      const storageValue = (parsed as { storage?: unknown }).storage;
      if (!storageValue || typeof storageValue !== "object" || Array.isArray(storageValue)) {
        notifyAlert("Invalid backup", "This backup does not contain valid app data.");
        return;
      }
      const entries = Object.entries(storageValue as Record<string, unknown>);
      if (!entries.every(([, value]) => value === null || typeof value === "string")) {
        notifyAlert("Invalid backup", "Some backup values are not valid JSON strings.");
        return;
      }
      const doRestore = async () => {
        try {
          const photos = (parsed as { photos?: unknown }).photos;
          // v480: partition FIRST. The backup's storage carries the
          // imported-chapters library in three layouts (monolith,
          // index, per-chapter chunks — see lib/backup-restore.ts);
          // multiSetting them verbatim resurrects a ~4.4MB single
          // value into the database the v433 file store emptied, the
          // write dies against the ~6MB ceiling, and every real
          // backup failed to restore. The library returns through
          // its own saver below; only the small stores ride multiSet.
          const partition = partitionBackupStorage(entries as [string, string | null][]);
          const restoredStorage = await restorePhotoBackup(Object.fromEntries(partition.storageEntries), photos);
          const restoredEntries = Object.entries(restoredStorage);
          // The imports write carries its own guard: a library that
          // cannot be written must not take the rest of the restore
          // down with it — and must never be reported as restored
          // (the v430/v431 rule: say what did not save).
          let importsError: unknown = null;
          if (partition.imports !== null) {
            try {
              await saveStudioImports(partition.imports as StudioImportsMap);
            } catch (error) {
              importsError = error;
            }
          }
          const stringEntries = restoredEntries.filter((entry): entry is [string, string] => typeof entry[1] === "string");
          for (let batchStart = 0; batchStart < stringEntries.length; batchStart += 100) {
            await AsyncStorage.multiSet(stringEntries.slice(batchStart, batchStart + 100));
          }
          const imported = Object.fromEntries(restoredEntries);
          const readJson = <T,>(key: string, fallback: T): T => {
            try { return imported[key] ? JSON.parse(imported[key] as string) as T : fallback; } catch { return fallback; }
          };
          setPeople(readJson(PEOPLE_STORAGE_KEY, []));
          setJournal(readJson(JOURNAL_STORAGE_KEY, []));
          setFasts(readJson(FASTS_STORAGE_KEY, []));
          setStreakRecord(readJson(PRAYER_STREAK_STORAGE_KEY, { streak: 0, lastCompletedDate: null }));
          setProfile(readJson(PROFILE_STORAGE_KEY, DEFAULT_PROFILE));
          setSettings(readJson(APP_SETTINGS_STORAGE_KEY, settings));
          if (importsError !== null) {
            notifyAlert("Backup partly restored", `Your PrayerCircle data has been restored, but the imported commentary library could not be written: ${importsError instanceof Error ? importsError.message : String(importsError)} Your chapters are safe in the backup file — try the restore again.`);
          } else {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            notifyAlert("Backup restored", "Your PrayerCircle data has been restored. Reopen the Schedule tab to refresh imported schedule or worship data.");
          }
        } catch (error) {
          console.error("PrayerCircle import failed", error);
          notifyAlert("Restore failed", "PrayerCircle could not restore that backup.");
        }
      };
      if (Platform.OS === "web") {
        if (confirmDialog("Restore backup?", "This will replace the data currently stored on this device.")) {
          await doRestore();
        }
      } else {
        Alert.alert("Restore backup?", "This will replace the data currently stored on this device.", [
          { text: "Cancel", style: "cancel" },
          { text: "Restore", style: "destructive", onPress: () => { void doRestore(); } },
        ]);
      }
    } catch (error) {
      console.error("PrayerCircle import failed", error);
      notifyAlert("Import failed", "PrayerCircle could not read that backup file.");
    }
  };

  // The one door's file reading (web file input / native document
  // picker). The two old doors each carried a copy of this; v480
  // keeps one.
  const pickImportText = async (): Promise<string | null> => {
    if (Platform.OS === "web") {
      return new Promise<string | null>((resolve, reject) => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = ".json,application/json";
        input.style.display = "none";
        input.onchange = () => {
          const file = input.files?.[0];
          input.remove();
          if (!file) {
            resolve(null);
            return;
          }
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === "string") resolve(reader.result);
            else reject(new Error("The selected file could not be read as text."));
          };
          reader.onerror = () => reject(reader.error ?? new Error("The selected file could not be read."));
          reader.readAsText(file);
        };
        input.onerror = () => {
          input.remove();
          reject(new Error("The browser could not open the file picker."));
        };
        document.body.appendChild(input);
        input.click();
      });
    }
    const result = await DocumentPicker.getDocumentAsync({ type: "application/json", copyToCacheDirectory: true, multiple: false });
    if (result.canceled || !result.assets?.[0]?.uri) return null;
    return FileSystem.readAsStringAsync(result.assets[0].uri, { encoding: FileSystem.EncodingType.UTF8 });
  };

  // v222 — the DATA import door for the Commentary Studio. Mirrors the
  // backup import's file handling (web file input / native document
  // picker), then applies a validated studio file. The parse (v231:
  // parseStudioFileFull) validates EVERYTHING first, so a malformed
  // file changes nothing: no partial application, ever. Notes replace
  // that chapter's imported commentary entries only — the marks layer
  // is a different store and is never touched (the v417 mark-changes
  // section below is the one named exception). Chapter states walk
  // transitionChapterStatus, the same door as tapping in the app.
  // Schedule events land as planned items, deduped by
  // (date, start, title); whiteSpace is advisory and is never stored.
  // v231 — "One Door": this single row takes ANY studio file. Earlier
  // builds grew a dedicated row per pack kind (Studio / People /
  // Ministries) because parseStudioFile returns one kind per file;
  // parseStudioFileFull reads the whole file instead — every section
  // it carries, standalone pack or full backup — validates EVERYTHING
  // first (one bad section rejects the whole file), then applies each
  // section through the applier it always had:
  //   notes     → chapter overrides (marks layer untouched) + each
  //               payload's chapterState through transitionChapterStatus
  //   states    → notes states through the same transition door; read
  //               marks merge forward-only (v228)
  //   schedule  → mergeStudioSchedule, deduped by (date, start, title);
  //               whiteSpace is advisory and never stored
  //   people    → applyStudioPeoplePack: upsert-only merge, dates
  //               forward-only, a need's longer words become a Journal
  //               moment (updated, never duplicated, on re-import)
  //   ministries → applyStudioMinistriesPack: upsert by id plus the
  //               deletedIds tombstones the file explicitly names —
  //               the one authorized deletion channel, ministries only
  //   markChanges → applyStudioMarkChanges (v417): the ONE exception
  //               to the marks layer's import immunity — a change
  //               list merged item-by-item, touching only the
  //               highlights it names (upserts + named tombstones),
  //               after a one-deep snapshot of the pre-apply map
  //   v365: the schedule section grew its own tombstone channel —
  //               a pack's deletedSchedule names events/todos by exact
  //               (date, start, title) key, the desk's Option B word;
  //               absence still deletes nothing, on either door
  //   schedule Ministry rows (v237) → mergeStudioScheduleMinistries,
  //               run last: a Ministry row's bibleBook/bibleChapter
  //               lands on the matching ministry record (created when
  //               the desk's Schedule tab is its only source)
  // One combined summary names what the whole file did.
  // v345: the door also takes the COMBINED pack (prayercircle-pack.json)
  // — the five packs' flat union under a "pack": "combined" marker (the
  // envelope contract lives on parseStudioFileFull). The summary grew
  // honest: schedule counts split by kind with dedupe matches named,
  // and schedule rows with invalid minutes are repaired at validation
  // (timed → 60, all day → 0) and counted, never silently refused.
  // v480: this apply is the pack half of the ONE import door —
  // handleImport above picks and parses the file once, and routes
  // anything that is not a backup here.
  const applyStudioPackFile = async (parsed: unknown) => {
    try {
      let plan: StudioFilePlan;
      try {
        plan = parseStudioFileFull(parsed);
      } catch (error) {
        console.error("PrayerCircle studio import parse failed", error);
        notifyAlert("Import failed", "That file is not a PrayerCircle backup or a Studio Pack.");
        return;
      }

      // Pre-flight: the people merge is pure and can refuse (a journal
      // entry matching nobody in the app). Compute it BEFORE any store
      // is written, so a refused file changes nothing at all — the
      // same validate-first discipline as the parse above.
      let peopleResult: ReturnType<typeof applyStudioPeoplePack> | null = null;
      if (plan.people) {
        const [storedPeople, storedJournal] = await Promise.all([loadStoredPeople(), loadStoredJournal()]);
        try {
          peopleResult = applyStudioPeoplePack(storedPeople, storedJournal, plan.people);
        } catch (error) {
          notifyAlert("Studio pack not applied", error instanceof Error ? error.message : "That studio pack could not be applied.");
          return;
        }
      }

      const counts: StudioApplyCounts = emptyStudioApplyCounts();

      // v430 — every section applies under its own guard. A section
      // whose write throws (a full storage database is the known
      // case) is recorded by name with its reason, and the sections
      // behind it still land; the final alert below reports what
      // landed and names what didn't, instead of the old catch-all
      // blaming the file. Validation still happens for the WHOLE
      // file before any of this — a malformed section still rejects
      // the file untouched, and the people pre-flight above still
      // refuses before a single write.
      const sectionFailures: StudioSectionFailure[] = [];
      let sectionsAttempted = 0;
      const attemptSection = async (section: string, apply: () => Promise<void>): Promise<void> => {
        sectionsAttempted += 1;
        await attemptStudioSection(sectionFailures, section, apply);
      };

      // Chapter states from BOTH sources walk the same transition
      // door: a notes payload's chapterState, then a states section's
      // notesState. transitionChapterStatus saves as it goes. The
      // study state is shared by both walks and loads lazily — the
      // first walk that needs it brings it in.
      let studyState: Awaited<ReturnType<typeof loadStudyState>> | null = null;
      const walkState = async (book: string, chapter: number, to: StudyStatus) => {
        if (studyState === null) studyState = await loadStudyState();
        const result = await transitionChapterStatus(studyState, book, chapter, to);
        studyState = result.state;
        counts.statesSet += 1;
      };

      if (plan.notes) {
        const notes = plan.notes;
        await attemptSection("Notes", async () => {
          const current = await loadStudioImports();
          const { next, chaptersUpdated } = applyStudioChapters(current, notes);
          await saveStudioImports(next);
          counts.chaptersUpdated = chaptersUpdated;
          for (const chapter of notes) {
            if (chapter.chapterState === undefined) continue;
            await walkState(chapter.book, chapter.chapter, chapter.chapterState);
          }
        });
      }

      if (plan.states) {
        const states = plan.states;
        await attemptSection("States", async () => {
          for (const entry of states.chapters) {
            if (entry.notesState === null) continue;
            await walkState(entry.book, entry.chapter, entry.notesState);
          }
          // Read marks merge forward-only: a stale export never
          // un-reads a chapter or re-dates one backwards (v228).
          if (studyState === null) studyState = await loadStudyState();
          const reads = applyStudioStatesReads(studyState, states.chapters);
          counts.readMarks = reads.applied;
          counts.readMarksAlreadyThere = reads.alreadyThere;
          if (reads.applied > 0) {
            studyState = reads.state;
            await saveStudyState(studyState);
          }
        });
      }

      if (plan.schedule) {
        await attemptSection("Schedule", async () => {
          if (!plan.schedule) return;
          const readStoredArray = async (key: string): Promise<unknown[]> => {
            try {
              const stored = await AsyncStorage.getItem(key);
              const value = stored ? JSON.parse(stored) : [];
              return Array.isArray(value) ? value : [];
            } catch {
              return [];
            }
          };
          const existingEvents = (await readStoredArray(SCHEDULE_EVENTS_KEY))
            .filter((item): item is ScheduleEvent => !!item && typeof item === "object" && typeof (item as ScheduleEvent).title === "string" && typeof (item as ScheduleEvent).date === "string");
          const existingTodos = (await readStoredArray(SCHEDULE_TODOS_KEY))
            .filter((item): item is ScheduleTodo => !!item && typeof item === "object" && typeof (item as ScheduleTodo).title === "string" && typeof (item as ScheduleTodo).date === "string");
          const merged = mergeStudioSchedule(existingEvents, existingTodos, plan.schedule);
          // v365: the pack's schedule tombstones (Option B) land after
          // the merge — exact-key deletions of items the desk itself
          // once held, the only deletion the schedule bridge performs.
          // An absent list removes nothing; the count feeds the honest
          // summary's "Removed: N".
          const afterTombstones = applyScheduleTombstones(
            merged.events,
            merged.todos,
            plan.schedule.deletedSchedule,
          );
          await AsyncStorage.setItem(SCHEDULE_EVENTS_KEY, JSON.stringify(afterTombstones.events));
          await AsyncStorage.setItem(SCHEDULE_TODOS_KEY, JSON.stringify(afterTombstones.todos));
          // v345: the split counts feed the honest summary (events and
          // todos apart, dedupe matches named), and the minutes the
          // validator repaired ride along so the repair is reported.
          counts.scheduleEventsAdded = merged.eventsAdded;
          counts.scheduleTodosAdded = merged.todosAdded;
          counts.scheduleEventsAlreadyThere = merged.eventsAlreadyThere;
          counts.scheduleTodosAlreadyThere = merged.todosAlreadyThere;
          counts.scheduleRemoved = afterTombstones.removed;
          counts.minutesRepaired = plan.schedule.minutesRepaired ?? 0;
        });
      }

      if (peopleResult) {
        await attemptSection("People", async () => {
          if (!peopleResult) return;
          await AsyncStorage.setItem(PEOPLE_STORAGE_KEY, JSON.stringify(peopleResult.people));
          await AsyncStorage.setItem(JOURNAL_STORAGE_KEY, JSON.stringify(peopleResult.journal));
          setPeople(resetDailyPrayerCompletionsIfNeeded(peopleResult.people, today));
          setJournal(peopleResult.journal);
          counts.peopleUpdated = peopleResult.summary.peopleUpdated;
          counts.needs = peopleResult.summary.needs;
          counts.journalEntries = peopleResult.summary.journalEntries;
        });
      }

      if (plan.ministries) {
        const ministries = plan.ministries;
        await attemptSection("Ministries", async () => {
          const storedMinistries = await loadStoredMinistries();
          const result = applyStudioMinistriesPack(storedMinistries, ministries);
          await AsyncStorage.setItem(SCHEDULE_MINISTRIES_KEY, JSON.stringify(result.ministries));
          counts.ministriesAdded = result.summary.added;
          counts.ministriesUpdated = result.summary.updated;
          counts.ministriesDeleted = result.summary.deleted;
        });
      }

      // v417 — the mark-changes door: the one authorized exception
      // to the marks layer's import immunity. The section is a
      // change list, never a snapshot: applyStudioMarkChanges
      // merges it item-by-item into the marks store (touching only
      // the highlights the file names), after stashing a one-deep
      // snapshot of the pre-apply map — see studio-marks.ts.
      if (plan.markChanges) {
        const markChanges = plan.markChanges;
        await attemptSection("Mark changes", async () => {
          const result = await applyStudioMarkChanges(markChanges);
          counts.markChangesUpserted = result.upserted;
          counts.markChangesRemoved = result.removed;
        });
      }

      // v360 — the email digest's safe door: the section writes
      // ONLY its own key (prayercircle.email-digest.v1). It never
      // goes through the backup restore, whose absent-key empty
      // fallbacks would wipe people/journal/fasts/streak/profile
      // if a digest-only file ever reached it — a pack carrying
      // only a digest changes nothing else in the app.
      // v407: the write is FORWARD-ONLY now, like the gas
      // snapshot's — until v407 this door rewrote the key
      // unconditionally, so a stale digest file arriving late
      // could rewind the Email page. The count follows what
      // happened.
      if (plan.emailDigest) {
        await attemptSection("Email digest", async () => {
          if (!plan.emailDigest) return;
          const appliedDigest = await storeEmailDigestForwardOnly(plan.emailDigest);
          if (appliedDigest) counts.emailDigest = 1;
        });
      }

      // v379 — the gas snapshot's safe door, the digest's sibling:
      // the section writes ONLY its own key
      // (prayercircle.gas-prices.v1), and the write is
      // FORWARD-ONLY — an older snapshot arriving late never
      // rewinds the prices waiting on the Gas page
      // (lib/gas-prices.ts). The count follows what happened.
      if (plan.gasPrices) {
        await attemptSection("Gas prices", async () => {
          if (!plan.gasPrices) return;
          const appliedGas = await storeGasSnapshotForwardOnly(plan.gasPrices);
          if (appliedGas) counts.gasPrices = 1;
        });
      }

      // v407 — the news briefing's safe door, the third morning
      // sibling: the section writes ONLY its own key
      // (prayercircle.news-briefing.v1), FORWARD-ONLY — an older
      // briefing arriving late never rewinds the headlines
      // waiting on the News page (lib/news-briefing.ts). While
      // a snapshot is stored, the page renders it instead of
      // fetching live. The count follows what happened.
      if (plan.newsBriefing) {
        await attemptSection("News briefing", async () => {
          if (!plan.newsBriefing) return;
          const appliedNews = await storeNewsBriefingForwardOnly(plan.newsBriefing);
          if (appliedNews) counts.newsBriefing = 1;
        });
      }

      // v472 — the weather snapshot's safe door, the fourth
      // morning sibling: the section writes ONLY its own key
      // (prayercircle.weather.v1), FORWARD-ONLY — an older
      // snapshot arriving late never rewinds the temperature
      // waiting for the Schedule summary's closing clause
      // (lib/weather-snapshot.ts). The count follows what
      // happened.
      if (plan.weather) {
        await attemptSection("Weather", async () => {
          if (!plan.weather) return;
          const appliedWeather = await storeWeatherSnapshotForwardOnly(plan.weather);
          if (appliedWeather) counts.weather = 1;
        });
      }

      // v237/v239: a schedule pack's Ministry rows may carry the
      // session's record fields (the studio's schedule editor asks
      // for them there — the Bible book/chapter since v237, the
      // genre/dueDate/travel/color/links/completion since v239).
      // They land on the ministry records — AFTER the ministries
      // pack above, so a file carrying both finds the pack's records
      // already in place (matched, never duplicated) and the
      // full-records pack stays the authority. Every Ministry row is
      // handed over; the merge itself ignores a bare row.
      if (plan.schedule) {
        const linkRows = plan.schedule.events.filter((ev) => ev.type === 'Ministry');
        if (linkRows.length > 0) {
          // v430: the link step stays HERE, after the ministries
          // pack (the ordering the paragraphs above exist for), but
          // it is part of the schedule section — its guard carries
          // the Schedule name, and it is only attempted when the
          // file actually carries Ministry rows to tie.
          const schedule = plan.schedule;
          await attemptSection("Schedule", async () => {
            const storedMinistries = await loadStoredMinistries();
            const linked = mergeStudioScheduleMinistries(storedMinistries, {
              weekOf: schedule.weekOf,
              events: linkRows,
            });
            if (linked.linked > 0) {
              await AsyncStorage.setItem(SCHEDULE_MINISTRIES_KEY, JSON.stringify(linked.ministries));
              counts.ministriesLinked = linked.linked;
            }
          });
        }
      }

      // v478 — a weather section that actually landed refreshes
      // the widgets NOW: the Daily Breakdown's header reads the
      // store this import just wrote (the push layer loads it
      // into the snapshot), and nothing in this screen's state
      // changes for a weather-only pack — without this, the
      // header would wait for the next foreground/background
      // cycle despite the data already standing in the store.
      if (counts.weather > 0) void refreshAndPushWidgets();

      // v430 — the report follows what actually happened. Nothing
      // failed: the standing summary, unchanged. Some sections
      // failed: the same summary of what landed, then a plain line
      // per failed section with its reason. Everything attempted
      // failed: no summary (nothing landed to summarize) — the
      // failure lines carry the reasons, starting with the first.
      if (sectionFailures.length === 0) {
        notifyAlert("Studio pack imported", formatStudioImportSummary(plan, counts));
      } else if (sectionFailures.length < sectionsAttempted) {
        notifyAlert(
          "Studio pack partly imported",
          `${formatStudioImportSummary(plan, counts)}\n\n${formatStudioSectionFailures(sectionFailures)}`,
        );
      } else {
        notifyAlert("Import failed", formatStudioSectionFailures(sectionFailures));
      }
    } catch (error) {
      console.error("PrayerCircle studio import failed", error);
      notifyAlert("Import failed", "PrayerCircle could not read that studio pack file.");
    }
  };

  // v223 — "Drive, On Its Own": the app reads the linked folder itself.
  // Android-first via the Storage Access Framework (no Drive API, no
  // OAuth, no server): the Drive app syncs the folder locally, SAF
  // reads the local copies. The Drive module lists and reads, never
  // writes, renames, or deletes — checks run at launch (silent) and on
  // demand. Applied items walk the same v222 door; regressions wait in
  // the held list for an explicit Apply / Dismiss; the journal records
  // every check.
  // v235 — the ONE exception to read-only, and it lives outside the
  // Drive module on purpose (lib/bible-v205/drive-export.ts): when the
  // link carries his export-writing opt-in, Export Data overwrites the
  // single fixed export file in the folder. Nothing else is written,
  // and nothing is ever deleted.
  const [driveLink, setDriveLink] = useState<DriveLink | null>(null);
  const [driveJournal, setDriveJournal] = useState<DriveJournal>({ lastCheckAt: null, files: {} });
  const [driveHeld, setDriveHeld] = useState<HeldItem[]>([]);
  const [driveChecking, setDriveChecking] = useState(false);
  const [driveHeldExpanded, setDriveHeldExpanded] = useState(false);
  const [driveJournalExpanded, setDriveJournalExpanded] = useState(false);

  const refreshDriveState = useCallback(async () => {
    const [link, journal, held] = await Promise.all([loadDriveLink(), loadDriveJournal(), loadHeldItems()]);
    setDriveLink(link);
    setDriveJournal(journal);
    setDriveHeld(held);
  }, []);

  const runDriveCheck = useCallback(async (silent: boolean) => {
    if (Platform.OS !== "android") {
      if (!silent) notifyAlert("Drive folders", "Drive folders need the Android app — the folder picker lives there.");
      return;
    }
    if (driveChecking) return;
    setDriveChecking(true);
    try {
      const summary = await checkDriveFolder();
      await refreshDriveState();
      // v478 — anything the check applied can feed a widget:
      // the weather header reads the store the Drive door may
      // just have written, and schedule applies land in the
      // same stores the builders read. Push fresh snapshots
      // now rather than waiting for the next app-state cycle
      // (the push dedupes unchanged sets, so a check that
      // changed nothing widget-shaped costs nothing).
      if (summary.applied > 0) void refreshAndPushWidgets();
      if (summary.peopleApplied > 0) {
        // A people pack merged into the stores during the check —
        // refresh this screen's people/journal so the desk's work is
        // visible without a restart.
        const [freshPeople, freshJournal] = await Promise.all([loadStoredPeople(), loadStoredJournal()]);
        setPeople(resetDailyPrayerCompletionsIfNeeded(freshPeople, today));
        setJournal(freshJournal);
      }
      if (!summary.linked) {
        if (!silent) notifyAlert("Drive folders", "No Drive folder is linked yet. Link one first, then check again.");
        return;
      }
      if (summary.permissionLost) {
        if (!silent) notifyAlert("Drive folders", "PrayerCircle lost access to the linked folder. Unlink it in Settings → DATA, then tap the Drive row and pick the folder again.");
        // v362: the silent launch toast fires once per loss run —
        // the check verifies the loss (one retry) and reports
        // whether this loss has already had its say. A folder that
        // is still lost stays quiet on later opens; the Settings →
        // DATA row keeps showing the true state regardless.
        else if (summary.permissionLostNoticeDue) showDriveToast("Drive: folder access lost — unlink and pick it again in Settings → DATA");
        return;
      }
      if (summary.errors.length > 0 && !silent) {
        notifyAlert("Drive check", [...summary.errors, `Applied: ${summary.applied} · Held: ${summary.held} · Skipped: ${summary.skipped}`].join("\n"));
        return;
      }
      if (summary.notice && silent) showDriveToast(summary.notice);
      if (!silent) {
        notifyAlert("Drive check", `Applied: ${summary.applied} · Held: ${summary.held} · Skipped: ${summary.skipped}${summary.errors.length > 0 ? `\n${summary.errors.join("\n")}` : ""}`);
      }
    } catch (error) {
      console.error("PrayerCircle drive check failed", error);
      if (!silent) notifyAlert("Drive check failed", "PrayerCircle could not read the linked folder.");
    } finally {
      setDriveChecking(false);
    }
  }, [driveChecking, refreshDriveState, showDriveToast]);

  // Launch check: once, silent, never a blocking alert. The check loads
  // its stores fresh, so it is correct regardless of UI load order.
  const driveLaunchChecked = useRef(false);
  useEffect(() => {
    if (driveLaunchChecked.current) return;
    driveLaunchChecked.current = true;
    void (async () => {
      await refreshDriveState();
      await runDriveCheck(true);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDriveRowPress = async () => {
    if (Platform.OS !== "android") {
      notifyAlert("Drive folders", "Drive folders need the Android app — the folder picker lives there.");
      return;
    }
    if (!driveLink) {
      const link = await linkDriveFolder().catch(() => null);
      if (!link) return;
      setDriveLink(link);
      notifyAlert("Drive folder linked", `PrayerCircle will check "${link.name}" on launch and whenever you tap Check Drive now. The only thing it ever writes there is ${DRIVE_EXPORT_FILENAME}, when you tap Export Data — nothing else in the folder is written, changed, or deleted.`);
      return;
    }
    Alert.alert("Drive folder", `Linked: ${driveLink.name}\nPrayerCircle checks this folder on launch.${driveFolderCanWrite(driveLink) ? ` Export Data overwrites ${DRIVE_EXPORT_FILENAME} in it — one file, replaced every time.` : " Export writing is off — the folder is read-only to this app."}`, [
      { text: "Check now", onPress: () => { void runDriveCheck(false); } },
      {
        text: "Unlink",
        style: "destructive",
        onPress: async () => {
          await saveDriveLink(null);
          setDriveLink(null);
        },
      },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  // v235 — the grant upgrade for a pre-v235 (read-only) link: re-run the
  // folder pick so the link comes back with export writing enabled.
  // Picking the same folder keeps everything else identical; cancelling
  // changes nothing.
  const handleEnableExportWriting = async () => {
    const link = await linkDriveFolder().catch(() => null);
    if (!link) return;
    setDriveLink(link);
    notifyAlert("Export writing on", `Export Data now overwrites ${DRIVE_EXPORT_FILENAME} in "${link.name}" — the same file every time, no new copies. That is the only file PrayerCircle ever writes in the folder, and it never deletes anything there.`);
  };

  const handleApplyHeld = async (item: HeldItem) => {
    try {
      await applyHeldItem(item);
      await refreshDriveState();
    } catch (error) {
      console.error("PrayerCircle held apply failed", error);
      notifyAlert("Could not apply", "That update could not be applied right now.");
    }
  };

  const handleDismissHeld = async (id: string) => {
    await dismissHeldItem(id);
    await refreshDriveState();
  };

  const driveJournalSummary = () => {
    const files = Object.values(driveJournal.files);
    const applied = files.reduce((sum, f) => sum + f.applied, 0);
    const held = files.reduce((sum, f) => sum + f.held, 0);
    const skipped = files.filter((f) => f.skipped).length;
    const when = driveJournal.lastCheckAt ? new Date(driveJournal.lastCheckAt).toLocaleString() : "never";
    return `Last check: ${when} · Applied ${applied} · Held ${held} · Skipped ${skipped}`;
  };

  // v315 "Settings, To the Drawing" — the page rebuilt to the
  // approved blend drawing (settings-expressive-blend-v7-final.html):
  // the v5 app bar, ONE wide low tonal hero band carrying the LIVE
  // roster count and the identity line, then Look / Schedule &
  // Alerts (slim) / Data & Backup / App, and the three destructive
  // actions behind a single Warning door with a two-step confirm.
  // The old profile/stats card and the FASTING card are GONE (his
  // ruling: the fast lives on the identity line here and in full on
  // Profile). Every control that existed before the rebuild exists
  // here, wired to the same state and handlers. All colour derives
  // from the palette via deriveSettingsMaterial (seed × appearance ×
  // skin) — the drawing's violets are roles, never values.
  const renderSettingsScreen = () => {
    const sm = deriveSettingsMaterial(colors.primary, {
      background: colors.background,
      surface: colors.surface,
      foreground: colors.foreground,
      muted: colors.muted,
      border: colors.border,
    });
    const themeDef = getAccentThemeDefinition(settings.colorTheme);
    const skinDef = getSkinThemeDefinition(settings.skinTheme);
    const appIconDef = getAppIconDef(selectedAppIconId);
    const rosterCount = people.filter((person) => !person.isPersonal).length;
    const quietDef = quietHoursRangeDef(settings.quietHoursRange);
    const appVersion = Constants.expoConfig?.version ?? "1.0.0";
    const nativeBuild = Constants.nativeBuildVersion ? Number.parseInt(Constants.nativeBuildVersion, 10) : Number.NaN;
    const currentBuild = Number.isFinite(nativeBuild) ? nativeBuild : null;
    const buildLabel = currentBuild !== null ? `Build v${currentBuild}` : `Version ${appVersion}`;
    const lastExportLabel = lastExportAt
      ? `Last export: ${new Date(lastExportAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
      : "Not exported yet";
    // v408: the auto-export status line — the last run from the
    // task's record, or the live blocker (no link / writing not
    // enabled). Null renders nothing (nothing before the first run).
    const autoExportStatus = autoExportRecord ? autoExportStatusLine(autoExportRecord, driveLink) : null;

    // The update check is a REAL comparison or it says nothing:
    // "current" / "available" are only set from the repo's latest
    // release tag against this build's true number; a build number
    // the device can't report makes the outcome "unknown" (latest
    // shown, nothing claimed), and any fetch failure is "failed".
    const checkForUpdates = async () => {
      if (updateCheck.status === "checking") return;
      if (updateCheck.status === "available") {
        Linking.openURL(`https://github.com/ir0weez/prayer-app/releases/tag/${updateCheck.latestTag}`).catch(() => undefined);
        return;
      }
      setUpdateCheck({ status: "checking" });
      try {
        const response = await fetch("https://api.github.com/repos/ir0weez/prayer-app/releases/latest", { headers: { Accept: "application/vnd.github+json" } });
        if (!response.ok) throw new Error("release check failed");
        const data = (await response.json()) as { tag_name?: unknown };
        const tag = typeof data.tag_name === "string" ? data.tag_name : "";
        const match = /-v(\d+)$/.exec(tag);
        if (!match) throw new Error("release tag carries no build number");
        const latestBuild = Number.parseInt(match[1], 10);
        if (currentBuild === null) {
          setUpdateCheck({ status: "unknown", latestBuild });
        } else if (latestBuild <= currentBuild) {
          setUpdateCheck({ status: "current", latestBuild });
        } else {
          setUpdateCheck({ status: "available", latestBuild, latestTag: tag });
        }
      } catch {
        setUpdateCheck({ status: "failed" });
      }
    };
    const updateSub = updateCheck.status === "checking"
      ? "Checking…"
      : updateCheck.status === "unknown"
        ? `Latest build: v${updateCheck.latestBuild}`
        : updateCheck.status === "failed"
          ? "Couldn't check — tap to try again"
          : buildLabel;
    const updateChip = updateCheck.status === "current"
      ? { label: "Up to date", backgroundColor: sm.goodChipBg, color: sm.goodChipInk }
      : updateCheck.status === "available"
        ? { label: `v${updateCheck.latestBuild} available`, backgroundColor: sm.primaryContainer, color: sm.onPrimaryContainer }
        : null;

    // The Warning door's three actions — the exact handlers the old
    // DANGER ZONE dialogs confirmed, now behind the door's own
    // two-step "Tap again to confirm".
    const doResetTodaysPrayers = () => {
      const todayIso = getTodayISOString();
      const updated = people.map((p) => ({
        ...p,
        lastPrayerCompletedDate: p.lastPrayerCompletedDate === todayIso ? null : p.lastPrayerCompletedDate,
      }));
      setPeople(updated);
      AsyncStorage.setItem(PEOPLE_STORAGE_KEY, JSON.stringify(normalizePeopleForStorage(updated))).catch(() => undefined);
    };
    const doClearAllNotifications = () => {
      clearAllScheduledNotifications().catch(() => undefined);
    };
    const doClearAllData = () => {
      setPeople([]);
      setJournal([]);
      setFasts([]);
      setStreakRecord({ streak: 0, lastCompletedDate: null });
      setProfile(DEFAULT_PROFILE);
      AsyncStorage.removeItem("prayercircle.xp.v1").catch(() => undefined);
      AsyncStorage.removeItem("prayercircle.xp-awards.v1").catch(() => undefined);
      AsyncStorage.setItem(PEOPLE_STORAGE_KEY, JSON.stringify([])).catch(() => undefined);
      AsyncStorage.setItem(JOURNAL_STORAGE_KEY, JSON.stringify([])).catch(() => undefined);
      AsyncStorage.setItem(FASTS_STORAGE_KEY, JSON.stringify([])).catch(() => undefined);
      AsyncStorage.setItem(PRAYER_STREAK_STORAGE_KEY, JSON.stringify({ streak: 0, lastCompletedDate: null })).catch(() => undefined);
      AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(DEFAULT_PROFILE)).catch(() => undefined);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    };

    // ── Row furniture, in the drawing's measures ──
    const rowTitleStyle = { fontSize: 16, fontWeight: "600", color: sm.ink } as const;
    const rowSubStyle = { fontSize: 12.5, fontWeight: "500", color: sm.inkSoft, marginTop: 1 } as const;
    const tile = (icon: string, filled = false) => (
      <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: filled ? sm.primaryContainer : sm.containerLow, alignItems: "center", justifyContent: "center" }}>
        <MaterialIcons name={iconName(icon)} size={22} color={filled ? sm.onPrimaryContainer : sm.deep} />
      </View>
    );
    const groupLabel = (label: string) => (
      <View style={{ flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 4, paddingTop: 26, paddingBottom: 11 }}>
        <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: colors.primary }} />
        <Text style={{ fontSize: 12, fontWeight: "800", letterSpacing: 2.2, color: sm.deep }}>{label}</Text>
      </View>
    );
    const groupCardStyle = { backgroundColor: sm.card, borderColor: skinTokens.isEightBit ? (skinTokens.border ?? colors.border) : colors.border };
    const navRow = (opts: { icon: string; filled?: boolean; title: string; sub?: string; value?: string; onPress?: () => void; first?: boolean; chevron?: boolean }) => {
      const rowStyle = { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 14, paddingHorizontal: 18, borderTopWidth: opts.first ? 0 : 1, borderTopColor: sm.line } as const;
      const body = (
        <>
          {tile(opts.icon, opts.filled)}
          <View style={{ flex: 1 }}>
            <Text style={rowTitleStyle}>{opts.title}</Text>
            {opts.sub ? <Text style={rowSubStyle}>{opts.sub}</Text> : null}
          </View>
          {opts.value ? <Text style={{ fontSize: 14, fontWeight: "600", color: sm.inkSoft }}>{opts.value}</Text> : null}
          {opts.chevron === false ? null : <MaterialIcons name="chevron-right" size={22} color={sm.inkSoft} />}
        </>
      );
      return opts.onPress ? (
        <Pressable onPress={opts.onPress} style={({ pressed }) => [rowStyle, pressed && { opacity: 0.7 }]}>{body}</Pressable>
      ) : (
        <View style={rowStyle}>{body}</View>
      );
    };
    const slimSwitchRow = (opts: { title: string; value: boolean; onChange: (next: boolean) => void; first?: boolean }) => (
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 11, paddingHorizontal: 16, borderTopWidth: opts.first ? 0 : 1, borderTopColor: sm.line }}>
        <Text style={{ flex: 1, fontSize: 15, fontWeight: "500", color: sm.ink }}>{opts.title}</Text>
        <M3Switch value={opts.value} onValueChange={opts.onChange} />
      </View>
    );
    const segRow = <T extends string | number,>(opts: { options: { value: T; label: string }[]; selected: T; onSelect: (next: T) => void; onPanel?: boolean }) => (
      <View style={{ flexDirection: "row", backgroundColor: opts.onPanel ? sm.card : sm.containerLow, borderRadius: 999, padding: 4, gap: 2 }}>
        {opts.options.map((option) => {
          const selected = option.value === opts.selected;
          return (
            <Pressable
              key={String(option.value)}
              onPress={() => opts.onSelect(option.value)}
              style={({ pressed }) => [
                { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 8, paddingHorizontal: 6, borderRadius: 999, backgroundColor: selected ? (opts.onPanel ? sm.primaryContainer : sm.card) : "transparent" },
                selected && !opts.onPanel ? { shadowColor: sm.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 2 } : null,
                pressed && { opacity: 0.75 },
              ]}
            >
              <Text style={{ fontSize: 13.5, fontWeight: selected ? "700" : "500", color: selected ? (opts.onPanel ? sm.onPrimaryContainer : sm.ink) : sm.inkSoft }}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
    );
    const dangerRow = (key: "reset" | "notifications" | "clear", title: string, sub: string | undefined, onConfirm: () => void) => {
      const armed = dangerArmed === key;
      return (
        <View key={key} style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 12, paddingVertical: 13, paddingHorizontal: 18, borderTopWidth: 1, borderTopColor: sm.dangerLine }}>
          <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: sm.dangerTile, alignItems: "center", justifyContent: "center" }}>
            <MaterialIcons name="warning" size={19} color={sm.dangerInk} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15, fontWeight: "600", color: sm.dangerInk }}>{title}</Text>
            {sub ? <Text style={{ fontSize: 12.5, fontWeight: "500", color: sm.dangerInk, opacity: 0.75, marginTop: 1 }}>{sub}</Text> : null}
          </View>
          {armed ? (
            <Pressable onPress={() => { setDangerArmed(null); onConfirm(); }} style={({ pressed }) => [{ backgroundColor: sm.dangerFill, borderRadius: 999, paddingVertical: 9, paddingHorizontal: 15, marginLeft: "auto" }, pressed && { opacity: 0.8 }]}>
              <Text style={{ fontSize: 13, fontWeight: "800", color: sm.dangerFillInk }}>Tap again to confirm</Text>
            </Pressable>
          ) : (
            <Pressable onPress={() => setDangerArmed(key)} style={({ pressed }) => [{ width: 36, height: 36, borderRadius: 999, alignItems: "center", justifyContent: "center" }, pressed && { opacity: 0.6 }]}>
              <MaterialIcons name="chevron-right" size={22} color={sm.dangerInk} />
            </Pressable>
          )}
        </View>
      );
    };

    return (
    <View style={{ flex: 1 }}>
    <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1, backgroundColor: sm.ground, marginTop: -insets.top }} contentContainerStyle={styles.settingsContent} onScroll={topFadeScrollHandler(settingsFadeScrollY)} scrollEventThrottle={16}>
      {/* v347: edge-to-edge — the frame reaches the screen's
          literal top (marginTop above) so content scrolls INTO
          the tray zone and ghosts under the fade; this spacer
          returns the inset to the content, so at rest everything
          sits exactly where it sat. */}
      <View style={{ height: insets.top }} />
      {/* The app bar — the drawing's v5 form: tonal back tile +
          title, nothing else (the build lives in the App group). */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingBottom: 4 }}>
        <Pressable onPress={() => setActiveTab("more")} style={({ pressed }) => [{ width: 40, height: 40, borderRadius: 14, backgroundColor: sm.containerLow, alignItems: "center", justifyContent: "center" }, pressed && { opacity: 0.7 }]}>
          <MaterialIcons name="chevron-left" size={20} color={sm.deep} />
        </Pressable>
        <Text style={[{ flex: 1, fontSize: 29, fontWeight: "800", letterSpacing: -0.6, color: sm.ink }, skinTokens.displayFont ? { fontFamily: skinTokens.displayFont, fontSize: 16, lineHeight: 26 } : null]}>Settings</Text>
      </View>

      {/* The hero — a wide, LOW tonal band: the live roster count is
          the one hero element; the identity line rides inside it. */}
      <PaperSettle index={0} style={{ marginTop: 14 }}>
        <BitSettle index={0}>
          <Pressable onPress={() => router.push("/profile")} style={({ pressed }) => [{ backgroundColor: sm.primaryContainer, borderRadius: 28, paddingVertical: 16, paddingHorizontal: 20 }, pressed && { opacity: 0.85 }]}>
            <Text style={{ fontSize: 11, fontWeight: "800", letterSpacing: 2.6, color: colors.primary }}>YOUR ROSTER</Text>
            <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 14, marginTop: 6 }}>
              <Text style={{ fontSize: 56, fontWeight: "900", lineHeight: 54, letterSpacing: -2, color: sm.heroInk }}>{rosterCount}</Text>
              <Text style={{ fontSize: 17, fontWeight: "600", lineHeight: 22, color: sm.onPrimaryContainer, paddingBottom: 7, flexShrink: 1 }}>people you pray for</Text>
            </View>
            <View style={{ height: 1, backgroundColor: sm.heroInk, opacity: 0.14, marginTop: 14 }} />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 12 }}>
              <AvatarImage id="profile" name={profile.name} avatarAsset={profile.avatarAsset} auraId={profile.auraId} auraMode="static" profileLevel={xpProgress.level} photoUri={profile.photoUri} size={34} fallbackColor={sm.deep} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: "700", color: sm.onPrimaryContainer }}>{profile.name}{activeFast ? ` · ${activeFast.name}` : ""}</Text>
                <Text style={{ fontSize: 12.5, fontWeight: "500", color: sm.onPrimaryContainer, opacity: 0.75, marginTop: 1 }}>{activeFast ? `Day ${getCurrentFastDay(activeFast)} of ${activeFast.durationDays} · tap to open Profile` : "Tap to open Profile"}</Text>
              </View>
              <MaterialIcons name="chevron-right" size={20} color={sm.onPrimaryContainer} />
            </View>
          </Pressable>
        </BitSettle>
      </PaperSettle>

      {groupLabel("LOOK")}
      <PaperSettle index={1} style={[styles.settingsGroupCard, groupCardStyle]}>
        <BitSettle index={1}>
          <Pressable onPress={() => setSettingsColorExpanded((prev) => !prev)} style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 14, paddingHorizontal: 18 }, pressed && { opacity: 0.7 }]}>
            <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: sm.primaryContainer, alignItems: "center", justifyContent: "center" }}>
              <View style={{ width: 20, height: 20, borderRadius: 999, backgroundColor: colors.primary, borderWidth: 2, borderColor: sm.card }} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={rowTitleStyle}>Color theme</Text>
              <Text style={rowSubStyle}>{themeDef.name} · {skinDef.name} skin</Text>
            </View>
            <MaterialIcons name={settingsColorExpanded ? "expand-less" : "expand-more"} size={22} color={sm.inkSoft} />
          </Pressable>
          {settingsColorExpanded ? (
            <View style={{ marginHorizontal: 12, marginBottom: 10, backgroundColor: sm.containerLow, borderRadius: 20, paddingVertical: 14, paddingHorizontal: 16 }}>
              <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 10 }}>
                <Text style={{ fontSize: 17, fontWeight: "700", color: sm.onContainerLow }}>{themeDef.name}</Text>
                <Text style={{ fontSize: 10.5, fontWeight: "800", letterSpacing: 1.8, color: sm.onContainerLow, opacity: 0.65 }}>COLOUR</Text>
              </View>
              {/* The palette wall — every seed from ACCENT_THEMES,
                  level-gated exactly as the theme sheet gates it;
                  picking re-tints the app live, sheet and all. */}
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 12 }}>
                {ACCENT_THEMES.map((theme) => {
                  const unlocked = xpProgress.level >= theme.unlockLevel;
                  const selected = settings.colorTheme === theme.id;
                  return (
                    <Pressable
                      key={theme.id}
                      accessibilityRole="button"
                      accessibilityState={{ disabled: !unlocked, selected }}
                      onPress={() => {
                        if (!unlocked) return;
                        const nextTheme = normalizeAccentThemeId(theme.id);
                        setSettings((prev) => ({ ...prev, colorTheme: nextTheme }));
                        setAccentTheme(nextTheme);
                      }}
                      style={({ pressed }) => [{ width: 30, height: 30, borderRadius: 999, backgroundColor: theme.swatch, alignItems: "center", justifyContent: "center", borderWidth: selected ? 2 : 0, borderColor: sm.onContainerLow, opacity: unlocked ? 1 : 0.35 }, pressed && unlocked && { opacity: 0.7 }]}
                    >
                      {selected ? <MaterialIcons name="check" size={16} color="#FFFFFF" /> : !unlocked ? <MaterialIcons name="lock" size={13} color="#FFFFFF" /> : null}
                    </Pressable>
                  );
                })}
              </View>
              <View style={{ marginTop: 14 }}>
                {segRow({
                  options: [
                    { value: "light" as AppearancePreference, label: "Light" },
                    { value: "system" as AppearancePreference, label: "System" },
                    { value: "dark" as AppearancePreference, label: "Dark" },
                  ],
                  selected: settings.appearance,
                  onSelect: (appearance) => setSettings((previous) => ({ ...previous, appearance })),
                  onPanel: true,
                })}
              </View>
            </View>
          ) : null}
          {navRow({ icon: "layers", title: "App skin", value: skinDef.name, onPress: () => setShowSkinSheet(true) })}
          {navRow({ icon: "image", title: "App icon", value: appIconDef.name, onPress: () => { setIconSwitchError(null); setShowAppIconSheet(true); } })}
          {/* v316: the drawing's Text size control — omitted from
              v315 for want of a mechanism; lib/text-scale.tsx is
              the mechanism, and this segment resizes the whole
              app live. */}
          <View style={{ paddingHorizontal: 18, paddingTop: 13, paddingBottom: 5, borderTopWidth: 1, borderTopColor: sm.line }}>
            <Text style={{ fontSize: 15, fontWeight: "500", color: sm.ink, marginBottom: 9 }}>Text size</Text>
            {segRow({
              options: [
                { value: "small" as TextSizePreference, label: "Small" },
                { value: "default" as TextSizePreference, label: "Default" },
                { value: "large" as TextSizePreference, label: "Large" },
                { value: "xl" as TextSizePreference, label: "XL" },
              ],
              selected: settings.textSize,
              onSelect: (textSize) => setSettings((previous) => ({ ...previous, textSize })),
            })}
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 14, paddingHorizontal: 18, borderTopWidth: 1, borderTopColor: sm.line }}>
            {tile("visibility-off")}
            <View style={{ flex: 1 }}>
              <Text style={rowTitleStyle}>Demo mode</Text>
              <Text style={rowSubStyle}>Blur names & photos for screenshots</Text>
            </View>
            <M3Switch value={settings.demoMode} onValueChange={(demoMode) => setSettings((previous) => ({ ...previous, demoMode }))} />
          </View>
        </BitSettle>
      </PaperSettle>

      {groupLabel("SCHEDULE & ALERTS")}
      <PaperSettle index={2} style={[styles.settingsGroupCard, styles.settingsGroupCardSlim, groupCardStyle]}>
        <BitSettle index={2}>
          {slimSwitchRow({ title: "White space", value: settings.whiteSpaceEnabled, onChange: (whiteSpaceEnabled) => setSettings((previous) => ({ ...previous, whiteSpaceEnabled })), first: true })}
          {slimSwitchRow({ title: "Holidays", value: settings.holidaysEnabled, onChange: (holidaysEnabled) => setSettings((previous) => ({ ...previous, holidaysEnabled })) })}
          {slimSwitchRow({ title: "Prayer reminders", value: settings.prayerRemindersEnabled, onChange: (prayerRemindersEnabled) => setSettings((previous) => ({ ...previous, prayerRemindersEnabled })) })}
          {slimSwitchRow({ title: "Emergency & praise", value: settings.emergencyPraiseNotificationsEnabled, onChange: (emergencyPraiseNotificationsEnabled) => setSettings((previous) => ({ ...previous, emergencyPraiseNotificationsEnabled })) })}
          {slimSwitchRow({ title: "Scheduled event reminders", value: settings.eventRemindersEnabled, onChange: (eventRemindersEnabled) => setSettings((previous) => ({ ...previous, eventRemindersEnabled })) })}
          {slimSwitchRow({ title: "Budget due reminders", value: settings.budgetRemindersEnabled, onChange: (budgetRemindersEnabled) => setSettings((previous) => ({ ...previous, budgetRemindersEnabled })) })}
          <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 4, borderTopWidth: 1, borderTopColor: sm.line }}>
            <Text style={{ fontSize: 15, fontWeight: "500", color: sm.ink, marginBottom: 9 }}>Default event alert</Text>
            {segRow({
              options: [
                { value: 0, label: "At start" },
                { value: 5, label: "5m" },
                { value: 15, label: "15m" },
                { value: 30, label: "30m" },
                { value: 60, label: "1h" },
              ],
              selected: settings.defaultEventReminderMinutes,
              onSelect: (defaultEventReminderMinutes) => setSettings((previous) => ({ ...previous, defaultEventReminderMinutes })),
            })}
          </View>
          {slimSwitchRow({ title: "Quiet hours", value: settings.quietHoursEnabled, onChange: (quietHoursEnabled) => setSettings((previous) => ({ ...previous, quietHoursEnabled })) })}
          {settings.quietHoursEnabled ? (
            <View style={{ marginHorizontal: 16, marginTop: 4, marginBottom: 8, backgroundColor: sm.containerLow, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 12 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 10 }}>
                <Text style={{ fontSize: 12.5, fontWeight: "600", color: sm.inkSoft }}>Silence alerts between</Text>
                <Text style={{ fontSize: 13, fontWeight: "800", color: sm.onPrimaryContainer }}>{quietDef.display}</Text>
              </View>
              <View style={{ flexDirection: "row", gap: 6 }}>
                {QUIET_HOURS_RANGES.map((entry) => {
                  const selected = settings.quietHoursRange === entry.id;
                  return (
                    <Pressable key={entry.id} onPress={() => setSettings((previous) => ({ ...previous, quietHoursRange: entry.id }))} style={({ pressed }) => [{ flex: 1, alignItems: "center", paddingVertical: 9, borderRadius: 999, backgroundColor: selected ? sm.primaryContainer : sm.card, borderWidth: selected ? 1.5 : 0, borderColor: sm.seed }, pressed && { opacity: 0.75 }]}>
                      <Text style={{ fontSize: 13.5, fontWeight: selected ? "800" : "600", color: selected ? sm.onPrimaryContainer : sm.inkSoft }}>{entry.chip}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}
          {/* v465: the auto-open switch + its time. Once a week,
              on Saturday, the recap opens itself — and only once:
              opening it by hand that day spends it too
              (lib/recap-auto-open.ts).
              v469: the rows live at the end of this card — his
              ruling: the setting belongs with the alert settings,
              not in a group of its own. */}
          {slimSwitchRow({ title: "Open the week's recap on Saturday", value: settings.weeklyRecapAutoOpen, onChange: (weeklyRecapAutoOpen) => setSettings((previous) => ({ ...previous, weeklyRecapAutoOpen })) })}
          {settings.weeklyRecapAutoOpen ? (
            <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 4, borderTopWidth: 1, borderTopColor: sm.line }}>
              <Text style={{ fontSize: 15, fontWeight: "500", color: sm.ink, marginBottom: 9 }}>Opens at</Text>
              {segRow({
                options: RECAP_AUTO_OPEN_TIMES.map((t) => ({ value: t.id, label: t.label })),
                selected: settings.weeklyRecapAutoOpenTime,
                onSelect: (weeklyRecapAutoOpenTime) => setSettings((previous) => ({ ...previous, weeklyRecapAutoOpenTime })),
              })}
            </View>
          ) : null}
        </BitSettle>
      </PaperSettle>

      {groupLabel("DATA & BACKUP")}
      <PaperSettle index={3} style={[styles.settingsGroupCard, groupCardStyle]}>
        <BitSettle index={3}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 14, paddingHorizontal: 18 }}>
            {tile("cloud-upload")}
            <View style={{ flex: 1 }}>
              <Text style={rowTitleStyle}>Backup</Text>
              <Text style={rowSubStyle}>{lastExportLabel}</Text>
            </View>
            <Pressable onPress={handleExportData} style={({ pressed }) => [{ backgroundColor: sm.primaryContainer, borderRadius: 999, paddingVertical: 9, paddingHorizontal: 16 }, pressed && { opacity: 0.75 }]}>
              <Text style={{ fontSize: 13.5, fontWeight: "800", color: sm.onPrimaryContainer }}>Export</Text>
            </Pressable>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 14, paddingHorizontal: 18, borderTopWidth: 1, borderTopColor: sm.line }}>
            {tile("schedule")}
            <View style={{ flex: 1 }}>
              <Text style={rowTitleStyle}>Nightly auto-export</Text>
              <Text style={rowSubStyle}>Export to the Studio folder at about 11:30pm</Text>
              {autoExportStatus ? <Text style={[rowSubStyle, { marginTop: 2 }]}>{autoExportStatus}</Text> : null}
            </View>
            <M3Switch value={autoExportRecord?.enabled ?? true} onValueChange={handleAutoExportToggle} />
          </View>
          {navRow({ icon: "file-upload", title: "Import", sub: "Restore a backup or apply a Studio Pack", onPress: handleImport })}
          {navRow({ icon: "collections-bookmark", title: "Stamp Collection", sub: "Stamps by month & personal bests", onPress: () => setShowStampCollection(true) })}
          <Pressable onPress={() => setDriveExpanded((prev) => !prev)} style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 14, paddingHorizontal: 18, borderTopWidth: 1, borderTopColor: sm.line }, pressed && { opacity: 0.7 }]}>
            {tile("folder-shared")}
            <View style={{ flex: 1 }}>
              <Text style={rowTitleStyle}>Drive folder</Text>
              <Text style={rowSubStyle}>{driveLink ? driveLink.name : Platform.OS === "android" ? "Link a Drive folder once" : "Drive folders need the Android app"}</Text>
            </View>
            {driveLink ? (
              <View style={{ backgroundColor: sm.goodChipBg, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 11 }}>
                <Text style={{ fontSize: 12, fontWeight: "800", color: sm.goodChipInk }}>Linked</Text>
              </View>
            ) : null}
            <MaterialIcons name={driveExpanded ? "expand-less" : "expand-more"} size={22} color={sm.inkSoft} />
          </Pressable>
          {driveExpanded ? (
            <View style={{ marginHorizontal: 12, marginBottom: 10, backgroundColor: sm.containerLow, borderRadius: 20, paddingVertical: 6 }}>
              <Pressable onPress={handleDriveRowPress} style={({ pressed }) => [pressed && { opacity: 0.7 }]}>
                {renderSettingsRow("folder-shared", "Drive Folder", driveLink ? driveFolderCanWrite(driveLink) ? `Linked: ${driveLink.name} · exports overwrite one file here` : `Linked: ${driveLink.name} · read-only, checked on launch` : Platform.OS === "android" ? "Link a Drive folder once — PrayerCircle checks it on its own" : "Drive folders need the Android app")}
              </Pressable>
              {driveLink && !driveFolderCanWrite(driveLink) && Platform.OS === "android" ? (
                <Pressable onPress={() => { void handleEnableExportWriting(); }} style={({ pressed }) => [pressed && { opacity: 0.7 }]}>
                  {renderSettingsRow("edit", "Enable export writing", `Let Export Data overwrite ${DRIVE_EXPORT_FILENAME} in this folder — one file, no new copies`)}
                </Pressable>
              ) : null}
              <Pressable onPress={() => { void runDriveCheck(false); }} style={({ pressed }) => [pressed && { opacity: 0.7 }]}>
                {renderSettingsRow("sync", "Check Drive now", driveChecking ? "Checking…" : driveLink ? "Read the linked folder now" : "Link a folder first, then check it")}
              </Pressable>
              {driveHeld.length > 0 ? (
                <Pressable onPress={() => setDriveHeldExpanded((prev) => !prev)} style={({ pressed }) => [pressed && { opacity: 0.7 }]}>
                  {renderSettingsRow("hourglass-top", `Drive updates waiting (${driveHeld.length})`, "These would move things backward or double-book — your call, not automatic")}
                </Pressable>
              ) : null}
              {driveHeldExpanded && driveHeld.map((item) => (
                <View key={item.id} style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
                  <Text style={[styles.settingsRowSubtitle, { marginBottom: 6 }]}>{heldItemLabel(item)}</Text>
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    <Pressable onPress={() => { void handleApplyHeld(item); }} style={({ pressed }) => [pressed && { opacity: 0.7 }, { backgroundColor: colors.primary, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 6 }]}>
                      <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 13 }}>Apply</Text>
                    </Pressable>
                    <Pressable onPress={() => { void handleDismissHeld(item.id); }} style={({ pressed }) => [pressed && { opacity: 0.7 }, { borderRadius: 16, paddingHorizontal: 14, paddingVertical: 6, borderWidth: 1, borderColor: colors.border }]}>
                      <Text style={{ color: colors.foreground, fontWeight: "700", fontSize: 13 }}>Dismiss</Text>
                    </Pressable>
                  </View>
                </View>
              ))}
              <Pressable onPress={() => setDriveJournalExpanded((prev) => !prev)} style={({ pressed }) => [pressed && { opacity: 0.7 }]}>
                {renderSettingsRow("history", "Drive journal", driveJournalSummary())}
              </Pressable>
              {driveJournalExpanded && Object.entries(driveJournal.files).map(([name, record]) => (
                <View key={name} style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
                  <Text style={styles.settingsRowSubtitle}>
                    {name} · Applied {record.applied} · Held {record.held}{record.skipped ? " · Skipped (unchanged)" : ""}{record.error ? ` · ${record.error}` : ""}{record.note ? ` · ${record.note}` : ""}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </BitSettle>
      </PaperSettle>

      {groupLabel("APP")}
      <PaperSettle index={4} style={[styles.settingsGroupCard, groupCardStyle]}>
        <BitSettle index={4}>
          <Pressable onPress={() => { void checkForUpdates(); }} style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 14, paddingHorizontal: 18 }, pressed && { opacity: 0.7 }]}>
            {tile("system-update")}
            <View style={{ flex: 1 }}>
              <Text style={rowTitleStyle}>Check for updates</Text>
              <Text style={rowSubStyle}>{updateSub}</Text>
            </View>
            {updateChip ? (
              <View style={{ backgroundColor: updateChip.backgroundColor, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 11 }}>
                <Text style={{ fontSize: 12, fontWeight: "800", color: updateChip.color }}>{updateChip.label}</Text>
              </View>
            ) : null}
          </Pressable>
          {navRow({ icon: "favorite", title: "PrayerCircle", sub: `Version ${appVersion} · Pray for the people you love`, chevron: false })}
        </BitSettle>
      </PaperSettle>

      {/* The Warning door — nothing destructive is visible until
          it opens, and each action still needs its second tap. */}
      <View style={{ marginTop: 30 }}>
        <PaperSettle index={5}>
          <BitSettle index={5}>
            <View style={{ backgroundColor: sm.dangerWash, borderRadius: 24, borderWidth: 1, borderColor: sm.dangerLine, overflow: "hidden" }}>
              <Pressable onPress={() => { setWarningExpanded((prev) => !prev); setDangerArmed(null); }} style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 15, paddingHorizontal: 18 }, pressed && { opacity: 0.75 }]}>
                <MaterialIcons name="warning" size={21} color={sm.dangerInk} />
                <Text style={{ flex: 1, fontSize: 15.5, fontWeight: "700", color: sm.dangerInk }}>Warning</Text>
                <MaterialIcons name={warningExpanded ? "expand-less" : "expand-more"} size={22} color={sm.dangerInk} />
              </Pressable>
              {warningExpanded ? (
                <View>
                  {dangerRow("reset", "Reset today's prayers", undefined, doResetTodaysPrayers)}
                  {dangerRow("notifications", "Clear all notifications", undefined, doClearAllNotifications)}
                  {dangerRow("clear", "Clear all data", "People, families & prayer items", doClearAllData)}
                </View>
              ) : null}
            </View>
          </BitSettle>
        </PaperSettle>
      </View>
    </ScrollView>
    {/* v334: the top fade, in the settings ground this page paints. */}
    <TopFade color={sm.ground} scrollY={settingsFadeScrollY} topInset={insets.top} />
    </View>
    );
  };

  const [bibleChapters, setBibleChapters] = useState<any[]>([]);
  const [budgetCategories, setBudgetCategories] = useState<any[]>([]);
  const [budgetTransactions, setBudgetTransactions] = useState<any[]>([]);
  const [bookStatuses, setBookStatuses] = useState<any>({});
  const [bibleLastReadDate, setBibleLastReadDate] = useState<string | null>(null);
  const [currentBibleDisplay, setCurrentBibleDisplay] = useState<string>('Genesis 1');

  // Memoized schedule summary data (avoids re-sorting/filtering on every render).
  const scheduleSummaryData = useMemo(() => {
    const personalPerson = people.find(p => p.isPersonal);
    const allPersonalTodos = personalPerson?.personalTodos || [];
    const incompleteTodos = allPersonalTodos.filter(t => !t.isDone);
    const sortedIncompleteTodos = [...incompleteTodos].sort((a, b) => {
      const timeA = a.scheduledTime || '23:59';
      const timeB = b.scheduledTime || '23:59';
      return timeA.localeCompare(timeB);
    });
    const totalPrayers = prayTodayList.length;
    const completedPrayers = prayTodayList.filter(p => hasPersonCompletedPrayerToday(p, today)).length;
    const fourteenDaysAgo = new Date(new Date(today).getTime() - 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const peopleToReach = people.filter(p => {
      if (p.isPersonal) return false;
      if (!p.lastPrayedDate) return false;
      return p.lastPrayedDate <= fourteenDaysAgo;
    }).length;
    const totalBudgeted = budgetCategories.reduce((sum: number, cat: any) => sum + cat.budgetedAmount, 0);
    const totalSpent = budgetTransactions.reduce((sum: number, trans: any) => sum + trans.amount, 0);
    let fastingStatus = 'not-selected';
    if (activeFastTodayStatus === 'completed') fastingStatus = 'complete';
    else if (activeFastTodayStatus === 'missed') fastingStatus = 'missed';
    else if (activeFastTodayStatus === 'skipped') fastingStatus = 'skipped';
    return {
      sortedIncompleteTodos,
      remainingTodos: incompleteTodos.length,
      remainingPrayers: totalPrayers - completedPrayers,
      peopleToReach,
      budgetAmount: totalBudgeted - totalSpent,
      fastingStatus,
      currentBibleStudy: currentBibleDisplay,
    };
  }, [people, prayTodayList, today, budgetCategories, budgetTransactions, activeFastTodayStatus, currentBibleDisplay]);
  const unlockedBookIds = useMemo(() => getCompletedBookAvatarIds(bookStatuses), [bookStatuses]);

  const loadBibleAndBudgetData = useCallback(async () => {
    try {
      const [bibleData, budgetExpensesData, bookStatusData, lastReadData] = await Promise.all([
        AsyncStorage.getItem('bibleChapters'),
        AsyncStorage.getItem('monthlyBudgetExpenses'),
        AsyncStorage.getItem('bibleBookStatus'),
        AsyncStorage.getItem('bibleLastReadDate')
      ]);
      if (bibleData) setBibleChapters(JSON.parse(bibleData));
      if (budgetExpensesData) {
        const expenses = normalizeRecurringExpenses(JSON.parse(budgetExpensesData));
        const monthTotals = getBudgetMonthTotals(expenses, new Date());
        setBudgetCategories([{ budgetedAmount: monthTotals.totalDue }]);
        setBudgetTransactions(expenses
          .filter((expense: any) => expense.dueDate.slice(0, 7) === `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}` && expense.isPaid)
          .map((expense: any) => ({ amount: expense.amount })));
      }
      if (bookStatusData) setBookStatuses(JSON.parse(bookStatusData));
      if (lastReadData) setBibleLastReadDate(lastReadData);

      // v211: the summary's Bible line reads the NEW study store's
      // reading position — the same derivation the Personal Study
      // card uses. The legacy unified store no longer feeds it.
      try {
        const study = await loadStudyState();
        setCurrentBibleDisplay(readingPositionDisplay(getReadingPosition(study)) ?? 'Genesis 1');
      } catch (e) {
        // Fallback: use the old logic
        setCurrentBibleDisplay('Genesis 1');
      }
    } catch (error) {
      console.error('Error loading Bible/Budget data:', error);
    }
  }, []);

  useEffect(() => {
    loadBibleAndBudgetData();
  }, [expirationRefresh, loadBibleAndBudgetData]);

  // Reload budget/Bible data whenever Schedule tab comes into focus
  useFocusEffect(
    useCallback(() => {
      if (activeTab === 'schedule') {
        loadBibleAndBudgetData();
      }
    }, [activeTab, loadBibleAndBudgetData])
  );

  // Reload Bible display whenever home tab comes into focus
  useFocusEffect(
    useCallback(() => {
      if (activeTab === 'home') {
        loadBibleAndBudgetData();
      }
    }, [activeTab, loadBibleAndBudgetData])
  );

  const renderRemindersScreen = () => {
    // Get personal todos from the profile (only incomplete ones)
    const personalPerson = people.find(p => p.isPersonal);
    const allPersonalTodos = personalPerson?.personalTodos || [];
    const incompleteTodos = allPersonalTodos.filter(t => !t.isDone);
    const completedPersonalTodos = allPersonalTodos.filter(t => t.isDone).length;

    // Sort incomplete todos by time
    const sortedIncompleteTodos = [...incompleteTodos].sort((a, b) => {
      const timeA = a.scheduledTime || '23:59';
      const timeB = b.scheduledTime || '23:59';
      return timeA.localeCompare(timeB);
    });

    // Use prayTodayList for accurate prayer count (same as home screen)
    const totalPrayers = prayTodayList.length;
    const completedPrayers = prayTodayList.filter(p => hasPersonCompletedPrayerToday(p, today)).length;
    const remainingPrayers = totalPrayers - completedPrayers;
    const remainingTodos = incompleteTodos.length;

    // Get fasting status - map from dayStatuses to display format
    let fastingStatus = 'not-selected';
    if (activeFastTodayStatus === 'completed') {
      fastingStatus = 'complete';
    } else if (activeFastTodayStatus === 'missed') {
      fastingStatus = 'missed';
    } else if (activeFastTodayStatus === 'skipped') {
      fastingStatus = 'skipped';
    }

    // Calculate people to reach out to (only those who HAVE been marked and are past 14 days)
    const fourteenDaysAgo = new Date(new Date(today).getTime() - 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const peopleToReach = people.filter(p => {
      if (p.isPersonal) return false; // Don't count personal profile
      if (!p.lastPrayedDate) return false; // Don't count people never marked
      return p.lastPrayedDate <= fourteenDaysAgo;
    }).length;

    // Calculate total budget and spent from AsyncStorage data
    const totalBudgeted = budgetCategories.reduce((sum: number, cat: any) => sum + cat.budgetedAmount, 0);
    const totalSpent = budgetTransactions.reduce((sum: number, trans: any) => sum + trans.amount, 0);
    const budgetAmount = totalBudgeted - totalSpent;

    // Use the currentBibleDisplay from state (the study store's reading position)
    const currentBibleStudy = currentBibleDisplay;

    return (
      <ScreenContainer className="p-0">
        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
          <View className="gap-0">
            <DailySummaryCard
              remainingTodos={remainingTodos}
              remainingPrayers={remainingPrayers}
              fastingStatus={fastingStatus}
              budgetAmount={budgetAmount}
              peopleToReach={peopleToReach}
              currentBibleStudy={currentBibleStudy}
              personalTodos={sortedIncompleteTodos}
              onTodoComplete={(todoId) => {
                const updatedPeople = people.map(p => {
                  if (p.isPersonal) {
                    return {
                      ...p,
                      personalTodos: p.personalTodos?.map(t =>
                        t.id === todoId ? { ...t, isDone: !t.isDone, completedAt: !t.isDone ? new Date().toISOString() : undefined } : t
                      ) || [],
                    };
                  }
                  return p;
                });
                setPeople(updatedPeople);
              }}
            />
            <View className="px-6 pt-8">
              <Text className="text-base text-muted">Choose which people appear in Pray Today.</Text>
            </View>
          </View>
        </ScrollView>
      </ScreenContainer>
    );
  };



  const renderContent = () => {
    // Lazy mounting: only the active tab is mounted. Schedule state is preserved
    // in parent refs/props so it doesn't visibly refresh on switch.
    return (
      <>
        {(activeTab === "people" || activeTab === "home") && (
          <View style={{ flex: 1 }}>
            {renderPeopleScreen()}
          </View>
        )}
        {activeTab === "schedule" && (
          <View style={{ flex: 1 }}>
            <ScheduleTab
              selectedDate={scheduleSelectedDate}
              onSelectedDateChange={setScheduleSelectedDate}
              initialScrollY={scheduleScrollY.current}
              onScrollYChange={(y) => { scheduleScrollY.current = y; }}
          people={people}
          fasts={fasts}
          remainingTodos={scheduleSummaryData.remainingTodos}
          remainingPrayers={scheduleSummaryData.remainingPrayers}
          fastingStatus={scheduleSummaryData.fastingStatus}
          budgetAmount={scheduleSummaryData.budgetAmount}
          peopleToReach={scheduleSummaryData.peopleToReach}
          currentBibleStudy={scheduleSummaryData.currentBibleStudy}
          personalTodos={scheduleSummaryData.sortedIncompleteTodos}
          eventRemindersEnabled={settings.eventRemindersEnabled}
          defaultEventReminderMinutes={settings.defaultEventReminderMinutes}
          whiteSpaceEnabled={settings.whiteSpaceEnabled}
          holidaysEnabled={settings.holidaysEnabled}
          notificationScheduleAction={notificationScheduleActionParam}
          notificationScheduleKind={notificationScheduleKindParam}
          notificationScheduleId={notificationScheduleIdParam}
          reachedStamps={reachedStamps}
          onOpenBible={openBibleRequest}
          onReachedStampsChange={handleReachedStampsChange}
          onAwardXP={awardExperience}
          onRevokeXP={revokeExperience}
          showWorshipAlbumForm={showWorshipAlbumForm}
          onShowWorshipAlbumForm={setShowWorshipAlbumForm}
          onTodoComplete={(todoId) => {
            const updatedPeople = people.map(p => {
              if (p.isPersonal) {
                return {
                  ...p,
                  personalTodos: p.personalTodos?.map(t =>
                    t.id === todoId ? { ...t, isDone: !t.isDone, completedAt: !t.isDone ? new Date().toISOString() : undefined } : t
                  ) || [],
                };
              }
              return p;
            });
            setPeople(updatedPeople);
          }}
          />
          </View>
        )}
        {activeTab === "journal" && (
          <View style={{ flex: 1 }}>
            {/* v256: no headerBell — the bell lives on People only. */}
            <PrayerJournalTab entries={journal} people={people} onChange={setJournal} onComposeChange={setJournalComposing} />
          </View>
        )}
        {activeTab === "settings" && (
          <View style={{ flex: 1 }}>
            {renderSettingsScreen()}
          </View>
        )}
        {activeTab === "more" && (
          <View style={{ flex: 1 }}>
            {renderMoreScreen()}
            {/* v334: the top fade over the hub (and its Families
                state — both scroll views paint the same ground).
                v338: scroll-linked to the hub's own offset. */}
            <TopFade color={isSkinned ? skinTokens.background ?? colors.background : pm.ground} scrollY={moreFadeScrollY} topInset={insets.top} />
          </View>
        )}
        {/* v265: the Study pane — the shell's one keep-alive pane.
            Once warmed it is ALWAYS in the tree (hidden by display
            when another tab is up), so the Bible section's state
            and data survive tab hops and returning is instant. It
            renders inside the same tabTransition fade as every
            other pane. */}
        {bibleWarmed && (
          <View style={{ flex: 1, display: activeTab === "bible" ? "flex" : "none" }}>
            <BiblePane
              stack={bibleStack}
              tabActive={activeTab === "bible"}
              bookNavNonce={bibleBookNavNonce}
              nav={bibleNav}
            />
          </View>
        )}
      </>
    );
  };

  // v254: the More hub — a plain Material list of every destination
  // that lost its tab or lives outside the four: Settings first,
  // then each family, Hometown, and the profile-side screens. Every
  // route reachable before this build is reachable from here.
  // v255: the More hub is a hub of DESTINATIONS again. v254 spread
  // one row per household across the hub's top level — the flood
  // buried the real destinations (Hometown, My Profile, …) and
  // exposed two same-named households as raw duplicate rows. Now:
  // Settings first, ONE "Families" row into a families list (each
  // distinct household once, same-named ones distinguished), then
  // the destinations — every route and screen exactly as it was.
  const [moreShowFamilies, setMoreShowFamilies] = useState(false);
  useEffect(() => {
    if (activeTab !== "more") setMoreShowFamilies(false);
  }, [activeTab]);

  const renderMoreScreen = () => {
    const hubRow = (row: { key: string; icon: string; label: string; sub?: string; onPress: () => void }, index: number) => (
      <PeopleEntrance key={row.key} index={index}>
        <Pressable
          onPress={row.onPress}
          style={({ pressed }) => [{
            flexDirection: "row", alignItems: "center", gap: 13,
            backgroundColor: pm.card, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 15, marginTop: 9,
            shadowColor: pm.shadow, shadowOpacity: 1, shadowRadius: 5, shadowOffset: { width: 0, height: 2 }, elevation: 2,
          }, pressed && { opacity: 0.8 }]}
        >
          <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: pm.wash, alignItems: "center", justifyContent: "center" }}>
            <MaterialIcons name={iconName(row.icon)} size={20} color={pm.deep} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ fontSize: 15.5, fontWeight: "800", color: pm.ink }}>{row.label}</Text>
            {row.sub ? <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: "600", color: pm.inkSoft, marginTop: 1 }}>{row.sub}</Text> : null}
          </View>
          <MaterialIcons name="chevron-right" size={20} color={pm.wash2} />
        </Pressable>
      </PeopleEntrance>
    );

    if (moreShowFamilies) {
      const familyRows = buildFamiliesHubList(people);
      return (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 8 + insets.top, paddingBottom: 24 }} style={{ flex: 1, backgroundColor: isSkinned ? undefined : pm.ground, marginTop: -insets.top }} onScroll={topFadeScrollHandler(moreFadeScrollY)} scrollEventThrottle={16}>
          <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 2, paddingTop: 4, paddingBottom: 10 }}>
            <Pressable onPress={() => setMoreShowFamilies(false)} style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 2, marginRight: 6 }, pressed && { opacity: 0.7 }]}>
              <MaterialIcons name="chevron-left" size={24} color={pm.deep} />
              <Text style={{ fontSize: 14, fontWeight: "800", color: pm.deep }}>More</Text>
            </Pressable>
            <View>
              <Text style={{ fontSize: 27, fontWeight: "800", letterSpacing: -0.5, color: pm.ink }}>Families</Text>
              <Text style={{ fontSize: 12.5, fontWeight: "600", color: pm.inkSoft, marginTop: 1 }}>{familyRows.length} {familyRows.length === 1 ? "household" : "households"}</Text>
            </View>
          </View>
          {familyRows.map((family, index) => hubRow({
            key: `family-${family.familyId}`,
            icon: "groups",
            label: family.familyName,
            sub: family.distinguisher ? `${family.distinguisher} · ${family.memberCount} members` : `${family.memberCount} members`,
            onPress: () => router.push({ pathname: "/family", params: { familyId: family.familyId } }),
          }, index))}
        </ScrollView>
      );
    }

    const rows: Array<{ key: string; icon: string; label: string; sub?: string; onPress: () => void }> = [
      { key: "settings", icon: "settings", label: "Settings", onPress: () => setActiveTab("settings") },
      { key: "families", icon: "groups", label: "Families", onPress: () => setMoreShowFamilies(true) },
      { key: "profile", icon: "person", label: "My Profile", onPress: () => router.push("/profile") },
      { key: "character", icon: "face", label: "Character", onPress: () => router.push("/character") },
      { key: "fast-collection", icon: "collections-bookmark", label: "Fast Collection", onPress: () => router.push("/fast-collection") },
      // v395: the Keep Me Occupied door — the same destination the
      // Fasting Tracker's card opens (Jonathan's idea, Oct 31).
      { key: "keep-me-occupied", icon: "shuffle", label: "Keep Me Occupied", sub: "A game, a chapter, or a dig — dealt at random", onPress: () => router.push("/keep-me-occupied") },
      // v401: the Stay Busy Shield's door — the same row dress,
      // straight under the feature it guards (Jonathan's order:
      // pick the apps that pull at him; the shield offers the
      // games when one opens).
      { key: "stay-busy-shield", icon: "shield", label: "Stay Busy Shield", sub: "A prompt over the apps you pick — occupy, or carry on", onPress: () => router.push("/stay-busy-shield") },
      { key: "devotional", icon: "menu-book", label: "Devotional", onPress: () => router.push("/devotional") },
      // v283: interim homes, moved off the fasting page at
      // Jonathan's word (Oct 27 08:46: "Put the badges in 'More'
      // or something for now") — the BadgeCase's door and the
      // Budget tracker's door, in the hub's standing dress. No
      // redesign of More itself.
      { key: "boss-badges", icon: "military-tech", label: "Boss Badges", onPress: () => router.push("/boss-badges") },
      { key: "budget", icon: "attach-money", label: "Budget", onPress: () => router.push("/budget-tracker") },
    ];
    return (
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 8 + insets.top, paddingBottom: 24 }} style={{ flex: 1, backgroundColor: isSkinned ? undefined : pm.ground, marginTop: -insets.top }} onScroll={topFadeScrollHandler(moreFadeScrollY)} scrollEventThrottle={16}>
        <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", paddingHorizontal: 2, paddingTop: 4, paddingBottom: 10 }}>
          <View>
            <Text style={{ fontSize: 27, fontWeight: "800", letterSpacing: -0.5, color: pm.ink }}>More</Text>
            <Text style={{ fontSize: 12.5, fontWeight: "600", color: pm.inkSoft, marginTop: 1 }}>
              {todayDate.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
            </Text>
          </View>
          {/* v256: no bell here — the bell lives on People only
              (his call: "Just the first one is fine"). */}
        </View>
        {rows.map((row, index) => hubRow(row, index))}
      </ScrollView>
    );
  };

  // v259: the bar itself lives in components/app-tab-bar.tsx,
  // derived from the same sources the shell always used. What
  // stays here is the shell's side of it: the resolved nav slot,
  // the press behavior, and the content crossfade that rides a
  // tab switch.
  // v254: the nav as drawn — People · Schedule · Study · Journal ·
  // More. "home" is the legacy alias of People; Settings keeps its
  // own screen but is reached from the More hub, so it borrows the
  // More slot for the indicator.
  // v265: "bible" IS an activeTab value — Study is a pane in this
  // screen (above), not a section the tab launches. (v259 made the
  // section carry a copy of the bar; v263 crossfaded the launch;
  // both were approximations of this.)
  const navTab: AppNavTab = activeTab === "home" ? "people" : activeTab === "settings" ? "more" : activeTab;
  const handleNavPress = (tab: AppNavTab) => {
    if (tab === "bible") {
      // Already standing in Study: the press means "the section
      // root" — the same thing the old in-section bar's Study
      // press did. From any other tab it just switches, and the
      // warm pane shows whatever it was left showing.
      if (activeTab === "bible") {
        setBibleStack([BIBLE_PANE_ROOT_ROUTE]);
      } else {
        setBibleWarmed(true);
        setActiveTab("bible");
      }
      setShowAddPerson(false);
      return;
    }
    setActiveTab(tab);
    setShowAddPerson(false);
  };
  const prevTabRef = useRef(activeTab);
  useEffect(() => {
    if (prevTabRef.current !== activeTab) {
      prevTabRef.current = activeTab;
      tabTransition.value = 0;
      tabTransition.value = withTiming(1, skinMotion.slide);
    }
  }, [activeTab, tabTransition]);
  const tabContentStyle = useAnimatedStyle(() => ({
    opacity: tabTransition.value,
  }));

  // v473: the People FAB's menu never outlives its page, and
  // while it is open the page scales to .975 behind the dim.
  useEffect(() => {
    if (activeTab !== "people" && activeTab !== "home") setPeopleFabOpen(false);
  }, [activeTab]);
  const peopleFabScaleStyle = useFabPageScale(peopleFabOpen);

  if (showAddPerson) {
    return (
      <ScreenContainer edges={["top", "left", "right"]} containerClassName="bg-background" style={[styles.addScreenRoot, { backgroundColor: (skinTokens.isEightBit) ? "transparent" : colors.background }]}>
        <View style={styles.addTopBar}>
          <Pressable onPress={() => setShowAddPerson(false)} hitSlop={EDITOR_HEADER_CLOSE_HITSLOP} style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}>
            <MaterialIcons name={iconName("close")} size={30} color="#46525D" />
          </Pressable>
          <Text style={styles.addTitle}>{editingPersonId ? "Edit Person" : "Add Person"}</Text>
          {editingPersonId ? <Pressable onPress={handleDeleteEditedPerson} hitSlop={EDITOR_HEADER_SAVE_HITSLOP} style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}><MaterialIcons name={iconName("delete-outline")} size={24} color="#C75265" /></Pressable> : <Pressable onPress={handleSavePerson} hitSlop={EDITOR_HEADER_SAVE_HITSLOP} style={({ pressed }) => [styles.saveButton, !isSkinned && { backgroundColor: pm.wash, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9 }, pressed && styles.pressed]}>
            <Text style={[styles.saveButtonText, !isSkinned && { color: pm.deep }]}>Save</Text>
          </Pressable>}
        </View>

        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.addContent}>
          <PeopleEntrance>
          <Text style={[styles.fieldLabel, !isSkinned && { color: pm.inkSoft }]}>AVATAR</Text>
          <View style={{ alignItems: "center", marginBottom: 12 }}>
            <AvatarImage id={editingPersonId || "new-person"} name={newPersonName} avatarAsset={newPersonAvatarAsset} photoUri={newPersonPhotoUri} size={104} fallbackColor={colors.surface} />
            <Text style={[styles.photoPrompt, { marginTop: 8 }]}>{newPersonPhotoUri ? "Uploaded photo" : newPersonAvatarAsset ? "Pack avatar" : "Default avatar"}</Text>
          </View>
          <View style={{ flexDirection: "row", gap: 10, marginBottom: 18 }}>
            <Pressable onPress={handlePickNewPersonPhoto} style={({ pressed }) => [{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderWidth: 1, borderColor: colors.border, borderRadius: 14, paddingVertical: 11 }, !isSkinned && { borderRadius: 999, borderWidth: 1.5, borderColor: pm.wash2 }, pressed && styles.pressed]}><MaterialIcons name={iconName("photo-library")} size={18} color={colors.primary} /><Text style={{ color: colors.primary, fontWeight: "800" }}>Upload photo</Text></Pressable>
            <Pressable onPress={() => setShowPersonAvatarPicker(true)} style={({ pressed }) => [{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderWidth: 1, borderColor: colors.border, borderRadius: 14, paddingVertical: 11 }, !isSkinned && { borderRadius: 999, borderWidth: 1.5, borderColor: pm.wash2 }, pressed && styles.pressed]}><MaterialIcons name={iconName("pets")} size={18} color={colors.primary} /><Text style={{ color: colors.primary, fontWeight: "800" }}>Choose avatar</Text></Pressable>
          </View>

          <Text style={[styles.fieldLabel, !isSkinned && { color: pm.inkSoft }]}>NAME</Text>
          <TextInput
            value={newPersonName}
            onChangeText={setNewPersonName}
            placeholder="Full name"
            placeholderTextColor="#73808B"
            returnKeyType="done"
            style={[styles.textInput, !isSkinned && { backgroundColor: pm.wash, borderBottomWidth: 2, borderBottomColor: pm.line, borderTopLeftRadius: 14, borderTopRightRadius: 14, borderBottomLeftRadius: 4, borderBottomRightRadius: 4 }]}
          />

          <Text style={[styles.fieldLabel, !isSkinned && { color: pm.inkSoft }]}>RELATIONSHIP</Text>
          <View style={styles.relationshipPills}>
            {RELATIONSHIP_ORDER.map((relationship) => {
              const isActive = relationship === newPersonRelationship && !newPersonCustomRelationship;
              return (
                <Pressable
                  key={relationship}
                  onPress={() => {
                    setNewPersonRelationship(relationship);
                    setNewPersonCustomRelationship("");
                    setShowCustomRelationshipInput(false);
                  }}
                  style={({ pressed }) => [styles.relationshipPill, { borderColor: relationshipColors[relationship].accent }, isActive && { backgroundColor: relationshipColors[relationship].accent, borderColor: relationshipColors[relationship].accent }, pressed && styles.pressed]}
                >
                  <Text style={[styles.relationshipPillText, { color: relationshipColors[relationship].accent }, isActive && styles.relationshipPillTextActive]}>{relationship}</Text>
                </Pressable>
              );
            })}
            <Pressable
              onPress={() => setShowCustomRelationshipInput(!showCustomRelationshipInput)}
              style={({ pressed }) => [styles.relationshipPill, { borderColor: "#999" }, newPersonCustomRelationship && { backgroundColor: "#999", borderColor: "#999" }, pressed && styles.pressed]}
            >
              <Text style={[styles.relationshipPillText, { color: "#999" }, newPersonCustomRelationship && styles.relationshipPillTextActive]}>Custom</Text>
            </Pressable>
          </View>

          {showCustomRelationshipInput && (
            <TextInput
              value={newPersonCustomRelationship}
              onChangeText={setNewPersonCustomRelationship}
              placeholder="Enter custom relationship"
              placeholderTextColor="#73808B"
              returnKeyType="done"
              style={[styles.textInput, { marginBottom: 12 }, !isSkinned && { backgroundColor: pm.wash, borderBottomWidth: 2, borderBottomColor: pm.line, borderTopLeftRadius: 14, borderTopRightRadius: 14, borderBottomLeftRadius: 4, borderBottomRightRadius: 4 }]}
            />
          )}

          <Text style={[styles.fieldLabel, !isSkinned && { color: pm.inkSoft }]}>FAMILY MEMBERS (optional)</Text>
          <Text style={styles.fieldHint}>Select existing contacts to place this person in the same family card.</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 8 }}>
            {people.filter((person) => {
              if (person.id === editingPersonId) return false;
              // Hide contacts already assigned to another family, while keeping
              // members of the family currently being edited available.
              const editingFamilyId = people.find((candidate) => candidate.id === editingPersonId)?.familyId;
              return !person.familyId || person.familyId === editingFamilyId;
            }).map((person) => {
              const selected = selectedFamilyMemberIds.includes(person.id);
              const accent = relationshipColors[person.relationship]?.accent || colors.primary;
              return (
                <Pressable key={person.id} onPress={() => {
                  setSelectedFamilyMemberIds((current) => selected ? current.filter((id) => id !== person.id) : [...current, person.id]);
                  setFamilyRolesByPersonId((current) => {
                    if (selected) {
                      const next = { ...current };
                      delete next[person.id];
                      return next;
                    }
                    return { ...current, [person.id]: current[person.id] ?? person.familyType ?? "Other" };
                  });
                }} style={({ pressed }) => [{ minWidth: 86, paddingHorizontal: 10, paddingVertical: 9, borderRadius: 14, borderWidth: 1.5, borderColor: accent, backgroundColor: selected ? accent : colors.background, alignItems: "center" }, !isSkinned && { borderRadius: 16 }, pressed && styles.pressed]}>
                  <Text numberOfLines={1} style={{ maxWidth: 100, color: selected ? "#FFFFFF" : colors.foreground, fontWeight: "800", fontSize: 12 }}>{person.name}</Text>
                  <Text style={{ color: selected ? "rgba(255,255,255,0.82)" : colors.muted, fontSize: 10 }}>{person.relationship}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
          {selectedFamilyMemberIds.length > 0 && (
            <>
              <Text style={[styles.fieldLabel, !isSkinned && { color: pm.inkSoft }]}>FAMILY ROLES</Text>
              <Text style={styles.fieldHint}>Choose a role separately for each person in this family.</Text>
              {[...(editingPersonId ? [people.find((person) => person.id === editingPersonId)].filter(Boolean) : [{ id: "new-person", name: newPersonName.trim() || "This person" } as Person]), ...selectedFamilyMemberIds.map((id) => people.find((person) => person.id === id)).filter(Boolean)].map((member) => {
                if (!member) return null;
                const isCurrentPerson = member.id === editingPersonId || member.id === "new-person";
                const selectedRole = isCurrentPerson ? newPersonFamilyType : familyRolesByPersonId[member.id];
                return (
                  <View key={member.id} style={{ marginBottom: 10, padding: 12, borderRadius: isSkinned ? 14 : 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
                    <Text style={{ color: colors.foreground, fontSize: 13, fontWeight: "800", marginBottom: 8 }}>{member.name}{isCurrentPerson ? " (this person)" : ""}</Text>
                    <View style={styles.relationshipPills}>
                      {(["Spouse", "Child", "Other"] as const).map((familyType) => (
                        <Pressable key={familyType} onPress={() => isCurrentPerson ? setNewPersonFamilyType(familyType) : setFamilyRolesByPersonId((current) => ({ ...current, [member.id]: familyType }))} style={({ pressed }) => [styles.relationshipPill, { borderColor: colors.primary }, selectedRole === familyType && { backgroundColor: colors.primary }, pressed && styles.pressed]}>
                          <Text style={[styles.relationshipPillText, { color: colors.primary }, selectedRole === familyType && styles.relationshipPillTextActive]}>{familyType}</Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                );
              })}
            </>
          )}

          <Text style={[styles.fieldLabel, !isSkinned && { color: pm.inkSoft }]}>BIRTHDAY (optional)</Text>
          <TextInput
            value={newPersonBirthday}
            onChangeText={setNewPersonBirthday}
            placeholder="MM-DD-YYYY or MM-DD"
            placeholderTextColor="#73808B"
            returnKeyType="done"
            style={[styles.textInput, !isSkinned && { backgroundColor: pm.wash, borderBottomWidth: 2, borderBottomColor: pm.line, borderTopLeftRadius: 14, borderTopRightRadius: 14, borderBottomLeftRadius: 4, borderBottomRightRadius: 4 }]}
          />
          <Text style={styles.fieldHint}>Format: MM-DD-YYYY (e.g., 03-15-1990)</Text>

          {/* v310 (drawing frame 3): the LIFE VERSE pickers — the
              book, chapter, and verse range in the form's own pill
              language. The text under the pickers resolves live
              from the KJV data; the session's quiet line shows
              this verse for this person. "None" clears it. */}
          <Text style={[styles.fieldLabel, !isSkinned && { color: pm.inkSoft }]}>LIFE VERSE (optional)</Text>
          <Text style={styles.fieldHint}>Shown in Pray Now while you pray for them.</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 8 }}>
            <Pressable
              onPress={() => { setNewPersonLifeVerseBook(null); setLifeVersePreviewText(null); setLifeVerseVerseCount(null); }}
              style={({ pressed }) => [styles.relationshipPill, { borderColor: colors.primary }, !newPersonLifeVerseBook && { backgroundColor: colors.primary }, pressed && styles.pressed]}
            >
              <Text style={[styles.relationshipPillText, { color: colors.primary }, !newPersonLifeVerseBook && styles.relationshipPillTextActive]}>None</Text>
            </Pressable>
            {LIFE_VERSE_BOOKS.map((book) => {
              const isActive = book === newPersonLifeVerseBook;
              return (
                <Pressable
                  key={book}
                  onPress={() => {
                    setNewPersonLifeVerseBook(book);
                    setNewPersonLifeVerseChapter(1);
                    setNewPersonLifeVerseStart(1);
                    setNewPersonLifeVerseEnd(1);
                    setLifeVerseVerseCount(null);
                  }}
                  style={({ pressed }) => [styles.relationshipPill, { borderColor: colors.primary }, isActive && { backgroundColor: colors.primary }, pressed && styles.pressed]}
                >
                  <Text style={[styles.relationshipPillText, { color: colors.primary }, isActive && styles.relationshipPillTextActive]}>{book}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
          {newPersonLifeVerseBook ? (
            <>
              <Text style={[styles.fieldLabel, !isSkinned && { color: pm.inkSoft }]}>CHAPTER</Text>
              <View style={styles.relationshipPills}>
                {Array.from({ length: chapterCountFor(newPersonLifeVerseBook) }, (_, i) => i + 1).map((chapter) => {
                  const isActive = chapter === newPersonLifeVerseChapter;
                  return (
                    <Pressable
                      key={chapter}
                      onPress={() => { setNewPersonLifeVerseChapter(chapter); setNewPersonLifeVerseStart(1); setNewPersonLifeVerseEnd(1); setLifeVerseVerseCount(null); }}
                      style={({ pressed }) => [styles.relationshipPill, { borderColor: colors.primary }, isActive && { backgroundColor: colors.primary }, pressed && styles.pressed]}
                    >
                      <Text style={[styles.relationshipPillText, { color: colors.primary }, isActive && styles.relationshipPillTextActive]}>{chapter}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={[styles.fieldLabel, !isSkinned && { color: pm.inkSoft }]}>VERSES — FROM</Text>
              <View style={styles.relationshipPills}>
                {Array.from({ length: lifeVerseVerseCount ?? 60 }, (_, i) => i + 1).map((verse) => {
                  const isActive = verse === newPersonLifeVerseStart;
                  return (
                    <Pressable
                      key={verse}
                      onPress={() => { setNewPersonLifeVerseStart(verse); if (newPersonLifeVerseEnd < verse) setNewPersonLifeVerseEnd(verse); }}
                      style={({ pressed }) => [styles.relationshipPill, { borderColor: colors.primary }, isActive && { backgroundColor: colors.primary }, pressed && styles.pressed]}
                    >
                      <Text style={[styles.relationshipPillText, { color: colors.primary }, isActive && styles.relationshipPillTextActive]}>{verse}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={[styles.fieldLabel, !isSkinned && { color: pm.inkSoft }]}>VERSES — TO</Text>
              <View style={styles.relationshipPills}>
                {Array.from({ length: lifeVerseVerseCount ?? 60 }, (_, i) => i + 1).map((verse) => {
                  const isActive = verse === newPersonLifeVerseEnd;
                  return (
                    <Pressable
                      key={verse}
                      onPress={() => { setNewPersonLifeVerseEnd(verse); if (newPersonLifeVerseStart > verse) setNewPersonLifeVerseStart(verse); }}
                      style={({ pressed }) => [styles.relationshipPill, { borderColor: colors.primary }, isActive && { backgroundColor: colors.primary }, pressed && styles.pressed]}
                    >
                      <Text style={[styles.relationshipPillText, { color: colors.primary }, isActive && styles.relationshipPillTextActive]}>{verse}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <View style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, marginTop: 4, marginBottom: 6 }}>
                <Text style={{ fontSize: 13, fontWeight: "800", letterSpacing: 0.8, color: colors.primary }}>
                  {formatLifeVerseReference({ book: newPersonLifeVerseBook, chapter: newPersonLifeVerseChapter, verseStart: newPersonLifeVerseStart, verseEnd: newPersonLifeVerseEnd })} · KJV
                </Text>
                <Text style={{ fontSize: 14, fontStyle: "italic", lineHeight: 20, color: colors.foreground, marginTop: 5 }}>
                  {lifeVersePreviewText ?? "Loading the verse text…"}
                </Text>
              </View>
            </>
          ) : null}

          <Pressable onPress={handleSavePerson} style={({ pressed }) => [styles.createFastButton, { marginTop: 18, marginBottom: 20 }, !isSkinned && { borderRadius: 999 }, pressed && styles.pressed]}>
            <Text style={styles.createFastButtonText}>{editingPersonId ? "Save Changes" : "Create Contact"}</Text>
          </Pressable>
          </PeopleEntrance>

        </ScrollView>
        <AvatarPicker visible={showPersonAvatarPicker} initialAvatarAsset={newPersonAvatarAsset} unlockedShinyIds={[...achievementState.unlockedAvatarIds, ...getLevelUnlockedCharacterShinyIds(xpState.level)]} unlockedHeroIds={achievementState.unlockedAvatarIds} unlockedBookIds={unlockedBookIds} onClose={() => setShowPersonAvatarPicker(false)} onSelect={(asset) => { setNewPersonAvatarAsset(asset); setNewPersonPhotoUri(undefined); }} />
      </ScreenContainer>
    );
  }

  // v347: the ground the ACTIVE screen paints, in that screen's
  // own derivation — the very expressions the screens hand their
  // TopFade (People :3939 area, Settings' sm, More's pm, the
  // Journal's jm). ScreenContainer paints it through the tray
  // strip so tray zone and page are one colour (the measured
  // tint step, Oct 29). Schedule's ground IS the palette
  // background (its root paints colors.background under Classic,
  // the skin token under a skin — both already the container's
  // own paint), and the Study pane paints its own world, so
  // those hand over nothing. Under 8-bit/Terminal the drawn
  // backgrounds own the tray strip, as before.
  const shellGround =
    skinTokens.isEightBit || skinTokens.isTerminal
      ? undefined
      : activeTab === "people" || activeTab === "home"
        ? isClassicSkin
          ? pmf.ground
          : (skinTokens.background ?? colors.background)
        : activeTab === "settings"
          ? deriveSettingsMaterial(colors.primary, {
              background: colors.background,
              surface: colors.surface,
              foreground: colors.foreground,
              muted: colors.muted,
              border: colors.border,
            }).ground
          : activeTab === "more"
            ? isSkinned
              ? (skinTokens.background ?? colors.background)
              : pm.ground
            : activeTab === "journal"
              ? jm.ground
              : undefined;

  return (
    <ScreenContainer edges={["top", "left", "right"]} containerClassName="bg-background" groundColor={shellGround} style={[styles.root, { backgroundColor: (skinTokens.isEightBit || skinTokens.isTerminal) ? "transparent" : colors.background }, null]}>
      <ReAnimated.View style={[{ flex: 1 }, tabContentStyle, peopleFabScaleStyle]}>
        {renderContent()}
      </ReAnimated.View>

      <StampCollectionModal visible={showStampCollection} stamps={reachedStamps} people={people} onClose={() => setShowStampCollection(false)} />

      <Modal transparent visible={levelUpNumber !== null} animationType="fade" onRequestClose={() => setLevelUpNumber(null)}>
        <View style={{ flex: 1, backgroundColor: "rgba(10,8,24,0.68)", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <PaperSettle style={{ width: "100%", maxWidth: 360, borderRadius: 24, padding: 26, alignItems: "center", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primary }}>
<BitSettle style={{ alignItems: "center" }}>
            <Animated.View style={{ width: 92, height: 92, borderRadius: 46, alignItems: "center", justifyContent: "center", backgroundColor: `${colors.primary}22`, borderWidth: 3, borderColor: colors.primary, shadowColor: colors.primary, shadowOpacity: 0.75, shadowRadius: 18, shadowOffset: { width: 0, height: 0 }, elevation: 10 }}>
              <Text style={{ color: colors.primary, fontSize: 28, fontWeight: "900" }}>{levelUpNumber}</Text>
            </Animated.View>
            <Text style={{ color: colors.foreground, fontSize: 24, fontWeight: "900", marginTop: 18 }}>Level up!</Text>
            <Text style={{ color: colors.muted, fontSize: 15, marginTop: 6, textAlign: "center" }}>You reached Level {levelUpNumber}</Text>
            <Pressable onPress={() => setLevelUpNumber(null)} style={({ pressed }) => [{ marginTop: 22, paddingHorizontal: 28, paddingVertical: 12, borderRadius: 20, backgroundColor: colors.primary }, pressed && { opacity: 0.75 }]}>
              <Text style={{ color: "#FFFFFF", fontWeight: "800" }}>Continue</Text>
            </Pressable>
          </BitSettle>
</PaperSettle>
        </View>
      </Modal>
      <AppTabBar
        activeTab={navTab}
        hidden={journalComposing && activeTab === "journal"}
        onPressTab={handleNavPress}
      />

      {/* v295: the schedule FAB renders HERE, as a shell child after
          the tab bar — inside the schedule tab's own subtree the bar
          painted over its lower half (v294's device defect). The tab
          registers its config through the bridge; the host renders
          nothing when the schedule tab isn't mounted. */}
      <ScheduleFabHost />

      {/* v513: the Journal FAB — the same Circle morph + spring
          menu, pen in the ring, the six entry kinds as its menu.
          Same mount rule as Schedule's: the Journal tab registers
          its config through its bridge (lib/journal-fab-bridge.ts)
          and the host renders nothing unless the Journal Desk is
          the surface showing. */}
      <JournalFabHost />

      {/* v473: the People FAB — the same Circle morph + spring
          menu as Schedule's, on EVERY skin (supersedes v255: the
          Classic exclusion and the skins' plain + button are both
          retired). It is the page's one add door: "Add person"
          runs the roster head +'s exact action, "New family" the
          Family pill's openGroupBuilder — same handlers, new seat.
          The button keeps the shipped shell dress (panel/purple/
          primary by skin, phosphor glyph under Terminal). */}
      {(activeTab === "people" || activeTab === "home") ? (
        <ScheduleFab
          open={peopleFabOpen}
          onToggle={() => setPeopleFabOpen(!peopleFabOpen)}
          fabColor={skinTokens.isTerminal ? TERM_PANEL : skinTokens.isEightBit ? BIT_PURPLE : colors.primary}
          glyphColor={skinTokens.isTerminal ? TERM_PHOS : "#FFFFFF"}
          glyphVariant="person"
          scrimTone={skinTokens.isTerminal || skinTokens.isEightBit ? "dark" : "violet"}
          getFacePressedStyles={(pressed: boolean) => {
            if (!pressed) return [];
            if (skinTokens.isPaper) return [paperPressedLift(skinTokens, pressed, [{ scale: 0.96 }]), { opacity: 0.92 }];
            if (skinTokens.isEightBit) return [bitPressedSnap(skinTokens, pressed, [{ scale: 0.96 }])];
            return [{ transform: [{ scale: 0.96 }], opacity: 0.92 }];
          }}
          items={[
            { key: "add-person", label: "Add person", icon: "person-add", color: colors.primary, onPress: () => { setPeopleFabOpen(false); setActiveTab("people"); setShowAddPerson(true); } },
            { key: "new-family", label: "New family", icon: "group-add", color: "#7C5CFF", onPress: () => { setPeopleFabOpen(false); openGroupBuilder(); } },
          ]}
        />
      ) : null}

      <Modal
        transparent
        visible={avatarComposer !== null}
        animationType="fade"
        onRequestClose={() => { setAvatarComposer(null); setAvatarComposerText(""); }}
      >
        <View style={styles.avatarComposerOverlay}>
          <Pressable style={styles.sheetBackdrop} onPress={() => { setAvatarComposer(null); setAvatarComposerText(""); }} />
          <PaperSettle style={styles.avatarComposerCard}>
<BitSettle>
            <View style={[styles.sheetHeader, styles.avatarComposerHeader]}>
              <Pressable onPress={() => { setAvatarComposer(null); setAvatarComposerText(""); }} hitSlop={EDITOR_HEADER_SAVE_HITSLOP}>
                <Text style={styles.sheetDone}>Cancel</Text>
              </Pressable>
              <Text style={styles.sheetTitle}>{avatarComposer?.kind === "praise" ? "Praise" : "Emergency Prayer"}</Text>
              <Pressable onPress={submitAvatarComposer} hitSlop={EDITOR_HEADER_SAVE_HITSLOP}>
                <Text style={styles.sheetDone}>Save</Text>
              </Pressable>
            </View>
            <Text style={[styles.fieldLabel, !isSkinned && { color: pm.inkSoft }]}>{avatarComposer?.kind === "praise" ? "WHAT ARE YOU PRAISING?" : "WHAT DO YOU NEED PRAYER FOR?"}</Text>
            <TextInput
              autoFocus
              value={avatarComposerText}
              onChangeText={setAvatarComposerText}
              placeholder={avatarComposer?.kind === "praise" ? "e.g., A new job, healing, or answered prayer" : "e.g., Please pray for peace and wisdom"}
              placeholderTextColor="#73808B"
              multiline
              returnKeyType="done"
              style={[styles.textInput, { minHeight: 88, textAlignVertical: "top" }]}
            />
            <Text style={styles.fieldHint}>You can leave this blank and use the default label.</Text>
          </BitSettle>
</PaperSettle>
        </View>
      </Modal>

      <Modal transparent visible={showProfileEditor} animationType={skinTokens.isPaper ? "fade" : "slide"} onRequestClose={() => setShowProfileEditor(false)}>
        <View style={styles.sheetOverlay}>
          <Pressable style={styles.sheetBackdrop} onPress={() => setShowProfileEditor(false)} />
          <PaperSettle style={styles.themeSheet}>
<BitSettle style={{ flex: 1 }}>
            <View style={styles.sheetHeader}>
              <Pressable onPress={() => setShowProfileEditor(false)}><Text style={styles.sheetDone}>Cancel</Text></Pressable>
              <Text style={styles.sheetTitle}>Edit Profile</Text>
              <Pressable onPress={handleSaveProfile}><Text style={styles.sheetDone}>Save</Text></Pressable>
            </View>
            <View style={{ alignItems: "center", marginBottom: 12 }}>
              <AvatarImage id="profile" name={draftProfileName} avatarAsset={draftProfileAvatarAsset} auraId={draftProfileAvatarAsset?.endsWith("-shiny") ? draftProfileAvatarAsset : undefined} auraMode="animated" profileLevel={xpProgress.level} photoUri={draftProfilePhotoUri} size={104} />
              <Text style={styles.photoPrompt}>{draftProfilePhotoUri ? "Uploaded photo" : draftProfileAvatarAsset ? "Pack avatar" : "Default avatar"}</Text>
            </View>
            <View style={{ flexDirection: "row", gap: 10, marginBottom: 14 }}>
              <Pressable onPress={handlePickProfilePhoto} style={({ pressed }) => [{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderWidth: 1, borderColor: colors.border, borderRadius: 14, paddingVertical: 11 }, !isSkinned && { borderRadius: 999, borderWidth: 1.5, borderColor: pm.wash2 }, pressed && styles.pressed]}><MaterialIcons name={iconName("photo-library")} size={18} color={colors.primary} /><Text style={{ color: colors.primary, fontWeight: "800" }}>Upload photo</Text></Pressable>
              <Pressable onPress={() => setShowProfileAvatarPicker(true)} style={({ pressed }) => [{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderWidth: 1, borderColor: colors.border, borderRadius: 14, paddingVertical: 11 }, !isSkinned && { borderRadius: 999, borderWidth: 1.5, borderColor: pm.wash2 }, pressed && styles.pressed]}><MaterialIcons name={iconName("pets")} size={18} color={colors.primary} /><Text style={{ color: colors.primary, fontWeight: "800" }}>Choose avatar</Text></Pressable>
            </View>
            <Text style={[styles.fieldLabel, !isSkinned && { color: pm.inkSoft }]}>NAME</Text>
            <TextInput value={draftProfileName} onChangeText={setDraftProfileName} placeholder="Your name" placeholderTextColor="#73808B" returnKeyType="done" style={[styles.textInput, !isSkinned && { backgroundColor: pm.wash, borderBottomWidth: 2, borderBottomColor: pm.line, borderTopLeftRadius: 14, borderTopRightRadius: 14, borderBottomLeftRadius: 4, borderBottomRightRadius: 4 }]} />
          </BitSettle>
</PaperSettle>
        </View>
      </Modal>
      <AvatarPicker visible={showProfileAvatarPicker} initialAvatarAsset={draftProfileAvatarAsset} initialTab={profilePickerInitialTab} unlockedShinyIds={[...achievementState.unlockedAvatarIds, ...getLevelUnlockedCharacterShinyIds(xpState.level)]} unlockedHeroIds={achievementState.unlockedAvatarIds} unlockedBookIds={unlockedBookIds} onClose={() => { setShowProfileAvatarPicker(false); setProfilePickerInitialTab("90s"); }} onSelect={(asset) => { setDraftProfileAvatarAsset(asset); setDraftProfilePhotoUri(undefined); }} />

      <Modal transparent visible={showFastCreator || showFastEditor} animationType={skinTokens.isPaper ? "fade" : "slide"} onRequestClose={() => { setShowFastCreator(false); setShowFastEditor(false); }}>
        <View style={styles.sheetOverlay}>
          <Pressable style={styles.sheetBackdrop} onPress={() => { setShowFastCreator(false); setShowFastEditor(false); }} />
          <PaperSettle style={[styles.themeSheet, styles.fastCreatorSheet]}>
<BitSettle style={{ flex: 1 }}>
            <View style={styles.sheetHeader}>
              <Pressable onPress={() => { setShowFastCreator(false); setShowFastEditor(false); }}><MaterialIcons name={iconName("close")} size={30} color={colors.foreground} /></Pressable>
              <Text style={styles.sheetTitle}>{editingFastId ? "Edit Fast" : "Start a New Fast"}</Text>
              {editingFastId && <Pressable onPress={() => confirmDeleteFast(editingFastId)} style={({ pressed }) => [pressed && styles.pressed]}><MaterialIcons name={iconName("trash")} size={24} color="#C75265" /></Pressable>}
              {!editingFastId && <View style={{ width: 42 }} />}
            </View>
            <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={[styles.fieldLabel, !isSkinned && { color: pm.inkSoft }]}>FAST NAME</Text>
              <TextInput value={draftFastName} onChangeText={setDraftFastName} placeholder="e.g., 40-Day Prayer Fast" placeholderTextColor="#73808B" returnKeyType="done" style={[styles.textInput, !isSkinned && { backgroundColor: pm.wash, borderBottomWidth: 2, borderBottomColor: pm.line, borderTopLeftRadius: 14, borderTopRightRadius: 14, borderBottomLeftRadius: 4, borderBottomRightRadius: 4 }]} />
              <Text style={[styles.fieldLabel, !isSkinned && { color: pm.inkSoft }]}>START DATE</Text>
              <TextInput value={draftFastStartDate} onChangeText={setDraftFastStartDate} placeholder="MM-DD-YYYY" placeholderTextColor="#73808B" keyboardType="numbers-and-punctuation" returnKeyType="done" style={[styles.textInput, !isSkinned && { backgroundColor: pm.wash, borderBottomWidth: 2, borderBottomColor: pm.line, borderTopLeftRadius: 14, borderTopRightRadius: 14, borderBottomLeftRadius: 4, borderBottomRightRadius: 4 }]} />
              <Text style={[styles.fieldLabel, !isSkinned && { color: pm.inkSoft }]}>DURATION</Text>
              <View style={styles.fastDurationGrid}>
                {FAST_DURATIONS.map((duration) => (
                  <Pressable key={duration} onPress={() => setDraftFastDuration(duration)} style={({ pressed }) => [styles.fastDurationButton, draftFastDuration === duration && styles.fastDurationButtonActive, pressed && styles.pressed]}>
                    <Text style={[styles.fastDurationText, draftFastDuration === duration && styles.fastDurationTextActive]}>{duration}</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={[styles.fieldLabel, !isSkinned && { color: pm.inkSoft }]}>FAST TYPE</Text>
              <View style={styles.fastTypeGrid}>
                {FAST_TYPES.map((entry) => {
                  const isSelected = draftFastType === entry.type;
                  return (
                    <Pressable key={entry.type} onPress={() => setDraftFastType(entry.type)} style={({ pressed }) => [styles.fastTypeOption, isSelected && { backgroundColor: entry.color, borderColor: entry.color }, pressed && styles.pressed]}>
                      <MaterialIcons name={iconName(entry.icon)} size={28} color={isSelected ? "#FFFFFF" : entry.color} />
                      <Text style={[styles.fastTypeText, isSelected && styles.fastTypeTextActive]}>{entry.type}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={[styles.fieldLabel, !isSkinned && { color: pm.inkSoft }]}>WHAT ARE YOU GIVING UP, CUTTING BACK ON, OR FOCUSING ON?</Text>
              <View style={styles.fastFocusRow}>
                <TextInput value={draftFastFocusInput} onChangeText={setDraftFastFocusInput} placeholder="e.g., Social Media" placeholderTextColor="#73808B" returnKeyType="done" style={[styles.textInput, styles.fastFocusInput]} />
                <Pressable onPress={addDraftFastFocusItem} style={({ pressed }) => [styles.fastFocusAdd, pressed && styles.pressed]}>
                  <MaterialIcons name={iconName(editingFastId ? "edit" : "add")} size={30} color="#FFFFFF" />
                </Pressable>
              </View>
              <View style={styles.focusChipRow}>
                {draftFastFocusItems.map((item) => <Text key={item} style={styles.focusChip}>{item}</Text>)}
              </View>
              <Pressable onPress={editingFastId ? handleSaveFastEdit : handleCreateFast} style={({ pressed }) => [styles.createFastButton, pressed && styles.pressed]}>
                <Text style={styles.createFastButtonText}>{editingFastId ? "Save Changes" : "Create Fast"}</Text>
              </Pressable>
            </ScrollView>
          </BitSettle>
</PaperSettle>
        </View>
      </Modal>

      <Modal transparent visible={familyActionMembers !== null} animationType="fade" onRequestClose={() => setFamilyActionMembers(null)}>
        <View style={styles.sheetOverlay}>
          <Pressable style={styles.sheetBackdrop} onPress={() => setFamilyActionMembers(null)} />
          <PaperSettle style={[styles.themeSheet, { paddingBottom: 24 }]}>
<BitSettle style={{ flex: 1 }}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{familyActionMembers?.[0]?.familyName || "Family"}</Text>
              <Pressable onPress={() => setFamilyActionMembers(null)}><MaterialIcons name={iconName("close")} size={26} color={colors.foreground} /></Pressable>
            </View>
            <Text style={styles.fieldHint}>What would you like to do with this group?</Text>
            <Pressable onPress={() => { const firstMember = familyActionMembers?.[0]; setFamilyActionMembers(null); if (firstMember) setTimeout(() => openPersonEditor(firstMember), 0); }} style={({ pressed }) => [styles.createFastButton, pressed && styles.pressed]}>
              <MaterialIcons name={iconName("edit")} size={21} color="#FFFFFF" />
              <Text style={styles.createFastButtonText}>Edit Group</Text>
            </Pressable>
            <Pressable onPress={() => {
              const familyIds = new Set((familyActionMembers || []).map((member) => member.id));
              const updatedPeople = people.filter((person) => !familyIds.has(person.id));
              setPeople(updatedPeople);
              AsyncStorage.setItem(PEOPLE_STORAGE_KEY, JSON.stringify(normalizePeopleForStorage(updatedPeople))).catch(() => undefined);
              setFamilyActionMembers(null);
            }} style={({ pressed }) => [styles.createFastButton, { backgroundColor: "#C75265", marginTop: 10 }, pressed && styles.pressed]}>
              <MaterialIcons name={iconName("delete-outline")} size={21} color="#FFFFFF" />
              <Text style={styles.createFastButtonText}>Delete Group</Text>
            </Pressable>
            <Pressable onPress={() => setFamilyActionMembers(null)} style={({ pressed }) => [{ marginTop: 10, minHeight: 42, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface }, pressed && styles.pressed]}>
              <Text style={{ color: colors.primary, fontWeight: "800", fontSize: 15 }}>Cancel</Text>
            </Pressable>
          </BitSettle>
</PaperSettle>
        </View>
      </Modal>


      <StatusModal
        visible={showStatusModal}
        statusText={profile.statusText || ""}
        statusPhotoUri={profile.statusPhotoUri}
        statusHighlight={profile.statusHighlight}
        onClose={() => setShowStatusModal(false)}
        onSave={(text, photoUri, highlight) => {
          const expiresAt = new Date();
          expiresAt.setHours(expiresAt.getHours() + 24);
          setProfile((prev) => ({ ...prev, statusText: text, statusPhotoUri: photoUri, statusHighlight: text, statusExpiresAt: expiresAt.toISOString() }));
        }}
        primaryColor={colors.primary}
      />

      <Modal transparent visible={showThemeSheet} animationType={skinTokens.isPaper ? "fade" : "slide"} onRequestClose={() => setShowThemeSheet(false)}>
        <View style={styles.sheetOverlay}>
          <Pressable style={styles.sheetBackdrop} onPress={() => setShowThemeSheet(false)} />
          <PaperSettle style={styles.themeSheet}>
<BitSettle style={{ flex: 1 }}>
            {skinTokens.cardShadow ? <PaperGrainOverlay /> : null}
            <View style={styles.sheetHeader}>
              <Pressable onPress={() => setShowThemeSheet(false)}><Text style={styles.sheetDone}>Done</Text></Pressable>
              <Text style={styles.sheetTitle}>Color Theme</Text>
              <View style={{ width: 50 }} />
            </View>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.themeOptions}>
              {ACCENT_THEMES.map((theme) => {
                const unlocked = xpProgress.level >= theme.unlockLevel;
                return (
                <Pressable
                  key={theme.id}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !unlocked, selected: settings.colorTheme === theme.id }}
                  onPress={() => {
                    if (!unlocked) return;
                    const nextTheme = normalizeAccentThemeId(theme.id);
                    setSettings((prev) => ({ ...prev, colorTheme: nextTheme }));
                    setAccentTheme(nextTheme);
                    setShowThemeSheet(false);
                  }}
                  style={({ pressed }) => [styles.themeOption, !unlocked && { opacity: 0.48 }, pressed && unlocked && styles.pressed, settings.colorTheme === theme.id && { borderColor: theme.swatch, borderWidth: 2 }]}
                >
                  <View style={[styles.themeColorSwatch, { backgroundColor: theme.swatch }]} />
                  <View style={styles.themeOptionText}>
                    <Text style={styles.themeOptionName}>{theme.name}</Text>
                    <Text style={styles.themeOptionDescription}>{theme.description}</Text>
                    {!unlocked && <Text style={styles.themeOptionDescription}>Unlocks at Level {theme.unlockLevel}</Text>}
                  </View>
                  {settings.colorTheme === theme.id && <MaterialIcons name={iconName("check-circle")} size={24} color={theme.swatch} />}
                </Pressable>
                );
              })}
            </ScrollView>
          </BitSettle>
</PaperSettle>
        </View>
      </Modal>
      {/* App Skin picker — the material axis beside Color Theme (v174).
          Classic is the app as it has always looked; Paper re-skins
          the chrome into flat paper with the kit's one offset shadow. */}
      <Modal transparent visible={showSkinSheet} animationType={skinTokens.isPaper ? "fade" : "slide"} onRequestClose={() => setShowSkinSheet(false)}>
        <View style={styles.sheetOverlay}>
          <Pressable style={styles.sheetBackdrop} onPress={() => setShowSkinSheet(false)} />
          <PaperSettle style={styles.themeSheet}>
<BitSettle style={{ flex: 1 }}>
            {skinTokens.cardShadow ? <PaperGrainOverlay /> : null}
            <View style={styles.sheetHeader}>
              <Pressable onPress={() => setShowSkinSheet(false)}><Text style={styles.sheetDone}>Done</Text></Pressable>
              <Text style={styles.sheetTitle}>App Skin</Text>
              <View style={{ width: 50 }} />
            </View>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.themeOptions}>
              {SKIN_THEMES.map((theme) => {
                const unlocked = xpProgress.level >= theme.unlockLevel;
                return (
                <Pressable
                  key={theme.id}
                  disabled={!unlocked}
                  onPress={() => {
                    if (!unlocked) return;
                    setSettings((previous) => ({ ...previous, skinTheme: theme.id }));
                    setSkinTheme(theme.id);
                    setShowSkinSheet(false);
                  }}
                  style={({ pressed }) => [styles.themeOption, { borderColor: colors.border }, pressed && unlocked && { opacity: 0.75 }]}
                >
                  <View style={[styles.themeColorSwatch, { backgroundColor: theme.swatch }, theme.id === "paper" && { borderWidth: 1, borderColor: "#D8C391" }, theme.id === "8bit" && { borderWidth: 1, borderColor: "#FFC531" }, theme.id === "terminal" && { borderWidth: 1, borderColor: "#3DFF6E" }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.themeOptionName}>{theme.name}</Text>
                    <Text style={styles.themeOptionDescription}>{theme.description}</Text>
                    {!unlocked && <Text style={styles.themeOptionDescription}>Unlocks at Level {theme.unlockLevel}</Text>}
                  </View>
                  {settings.skinTheme === theme.id && <MaterialIcons name={iconName("check-circle")} size={24} color={theme.swatch} />}
                </Pressable>
                );
              })}
            </ScrollView>
          </BitSettle>
</PaperSettle>
        </View>
      </Modal>
      {/* App Icon picker — 10 level-unlocked dots icons, swaps the launcher icon */}
      <Modal transparent visible={showAppIconSheet} animationType={skinTokens.isPaper ? "fade" : "slide"} onRequestClose={() => setShowAppIconSheet(false)}>
        <View style={styles.sheetOverlay}>
          <Pressable style={styles.sheetBackdrop} onPress={() => setShowAppIconSheet(false)} />
          <PaperSettle style={styles.themeSheet}>
<BitSettle style={{ flex: 1 }}>
            <View style={styles.sheetHeader}>
              <Pressable onPress={() => setShowAppIconSheet(false)}><Text style={styles.sheetDone}>Done</Text></Pressable>
              <Text style={styles.sheetTitle}>App Icon</Text>
              <View style={{ width: 50 }} />
            </View>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexDirection: "row", flexWrap: "wrap", padding: 16, gap: 12 }}>
              {APP_ICONS.map((icon) => {
                const unlocked = isIconUnlocked(icon, xpProgress.level);
                const selected = selectedAppIconId === icon.id;
                return (
                  <Pressable
                    key={icon.id}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: !unlocked, selected }}
                    onPress={async () => {
                      if (!unlocked) return;
                      // Switch FIRST, record SECOND: the stored choice
                      // must only ever name an icon the launcher actually
                      // applied. (The old order saved the new id before
                      // the native switch ran and ignored its result, so
                      // a failed switch left the picker claiming a change
                      // that never happened.)
                      const applied = await setNativeAppIcon(icon.id);
                      if (!applied) {
                        setIconSwitchError("Couldn't switch the icon — your current one is still active.");
                        return;
                      }
                      setIconSwitchError(null);
                      setSelectedAppIconId(icon.id);
                      await saveSelectedAppIconId(icon.id);
                      setShowAppIconSheet(false);
                      showIconToast("App icon updated — check your home screen");
                    }}
                    style={({ pressed }) => [{
                      width: "30%",
                      aspectRatio: 0.82,
                      alignItems: "center",
                      borderRadius: 16,
                      padding: 8,
                      borderWidth: selected ? 2 : 1,
                      borderColor: selected ? colors.primary : colors.border,
                      backgroundColor: colors.surface,
                      opacity: !unlocked ? 0.48 : 1,
                    }, pressed && unlocked && { opacity: 0.7 }]}
                  >
                    <View style={{ position: "relative" }}>
                      <Image source={icon.file} style={{ width: 72, height: 72, borderRadius: 18 }} />
                      {selected && (
                        <View style={{ position: "absolute", right: -6, bottom: -6, backgroundColor: colors.primary, borderRadius: 12, padding: 2 }}>
                          <MaterialIcons name={iconName("check")} size={14} color="#FFFFFF" />
                        </View>
                      )}
                    </View>
                    <Text style={{ color: colors.foreground, fontSize: 12, fontWeight: "700", marginTop: 6 }}>{icon.name}</Text>
                    {!unlocked && (
                      <View style={{ marginTop: 4, backgroundColor: colors.border, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 }}>
                        <Text style={{ color: colors.muted, fontSize: 10, fontWeight: "800" }}>Lv {icon.level}</Text>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
            {iconSwitchError && (
              <Text style={{ color: "#D3384A", fontSize: 12, fontWeight: "700", textAlign: "center", paddingBottom: 8, paddingHorizontal: 24 }}>
                {iconSwitchError}
              </Text>
            )}
            <Text style={{ color: colors.muted, fontSize: 11, textAlign: "center", paddingBottom: 20, paddingHorizontal: 24 }}>
              Unlock more icon styles as you level up. Your home-screen icon changes instantly.
            </Text>
          </BitSettle>
</PaperSettle>
        </View>
      </Modal>
      {/* App icon change toast — fades in/out, no bounce */}
      {iconToast && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            bottom: 110,
            alignSelf: "center",
            backgroundColor: colors.foreground,
            borderRadius: 24,
            paddingHorizontal: 18,
            paddingVertical: 10,
            opacity: iconToastOpacity,
            zIndex: 50,
          }}
        >
          <Text style={{ color: colors.background, fontSize: 13, fontWeight: "700" }}>{iconToast}</Text>
        </Animated.View>
      )}
      {/* Drive check toast — same quiet fade, never a blocking alert */}
      {driveToast && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            bottom: 110,
            alignSelf: "center",
            backgroundColor: colors.foreground,
            borderRadius: 24,
            paddingHorizontal: 18,
            paddingVertical: 10,
            opacity: driveToastOpacity,
            zIndex: 50,
          }}
        >
          <Text style={{ color: colors.background, fontSize: 13, fontWeight: "700" }}>{driveToast}</Text>
        </Animated.View>
      )}
      {/* Floating Pray Today pill — only on People tab, hides when Pray Today is complete.
          v256: Concept 2's treatment under Classic — filled seed,
          worn outright, centered above the Expressive bar; the gold
          count chip stays (the family's rewards gold). */}
      {activeTab === "people" && remainingPrayTodayCount > 0 && (
        <Pressable
          onPress={openPrayerSession}
          style={{
            position: "absolute",
            bottom: isClassicSkin ? tabBarOccupied + 12 : 140,
            alignSelf: "center",
            backgroundColor: isSkinned ? 'rgba(123, 92, 255, 0.85)' : pmf.seed,
            borderRadius: 999,
            paddingVertical: 12,
            paddingHorizontal: 22,
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            elevation: 8,
            zIndex: 10,
            shadowColor: "#000",
            shadowOpacity: 0.3,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 4 },
          }}
        >
          {isSkinned ? <MaterialIcons name="timer" size={18} color="#FFFFFF" /> : null}
          <Text style={{ color: "#FFFFFF", fontWeight: "800", fontSize: 13.5 }}>{isSkinned ? "Prayer Time" : "Pray Today"}</Text>
          {!isSkinned ? (
            <View style={{ backgroundColor: "#FFC53D", borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
              <Text style={{ color: "#4A2F00", fontSize: 11.5, fontWeight: "900" }}>{remainingPrayTodayCount} left</Text>
            </View>
          ) : null}
        </Pressable>
      )}
      {renderGroupBuilder()}
      <PrayerSession
        visible={showPrayerSession}
        people={sessionPeople}
        morphOrigin={sessionMorphOrigin}
        morphSurface={pmf.card}
        morphHeader={{ prayed: dailyPrayerProgress.prayed, total: dailyPrayerProgress.total }}
        focusKind={prayerSessionFocusKind}
        resetNonce={sessionResetNonce}
        keepPrayingCount={prayerSessionFocusWaiting}
        onKeepPraying={keepPrayingFromFocus}
        onPray={(personId, position) => {
          commitPrayTodayPerson(personId, position);
        }}
        onTimeBonus={(position) => {
          void awardExperience("prayer-time-bonus", `prayer-time:${Date.now()}`, position);
        }}
        onClose={() => { setShowPrayerSession(false); setPrayerSessionStartId(null); setSessionMorphOrigin(null); setPrayerSessionFocusId(null); setPrayerSessionFocusKind(null); setPrayerSessionFocusWaiting(0); }}
      />
    </ScreenContainer>
  );
}

function createStyles(colors: any, skin?: SkinTokens | null) {
  // Paper skin (v174): chrome surfaces become paper — tinted surface,
  // the kit's one offset shadow, rounder sheet corners. Every value
  // falls back to the exact Classic style when the skin is off, because
  // Classic tokens are null.
  const paperSurface = skin?.surface ?? undefined;
  const cardShadow = skin?.cardShadow ? { boxShadow: skin.cardShadow.boxShadow, elevation: skin.cardShadow.elevation } : {};
  const sheetShadow = skin?.sheetShadow ? { boxShadow: skin.sheetShadow.boxShadow, elevation: skin.sheetShadow.elevation } : {};
  // v190 ("Paper, Bigger"): the skin's type scale + roominess boosts.
  // Every level is null and both boosts are 0 under 8-bit and
  // Terminal, so each use below resolves to the pre-v190 value for
  // those skins. Paper's styles grow — and since v274 ("Bigger, in
  // the Default Theme Too") Classic carries the same table, so the
  // default theme's styles grow by the same steps.
  const typeScale = skin?.type ?? null;
  const padBoost = typeScale?.padBoost ?? 0;
  const gapBoost = typeScale?.gapBoost ?? 0;
  const paperText = (size: number | null, lineHeight?: number | null) => (skin && typeScale ? skinText(skin, size, lineHeight) : {});
  return StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  peopleScreen: {
    flex: 1,
    // Paper: the list sits on the paper page, not flat white.
    backgroundColor: skin?.background ?? "#FFFFFF",
  },
  floatingHeaderRow: {
    position: "absolute",
    top: 12,
    left: 16,
    right: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    zIndex: 10,
  },
  floatingPill: {
    paddingHorizontal: 18 + padBoost,
    paddingVertical: 10 + gapBoost,
    borderRadius: 16,
  },
  m3StatsContainer: {
    position: "relative",
    justifyContent: "center",
    alignItems: "flex-end",
  },
  m3StatsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  m3DoneChipOverlay: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    overflow: "hidden",
  },
  m3DoneChipContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    gap: 5,
  },
  m3StatChip: {
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    gap: 2,
  },
  m3StatText: {
    fontSize: 13,
    fontWeight: "800",
  },
  m3DoneChip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    gap: 5,
  },
  m3DoneText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  m3DoneLabel: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 13,
    fontWeight: "600",
  },
  headerStatPills: {
    flexDirection: "row",
    gap: 8,
  },

  statPillVertical: {
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    gap: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 5,
  },
  pillStatTextVertical: {
    fontSize: 13,
    fontWeight: "800",
  },
  pillTitle: {
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: 0.3,
    ...paperText(typeScale?.screenTitle ?? null),
  },
  pillSubtitle: {
    fontSize: 12,
    fontWeight: "600",
    marginTop: 1,
    ...paperText(typeScale?.screenSubtitle ?? null),
  },
  pillStats: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  pillStatText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
    marginRight: 6,
  },
  pillDividerHorizontal: {
    height: 1,
    width: 24,
    backgroundColor: "rgba(255,255,255,0.3)",
    marginVertical: 4,
  },
  header: {
    minHeight: 88,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    backgroundColor: colors.background,
  },
  appTitle: {
    color: colors.foreground,
    fontSize: 28,
    fontWeight: "700",
    letterSpacing: -0.5,
    lineHeight: 34,
  },
  progressText: {
    marginTop: 3,
    color: colors.muted,
    fontSize: 13,
    fontWeight: "500",
    lineHeight: 17,
  },
  headerStats: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-end",
    paddingBottom: 1,
  },
  statItem: {
    alignItems: "center",
    minWidth: 26,
  },
  statPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    gap: 6,
  },
  statNumber: {
    marginTop: 2,
    color: colors.foreground,
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 19,
  },
  peopleContent: {
    paddingTop: 0,
    paddingBottom: 132,
  },
  prayTodayHeaderContainer: {
    position: "relative",
    marginHorizontal: 24,
    marginBottom: 4,
  },
  subheading: {
    marginHorizontal: 16,
    // v187 (8-bit only): the PRAY TODAY header speaks the pixel face
    // in the on-dusk ink — on the dusk page the palette muted grey
    // vanished, and the regular type read as Classic.
    color: skin?.isEightBit ? BIT_ON_DUSK : colors.muted,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.7,
    lineHeight: 16,
    ...paperText(typeScale?.labelText ?? null, 17),
    ...(skin?.isEightBit && skin?.displayFont ? { fontFamily: skin?.displayFont, fontSize: 10, lineHeight: 16 } : {}),
  },
  storyScroller: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 8,
  },
  storyItem: {
    width: 94,
    height: 112,
    marginRight: 2,
    alignItems: "center",
    justifyContent: "flex-start",
    paddingTop: 16,
    position: "relative",
  },
  storyPersonItem: {
    width: 94,
    height: 112,
    marginRight: 2,
    alignItems: "center",
    justifyContent: "flex-start",
    paddingTop: 16,
    position: "relative",
  },
  storyAvatarAnchor: {
    width: 94,
    height: 76,
    alignItems: "center",
    justifyContent: "flex-start",
    position: "relative",
  },
  storyAvatarButton: {
    marginTop: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  storyAvatarOverlayButton: {
    alignItems: "center",
    justifyContent: "center",
  },
  storyRing: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 3,
    borderColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  storyRingComplete: {
    borderColor: "#31C48D",
  },
  storyPersonName: {
    width: 78,
    marginTop: 3,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "700",
    textAlign: "center",
  },
  storyTag: {
    position: "absolute",
    top: 16,
    right: 7,
    zIndex: 4,
    minHeight: 28,
    maxWidth: 140,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: "#D36B72",
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  storyAvatarBadge: {
    position: "absolute",
    top: -8,
    right: 0,
    zIndex: 4,
    minHeight: 28,
    maxWidth: 140,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: "#D36B72",
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  storyTodoTime: {
    position: "absolute",
    right: 0,
    bottom: -6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    zIndex: 6,
  },
  storyTodoTimeText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  storyTagText: {
    color: "#C75D67",
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "800",
  },
  emergencyPrayerTitle: {
    maxWidth: 148,
    textAlign: "center",
  },
  storyTagMeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    lineHeight: 13,
  },
  storyPlus: {
    position: "absolute",
    right: 0,
    bottom: -6,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(133,87,217,0.92)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.background,
    zIndex: 10,
  },
  storyActionPicker: {
    position: "absolute",
    bottom: 28,
    left: -16,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 7,
    paddingVertical: 6,
    borderRadius: 25,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    zIndex: 20,
    shadowColor: "#000000",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 8,
  },
  storyActionOption: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.background,
  },
  undoCountdownPill: {
    position: "absolute",
    right: 0,
    bottom: -8,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 6,
  },
  fastUndoCountdownPill: {
    position: "absolute",
    left: -8,
    right: -8,
    bottom: -32,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  undoCountdownTrack: {
    width: 58,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: "rgba(20,19,38,0.12)",
    overflow: "hidden",
  },
  undoCountdownFill: {
    width: "100%",
    height: 5,
    borderRadius: 2.5,
  },
  undoCountdownText: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "800",
    lineHeight: 10,
  },
  streakBadge: {
    position: "absolute",
    right: -10,
    bottom: -12,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.background,
    flexDirection: "row",
    gap: 2,
  },
  streakBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "900",
    lineHeight: 13,
  },
  emergencyTimerBadge: {
    position: "absolute",
    bottom: -8,
    right: -8,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.background,
  },
  emergencyTimerText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "700",
    lineHeight: 11,
  },
  avatar: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    shadowColor: "#3E226B",
    shadowOpacity: 0.08,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  avatarText: {
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  sectionBlock: {
    marginBottom: 5,
  },
  relationshipTitle: {
    marginHorizontal: 16,
    marginBottom: 8,
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 0.15,
    lineHeight: 18,
    ...paperText(typeScale?.sectionTitle ?? null, typeScale?.sectionLineHeight ?? null),
  },
  personCard: {
    minHeight: 84 + padBoost * 2,
    marginHorizontal: 12,
    marginBottom: 8 + gapBoost,
    paddingHorizontal: 14 + padBoost,
    paddingVertical: 13 + gapBoost,
    borderRadius: skin?.cardRadius ?? 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#6D617D",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
    // Paper (v176): the card is a sheet of stock — the kit's one
    // offset shadow replaces the soft Classic shadow entirely.
    ...cardShadow,
    ...(skin?.isPaper || skin?.isEightBit ? { shadowOpacity: 0, shadowRadius: 0 } : null),
  },
  singlePersonCard: {
    minHeight: 62 + padBoost * 2,
    marginHorizontal: 16,
    marginBottom: 6 + gapBoost,
    paddingHorizontal: 10 + padBoost,
    paddingVertical: 8 + gapBoost,
    borderRadius: skin?.isPaper ? 6 : skin?.isEightBit ? 2 : 10,
  },
  personInfo: {
    flex: 1,
    marginLeft: 12,
    marginVertical: 10,
    paddingRight: 6,
    justifyContent: "center",
  },
  personName: {
    color: colors.foreground,
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: -0.2,
    lineHeight: 22,
    ...paperText(typeScale?.rowTitle ?? null, typeScale?.rowTitleLineHeight ?? null),
  },
  personMeta: {
    marginTop: 2,
    color: colors.muted,
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 18,
    ...paperText(typeScale?.rowBody ?? null, typeScale?.rowBodyLineHeight ?? null),
  },
  personCardDivider: {
    height: 1,
    marginHorizontal: 4,
    marginBottom: 2,
  },
  singlePersonName: {
    fontSize: 15,
    lineHeight: 19,
    // The compact card takes a tempered step (barTitle 17, not the
    // full rowTitle 20): it sits beside a fixed action column.
    ...paperText(typeScale?.barTitle ?? null, 21),
  },
  singlePersonMeta: {
    fontSize: 11,
    lineHeight: 15,
    ...paperText(typeScale?.labelText ?? null, 16),
  },
  personActions: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  reachPill: {
    minWidth: 58,
    height: 26,
    paddingHorizontal: 10,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  reachPillEmpty: {
    backgroundColor: colors.background,
    borderStyle: "dashed",
  },
  reachPillFill: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    right: 0,
    borderRadius: 13,
  },
  reachPillText: {
    color: "#FFFFFF",
    zIndex: 1,
    fontSize: 12,
    fontWeight: "900",
    lineHeight: 15,
  },
  reachPillTextMuted: {
    color: colors.muted,
  },
  emptyInlineText: {
    color: colors.muted,
    fontSize: 13,
  },
  emptyStateCard: {
    marginHorizontal: 12,
    marginTop: 12,
    padding: 24,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyTitle: {
    marginTop: 10,
    color: colors.foreground,
    fontSize: 16,
    fontWeight: "800",
  },
  emptyDescription: {
    marginTop: 6,
    color: colors.muted,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 18,
  },
  simpleScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 34,
    backgroundColor: colors.background,
  },
  simpleTitle: {
    marginTop: 14,
    color: colors.foreground,
    fontSize: 25,
    fontWeight: "800",
  },
  simpleDescription: {
    marginTop: 7,
    color: colors.muted,
    fontSize: 16,
    textAlign: "center",
    lineHeight: 23,
  },
  settingsContent: {
    paddingHorizontal: 24 + padBoost,
    paddingTop: 26 + gapBoost,
    paddingBottom: 132,
  },
  settingsTitle: {
    color: colors.foreground,
    fontSize: 34,
    fontWeight: "900",
    letterSpacing: -1.1,
    lineHeight: 42,
    marginBottom: 18,
  },
  profileSettingsCard: {
    minHeight: 140,
    // v187 (8-bit only): squared cartridge corners + the 3px frame.
    // The per-corner radii are why this card stayed round through
    // v184/v185 — they override the frame's borderRadius shorthand
    // no matter where the frame lands in the style array.
    borderTopLeftRadius: skin?.isEightBit ? 2 : skin?.isPaper ? 6 : 20,
    borderTopRightRadius: skin?.isEightBit ? 2 : skin?.isPaper ? 6 : 20,
    borderBottomLeftRadius: skin?.isEightBit ? 2 : skin?.isPaper ? 6 : 8,
    borderBottomRightRadius: skin?.isEightBit ? 2 : skin?.isPaper ? 6 : 8,
    borderWidth: skin?.isEightBit ? 3 : 1,
    paddingHorizontal: 24 + padBoost,
    paddingVertical: 18 + padBoost,
    flexDirection: "column",
    marginHorizontal: 0,
    marginBottom: 24,
    backgroundColor: "#FFFFFF",
    // Paper (v176): the Settings header card is a sheet too.
    ...cardShadow,
  },
  profileCardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  profileCardTopLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 12,
  },
  profileCardTopRight: {
    alignItems: "flex-end",
  },
  profileCardContent: {
    flex: 1,
  },
  profileNameAndBirthdayContainer: {
    flex: 1,
    gap: 6,
    justifyContent: "flex-start",
  },
  statusPillContainer: {
    marginTop: 6,
    alignSelf: "flex-start",
    maxWidth: "100%",
    position: "relative",
  },
  statusPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
  },
  statusPillText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  } as any,
  statusExpirationTime: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    position: "absolute",
    bottom: -16,
    left: 0,
    borderWidth: 1,
    borderColor: "#FFFFFF",
  },
  profileCardButtons: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },
  profilePillButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: "#F0E8FF",
    borderWidth: 1,
    borderColor: "#E0D8EA",
    alignSelf: "flex-start",
  },
  profilePillButtonText: {
    color: "#8557D9",
    fontSize: 13,
    fontWeight: "600",
  },
  profileButtonsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 8,
    flexWrap: "wrap",
  },
  profileBirthdayText: {
    color: "#7E7C88",
    fontSize: 13,
    fontWeight: "500",
    marginTop: 4,
  },
  fastProgressInCard: {
    marginHorizontal: 0,
    marginTop: 14,
    marginBottom: 14,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: skin?.isEightBit ? 2 : 12,
    borderTopWidth: 0,
    borderBottomWidth: 0,
    gap: 8,
  },
  levelBadgeFrameSlot: {
    alignSelf: "flex-start",
    maxWidth: "100%",
    minHeight: 28,
    justifyContent: "center",
  },
  levelBadgeFrame: {
    minHeight: 28,
    alignSelf: "flex-start",
    maxWidth: "100%",
    justifyContent: "center",
    paddingHorizontal: 8,
    borderRadius: 9,
    position: "relative",
  },
  levelBadgeFrameInner: {
    position: "absolute",
    top: 3,
    bottom: 3,
    left: 3,
    right: 3,
    borderWidth: 1,
    borderRadius: 6,
  },
  levelBadgeOrnament: {
    position: "absolute",
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  levelBadgeOrnamentTop: {
    top: -3,
    left: "50%" as any,
    marginLeft: -2.5,
  },
  levelBadgeOrnamentBottom: {
    bottom: -3,
    left: "50%" as any,
    marginLeft: -2.5,
  },
  levelBadgeRadiant: {
    position: "absolute",
    top: -4,
    bottom: -4,
    left: -4,
    right: -4,
    borderWidth: 2,
    borderRadius: 13,
    shadowColor: "#D4A72C",
    shadowOpacity: 0.85,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 0 },
  },
  // v173 layout fix: this header used to be ONE row — badge slot
  // (flex: 1) beside the XP totals text, neither side shrink-bounded.
  // At phone width their combined intrinsic widths exceed the card's
  // inner width, so Yoga squeezed the flex slot and the level label
  // wrapped mid-phrase inside its little bordered frame ("Level 25 ·"
  // / "Faithful" in a box, shoving the XP text against it). Now the
  // header stacks: the badge gets its own line, the totals get the
  // full width beneath it, and nothing competes for the same row.
  fastProgressHeader: {
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 4,
  },
  fastProgressLabel: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
    flexShrink: 1,
  },
  fastProgressType: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 12,
    fontWeight: "500",
    flexShrink: 1,
    maxWidth: "100%",
  },
  fastProgressBarContainer: {
    height: 8,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 4,
    overflow: "hidden",
    position: "relative",
  },
  fastProgressBar: {
    height: "100%" as any,
    backgroundColor: "#FFFFFF",
    borderRadius: 4,
  },
  fastingStatsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  profileAvatarContainer: {
    position: "relative",
    marginBottom: 8,
  },
  profileAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  profileAvatarImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  statusThoughtBubble: {
    position: "absolute",
    top: -4,
    right: -60,
    zIndex: 20,
  },
  statusThoughtBubbleContent: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    minWidth: 50,
    alignItems: "center",
    justifyContent: "center",
  },
  statusThoughtBubbleText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  statusThoughtBubbleTail: {
    position: "absolute",
    bottom: -6,
    left: 8,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  statusThoughtBubbleEditContent: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statusThoughtBubbleEditInput: {
    flex: 1,
    color: "#000000",
    fontSize: 12,
    fontWeight: "600",
    padding: 4,
    minHeight: 20,
    maxHeight: 20,
  },
  statusThoughtBubbleSaveButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
  statusThoughtBubbleSaveIcon: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
  },
  statusModalOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 20,
  },
  statusThoughtBubbleExpanded: {
    width: 280,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    padding: 16,
    gap: 12,
    alignItems: "center",
  },
  statusThoughtBubbleExpandedInput: {
    fontSize: 14,
    fontWeight: "500",
    padding: 10,
    borderRadius: 8,
    minHeight: 70,
    maxHeight: 90,
    textAlignVertical: "top",
    width: "100%",
  },
  statusThoughtBubbleExpandedActions: {
    flexDirection: "row",
    gap: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  statusThoughtBubbleExpandedCancel: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  statusThoughtBubbleExpandedCancelText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "600",
  },
  statusThoughtBubbleExpandedSave: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  statusThoughtBubbleExpandedSaveText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "600",
  },
  statusThoughtBubbleExpandedColor: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  statusThoughtBubbleExpandedColorText: {
    fontSize: 18,
  },
  statusColorPalette: {
    flexDirection: "row",
    gap: 10,
    justifyContent: "center",
    marginVertical: 10,
    flexWrap: "wrap",
  },
  colorOption: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: "transparent",
  },
  colorOptionSelected: {
    borderColor: "#FFFFFF",
    borderWidth: 3,
  },
  inlineStatusEditor: {
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: "#F5F5F5",
    borderRadius: 12,
    gap: 8,
  },
  inlineStatusInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: "#11181C",
    maxHeight: 100,
  },
  inlineStatusActions: {
    flexDirection: "row",
    gap: 8,
    justifyContent: "flex-end",
  },
  inlineStatusButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  inlineStatusButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#687076",
  },
  inlineStatusButtonSave: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  inlineStatusButtonSaveText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  profileSummaryText: {
    flex: 1,
    marginLeft: 12,
  },
  profileNameText: {
    color: colors.foreground,
    fontSize: 18,
    fontWeight: "900",
    lineHeight: 23,
    ...paperText(typeScale?.rowTitle ?? null, typeScale?.rowTitleLineHeight ?? null),
    // v187 (8-bit only): the profile name speaks the pixel face.
    ...(skin?.isEightBit && skin?.displayFont ? { fontFamily: skin?.displayFont, fontSize: 11, lineHeight: 18 } : {}),
  },
  profileSubtitle: {
    marginTop: 2,
    color: colors.muted,
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 17,
  },
  profileSubtitleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    gap: 8,
    flexWrap: "wrap",
  },
  fastingStreakPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginTop: 4,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.4)",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  fastingStreakText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 16,
  },
  fastIconButton: {
    width: 56,
    height: 56,
    borderRadius: skin?.isEightBit ? 2 : 28,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.4)",
    position: "relative",
  },

  fastIconButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  profileAvatarButton: {
    padding: 4,
  },
  profileSummaryTextButton: {
    flex: 1,
    marginLeft: 12,
  },
  profilePhotoEditor: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 18,
  },
  profilePhotoEditorImage: {
    width: 92,
    height: 92,
    borderRadius: 46,
    marginBottom: 9,
  },
  fastSummaryCard: {
    marginHorizontal: 24,
    marginTop: 12,
    padding: 14,
    borderWidth: 1,
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  fastSummaryContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  fastSummaryActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  fastActionButton: {
    padding: 8,
  },
  fastSummaryIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  fastSummaryText: {
    flex: 1,
  },
  fastSummaryTitle: {
    color: colors.foreground,
    fontSize: 16,
    fontWeight: "900",
    lineHeight: 20,
  },
  fastSummarySubtitle: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 17,
  },
  fastQuickButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  fastCreatorSheet: {
    // v216: the fast sheet is themeSheet's taller variant — its
    // definite box is 92%, matching its cap. v219: same flex
    // chain rule as themeSheet (see its comment) — flex:1 on the
    // BitSettle wrapper and the ScrollView under this box.
    height: "92%",
    maxHeight: "92%",
  },
  fastDurationGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 10,
    marginBottom: 18,
  },
  fastDurationButton: {
    width: "30%",
    minHeight: 54,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#D6D2DC",
    backgroundColor: "#F7F7F8",
    alignItems: "center",
    justifyContent: "center",
  },
  fastDurationButtonActive: {
    backgroundColor: "#050505",
    borderColor: "#050505",
  },
  fastDurationText: {
    color: colors.foreground,
    fontSize: 18,
    fontWeight: "900",
  },
  fastDurationTextActive: {
    color: "#FFFFFF",
  },
  fastTypeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 10,
    marginBottom: 18,
  },
  fastTypeOption: {
    width: "47%",
    minHeight: 88,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#D6D2DC",
    backgroundColor: "#F7F7F8",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  fastTypeText: {
    color: colors.foreground,
    fontSize: 15,
    fontWeight: "900",
  },
  fastTypeTextActive: {
    color: "#FFFFFF",
  },
  fastFocusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  fastFocusInput: {
    flex: 1,
  },
  fastFocusAdd: {
    width: 58,
    height: 58,
    borderRadius: 14,
    backgroundColor: "#050505",
    alignItems: "center",
    justifyContent: "center",
  },
  focusChipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },
  focusChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: "#EFE8FB",
    color: colors.primary,
    fontSize: 12,
    fontWeight: "800",
  },
  focusChipContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EFE8FB",
    borderRadius: 14,
    paddingRight: 6,
  },
  focusChipDelete: {
    padding: 4,
    marginLeft: 4,
  },
  createFastButton: {
    minHeight: 58,
    marginTop: 18,
    marginBottom: 18,
    borderRadius: 18,
    backgroundColor: "#050505",
    alignItems: "center",
    justifyContent: "center",
  },
  createFastButtonText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "900",
  },
  profileStreakBadge: {
    minWidth: 52,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  profileStreakText: {
    fontSize: 18,
    fontWeight: "900",
  },
  settingsStatsCard: {
    minHeight: 90,
    marginTop: -1,
    marginBottom: 32,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
  },
  settingsStatColumn: {
    flex: 1,
    alignItems: "center",
  },
  settingsStatNumber: {
    fontSize: 31,
    fontWeight: "900",
    lineHeight: 38,
    ...paperText(typeScale?.statValue ?? null),
  },
  settingsStatLabel: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 17,
    ...paperText(typeScale?.cardMeta ?? null),
  },
  settingsStatDivider: {
    width: 1,
    height: 42,
    backgroundColor: "rgba(128,145,160,0.24)",
  },
  settingsSectionLabel: {
    marginLeft: 6,
    marginBottom: 12,
    // v187 (8-bit only): section labels speak the pixel face in the
    // on-dusk ink; the hard-coded light grey was invisible on dusk.
    color: skin?.isEightBit ? BIT_ON_DUSK : "#5E6570",
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 1.7,
    lineHeight: 19,
    ...paperText(typeScale?.sectionTitle ?? null, typeScale?.sectionLineHeight ?? null),
    ...(skin?.isEightBit && skin?.displayFont ? { fontFamily: skin?.displayFont, fontSize: 10, lineHeight: 16 } : {}),
  },
  settingsCard: {
    marginBottom: 30,
    // v187 (8-bit only): the Settings cards are cartridges — squared
    // corners and the 3px ink frame (the call sites pass the matching
    // ink border color). v189: Paper cuts its corners to 6 (the
    // de-button pass); Classic keeps the soft card exactly.
    borderRadius: skin?.isEightBit ? 2 : skin?.isPaper ? 6 : 20,
    borderWidth: skin?.isEightBit ? 3 : 1,
    overflow: "hidden",
    backgroundColor: paperSurface ?? colors.surface,
    ...cardShadow,
  },
  // v315: the rebuilt Settings page's group cards, in the approved
  // drawing's measures (radius 24, hairline edge, rows carry their
  // own padding). The skins still square the corners their own way;
  // background and border colour arrive from the derived settings
  // material at the call site.
  settingsGroupCard: {
    borderRadius: skin?.isEightBit ? 2 : skin?.isPaper ? 6 : 24,
    borderWidth: skin?.isEightBit ? 3 : 1,
    overflow: "hidden",
    paddingVertical: 8,
    ...cardShadow,
  },
  settingsGroupCardSlim: {
    paddingVertical: 6,
  },
  settingsRow: {
    minHeight: 68 + padBoost * 2,
    paddingHorizontal: 18 + padBoost,
    paddingVertical: 10 + gapBoost,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  settingsIconTile: {
    width: 40,
    height: 40,
    borderRadius: skin?.isEightBit ? 2 : 11,
    alignItems: "center",
    justifyContent: "center",
  },
  settingsRowText: {
    flex: 1,
    marginLeft: 16,
  },
  settingsRowTitle: {
    color: colors.foreground,
    fontSize: 18,
    fontWeight: "900",
    lineHeight: 23,
    ...paperText(typeScale?.rowTitle ?? null, typeScale?.rowTitleLineHeight ?? null),
    // v187 (8-bit only): row titles speak the pixel face (~60% rule).
    ...(skin?.isEightBit && skin?.displayFont ? { fontFamily: skin?.displayFont, fontSize: 11, lineHeight: 18 } : {}),
  },
  settingsRowTitleDanger: {
    color: "#D3384A",
  },
  settingsRowSubtitle: {
    marginTop: 1,
    color: colors.muted,
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 18,
    ...paperText(typeScale?.rowBody ?? null, typeScale?.rowBodyLineHeight ?? null),
  },
  colorSwatch: {
    width: 42,
    height: 42,
    borderRadius: 10,
  },
  fastStatusRow: {
    paddingHorizontal: 18,
    paddingBottom: 16,
    flexDirection: "row",
    gap: 8,
  },
  fastStatusPill: {
    flex: 1,
    minHeight: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: "#D9E4EA",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  fastStatusText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "900",
  },
  fastStatusTextActive: {
    color: "#FFFFFF",
  },
  smallActionButton: {
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  smallActionButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 15,
  },
  sheetOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  avatarComposerOverlay: {
    flex: 1,
    alignItems: "center",
    paddingTop: 112,
  },
  sheetBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.46)",
  },
  themeSheet: {
    // v216: a definite height, not just a cap. The box used to be
    // content-measured through the settle wrappers plus a flex:1
    // inner view around a ScrollView — an indefinite-height chain
    // that resolved wrong at the modal's first layout and parked
    // every sheet off-screen at the bottom ("It never rises at
    // all"). The sheet now resolves at 72% against sheetOverlay.
    // v219: the flex chain UNDER the box is load-bearing, do not
    // strip it again. v216 also removed flex:1 from the inner
    // BitSettle and put it on the ScrollView alone — but a flex:1
    // ScrollView inside an auto-height wrapper collapses to zero
    // height, so the sheets rose EMPTY (header only, no rows).
    // The rule: definite height on THIS box (never flex — flex:1
    // here would override the 72% and fill the screen), then
    // flex:1 on the BitSettle wrapper, flex:1 on the ScrollView:
    // the header takes its natural height and the ScrollView
    // absorbs the rest. Same chain as journal-sheets' SheetShell.
    height: "72%",
    maxHeight: "72%",
    paddingBottom: 28,
    borderTopLeftRadius: skin?.sheetRadius ?? 18,
    borderTopRightRadius: skin?.sheetRadius ?? 18,
    backgroundColor: paperSurface ?? colors.background,
    ...sheetShadow,
  },
  avatarComposerCard: {
    width: "88%",
    maxWidth: 380,
    paddingBottom: 22,
    paddingHorizontal: 18,
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.primary,
    shadowColor: "#000000",
    shadowOpacity: 0.24,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  avatarComposerHeader: {
    minHeight: 58,
    paddingHorizontal: 2,
  },
  sheetHeader: {
    minHeight: 64,
    paddingHorizontal: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sheetDone: {
    color: colors.primary,
    fontSize: 19,
    fontWeight: "600",
  },
  sheetTitle: {
    color: colors.foreground,
    fontSize: 20,
    fontWeight: "900",
  },
  themeOptions: {
    paddingVertical: 12,
  },
  themeOption: {
    minHeight: 92,
    marginHorizontal: 24,
    marginBottom: 12,
    paddingHorizontal: 18,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
  },
  themeColorSwatch: {
    width: 58,
    height: 58,
    borderRadius: 10,
  },
  themeOptionText: {
    flex: 1,
    marginLeft: 18,
  },
  themeOptionName: {
    color: colors.foreground,
    fontSize: 21,
    fontWeight: "900",
    lineHeight: 27,
  },
  themeOptionDescription: {
    marginTop: 2,
    color: colors.muted,
    fontSize: 15,
    fontWeight: "600",
    lineHeight: 20,
  },
  fab: {
    position: "absolute",
    right: 15,
    bottom: 60,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#3E226B",
    shadowOpacity: 0.26,
    shadowRadius: 14,
    ...cardShadow,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
    zIndex: 12,
  },
  fabPressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.92,
  },
  bottomNav: {
    position: "absolute",
    left: 18,
    right: 83,
    bottom: 52,
    height: 74,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: paperSurface ?? colors.surface,
    overflow: "hidden",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingHorizontal: 3,
    shadowColor: "#4D405F",
    shadowOpacity: 0.12,
    ...cardShadow,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
    zIndex: 9,
  },
  tabItem: {
    height: 66,
    flex: 1,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  tabItemActive: {
    backgroundColor: colors.primary,
  },
  tabLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: "700",
    lineHeight: 14,
  },
  tabLabelActive: {
    color: "#FFFFFF",
  },
  pressed: {
    opacity: 0.75,
  },
  addScreenRoot: {
    flex: 1,
    backgroundColor: colors.background,
  },
  addTopBar: {
    height: 76,
    paddingHorizontal: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  addTitle: {
    color: colors.foreground,
    fontSize: 22,
    fontWeight: "800",
    lineHeight: 28,
  },
  saveButton: {
    minWidth: 82,
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 22,
    backgroundColor: "#0087BF",
    alignItems: "center",
    justifyContent: "center",
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
    lineHeight: 22,
  },
  addContent: {
    paddingHorizontal: 24,
    paddingTop: 22,
    paddingBottom: 54,
  },
  photoArea: {
    alignItems: "center",
    marginBottom: 22,
  },
  photoCircle: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 3,
    borderColor: colors.primary,
    backgroundColor: "#E8E2FA",
    alignItems: "center",
    justifyContent: "center",
  },
  photoBadge: {
    position: "absolute",
    right: -2,
    bottom: 11,
    width: 35,
    height: 35,
    borderRadius: 18,
    backgroundColor: colors.primary,
    borderWidth: 4,
    borderColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  photoPreview: {
    width: 98,
    height: 98,
    borderRadius: 49,
  },
  photoPrompt: {
    marginTop: 10,
    color: "#687582",
    fontSize: 15,
    fontWeight: "700",
    lineHeight: 20,
  },
  fieldLabel: {
    marginBottom: 8,
    color: "#56646F",
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 1.2,
    lineHeight: 24,
  },
  textInput: {
    minHeight: 50,
    marginBottom: 20,
    paddingHorizontal: 15,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "#BCECF2",
    backgroundColor: "#FFFFFF",
    color: colors.foreground,
    fontSize: 16,
    fontWeight: "600",
    lineHeight: 21,
  },
  relationshipPills: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 20,
  },
  relationshipPill: {
    minHeight: 42,
    paddingHorizontal: 15,
    borderRadius: 21,
    borderWidth: 1.5,
    borderColor: "#CBEAF0",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  relationshipPillActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  relationshipPillText: {
    color: colors.foreground,
    fontSize: 15,
    fontWeight: "800",
    lineHeight: 20,
  },
  relationshipPillTextActive: {
    color: "#FFFFFF",
  },
  fieldHint: {
    marginTop: -12,
    marginBottom: 20,
    color: "#6B7782",
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 17,
  },
  notesInput: {
    minHeight: 96,
    paddingTop: 13,
    lineHeight: 21,
  },
  fastingStreakBadge: {
    position: 'absolute',
    right: -8,
    bottom: 8,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.background,
    backgroundColor: '#FF6B35',
    flexDirection: 'row',
    gap: 2,
  },
  storyFastingStreakBadge: {
    right: 0,
    bottom: -6,
  },
  fastingStatusBubble: {
    position: 'absolute',
    top: -20,
    left: -20,
    maxWidth: 160,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    zIndex: 10,
  },
  speechBubble: {
    position: 'absolute',
    top: -50,
    left: -20,
    maxWidth: 160,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    zIndex: 10,
  },
  speechBubbleText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },
  speechBubblePointer: {
    position: 'absolute',
    bottom: -8,
    left: 16,
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  });
}
