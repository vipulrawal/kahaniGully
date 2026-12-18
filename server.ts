import "dotenv/config";
import crypto from "crypto";
import fs from "fs";
import http from "http";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === "production";

// Load Firebase projectId from local config for strict JWT audience/issuer validation
let FIREBASE_PROJECT_ID = "";
try {
  const cfgRaw = fs.readFileSync(path.resolve(__dirname, "firebase-applet-config.json"), "utf8");
  const cfg = JSON.parse(cfgRaw) as { projectId?: string };
  FIREBASE_PROJECT_ID = cfg.projectId || "";
} catch {
  FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || "";
}

const ALLOWED_AI_OWNER_EMAILS = new Set(
  (process.env.AI_OWNER_EMAIL || "vipulrawal@gmail.com")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
);

const GOOGLE_CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

let cachedCerts: Record<string, string> = {};
let certsExpireAt = 0;

async function getFirebasePublicCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && Object.keys(cachedCerts).length > 0 && now < certsExpireAt) {
    return cachedCerts;
  }
  const resp = await fetch(GOOGLE_CERTS_URL);
  if (!resp.ok) {
    throw new Error("Could not fetch Firebase Auth signing certificates.");
  }
  const data = (await resp.json()) as Record<string, string>;
  const cacheControl = resp.headers.get("cache-control") || "";
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) : 3600;
  cachedCerts = data;
  certsExpireAt = now + maxAgeSec * 1000;
  return cachedCerts;
}

interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const jsonStr = Buffer.from(segment, "base64url").toString("utf8");
  return JSON.parse(jsonStr) as T;
}

async function verifyFirebaseIdToken(token: string): Promise<VerifiedFirebaseUser> {
  if (!FIREBASE_PROJECT_ID) {
    throw new Error("Firebase project ID is not configured on the server.");
  }
  const parts = token.split(".");
  if (parts.length !== 3) {
    throw new Error("Malformed auth token.");
  }
  const [headerB64, payloadB64, signatureB64] = parts;
  const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(headerB64);
  if (header.alg !== "RS256" || !header.kid) {
    throw new Error("Unsupported auth token algorithm.");
  }

  let certs = await getFirebasePublicCerts(false);
  let certPem = certs[header.kid];
  if (!certPem) {
    certs = await getFirebasePublicCerts(true);
    certPem = certs[header.kid];
  }
  if (!certPem) {
    throw new Error("Auth signing key not recognized.");
  }

  const verifier = crypto.createVerify("RSA-SHA256");
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const signatureBuf = Buffer.from(signatureB64, "base64url");
  if (!verifier.verify(certPem, signatureBuf)) {
    throw new Error("Invalid auth token signature.");
  }

  const payload = decodeBase64UrlJson<{
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    auth_time?: number;
    email?: string;
    email_verified?: boolean;
  }>(payloadB64);

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIss = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;
  if (payload.aud !== FIREBASE_PROJECT_ID || payload.iss !== expectedIss) {
    throw new Error("Auth token audience or issuer mismatch.");
  }
  if (typeof payload.sub !== "string" || payload.sub.length === 0) {
    throw new Error("Auth token missing subject.");
  }
  if (typeof payload.exp !== "number" || payload.exp <= nowSec) {
    throw new Error("Auth token has expired.");
  }
  if (typeof payload.iat !== "number" || payload.iat > nowSec + 60) {
    throw new Error("Auth token issued in the future.");
  }

  return {
    uid: payload.sub,
    email: typeof payload.email === "string" ? payload.email.toLowerCase() : "",
    emailVerified: payload.email_verified === true,
  };
}

function isAllowedAiOwner(user: VerifiedFirebaseUser): boolean {
  return user.emailVerified && Boolean(user.email) && ALLOWED_AI_OWNER_EMAILS.has(user.email);
}

