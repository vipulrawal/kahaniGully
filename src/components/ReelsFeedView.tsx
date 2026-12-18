import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  BookOpen,
  Camera,
  Car,
  Cat,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Drum,
  Loader2,
  Music,
  Pause,
  Play,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from "lucide-react";
import { personalizeText } from "../data/seedContent";
import { useNarrator } from "../hooks/useNarrator";
import { soundEngine } from "../lib/soundEngine";
import type { CuratedVideoReel, SmartWord, StoryItem, VoiceName } from "../types/story";
import { SceneMissionBox } from "./SceneMissionBox";
import { StoryImage } from "./StoryImage";

interface ReelsFeedViewProps {
  stories: StoryItem[];
  curatedReels: CuratedVideoReel[];
  childName: string;
  preferredVoice: VoiceName;
  canUseAi?: boolean;
  activeStoryIndex: number;
  onSelectStoryIndex: (index: number) => void;
  onOpenReadAlong: (story: StoryItem) => void;
  onCompleteStory: (story: StoryItem, bonusStars?: number) => void;
  onEarnSceneStar?: (story: StoryItem, sceneTitle: string) => void;
  onCompleteVideoReel: (reel: CuratedVideoReel) => void;
  onOpenStudio: () => void;
}

export function ReelsFeedView({
  stories,
  curatedReels,
  childName,
  preferredVoice,
  canUseAi = false,
  activeStoryIndex,
  onSelectStoryIndex,
  onOpenReadAlong,
  onCompleteStory,
  onEarnSceneStar,
  onCompleteVideoReel,
  onOpenStudio,
}: ReelsFeedViewProps) {
  const [feedMode, setFeedMode] = useState<"kahani" | "curated">("kahani");
  const [sceneIdx, setSceneIdx] = useState(0);
  const [grooveOn, setGrooveOn] = useState(false);
  const [selectedWord, setSelectedWord] = useState<SmartWord | null>(null);
  const [selectedChoiceIdx, setSelectedChoiceIdx] = useState<number | null>(null);
  const [storyRewarded, setStoryRewarded] = useState<Record<string, boolean>>({});
  const [completedSceneMissions, setCompletedSceneMissions] = useState<Record<string, boolean>>({});
  const [videoIdx, setVideoIdx] = useState(0);
  const [videoWatchedIds, setVideoWatchedIds] = useState<Record<string, boolean>>({});

  const currentStory = stories[activeStoryIndex] ?? stories[0];
  const currentScene = currentStory?.scenes[sceneIdx] ?? currentStory?.scenes[0];
  const currentVideo = curatedReels[videoIdx] ?? curatedReels[0];

  const personalizedNarration = useMemo(
    () => (currentScene ? personalizeText(currentScene.narration, childName) : ""),
    [currentScene, childName]
  );

  const personalizedTalkPrompt = useMemo(
    () => (currentScene ? personalizeText(currentScene.parentTalkPrompt, childName) : ""),
    [currentScene, childName]
  );

  const [autoPlayNext, setAutoPlayNext] = useState(true);
  const [shouldAutoSpeakScene, setShouldAutoSpeakScene] = useState(false);

  const handleSceneEnd = () => {
    if (!currentStory) return;
    if (sceneIdx < currentStory.scenes.length - 1) {
      if (autoPlayNext) {
        setShouldAutoSpeakScene(true);
      }
      setSceneIdx((prev) => prev + 1);
    }
  };

  const narrator = useNarrator({
    voiceName: preferredVoice,
    playbackRate: 1.0,
    allowAiVoice: canUseAi,
    onSceneEnd: handleSceneEnd,
  });

  // Auto-speak the newly advanced scene when continuous playback is active
  useEffect(() => {
    if (!shouldAutoSpeakScene || !currentScene || !currentStory) return;
    setShouldAutoSpeakScene(false);
    soundEngine.playCue(currentScene.soundCue);
    const isFinalScene = sceneIdx === currentStory.scenes.length - 1;
    const style = isFinalScene
      ? "Warm, affectionate Indian bedtime storyteller speaking softly with gentle pauses and a soothing lullaby cadence for a sleepy 6-year-old."
      : "Animated, joyful Indian kids' storyteller with playful pitch highs and lows, crisp dramatic pauses before surprises, and warm hero energy for a 6-year-old.";
    void narrator.speak(personalizedNarration, {
      style,
      mood: isFinalScene ? "calm" : "exciting",
      leadDelayMs: 240,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneIdx, shouldAutoSpeakScene]);

  // Reset scene & mission when switching story
  useEffect(() => {
    setShouldAutoSpeakScene(false);
    narrator.stop();
    soundEngine.stopGroove();
    setGrooveOn(false);
    setSceneIdx(0);
    setSelectedWord(null);
    setSelectedChoiceIdx(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStoryIndex, feedMode]);

  useEffect(() => {
    return () => {
      soundEngine.stopGroove();
    };
  }, []);

  const toggleGroove = () => {
    if (!currentStory) return;
    if (grooveOn) {
      soundEngine.stopGroove();
      setGrooveOn(false);
    } else {
      const tempo = sceneIdx === currentStory.scenes.length - 1 ? "calm" : currentStory.rhythmTempo;
      soundEngine.startGroove(tempo);
      setGrooveOn(true);
    }
  };

  const handlePlayToggle = () => {
    if (!currentScene) return;
    if (narrator.isPlaying) {
      setShouldAutoSpeakScene(false);
      narrator.stop();
      return;
    }
    soundEngine.playCue(currentScene.soundCue);
    const isFinalScene = sceneIdx === currentStory.scenes.length - 1;
    const style = isFinalScene
      ? "Warm, affectionate Indian bedtime storyteller speaking softly with gentle pauses and a soothing lullaby cadence for a sleepy 6-year-old."
      : "Animated, joyful Indian kids' storyteller with playful pitch highs and lows, crisp dramatic pauses before surprises, and warm hero energy for a 6-year-old.";
    void narrator.speak(personalizedNarration, {
      style,
      mood: isFinalScene ? "calm" : "exciting",
      leadDelayMs: 240,
    });
  };

  const goScene = (nextIdx: number) => {
    if (!currentStory) return;
    const bounded = Math.max(0, Math.min(currentStory.scenes.length - 1, nextIdx));
    narrator.stop();
    setSceneIdx(bounded);
    const nextScene = currentStory.scenes[bounded];
    if (nextScene) {
      soundEngine.playCue(nextScene.soundCue);
      if (grooveOn) {
        soundEngine.startGroove(bounded === currentStory.scenes.length - 1 ? "calm" : currentStory.rhythmTempo);
      }
    }
  };

  const goReel = (delta: number) => {
    if (feedMode === "kahani") {
      const next = (activeStoryIndex + delta + stories.length) % stories.length;
      onSelectStoryIndex(next);
    } else {
      const next = (videoIdx + delta + curatedReels.length) % curatedReels.length;
      setVideoIdx(next);
    }
  };

  const handleChoiceSelect = (optionIdx: number) => {
    if (!currentStory) return;
    setSelectedChoiceIdx(optionIdx);
    const chosen = currentStory.choiceMission.options[optionIdx];
    if (chosen?.isBestChoice) {
      soundEngine.playCorrectFanfare();
      if (!storyRewarded[currentStory.id]) {
        setStoryRewarded((prev) => ({ ...prev, [currentStory.id]: true }));
        onCompleteStory(currentStory, 2);
      }
    } else {
      soundEngine.playTryAgainBoop();
    }
  };

  const smartWordMap = useMemo(() => {
    const map = new Map<string, SmartWord>();
    if (!currentStory) return map;
    for (const sw of currentStory.smartWords) {
      map.set(sw.word.toLowerCase(), sw);
    }
    return map;
  }, [currentStory]);

  const words = useMemo(() => personalizedNarration.split(/\s+/).filter(Boolean), [personalizedNarration]);

  const currentMissionKey = currentStory ? `${currentStory.id}::${sceneIdx}` : "";
  const isCurrentMissionDone = Boolean(currentMissionKey && completedSceneMissions[currentMissionKey]);
  const completedMissionsCount = useMemo(() => {
    if (!currentStory) return 0;
    return currentStory.scenes.filter((_, idx) => completedSceneMissions[`${currentStory.id}::${idx}`]).length;
  }, [currentStory, completedSceneMissions]);

  const handleCompleteSceneMission = () => {
    if (!currentStory || !currentScene || !currentMissionKey) return;
    if (completedSceneMissions[currentMissionKey]) return;
    setCompletedSceneMissions((prev) => ({ ...prev, [currentMissionKey]: true }));
    onEarnSceneStar?.(currentStory, currentScene.sceneTitle);
  };

  return (
    <section className="space-y-6">
      {/* Workspace Toolbar: Feed Switcher + Quick Context */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold tracking-tight text-slate-900 dark:text-white">
            Tonight&apos;s Story Reels for {childName}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Same catchy vertical reel rhythm kids love — rebuilt for listening, manners, and calm bedtime wind-down.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/80 dark:bg-slate-800/90 rounded-xl self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setFeedMode("kahani")}
            className={`px-3.5 py-2 min-h-[40px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              feedMode === "kahani"
                ? "bg-white dark:bg-[#131B31] text-slate-900 dark:text-white shadow-sm"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Kahani Reels ({stories.length})
          </button>
          <button
            type="button"
            onClick={() => setFeedMode("curated")}
            className={`px-3.5 py-2 min-h-[40px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              feedMode === "curated"
                ? "bg-white dark:bg-[#131B31] text-slate-900 dark:text-white shadow-sm"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Safe Video Shorts ({curatedReels.length})
          </button>
        </div>
      </div>

      {feedMode === "kahani" && currentStory && currentScene ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Vertical Shorts-Style Audio-Visual Player (5 cols) */}
          <div className="lg:col-span-5 flex flex-col items-center">
            <div className="relative w-full max-w-[430px] aspect-[3/4] rounded-3xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-lg select-none">
              <StoryImage
                artworkKey={currentStory.artworkKey}
                title={currentStory.title}
                animate={narrator.isPlaying || grooveOn}
              />

              {/* Top Instagram/Shorts Story Progress Segments */}
              <div className="absolute top-0 inset-x-0 p-3.5 bg-gradient-to-b from-black/75 via-black/30 to-transparent z-20 space-y-2.5">
                <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${currentStory.scenes.length}, minmax(0, 1fr))` }}>
                  {currentStory.scenes.map((sc, idx) => (
                    <button
                      key={sc.sceneTitle}
                      type="button"
                      aria-label={`Jump to scene ${idx + 1}`}
                      onClick={() => goScene(idx)}
                      className="h-1.5 rounded-full overflow-hidden bg-white/30 hover:bg-white/50 transition-colors"
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          idx < sceneIdx
                            ? "w-full bg-amber-400"
                            : idx === sceneIdx
                              ? "w-full bg-white"
                              : "w-0 bg-transparent"
                        }`}
                      />
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2 text-white">
                  <div className="min-w-0">
                    <p className="text-xs text-amber-300 font-medium truncate">
                      {currentStory.habitFocus} · Scene {sceneIdx + 1}/{currentStory.scenes.length}
                    </p>
                    <h2 className="text-base font-display font-bold truncate">{currentStory.title}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={toggleGroove}
                    aria-label={grooveOn ? "Stop dholak beat" : "Play dholak beat"}
                    className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                      grooveOn
                        ? "bg-amber-500 text-slate-950"
                        : "bg-black/50 text-white hover:bg-black/70 backdrop-blur-sm"
                    }`}
                  >
                    <Music className="w-3.5 h-3.5" />
                    {grooveOn ? "Beat On" : "Dholak Beat"}
                  </button>
                </div>
              </div>

              {/* Tap Left / Right Scene Arrows (Mid Canvas) */}
              <div className="absolute inset-y-24 left-2 right-2 flex items-center justify-between pointer-events-none z-20">
                <button
                  type="button"
                  onClick={() => goScene(sceneIdx - 1)}
                  disabled={sceneIdx === 0}
                  aria-label="Previous scene"
                  className="pointer-events-auto min-w-[44px] min-h-[44px] rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center backdrop-blur-sm disabled:opacity-25 transition-opacity"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => goScene(sceneIdx + 1)}
                  disabled={sceneIdx === currentStory.scenes.length - 1}
                  aria-label="Next scene"
                  className="pointer-events-auto min-w-[44px] min-h-[44px] rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center backdrop-blur-sm disabled:opacity-25 transition-opacity"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>

              {/* Bottom Measured Scrim: Live Karaoke Caption + Audio Controls */}
              <div className="absolute bottom-0 inset-x-0 p-4 pt-12 bg-gradient-to-t from-black/95 via-black/75 to-transparent z-20 space-y-3">
                <p className="text-xs font-semibold text-amber-300">{currentScene.sceneTitle}</p>

                <p className="text-sm sm:text-[15px] leading-relaxed text-white font-medium">
                  {words.map((word, idx) => {
                    const clean = word.toLowerCase().replace(/[^a-z]/g, "");
                    const isSmart = smartWordMap.has(clean);
                    const isSpoken = narrator.activeWordIndex === idx;
                    return (
                      <span
                        key={`${idx}-${word}`}
                        onClick={() => {
                          if (isSmart) {
                            const found = smartWordMap.get(clean);
                            if (found) setSelectedWord(found);
                          }
                          narrator.speakWord(word.replace(/[^a-zA-Z'-]/g, ""));
                        }}
                        className={`inline-block mr-1 px-0.5 rounded cursor-pointer transition-colors ${
                          isSpoken
                            ? "bg-amber-400 text-slate-950 font-bold"
                            : isSmart
                              ? "underline decoration-amber-400 decoration-2 underline-offset-4 text-amber-200 hover:text-white"
                              : "hover:text-amber-200"
                        }`}
                      >
                        {word}
                      </span>
                    );
                  })}
                </p>

                {/* Primary Controls Row */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handlePlayToggle}
                    disabled={narrator.isLoading}
                    className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                  >
                    {narrator.isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Warming voice...
                      </>
                    ) : narrator.isPlaying ? (
                      <>
                        <Pause className="w-4 h-4" />
                        Pause Story
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-current" />
                        Listen Scene {sceneIdx + 1}
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => soundEngine.playCue("sheru_roar")}
                    aria-label="Play Sheru Bhai roar"
                    title="Sheru Bhai Roar!"
                    className="min-w-[44px] min-h-[44px] rounded-xl bg-amber-500/25 hover:bg-amber-500/40 text-amber-200 flex items-center justify-center backdrop-blur-sm transition-colors"
                  >
                    <Cat className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => soundEngine.playCue("camera_snap")}
                    aria-label="Play vlog camera snap sound"
                    title="Vlog Snap!"
                    className="min-w-[44px] min-h-[44px] rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center backdrop-blur-sm transition-colors"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => soundEngine.playCue("car_rev")}
                    aria-label="Play car vroom sound"
                    title="Car Vroom!"
                    className="min-w-[44px] min-h-[44px] rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center backdrop-blur-sm transition-colors"
                  >
                    <Car className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => soundEngine.playCue("dholak")}
                    aria-label="Play dholak fill"
                    title="Dholak Beat!"
                    className="min-w-[44px] min-h-[44px] rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center backdrop-blur-sm transition-colors"
                  >
                    <Drum className="w-4 h-4" />
                  </button>
                </div>

                {narrator.error && (
                  <div className="text-xs text-rose-200 bg-rose-950/75 rounded-lg p-2.5 flex items-center justify-between gap-2">
                    <span>{narrator.error}</span>
                    <button
                      type="button"
                      onClick={() => {
                        narrator.setUseBrowserVoice(true);
                        void narrator.speak(personalizedNarration);
                      }}
                      className="underline font-semibold whitespace-nowrap shrink-0 text-amber-300"
                    >
                      Use Device Voice
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Interactive Tap Mission Card right below the Reel Player (thumb zone) */}
            <div className="w-full max-w-[430px] mt-3">
              <SceneMissionBox
                compact
                missionKey={currentMissionKey}
                action={currentScene.sceneAction}
                fallbackCue={currentScene.soundCue}
                childName={childName}
                isCompleted={isCurrentMissionDone}
                hasNextScene={sceneIdx < currentStory.scenes.length - 1}
                onComplete={handleCompleteSceneMission}
                onNextScene={() => goScene(sceneIdx + 1)}
                onSpeakPhrase={(phrase) => narrator.speakWord(phrase)}
              />
            </div>

            {/* Native Audio Player Bar (always mounted so click-priming + volume/scrubber work reliably in iframes) */}
            <div className={`w-full max-w-[430px] mt-3 ${narrator.audioUrl && !narrator.useBrowserVoice ? "block" : "sr-only"}`}>
              <audio
                ref={narrator.audioRef}
                controls
                playsInline
                preload="auto"
                className="w-full h-10 rounded-xl"
              />
            </div>

            {/* Reels Up / Down Navigation Controls below the vertical frame */}
            <div className="w-full max-w-[430px] flex items-center justify-between gap-3 mt-3">
              <button
                type="button"
                onClick={() => goReel(-1)}
                className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-[#131B31] border border-slate-200 dark:border-slate-800 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/80 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <ChevronUp className="w-4 h-4" />
                Previous Reel
              </button>
              <button
                type="button"
                onClick={() => onOpenReadAlong(currentStory)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-sm font-semibold hover:opacity-95 flex items-center justify-center gap-1.5 transition-opacity whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-4 h-4" />
                Read-Along
              </button>
              <button
                type="button"
                onClick={() => goReel(1)}
                className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-[#131B31] border border-slate-200 dark:border-slate-800 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/80 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                Next Reel
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* RIGHT: Interactive Learning Deck (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            {/* Story Header + Parent Pause & Ask Card */}
            <div className="rounded-2xl bg-white dark:bg-[#131B31] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {currentStory.habitFocus} · {currentStory.interest} ·{" "}
                    <span className="font-mono tabular-nums">
                      {completedMissionsCount}/{currentStory.scenes.length} tap missions
                    </span>
                  </p>
                  <h2 className="text-xl sm:text-2xl font-display font-bold text-slate-900 dark:text-white">
                    {currentStory.title}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{currentStory.subtitle}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setAutoPlayNext((v) => !v)}
                    className={`px-3 py-2 min-h-[40px] text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 ${
                      autoPlayNext
                        ? "border-amber-500/60 bg-amber-50 dark:bg-amber-950/35 text-amber-800 dark:text-amber-300"
                        : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                    }`}
                  >
                    {autoPlayNext ? "Auto-Next On" : "Auto-Next Off"}
                  </button>
                  {canUseAi && (
                    <button
                      type="button"
                      onClick={() => narrator.setUseBrowserVoice(!narrator.useBrowserVoice)}
                      className="px-3 py-2 min-h-[40px] text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      {narrator.useBrowserVoice ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                      {narrator.useBrowserVoice ? "Device Voice" : `AI Narrator (${preferredVoice})`}
                    </button>
                  )}
                </div>
              </div>

              <div className="h-px bg-slate-100 dark:bg-slate-800" />

              {/* Parent Communication Spark */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                  Parent Pause &amp; Talk Prompt (Communication Skill)
                </p>
                <p className="text-base font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                  {personalizedTalkPrompt}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Lesson takeaway: {currentStory.moralSummary}
                </p>
              </div>

              <div className="h-px bg-slate-100 dark:bg-slate-800" />

              {/* Tap-to-Learn Smart Words */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Smart Words — Tap any word to hear pronunciation &amp; Hinglish meaning
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {currentStory.smartWords.map((sw) => {
                    const isSelected = selectedWord?.word === sw.word;
                    return (
                      <button
                        key={sw.word}
                        type="button"
                        onClick={() => {
                          setSelectedWord(sw);
                          narrator.speakWord(sw.word);
                        }}
                        className={`px-3.5 py-2 min-h-[40px] rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                          isSelected
                            ? "bg-amber-600 text-white"
                            : "bg-slate-100 dark:bg-slate-800/90 text-slate-800 dark:text-slate-100 hover:bg-amber-100 dark:hover:bg-slate-700"
                        }`}
                      >
                        {sw.word}
                      </button>
                    );
                  })}
                </div>

                {selectedWord && (
                  <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {selectedWord.word}{" "}
                        <span className="font-mono text-xs font-medium text-amber-800 dark:text-amber-300">
                          /{selectedWord.phonics}/
                        </span>
                      </p>
                      <button
                        type="button"
                        onClick={() => narrator.speakWord(selectedWord.word)}
                        className="text-xs font-semibold text-amber-800 dark:text-amber-300 underline min-h-[32px] px-2"
                      >
                        Say aloud
                      </button>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-200">{selectedWord.meaning}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Hinglish hint: {selectedWord.hinglishHint}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Interactive Choice Mission (Behavioural Reinforcement) */}
            <div className="rounded-2xl bg-white dark:bg-[#131B31] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                  Smart Choice Mission
                </h3>
                {storyRewarded[currentStory.id] && (
                  <motion.span
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 420, damping: 16 }}
                    className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1"
                  >
                    <Star className="w-3.5 h-3.5 fill-current" />
                    +2 Habit Stars Earned
                  </motion.span>
                )}
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {currentStory.choiceMission.question}
              </p>

              <div className="grid grid-cols-1 gap-2.5">
                {currentStory.choiceMission.options.map((opt, idx) => {
                  const picked = selectedChoiceIdx === idx;
                  const stateClasses = picked
                    ? opt.isBestChoice
                      ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-slate-900 dark:text-white"
                      : "bg-amber-50 dark:bg-amber-950/30 border-amber-500 text-slate-900 dark:text-white"
                    : "bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-amber-400";

                  return (
                    <button
                      key={opt.text}
                      type="button"
                      onClick={() => handleChoiceSelect(idx)}
                      className={`w-full text-left p-4 min-h-[48px] rounded-xl border transition-colors space-y-1.5 ${stateClasses}`}
                    >
                      <p className="text-sm font-semibold">{opt.text}</p>
                      {picked && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {opt.isBestChoice ? "Champion choice: " : "Try again together: "}
                          {opt.outcome}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-slate-900 dark:text-white">Bedtime Pledge:</span>{" "}
                  &ldquo;{currentStory.bedtimePledge}&rdquo;
                </p>
                <button
                  type="button"
                  onClick={onOpenStudio}
                  className="px-3.5 py-2 min-h-[40px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  Make Custom Story
                </button>
              </div>
            </div>

            {/* Up Next Reel Shelf */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Story Reel Queue ({stories.length} stories)
                </h3>
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {activeStoryIndex + 1} / {stories.length}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {stories.map((st, idx) => {
                  const active = idx === activeStoryIndex;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => onSelectStoryIndex(idx)}
                      className={`group text-left rounded-2xl overflow-hidden border transition-all ${
                        active
                          ? "border-amber-500 ring-2 ring-amber-500/30 bg-white dark:bg-[#131B31]"
                          : "border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B31] hover:border-slate-300 dark:hover:border-slate-700"
                      }`}
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden bg-slate-900">
                        <StoryImage artworkKey={st.artworkKey} title={st.title} className="group-hover:scale-105 transition-transform duration-300" />
                      </div>
                      <div className="p-3 space-y-0.5">
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{st.habitFocus}</p>
                        <p className="text-xs font-display font-bold text-slate-900 dark:text-white line-clamp-1">
                          {st.title}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : currentVideo ? (
        /* CURATED SAFE VIDEO SHORTS MODE (Anti-Doom-Scroll YouTube Alternative) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-3">
            <div className="aspect-video w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-lg">
              <iframe
                key={currentVideo.youtubeId}
                src={`https://www.youtube-nocookie.com/embed/${currentVideo.youtubeId}?rel=0&modestbranding=1`}
                title={currentVideo.title}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => goReel(-1)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-[#131B31] border border-slate-200 dark:border-slate-800 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous Video
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!videoWatchedIds[currentVideo.id]) {
                    setVideoWatchedIds((prev) => ({ ...prev, [currentVideo.id]: true }));
                    soundEngine.playCue("chime");
                    onCompleteVideoReel(currentVideo);
                  }
                }}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors ${
                  videoWatchedIds[currentVideo.id]
                    ? "bg-emerald-600 text-white"
                    : "bg-amber-600 hover:bg-amber-700 text-white"
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {videoWatchedIds[currentVideo.id] ? "Watched & Star Earned" : "Done Watching (+1 Star)"}
              </button>

              <button
                type="button"
                onClick={() => goReel(1)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-[#131B31] border border-slate-200 dark:border-slate-800 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5"
              >
                Next Video
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl bg-white dark:bg-[#131B31] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {currentVideo.category} · {currentVideo.durationLabel} · Distraction-Free Embed
                </p>
                <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
                  {currentVideo.title}
                </h2>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Learning Goal</p>
                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {currentVideo.learningGoal}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 space-y-1">
                <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                  Talk-Back Check Before Next Short
                </p>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                  {currentVideo.talkPrompt}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#131B31] border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
              {curatedReels.map((reel, idx) => {
                const active = idx === videoIdx;
                return (
                  <button
                    key={reel.id}
                    type="button"
                    onClick={() => setVideoIdx(idx)}
                    className={`w-full text-left px-4 py-3.5 min-h-[56px] flex items-center justify-between gap-3 transition-colors ${
                      active
                        ? "bg-amber-50/80 dark:bg-amber-950/30"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{reel.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {reel.category} · {reel.durationLabel}
                      </p>
                    </div>
                    {videoWatchedIds[reel.id] && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
