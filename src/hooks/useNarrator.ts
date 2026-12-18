import { useCallback, useEffect, useRef, useState } from "react";
import { getAuthHeaders } from "../lib/authHeaders";
import { soundEngine } from "../lib/soundEngine";
import type { VoiceName } from "../types/story";

export type NarrationMood = "exciting" | "calm";

export interface SpeakOptions {
  style?: string;
  mood?: NarrationMood;
  leadDelayMs?: number;
}

interface UseNarratorOptions {
  voiceName: VoiceName;
  playbackRate?: number;
  allowAiVoice?: boolean;
  onSceneEnd?: () => void;
}

interface ProsodyChunk {
  rawText: string;
  speechText: string;
  wordStart: number;
  wordCount: number;
  pitch: number;
  rateMultiplier: number;
  pauseAfterMs: number;
}

// 44-byte valid 1-sample silent WAV used to synchronously prime <audio> inside user clicks
const SILENT_WAV_DATA_URI =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

const EXCITED_SOUND_RE =
  /\b(vroom|zoom|shabash|oye|hurray|roar|boom|wah|yay|super|turbo|dhishoom|chalo|ready|guess|aha|click)\b/i;

function scoreVoiceForKids(v: SpeechSynthesisVoice, persona: VoiceName): number {
  const name = v.name.toLowerCase();
  const lang = v.lang.toLowerCase();
  if (!lang.startsWith("en")) return -1000;

  let score = 0;

  // Strongly prefer modern Neural / Natural / Online / Google voices over robotic OS voices
  if (name.includes("natural") || name.includes("neural") || name.includes("online")) score += 85;
  if (name.includes("google")) score += 60;
  if (name.includes("premium") || name.includes("enhanced") || name.includes("siri")) score += 50;

  // Prefer warm Indian English voices first so Hinglish words flow naturally
  if (lang.includes("en-in")) score += 45;
  else if (lang.includes("en-gb")) score += 20;
  else if (lang.includes("en-us")) score += 14;

  // Friendly human voice names across Windows/macOS/Android/Chrome
  if (/(neerja|veena|lekha|isha|ananya|kavya|tara)/i.test(name)) score += 35;
  if (/(rishi|prabhat|aarav)/i.test(name)) score += 30;
  if (/(samantha|karen|moira|aria|jenny|ava|emma|sonia|libby|daniel|ryan)/i.test(name)) score += 22;

  // Match requested persona flavor when multiple quality voices exist
  if (persona === "Kore" || persona === "Zephyr") {
    if (/(female|neerja|veena|lekha|samantha|karen|aria|jenny|ava|emma|sonia|libby|uk english female)/i.test(name)) {
      score += 14;
    }
  } else {
    if (/(male|rishi|prabhat|daniel|ryan|andrew|guy|uk english male)/i.test(name)) {
      score += 14;
    }
  }

  // Penalize classic flat/robotic voices
  if (/(espeak|compact|fred|albert|bad news|bells|boing|bubbles|cellos|deranged|good news|hysterical|pipe|trinoids|whisper|zarvox|microsoft david|microsoft mark|microsoft zira)/i.test(name)) {
    score -= 90;
  }

  return score;
}

function pickBestKidsVoice(persona: VoiceName): SpeechSynthesisVoice | undefined {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return undefined;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return undefined;

  let best: SpeechSynthesisVoice | undefined;
  let bestScore = -Infinity;
  for (const v of voices) {
    const s = scoreVoiceForKids(v, persona);
    if (s > bestScore) {
      bestScore = s;
      best = v;
    }
  }
  return bestScore > -500 ? best : voices.find((v) => v.lang.toLowerCase().startsWith("en"));
}

/**
 * Splits story text into natural prosody phrases with per-phrase pitch, speed, and pause timing,
 * preserving exact word offsets so karaoke word highlighting stays synchronized.
 */
