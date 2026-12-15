import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const isProd = process.env.NODE_ENV === "production";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Dedicated v1beta client for Gemini 3.8 TTS (speechConfig / speechMetadata)
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const ALLOWED_VOICES = new Set(["Kore", "Puck", "Fenrir", "Zephyr", "Charon"]);
const ALLOWED_ARTWORK_KEYS = [
  "red_thar_patience",
  "dholak_turbo_rhythm",
  "traffic_captain_manners",
  "garage_teamwork_sharing",
  "midnight_engine_bedtime",
  "honest_mechanic_truth",
] as const;

function pickArtworkKey(interest: string, habitFocus: string): string {
  const combined = `${interest} ${habitFocus}`.toLowerCase();
  if (combined.includes("sleep") || combined.includes("bedtime") || combined.includes("brush")) {
    return "midnight_engine_bedtime";
  }
  if (combined.includes("dholak") || combined.includes("haryanvi") || combined.includes("music") || combined.includes("rhythm")) {
    return "dholak_turbo_rhythm";
  }
  if (combined.includes("traffic") || combined.includes("polite") || combined.includes("elder") || combined.includes("respect")) {
    return "traffic_captain_manners";
  }
  if (combined.includes("share") || combined.includes("team") || combined.includes("friend") || combined.includes("garage")) {
    return "garage_teamwork_sharing";
  }
  if (combined.includes("honest") || combined.includes("truth") || combined.includes("listen") || combined.includes("anger")) {
    return "honest_mechanic_truth";
  }
  return ALLOWED_ARTWORK_KEYS[0];
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  // Health check
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  // Generate personalized Indian bedtime story with Read-Along vocabulary & parent talk prompts
  app.post("/api/stories/generate", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error: "GEMINI_API_KEY is not configured. Please check your Settings > Secrets panel.",
        });
      }

      const rawName = typeof req.body?.childName === "string" ? req.body.childName.trim() : "Aarav";
      const childName = rawName.slice(0, 32) || "Aarav";
      const childAge = Math.min(12, Math.max(3, Number(req.body?.childAge) || 6));
      const interest =
        typeof req.body?.interest === "string" && req.body.interest.trim()
          ? req.body.interest.trim().slice(0, 80)
          : "Mahindra Thar & fast cars";
      const habitFocus =
        typeof req.body?.habitFocus === "string" && req.body.habitFocus.trim()
          ? req.body.habitFocus.trim().slice(0, 80)
          : "Listening patiently and speaking politely";
      const storyStyle =
        typeof req.body?.storyStyle === "string" && req.body.storyStyle.trim()
          ? req.body.storyStyle.trim().slice(0, 60)
          : "Haryanvi rhythm & desi car adventure";
      const languageFlavor =
        typeof req.body?.languageFlavor === "string" && req.body.languageFlavor.trim()
          ? req.body.languageFlavor.trim().slice(0, 50)
          : "Warm English with playful Hinglish words";

      const prompt = `Create an engaging, rhythmic bedtime audio-visual story for a smart ${childAge}-year-old Indian child named ${childName} growing up in a warm Indian middle-class family.

Theme / Child's Favourite Interest: ${interest}
Behavioural / Communication / Good Habit Lesson: ${habitFocus}
Storytelling Vibe: ${storyStyle}
Language Style: ${languageFlavor}

Requirements:
- Exactly 4 short, punchy scenes so the child stays hooked like a Shorts reel and winds down peacefully by Scene 4.
- Each scene's narration must be 35 to 55 words, written to be read aloud expressively. Use short crisp sentences, vivid Indian neighborhood details (veranda, mustard fields, steel tumblers, gully cricket, red SUV, dholak beats, Dadi/Papa/Maa), and musical cadence (like a playful Haryanvi beat or cheerful rhyme hook where it fits).
- Scene 4 MUST feel calming and bedtime-ready so the child feels proud and sleepy.
- Include 4 "smartWords" that actually appear verbatim inside the scene narrations, with kid-friendly syllable phonics (e.g. "pa-tience"), simple English meaning, and a friendly Hinglish hint.
- Include a 2-option "choiceMission" where the child chooses the wiser real-life response to a relatable moment from the story.
- Include a short 1-sentence "bedtimePledge" the child can say aloud with Papa or Maa.`;

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            "You are an acclaimed Indian children's storybook author and early-childhood communication coach. Write warm, joyful, respectful, zero-preachy bedtime stories tailored for bright Indian 5-8 year olds. Never include scary elements or moral lecturing; make good habits feel heroic and cool.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: "Catchy 3-7 word story title" },
              subtitle: { type: Type.STRING, description: "One crisp sentence teasing the adventure" },
              moralSummary: { type: Type.STRING, description: "One warm sentence summarizing the skill learned" },
              rhythmTempo: {
                type: Type.STRING,
                enum: ["upbeat", "bouncy", "calm"],
                description: "Suggested dholak/bedtime rhythm pace",
              },
              bedtimePledge: {
                type: Type.STRING,
                description: "A cheerful 1-sentence pledge starting with 'Tonight I will...' or 'Tomorrow I will...'",
              },
              scenes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    sceneTitle: { type: Type.STRING },
                    narration: { type: Type.STRING },
                    soundCue: {
                      type: Type.STRING,
                      enum: ["car_rev", "horn", "dholak", "chime", "lullaby"],
                    },
                    parentTalkPrompt: {
                      type: Type.STRING,
                      description: "Short open-ended question parent can ask after this scene to build communication",
                    },
                  },
                  required: ["sceneTitle", "narration", "soundCue", "parentTalkPrompt"],
                },
              },
              smartWords: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    word: { type: Type.STRING },
                    phonics: { type: Type.STRING },
                    meaning: { type: Type.STRING },
                    hinglishHint: { type: Type.STRING },
                  },
                  required: ["word", "phonics", "meaning", "hinglishHint"],
                },
              },
              choiceMission: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  options: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        text: { type: Type.STRING },
                        outcome: { type: Type.STRING },
                        isBestChoice: { type: Type.BOOLEAN },
                      },
                      required: ["text", "outcome", "isBestChoice"],
                    },
                  },
                },
                required: ["question", "options"],
              },
            },
            required: [
              "title",
              "subtitle",
              "moralSummary",
              "rhythmTempo",
              "bedtimePledge",
              "scenes",
              "smartWords",
              "choiceMission",
            ],
          },
        },
      });

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        return res.status(502).json({ error: "Story generator returned an empty response." });
      }

      const parsed = JSON.parse(rawText);
      const artworkKey = pickArtworkKey(interest, habitFocus);

      res.json({
        story: {
          ...parsed,
          habitFocus,
          interest,
          artworkKey,
        },
      });
    } catch (error: unknown) {
      console.error("Story generation error:", error);
      const message = error instanceof Error ? error.message : "Failed to generate story.";
      res.status(500).json({ error: message });
    }
  });

  // Extract pure standard 44-byte RIFF PCM WAV (strips trailing C2PA/JUMBF chunks that break some browser decoders)
  function stripToStandardWav(rawWav: Buffer): Buffer {
    if (rawWav.length < 44 || rawWav.subarray(0, 4).toString("ascii") !== "RIFF") {
      return rawWav;
    }
    let sampleRate = 24000;
    let numChannels = 1;
    let bitsPerSample = 16;
    let pcmData: Buffer | null = null;

    let offset = 12;
    while (offset + 8 <= rawWav.length) {
      const chunkId = rawWav.subarray(offset, offset + 4).toString("ascii");
      const chunkSize = rawWav.readUInt32LE(offset + 4);
      const bodyStart = offset + 8;
      const bodyEnd = Math.min(rawWav.length, bodyStart + chunkSize);

      if (chunkId === "fmt " && chunkSize >= 16 && bodyEnd >= bodyStart + 16) {
        numChannels = rawWav.readUInt16LE(bodyStart + 2);
        sampleRate = rawWav.readUInt32LE(bodyStart + 4);
        bitsPerSample = rawWav.readUInt16LE(bodyStart + 14);
      } else if (chunkId === "data") {
        pcmData = rawWav.subarray(bodyStart, bodyEnd);
        break;
      }

      // RIFF chunks are word-aligned (padded to even byte boundary)
      offset = bodyStart + chunkSize + (chunkSize % 2);
    }

    if (!pcmData || pcmData.length === 0) {
      return rawWav;
    }

    const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
    const blockAlign = (numChannels * bitsPerSample) / 8;
    const header = Buffer.alloc(44);
    header.write("RIFF", 0, "ascii");
    header.writeUInt32LE(36 + pcmData.length, 4);
    header.write("WAVE", 8, "ascii");
    header.write("fmt ", 12, "ascii");
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20); // PCM
    header.writeUInt16LE(numChannels, 22);
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(byteRate, 28);
    header.writeUInt16LE(blockAlign, 32);
    header.writeUInt16LE(bitsPerSample, 34);
    header.write("data", 36, "ascii");
    header.writeUInt32LE(pcmData.length, 40);

    return Buffer.concat([header, pcmData]);
  }

  // In-memory LRU cache + in-flight deduplication for TTS to conserve Gemini TTS RPM quota
  interface CachedClip {
    clipId: string;
    wavBuffer: Buffer;
  }
  const ttsCache = new Map<string, CachedClip>();
  const ttsClipById = new Map<string, Buffer>();
  const ttsInFlight = new Map<string, Promise<CachedClip>>();
  const MAX_TTS_CACHE = 60;
  let clipCounter = 0;

  // Serve cached WAV clips directly over HTTP with Byte-Range support for universal <audio> playback
  app.get("/api/tts/audio/:clipId", (req, res) => {
    const clipId = req.params.clipId;
    const wav = ttsClipById.get(clipId);
    if (!wav) {
      return res.status(404).send("Audio clip not found");
    }

    const total = wav.length;
    const range = req.headers.range;
    res.setHeader("Content-Type", "audio/wav");
    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("Cache-Control", "public, max-age=3600");

    if (range) {
      const match = range.match(/bytes=(\d+)-(\d*)/);
      if (match) {
        const start = parseInt(match[1], 10);
        const end = match[2] ? Math.min(total - 1, parseInt(match[2], 10)) : total - 1;
        if (start >= total || start > end) {
          res.status(416).setHeader("Content-Range", `bytes */${total}`).end();
          return;
        }
        res.status(206);
        res.setHeader("Content-Range", `bytes ${start}-${end}/${total}`);
        res.setHeader("Content-Length", String(end - start + 1));
        res.end(wav.subarray(start, end + 1));
        return;
      }
    }

    res.status(200);
    res.setHeader("Content-Length", String(total));
    res.end(wav);
  });

  // Generate expressive bedtime audio narration via Gemini 3.8 Flash Lite TTS
  app.post("/api/tts", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error: "GEMINI_API_KEY is not configured. Please check your Settings > Secrets panel.",
        });
      }

      const rawText = typeof req.body?.text === "string" ? req.body.text.trim() : "";
      if (!rawText) {
        return res.status(400).json({ error: "Text is required for audio narration." });
      }
      const text = rawText.slice(0, 1600);

      const requestedVoice = typeof req.body?.voiceName === "string" ? req.body.voiceName : "Kore";
      const voiceName = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : "Kore";
      const style =
        typeof req.body?.style === "string" && req.body.style.trim()
          ? req.body.style.trim().slice(0, 140)
          : "Warm, expressive Indian bedtime storyteller speaking clearly and playfully to a bright 6-year-old boy";

      const cacheKey = `${voiceName}::${text}`;
      const cached = ttsCache.get(cacheKey);
      if (cached) {
        return res.json({
          clipUrl: `/api/tts/audio/${cached.clipId}`,
          mimeType: "audio/wav",
          cached: true,
        });
      }

      let pending = ttsInFlight.get(cacheKey);
      if (!pending) {
        pending = (async () => {
          const response = await ttsAi.models.generateContent({
            model: "gemini-3.8-flash-lite-tts",
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text,
                    speechMetadata: {
                      style,
                    },
                  },
                ],
              },
            ],
            config: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
            },
          });

          const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
          if (!base64Audio) {
            throw new Error("Narrator did not return audio data.");
          }

          const rawBuf = Buffer.from(base64Audio, "base64");
          const cleanWav = stripToStandardWav(rawBuf);
          const clipId = `clip_${Date.now()}_${++clipCounter}`;

          if (ttsCache.size >= MAX_TTS_CACHE) {
            const oldestKey = ttsCache.keys().next().value;
            if (oldestKey) {
              const oldClip = ttsCache.get(oldestKey);
              if (oldClip) ttsClipById.delete(oldClip.clipId);
              ttsCache.delete(oldestKey);
            }
          }
          const entry: CachedClip = { clipId, wavBuffer: cleanWav };
          ttsCache.set(cacheKey, entry);
          ttsClipById.set(clipId, cleanWav);
          return entry;
        })();

        ttsInFlight.set(cacheKey, pending);
        pending.finally(() => {
          ttsInFlight.delete(cacheKey);
        });
      }

      const clip = await pending;
      res.json({
        clipUrl: `/api/tts/audio/${clip.clipId}`,
        mimeType: "audio/wav",
      });
    } catch (error: unknown) {
      const rawMessage = error instanceof Error ? error.message : String(error);
      const isRateLimited =
        rawMessage.includes("429") ||
        rawMessage.includes("RESOURCE_EXHAUSTED") ||
        rawMessage.toLowerCase().includes("quota");

      if (isRateLimited) {
        const retryMatch = rawMessage.match(/retry in (\d+)/i) || rawMessage.match(/retryDelay":"(\d+)s"/i);
        const retrySeconds = retryMatch ? Number(retryMatch[1]) : 20;
        console.warn(`TTS rate-limited (429), retry after ~${retrySeconds}s`);
        return res.status(429).json({
          error: `AI Voice narrator hit the free-tier limit (3 clips/min). Wait ~${retrySeconds}s, tap 'Use Device Voice' for instant narration, or add a billing-enabled key in Settings > Secrets.`,
          retryAfterSeconds: retrySeconds,
        });
      }

      console.error("TTS generation error:", error);
      res.status(500).json({ error: rawMessage || "Failed to generate voice narration." });
    }
  });

  // Generate fresh daily trivia quiz questions mixing car facts & moral stories for kids
  app.post("/api/quiz/generate", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error: "GEMINI_API_KEY is not configured. Please check your Settings > Secrets panel.",
        });
      }

      const rawName = typeof req.body?.childName === "string" ? req.body.childName.trim() : "Aarav";
      const childName = rawName.slice(0, 32) || "Aarav";
      const childAge = Math.min(12, Math.max(4, Number(req.body?.childAge) || 6));
      const topic =
        typeof req.body?.topic === "string" && req.body.topic.trim()
          ? req.body.topic.trim().slice(0, 60)
          : "Cars, Indian Moral Stories, and Good Habits";

      const prompt = `Create 5 fun, super-engaging multiple-choice trivia quiz questions for a bright ${childAge}-year-old Indian child named ${childName}.
Topic focus: ${topic} (mix cool car & road-safety facts with relatable moral story / good habit dilemmas in an Indian family setting).

Rules:
- Keep each question short, playful, and easy to read aloud (1-2 sentences).
- Exactly 4 short answer options per question, with exactly 1 clearly correct answer (correctIndex 0-3).
- Include a joyful 1-2 sentence "funFact" explaining the answer with warm Hinglish cheer (like "Shabash!" or "Wah!").
- Category must be one of: "car_facts", "moral_stories", or "desi_habits".`;

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            "You are a cheerful Indian kids edtech quizmaster. Write factually accurate, age-appropriate, encouraging trivia questions for 5-8 year olds.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    category: {
                      type: Type.STRING,
                      enum: ["car_facts", "moral_stories", "desi_habits"],
                    },
                    question: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    correctIndex: { type: Type.INTEGER },
                    funFact: { type: Type.STRING },
                  },
                  required: ["category", "question", "options", "correctIndex", "funFact"],
                },
              },
            },
            required: ["questions"],
          },
        },
      });

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        return res.status(502).json({ error: "Quiz generator returned an empty response." });
      }
      const parsed = JSON.parse(rawText);
      res.json({ questions: parsed.questions ?? [] });
    } catch (error: unknown) {
      console.error("Quiz generation error:", error);
      const message = error instanceof Error ? error.message : "Failed to generate trivia quiz.";
      res.status(500).json({ error: message });
    }
  });

  // Mount Vite middleware in dev or serve built assets in production
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`KahaniGully server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