function extractBearerToken(req: express.Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== "string") return null;
  if (!authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

async function requireAiOwner(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({
      error: "Please sign in with the family owner account to use AI generation.",
      code: "AI_OWNER_REQUIRED",
    });
  }
  try {
    const user = await verifyFirebaseIdToken(token);
    if (!isAllowedAiOwner(user)) {
      return res.status(403).json({
        error:
          "AI generation is locked to the app owner to protect personal AI limits. All built-in stories, Trivia Quiz, Safe Shorts, and free Device Voice remain open for everyone!",
        code: "AI_OWNER_ONLY",
      });
    }
    return next();
  } catch {
    return res.status(401).json({
      error: "Your sign-in session could not be verified. Please sign in again.",
      code: "INVALID_TOKEN",
    });
  }
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Dedicated v1beta client for Gemini 3.8 TTS (speech_config / speech_metadata)
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

interface StorySpeechSegment {
  speaker: "Narrator" | "Hero";
  text: string;
}

/**
 * Turns plain scene narration into a lively, human audio performance:
 * - Inserts gentle breathing pauses (<breath>) and subtle excitement cues (<laugh>/<gasp>)
 *   without altering visible story words.
 * - Splits quoted character speech ("...") into a distinct Hero speaker track when not a sleepy lullaby.
 */
function buildExpressiveStoryScript(rawText: string, mood: "exciting" | "calm"): {
  segments: StorySpeechSegment[];
  isMultiSpeaker: boolean;
} {
  const clean = rawText.replace(/\s+/g, " ").trim();
  const addProsody = (segmentText: string, isHeroLine: boolean): string => {
    let out = segmentText
      .replace(/—/g, "... ")
      .replace(/\.\s+/g, ". <breath> ")
      .replace(/\?\s+/g, "? <breath> ");

    if (mood === "calm") {
      out = out.replace(/!\s+/g, "... <breath> ");
      return out;
    }

    if (isHeroLine) {
      out = `<gasp> ${out}`;
    }
    out = out.replace(/!\s+/g, "! <breath> ");
    if (/shabash|wah|hurray|haha|giggle/i.test(out)) {
      out = `${out} <laugh>`;
    }
    return out;
  };

  if (mood === "calm") {
    return {
      segments: [{ speaker: "Narrator", text: addProsody(clean, false) }],
      isMultiSpeaker: false,
    };
  }

  // Split quoted dialogue so characters like Sheru Bhai / Papa pop with a distinct playful voice
  const parts = clean.split(/("[^"]{4,180}")/g).map((p) => p.trim()).filter(Boolean);
  const segments: StorySpeechSegment[] = [];
  for (const part of parts) {
    const isQuote = part.startsWith('"') && part.endsWith('"');
    const stripped = isQuote ? part.slice(1, -1).trim() : part;
    if (!stripped) continue;
    segments.push({
      speaker: isQuote ? "Hero" : "Narrator",
      text: addProsody(stripped, isQuote),
    });
  }

  const hasHero = segments.some((s) => s.speaker === "Hero");
  const hasNarrator = segments.some((s) => s.speaker === "Narrator");
  return {
    segments: segments.length > 0 ? segments : [{ speaker: "Narrator", text: addProsody(clean, false) }],
    isMultiSpeaker: hasHero && hasNarrator && segments.length <= 8,
  };
}

const ALLOWED_VOICES = new Set(["Kore", "Puck", "Fenrir", "Zephyr", "Charon"]);
const ALLOWED_ARTWORK_KEYS = [
  "sheru_bhai_thar",
  "sheru_bhai_vlog",
  "sheru_bhai_garage",
  "red_thar_patience",
  "dholak_turbo_rhythm",
  "traffic_captain_manners",
  "garage_teamwork_sharing",
  "midnight_engine_bedtime",
  "honest_mechanic_truth",
] as const;

function pickArtworkKey(interest: string, habitFocus: string): string {
  const combined = `${interest} ${habitFocus}`.toLowerCase();
  if (combined.includes("vlog") || combined.includes("camera") || combined.includes("video")) {
    return "sheru_bhai_vlog";
  }
  if (
    (combined.includes("sheru") || combined.includes("lion")) &&
    (combined.includes("sleep") || combined.includes("bedtime") || combined.includes("brush") || combined.includes("garage"))
  ) {
    return "sheru_bhai_garage";
  }
  if (combined.includes("sheru") || combined.includes("lion")) {
    return "sheru_bhai_thar";
  }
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
  return "red_thar_patience";
}

async function startServer() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(express.json({ limit: "1mb" }));

  // Health check
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  // Check whether the currently signed-in user is authorized for owner-only AI generation
  app.get("/api/auth/ai-access", async (req, res) => {
    const token = extractBearerToken(req);
    if (!token) {
      return res.json({ allowed: false });
    }
    try {
      const user = await verifyFirebaseIdToken(token);
      return res.json({ allowed: isAllowedAiOwner(user) });
    } catch {
      return res.json({ allowed: false });
    }
  });

  // Generate personalized Indian bedtime story with Read-Along vocabulary & parent talk prompts (Owner-only)
  app.post("/api/stories/generate", requireAiOwner, async (req, res) => {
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
- Feature fun hero characters like **Sheru Bhai** (cool, kind lion big-brother in sunglasses & red hoodie) whenever the theme mentions Sheru Bhai, lions, cars, or family vlogs!
- Each scene's narration must be 35 to 55 words, written to be read aloud expressively. Use short crisp sentences, vivid Indian neighborhood details (veranda, mustard fields, steel tumblers, gully cricket, red SUV, dholak beats, Dadi/Papa/Maa), and musical cadence (like a playful Haryanvi beat or cheerful rhyme hook where it fits).
- Scene 4 MUST feel calming and bedtime-ready so the child feels proud and sleepy.
- EVERY scene MUST include an interactive "sceneAction" mini-mission so the child clicks/taps/spots/speaks along instead of passively watching! Mix kinds across the 4 scenes: "tap_boost" (with targetCount 3), "spot_clue" (with 3 short options, exactly 1 with isCorrect: true and playful hints on others), "say_phrase" (with phraseToSay), and "tap_park" for Scene 4 bedtime wind-down.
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
                      enum: ["car_rev", "horn", "dholak", "chime", "lullaby", "sheru_roar", "camera_snap", "brush_sparkle"],
                    },
                    parentTalkPrompt: {
                      type: Type.STRING,
                      description: "Short open-ended question parent can ask after this scene to build communication",
                    },
                    sceneAction: {
                      type: Type.OBJECT,
                      properties: {
                        kind: {
                          type: Type.STRING,
                          enum: ["tap_boost", "spot_clue", "say_phrase", "tap_park"],
                        },
                        character: { type: Type.STRING },
                        prompt: { type: Type.STRING },
                        buttonLabel: { type: Type.STRING },
                        targetCount: { type: Type.INTEGER },
                        phraseToSay: { type: Type.STRING },
                        soundCue: {
                          type: Type.STRING,
                          enum: ["car_rev", "horn", "dholak", "chime", "lullaby", "sheru_roar", "camera_snap", "brush_sparkle"],
                        },
                        successMessage: { type: Type.STRING },
                        options: {
                          type: Type.ARRAY,
                          items: {
                            type: Type.OBJECT,
                            properties: {
                              label: { type: Type.STRING },
                              isCorrect: { type: Type.BOOLEAN },
                              hint: { type: Type.STRING },
                            },
                            required: ["label", "isCorrect", "hint"],
                          },
                        },
                      },
                      required: ["kind", "character", "prompt", "buttonLabel", "soundCue", "successMessage"],
                    },
                  },
                  required: ["sceneTitle", "narration", "soundCue", "parentTalkPrompt", "sceneAction"],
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

  // Generate expressive bedtime audio narration via Gemini 3.8 Flash Lite TTS (Owner-only)
  app.post("/api/tts", requireAiOwner, async (req, res) => {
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
      const mood: "exciting" | "calm" = req.body?.mood === "calm" ? "calm" : "exciting";
      const style =
        typeof req.body?.style === "string" && req.body.style.trim()
          ? req.body.style.trim().slice(0, 260)
          : mood === "calm"
            ? "Warm, affectionate Indian bedtime storyteller speaking softly with gentle pauses, rising warmth, and a soothing lullaby cadence for a sleepy 6-year-old."
            : "Animated, joyful Indian kids' storyteller with playful pitch highs and lows, crisp dramatic pauses before surprises, warm chuckles, and excited superhero energy for a 6-year-old.";

      const cacheKey = `v2::${voiceName}::${mood}::${text}`;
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
          const { segments, isMultiSpeaker } = buildExpressiveStoryScript(text, mood);
          const heroVoice = voiceName === "Puck" ? "Fenrir" : "Puck";
          let base64Audio: string | undefined;

          try {
            if (isMultiSpeaker) {
              const interaction = await audioAi.interactions.create({
                model: "gemini-3.8-flash-tts",
                input: segments.map((seg) => ({
                  type: "text" as const,
                  text: `${seg.speaker}: ${seg.text}`,
                  annotations: [
                    {
                      type: "speech_metadata" as const,
                      speaker: seg.speaker,
                      style:
                        seg.speaker === "Hero"
                          ? "Playful, upbeat, expressive big-brother hero voice (like Sheru Bhai) with big smile energy and crisp Indian English inflection."
                          : style,
                    },
                  ],
                })),
                response_format: { type: "audio" },
                generation_config: {
                  speech_config: {
                    speakers: [
                      { speaker: "Narrator", voice: voiceName },
                      { speaker: "Hero", voice: heroVoice },
                    ],
                  },
                },
                store: false,
              });
              base64Audio = interaction.output_audio?.data;
            } else {
              const interaction = await audioAi.interactions.create({
                model: "gemini-3.8-flash-tts",
                input: [
                  {
                    type: "text",
                    text: segments.map((s) => s.text).join(" "),
                    annotations: [
                      {
                        type: "speech_metadata",
                        style,
                      },
                    ],
                  },
                ],
                response_format: { type: "audio" },
                generation_config: {
                  speech_config: [{ voice: voiceName }],
                },
                store: false,
              });
              base64Audio = interaction.output_audio?.data;
            }
          } catch (flashTtsErr) {
            const msg = flashTtsErr instanceof Error ? flashTtsErr.message : String(flashTtsErr);
            if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) {
              throw flashTtsErr;
            }
            // Fallback cleanly to high-efficiency lite TTS model if flagship multi-speaker hits a transient error
            const fallbackInteraction = await audioAi.interactions.create({
              model: "gemini-3.8-flash-lite-tts",
              input: [
                {
                  type: "text",
                  text,
                  annotations: [
                    {
                      type: "speech_metadata",
                      style,
                    },
                  ],
                },
              ],
              response_format: { type: "audio" },
              generation_config: {
                speech_config: [{ voice: voiceName }],
              },
              store: false,
            });
            base64Audio = fallbackInteraction.output_audio?.data;
          }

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

  // Generate fresh daily trivia quiz questions mixing car facts & moral stories for kids (Owner-only)
  app.post("/api/quiz/generate", requireAiOwner, async (req, res) => {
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

  const httpServer = http.createServer(app);

  // Mount Vite middleware in dev or serve built assets in production
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server: httpServer },
      },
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

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`KahaniGully server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
