import { useState } from "react";
import { BookOpen, Check, Play, Plus, Save, Star, Trash2, Video } from "lucide-react";
import { motion } from "motion/react";
import { extractYouTubeId } from "../services/familyStore";
import { soundEngine } from "../lib/soundEngine";
import type { CuratedVideoReel, DailyHabits, FamilyProfile, StoryItem, VoiceName } from "../types/story";

interface ParentHubViewProps {
  profile: FamilyProfile;
  habits: DailyHabits;
  customStories: StoryItem[];
  curatedReels: CuratedVideoReel[];
  isSignedIn: boolean;
  onSignIn: () => void;
  onSaveProfile: (updates: Pick<FamilyProfile, "childName" | "childAge" | "interests" | "bedtimeGoal" | "preferredVoice">) => Promise<void>;
  onToggleHabit: (key: keyof Omit<DailyHabits, "dateKey" | "starsAwarded">) => Promise<void>;
  onAddCuratedReel: (reel: Omit<CuratedVideoReel, "id" | "isCustom">) => Promise<void>;
  onDeleteCuratedReel: (id: string) => Promise<void>;
  onDeleteStory: (id: string) => Promise<void>;
  onPlayStory: (story: StoryItem) => void;
  onReadAlongStory: (story: StoryItem) => void;
}

const HABIT_ITEMS: { key: keyof Omit<DailyHabits, "dateKey" | "starsAwarded">; label: string; sub: string }[] = [
  { key: "brushedTeeth", label: "Sparkly Headlights (Brushed Teeth)", sub: "2 full minutes before bed" },
  { key: "putAwayToys", label: "Parked All Toy Cars & Books", sub: "Neat room, calm morning" },
  { key: "packedBag", label: "School Bag & Water Bottle Ready", sub: "Builds independent responsibility" },
  { key: "spokePolitely", label: "Spoke Politely & Listened Well", sub: "Used clear, respectful sentences today" },
  { key: "bedtimeStoryDone", label: "Completed Bedtime Story & Pledge", sub: "Screen off cleanly after storytime" },
];

