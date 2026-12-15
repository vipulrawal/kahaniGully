import { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  Car,
  CheckCircle2,
  ChevronRight,
  HeartHandshake,
  Loader2,
  RotateCcw,
  Shuffle,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  XCircle,
} from "lucide-react";
import { DAILY_TRIVIA_BANK, getDailyTriviaSet, getTodayDateKey } from "../data/seedContent";
import { useNarrator } from "../hooks/useNarrator";
import { getAuthHeaders } from "../lib/authHeaders";
import { soundEngine } from "../lib/soundEngine";
import type { QuizCategory, QuizQuestion, VoiceName } from "../types/story";

interface TriviaQuizViewProps {
  childName: string;
  childAge: number;
  preferredVoice: VoiceName;
  canUseAi: boolean;
  totalStars: number;
  onEarnBonusStars: (stars: number, reason: string) => void;
}

type QuizMode = "daily" | "car_facts" | "moral_stories" | "desi_habits" | "ai_fresh";

const CATEGORY_LABELS: Record<QuizCategory, string> = {
  car_facts: "Car & Engine Facts",
  moral_stories: "Moral Story Wisdom",
  desi_habits: "Smart Desi Habits",
};

const OPTION_LETTERS = ["A", "B", "C", "D"];

export function TriviaQuizView({
  childName,
  childAge,
  preferredVoice,
  canUseAi,
  totalStars,
  onEarnBonusStars,
}: TriviaQuizViewProps) {
  const [mode, setMode] = useState<QuizMode>("daily");
  const [aiQuestions, setAiQuestions] = useState<QuizQuestion[]>([]);
  const [shuffledQuestions, setShuffledQuestions] = useState<QuizQuestion[] | null>(null);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [sessionStars, setSessionStars] = useState(0);
  const [streakCount, setStreakCount] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [roundComplete, setRoundComplete] = useState(false);

  const narrator = useNarrator({
    voiceName: preferredVoice,
    playbackRate: 1.0,
    allowAiVoice: canUseAi,
  });

  const questions = useMemo<QuizQuestion[]>(() => {
    if (mode === "ai_fresh" && aiQuestions.length > 0) return aiQuestions;
    if (mode === "daily" && shuffledQuestions && shuffledQuestions.length > 0) return shuffledQuestions;
    if (mode === "car_facts") return DAILY_TRIVIA_BANK.filter((q) => q.category === "car_facts").slice(0, 5);
    if (mode === "moral_stories") return DAILY_TRIVIA_BANK.filter((q) => q.category === "moral_stories").slice(0, 5);
    if (mode === "desi_habits") return DAILY_TRIVIA_BANK.filter((q) => q.category === "desi_habits").slice(0, 5);
    return getDailyTriviaSet(getTodayDateKey());
  }, [aiQuestions, mode, shuffledQuestions]);

  const currentQuestion = questions[currentIdx] ?? questions[0];

  const resetRound = (nextMode?: QuizMode) => {
    narrator.stop();
    if (nextMode) setMode(nextMode);
    setCurrentIdx(0);
    setSelectedOption(null);
    setCorrectCount(0);
    setSessionStars(0);
    setStreakCount(0);
    setBestStreak(0);
    setRoundComplete(false);
  };

  const handleSelectAnswer = (optionIdx: number) => {
    if (selectedOption !== null || !currentQuestion) return;
    setSelectedOption(optionIdx);

    const isCorrect = optionIdx === currentQuestion.correctIndex;
    if (isCorrect) {
      soundEngine.playCorrectFanfare();
      const nextStreak = streakCount + 1;
      setStreakCount(nextStreak);
      setBestStreak((prev) => Math.max(prev, nextStreak));
      setCorrectCount((c) => c + 1);
      setSessionStars((s) => s + 1);
      onEarnBonusStars(1, `Trivia Win! +1 Star for ${childName}`);
    } else {
      soundEngine.playTryAgainBoop();
      setStreakCount(0);
    }
  };

  const handleNext = () => {
    narrator.stop();
    if (currentIdx < questions.length - 1) {
      setCurrentIdx((i) => i + 1);
      setSelectedOption(null);
    } else {
      setRoundComplete(true);
      soundEngine.playCue("dholak");
      if (correctCount >= 4) {
        setSessionStars((s) => s + 2);
        onEarnBonusStars(2, `Turbo Champion Bonus! +2 Extra Stars for ${childName}!`);
      }
    }
  };

  const handleReadQuestionAloud = () => {
    if (!currentQuestion) return;
    if (narrator.isPlaying) {
      narrator.stop();
      return;
    }
    const textToRead =
      selectedOption !== null
        ? currentQuestion.funFact
        : `${currentQuestion.question} Option A: ${currentQuestion.options[0]}. Option B: ${currentQuestion.options[1]}.`;
    void narrator.speak(
      textToRead,
      "Playful, warm, encouraging Indian kids quiz host reading clearly to a smart 6-year-old boy"
    );
  };

  const handleShuffleFreeRound = () => {
    const pool = [...DAILY_TRIVIA_BANK];
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    setShuffledQuestions(pool.slice(0, 5));
    resetRound("daily");
    soundEngine.playCue("car_rev");
  };

  const handleGenerateAiQuiz = async () => {
    if (!canUseAi) {
      handleShuffleFreeRound();
      return;
    }
    narrator.stop();
    setAiError(null);
    setIsGeneratingAi(true);
    try {
      const headers = await getAuthHeaders();
      const response = await fetch("/api/quiz/generate", {
        method: "POST",
        headers,
        body: JSON.stringify({
          childName,
          childAge,
          topic: "Mahindra Thar & cool car science, Indian moral stories, polite speaking, and good bedtime habits",
        }),
      });
      const data = await response.json();
      if (!response.ok || !Array.isArray(data?.questions) || data.questions.length === 0) {
        throw new Error(data?.error || "Could not create fresh trivia questions right now.");
      }
      const formatted: QuizQuestion[] = data.questions.slice(0, 5).map((q: Omit<QuizQuestion, "id">, idx: number) => ({
        id: `ai-q-${Date.now()}-${idx}`,
        category:
          q.category === "car_facts" || q.category === "moral_stories" || q.category === "desi_habits"
            ? q.category
            : "car_facts",
        question: String(q.question ?? ""),
        options: Array.isArray(q.options) ? q.options.slice(0, 4).map(String) : [],
        correctIndex: Math.min(3, Math.max(0, Number(q.correctIndex) || 0)),
        funFact: String(q.funFact ?? ""),
      }));
      setAiQuestions(formatted);
      resetRound("ai_fresh");
      soundEngine.playCue("car_rev");
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Failed to load AI trivia.");
    } finally {
      setIsGeneratingAi(false);
    }
  };

  return (
    <section className="space-y-6">
      {/* Header & Mode Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold tracking-tight text-slate-900 dark:text-white">
            Turbo Trivia Challenge for {childName}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Play 5 quick questions about cool car facts and moral stories every evening to earn bonus Habit Stars.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/80 dark:bg-slate-800/90 rounded-xl">
            {(
              [
                { id: "daily", label: "Daily Mix" },
                { id: "car_facts", label: "Car Facts" },
                { id: "moral_stories", label: "Moral Stories" },
                { id: "desi_habits", label: "Desi Habits" },
              ] as { id: QuizMode; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => resetRound(tab.id)}
                className={`px-3 py-2 min-h-[38px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  mode === tab.id
                    ? "bg-white dark:bg-[#131B31] text-slate-900 dark:text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {canUseAi ? (
            <button
              type="button"
              onClick={() => void handleGenerateAiQuiz()}
              disabled={isGeneratingAi}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              {isGeneratingAi ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              {isGeneratingAi ? "Building 5 New Qs..." : "Fresh AI Quiz"}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleShuffleFreeRound}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Shuffle className="w-3.5 h-3.5" />
              Shuffle 5 Qs
            </button>
          )}
        </div>
      </div>

      {aiError && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-800 dark:text-rose-200">
          {aiError}
        </div>
      )}

      {/* Main 2-Column Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Quiz Card (8 cols) */}
        <div className="lg:col-span-8">
          {roundComplete ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
              className="rounded-3xl bg-white dark:bg-[#131B31] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 text-center space-y-6"
            >
              <motion.div
                initial={{ scale: 0.5, rotate: -18 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 400, damping: 15, delay: 0.08 }}
                className="w-16 h-16 mx-auto rounded-2xl bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 flex items-center justify-center"
              >
                <Trophy className="w-8 h-8" />
              </motion.div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                  Daily Challenge Finished · {getTodayDateKey()}
                </p>
                <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-white">
                  Shabash, {childName}! You got {correctCount} out of {questions.length}!
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 max-w-lg mx-auto leading-relaxed">
                  {correctCount >= 4
                    ? "Turbo Brain Champion! You unlocked the +2 Bonus Star trophy for getting 4 or more right!"
                    : "Awesome effort! Every question taught you a brand-new car fact or smart life skill."}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Score</p>
                  <p className="text-xl font-display font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                    {correctCount}/{questions.length}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Stars Won</p>
                  <p className="text-xl font-display font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
                    +{sessionStars}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Best Streak</p>
                  <p className="text-xl font-display font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                    {bestStreak}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => resetRound()}
                  className="min-h-[46px] px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  Play Again
                </button>
                {canUseAi ? (
                  <button
                    type="button"
                    onClick={() => void handleGenerateAiQuiz()}
                    disabled={isGeneratingAi}
                    className="min-h-[46px] px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold flex items-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" />
                    Generate 5 Brand-New Questions
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleShuffleFreeRound}
                    className="min-h-[46px] px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold flex items-center gap-2"
                  >
                    <Shuffle className="w-4 h-4" />
                    Shuffle 5 New Questions
                  </button>
                )}
              </div>
            </motion.div>
          ) : currentQuestion ? (
            <div className="rounded-3xl bg-white dark:bg-[#131B31] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6">
              {/* Top Progress Bar + Category */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="font-semibold text-amber-700 dark:text-amber-400">
                    {CATEGORY_LABELS[currentQuestion.category]} · Question {currentIdx + 1} of {questions.length}
                  </span>
                  <button
                    type="button"
                    onClick={handleReadQuestionAloud}
                    disabled={narrator.isLoading}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-amber-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    {narrator.isLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    )}
                    {narrator.isPlaying
                      ? "Stop Voice"
                      : selectedOption !== null
                        ? "Hear Fun Fact"
                        : "Read Aloud"}
                  </button>
                </div>

                {/* Progress Track */}
                <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${questions.length}, minmax(0, 1fr))` }}>
                  {questions.map((q, idx) => (
                    <div
                      key={q.id}
                      className={`h-2 rounded-full transition-colors ${
                        idx < currentIdx
                          ? "bg-emerald-500"
                          : idx === currentIdx
                            ? "bg-amber-500"
                            : "bg-slate-200 dark:bg-slate-800"
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Question Prompt */}
              <h2 className="text-xl sm:text-2xl font-display font-bold text-slate-900 dark:text-white leading-snug">
                {currentQuestion.question}
              </h2>

              {/* 4 Chunky Tap Answer Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentQuestion.options.map((opt, idx) => {
                  const answered = selectedOption !== null;
                  const isPicked = selectedOption === idx;
                  const isCorrect = idx === currentQuestion.correctIndex;

                  let btnClass =
                    "bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 hover:border-amber-500 hover:bg-amber-50/50 dark:hover:bg-slate-800";

                  if (answered) {
                    if (isCorrect) {
                      btnClass =
                        "bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500 text-emerald-950 dark:text-emerald-100";
                    } else if (isPicked && !isCorrect) {
                      btnClass =
                        "bg-rose-50 dark:bg-rose-950/40 border-rose-400 text-rose-950 dark:text-rose-100";
                    } else {
                      btnClass =
                        "bg-slate-50/60 dark:bg-slate-900/30 border-slate-200/70 dark:border-slate-800/70 text-slate-400 dark:text-slate-500";
                    }
                  }

                  return (
                    <button
                      key={`${currentQuestion.id}-${idx}`}
                      type="button"
                      disabled={answered}
                      onClick={() => handleSelectAnswer(idx)}
                      className={`text-left p-4 min-h-[64px] rounded-2xl border-2 transition-colors flex items-start gap-3 ${btnClass}`}
                    >
                      <span className="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-0.5 text-slate-800 dark:text-slate-100">
                        {OPTION_LETTERS[idx]}
                      </span>
                      <span className="text-sm sm:text-[15px] font-semibold leading-snug flex-1">{opt}</span>
                      {answered && isCorrect && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      )}
                      {answered && isPicked && !isCorrect && (
                        <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Fun Fact Reveal + Next Button */}
              {selectedOption !== null && (
                <motion.div
                  initial={{ opacity: 0, y: 12, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 360, damping: 22 }}
                  className="p-5 rounded-2xl bg-amber-50/85 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 space-y-4"
                >
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                      {selectedOption === currentQuestion.correctIndex
                        ? "Correct! +1 Bonus Star Earned"
                        : "Great try! Here is the cool answer"}
                    </p>
                    <p className="text-sm sm:text-base font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                      {currentQuestion.funFact}
                    </p>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleNext}
                      className="min-h-[46px] px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-sm font-semibold flex items-center gap-1.5 hover:opacity-95 transition-opacity"
                    >
                      {currentIdx < questions.length - 1 ? "Next Question" : "See Final Score"}
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              )}

              <div className={narrator.audioUrl && !narrator.useBrowserVoice ? "block" : "sr-only"}>
                <audio
                  ref={narrator.audioRef}
                  controls
                  playsInline
                  preload="auto"
                  className="w-full h-10 rounded-xl"
                />
              </div>

              {narrator.error && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-800 dark:text-rose-200 flex items-center justify-between gap-2">
                  <span>{narrator.error}</span>
                  <button
                    type="button"
                    onClick={() => {
                      narrator.setUseBrowserVoice(true);
                      void narrator.speak(currentQuestion.question);
                    }}
                    className="font-semibold underline whitespace-nowrap shrink-0"
                  >
                    Use Device Voice
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* Right: Live Star Garage & Rules (4 cols) */}
        <div className="lg:col-span-4 space-y-5">
          <div className="rounded-3xl bg-white dark:bg-[#131B31] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
              {childName}&apos;s Star Garage
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 space-y-0.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">Total Stars</p>
                <p className="text-2xl font-display font-extrabold font-mono tabular-nums text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <Star className="w-5 h-5 fill-current" />
                  {totalStars}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 space-y-0.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">This Round</p>
                <p className="text-2xl font-display font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                  +{sessionStars}
                </p>
              </div>
            </div>

            <div className="h-px bg-slate-100 dark:bg-slate-800" />

            <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <div className="flex items-start gap-2.5">
                <Car className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <p>
                  <span className="font-semibold text-slate-900 dark:text-white">Car Science:</span> Learn how 4x4s, spoilers, EVs, and tyre treads really work.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <HeartHandshake className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                <p>
                  <span className="font-semibold text-slate-900 dark:text-white">Moral Wisdom:</span> Practice honesty, patience, polite speaking, and sharing.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <Trophy className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <p>
                  <span className="font-semibold text-slate-900 dark:text-white">Champion Bonus:</span> Score 4/5 or 5/5 in a round to win +2 extra Bonus Stars!
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
