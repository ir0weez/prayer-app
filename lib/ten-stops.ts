// ─── Ten Stops registry (v501) ──────────────────────────────────────────────
// One entry per book: a spoken tour of the whole book in ten stops,
// made by NotebookLM from Jonathan's own commentary notes — the
// stops are the places his highlighter kept returning to. His
// design, in his words: "Love it. Let's do it." — the tour does NOT
// ship inside the app. Each book's audio is hosted (the
// ten-stops-library release), the book page offers it as a
// download-on-demand (lib/ten-stops-download.ts), and the phone
// keeps only the books he has actually pulled down; deleting one
// frees the space and the download simply comes back. The masters
// live outside the repo entirely — this registry carries only the
// facts a download needs: where it is, how big it is, how long.
//
// Length (his ruling, Nov 11): the app cut targets ~15–20 minutes
// a book. Hebrews' 18:30 middle cut is that cut — the 52-minute
// Full Tour stays a library master, not an app download.

import { formatClock, type Devotional, type DevotionalMovement } from './devotionals';
import { tenStopsTranscript } from './ten-stops-transcripts';

export interface TenStops {
  book: string;
  /** The tour's spoken title — the player page's and pill's headline. */
  title: string;
  /** The shown duration, in seconds (18:30 for Hebrews). */
  durationSec: number;
  /** The hosted file's exact size — a download counts as arrived
   * only when the file on disk matches this, byte for byte. */
  sizeBytes: number;
  /** The public download URL (the ten-stops-library release). */
  url: string;
  /** The file's name, on the host and in the app's ten-stops/ folder. */
  fileName: string;
  /** The tour's ten stops as player guideposts (v506): his titles
   * and passages, each with the second it begins in the audio —
   * real only where a timed source (a transcript of the tour
   * itself) produced them. */
  movements: DevotionalMovement[];
}

