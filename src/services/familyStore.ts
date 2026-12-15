import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../firebase";
import { handleFirestoreError, OperationType } from "../lib/firestoreErrors";
import type { CuratedVideoReel, DailyHabits, FamilyProfile, StoryItem } from "../types/story";
import { createEmptyHabits, DEFAULT_FAMILY_PROFILE, getTodayDateKey } from "../data/seedContent";

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
  if (cleaned && SAFE_ID_REGEX.test(cleaned)) return cleaned;
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (YOUTUBE_ID_REGEX.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return id && YOUTUBE_ID_REGEX.test(id) ? id : null;
    }
    if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
      const vParam = url.searchParams.get("v");
      if (vParam && YOUTUBE_ID_REGEX.test(vParam)) return vParam;
      const parts = url.pathname.split("/").filter(Boolean);
      if ((parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live") && parts[1]) {
        return YOUTUBE_ID_REGEX.test(parts[1]) ? parts[1] : null;
      }
    }
  } catch {
    // Not a valid URL
  }
  return null;
}

export async function loadOrCreateFamilyProfile(uid: string): Promise<FamilyProfile> {
  const path = `families/${uid}`;
  const ref = doc(db, "families", uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        childName: typeof data.childName === "string" ? data.childName : DEFAULT_FAMILY_PROFILE.childName,
        childAge: typeof data.childAge === "number" ? data.childAge : DEFAULT_FAMILY_PROFILE.childAge,
        interests: Array.isArray(data.interests) ? data.interests.slice(0, 8) : DEFAULT_FAMILY_PROFILE.interests,
        bedtimeGoal: typeof data.bedtimeGoal === "string" ? data.bedtimeGoal : DEFAULT_FAMILY_PROFILE.bedtimeGoal,
        preferredVoice:
          data.preferredVoice === "Puck" || data.preferredVoice === "Fenrir" || data.preferredVoice === "Zephyr"
            ? data.preferredVoice
            : "Kore",
        starsEarned: typeof data.starsEarned === "number" ? data.starsEarned : 0,
        streakDays: typeof data.streakDays === "number" ? data.streakDays : 1,
        lastActiveDate: typeof data.lastActiveDate === "string" ? data.lastActiveDate : getTodayDateKey(),
      };
    }

    const initialPayload = {
      ownerId: uid,
      childName: DEFAULT_FAMILY_PROFILE.childName,
      childAge: DEFAULT_FAMILY_PROFILE.childAge,
      interests: DEFAULT_FAMILY_PROFILE.interests.slice(0, 8),
      bedtimeGoal: DEFAULT_FAMILY_PROFILE.bedtimeGoal,
      preferredVoice: DEFAULT_FAMILY_PROFILE.preferredVoice,
      starsEarned: 0,
      streakDays: 1,
      lastActiveDate: getTodayDateKey(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, initialPayload);
    return {
      childName: initialPayload.childName,
      childAge: initialPayload.childAge,
      interests: initialPayload.interests,
      bedtimeGoal: initialPayload.bedtimeGoal,
      preferredVoice: initialPayload.preferredVoice,
      starsEarned: initialPayload.starsEarned,
      streakDays: initialPayload.streakDays,
      lastActiveDate: initialPayload.lastActiveDate,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateFamilyPreferences(
  uid: string,
  updates: Pick<FamilyProfile, "childName" | "childAge" | "interests" | "bedtimeGoal" | "preferredVoice">
): Promise<void> {
  const path = `families/${uid}`;
  const ref = doc(db, "families", uid);
  try {
    await updateDoc(ref, {
      childName: updates.childName.trim().slice(0, 40) || "Aarav",
      childAge: Math.min(14, Math.max(2, Math.round(updates.childAge))),
      interests: updates.interests.map((i) => i.trim().slice(0, 40)).filter(Boolean).slice(0, 8),
      bedtimeGoal: updates.bedtimeGoal.trim().slice(0, 20) || "9:00 PM",
      preferredVoice: updates.preferredVoice,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateFamilyStarsAndStreak(
  uid: string,
  starsEarned: number,
  streakDays: number,
  lastActiveDate: string
): Promise<void> {
  const path = `families/${uid}`;
  const ref = doc(db, "families", uid);
  try {
    await updateDoc(ref, {
      starsEarned: Math.min(100000, Math.max(0, Math.round(starsEarned))),
      streakDays: Math.min(3650, Math.max(0, Math.round(streakDays))),
      lastActiveDate: lastActiveDate.slice(0, 20),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadCustomStories(uid: string): Promise<StoryItem[]> {
  const path = `families/${uid}/stories`;
  try {
    const q = query(collection(db, "families", uid, "stories"), where("ownerId", "==", uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title ?? ""),
        subtitle: String(data.subtitle ?? ""),
        habitFocus: String(data.habitFocus ?? ""),
        interest: String(data.interest ?? ""),
        moralSummary: String(data.moralSummary ?? ""),
        rhythmTempo: data.rhythmTempo === "upbeat" || data.rhythmTempo === "calm" ? data.rhythmTempo : "bouncy",
        artworkKey: String(data.artworkKey ?? "red_thar_patience"),
        bedtimePledge: String(data.bedtimePledge ?? ""),
        scenes: Array.isArray(data.scenes) ? data.scenes : [],
        smartWords: Array.isArray(data.smartWords) ? data.smartWords : [],
        choiceMission: data.choiceMission ?? { question: "", options: [] },
        isFavorite: Boolean(data.isFavorite),
        completedCount: typeof data.completedCount === "number" ? data.completedCount : 0,
        isCustom: true,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCustomStory(uid: string, story: Omit<StoryItem, "id">): Promise<StoryItem> {
  const storyId = sanitizeId(`story_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const path = `families/${uid}/stories/${storyId}`;
  const ref = doc(db, "families", uid, "stories", storyId);
  try {
    const payload = {
      ownerId: uid,
      title: story.title.trim().slice(0, 120) || "Bedtime Story",
      subtitle: story.subtitle.trim().slice(0, 200) || "A bedtime tale",
      habitFocus: story.habitFocus.trim().slice(0, 80) || "Good Habits",
      interest: story.interest.trim().slice(0, 80) || "Cars",
      moralSummary: story.moralSummary.trim().slice(0, 300) || "Kindness and curiosity win.",
      rhythmTempo: story.rhythmTempo,
      artworkKey: sanitizeId(story.artworkKey).slice(0, 60),
      bedtimePledge: story.bedtimePledge.trim().slice(0, 240) || "Goodnight!",
      scenes: story.scenes.slice(0, 6),
      smartWords: story.smartWords.slice(0, 8),
      choiceMission: story.choiceMission,
      isFavorite: Boolean(story.isFavorite),
      completedCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return {
      ...story,
      id: storyId,
      isCustom: true,
      completedCount: 0,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCustomStory(uid: string, storyId: string): Promise<void> {
  const path = `families/${uid}/stories/${storyId}`;
  try {
    await deleteDoc(doc(db, "families", uid, "stories", storyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadTodayHabits(uid: string, dateKey = getTodayDateKey()): Promise<DailyHabits> {
  const path = `families/${uid}/habitLogs/${dateKey}`;
  try {
    const snap = await getDoc(doc(db, "families", uid, "habitLogs", dateKey));
    if (!snap.exists()) return createEmptyHabits(dateKey);
    const d = snap.data();
    return {
      dateKey,
      brushedTeeth: Boolean(d.brushedTeeth),
      packedBag: Boolean(d.packedBag),
      putAwayToys: Boolean(d.putAwayToys),
      spokePolitely: Boolean(d.spokePolitely),
      bedtimeStoryDone: Boolean(d.bedtimeStoryDone),
      starsAwarded: typeof d.starsAwarded === "number" ? d.starsAwarded : 0,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveDailyHabits(uid: string, habits: DailyHabits): Promise<void> {
  const dateKey = habits.dateKey;
  const path = `families/${uid}/habitLogs/${dateKey}`;
  const ref = doc(db, "families", uid, "habitLogs", dateKey);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        brushedTeeth: habits.brushedTeeth,
        packedBag: habits.packedBag,
        putAwayToys: habits.putAwayToys,
        spokePolitely: habits.spokePolitely,
        bedtimeStoryDone: habits.bedtimeStoryDone,
        starsAwarded: Math.min(50, Math.max(0, Math.round(habits.starsAwarded))),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        dateKey,
        brushedTeeth: habits.brushedTeeth,
        packedBag: habits.packedBag,
        putAwayToys: habits.putAwayToys,
        spokePolitely: habits.spokePolitely,
        bedtimeStoryDone: habits.bedtimeStoryDone,
        starsAwarded: Math.min(50, Math.max(0, Math.round(habits.starsAwarded))),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadCuratedReels(uid: string): Promise<CuratedVideoReel[]> {
  const path = `families/${uid}/curatedReels`;
  try {
    const q = query(collection(db, "families", uid, "curatedReels"), where("ownerId", "==", uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title ?? ""),
        youtubeId: String(data.youtubeId ?? ""),
        category: String(data.category ?? "Learning"),
        learningGoal: String(data.learningGoal ?? ""),
        talkPrompt: String(data.talkPrompt ?? ""),
        durationLabel: String(data.durationLabel ?? "2 min"),
        isCustom: true,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCuratedReel(
  uid: string,
  reel: Omit<CuratedVideoReel, "id" | "isCustom">
): Promise<CuratedVideoReel> {
  const reelId = sanitizeId(`reel_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const path = `families/${uid}/curatedReels/${reelId}`;
  const ref = doc(db, "families", uid, "curatedReels", reelId);
  try {
    const payload = {
      ownerId: uid,
      title: reel.title.trim().slice(0, 120),
      youtubeId: reel.youtubeId.trim().slice(0, 11),
      category: reel.category.trim().slice(0, 40) || "Learning",
      learningGoal: reel.learningGoal.trim().slice(0, 200),
      talkPrompt: reel.talkPrompt.trim().slice(0, 240),
      durationLabel: reel.durationLabel.trim().slice(0, 20) || "2 min",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return {
      ...payload,
      id: reelId,
      isCustom: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCuratedReel(uid: string, reelId: string): Promise<void> {
  const path = `families/${uid}/curatedReels/${reelId}`;
  try {
    await deleteDoc(doc(db, "families", uid, "curatedReels", reelId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
