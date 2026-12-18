import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  Camera,
  Car,
  CheckCircle2,
  ChevronRight,
  Drum,
  Hand,
  Mic,
  Search,
  Sparkles,
  Star,
  Volume2,
} from "lucide-react";
import { personalizeText } from "../data/seedContent";
import { soundEngine } from "../lib/soundEngine";
import type { SceneAction, SoundCueType } from "../types/story";

interface SceneMissionBoxProps {
  missionKey: string;
  action?: SceneAction;
  fallbackCue: SoundCueType;
  childName: string;
  isCompleted: boolean;
  hasNextScene: boolean;
  onComplete: () => void;
  onNextScene?: () => void;
  onSpeakPhrase?: (phrase: string) => void;
  compact?: boolean;
}

function buildFallbackAction(cue: SoundCueType): SceneAction {
  if (cue === "car_rev" || cue === "horn") {
    return {
      kind: "tap_boost",
      character: "Sheru Bhai",
      prompt: "Oye {{CHILD}}! Tap the Thar Engine 3 times to help climb the hill!",
      buttonLabel: "Tap Thar Engine!",
      targetCount: 3,
      soundCue: cue,
      successMessage: "Vroom-vroom! Shabash Champ, full 4x4 power unlocked!",
    };
  }
  if (cue === "dholak") {
    return {
      kind: "tap_boost",
      character: "Sheru Bhai",
      prompt: "Dha-ge-na-ti! Tap the Dholak 3 times on the beat with Sheru Bhai!",
      buttonLabel: "Beat the Dholak!",
      targetCount: 3,
      soundCue: "dholak",
      successMessage: "Wah! What a super Haryanvi rhythm!",
    };
  }
  return {
    kind: "tap_park",
    character: "Sheru Bhai",
    prompt: "Tap 3 times to send twinkling goodnight stars into the sky!",
    buttonLabel: "Tap Night Stars!",
    targetCount: 3,
    soundCue: cue,
    successMessage: "Twinkle-twinkle! Calm bedtime stars are glowing!",
  };
}