function buildProsodyChunks(
  text: string,
  mood: NarrationMood,
  persona: VoiceName
): ProsodyChunk[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const personaBasePitch =
    persona === "Fenrir" ? 0.96 : persona === "Puck" ? 1.12 : persona === "Zephyr" ? 1.03 : 1.08;
  const basePitch = mood === "calm" ? Math.min(1.02, personaBasePitch - 0.06) : personaBasePitch;

  // Group words into phrase chunks ending on punctuation, dialogue closes, or natural clause breaks
  const rawGroups: string[][] = [];
  let currentGroup: string[] = [];

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    currentGroup.push(w);

    const endsSentence = /[.!?]["”']?$/.test(w);
    const endsEllipsis = /\.\.\.["”']?$|—$/.test(w);
    const endsComma = /[,;:]["”']?$/.test(w) && currentGroup.length >= 4;
    const isLast = i === words.length - 1;

    if (endsSentence || endsEllipsis || endsComma || currentGroup.length >= 13 || isLast) {
      rawGroups.push(currentGroup);
      currentGroup = [];
    }
  }

  const chunks: ProsodyChunk[] = [];
  let wordCursor = 0;

  rawGroups.forEach((group, idx) => {
    const rawText = group.join(" ");
    const speechText = rawText.replace(/—/g, ", ").replace(/\.\.\./g, ".");
    const wordCount = group.length;

    const isQuestion = /\?["”']?$/.test(rawText);
    const isExclaim = /!["”']?$/.test(rawText);
    const isEllipsis = /\.\.\.|—/.test(rawText);
    const isDialogue = /["“”]/.test(rawText);
    const hasActionWord = EXCITED_SOUND_RE.test(rawText);

    // Expressive pitch contour & cadence per phrase
    let pitchOffset = 0;
    let rateMultiplier = 1.0;
    let pauseAfterMs = 170;

    if (mood === "calm") {
      // Gentle rising-then-settling bedtime lullaby cadence
      pitchOffset = isQuestion ? 0.07 : isDialogue ? 0.04 : idx % 2 === 0 ? 0.02 : -0.04;
      rateMultiplier = isEllipsis ? 0.84 : 0.88;
      pauseAfterMs = isExclaim || isQuestion ? 360 : isEllipsis ? 440 : /[.]$/.test(rawText) ? 330 : 180;
    } else {
      // Lively animated kids' storyteller cadence
      if (isExclaim && hasActionWord) {
        pitchOffset = 0.16;
        rateMultiplier = 1.07;
        pauseAfterMs = 310;
      } else if (isExclaim) {
        pitchOffset = 0.13;
        rateMultiplier = 1.04;
        pauseAfterMs = 300;
      } else if (isQuestion) {
        pitchOffset = 0.11;
        rateMultiplier = 0.97;
        pauseAfterMs = 350;
      } else if (isDialogue) {
        pitchOffset = /roar|papa|grandfather/i.test(rawText) ? -0.07 : 0.11;
        rateMultiplier = 1.01;
        pauseAfterMs = 260;
      } else if (isEllipsis) {
        pitchOffset = -0.04;
        rateMultiplier = 0.91;
        pauseAfterMs = 370;
      } else {
        // Subtle pitch wave so flat narration stays musical
        const wave = [0.02, 0.07, -0.02, 0.05];
        pitchOffset = wave[idx % wave.length];
        rateMultiplier = idx % 2 === 0 ? 0.99 : 0.95;
        pauseAfterMs = /[.]$/.test(rawText) ? 240 : 120;
      }
    }

    chunks.push({
      rawText,
      speechText,
      wordStart: wordCursor,
      wordCount,
      pitch: Math.max(0.78, Math.min(1.36, basePitch + pitchOffset)),
      rateMultiplier,
      pauseAfterMs,
    });

    wordCursor += wordCount;
  });

  return chunks;
}

export function useNarrator({
  voiceName,
  playbackRate = 1.0,
  allowAiVoice = false,
  onSceneEnd,
}: UseNarratorOptions) {
  const [isLoading, setIsLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeWordIndex, setActiveWordIndex] = useState<number>(-1);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [useBrowserVoice, setUseBrowserVoice] = useState(false);
  const [activeVoiceLabel, setActiveVoiceLabel] = useState<string>("Expressive Voice");
  const effectiveBrowserVoice = !allowAiVoice || useBrowserVoice;

  const clipUrlCacheRef = useRef<Map<string, string>>(new Map());
  const inFlightUrlRef = useRef<Map<string, Promise<string>>>(new Map());
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const wordTimelineRef = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);
  const browserTimersRef = useRef<number[]>([]);
  const playbackSessionRef = useRef(0);
  const onSceneEndRef = useRef(onSceneEnd);

  useEffect(() => {
    onSceneEndRef.current = onSceneEnd;
  }, [onSceneEnd]);

  // Pre-warm browser voices list (Chrome populates voices asynchronously)
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const refreshLabel = () => {
      const best = pickBestKidsVoice(voiceName);
      if (best) {
        setActiveVoiceLabel(best.name.replace(/Microsoft |Google |Online \(Natural\) /g, "").trim());
      }
    };
    refreshLabel();
    window.speechSynthesis.addEventListener("voiceschanged", refreshLabel);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", refreshLabel);
    };
  }, [voiceName]);

  const clearBrowserTimers = useCallback(() => {
    for (const id of browserTimersRef.current) {
      window.clearTimeout(id);
      window.clearInterval(id);
    }
    browserTimersRef.current = [];
  }, []);

  const stopRaf = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const syncWordHighlightLoop = useCallback(() => {
    const el = audioElRef.current;
    if (!el || el.paused) return;
    const dur = el.duration;
    const timeline = wordTimelineRef.current;
    if (dur && Number.isFinite(dur) && dur > 0 && timeline.length > 0) {
      const progress = Math.min(0.999, Math.max(0, el.currentTime / dur));
      const idx = timeline.findIndex((c) => progress <= c);
      setActiveWordIndex(idx === -1 ? timeline.length - 1 : idx);
    }
    rafRef.current = requestAnimationFrame(syncWordHighlightLoop);
  }, []);

  const attachAudioElement = useCallback(
    (el: HTMLAudioElement | null) => {
      if (audioElRef.current === el) return;
      audioElRef.current = el;
      if (!el) return;

      el.onplay = () => {
        if (el.src.startsWith("data:audio/wav")) return;
        setIsPlaying(true);
        setActiveWordIndex(0);
        stopRaf();
        rafRef.current = requestAnimationFrame(syncWordHighlightLoop);
      };

      el.onpause = () => {
        if (el.src.startsWith("data:audio/wav")) return;
        stopRaf();
        setIsPlaying(false);
      };

      el.onended = () => {
        if (el.src.startsWith("data:audio/wav")) return;
        stopRaf();
        setIsPlaying(false);
        setActiveWordIndex(-1);
        onSceneEndRef.current?.();
      };

      el.onerror = () => {
        if (el.src.startsWith("data:audio/wav")) return;
        stopRaf();
        setIsPlaying(false);
        setError("Audio could not play in this browser tab. Try clicking the audio player bar or Device Voice.");
      };
    },
    [stopRaf, syncWordHighlightLoop]
  );

  const stop = useCallback(() => {
    playbackSessionRef.current += 1;
    stopRaf();
    clearBrowserTimers();
    if (audioElRef.current) {
      audioElRef.current.pause();
      try {
        audioElRef.current.currentTime = 0;
      } catch {
        // Ignore if not loaded
      }
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
    setIsLoading(false);
    setActiveWordIndex(-1);
  }, [clearBrowserTimers, stopRaf]);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  useEffect(() => {
    if (audioElRef.current) {
      audioElRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  const fetchClipUrl = useCallback(
    async (cleanText: string, mood: NarrationMood, styleHint?: string): Promise<string> => {
      const cacheKey = `${voiceName}::${mood}::${cleanText}`;
      const cached = clipUrlCacheRef.current.get(cacheKey);
      if (cached) return cached;

      const existing = inFlightUrlRef.current.get(cacheKey);
      if (existing) return existing;

      const promise = (async () => {
        const headers = await getAuthHeaders();
        const response = await fetch("/api/tts", {
          method: "POST",
          headers,
          body: JSON.stringify({
            text: cleanText,
            voiceName,
            mood,
            style:
              styleHint ||
              (mood === "calm"
                ? "Warm, affectionate Indian bedtime storyteller speaking softly with gentle pauses and a soothing lullaby cadence for a sleepy 6-year-old."
                : "Animated, joyful Indian kids' storyteller with playful pitch highs and lows, crisp dramatic pauses before surprises, and warm hero energy for a 6-year-old."),
          }),
        });
        const data = await response.json();
        if (!response.ok || !data?.clipUrl) {
          throw new Error(data?.error || "Voice narrator could not generate audio right now.");
        }
        clipUrlCacheRef.current.set(cacheKey, data.clipUrl);
        return data.clipUrl as string;
      })();

      inFlightUrlRef.current.set(cacheKey, promise);
      try {
        return await promise;
      } finally {
        inFlightUrlRef.current.delete(cacheKey);
      }
    },
    [voiceName]
  );

  const speakWithBrowser = useCallback(
    (text: string, sessionId: number, mood: NarrationMood, leadDelayMs = 0) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setError("Device speech is not supported in this browser.");
        return;
      }

      clearBrowserTimers();
      window.speechSynthesis.cancel();
      window.speechSynthesis.resume();

      const chunks = buildProsodyChunks(text, mood, voiceName);
      if (chunks.length === 0) return;

      const preferred = pickBestKidsVoice(voiceName);
      setIsPlaying(true);
      setActiveWordIndex(0);

      const speakChunk = (chunkIdx: number) => {
        if (playbackSessionRef.current !== sessionId) return;
        const chunk = chunks[chunkIdx];
        if (!chunk) {
          setIsPlaying(false);
          setActiveWordIndex(-1);
          onSceneEndRef.current?.();
          return;
        }

        const utterance = new SpeechSynthesisUtterance(chunk.speechText);
        if (preferred) utterance.voice = preferred;
        utterance.pitch = chunk.pitch;
        utterance.rate = Math.max(0.75, Math.min(1.25, playbackRate * chunk.rateMultiplier));
        utterance.volume = 1.0;

        let boundaryFired = false;
        setActiveWordIndex(chunk.wordStart);

        // Gentle fallback timer in case an OS voice does not emit word boundary events
        const approxMsPerWord = Math.max(210, Math.round(330 / utterance.rate));
        let fallbackStep = 0;
        const fallbackInterval = window.setInterval(() => {
          if (playbackSessionRef.current !== sessionId || boundaryFired) {
            window.clearInterval(fallbackInterval);
            return;
          }
          fallbackStep += 1;
          if (fallbackStep < chunk.wordCount) {
            setActiveWordIndex(chunk.wordStart + fallbackStep);
          } else {
            window.clearInterval(fallbackInterval);
          }
        }, approxMsPerWord);
        browserTimersRef.current.push(fallbackInterval);

        utterance.onboundary = (event) => {
          if (playbackSessionRef.current !== sessionId) return;
          if (event.name === "word") {
            boundaryFired = true;
            const prefix = chunk.speechText.slice(0, event.charIndex).trim();
            const localIdx = prefix ? prefix.split(/\s+/).length : 0;
            const clampedLocal = Math.min(chunk.wordCount - 1, localIdx);
            setActiveWordIndex(chunk.wordStart + clampedLocal);
          }
        };

        utterance.onend = () => {
          window.clearInterval(fallbackInterval);
          if (playbackSessionRef.current !== sessionId) return;
          if (chunkIdx + 1 >= chunks.length) {
            setIsPlaying(false);
            setActiveWordIndex(-1);
            onSceneEndRef.current?.();
            return;
          }
          const pauseTimer = window.setTimeout(() => {
            speakChunk(chunkIdx + 1);
          }, chunk.pauseAfterMs);
          browserTimersRef.current.push(pauseTimer);
        };

        utterance.onerror = () => {
          window.clearInterval(fallbackInterval);
          if (playbackSessionRef.current !== sessionId) return;
          setIsPlaying(false);
          setActiveWordIndex(-1);
        };

        window.speechSynthesis.speak(utterance);
      };

      if (leadDelayMs > 0) {
        const leadTimer = window.setTimeout(() => speakChunk(0), leadDelayMs);
        browserTimersRef.current.push(leadTimer);
      } else {
        speakChunk(0);
      }
    },
    [clearBrowserTimers, playbackRate, voiceName]
  );

  const speak = useCallback(
    async (text: string, options?: string | SpeakOptions) => {
      soundEngine.unlockAndGetContext();
      const sessionId = ++playbackSessionRef.current;
      stopRaf();
      clearBrowserTimers();
      setError(null);

      const cleanText = text.trim();
      if (!cleanText) return;

      const resolvedOpts: SpeakOptions =
        typeof options === "string" ? { style: options } : options ?? {};
      const mood: NarrationMood = resolvedOpts.mood ?? "exciting";
      const leadDelayMs = resolvedOpts.leadDelayMs ?? 0;

      // Compute weighted word timeline for smooth karaoke sync with AI audio clips
      const words = cleanText.split(/\s+/);
      const weights = words.map((w) => {
        const base = Math.max(2, w.replace(/[^a-zA-Z0-9]/g, "").length) + 1.4;
        const pauseWeight = /[.!?]["”']?$/.test(w) ? 2.6 : /[,;:—]$/.test(w) ? 1.2 : 0;
        return base + pauseWeight;
      });
      const totalWeight = weights.reduce((acc, w) => acc + w, 0);
      const cumulative: number[] = [];
      let running = 0;
      for (const w of weights) {
        running += w / totalWeight;
        cumulative.push(running);
      }
      wordTimelineRef.current = cumulative;

      if (effectiveBrowserVoice) {
        if (audioElRef.current) audioElRef.current.pause();
        speakWithBrowser(cleanText, sessionId, mood, leadDelayMs);
        return;
      }

      // Synchronously prime the mounted <audio> element inside the click gesture BEFORE awaiting fetch!
      const el = audioElRef.current;
      if (el) {
        el.muted = false;
        el.volume = 1.0;
        if (!el.src || !el.src.includes("/api/tts/audio/")) {
          el.src = SILENT_WAV_DATA_URI;
          void el.play().catch(() => {});
        }
      }

      try {
        const cacheKey = `${voiceName}::${mood}::${cleanText}`;
        if (!clipUrlCacheRef.current.has(cacheKey)) {
          setIsLoading(true);
        }

        const clipUrl = await fetchClipUrl(cleanText, mood, resolvedOpts.style);
        if (playbackSessionRef.current !== sessionId) return;

        setIsLoading(false);
        setAudioUrl(clipUrl);

        const targetEl = audioElRef.current;
        if (targetEl) {
          targetEl.muted = false;
          targetEl.volume = 1.0;
          targetEl.playbackRate = playbackRate;
          if (!targetEl.src.endsWith(clipUrl)) {
            targetEl.src = clipUrl;
            targetEl.load();
          } else {
            targetEl.currentTime = 0;
          }

          try {
            await targetEl.play();
          } catch {
            setIsPlaying(false);
            setError("Voice clip is ready! Tap the Play button on the audio player bar below to hear it.");
          }
        }
      } catch (err) {
        if (playbackSessionRef.current !== sessionId) return;
        setIsLoading(false);
        setIsPlaying(false);
        const msg = err instanceof Error ? err.message : "Failed to load AI voice narration.";
        setError(msg);
      }
    },
    [clearBrowserTimers, effectiveBrowserVoice, fetchClipUrl, playbackRate, speakWithBrowser, stopRaf, voiceName]
  );

  const speakWord = useCallback(
    (word: string) => {
      soundEngine.unlockAndGetContext();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        clearBrowserTimers();
        window.speechSynthesis.cancel();
        window.speechSynthesis.resume();
        const u = new SpeechSynthesisUtterance(word);
        u.rate = 0.88;
        u.pitch = 1.12;
        u.volume = 1.0;
        const preferred = pickBestKidsVoice(voiceName);
        if (preferred) u.voice = preferred;
        window.speechSynthesis.speak(u);
      }
    },
    [clearBrowserTimers, voiceName]
  );

  return {
    audioRef: attachAudioElement,
    audioUrl,
    isLoading,
    isPlaying,
    activeWordIndex,
    error,
    activeVoiceLabel,
    useBrowserVoice: effectiveBrowserVoice,
    setUseBrowserVoice,
    speak,
    speakWord,
    stop,
  };
}