const REGISTRY: TenStops[] = [
  {
    book: 'Hebrews',
    title: 'Ten Stops in Hebrews',
    // The shown duration: 18:30 = 1110s. The file itself probes at
    // 1110.7s; the registry carries the displayed 1110 so every
    // surface says 18:30, and the player reports the real duration
    // once the file loads, as it does for chapter devotionals.
    durationSec: 1110,
    sizeBytes: 5854696,
    url: 'https://github.com/ir0weez/prayer-app/releases/download/ten-stops-library/hebrews-ten-stops.m4a',
    fileName: 'hebrews-ten-stops.m4a',
    // The ten stops (v506), from the tour's own transcript (local
    // faster-whisper run over the 18:30 app cut, 2026-11-11):
    // each startSec is the moment that stop is ANNOUNCED by name
    // in the audio, verified stop-by-stop in order against the
    // transcript text. Titles and passages are Jonathan's, from
    // his Ten Stops skeleton — nothing here is derived or guessed.
    movements: [
      { title: 'Lower Than Angels', passage: 'Hebrews 2:5-8', startSec: 109.3 },
      { title: 'Grace For Sin', passage: 'Hebrews 4:14-16', startSec: 206.2 },
      { title: 'Growing In Wisdom', passage: 'Hebrews 5:11-14', startSec: 312.0 },
      { title: 'Growing In Faith', passage: 'Hebrews 6:1-8', startSec: 401.9 },
      { title: 'Old Vs. New', passage: 'Hebrews 8:8-9', startSec: 496.0 },
      { title: 'Power In the Blood', passage: 'Hebrews 9:15-22', startSec: 605.8 },
      { title: 'Hold Fast to Jesus', passage: 'Hebrews 10:23', startSec: 690.3 },
      { title: 'Proven By Faith', passage: 'Hebrews 11:3-12', startSec: 776.3 },
      { title: 'Give Peace', passage: 'Hebrews 12:14-17', startSec: 862.9 },
      { title: 'Focus on Love', passage: 'Hebrews 13:1-7', startSec: 959.3 },
    ],
  },
  {
    book: 'Genesis',
    title: 'Ten Stops in Genesis',
    // The shown duration: 22:45 = 1365s. The file itself probes
    // at 1365.7s; the registry carries 1365 so every surface
    // says 22:45 (NotebookLM's own shown length for the tour),
    // as Hebrews carries its shown 1110.
    durationSec: 1365,
    sizeBytes: 7199654,
    url: 'https://github.com/ir0weez/prayer-app/releases/download/ten-stops-library/genesis-ten-stops.m4a',
    fileName: 'genesis-ten-stops.m4a',
    // The ten stops (v508), from the tour's own transcript (local
    // faster-whisper run over the phone copy, 2026-11-11): each
    // startSec is the moment that stop is ANNOUNCED in the audio,
    // verified stop-by-stop in order. The stops are the list
    // Jonathan locked from the daily check-in sessions' verdicts
    // on his best writing — his titles, his passages.
    movements: [
      { title: 'The Family of Seth', passage: 'Genesis 5:6-32', startSec: 88.9 },
      { title: 'The Purpose of Grace', passage: 'Genesis 6:8-22', startSec: 231.5 },
      { title: "God's Covenant With Noah", passage: 'Genesis 9:1-17', startSec: 377.6 },
      { title: 'God Makes Abraham', passage: 'Genesis 17:1-8', startSec: 525.3 },
      { title: 'The Lord Provides Himself', passage: 'Genesis 22:3-14', startSec: 632.7 },
      { title: 'A Split in Family Values', passage: 'Genesis 25:24-28', startSec: 759.3 },
      { title: 'Israel Is Born', passage: 'Genesis 32:22-32', startSec: 875.5 },
      { title: 'The Favorite Child', passage: 'Genesis 37:1-4', startSec: 1005.3 },
      { title: 'Joseph Reveals Himself', passage: 'Genesis 45:1-15', startSec: 1098.2 },
      { title: 'God Meant It For Good', passage: 'Genesis 50:15-21', startSec: 1188.5 },
    ],
  },
  {
    book: 'Deuteronomy',
    title: 'Ten Stops in Deuteronomy',
    // The shown duration: 20:11 = 1211s. The file itself probes
    // at 1211.5s; the registry carries 1211 so every surface
    // says 20:11 (NotebookLM's own shown length), as above.
    durationSec: 1211,
    sizeBytes: 6394966,
    url: 'https://github.com/ir0weez/prayer-app/releases/download/ten-stops-library/deuteronomy-ten-stops.m4a',
    fileName: 'deuteronomy-ten-stops.m4a',
    // The ten stops (v508), from the tour's own transcript (local
    // faster-whisper run over the phone copy, 2026-11-11): each
    // startSec is the announcement moment, verified in order.
    // The stops are Jonathan's session-verdict list, approved
    // 2026-11-11, with the two steering calls he delegated
    // verified in the audio (Stop 7 carries no busy-work
    // provision framing; Stop 5 centres on God's presence).
    movements: [
      { title: "Israel's Refusal to Enter the Land", passage: 'Deuteronomy 1:19-33', startSec: 103.0 },
      { title: 'Turning Away Is Easy', passage: 'Deuteronomy 4:9-14', startSec: 292.2 },
      { title: 'The Great Commandment', passage: 'Deuteronomy 6:1-9', startSec: 477.3 },
      { title: "A Reminder About God's Leadership", passage: 'Deuteronomy 11:1-7', startSec: 608.7 },
      { title: 'One Place of Worship', passage: 'Deuteronomy 12:2-14', startSec: 723.1 },
      { title: 'God Provides', passage: 'Deuteronomy 16:9-12', startSec: 809.0 },
      { title: 'God Provides', passage: 'Deuteronomy 18:6-8', startSec: 905.3 },
      { title: 'Stoning Children', passage: 'Deuteronomy 21:18-21', startSec: 988.0 },
      { title: 'Unto You A God', passage: 'Deuteronomy 29:10-13', startSec: 1067.8 },
      { title: 'A Future Rebuilding', passage: 'Deuteronomy 30:1-10', startSec: 1118.0 },
    ],
  },
  {
    book: 'Joshua',
    title: 'Ten Stops in Joshua',
    // The shown duration: 25:33 = 1533s. The file itself probes
    // at 1533.5s; the registry carries 1533 so every surface
    // says 25:33 (NotebookLM's own shown length), as above.
    durationSec: 1533,
    sizeBytes: 8094054,
    url: 'https://github.com/ir0weez/prayer-app/releases/download/ten-stops-library/joshua-ten-stops.m4a',
    fileName: 'joshua-ten-stops.m4a',
    // The ten stops (v511), from the tour's own transcript (local
    // faster-whisper run over the phone copy, 2026-11-12): each
    // startSec is the announcement moment, verified in order.
    // The stops are Jonathan's session-verdict list, approved
    // 2026-11-12 — no steering calls were needed (none of the
    // ten carries a superseded position).
    movements: [
      { title: 'God Encourages Joshua', passage: 'Joshua 1:1-9', startSec: 119.9 },
      { title: 'Spies Sent', passage: 'Joshua 2:1-7', startSec: 270.0 },
      { title: 'A Time of Rest', passage: 'Joshua 5:2-9', startSec: 427.9 },
      { title: 'The Hurtful End', passage: 'Joshua 7:22-26', startSec: 565.6 },
      { title: 'Tricking Ai', passage: 'Joshua 8:3-9', startSec: 710.3 },
      { title: 'The Miracles of God', passage: 'Joshua 10:12-14', startSec: 824.4 },
      { title: 'Outside the Land', passage: 'Joshua 12:1-6', startSec: 950.7 },
      { title: 'A Promise Kept', passage: 'Joshua 14:13-15', startSec: 1075.2 },
      { title: "Land's Still Missing Inheritance", passage: 'Joshua 18:1-7', startSec: 1204.4 },
      { title: 'The Accusation', passage: 'Joshua 22:13-20', startSec: 1304.7 },
    ],
  },
  {
    book: 'Ruth',
    title: 'Ten Stops in Ruth',
    // The shown duration: 22:03 = 1323s. The file itself probes
    // at 1323.2s; the registry carries 1323 so every surface
    // says 22:03, as above.
    durationSec: 1323,
    sizeBytes: 6992442,
    url: 'https://github.com/ir0weez/prayer-app/releases/download/ten-stops-library/ruth-ten-stops.m4a',
    fileName: 'ruth-ten-stops.m4a',
    // The ten stops (v516), from the tour's own transcript (local
    // faster-whisper run over the phone copy, 2026-11-12): each
    // startSec is the announcement moment, verified in order.
    // The stops are Jonathan's session-verdict list, approved
    // 2026-11-12 — all ten earned their seats on session
    // singling-out, no fill picks needed. One steering call was
    // made in the generation prompt (the Ruth 2 gleaning material
    // centred on its grace-first heart) and named to him; his
    // notes themselves went in whole and unedited.
    movements: [
      { title: 'Naomi Widowed', passage: 'Ruth 1:1-5', startSec: 98.0 },
      { title: "Ruth's Loyalty", passage: 'Ruth 1:6-18', startSec: 285.2 },
      { title: 'Naomi and Ruth Return', passage: 'Ruth 1:19-22', startSec: 415.5 },
      { title: 'Ruth Meets Boaz', passage: 'Ruth 2:1-7', startSec: 487.1 },
      { title: 'Ruth Meets Boaz', passage: 'Ruth 2:8-13', startSec: 573.8 },
      { title: 'Ruth Meets Boaz', passage: 'Ruth 2:14-17', startSec: 647.6 },
      { title: 'The Threshing Floor', passage: 'Ruth 3:1-5', startSec: 767.3 },
      { title: 'The Threshing Floor', passage: 'Ruth 3:7-11', startSec: 852.3 },
      { title: 'The Heart and Home of Boaz', passage: 'Ruth 4:1-4', startSec: 993.1 },
      { title: 'The Heart and Home of Boaz', passage: 'Ruth 4:5-10', startSec: 1063.2 },
    ],
  },
  {
    book: '1 Samuel',
    title: 'Ten Stops in 1 Samuel',
    // The shown duration: 14:13 = 853s. The file itself probes
    // at 853.8s; the registry carries 853 so every surface
    // says 14:13, as above.
    durationSec: 853,
    sizeBytes: 4726980,
    url: 'https://github.com/ir0weez/prayer-app/releases/download/ten-stops-library/1samuel-ten-stops.m4a',
    fileName: '1samuel-ten-stops.m4a',
    // The ten stops (v518), from the tour's own transcript (local
    // faster-whisper run over the phone copy, 2026-11-12): each
    // startSec is the announcement moment, verified in order.
    // The stops are Jonathan's session-verdict list, approved
    // 2026-11-12 — all ten earned their seats on session
    // singling-out, no fill picks needed. One steering call was
    // made in the generation prompt (1 Samuel 3 centred on the
    // call to salvation, not to service) and named to him; his
    // notes themselves went in whole and unedited.
    movements: [
      { title: "Hannah's Prayer", passage: '1 Samuel 1:1-18', startSec: 102.2 },
      { title: "Eli's Evil Sons", passage: '1 Samuel 2:12-17', startSec: 181.3 },
      { title: 'The Call of Samuel', passage: '1 Samuel 3:1-21', startSec: 248.0 },
      { title: 'The Ark Captured', passage: '1 Samuel 4:1-11', startSec: 332.8 },
      { title: "Saul's Schedule", passage: '1 Samuel 10:1-8', startSec: 401.7 },
      { title: 'The Choice Between Seeking and Forsaking', passage: '1 Samuel 12:19-25', startSec: 477.8 },
      { title: 'Saul Pleads With Samuel', passage: '1 Samuel 15:24-31', startSec: 534.9 },
      { title: 'David Asks to Fight', passage: '1 Samuel 17:31-40', startSec: 588.6 },
      { title: 'David Requests Peace', passage: '1 Samuel 24:8-15', startSec: 652.9 },
      { title: 'Facing the Philistines', passage: '1 Samuel 28:3-6', startSec: 716.1 },
    ],
  },
  {
    book: '2 Samuel',
    title: 'Ten Stops in 2 Samuel',
    // The shown duration: 14:53 = 893s. The file itself probes
    // at 893.9s; the registry carries 893 so every surface
    // says 14:53, as above.
    durationSec: 893,
    sizeBytes: 4952875,
    url: 'https://github.com/ir0weez/prayer-app/releases/download/ten-stops-library/2samuel-ten-stops.m4a',
    fileName: '2samuel-ten-stops.m4a',
    // The ten stops (v518), from the tour's own transcript (local
    // faster-whisper run over the phone copy, 2026-11-12): each
    // startSec is the announcement moment, verified in order.
    // The stops are Jonathan's session-verdict list, approved
    // 2026-11-12 — every chapter of the book earned a session
    // singling-out, so the ten stand on merit with reserves to
    // spare. No steering calls were needed (none of the ten
    // carries a superseded position).
    movements: [
      { title: 'Weeping Over the Lost', passage: '2 Samuel 1:11-16', startSec: 99.7 },
      { title: 'A Second Battle', passage: '2 Samuel 5:22-25', startSec: 222.4 },
      { title: 'A Proper Worship', passage: '2 Samuel 6:20-23', startSec: 312.1 },
      { title: "David's Prayer", passage: '2 Samuel 7:18-29', startSec: 390.3 },
      { title: 'Accepted Instantly', passage: '2 Samuel 9:9-13', startSec: 450.1 },
      { title: "The Child's Death", passage: '2 Samuel 12:16-23', startSec: 529.0 },
      { title: 'Absalom Is Angry', passage: '2 Samuel 13:20-22', startSec: 597.9 },
      { title: 'Absalom and Hushai', passage: '2 Samuel 16:15-19', startSec: 651.9 },
      { title: 'Shimei Forgiven', passage: '2 Samuel 19:21-23', startSec: 717.3 },
      { title: 'A Worthy Sacrifice', passage: '2 Samuel 24:18-25', startSec: 776.6 },
    ],
  },
  {
    book: '1 Kings',
    title: 'Ten Stops in 1 Kings',
    // The shown duration: 21:29 = 1289s. The file itself probes
    // at 1289.7s; the registry carries 1289 so every surface
    // says 21:29 (NotebookLM's own shown length for the tour),
    // as above.
    durationSec: 1289,
    sizeBytes: 6808339,
    url: 'https://github.com/ir0weez/prayer-app/releases/download/ten-stops-library/1kings-ten-stops.m4a',
    fileName: '1kings-ten-stops.m4a',
    // The ten stops (v555), from the tour's own transcript (local
    // faster-whisper run over the phone copy, 2026-11-22): each
    // startSec is the announcement moment, verified in order.
    // The stops are Jonathan's session-verdict list, locked by
    // him 2026-11-22 — all ten earned their seats on session
    // singling-out, no fill picks needed. Two steering calls were
    // made in the generation prompt and named to him (Stop 7
    // centred provision as God's gift, not a wage for
    // faithfulness; Stop 8 kept the church as the people — a
    // hospital for spirits — not a building), both verified in
    // the audio; his notes themselves went in whole and
    // unedited.
    movements: [
      { title: "David's Death", passage: '1 Kings 2:10-12', startSec: 112.2 },
      { title: 'A Long Time Coming', passage: '1 Kings 6:1', startSec: 205.2 },
      { title: 'Forgive', passage: '1 Kings 8:27-30', startSec: 337.7 },
      { title: 'Bad Leadership', passage: '1 Kings 12:6-11', startSec: 437.2 },
      { title: 'Back to Sin', passage: '1 Kings 13:33-34', startSec: 566.8 },
      { title: 'War Continues', passage: '1 Kings 15:1-6', startSec: 636.3 },
      { title: 'Refined Faith', passage: '1 Kings 17:8-16', startSec: 768.9 },
      { title: "Elijah and Ahab's Meeting", passage: '1 Kings 18:16-19', startSec: 857.2 },
      { title: 'A Little Comfort', passage: '1 Kings 19:4-8', startSec: 994.4 },
      { title: 'False Victory', passage: '1 Kings 22:5-12', startSec: 1096.3 },
    ],
  },
  {
    book: '2 Kings',
    title: 'Ten Stops in 2 Kings',
    // The shown duration: 25:33 = 1533s. The file itself probes
    // at 1533.9s; the registry carries 1533 so every surface
    // says 25:33 (NotebookLM's own shown length for the tour),
    // as above. The tour stands 33 seconds past the ~25-minute
    // rich-book ceiling — the same overage as Joshua; nothing
    // was trimmed, and it stands as generated.
    durationSec: 1533,
    sizeBytes: 8101694,
    url: 'https://github.com/ir0weez/prayer-app/releases/download/ten-stops-library/2kings-ten-stops.m4a',
    fileName: '2kings-ten-stops.m4a',
    // The ten stops (v557), from the tour's own transcript (local
    // faster-whisper run over the phone copy, 2026-11-23): each
    // startSec is the announcement moment, verified in order.
    // The stops are Jonathan's session-verdict list, locked by
    // him 2026-11-23 — all ten earned their seats on session
    // singling-out, no fill picks needed. No steering calls
    // were needed: the list carries none of his superseded
    // positions, and his notes went in whole and unedited.
    movements: [
      { title: 'A Test of Faith', passage: '2 Kings 2:1-8', startSec: 95.0 },
      { title: 'Fill The Pots', passage: '2 Kings 4:1-7', startSec: 216.7 },
      { title: 'A Gift For Ministry', passage: '2 Kings 5:15-19', startSec: 354.2 },
      { title: 'Open Eyes', passage: '2 Kings 6:14-19', startSec: 524.5 },
      { title: 'Just As God Said', passage: '2 Kings 7:16-20', startSec: 738.7 },
      { title: "The North's Defeat", passage: '2 Kings 13:1-9', startSec: 844.2 },
      { title: 'A Reminder We Miss', passage: '2 Kings 17:34-41', startSec: 1015.1 },
      { title: "Hezekiah's Prayer", passage: '2 Kings 19:14-19', startSec: 1121.7 },
      { title: 'The Law of God', passage: '2 Kings 22:8-13', startSec: 1227.1 },
      { title: 'A Man Named Evil', passage: '2 Kings 25:27-30', startSec: 1354.1 },
    ],
  },
  {
    book: 'Proverbs',
    title: 'Ten Stops in Proverbs',
    // The shown duration: 16:06 = 966s. The file itself probes
    // at 966.9s; the registry carries 966 so every surface
    // says 16:06 (NotebookLM's own shown length for the tour),
    // as above. The tour sits inside the 15–20-minute target —
    // no length flag.
    durationSec: 966,
    sizeBytes: 5102994,
    url: 'https://github.com/ir0weez/prayer-app/releases/download/ten-stops-library/proverbs-ten-stops.m4a',
    fileName: 'proverbs-ten-stops.m4a',
    // The ten stops (v560), from the tour's own transcript
    // (local faster-whisper run over the phone copy,
    // 2026-12-01): each startSec is the announcement moment,
    // verified in order. The stops are Jonathan's
    // session-verdict list, locked by him 2026-12-01 — all
    // ten earned their seats on session singling-out, no
    // fill picks needed. No steering calls were needed: the
    // list carries none of his superseded positions, and his
    // notes went in whole and unedited — and the one watch
    // item, Prov 3:9-10's firstfruits section, was bound
    // nowhere in the assembly and appears nowhere in the
    // tour.
    movements: [
      { title: "Listen to God's Law", passage: 'Proverbs 3:1-8', startSec: 78.8 },
      { title: 'Compared Wisdom', passage: 'Proverbs 4:20-27', startSec: 207.4 },
      { title: 'Seven Things God Hates', passage: 'Proverbs 6:16-23', startSec: 321.5 },
      { title: 'Speak the Truth', passage: 'Proverbs 13:16-25', startSec: 410.9 },
      { title: 'Good Words, Bad Decisions', passage: 'Proverbs 15:19-23', startSec: 502.8 },
      { title: 'Friends or Fighters', passage: 'Proverbs 17:17-21', startSec: 571.0 },
      { title: "Falling Isn't Funny", passage: 'Proverbs 24:15-20', startSec: 617.1 },
      { title: 'Pouring Out & In', passage: 'Proverbs 27:8-10', startSec: 680.2 },
      { title: 'Who Is Wisdom?', passage: 'Proverbs 30:1-6', startSec: 761.0 },
      { title: 'A Virtuous Woman', passage: 'Proverbs 31:10-31', startSec: 838.6 },
    ],
  },
  {
    book: 'Song of Solomon',
    title: 'Ten Stops in Song of Solomon',
    // The shown duration: 11:43 = 703s. The file itself probes
    // at 703.5s; the registry carries 703 so every surface
    // says 11:43 (NotebookLM's own shown length for the tour),
    // as above. The tour stands under the 15-minute floor —
    // flagged, untrimmed, as generated (the 1 Samuel tour
    // stands under the floor the same way).
    durationSec: 703,
    sizeBytes: 3716267,
    url: 'https://github.com/ir0weez/prayer-app/releases/download/ten-stops-library/song-of-solomon-ten-stops.m4a',
    fileName: 'song-of-solomon-ten-stops.m4a',
    // The ten stops (v563), from the tour's own transcript
    // (local faster-whisper run over the phone copy,
    // 2026-12-02): each startSec is the announcement moment,
    // verified in order. The stops are Jonathan's
    // session-verdict list, locked by him 2026-12-02 — all
    // ten earned their seats on session singling-out, no
    // fill picks needed. No steering calls were needed: the
    // list carries none of his superseded positions, and his
    // notes went in whole and unedited — and the one flagged
    // reserve, Song 8:6-7, was never among the ten and
    // appears nowhere in the tour.
    movements: [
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
    ],
  },
  {
    book: 'Jonah',
    title: 'Ten Stops in Jonah',
    // The shown duration: 23:04 = 1384s. The file itself probes
    // at 1384.6s; the registry carries 1384 so every surface
    // says 23:04 (NotebookLM's own shown length for the tour),
    // as above. The tour stands PAST the 15–20-minute target —
    // long for a four-chapter book — flagged, untrimmed, as
    // generated (the Joshua and 2 Kings tours stand over the
    // ceiling the same way).
    durationSec: 1384,
    sizeBytes: 7303169,
    url: 'https://github.com/ir0weez/prayer-app/releases/download/ten-stops-library/jonah-ten-stops.m4a',
    fileName: 'jonah-ten-stops.m4a',
    // The ten stops (v566), from the tour's own transcript
    // (local faster-whisper run over the phone copy,
    // 2026-12-04): each startSec is the announcement moment,
    // verified in order. The stops are Jonathan's
    // session-verdict list, locked by him 2026-12-03 WITH the
    // swap he picked at lock time — Jonah 3:10 stands as its
    // own Stop 8 and the 4:6-8 seat folded into Stop 10 as
    // its companion — so no stop in the locked tour is a
    // fill. One steering call WAS made, his own pick
    // (2026-12-03: steer the generated wording): at Stop 7
    // the flagged 3:5-9 line is framed by his own resolution,
    // quoted in the audio — "I don't believe a person must
    // repent to receive salvation. Don't get it twisted" —
    // and the transcript verifies the landing. His notes
    // themselves went in whole and unedited.
    movements: [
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
    ],
  },
  {
    book: 'Ecclesiastes',
    title: 'Ten Stops in Ecclesiastes',
    // The shown duration: 20:48 = 1248s. The file itself probes
    // at 1248.1s; the registry carries 1248 so every surface
    // says 20:48 (NotebookLM's own shown length for the tour),
    // as above. The tour stands just PAST the 15–20-minute
    // target — flagged, untrimmed, as generated (the Jonah,
    // Joshua and 2 Kings tours stand over the target the
    // same way).
    durationSec: 1248,
    sizeBytes: 6583668,
    url: 'https://github.com/ir0weez/prayer-app/releases/download/ten-stops-library/ecclesiastes-ten-stops.m4a',
    fileName: 'ecclesiastes-ten-stops.m4a',
    // The ten stops (v567), from the tour's own transcript
    // (local faster-whisper run over the phone copy,
    // 2026-12-07): each startSec is the announcement moment,
    // verified in order. The stops are Jonathan's
    // session-verdict list, locked by him 2026-12-07 — all
    // ten earned their seats on session singling-out, no
    // fill picks needed. One steering call WAS made, his own
    // pick (2026-12-07: steer the generated wording): at
    // Stop 6 the flagged Rhett and Link passage is framed by
    // his settled view — trust rests on what is proven over
    // time, and no one's heart can be pronounced settled from
    // the outside — with his own sorrow for them quoted in
    // the audio ("I do have a certain degree of sorrow for
    // them though. It's not all judgment"); their interior
    // state is nowhere pronounced settled fact, and the
    // transcript verifies the landing. His notes themselves
    // went in whole and unedited.
    movements: [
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
    ],
  },
];

