import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Music,
  Pause,
  Play,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
} from "lucide-react";
import { personalizeText } from "../data/seedContent";
import { useNarrator } from "../hooks/useNarrator";
import { soundEngine } from "../lib/soundEngine";
import type { SmartWord, StoryItem, VoiceName } from "../types/story";
import { SceneMissionBox } from "./SceneMissionBox";
import { StoryImage } from "./StoryImage";

interface ReadAlongViewProps {
  stories: StoryItem[];
  activeStory: StoryItem;
  childName: string;
  preferredVoice: VoiceName;
  canUseAi?: boolean;
  onSelectStory: (story: StoryItem) => void;
  onChangeVoice: (voice: VoiceName) => void;
  onCompleteStory: (story: StoryItem, bonusStars?: number) => void;
  onEarnSceneStar?: (story: StoryItem, sceneTitle: string) => void;
}

const VOICE_OPTIONS: { id: VoiceName; label: string }[] = [
  { id: "Kore", label: "Warm Didi (Kore)" },
  { id: "Puck", label: "Fun Chacha (Puck)" },
  { id: "Fenrir", label: "Papa Voice (Fenrir)" },
  { id: "Zephyr", label: "Calm Dadi (Zephyr)" },
];

const PACE_OPTIONS = [
  { value: 0.85, label: "0.85x Slow Read" },
  { value: 1.0, label: "1.0x Normal" },
  { value: 1.15, label: "1.15x Lively" },
];

