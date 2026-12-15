import { useCallback, useEffect, useRef, useState } from "react";
import { getAuthHeaders } from "../lib/authHeaders";
import { soundEngine } from "../lib/soundEngine";
import type { VoiceName } from "../types/story";

interface UseNarratorOptions {
  voiceName: VoiceName;
  playbackRate?: number;
  allowAiVoice?: boolean;
  onSceneEnd?: () => void;
}

// 44-byte valid 1-sample silent WAV used to synchronously prime <audio> inside user clicks
const SILENT_WAV_DATA_URI =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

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
  const effectiveBrowserVoice = !allowAiVoice || useBrowserVoice;

  const clipUrlCacheRef = useRef<Map<string, string>>(new Map());
  const inFlightUrlRef = useRef<Map<string, Promise<string>>>(new Map());
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const wordTimelineRef = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);
  const playbackSessionRef = useRef(0);
  const onSceneEndRef = useRef(onSceneEnd);

  useEffect(() => {
    onSceneEndRef.current = onSceneEnd;
  }, [onSceneEnd]);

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
        // Ignore the tiny 1-sample silent priming clip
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
  }, [stopRaf]);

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
    async (cleanText: string, styleHint?: string): Promise<string> => {
      const cacheKey = `${voiceName}::${cleanText}`;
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
            style:
              styleHint ||
              "Warm, expressive Indian bedtime storyteller speaking clearly with friendly rhythm to a bright 6-year-old boy",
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
    (text: string, sessionId: number) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setError("Device speech is not supported in this browser.");
        return;
      }
      window.speechSynthesis.cancel();
      window.speechSynthesis.resume();

      const words = text.trim().split(/\s+/);
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = Math.max(0.75, Math.min(1.25, playbackRate * 0.95));
      utterance.pitch = 1.05;
      utterance.volume = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => v.lang.toLowerCase().includes("en-in")) ||
        voices.find((v) => v.lang.toLowerCase().startsWith("en"));
      if (preferred) utterance.voice = preferred;

      utterance.onstart = () => {
        if (playbackSessionRef.current !== sessionId) return;
        setIsPlaying(true);
        setActiveWordIndex(0);
      };

      utterance.onboundary = (event) => {
        if (playbackSessionRef.current !== sessionId) return;
        if (event.name === "word") {
          const prefix = text.slice(0, event.charIndex).trim();
          const idx = prefix ? prefix.split(/\s+/).length : 0;
          setActiveWordIndex(Math.min(words.length - 1, idx));
        }
      };

      utterance.onend = () => {
        if (playbackSessionRef.current !== sessionId) return;
        setIsPlaying(false);
        setActiveWordIndex(-1);
        onSceneEndRef.current?.();
      };

      utterance.onerror = () => {
        if (playbackSessionRef.current !== sessionId) return;
        setIsPlaying(false);
        setActiveWordIndex(-1);
      };

      window.speechSynthesis.speak(utterance);
    },
    [playbackRate]
  );

  const speak = useCallback(
    async (text: string, styleHint?: string) => {
      soundEngine.unlockAndGetContext();
      const sessionId = ++playbackSessionRef.current;
      stopRaf();
      setError(null);

      const cleanText = text.trim();
      if (!cleanText) return;

      // Compute weighted word timeline for smooth karaoke sync
      const words = cleanText.split(/\s+/);
      const weights = words.map((w) => Math.max(2, w.replace(/[^a-zA-Z0-9]/g, "").length) + 1.4);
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
        speakWithBrowser(cleanText, sessionId);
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
        const cacheKey = `${voiceName}::${cleanText}`;
        if (!clipUrlCacheRef.current.has(cacheKey)) {
          setIsLoading(true);
        }

        const clipUrl = await fetchClipUrl(cleanText, styleHint);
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
            // If browser autoplay still paused it inside an iframe, the native audio bar is visible right below!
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
    [effectiveBrowserVoice, fetchClipUrl, playbackRate, speakWithBrowser, stopRaf, voiceName]
  );

  const speakWord = useCallback((word: string) => {
    soundEngine.unlockAndGetContext();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.resume();
      const u = new SpeechSynthesisUtterance(word);
      u.rate = 0.85;
      u.volume = 1.0;
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => v.lang.toLowerCase().includes("en-in")) ||
        voices.find((v) => v.lang.toLowerCase().startsWith("en"));
      if (preferred) u.voice = preferred;
      window.speechSynthesis.speak(u);
    }
  }, []);

  return {
    audioRef: attachAudioElement,
    audioUrl,
    isLoading,
    isPlaying,
    activeWordIndex,
    error,
    useBrowserVoice: effectiveBrowserVoice,
    setUseBrowserVoice,
    speak,
    speakWord,
    stop,
  };
}