export function ParentHubView({
  profile,
  habits,
  customStories,
  curatedReels,
  isSignedIn,
  onSignIn,
  onSaveProfile,
  onToggleHabit,
  onAddCuratedReel,
  onDeleteCuratedReel,
  onDeleteStory,
  onPlayStory,
  onReadAlongStory,
}: ParentHubViewProps) {
  const [childName, setChildName] = useState(profile.childName);
  const [childAge, setChildAge] = useState(profile.childAge);
  const [interestsText, setInterestsText] = useState(profile.interests.join(", "));
  const [bedtimeGoal, setBedtimeGoal] = useState(profile.bedtimeGoal);
  const [preferredVoice, setPreferredVoice] = useState<VoiceName>(profile.preferredVoice);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);

  // Curated Video Form
  const [videoUrl, setVideoUrl] = useState("");
  const [videoTitle, setVideoTitle] = useState("");
  const [videoCategory, setVideoCategory] = useState("Cars & Science");
  const [videoGoal, setVideoGoal] = useState("");
  const [videoPrompt, setVideoPrompt] = useState("");
  const [videoDuration, setVideoDuration] = useState("3 min");
  const [videoError, setVideoError] = useState<string | null>(null);
  const [savingVideo, setSavingVideo] = useState(false);

  const completedHabitsCount = HABIT_ITEMS.filter((item) => habits[item.key]).length;

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSavedMsg(null);
    try {
      const interests = interestsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 8);
      await onSaveProfile({
        childName: childName.trim() || "Aarav",
        childAge: Math.min(14, Math.max(2, Number(childAge) || 6)),
        interests,
        bedtimeGoal: bedtimeGoal.trim() || "9:00 PM",
        preferredVoice,
      });
      setProfileSavedMsg("Profile saved!");
      soundEngine.playCue("chime");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddReelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setVideoError(null);
    const ytId = extractYouTubeId(videoUrl);
    if (!ytId) {
      setVideoError("Please paste a valid YouTube or YouTube Shorts link (or 11-character video ID).");
      return;
    }
    if (!videoTitle.trim() || !videoGoal.trim() || !videoPrompt.trim()) {
      setVideoError("Please add a title, learning goal, and parent talk-back prompt.");
      return;
    }
    setSavingVideo(true);
    try {
      await onAddCuratedReel({
        title: videoTitle.trim(),
        youtubeId: ytId,
        category: videoCategory.trim() || "Learning",
        learningGoal: videoGoal.trim(),
        talkPrompt: videoPrompt.trim(),
        durationLabel: videoDuration.trim() || "3 min",
      });
      setVideoUrl("");
      setVideoTitle("");
      setVideoGoal("");
      setVideoPrompt("");
      soundEngine.playCue("chime");
    } catch (err) {
      setVideoError(err instanceof Error ? err.message : "Could not save video.");
    } finally {
      setSavingVideo(false);
    }
  };

  return (
    <section className="space-y-8">
      {/* Header + Sync Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold tracking-tight text-slate-900 dark:text-white">
            Parent Hub &amp; Daily Habit Tracker
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Personalize {profile.childName}&apos;s bedtime routine, track good habits, and curate safe educational Shorts.
          </p>
        </div>

        {!isSignedIn && (
          <button
            type="button"
            onClick={onSignIn}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold whitespace-nowrap self-start sm:self-auto"
          >
            Sign In with Google to Cloud-Sync
          </button>
        )}
      </div>

      {/* Top KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#131B31] border border-slate-200 dark:border-slate-800 p-4 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Habit Stars Earned</p>
          <motion.p
            key={profile.starsEarned}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 16 }}
            className="text-2xl font-display font-extrabold font-mono tabular-nums text-amber-600 dark:text-amber-400 inline-block origin-left"
          >
            {profile.starsEarned}
          </motion.p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#131B31] border border-slate-200 dark:border-slate-800 p-4 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Bedtime Streak</p>
          <p className="text-2xl font-display font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
            {profile.streakDays} {profile.streakDays === 1 ? "day" : "days"}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#131B31] border border-slate-200 dark:border-slate-800 p-4 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Tonight&apos;s Habits</p>
          <p className="text-2xl font-display font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
            {completedHabitsCount} / {HABIT_ITEMS.length}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#131B31] border border-slate-200 dark:border-slate-800 p-4 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Bedtime Target</p>
          <p className="text-2xl font-display font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
            {profile.bedtimeGoal}
          </p>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Tonight's Habit Checklist + Saved Custom Stories (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-3xl bg-white dark:bg-[#131B31] border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                  Tonight&apos;s Good-Habit Checklist ({habits.dateKey})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Tap each completed habit with {profile.childName} to award +1 Habit Star.
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1 shrink-0">
                <Star className="w-3.5 h-3.5 fill-current" />
                +{habits.starsAwarded} today
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {HABIT_ITEMS.map((item) => {
                const checked = habits[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      soundEngine.playCue(checked ? "horn" : "chime");
                      void onToggleHabit(item.key);
                    }}
                    className="w-full text-left px-5 py-4 min-h-[64px] flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <motion.span
                        animate={checked ? { scale: [0.75, 1.22, 1] } : { scale: 1 }}
                        transition={{ type: "spring", stiffness: 480, damping: 18 }}
                        className={`w-7 h-7 rounded-lg flex items-center justify-center border shrink-0 transition-colors ${
                          checked
                            ? "bg-emerald-600 border-emerald-600 text-white"
                            : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                        }`}
                      >
                        {checked && <Check className="w-4 h-4 stroke-[3]" />}
                      </motion.span>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-semibold ${
                            checked
                              ? "text-emerald-800 dark:text-emerald-300 line-through"
                              : "text-slate-900 dark:text-white"
                          }`}
                        >
                          {item.label}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{item.sub}</p>
                      </div>
                    </div>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                      {checked ? "Done" : "+1 Star"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Saved Custom Stories */}
          <div className="rounded-3xl bg-white dark:bg-[#131B31] border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                Your Family&apos;s Custom Stories ({customStories.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Stories you created in Story Studio appear here and in the Reels feed.
              </p>
            </div>

            {customStories.length === 0 ? (
              <div className="p-6 text-sm text-slate-500 dark:text-slate-400">
                No custom stories saved yet. Visit Story Studio to generate a personalized bedtime story starring {profile.childName}.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {customStories.map((st) => (
                  <div key={st.id} className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-display font-bold text-slate-900 dark:text-white truncate">{st.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {st.habitFocus} · {st.interest}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onPlayStory(st)}
                        className="min-h-[40px] px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold flex items-center gap-1"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Reel
                      </button>
                      <button
                        type="button"
                        onClick={() => onReadAlongStory(st)}
                        className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center gap-1"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        Read
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteStory(st.id)}
                        aria-label={`Delete ${st.title}`}
                        className="min-w-[40px] min-h-[40px] rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Child Profile + Add Curated Safe YouTube Short (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Child Profile Form */}
          <form
            onSubmit={handleProfileSubmit}
            className="rounded-3xl bg-white dark:bg-[#131B31] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4"
          >
            <h2 className="text-lg font-display font-bold text-slate-900 dark:text-white">
              Child Profile &amp; Narrator
            </h2>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2 space-y-1">
                <label htmlFor="hub-child-name" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Child&apos;s Name
                </label>
                <input
                  id="hub-child-name"
                  type="text"
                  maxLength={40}
                  value={childName}
                  onChange={(e) => setChildName(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="hub-child-age" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Age
                </label>
                <input
                  id="hub-child-age"
                  type="number"
                  min={2}
                  max={14}
                  value={childAge}
                  onChange={(e) => setChildAge(Number(e.target.value) || 6)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="hub-interests" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Favourite Interests (comma separated)
              </label>
              <input
                id="hub-interests"
                type="text"
                value={interestsText}
                onChange={(e) => setInterestsText(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="hub-bedtime" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Bedtime Target
                </label>
                <input
                  id="hub-bedtime"
                  type="text"
                  maxLength={20}
                  value={bedtimeGoal}
                  onChange={(e) => setBedtimeGoal(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="hub-voice" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Default Narrator
                </label>
                <select
                  id="hub-voice"
                  value={preferredVoice}
                  onChange={(e) => setPreferredVoice(e.target.value as VoiceName)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                >
                  <option value="Kore">Warm Didi (Kore)</option>
                  <option value="Puck">Fun Chacha (Puck)</option>
                  <option value="Fenrir">Papa Voice (Fenrir)</option>
                  <option value="Zephyr">Calm Dadi (Zephyr)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                {profileSavedMsg ?? ""}
              </span>
              <button
                type="submit"
                disabled={savingProfile}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-sm font-semibold flex items-center gap-1.5"
              >
                <Save className="w-4 h-4" />
                {savingProfile ? "Saving..." : "Save Profile"}
              </button>
            </div>
          </form>

          {/* Add Safe Curated YouTube Short */}
          <form
            onSubmit={handleAddReelSubmit}
            className="rounded-3xl bg-white dark:bg-[#131B31] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4"
          >
            <div className="space-y-1">
              <h2 className="text-lg font-display font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Video className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                Curate a Safe YouTube Short
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Paste any educational YouTube or Shorts URL (car science, Haryanvi folk instruments, manners) to embed it inside Safe Video Shorts with zero rabbit-hole suggestions.
              </p>
            </div>

            <div className="space-y-3">
              <input
                type="text"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="YouTube URL (e.g. youtube.com/shorts/... or watch?v=...)"
                className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              />
              <input
                type="text"
                maxLength={120}
                value={videoTitle}
                onChange={(e) => setVideoTitle(e.target.value)}
                placeholder="Video Title (e.g. How a 4x4 Engine Works)"
                className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  maxLength={40}
                  value={videoCategory}
                  onChange={(e) => setVideoCategory(e.target.value)}
                  placeholder="Category"
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  maxLength={20}
                  value={videoDuration}
                  onChange={(e) => setVideoDuration(e.target.value)}
                  placeholder="Duration (e.g. 2 min)"
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <input
                type="text"
                maxLength={200}
                value={videoGoal}
                onChange={(e) => setVideoGoal(e.target.value)}
                placeholder="Learning Goal (what he learns from this video)"
                className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              />
              <input
                type="text"
                maxLength={240}
                value={videoPrompt}
                onChange={(e) => setVideoPrompt(e.target.value)}
                placeholder="Talk-Back Question to ask him right after watching"
                className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              />
            </div>

            {videoError && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{videoError}</p>
            )}

            <button
              type="submit"
              disabled={savingVideo}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              {savingVideo ? "Adding..." : "Add to Safe Video Shorts"}
            </button>

            {curatedReels.some((r) => r.isCustom) && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Parent-Added Videos</p>
                {curatedReels
                  .filter((r) => r.isCustom)
                  .map((r) => (
                    <div key={r.id} className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate text-slate-700 dark:text-slate-200 font-medium">{r.title}</span>
                      <button
                        type="button"
                        onClick={() => void onDeleteCuratedReel(r.id)}
                        aria-label={`Remove ${r.title}`}
                        className="p-1.5 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}
