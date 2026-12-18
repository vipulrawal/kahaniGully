import { useCallback, useEffect, useMemo, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth";
import { BookOpen, Film, Moon, ShieldCheck, Sparkles, Star, Sun, Trophy, Volume2 } from "lucide-react";
import { motion } from "motion/react";
import { CelebrationOverlay, type CelebrationEvent } from "./components/CelebrationOverlay";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { OfflineIndicator } from "./components/OfflineIndicator";
import { ParentHubView } from "./components/ParentHubView";
import { PWAInstallButton } from "./components/PWAInstallButton";
import { ReadAlongView } from "./components/ReadAlongView";
import { ReelsFeedView } from "./components/ReelsFeedView";
import { StoryStudioView } from "./components/StoryStudioView";
import { TriviaQuizView } from "./components/TriviaQuizView";
import { checkAiOwnerAccess } from "./lib/authHeaders";
import { soundEngine } from "./lib/soundEngine";
import {
  createEmptyHabits,
  DEFAULT_CURATED_REELS,
  DEFAULT_FAMILY_PROFILE,
  FLAGSHIP_STORIES,
  getTodayDateKey,
} from "./data/seedContent";
import { auth, googleProvider } from "./firebase";
import {
  deleteCuratedReel,
  deleteCustomStory,
  loadCuratedReels,
  loadCustomStories,
  loadOrCreateFamilyProfile,
  loadTodayHabits,
  saveCuratedReel,
  saveCustomStory,
  saveDailyHabits,
  updateFamilyPreferences,
  updateFamilyStarsAndStreak,
} from "./services/familyStore";
import type { CuratedVideoReel, DailyHabits, FamilyProfile, StoryItem, VoiceName } from "./types/story";

type TabId = "reels" | "readalong" | "quiz" | "studio" | "parent";

const NAV_TABS: { id: TabId; label: string; mobileLabel: string }[] = [
  { id: "reels", label: "Story Reels", mobileLabel: "Reels" },
  { id: "readalong", label: "Read-Along", mobileLabel: "Read" },
  { id: "quiz", label: "Trivia Quiz", mobileLabel: "Quiz" },
  { id: "studio", label: "Story Studio", mobileLabel: "Create" },
  { id: "parent", label: "Parent Hub", mobileLabel: "Parent" },
];

function KahaniGullyApp() {
  const [activeTab, setActiveTab] = useState<TabId>("reels");
  const [bedtimeMode, setBedtimeMode] = useState(false);

  // Firebase Auth state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [canUseAi, setCanUseAi] = useState(false);

  // Domain state (hydrated from Firestore on login, works seamlessly in guest mode too)
  const [profile, setProfile] = useState<FamilyProfile>(DEFAULT_FAMILY_PROFILE);
  const [habits, setHabits] = useState<DailyHabits>(() => createEmptyHabits());
  const [customStories, setCustomStories] = useState<StoryItem[]>([]);
  const [customReels, setCustomReels] = useState<CuratedVideoReel[]>([]);

  const [activeStoryIndex, setActiveStoryIndex] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<CelebrationEvent | null>(null);

  const triggerCelebration = useCallback(
    (stars: number, title: string, subtitle: string, intensity: "mini" | "grand" = "mini") => {
      const id = Date.now();
      setCelebration({ id, stars, title, subtitle, intensity });
      window.setTimeout(() => {
        setCelebration((prev) => (prev?.id === id ? null : prev));
      }, intensity === "grand" ? 3200 : 2500);
    },
    []
  );

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  // Sync dark class for Bedtime Wind-Down mode
  useEffect(() => {
    document.documentElement.classList.toggle("dark", bedtimeMode);
  }, [bedtimeMode]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Verify server-side whether signed-in user is the allowed AI owner
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setCanUseAi(false);
      return;
    }
    let cancelled = false;
    void checkAiOwnerAccess().then((allowed) => {
      if (!cancelled) setCanUseAi(allowed);
    });
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Load family Firestore data once authenticated
  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;

    const hydrate = async () => {
      try {
        const loadedProfile = await loadOrCreateFamilyProfile(user.uid);
        const [loadedStories, loadedHabits, loadedReels] = await Promise.all([
          loadCustomStories(user.uid),
          loadTodayHabits(user.uid, getTodayDateKey()),
          loadCuratedReels(user.uid),
        ]);
        if (cancelled) return;
        setProfile(loadedProfile);
        setCustomStories(loadedStories);
        setHabits(loadedHabits);
        setCustomReels(loadedReels);
      } catch (err) {
        console.error("Failed to load family cloud data:", err);
        if (!cancelled) {
          setAuthNotice("Signed in, but could not load cloud progress right now.");
        }
      }
    };

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const allStories = useMemo(() => [...customStories, ...FLAGSHIP_STORIES], [customStories]);
  const allCuratedReels = useMemo(() => [...customReels, ...DEFAULT_CURATED_REELS], [customReels]);
  const activeStory = allStories[activeStoryIndex] ?? allStories[0];

  const handleSignIn = async () => {
    setAuthNotice(null);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast("Signed in! Your family stories and habit stars are synced.");
    } catch (err) {
      const code = typeof err === "object" && err && "code" in err ? String((err as { code?: unknown }).code) : "";
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        return;
      }
      if (code === "auth/unauthorized-domain") {
        const host = typeof window !== "undefined" ? window.location.hostname : "this domain";
        setAuthNotice(
          `Google Sign-In is not enabled for "${host}" yet. Add "${host}" under Firebase Console → Authentication → Settings → Authorized domains (takes 10 seconds).`
        );
        return;
      }
      const msg = err instanceof Error ? err.message : "Could not complete sign in.";
      setAuthNotice(msg);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setCustomStories([]);
    setCustomReels([]);
    setProfile(DEFAULT_FAMILY_PROFILE);
    setHabits(createEmptyHabits());
    showToast("Signed out.");
  };

  const awardStars = async (deltaStars: number, markStoryHabitDone = false) => {
    const today = getTodayDateKey();
    const isNewDay = profile.lastActiveDate !== today;
    const nextStars = Math.max(0, profile.starsEarned + deltaStars);
    const nextStreak = isNewDay ? profile.streakDays + 1 : Math.max(1, profile.streakDays);

    setProfile((prev) => ({
      ...prev,
      starsEarned: nextStars,
      streakDays: nextStreak,
      lastActiveDate: today,
    }));

    if (markStoryHabitDone && !habits.bedtimeStoryDone) {
      const nextHabits: DailyHabits = {
        ...habits,
        bedtimeStoryDone: true,
        starsAwarded: habits.starsAwarded + Math.max(1, deltaStars),
      };
      setHabits(nextHabits);
      if (user) {
        await saveDailyHabits(user.uid, nextHabits);
      }
    }

    if (user) {
      await updateFamilyStarsAndStreak(user.uid, nextStars, nextStreak, today);
    }
  };

  const handleCompleteStory = (story: StoryItem, bonusStars = 2) => {
    void awardStars(bonusStars, true);
    triggerCelebration(
      bonusStars,
      `Shabash, ${profile.childName}!`,
      `Completed "${story.title}" — bedtime champion!`,
      "grand"
    );
  };

  const handleCompleteVideoReel = (reel: CuratedVideoReel) => {
    void awardStars(1, false);
    triggerCelebration(1, "Smart Learner Star!", `Finished watching "${reel.title}".`, "mini");
  };

  const handleEarnSceneStar = (story: StoryItem, sceneTitle: string) => {
    void awardStars(1, false);
    triggerCelebration(
      1,
      "Sheru Bhai Star!",
      `Completed "${sceneTitle}" in ${story.title}!`,
      "mini"
    );
  };

  const handleStoryCreated = async (storyDraft: Omit<StoryItem, "id">): Promise<StoryItem> => {
    if (user) {
      const saved = await saveCustomStory(user.uid, storyDraft);
      setCustomStories((prev) => [saved, ...prev]);
      setActiveStoryIndex(0);
      showToast("Custom bedtime story saved to your family library!");
      return saved;
    }

    const localStory: StoryItem = {
      ...storyDraft,
      id: `local_${Date.now()}`,
      isCustom: true,
      completedCount: 0,
    };
    setCustomStories((prev) => [localStory, ...prev]);
    setActiveStoryIndex(0);
    showToast("Custom bedtime story ready!");
    return localStory;
  };

  const handleSaveProfile = async (
    updates: Pick<FamilyProfile, "childName" | "childAge" | "interests" | "bedtimeGoal" | "preferredVoice">
  ) => {
    setProfile((prev) => ({ ...prev, ...updates }));
    if (user) {
      await updateFamilyPreferences(user.uid, updates);
    }
  };

  const handleChangeVoice = (voice: VoiceName) => {
    void handleSaveProfile({
      childName: profile.childName,
      childAge: profile.childAge,
      interests: profile.interests,
      bedtimeGoal: profile.bedtimeGoal,
      preferredVoice: voice,
    });
  };

  const handleToggleHabit = async (key: keyof Omit<DailyHabits, "dateKey" | "starsAwarded">) => {
    const nextVal = !habits[key];
    const delta = nextVal ? 1 : -1;
    const nextHabits: DailyHabits = {
      ...habits,
      [key]: nextVal,
      starsAwarded: Math.max(0, habits.starsAwarded + delta),
    };
    setHabits(nextHabits);
    if (nextVal) {
      const doneCount = [
        nextHabits.brushedTeeth,
        nextHabits.packedBag,
        nextHabits.putAwayToys,
        nextHabits.spokePolitely,
        nextHabits.bedtimeStoryDone,
      ].filter(Boolean).length;
      triggerCelebration(
        1,
        doneCount === 5 ? `All 5 Habits Done, ${profile.childName}!` : "Good Habit Star!",
        doneCount === 5 ? "Superstar bedtime routine complete!" : `${doneCount} of 5 tonight's habits finished!`,
        doneCount === 5 ? "grand" : "mini"
      );
    }
    if (user) {
      await saveDailyHabits(user.uid, nextHabits);
    }
    await awardStars(delta, false);
  };

  const handleAddCuratedReel = async (reel: Omit<CuratedVideoReel, "id" | "isCustom">) => {
    if (user) {
      const saved = await saveCuratedReel(user.uid, reel);
      setCustomReels((prev) => [saved, ...prev]);
      showToast("Added to Safe Video Shorts!");
      return;
    }
    const localReel: CuratedVideoReel = {
      ...reel,
      id: `local_reel_${Date.now()}`,
      isCustom: true,
    };
    setCustomReels((prev) => [localReel, ...prev]);
    showToast("Added to Safe Video Shorts!");
  };

  const handleDeleteCuratedReel = async (id: string) => {
    setCustomReels((prev) => prev.filter((r) => r.id !== id));
    if (user && !id.startsWith("local_")) {
      await deleteCuratedReel(user.uid, id);
    }
  };

  const handleDeleteStory = async (id: string) => {
    setCustomStories((prev) => prev.filter((s) => s.id !== id));
    setActiveStoryIndex(0);
    if (user && !id.startsWith("local_")) {
      await deleteCustomStory(user.uid, id);
    }
  };

  const selectStoryByObj = (story: StoryItem) => {
    const idx = allStories.findIndex((s) => s.id === story.id);
    if (idx !== -1) setActiveStoryIndex(idx);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2] dark:bg-[#0B1020] text-slate-900 dark:text-slate-100 transition-colors">
      <CelebrationOverlay event={celebration} />
      <OfflineIndicator />
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 h-14 sm:h-16 bg-[#F7F6F2]/90 dark:bg-[#0B1020]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab("reels")}
            className="text-xl font-display font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            KahaniGully
          </button>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold">
            {NAV_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? "text-amber-700 dark:text-amber-400 border-amber-600 dark:border-amber-400"
                      : "text-slate-600 dark:text-slate-300 border-transparent hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="px-4 py-2 min-h-[40px] rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleSignIn()}
                className="px-4 py-2 min-h-[40px] rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-12 space-y-6">
        {/* Quiet Workspace Utility Strip (Bedtime Wind-Down Toggle + Habit Progress Summary) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200/80 dark:border-slate-800/80 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-white">{profile.childName}&apos;s Corner</span>
            <span aria-hidden="true">·</span>
            <motion.span
              key={profile.starsEarned}
              initial={{ scale: 1.3 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 420, damping: 16 }}
              className="font-mono tabular-nums inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-semibold"
            >
              <Star className="w-3.5 h-3.5 fill-current" />
              {profile.starsEarned} Stars
            </motion.span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{profile.streakDays}-day bedtime streak</span>
            <span aria-hidden="true">·</span>
            <span>Bedtime {profile.bedtimeGoal}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <PWAInstallButton
              onInstalled={() => showToast("KahaniGully installed! Open it anytime from your home screen.")}
            />

            <button
              type="button"
              onClick={() => {
                soundEngine.playCorrectFanfare();
                showToast("Audio is unlocked and ready! Tap 'Listen Scene' to hear the story narrator.");
              }}
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B31] text-slate-700 dark:text-slate-200 font-semibold flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Volume2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              Test Sound
            </button>

            <button
              type="button"
              onClick={() => setBedtimeMode((m) => !m)}
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B31] text-slate-700 dark:text-slate-200 font-semibold flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              {bedtimeMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-indigo-700" />}
              {bedtimeMode ? "Daylight View" : "Bedtime Night Mode"}
            </button>
          </div>
        </div>

        {authNotice && (
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-3">
            <span>{authNotice}</span>
            <button type="button" onClick={() => setAuthNotice(null)} className="font-semibold underline">
              Dismiss
            </button>
          </div>
        )}

        {toastMsg && (
          <div
            role="status"
            className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-sm font-medium text-emerald-900 dark:text-emerald-200"
          >
            {toastMsg}
          </div>
        )}

        {/* Active View */}
        {activeTab === "reels" && (
          <ReelsFeedView
            stories={allStories}
            curatedReels={allCuratedReels}
            childName={profile.childName}
            preferredVoice={profile.preferredVoice}
            canUseAi={canUseAi}
            activeStoryIndex={activeStoryIndex}
            onSelectStoryIndex={setActiveStoryIndex}
            onOpenReadAlong={(story) => {
              selectStoryByObj(story);
              setActiveTab("readalong");
            }}
            onCompleteStory={handleCompleteStory}
            onEarnSceneStar={handleEarnSceneStar}
            onCompleteVideoReel={handleCompleteVideoReel}
            onOpenStudio={() => setActiveTab("studio")}
          />
        )}

        {activeTab === "readalong" && activeStory && (
          <ReadAlongView
            stories={allStories}
            activeStory={activeStory}
            childName={profile.childName}
            preferredVoice={profile.preferredVoice}
            canUseAi={canUseAi}
            onSelectStory={selectStoryByObj}
            onChangeVoice={handleChangeVoice}
            onCompleteStory={handleCompleteStory}
            onEarnSceneStar={handleEarnSceneStar}
          />
        )}

        {activeTab === "quiz" && (
          <TriviaQuizView
            childName={profile.childName}
            childAge={profile.childAge}
            preferredVoice={profile.preferredVoice}
            canUseAi={canUseAi}
            totalStars={profile.starsEarned}
            onEarnBonusStars={(stars, reason) => {
              void awardStars(stars, false);
              triggerCelebration(
                stars,
                stars >= 2 ? `Turbo Champion, ${profile.childName}!` : "Spot On!",
                reason,
                stars >= 2 ? "grand" : "mini"
              );
            }}
          />
        )}

        {activeTab === "studio" && (
          <StoryStudioView
            profile={profile}
            isSignedIn={Boolean(user)}
            canUseAi={canUseAi}
            onSignIn={() => void handleSignIn()}
            onStoryCreated={handleStoryCreated}
            onPlayAsReel={(story) => {
              selectStoryByObj(story);
              setActiveTab("reels");
            }}
            onOpenReadAlong={(story) => {
              selectStoryByObj(story);
              setActiveTab("readalong");
            }}
          />
        )}

        {activeTab === "parent" && (
          <ParentHubView
            profile={profile}
            habits={habits}
            customStories={customStories}
            curatedReels={allCuratedReels}
            isSignedIn={Boolean(user)}
            onSignIn={() => void handleSignIn()}
            onSaveProfile={handleSaveProfile}
            onToggleHabit={handleToggleHabit}
            onAddCuratedReel={handleAddCuratedReel}
            onDeleteCuratedReel={handleDeleteCuratedReel}
            onDeleteStory={handleDeleteStory}
            onPlayStory={(story) => {
              selectStoryByObj(story);
              setActiveTab("reels");
            }}
            onReadAlongStory={(story) => {
              selectStoryByObj(story);
              setActiveTab("readalong");
            }}
          />
        )}
      </main>

      {/* Quiet Desktop Footer */}
      <footer className="hidden md:block border-t border-slate-200/80 dark:border-slate-800/80 py-6">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>KahaniGully — Mindful bedtime stories, read-along reels, and daily habits for growing minds.</span>
          <span>Zero autoplay rabbit holes · Built for Indian families</span>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Thumb Navigation Bar (compact h-14 to stay strictly under 15% mobile sticky cap) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-white/95 dark:bg-[#0F1629]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center"
      >
        {NAV_TABS.map((tab) => {
          const active = activeTab === tab.id;
          const Icon =
            tab.id === "reels"
              ? Film
              : tab.id === "readalong"
                ? BookOpen
                : tab.id === "quiz"
                  ? Trophy
                  : tab.id === "studio"
                    ? Sparkles
                    : ShieldCheck;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active ? "text-amber-600 dark:text-amber-400" : "text-slate-500 dark:text-slate-400"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-semibold tracking-tight">{tab.mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <KahaniGullyApp />
    </ErrorBoundary>
  );
}