/** Every Ten Stops tour the app knows about (a copy — callers
 * cannot mutate the registry). */
export function tenStopsRegistry(): TenStops[] {
  return REGISTRY.map((e) => ({ ...e }));
}

/** The tour for a book, or null — the book page renders its Ten
 * Stops entry only where this returns an entry, so a book with no
 * tour shows nothing at all: no dead door, no placeholder. */
export function getTenStops(book: string): TenStops | null {
  return REGISTRY.find((e) => e.book === book) ?? null;
}

/** "{duration} · a tour of the book in ten stops" — the book-page
 * entry's subline, from the registry's own numbers only. */
export function tenStopsSubline(entry: TenStops): string {
  return `${formatClock(entry.durationSec)} · a tour of the book in ten stops`;
}

/** "5.6 MB" — the download's size in the units a phone shows
 * (1024-based, one decimal). */
export function formatTenStopsSize(sizeBytes: number): string {
  return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * The tour as a devotional-player session: a BOOK-level Devotional
 * (lib/devotionals' bookLevel) — the book's name where a chapter
 * numeral would sit, no verse facts, no follow-along paragraphs
 * (the player shows none, exactly as it does for the chapter
 * narrations). The tour DOES carry guideposts (v506): the ten
 * stops ride through as movements, so the player's guideposts
 * panel lists them and a tap seeks to the stop's first second.
 * v508: it also carries its transcript (lib/ten-stops-
 * transcripts.ts) — the tour's own words at segment level, for
 * the player's TRANSCRIPT follow-along. chapter is 0, the
 * deliberate non-chapter marker; the session's
 * identity still keys on book + chapter, so a tour and a chapter
 * of the same book can never be mistaken for each other.
 */
export function tenStopsAsDevotional(entry: TenStops): Devotional {
  const transcript = tenStopsTranscript(entry.book);
  return {
    book: entry.book,
    chapter: 0,
    title: entry.title,
    audioFile: entry.fileName,
    sizeBytes: entry.sizeBytes,
    durationSec: entry.durationSec,
    paragraphs: [],
    bookLevel: true,
    movements: entry.movements.map((m) => ({ ...m })),
    ...(transcript ? { transcriptSegments: transcript } : {}),
  };
}