export function ReadAlongView({
  stories,
  activeStory,
  childName,
  preferredVoice,
  canUseAi = false,
  onSelectStory,
  onChangeVoice,
  onCompleteStory,
  onEarnSceneStar,
}: ReadAlongViewProps) {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [grooveOn, setGrooveOn] = useState(false);
  const [selectedWord, setSelectedWord] = useState<SmartWord | null>(null);
  const [tappedWordCount, setTappedWordCount] = useState(0);
  const [pledgeDone, setPledgeDone] = useState(false);
  const [completedSceneMissions, setCompletedSceneMissions] = useState<Record<string, boolean>>({});
  const [shouldAutoSpeakPage, setShouldAutoSpeakPage] = useState(false);

  const currentScene = activeStory.scenes[sceneIdx] ?? activeStory.scenes[0];
  const personalizedNarration = useMemo(
    () => (currentScene ? personalizeText(currentScene.narration, childName) : ""),
    [currentScene, childName]
  );
  const personalizedPrompt = useMemo(
    () => (currentScene ? personalizeText(currentScene.parentTalkPrompt, childName) : ""),
    [currentScene, childName]
  );

  const narrator = useNarrator({
    voiceName: preferredVoice,
    playbackRate,
    allowAiVoice: canUseAi,
    onSceneEnd: () => {
      if (sceneIdx < activeStory.scenes.length - 1) {
        setShouldAutoSpeakPage(true);
        setSceneIdx((prev) => prev + 1);
      }
    },
  });

  useEffect(() => {
    if (!shouldAutoSpeakPage || !currentScene) return;
    setShouldAutoSpeakPage(false);
    soundEngine.playCue(currentScene.soundCue);
    const isFinalScene = sceneIdx === activeStory.scenes.length - 1;
    const style = isFinalScene
      ? "Warm, affectionate Indian bedtime storyteller speaking softly with gentle pauses and a soothing lullaby cadence for a sleepy 6-year-old."
      : "Animated, joyful Indian kids' storyteller with big pitch smiles, natural breathing pauses before surprises, and exciting hero dialogue for a 6-year-old.";
    void narrator.speak(personalizedNarration, {
      style,
      mood: isFinalScene ? "calm" : "exciting",
      leadDelayMs: 240,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneIdx, shouldAutoSpeakPage]);

  useEffect(() => {
    setShouldAutoSpeakPage(false);
    narrator.stop();
    soundEngine.stopGroove();
    setGrooveOn(false);
    setSceneIdx(0);
    setSelectedWord(null);
    setPledgeDone(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStory.id]);

  useEffect(() => {
    return () => {
      soundEngine.stopGroove();
    };
  }, []);

  const smartWordMap = useMemo(() => {
    const map = new Map<string, SmartWord>();
    for (const sw of activeStory.smartWords) {
      map.set(sw.word.toLowerCase(), sw);
    }
    return map;
  }, [activeStory.smartWords]);

  const words = useMemo(() => personalizedNarration.split(/\s+/).filter(Boolean), [personalizedNarration]);

  const handlePlayToggle = () => {
    if (!currentScene) return;
    if (narrator.isPlaying) {
      narrator.stop();
      return;
    }
    soundEngine.playCue(currentScene.soundCue);
    const isFinalScene = sceneIdx === activeStory.scenes.length - 1;
    const style = isFinalScene
      ? "Warm, affectionate Indian bedtime storyteller speaking softly with gentle pauses and a soothing lullaby cadence for a sleepy 6-year-old."
      : "Animated, joyful Indian kids' storyteller with big pitch smiles, natural breathing pauses before surprises, and exciting hero dialogue for a 6-year-old.";
    void narrator.speak(personalizedNarration, {
      style,
      mood: isFinalScene ? "calm" : "exciting",
      leadDelayMs: 240,
    });
  };

  const handleWordClick = (rawWord: string) => {
    const clean = rawWord.toLowerCase().replace(/[^a-z]/g, "");
    const found = smartWordMap.get(clean);
    if (found) {
      setSelectedWord(found);
    } else {
      setSelectedWord({
        word: rawWord.replace(/[^a-zA-Z'-]/g, ""),
        phonics: rawWord.replace(/[^a-zA-Z'-]/g, "").toLowerCase(),
        meaning: "Tap 'Hear Word' and ask your child to repeat it clearly in a full sentence!",
        hinglishHint: "Saaf aawaz mein bol kar practice karein.",
      });
    }
    setTappedWordCount((c) => c + 1);
    narrator.speakWord(rawWord.replace(/[^a-zA-Z'-]/g, ""));
  };

  const toggleGroove = () => {
    if (grooveOn) {
      soundEngine.stopGroove();
      setGrooveOn(false);
    } else {
      soundEngine.startGroove(sceneIdx === activeStory.scenes.length - 1 ? "calm" : activeStory.rhythmTempo);
      setGrooveOn(true);
    }
  };

  return (
    <section className="space-y-6">
      {/* Header & Controls Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Interactive Karaoke Read-Along · {activeStory.habitFocus} · Page {sceneIdx + 1} of {activeStory.scenes.length}
          </p>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold tracking-tight text-slate-900 dark:text-white">
            {activeStory.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Choose narrator voice"
            value={preferredVoice}
            onChange={(e) => onChangeVoice(e.target.value as VoiceName)}
            className="min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-[#131B31] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100"
          >
            {VOICE_OPTIONS.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Choose reading pace"
            value={playbackRate}
            onChange={(e) => setPlaybackRate(Number(e.target.value))}
            className="min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-[#131B31] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100"
          >
            {PACE_OPTIONS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={toggleGroove}
            className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors whitespace-nowrap ${
              grooveOn
                ? "bg-amber-500 border-amber-500 text-slate-950"
                : "bg-white dark:bg-[#131B31] border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            <Music className="w-3.5 h-3.5" />
            {grooveOn ? "Rhythm On" : "Add Rhythm"}
          </button>

          {canUseAi && (
            <button
              type="button"
              onClick={() => {
                narrator.stop();
                narrator.setUseBrowserVoice(!narrator.useBrowserVoice);
              }}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors whitespace-nowrap ${
                !narrator.useBrowserVoice
                  ? "bg-amber-50 dark:bg-amber-950/40 border-amber-400 text-amber-900 dark:text-amber-200"
                  : "bg-white dark:bg-[#131B31] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              {narrator.useBrowserVoice ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              {narrator.useBrowserVoice ? "Expressive Device Voice" : `AI Storyteller (${preferredVoice})`}
            </button>
          )}
        </div>
      </div>

      {/* Main Split Storybook Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Illustration Frame (5 cols) */}
        <div className="lg:col-span-5 rounded-3xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-800 relative min-h-[320px] lg:min-h-[500px]">
          <StoryImage
            artworkKey={activeStory.artworkKey}
            title={activeStory.title}
            animate={narrator.isPlaying}
            className="lg:h-full"
          />
          <div className="absolute bottom-0 inset-x-0 p-5 bg-gradient-to-t from-black/85 via-black/35 to-transparent text-white space-y-1">
            <p className="text-xs font-semibold text-amber-300">{currentScene?.sceneTitle}</p>
            <p className="text-sm text-white/90">{activeStory.subtitle}</p>
          </div>
        </div>

        {/* Large Karaoke Read-Along Page (7 cols) */}
        <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#131B31] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>
                Tap any word to hear it · Voice:{" "}
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {narrator.useBrowserVoice ? narrator.activeVoiceLabel : `AI ${preferredVoice}`}
                </span>
              </span>
              <span className="font-mono tabular-nums whitespace-nowrap">Words tapped: {tappedWordCount}</span>
            </div>

            {/* Karaoke Interactive Text Block */}
            <div className="text-xl sm:text-2xl leading-[1.8] font-medium text-slate-900 dark:text-slate-100 tracking-normal">
              {words.map((word, idx) => {
                const clean = word.toLowerCase().replace(/[^a-z]/g, "");
                const isSmart = smartWordMap.has(clean);
                const isSpoken = narrator.activeWordIndex === idx;
                return (
                  <button
                    key={`${idx}-${word}`}
                    type="button"
                    onClick={() => handleWordClick(word)}
                    className={`inline-block mr-2 mb-1 px-1.5 py-0.5 rounded-lg transition-colors text-left ${
                      isSpoken
                        ? "bg-amber-400 text-slate-950 font-bold shadow-sm"
                        : isSmart
                          ? "bg-amber-100/80 dark:bg-amber-900/40 text-amber-950 dark:text-amber-200 underline decoration-amber-500 decoration-2 underline-offset-4 hover:bg-amber-200/80 dark:hover:bg-amber-800/60"
                          : "hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    {word}
                  </button>
                );
              })}
            </div>

            {/* Inline Word Helper Card */}
            {selectedWord && (
              <div className="p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-base font-bold text-slate-900 dark:text-white">
                    {selectedWord.word}{" "}
                    <span className="font-mono text-xs text-amber-800 dark:text-amber-300 font-medium">
                      /{selectedWord.phonics}/
                    </span>
                  </p>
                  <p className="text-sm text-slate-700 dark:text-slate-200">{selectedWord.meaning}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{selectedWord.hinglishHint}</p>
                </div>
                <button
                  type="button"
                  onClick={() => narrator.speakWord(selectedWord.word)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Volume2 className="w-4 h-4" />
                  Hear Word
                </button>
              </div>
            )}

            {currentScene && (
              <SceneMissionBox
                missionKey={`${activeStory.id}::${sceneIdx}`}
                action={currentScene.sceneAction}
                fallbackCue={currentScene.soundCue}
                childName={childName}
                isCompleted={Boolean(completedSceneMissions[`${activeStory.id}::${sceneIdx}`])}
                hasNextScene={sceneIdx < activeStory.scenes.length - 1}
                onComplete={() => {
                  const key = `${activeStory.id}::${sceneIdx}`;
                  if (completedSceneMissions[key]) return;
                  setCompletedSceneMissions((prev) => ({ ...prev, [key]: true }));
                  onEarnSceneStar?.(activeStory, currentScene.sceneTitle);
                }}
                onNextScene={() => {
                  narrator.stop();
                  setSceneIdx((p) => Math.min(activeStory.scenes.length - 1, p + 1));
                }}
                onSpeakPhrase={(phrase) => narrator.speakWord(phrase)}
              />
            )}

            {/* Parent Conversation Box */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-1">
              <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                Pause &amp; Chat with {childName}
              </p>
              <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">{personalizedPrompt}</p>
            </div>

            {narrator.error && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-800 dark:text-rose-200 flex items-center justify-between gap-3">
                <span>{narrator.error}</span>
                <button
                  type="button"
                  onClick={() => {
                    narrator.setUseBrowserVoice(true);
                    void narrator.speak(personalizedNarration);
                  }}
                  className="font-semibold underline whitespace-nowrap shrink-0"
                >
                  Use Device Voice
                </button>
              </div>
            )}
          </div>

          {/* Playback & Page Turn Controls */}
          <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className={narrator.audioUrl && !narrator.useBrowserVoice ? "block" : "sr-only"}>
              <audio
                ref={narrator.audioRef}
                controls
                playsInline
                preload="auto"
                className="w-full h-10 rounded-xl"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  narrator.stop();
                  setSceneIdx((p) => Math.max(0, p - 1));
                }}
                disabled={sceneIdx === 0}
                className="min-h-[46px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 flex items-center gap-1.5"
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePlayToggle}
                  disabled={narrator.isLoading}
                  className="min-h-[46px] px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  {narrator.isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Loading voice...
                    </>
                  ) : narrator.isPlaying ? (
                    <>
                      <Pause className="w-4 h-4" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      Read Page {sceneIdx + 1} Aloud
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    narrator.stop();
                    setSceneIdx(0);
                  }}
                  aria-label="Restart story"
                  title="Restart story"
                  className="min-w-[46px] min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              {sceneIdx < activeStory.scenes.length - 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    narrator.stop();
                    setSceneIdx((p) => Math.min(activeStory.scenes.length - 1, p + 1));
                  }}
                  className="min-h-[46px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 text-sm font-semibold hover:opacity-95 flex items-center gap-1.5"
                >
                  Next Page
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  animate={pledgeDone ? { scale: [1, 1.12, 1] } : undefined}
                  transition={{ type: "spring", stiffness: 420, damping: 16 }}
                  onClick={() => {
                    if (!pledgeDone) {
                      setPledgeDone(true);
                      soundEngine.playCorrectFanfare();
                      onCompleteStory(activeStory, 3);
                    }
                  }}
                  className={`min-h-[46px] px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    pledgeDone
                      ? "bg-emerald-600 text-white"
                      : "bg-emerald-700 hover:bg-emerald-800 text-white"
                  }`}
                >
                  {pledgeDone ? <CheckCircle2 className="w-4 h-4" /> : <Star className="w-4 h-4 fill-current" />}
                  {pledgeDone ? "Bedtime Pledge Done!" : "Finish & Earn +3 Stars"}
                </motion.button>
              )}
            </div>

            {sceneIdx === activeStory.scenes.length - 1 && (
              <motion.div
                initial={{ opacity: 0, y: 12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 320, damping: 24 }}
                className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/35 border border-indigo-200/70 dark:border-indigo-800/50 space-y-1"
              >
                <p className="text-xs font-semibold text-indigo-800 dark:text-indigo-300">
                  Say Tonight&apos;s Bedtime Pledge Aloud Together
                </p>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  &ldquo;{activeStory.bedtimePledge}&rdquo;
                </p>
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {/* Switch Storybook Strip */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Choose Another Bedtime Book</h2>
        <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
          {stories.map((story) => {
            const active = story.id === activeStory.id;
            return (
              <button
                key={story.id}
                type="button"
                onClick={() => onSelectStory(story)}
                className={`min-w-[220px] max-w-[220px] text-left rounded-2xl p-3 border transition-colors shrink-0 flex items-center gap-3 ${
                  active
                    ? "bg-white dark:bg-[#131B31] border-amber-500 ring-2 ring-amber-500/25"
                    : "bg-white dark:bg-[#131B31] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                }`}
              >
                <div className="w-14 h-16 rounded-xl overflow-hidden shrink-0 bg-slate-900">
                  <StoryImage artworkKey={story.artworkKey} title={story.title} />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{story.habitFocus}</p>
                  <p className="text-xs font-display font-bold text-slate-900 dark:text-white line-clamp-2">
                    {story.title}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
