export type SoundCueType = "car_rev" | "horn" | "dholak" | "chime" | "lullaby";
export type RhythmTempo = "upbeat" | "bouncy" | "calm";
export type VoiceName = "Kore" | "Puck" | "Fenrir" | "Zephyr";

export interface StoryScene {
  sceneTitle: string;
  narration: string;
  soundCue: SoundCueType;
  parentTalkPrompt: string;
}

export interface SmartWord {
  word: string;
  phonics: string;
  meaning: string;
  hinglishHint: string;
}

export interface ChoiceOption {
  text: string;
  outcome: string;
  isBestChoice: boolean;
}

export interface ChoiceMission {
  question: string;
  options: ChoiceOption[];
}

export interface StoryItem {
  id: string;
  title: string;
  subtitle: string;
  habitFocus: string;
  interest: string;
  moralSummary: string;
  rhythmTempo: RhythmTempo;
  artworkKey: string;
  bedtimePledge: string;
  scenes: StoryScene[];
  smartWords: SmartWord[];
  choiceMission: ChoiceMission;
  isFavorite?: boolean;
  completedCount?: number;
  isCustom?: boolean;
}

export interface CuratedVideoReel {
  id: string;
  title: string;
  youtubeId: string;
  category: string;
  learningGoal: string;
  talkPrompt: string;
  durationLabel: string;
  isCustom?: boolean;
}

export interface FamilyProfile {
  childName: string;
  childAge: number;
  interests: string[];
  bedtimeGoal: string;
  preferredVoice: VoiceName;
  starsEarned: number;
  streakDays: number;
  lastActiveDate: string;
}

export interface DailyHabits {
  dateKey: string;
  brushedTeeth: boolean;
  packedBag: boolean;
  putAwayToys: boolean;
  spokePolitely: boolean;
  bedtimeStoryDone: boolean;
  starsAwarded: number;
}

export type QuizCategory = "car_facts" | "moral_stories" | "desi_habits";

export interface QuizQuestion {
  id: string;
  category: QuizCategory;
  question: string;
  options: string[];
  correctIndex: number;
  funFact: string;
}