export function SceneMissionBox({
  missionKey,
  action,
  fallbackCue,
  childName,
  isCompleted,
  hasNextScene,
  onComplete,
  onNextScene,
  onSpeakPhrase,
  compact = false,
}: SceneMissionBoxProps) {
  const effectiveAction = action ?? buildFallbackAction(fallbackCue);
  const targetCount = Math.max(2, effectiveAction.targetCount ?? 3);

  const [tapCount, setTapCount] = useState(0);
  const [wrongHint, setWrongHint] = useState<string | null>(null);
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);

  useEffect(() => {
    setTapCount(isCompleted ? targetCount : 0);
    setWrongHint(null);
    setPickedIndex(null);
  }, [isCompleted, missionKey, targetCount]);

  const promptText = personalizeText(effectiveAction.prompt, childName);
  const successText = personalizeText(effectiveAction.successMessage, childName);
  const phraseText = effectiveAction.phraseToSay
    ? personalizeText(effectiveAction.phraseToSay, childName)
    : "";

  const handleMultiTap = () => {
    if (isCompleted) {
      soundEngine.playCue(effectiveAction.soundCue);
      return;
    }
    const next = Math.min(targetCount, tapCount + 1);
    setTapCount(next);
    soundEngine.playCue(effectiveAction.soundCue);

    if (next >= targetCount) {
      window.setTimeout(() => {
        soundEngine.playCorrectFanfare();
      }, 160);
      onComplete();
    }
  };

  const handleSpotOption = (idx: number) => {
    if (isCompleted) return;
    const option = effectiveAction.options?.[idx];
    if (!option) return;
    setPickedIndex(idx);

    if (option.isCorrect) {
      setWrongHint(null);
      soundEngine.playCue(effectiveAction.soundCue);
      window.setTimeout(() => {
        soundEngine.playCorrectFanfare();
      }, 150);
      onComplete();
    } else {
      soundEngine.playTryAgainBoop();
      setWrongHint(personalizeText(option.hint, childName));
    }
  };

  const handleSayPhrase = () => {
    if (isCompleted) {
      soundEngine.playCue(effectiveAction.soundCue);
      return;
    }
    soundEngine.playCue(effectiveAction.soundCue);
    window.setTimeout(() => {
      soundEngine.playCorrectFanfare();
    }, 180);
    onComplete();
  };

  const ActionIcon =
    effectiveAction.soundCue === "dholak"
      ? Drum
      : effectiveAction.soundCue === "camera_snap"
        ? Camera
        : effectiveAction.kind === "spot_clue"
          ? Search
          : effectiveAction.kind === "say_phrase"
            ? Mic
            : effectiveAction.soundCue === "car_rev" || effectiveAction.soundCue === "horn"
              ? Car
              : Sparkles;

  return (
    <div
      className={`rounded-2xl border transition-colors ${
        isCompleted
          ? "bg-emerald-50/90 dark:bg-emerald-950/35 border-emerald-400/80 dark:border-emerald-700/80"
          : "bg-amber-50/95 dark:bg-[#192340] border-amber-300 dark:border-amber-700/80"
      } ${compact ? "p-3.5 space-y-3" : "p-4 sm:p-5 space-y-3.5"}`}
    >
      {/* Top Character Cue */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-display font-extrabold text-xs ${
              isCompleted
                ? "bg-emerald-600 text-white"
                : "bg-amber-500 text-slate-950 shadow-sm"
            }`}
            aria-hidden="true"
          >
            {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : <ActionIcon className="w-4 h-4" />}
          </div>
          <div className="min-w-0 space-y-0.5">
            <p className="text-[11px] font-bold tracking-wide text-amber-800 dark:text-amber-300">
              {effectiveAction.character}&apos;s Tap Mission
            </p>
            <p className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
              {isCompleted ? successText : promptText}
            </p>
          </div>
        </div>

        <span
          className={`text-xs font-mono font-bold tabular-nums shrink-0 flex items-center gap-1 ${
            isCompleted ? "text-emerald-700 dark:text-emerald-300" : "text-amber-700 dark:text-amber-300"
          }`}
        >
          <Star className="w-3.5 h-3.5 fill-current" />
          {isCompleted ? "+1" : "+1 Star"}
        </span>
      </div>

      {/* Mission Mechanics */}
      {(effectiveAction.kind === "tap_boost" || effectiveAction.kind === "tap_park") && (
        <div className="space-y-2.5">
          {/* Progress Pips */}
          <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${targetCount}, minmax(0, 1fr))` }}>
            {Array.from({ length: targetCount }).map((_, idx) => {
              const filled = idx < tapCount;
              return (
                <div
                  key={idx}
                  className={`h-2.5 rounded-full transition-colors duration-150 ${
                    filled
                      ? isCompleted
                        ? "bg-emerald-500"
                        : "bg-amber-500"
                      : "bg-slate-200 dark:bg-slate-800"
                  }`}
                />
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.93 }}
              transition={{ type: "spring", stiffness: 500, damping: 18 }}
              onClick={handleMultiTap}
              className={`flex-1 min-h-[48px] px-4 py-2.5 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors ${
                isCompleted
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : "bg-amber-600 hover:bg-amber-700 text-white"
              }`}
            >
              <Hand className="w-4 h-4" />
              {isCompleted
                ? `${effectiveAction.buttonLabel} (Done ${targetCount}/${targetCount})`
                : `${effectiveAction.buttonLabel} (${tapCount}/${targetCount})`}
            </motion.button>

            {isCompleted && hasNextScene && onNextScene && (
              <button
                type="button"
                onClick={onNextScene}
                className="min-h-[48px] px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-bold flex items-center gap-1 hover:opacity-95 whitespace-nowrap shrink-0"
              >
                Next Scene
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {effectiveAction.kind === "spot_clue" && effectiveAction.options && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {effectiveAction.options.map((opt, idx) => {
              const isPicked = pickedIndex === idx;
              const solvedHere = isCompleted && opt.isCorrect;
              return (
                <motion.button
                  key={opt.label}
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleSpotOption(idx)}
                  disabled={isCompleted && !opt.isCorrect}
                  className={`min-h-[46px] px-3 py-2.5 rounded-xl border-2 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 text-center ${
                    solvedHere
                      ? "bg-emerald-600 border-emerald-600 text-white"
                      : isPicked && !opt.isCorrect
                        ? "bg-rose-50 dark:bg-rose-950/40 border-rose-400 text-rose-800 dark:text-rose-200"
                        : "bg-white dark:bg-slate-900/70 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 hover:border-amber-500"
                  }`}
                >
                  {solvedHere && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                  <span>{opt.label}</span>
                </motion.button>
              );
            })}
          </div>

          {wrongHint && !isCompleted && (
            <p className="text-xs font-medium text-amber-900 dark:text-amber-200">
              {effectiveAction.character} hint: {wrongHint}
            </p>
          )}

          {isCompleted && hasNextScene && onNextScene && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onNextScene}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-bold flex items-center gap-1 hover:opacity-95"
              >
                Next Scene
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {effectiveAction.kind === "say_phrase" && (
        <div className="space-y-2.5">
          {phraseText && (
            <div className="p-3 rounded-xl bg-white dark:bg-slate-900/80 border border-amber-200/80 dark:border-slate-700 flex items-center justify-between gap-2">
              <p className="text-sm font-display font-bold text-slate-900 dark:text-white">
                &ldquo;{phraseText}&rdquo;
              </p>
              {onSpeakPhrase && (
                <button
                  type="button"
                  onClick={() => onSpeakPhrase(phraseText)}
                  className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 text-xs font-semibold flex items-center gap-1 shrink-0 hover:bg-amber-200/80"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Hear
                </button>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={handleSayPhrase}
              className={`flex-1 min-h-[48px] px-4 py-2.5 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors ${
                isCompleted
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : "bg-amber-600 hover:bg-amber-700 text-white"
              }`}
            >
              <Mic className="w-4 h-4" />
              {isCompleted ? `${effectiveAction.buttonLabel} (Done!)` : effectiveAction.buttonLabel}
            </motion.button>

            {isCompleted && hasNextScene && onNextScene && (
              <button
                type="button"
                onClick={onNextScene}
                className="min-h-[48px] px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-bold flex items-center gap-1 hover:opacity-95 whitespace-nowrap shrink-0"
              >
                Next Scene
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
