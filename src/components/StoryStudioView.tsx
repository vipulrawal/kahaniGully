import { useState } from "react";
import { BookOpen, Loader2, Lock, Play, Sparkles } from "lucide-react";
import { HABIT_PRESETS, INTEREST_PRESETS, STORY_STYLE_PRESETS } from "../data/seedContent";
import { getAuthHeaders } from "../lib/authHeaders";
import { soundEngine } from "../lib/soundEngine";
import type { FamilyProfile, StoryItem } from "../types/story";
import { StoryImage } from "./StoryImage";

interface StoryStudioViewProps {
  profile: FamilyProfile;
  isSignedIn: boolean;
  canUseAi: boolean;
  onSignIn: () => void;
  onStoryCreated: (story: Omit<StoryItem, "id">) => Promise<StoryItem>;
  onPlayAsReel: (story: StoryItem) => void;
  onOpenReadAlong: (story: StoryItem) => void;
}

export function StoryStudioView({
  profile,
  isSignedIn,
  canUseAi,
  onSignIn,
  onStoryCreated,
  onPlayAsReel,
  onOpenReadAlong,
}: StoryStudioViewProps) {
  const [childName, setChildName] = useState(profile.childName);
  const [childAge, setChildAge] = useState(profile.childAge);
  const [interest, setInterest] = useState(INTEREST_PRESETS[0]);
  const [customInterest, setCustomInterest] = useState("");
  const [habitFocus, setHabitFocus] = useState(HABIT_PRESETS[0]);
  const [storyStyle, setStoryStyle] = useState(STORY_STYLE_PRESETS[0]);
  const [languageFlavor, setLanguageFlavor] = useState("Warm English with playful Hinglish words");

  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdStory, setCreatedStory] = useState<StoryItem | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsGenerating(true);

    const effectiveInterest = customInterest.trim() || interest;

    if (!canUseAi) {
      setError("AI Story Studio is reserved for the app owner to protect personal AI limits.");
      return;
    }

    try {
      const headers = await getAuthHeaders();
      const response = await fetch("/api/stories/generate", {
        method: "POST",
        headers,
        body: JSON.stringify({
          childName: childName.trim() || profile.childName,
          childAge,
          interest: effectiveInterest,
          habitFocus,
          storyStyle,
          languageFlavor,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data?.story) {
        throw new Error(data?.error || "Could not create the story right now. Please try again.");
      }

      const saved = await onStoryCreated({
        ...data.story,
        isFavorite: false,
        completedCount: 0,
      });

      setCreatedStory(saved);
      soundEngine.playCue("chime");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate story.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-display font-extrabold tracking-tight text-slate-900 dark:text-white">
          AI Bedtime Story Studio
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Turn tonight&apos;s exact parenting moment — like brushing teeth, patience, or speaking politely — into a custom 4-scene audio-visual story starring your child.
        </p>
      </div>

      {!canUseAi && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/90 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {isSignedIn ? "Owner-Only AI Studio" : "Sign In as Family Owner to Generate AI Stories"}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {isSignedIn
                  ? "New AI story generation is locked to the app owner to protect personal API quota. You can still enjoy all bedtime stories, karaoke Read-Along, Safe Shorts, Daily Habits, and Trivia for free!"
                  : "AI generation is protected so only the app owner's account can spend Gemini tokens. Sign in with the owner Google account to create custom stories."}
              </p>
            </div>
          </div>
          {!isSignedIn && (
            <button
              type="button"
              onClick={onSignIn}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              Sign In as Owner
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Column (7 cols) */}
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#131B31] border border-slate-200 dark:border-slate-800 p-6 sm:p-7 space-y-6"
        >
          {/* Row 1: Child Name & Age */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="studio-child-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Hero&apos;s Name
              </label>
              <input
                id="studio-child-name"
                type="text"
                maxLength={32}
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                placeholder="e.g. Aarav, Kabir, Vihaan"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="studio-child-age" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Age (Years)
              </label>
              <input
                id="studio-child-age"
                type="number"
                min={3}
                max={12}
                value={childAge}
                onChange={(e) => setChildAge(Number(e.target.value) || 6)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          {/* Row 2: Child's Interest */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              1. Pick What Hooks Him Tonight
            </p>
            <div className="flex flex-wrap gap-2">
              {INTEREST_PRESETS.map((item) => {
                const active = !customInterest && interest === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setInterest(item);
                      setCustomInterest("");
                    }}
                    className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                      active
                        ? "bg-amber-600 border-amber-600 text-white"
                        : "bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-amber-400"
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              maxLength={80}
              value={customInterest}
              onChange={(e) => setCustomInterest(e.target.value)}
              placeholder="Or type anything specific (e.g. Black Scorpio, Tractor Race, Dholak Party)..."
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {/* Row 3: Habit / Behavioural Focus */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              2. Tonight&apos;s Habit or Communication Skill
            </p>
            <div className="flex flex-wrap gap-2">
              {HABIT_PRESETS.map((item) => {
                const active = habitFocus === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setHabitFocus(item)}
                    className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold border transition-colors ${
                      active
                        ? "bg-slate-900 dark:bg-amber-500 border-slate-900 dark:border-amber-500 text-white dark:text-slate-950"
                        : "bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-amber-400"
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 4: Style & Language */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="studio-style" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Story Vibe
              </label>
              <select
                id="studio-style"
                value={storyStyle}
                onChange={(e) => setStoryStyle(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              >
                {STORY_STYLE_PRESETS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="studio-lang" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Language Flavor
              </label>
              <select
                id="studio-lang"
                value={languageFlavor}
                onChange={(e) => setLanguageFlavor(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              >
                <option value="Warm English with playful Hinglish words">English + Warm Hinglish</option>
                <option value="Simple clear English for early readers">Clear Early-Reader English</option>
                <option value="Rhythmic English with Haryanvi folk expressions like Shabash and Wah">
                  English + Haryanvi Folk Rhythm
                </option>
              </select>
            </div>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-800 dark:text-rose-200">
              {error}
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isSignedIn
                ? "Auto-saves to your family library for future bedtimes."
                : "Sign in anytime to sync generated stories across devices."}
            </p>
            <button
              type="submit"
              disabled={isGenerating || !canUseAi}
              className="min-h-[48px] px-6 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Writing tonight&apos;s story...
                </>
              ) : !canUseAi ? (
                <>
                  <Lock className="w-4 h-4" />
                  Owner-Only AI Studio
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Create Bedtime Story
                </>
              )}
            </button>
          </div>
        </form>

        {/* Live Result Preview Column (5 cols) */}
        <div className="lg:col-span-5">
          {createdStory ? (
            <div className="rounded-3xl bg-white dark:bg-[#131B31] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
              <div className="aspect-[4/3] w-full bg-slate-900 relative">
                <StoryImage artworkKey={createdStory.artworkKey} title={createdStory.title} />
                <div className="absolute bottom-0 inset-x-0 p-5 bg-gradient-to-t from-black/90 via-black/40 to-transparent text-white">
                  <p className="text-xs font-medium text-amber-300">
                    Ready for Bedtime · {createdStory.habitFocus}
                  </p>
                  <h2 className="text-xl font-display font-bold">{createdStory.title}</h2>
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {createdStory.subtitle}
                </p>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">4 Scenes Created</p>
                  <ol className="space-y-1.5 text-sm text-slate-800 dark:text-slate-200">
                    {createdStory.scenes.map((sc) => (
                      <li key={sc.sceneTitle} className="truncate">
                        {sc.sceneTitle}
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="p-3.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 text-xs text-slate-700 dark:text-slate-200">
                  <span className="font-semibold">Bedtime Pledge:</span> {createdStory.bedtimePledge}
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onPlayAsReel(createdStory)}
                    className="min-h-[46px] px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Play Reel
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenReadAlong(createdStory)}
                    className="min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 text-sm font-semibold flex items-center justify-center gap-1.5 transition-opacity hover:opacity-95 whitespace-nowrap"
                  >
                    <BookOpen className="w-4 h-4" />
                    Read-Along
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-3xl bg-white dark:bg-[#131B31] border border-slate-200 dark:border-slate-800 p-6 sm:p-7 space-y-5">
              <h2 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                How Each Custom Story Helps Him Grow
              </h2>
              <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                <div className="space-y-1">
                  <p className="font-semibold text-slate-900 dark:text-white">01. Meets Him Where His Curiosity Lives</p>
                  <p>
                    Instead of fighting his love for Thars, rally cars, and Haryanvi beats, each tale weaves those exact passions into the plot.
                  </p>
                </div>
                <div className="h-px bg-slate-100 dark:bg-slate-800" />
                <div className="space-y-1">
                  <p className="font-semibold text-slate-900 dark:text-white">02. Builds Real Communication Skills</p>
                  <p>
                    Every scene includes a 1-sentence Parent Pause &amp; Talk prompt plus 4 phonics-friendly Smart Words with Hinglish hints.
                  </p>
                </div>
                <div className="h-px bg-slate-100 dark:bg-slate-800" />
                <div className="space-y-1">
                  <p className="font-semibold text-slate-900 dark:text-white">03. Winds Down Gently for Sleep</p>
                  <p>
                    Scene 4 always transitions from playful excitement into a warm bedtime pledge so screens switch off without tears.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
