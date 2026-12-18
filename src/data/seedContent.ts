import type { CuratedVideoReel, DailyHabits, FamilyProfile, QuizQuestion, StoryItem } from "../types/story";

export const ARTWORK_MAP: Record<string, { src: string; alt: string; accent: string }> = {
  sheru_bhai_thar: {
    src: "/src/assets/images/story_sheru_bhai_thar_1797601853784.jpg",
    alt: "Cool lion hero Sheru Bhai in sunglasses and red hoodie standing with a smiling Indian boy next to a red Mahindra Thar in mustard fields",
    accent: "from-amber-900/80 via-slate-900/40 to-transparent",
  },
  sheru_bhai_vlog: {
    src: "/src/assets/images/story_sheru_bhai_vlog_1797601855680.jpg",
    alt: "Sheru Bhai and a happy six-year-old boy filming a joyful courtyard family vlog with a puppy and colorful dholak",
    accent: "from-indigo-950/85 via-slate-900/45 to-transparent",
  },
  sheru_bhai_garage: {
    src: "/src/assets/images/story_sheru_bhai_garage_1797601854525.jpg",
    alt: "Sheru Bhai in cozy starry pajamas helping a smiling boy park toy SUVs neatly on a glowing bedroom shelf at bedtime",
    accent: "from-indigo-950/90 via-slate-950/45 to-transparent",
  },
  red_thar_patience: {
    src: "/src/assets/images/story_red_thar_patience_1797318350476.jpg",
    alt: "Six-year-old boy admiring a red off-road Thar on a sunlit Haryana lane with mustard fields",
    accent: "from-amber-900/80 via-slate-900/40 to-transparent",
  },
  dholak_turbo_rhythm: {
    src: "/src/assets/images/story_dholak_turbo_rhythm_1797318351204.jpg",
    alt: "Boy playing a wooden dholak beside a blue rally car decorated with marigolds in a starry Indian courtyard",
    accent: "from-indigo-950/85 via-slate-900/45 to-transparent",
  },
  traffic_captain_manners: {
    src: "/src/assets/images/story_traffic_captain_manners_1797318354250.jpg",
    alt: "Smart boy helping an elderly grandmother cross a zebra crossing while an auto-rickshaw and SUVs wait",
    accent: "from-slate-950/80 via-slate-900/40 to-transparent",
  },
  garage_teamwork_sharing: {
    src: "/src/assets/images/story_garage_teamwork_sharing_1797318354770.jpg",
    alt: "Two boys building a wooden toy race car together on an Indian veranda while father smiles over chai",
    accent: "from-amber-950/80 via-slate-900/40 to-transparent",
  },
  midnight_engine_bedtime: {
    src: "/src/assets/images/story_midnight_engine_bedtime_1797318354369.jpg",
    alt: "Peaceful boy tucked under a cotton quilt with toy cars neatly parked on a wooden bedroom shelf",
    accent: "from-indigo-950/90 via-slate-950/45 to-transparent",
  },
  honest_mechanic_truth: {
    src: "/src/assets/images/story_honest_mechanic_truth_1797318355244.jpg",
    alt: "Boy talking honestly with his smiling mother and father at an Indian family dining table with a red toy car",
    accent: "from-stone-950/85 via-stone-900/40 to-transparent",
  },
};

export function getArtwork(key: string) {
  return ARTWORK_MAP[key] ?? ARTWORK_MAP.red_thar_patience;
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export const DEFAULT_FAMILY_PROFILE: FamilyProfile = {
  childName: "Aarav",
  childAge: 6,
  interests: ["Sheru Bhai & Turbo Thar", "Haryanvi Dholak Beats", "Family Vlogs & Cars"],
  bedtimeGoal: "9:00 PM",
  preferredVoice: "Kore",
  starsEarned: 12,
  streakDays: 3,
  lastActiveDate: getTodayDateKey(),
};

export function createEmptyHabits(dateKey = getTodayDateKey()): DailyHabits {
  return {
    dateKey,
    brushedTeeth: false,
    packedBag: false,
    putAwayToys: false,
    spokePolitely: false,
    bedtimeStoryDone: false,
    starsAwarded: 0,
  };
}

export function personalizeText(text: string, childName: string): string {
  const safeName = childName.trim() || "Aarav";
  return text.replace(/\{\{CHILD\}\}/g, safeName);
}

export const FLAGSHIP_STORIES: StoryItem[] = [
  {
    id: "seed-sheru-bhai-thar-rescue",
    title: "Sheru Bhai & The Turbo Thar Rescue",
    subtitle: "Help Sheru Bhai shift into 4x4 Low Gear, check mirrors, and rescue a muddy tractor!",
    habitFocus: "Patience & Listening",
    interest: "Sheru Bhai & Mahindra Thar",
    moralSummary: "Even the coolest 4x4 hero slows down, checks safety first, and listens calmly.",
    rhythmTempo: "upbeat",
    artworkKey: "sheru_bhai_thar",
    bedtimePledge: "Tomorrow I will stay cool like Sheru Bhai, buckle up first, and listen before rushing!",
    scenes: [
      {
        sceneTitle: "1. Sheru Bhai's Red Hoodie Entry!",
        narration:
          "Vroom-vroom! Who pulled up outside {{CHILD}}'s gate in a roaring red 4x4 Thar? It is Sheru Bhai, wearing cool black sunglasses and his lucky red hoodie! Oye Champ, grinned Sheru Bhai, Chacha's tractor tyre is stuck near the mustard field. Ready to co-pilot?",
        soundCue: "sheru_roar",
        parentTalkPrompt: "Ask your child: What would you shout back if Sheru Bhai invited you into his red Thar?",
        sceneAction: {
          kind: "tap_boost",
          character: "Sheru Bhai",
          prompt: "Oye {{CHILD}}! Tap Sheru Bhai's Red Thar 3 times to fire up the 4x4 engine!",
          buttonLabel: "Rev the Red Thar",
          targetCount: 3,
          soundCue: "car_rev",
          successMessage: "GRRR-VROOM! Engine roaring — let's roll, co-pilot {{CHILD}}!",
        },
      },
      {
        sceneTitle: "2. The Golden Seatbelt Rule",
        narration:
          "{{CHILD}} hopped onto the tall seat, eager to zoom! Wait, captain, tapped Sheru Bhai gently on his sunglasses. Real Thar pros NEVER start the wheels until one super important safety clip goes CLICK! Plus, rushing on dusty lanes splashes mud everywhere.",
        soundCue: "horn",
        parentTalkPrompt: "Ask your child: What always goes CLICK before Sheru Bhai presses the accelerator?",
        sceneAction: {
          kind: "spot_clue",
          character: "Sheru Bhai",
          prompt: "Quick check! Click what every pro 4x4 driver locks FIRST before moving!",
          buttonLabel: "Lock Safety Check",
          soundCue: "chime",
          successMessage: "CLICK-CLACK! Seatbelt locked tight — Sheru Bhai salutes you!",
          options: [
            {
              label: "Click Seatbelt",
              isCorrect: true,
              hint: "Spot on!",
            },
            {
              label: "Honk 10 Times",
              isCorrect: false,
              hint: "Whoa, noisy horns don't keep you safe in the seat! Try again!",
            },
            {
              label: "Stand Up Inside",
              isCorrect: false,
              hint: "Careful! Standing up in a bumpy jeep is risky. Pick the safety strap!",
            },
          ],
        },
      },
      {
        sceneTitle: "3. Low-Gear Teamwork Rescue",
        narration:
          "At the mustard bend, Chacha's green tractor wobbled in thick mud. Instead of zooming wildly, Sheru Bhai asked {{CHILD}} to guide slowly! {{CHILD}} looked left, looked right, and spoke clearly on the walkie-talkie: Slow and steady, Sheru Bhai—pull straight now! Pop—out rolled the tractor!",
        soundCue: "dholak",
        parentTalkPrompt: "Ask your child: Why did clear calm instructions work better than shouting?",
        sceneAction: {
          kind: "say_phrase",
          character: "Sheru Bhai",
          prompt: "Grab the walkie-talkie and say the calm rescue command aloud to Sheru Bhai!",
          buttonLabel: "I Said It Clear!",
          phraseToSay: "Slow and steady, Sheru Bhai—pull straight now!",
          soundCue: "sheru_roar",
          successMessage: "ROAR! Tractor rescued cleanly — Shabash Captain {{CHILD}}!",
        },
      },
      {
        sceneTitle: "4. Sunset Cool-Down in Haryana",
        narration:
          "Chacha cheered and handed them sweet jaggery laddoos! As the golden sun dipped behind the sarso fields, Sheru Bhai parked the red Thar softly under the neem tree. Even mighty lions and turbo engines rest peacefully at night. Sweet dreams, little co-pilot.",
        soundCue: "lullaby",
        parentTalkPrompt: "Ask your child: What makes someone a true Sheru-style hero at home?",
        sceneAction: {
          kind: "tap_park",
          character: "Sheru Bhai",
          prompt: "Tap 3 times to cool down the Thar headlights and park for bedtime!",
          buttonLabel: "Park & Rest Thar",
          targetCount: 3,
          soundCue: "lullaby",
          successMessage: "Headlights dimmed! The Red Thar is tucked in safe for the night.",
        },
      },
    ],
    smartWords: [
      {
        word: "co-pilot",
        phonics: "koh-py-luht",
        meaning: "A smart partner sitting beside the driver who helps navigate safely.",
        hinglishHint: "Driver ke saath baithne wala smart helper!",
      },
      {
        word: "steady",
        phonics: "sted-ee",
        meaning: "Calm, balanced, and moving at a safe smooth speed.",
        hinglishHint: "Aaram se, bina jhatke ke.",
      },
      {
        word: "eager",
        phonics: "ee-ger",
        meaning: "Super excited and ready for something fun.",
        hinglishHint: "Bahut zyada utsahit aur ready!",
      },
      {
        word: "jaggery",
        phonics: "jag-uh-ree",
        meaning: "Traditional sweet golden gur enjoyed in Indian homes.",
        hinglishHint: "Meetha desi gur!",
      },
    ],
    choiceMission: {
      question: "You are super excited to go out in the car, and Papa asks everyone to wait 2 minutes while Dadi puts on her shoes. What does Sheru Bhai's Co-Pilot do?",
      options: [
        {
          text: "Buckle your own seatbelt first and wait cheerfully with a big smile for Dadi.",
          outcome: "Shabash Sher! You stayed calm, helped Dadi feel welcome, and nailed the co-pilot test!",
          isBestChoice: true,
        },
        {
          text: "Keep pressing the car horn loudly and shout 'Hurry up!'",
          outcome: "Oops! Sheru Bhai never honks at elders—patience is real 4x4 power!",
          isBestChoice: false,
        },
      ],
    },
  },
  {
    id: "seed-sheru-bhai-vlog-studio",
    title: "Sheru Bhai's Desi Family Vlog",
    subtitle: "Film a cool veranda vlog with Sheru Bhai, puppy Oreo, and a Haryanvi dholak beat!",
    habitFocus: "Communication & Taking Turns",
    interest: "Vlogs, Puppies & Haryanvi Music",
    moralSummary: "Great storytellers speak clearly, share the spotlight, and never interrupt others.",
    rhythmTempo: "upbeat",
    artworkKey: "sheru_bhai_vlog",
    bedtimePledge: "Tomorrow I will speak clearly on my turn and listen politely when someone else is talking.",
    scenes: [
      {
        sceneTitle: "1. Lights, Tripod, Dholak Beat!",
        narration:
          "Hey guys, welcome to our veranda vlog! laughed {{CHILD}} holding a shiny toy mic beside Sheru Bhai and fluffy puppy Oreo. Marigold garlands glowed under warm fairy lights! Before pressing record, Sheru Bhai tapped the colourful dholak—Dha-ge-na-ti—to give the vlog an awesome Haryanvi intro!",
        soundCue: "dholak",
        parentTalkPrompt: "Ask your child: How would you start a cheerful family vlog greeting?",
        sceneAction: {
          kind: "tap_boost",
          character: "Sheru Bhai",
          prompt: "Tap the Dholak 4 times to drop Sheru Bhai's catchy vlog intro beat!",
          buttonLabel: "Beat the Dholak!",
          targetCount: 4,
          soundCue: "dholak",
          successMessage: "DHA-GE-NA-TI! That veranda beat is going viral, {{CHILD}}!",
        },
      },
      {
        sceneTitle: "2. Oops! Everyone Talked at Once!",
        narration:
          "Action! As soon as the phone light blinked red, {{CHILD}} shouted about racing cars, Oreo barked, and Sheru Bhai tried explaining the rules—all at the exact same second! Wait, cut! chuckled Sheru Bhai. Even Oreo tilted his little golden head, completely puzzled by the noisy traffic jam of voices!",
        soundCue: "horn",
        parentTalkPrompt: "Ask your child: Why couldn't the vlog camera hear anyone clearly when everyone talked together?",
        sceneAction: {
          kind: "spot_clue",
          character: "Sheru Bhai",
          prompt: "Tap who got totally confused when everyone shouted at the same time!",
          buttonLabel: "Spot the Clue",
          soundCue: "camera_snap",
          successMessage: "Woof! Puppy Oreo heard you clearly now — one voice at a time!",
          options: [
            {
              label: "Puppy Oreo",
              isCorrect: true,
              hint: "Good eyes!",
            },
            {
              label: "Marigold Flowers",
              isCorrect: false,
              hint: "Flowers don't have ears! Look at the furry friend beside Sheru Bhai!",
            },
            {
              label: "Wooden Door",
              isCorrect: false,
              hint: "Not the door! Who tilted his cute golden ears?",
            },
          ],
        },
      },
      {
        sceneTitle: "3. Pass the Mic, Speak Clearly!",
        narration:
          "Sheru Bhai handed the golden mic to {{CHILD}} and showed three fingers: One topic, clear voice, warm smile! {{CHILD}} stood tall and said smoothly, Hello friends! Today I shared my toys and helped Maa set dinner! Instantly Sheru Bhai snapped a victory thumbs-up and Oreo wagged his tail!",
        soundCue: "camera_snap",
        parentTalkPrompt: "Let your child tell you ONE cool thing they did today like a real vlog host!",
        sceneAction: {
          kind: "say_phrase",
          character: "Sheru Bhai",
          prompt: "Your turn on camera! Say your super-clear vlog line to Sheru Bhai!",
          buttonLabel: "Record My Line!",
          phraseToSay: "Hello friends! Today I was kind and helped my family!",
          soundCue: "camera_snap",
          successMessage: "CLICK! Best vlog take ever — 100 out of 100!",
        },
      },
      {
        sceneTitle: "4. Pack the Tripod Before Bed",
        narration:
          "Ding! The wall clock chimed bedtime. Sheru Bhai switched off the phone camera right away—no endless scrolling tonight! Together they folded the little tripod, patted sleepy Oreo goodnight, and stretched happily. Real vlog stars recharge early so tomorrow brings brand-new stories.",
        soundCue: "lullaby",
        parentTalkPrompt: "Ask your child: Why do smart creators put the phone away on time instead of scrolling more videos?",
        sceneAction: {
          kind: "tap_park",
          character: "Sheru Bhai",
          prompt: "Tap 3 times to pack the camera tripod and tuck Oreo in for sleep!",
          buttonLabel: "Pack Tripod & Rest",
          targetCount: 3,
          soundCue: "lullaby",
          successMessage: "Camera packed! Oreo and Sheru Bhai wish you sweet dreams!",
        },
      },
    ],
    smartWords: [
      {
        word: "spotlight",
        phonics: "spot-lyt",
        meaning: "Giving someone friendly attention when it is their turn to speak.",
        hinglishHint: "Jab kisi aur ki baari ho, unhe pyaar se sunna.",
      },
      {
        word: "puzzled",
        phonics: "puz-uhld",
        meaning: "Confused and trying to figure out what is happening.",
        hinglishHint: "Thoda hairaan ya confuse ho jaana.",
      },
      {
        word: "intro",
        phonics: "in-troh",
        meaning: "A cheerful short beginning that welcomes everyone.",
        hinglishHint: "Kisi story ya video ki mazedaar shuruaat.",
      },
      {
        word: "veranda",
        phonics: "vuh-ran-duh",
        meaning: "A breezy covered porch at the front of an Indian home.",
        hinglishHint: "Ghar ka khula baramda.",
      },
    ],
    choiceMission: {
      question: "Maa is telling Papa about her day at the dining table, and you just remembered a funny joke. What is the Sheru Vlog Star move?",
      options: [
        {
          text: "Wait patiently until Maa finishes her sentence, then share your joke in a clear voice.",
          outcome: "Super communicator! Sharing the mic makes everyone love listening to your stories!",
          isBestChoice: true,
        },
        {
          text: "Talk louder over Maa so everyone looks at you immediately.",
          outcome: "Talking over someone makes a messy noise jam—great hosts take clean turns!",
          isBestChoice: false,
        },
      ],
    },
  },
  {
    id: "seed-sheru-bhai-night-garage",
    title: "Sheru Bhai's 9 PM Pit-Stop Garage",
    subtitle: "Help Sheru Bhai in starry pajamas park all toy SUVs and polish sparkly teeth for sleep!",
    habitFocus: "Bedtime Routine & Neatness",
    interest: "Sheru Bhai, Toy Cars & Night Garage",
    moralSummary: "A tidy room, clean teeth, and calm 9 PM sleep recharge your brain like a champion!",
    rhythmTempo: "calm",
    artworkKey: "sheru_bhai_garage",
    bedtimePledge: "Tonight I will park my toys neatly, brush my teeth till they sparkle, and sleep happily!",
    scenes: [
      {
        sceneTitle: "1. Pajama Pit-Stop Duty",
        narration:
          "Look at Sheru Bhai in cozy blue starry pajamas! Even a mighty lion knows 9 o'clock is Pit-Stop time in {{CHILD}}'s bedroom. Toy cars cannot sleep scattered on the carpet where someone might trip. Line them up nose-to-tail on the glowing wooden shelf!",
        soundCue: "horn",
        parentTalkPrompt: "Ask your child: How many toy cars or blocks are waiting to be parked in our room tonight?",
        sceneAction: {
          kind: "tap_park",
          character: "Sheru Bhai",
          prompt: "Tap 4 times to park the Red SUV, Blue Cruiser, Yellow Taxi & Mini Jeep!",
          buttonLabel: "Park Toy SUV",
          targetCount: 4,
          soundCue: "chime",
          successMessage: "All 4 SUVs parked straight as a parade! What a neat garage!",
        },
      },
      {
        sceneTitle: "2. Sparkly Headlights Time!",
        narration:
          "Next stop: the bathroom pit lane! Sheru Bhai smiled wide showing shiny white lion teeth. Before midnight dreams, race cars polish their headlights, and smart kids brush top teeth, bottom teeth, and tongue so zero sugar-bugs hitch a ride!",
        soundCue: "brush_sparkle",
        parentTalkPrompt: "Ask your child: Did we polish both our top and bottom 'headlights' tonight?",
        sceneAction: {
          kind: "tap_boost",
          character: "Sheru Bhai",
          prompt: "Tap 3 times to brush top teeth, bottom teeth, and tongue until they sparkle!",
          buttonLabel: "Brush & Sparkle!",
          targetCount: 3,
          soundCue: "brush_sparkle",
          successMessage: "BLING-BLING! Zero sugar-bugs left — minty fresh smile!",
        },
      },
      {
        sceneTitle: "3. Moonlit Window Wind-Down",
        narration:
          "Outside the carved wooden window, a silver crescent moon winked across the quiet street. Sheru Bhai pulled the patchwork quilt gently over {{CHILD}}'s shoulders. No more bright phone reels now—it is time to let the mind float like a soft cloud.",
        soundCue: "lullaby",
        parentTalkPrompt: "Take 3 slow lion-breaths together with your child right now.",
        sceneAction: {
          kind: "spot_clue",
          character: "Sheru Bhai",
          prompt: "Tap what helps your brain battery reach 100% overnight!",
          buttonLabel: "Pick Brain Fuel",
          soundCue: "lullaby",
          successMessage: "100% Night Recharge! Peaceful sleep makes you super sharp tomorrow!",
          options: [
            {
              label: "Cozy Quilt & Sleep",
              isCorrect: true,
              hint: "Sweet dreams!",
            },
            {
              label: "More Phone Shorts",
              isCorrect: false,
              hint: "Bright screens trick your brain into staying awake! Pick what rests your eyes.",
            },
            {
              label: "Jumping on Bed",
              isCorrect: false,
              hint: "Haha! Save jumps for the playground—pick the cozy sleep choice!",
            },
          ],
        },
      },
      {
        sceneTitle: "4. Goodnight Pledge with Sheru Bhai",
        narration:
          "One final gentle fist-bump with Sheru Bhai! The little bedroom lamp glowed warm amber while every toy car rested safely on the shelf. Sleep tight, {{CHILD}}—tomorrow brings brand-new roads, laughs, and adventures.",
        soundCue: "lullaby",
        parentTalkPrompt: "Give your child a warm bedtime hug and say tonight's pledge together!",
        sceneAction: {
          kind: "say_phrase",
          character: "Sheru Bhai",
          prompt: "Whisper tonight's champion pledge with Sheru Bhai before closing your eyes!",
          buttonLabel: "Pledge Said!",
          phraseToSay: "Goodnight Sheru Bhai, goodnight cars — I am ready to recharge!",
          soundCue: "lullaby",
          successMessage: "Goodnight Champ! Sweet dreams and +1 Sleep Star!",
        },
      },
    ],
    smartWords: [
      {
        word: "scattered",
        phonics: "skat-erd",
        meaning: "Spread messily all over the floor instead of neatly put away.",
        hinglishHint: "Idhar-udhar bikhra hua.",
      },
      {
        word: "patchwork",
        phonics: "pach-wurk",
        meaning: "A colourful cozy blanket stitched from happy fabric squares.",
        hinglishHint: "Rang-birangi pyari razai.",
      },
      {
        word: "recharge",
        phonics: "ree-charj",
        meaning: "Filling your body and brain with fresh morning energy.",
        hinglishHint: "Nayi taakat aur energy bharna.",
      },
      {
        word: "neat",
        phonics: "neet",
        meaning: "Clean, tidy, and nicely arranged in the right place.",
        hinglishHint: "Saaf-suthra aur sahi jagah rakha hua.",
      },
    ],
    choiceMission: {
      question: "It is 9:00 PM and two toy cars are still lying near the doorway. Sheru Bhai asks for Pit-Stop help. What do you do?",
      options: [
        {
          text: "Zip them neatly onto the shelf in 10 seconds so nobody steps on them!",
          outcome: "Pit-Stop Boss! You kept everyone safe and earned a starry night!",
          isBestChoice: true,
        },
        {
          text: "Leave them on the floor and dive straight under the blanket.",
          outcome: "Oops! Leaving cars on the floor can hurt someone's feet—10 seconds fixes it!",
          isBestChoice: false,
        },
      ],
    },
  },
  {
    id: "seed-red-thar-patience",
    title: "The Red Thar of Sarso Gully",
    subtitle: "Why the strongest 4x4 jeep in Haryana never rushes past a speed-breaker.",
    habitFocus: "Patience & Listening",
    interest: "Off-road Cars",
    moralSummary: "Real power is knowing when to slow down, listen carefully, and wait your turn.",
    rhythmTempo: "bouncy",
    artworkKey: "red_thar_patience",
    bedtimePledge: "Tomorrow I will listen calmly to Maa and Papa before jumping ahead, just like a pro 4x4 driver!",
    scenes: [
      {
        sceneTitle: "1. Vroom Down the Mustard Lane",
        narration:
          "Vroom-vroom! Chacha parked his shiny red Thar right outside {{CHILD}}'s house in Sarso Gully. Its big muddy tyres looked ready to climb a mountain! {{CHILD}} folded his hands, smiled wide, and shouted, Namaste Chacha, can we race to the mustard fields right now?",
        soundCue: "car_rev",
        parentTalkPrompt: "Ask your child: What was the polite greeting {{CHILD}} used first before asking for a ride?",
        sceneAction: {
          kind: "say_phrase",
          character: "Chacha & Sheru",
          prompt: "Greet Chacha politely just like {{CHILD}} before hopping into the red Thar!",
          buttonLabel: "Greet Chacha!",
          phraseToSay: "Namaste Chacha, please can we go for a ride?",
          soundCue: "horn",
          successMessage: "Namaste Champ! Chacha smiled ear to ear and opened the jeep door!",
        },
      },
      {
        sceneTitle: "2. The Secret of Low Gear",
        narration:
          "Chacha laughed and tapped the dashboard. Hold on, captain! First check the seatbelt click and wait for Maa to pack our water bottle. Even a mighty Thar shifts into slow gear over bumpy stones. Rushing breaks the bumper, but patience keeps the engine happy!",
        soundCue: "horn",
        parentTalkPrompt: "Ask your child: Why does a strong off-road jeep go slowly over bumpy roads instead of speeding?",
        sceneAction: {
          kind: "tap_boost",
          character: "Thar Captain",
          prompt: "Tap 3 times to shift the Red Thar into smooth Low Gear over the bumpy stones!",
          buttonLabel: "Shift Low Gear",
          targetCount: 3,
          soundCue: "car_rev",
          successMessage: "Smooth glide! Zero bumps, happy bumper, happy engine!",
        },
      },
      {
        sceneTitle: "3. Listening Beats Guessing",
        narration:
          "Click went the seatbelt! Ahead on the narrow lane, a puppy wandered near the mango tree. Because {{CHILD}} stayed calm and listened to Chacha's mirror check, they spotted the puppy early and gave a gentle wave. All the neighborhood kids cheered, Shabash!",
        soundCue: "dholak",
        parentTalkPrompt: "Ask your child: How did staying calm help keep the little puppy safe?",
        sceneAction: {
          kind: "spot_clue",
          character: "Thar Captain",
          prompt: "Check Chacha's side mirror! Tap what wandered safely near the mango tree!",
          buttonLabel: "Spot on Lane",
          soundCue: "chime",
          successMessage: "Good eyes! Staying calm kept the little puppy 100% safe!",
          options: [
            { label: "Little Puppy", isCorrect: true, hint: "Well spotted!" },
            { label: "Space Rocket", isCorrect: false, hint: "No rockets in Sarso Gully—check who wandered near the mango tree!" },
            { label: "Snowman", isCorrect: false, hint: "Way too sunny in Haryana for snow! Look for a furry friend." },
          ],
        },
      },
      {
        sceneTitle: "4. Quiet Garage, Happy Stars",
        narration:
          "As the golden sunset painted the mustard fields orange, the red Thar rolled softly back into the courtyard. {{CHILD}} whispered goodnight to the four big tyres. Tomorrow waits with fresh adventures, and tonight, a calm listener sleeps like a champion.",
        soundCue: "lullaby",
        parentTalkPrompt: "Ask your child: What is one thing you waited patiently for today?",
        sceneAction: {
          kind: "tap_park",
          character: "Thar Captain",
          prompt: "Tap 3 times to park the Red Thar safely in the evening courtyard!",
          buttonLabel: "Park Red Thar",
          targetCount: 3,
          soundCue: "lullaby",
          successMessage: "Parked neatly! Calm listeners sleep like true champions.",
        },
      },
    ],
    smartWords: [
      {
        word: "patience",
        phonics: "pay-shuhns",
        meaning: "Waiting calmly without getting angry or rushing.",
        hinglishHint: "Shanti se apni baari ka intezaar karna.",
      },
      {
        word: "mighty",
        phonics: "my-tee",
        meaning: "Very strong and powerful.",
        hinglishHint: "Bahut taakatwar, jaise 4x4 engine!",
      },
      {
        word: "narrow",
        phonics: "nair-oh",
        meaning: "Thin space with only a little room on the sides.",
        hinglishHint: "Patli gali jahan dhyan se chalna padta hai.",
      },
      {
        word: "gentle",
        phonics: "jen-tuhl",
        meaning: "Soft, kind, and careful.",
        hinglishHint: "Pyaar aur aaram se.",
      },
    ],
    choiceMission: {
      question: "Maa says dinner will be ready in five minutes, but you are super hungry right now. What does a Thar Captain do?",
      options: [
        {
          text: "Wash hands calmly and set two steel glasses on the table while waiting.",
          outcome: "Shabash! That is true low-gear champion patience—plus you helped Maa!",
          isBestChoice: true,
        },
        {
          text: "Shout loudly and bang the spoon on the dining table until food arrives.",
          outcome: "Oops! Banging spoons is like revving an engine in a traffic jam—it makes noise without moving faster.",
          isBestChoice: false,
        },
      ],
    },
  },
  {
    id: "seed-dholak-rally-rhythm",
    title: "Dholak Beat & The Blue Rally Car",
    subtitle: "A Haryanvi courtyard rhythm teaches how clear words beat noisy shouting.",
    habitFocus: "Communication Skills",
    interest: "Haryanvi Music & Rally Cars",
    moralSummary: "People love listening when you speak with rhythm, clear sentences, and a warm smile.",
    rhythmTempo: "upbeat",
    artworkKey: "dholak_turbo_rhythm",
    bedtimePledge: "Tomorrow I will explain my ideas in clear, cheerful sentences instead of shouting.",
    scenes: [
      {
        sceneTitle: "1. Marigolds & String Lights",
        narration:
          "Dha-ge-na-ti, dha-ge-na-ti! Fairy lights twinkled across the courtyard as Uncle Vikram's blue rally car rolled in wearing bright orange marigold garlands. {{CHILD}} sat on the woven rug beside the wooden dholak, grinning from ear to ear.",
        soundCue: "dholak",
        parentTalkPrompt: "Tap the table together: Dha-ge-na-ti! Ask your child what sounds make them happiest.",
      },
      {
        sceneTitle: "2. Too Loud, Too Fast!",
        narration:
          "When {{CHILD}} wanted to ask how the rally spoiler worked, he got so excited that all his words tumbled out at once like fast firecrackers! Uncle Vikram cupped his ear and laughed, Beta, slow your dholak down so I can hear your brilliant question!",
        soundCue: "car_rev",
        parentTalkPrompt: "Ask your child: Have you ever talked so fast when excited that nobody understood?",
      },
      {
        sceneTitle: "3. Speaking on the Beat",
        narration:
          "{{CHILD}} took one deep breath, tapped a steady beat on his knee, and asked clearly, Uncle, how does that blue wing help the car stick to the road? Instantly Dadi, Dada, and Uncle clapped! Uncle opened the bonnet and explained aerodynamics right there.",
        soundCue: "chime",
        parentTalkPrompt: "Let your child try asking YOU one curious question in a clear, steady voice right now!",
      },
      {
        sceneTitle: "4. Soft Moon over the Courtyard",
        narration:
          "Soon the crescent moon climbed high above the neem tree. The dholak rested on its colourful cushion, and the blue rally car cooled under the stars. Clear words had made the whole night sparkle, and now it was time to dream.",
        soundCue: "lullaby",
        parentTalkPrompt: "Ask your child: What was your favourite moment from today that you want to tell me in two sentences?",
      },
    ],
    smartWords: [
      {
        word: "courtyard",
        phonics: "kort-yard",
        meaning: "An open space inside or beside a family home.",
        hinglishHint: "Ghar ka khula aangan.",
      },
      {
        word: "steady",
        phonics: "sted-ee",
        meaning: "Even, calm, and not rushing too fast.",
        hinglishHint: "Ek barabar aur bina hadbadi ke.",
      },
      {
        word: "brilliant",
        phonics: "bril-yuhnt",
        meaning: "Very clever, bright, and impressive.",
        hinglishHint: "Bahut hi smart aur shaandaar!",
      },
      {
        word: "crescent",
        phonics: "kres-uhnt",
        meaning: "The curved shape of a thin smiling moon.",
        hinglishHint: "Chand ka patla muskurata hua aakaar.",
      },
    ],
    choiceMission: {
      question: "You want to tell Papa about a super cool car you saw near school while he is on a phone call. What works best?",
      options: [
        {
          text: "Wait until he finishes, then tap his arm gently and describe the car clearly.",
          outcome: "Champion communicator! Papa will hear every cool detail and ask you more!",
          isBestChoice: true,
        },
        {
          text: "Pull his shirt and repeat 'Papa! Papa! Papa!' loudly while he is talking.",
          outcome: "When two people talk at once, the beat gets messy—just like two dholaks out of tune!",
          isBestChoice: false,
        },
      ],
    },
  },
  {
    id: "seed-traffic-captain",
    title: "Captain Zebra Crossing",
    subtitle: "How one smart boy and three polite SUVs turned a busy chowk into a kindness zone.",
    habitFocus: "Manners & Respecting Elders",
    interest: "City Cars & Auto-Rickshaws",
    moralSummary: "Following rules and helping elders makes every road—and every home—happier and safer.",
    rhythmTempo: "bouncy",
    artworkKey: "traffic_captain_manners",
    bedtimePledge: "Tomorrow I will greet elders with a smile and follow safety rules without being reminded.",
    scenes: [
      {
        sceneTitle: "1. The Busy Sweet-Shop Corner",
        narration:
          "Outside Annapurna Sweets, the chowk was buzzing! A cheerful yellow auto-rickshaw waited beside a blue Creta, a red Nexon, and a green XUV. {{CHILD}} spotted Shanta Dadi holding her cloth shopping bag and walking stick near the curb.",
        soundCue: "horn",
        parentTalkPrompt: "Ask your child: How many different vehicles can you spot in the picture?",
      },
      {
        sceneTitle: "2. Red Means Respect",
        narration:
          "The signal blinked glowing red and the little walking hand lit up green! Every driver stopped neatly behind the white line. {{CHILD}} stepped forward and asked politely, Dadi, may I hold your hand across the zebra stripes?",
        soundCue: "chime",
        parentTalkPrompt: "Ask your child: What colour tells cars to stop, and what are the white stripes called?",
      },
      {
        sceneTitle: "3. Look Left, Look Right",
        narration:
          "Together they looked right, then left, then right again. Step by steady step, Dadi smiled warmly and said, Wah beta, you are the smartest traffic captain in our colony! Even the auto uncle gave {{CHILD}} a proud thumbs-up.",
        soundCue: "dholak",
        parentTalkPrompt: "Ask your child: How does it feel inside your heart when you help someone older?",
      },
      {
        sceneTitle: "4. Kindness Lights the Way",
        narration:
          "Back home after jalebi and warm milk, {{CHILD}} felt taller than a lighthouse. Rules are not boring—they are secret superpowers that keep everyone safe. With a big yawn, the colony's best captain tucked in for sleep.",
        soundCue: "lullaby",
        parentTalkPrompt: "Ask your child: Who is one person we can say 'Thank you' to tomorrow?",
      },
    ],
    smartWords: [
      {
        word: "politely",
        phonics: "puh-lyt-lee",
        meaning: "Speaking and acting with respect and kindness.",
        hinglishHint: "Tameez aur pyaar se bolna.",
      },
      {
        word: "signal",
        phonics: "sig-nuhl",
        meaning: "A light or sign that gives an important message.",
        hinglishHint: "Traffic light ka ishara.",
      },
      {
        word: "colony",
        phonics: "kol-uh-nee",
        meaning: "A friendly neighborhood where many families live together.",
        hinglishHint: "Hamara mohalla ya society.",
      },
      {
        word: "captain",
        phonics: "kap-tuhn",
        meaning: "A responsible leader who looks out for the team.",
        hinglishHint: "Team ka samajhdaar leader.",
      },
    ],
    choiceMission: {
      question: "Your grandmother drops her spectacles case near the sofa while you are playing with your toy cars. What do you do?",
      options: [
        {
          text: "Pause the car race for ten seconds, pick it up, and hand it to her with both hands.",
          outcome: "Golden manners! Small acts of respect make you a real-life hero.",
          isBestChoice: true,
        },
        {
          text: "Keep driving the toy car and hope someone else picks it up.",
          outcome: "A true captain notices when someone needs a quick helping hand!",
          isBestChoice: false,
        },
      ],
    },
  },
  {
    id: "seed-garage-teamwork",
    title: "Veranda Pit-Stop Crew",
    subtitle: "Two boys, one wooden race car, and Papa's chai-time secret to sharing.",
    habitFocus: "Sharing & Teamwork",
    interest: "Building Race Cars",
    moralSummary: "When you share tools and take turns, you build something twice as awesome—and keep your best friend!",
    rhythmTempo: "upbeat",
    artworkKey: "garage_teamwork_sharing",
    bedtimePledge: "Tomorrow I will share my toys and listen to my friends' ideas during playtime.",
    scenes: [
      {
        sceneTitle: "1. Two Mechanics, One Wheel",
        narration:
          "On the sunny veranda beside Maa's marigold pots, {{CHILD}} and his best friend Rohan spread out colourful wooden blocks, paint jars, and four racing tyres. Both boys grabbed the shiny steering wheel at the exact same second!",
        soundCue: "car_rev",
        parentTalkPrompt: "Ask your child: What happens when two friends both pull on the same toy?",
      },
      {
        sceneTitle: "2. Papa's Formula One Clue",
        narration:
          "Papa sipped his warm ginger chai on the wooden bench and smiled. Boys, does a real Formula One car have only one mechanic? Never! One tightens the wheels, one steers, and then they swap. Teamwork wins every trophy!",
        soundCue: "chime",
        parentTalkPrompt: "Ask your child: What does 'swap turns' mean when playing with a friend?",
      },
      {
        sceneTitle: "3. Fast Hands, Big Laughs",
        narration:
          "{{CHILD}} grinned and passed the red screwdriver to Rohan. You fix the front axle, I'll paint the racing stripes, then we test-drive together! In ten minutes, their bright blue-and-red racer zoomed across the carpet to huge cheers.",
        soundCue: "dholak",
        parentTalkPrompt: "Ask your child: What toy would you love to build or share with a friend this week?",
      },
      {
        sceneTitle: "4. Neat Tools, Warm Goodnight",
        narration:
          "Before sunset, both mechanics wiped their brushes and placed every wooden bolt neatly back in the box. Sharing had turned a small tug-of-war into the best afternoon ever. Now the veranda rests quietly under the evening breeze.",
        soundCue: "lullaby",
        parentTalkPrompt: "Ask your child: Why is putting toys back together faster than doing it alone?",
      },
    ],
    smartWords: [
      {
        word: "veranda",
        phonics: "vuh-ran-duh",
        meaning: "A covered porch outside the rooms of a house.",
        hinglishHint: "Ghar ka baramda jahan dhoop aati hai.",
      },
      {
        word: "mechanic",
        phonics: "muh-kan-ik",
        meaning: "A skilled person who builds and fixes cars and machines.",
        hinglishHint: "Gaadi theek karne wala expert.",
      },
      {
        word: "teamwork",
        phonics: "teem-wurk",
        meaning: "Working together kindly so everyone succeeds.",
        hinglishHint: "Mil-jul kar kaam karna.",
      },
      {
        word: "trophy",
        phonics: "troh-fee",
        meaning: "A shiny prize won for doing something great.",
        hinglishHint: "Jeetne par milne wala inaam.",
      },
    ],
    choiceMission: {
      question: "Your cousin visits home and wants to play with your favourite monster truck. What is the Pit-Stop Crew move?",
      options: [
        {
          text: "Say 'Let's take 5-minute turns and build a ramp together!'",
          outcome: "Pit-Stop Champion! Taking turns makes playtime twice as fun.",
          isBestChoice: true,
        },
        {
          text: "Hide the truck behind the pillow and refuse to talk.",
          outcome: "Hiding toys leaves you playing alone—teamwork brings way more laughs!",
          isBestChoice: false,
        },
      ],
    },
  },
  {
    id: "seed-honest-mechanic",
    title: "The Honest Little Mechanic",
    subtitle: "A snapped toy wheel proves that telling the truth takes real courage.",
    habitFocus: "Honesty & Courage",
    interest: "Sports Cars",
    moralSummary: "Mistakes happen to everyone, and telling the truth bravely builds unbreakable trust with Maa and Papa.",
    rhythmTempo: "calm",
    artworkKey: "honest_mechanic_truth",
    bedtimePledge: "If I ever make a mistake, I will tell Maa and Papa the truth bravely right away.",
    scenes: [
      {
        sceneTitle: "1. The Big Living-Room Drift",
        narration:
          "Screech! {{CHILD}} zoomed his glossy red sports car across the tiled floor a tiny bit too fast. Bonk! It bumped the wooden chair leg, and pop—the front right wheel rolled right off and stopped near the carpet!",
        soundCue: "car_rev",
        parentTalkPrompt: "Ask your child: How do you think {{CHILD}}'s tummy felt when the wheel popped off?",
      },
      {
        sceneTitle: "2. The Heavy Secret",
        narration:
          "For a moment, {{CHILD}} thought about hiding the car behind the bookshelf. But his heart felt heavy, like carrying a bucket of wet sand. True heroes do not hide mistakes—they face them with open hands.",
        soundCue: "chime",
        parentTalkPrompt: "Ask your child: Why does hiding a mistake make us feel worried inside?",
      },
      {
        sceneTitle: "3. Courage at the Dining Table",
        narration:
          "{{CHILD}} walked straight to the dining table, placed the red car and the tiny wheel down, and said clearly, Maa, Papa, I zoomed too fast indoors and the wheel snapped. I am sorry. Can we fix it together?",
        soundCue: "dholak",
        parentTalkPrompt: "Tell your child: We ALWAYS love it when you tell us the truth—we can fix things together!",
      },
      {
        sceneTitle: "4. Stronger Than Glue",
        narration:
          "Maa smiled warmly and hugged him tight. Papa brought out a tiny drop of glue and said, Wheels can always be fixed, beta, and your honesty makes us so proud! That night, {{CHILD}}'s heart felt light as a feather.",
        soundCue: "lullaby",
        parentTalkPrompt: "Ask your child: What makes someone truly brave?",
      },
    ],
    smartWords: [
      {
        word: "honesty",
        phonics: "on-uh-stee",
        meaning: "Always telling the truth even when it feels tricky.",
        hinglishHint: "Hamesha sach bolna.",
      },
      {
        word: "courage",
        phonics: "kur-ij",
        meaning: "Being brave enough to do the right thing.",
        hinglishHint: "Himmat aur bahaduri.",
      },
      {
        word: "mistake",
        phonics: "mi-stayk",
        meaning: "Something that went wrong by accident, which helps us learn.",
        hinglishHint: "Anjaane mein hui galti jisse hum seekhte hain.",
      },
      {
        word: "feather",
        phonics: "feth-er",
        meaning: "Something super soft and light, like a bird's wing.",
        hinglishHint: "Pankh jaisa halka.",
      },
    ],
    choiceMission: {
      question: "You accidentally spill water near your school notebook while reaching for a toy. What is the brave mechanic choice?",
      options: [
        {
          text: "Call Maa or Papa right away and grab a clean cloth to help wipe it up.",
          outcome: "Super brave! Speaking up quickly saves the notebook and earns huge trust!",
          isBestChoice: true,
        },
        {
          text: "Quietly walk into another room and pretend you did not see the water.",
          outcome: "Leaving water makes the notebook soggier—telling the truth fixes problems fast!",
          isBestChoice: false,
        },
      ],
    },
  },
  {
    id: "seed-midnight-engine",
    title: "Park Your Engines, Sleepy Champ",
    subtitle: "Why even the fastest race cars brush their headlights and recharge all night.",
    habitFocus: "Bedtime Routine & Hygiene",
    interest: "Toy Cars & Bedtime",
    moralSummary: "A neat room, brushed teeth, and deep sleep give your brain turbo-fuel for tomorrow!",
    rhythmTempo: "calm",
    artworkKey: "midnight_engine_bedtime",
    bedtimePledge: "Tonight I will brush my teeth, park my toys neatly, and sleep peacefully until morning.",
    scenes: [
      {
        sceneTitle: "1. Parking Every Toy Car",
        narration:
          "Tick-tock went the wall clock—nine o'clock sharp! On the wooden shelf beside the round window, {{CHILD}} lined up his red hatchback, blue cruiser, yellow taxi, and mini truck in a super neat row. Every car had its cozy garage spot!",
        soundCue: "horn",
        parentTalkPrompt: "Ask your child: Have we parked all our toys and books in their night spots?",
      },
      {
        sceneTitle: "2. Sparkly Headlights",
        narration:
          "Before entering the pit lane for sleep, race cars get their headlights polished till they gleam! {{CHILD}} brushed his top teeth, bottom teeth, and tongue for two full minutes so zero sugar bugs could sneak a ride overnight.",
        soundCue: "chime",
        parentTalkPrompt: "Ask your child: Why do we polish our 'headlight teeth' every single night?",
      },
      {
        sceneTitle: "3. Switching Off Screen Traffic",
        narration:
          "Outside the window, the silver moon winked behind soft blue clouds. No noisy phone videos, no flashing horns—just the warm golden glow of the bedside lamp and the soft elephant quilt tucked right up to {{CHILD}}'s chin.",
        soundCue: "lullaby",
        parentTalkPrompt: "Take 3 slow, deep 'turbo-cooldown' breaths together: breathe in... and breathe out slowly.",
      },
      {
        sceneTitle: "4. Overnight Brain Recharge",
        narration:
          "While {{CHILD}} dreams of mustard fields and gleaming roads, his smart brain grows stronger, taller, and sharper for school tomorrow. Goodnight red car, goodnight little owl, goodnight champion—see you at sunrise.",
        soundCue: "lullaby",
        parentTalkPrompt: "Give a warm goodnight hug and whisper one thing you love about your child!",
      },
    ],
    smartWords: [
      {
        word: "recharge",
        phonics: "ree-charj",
        meaning: "Filling back up with fresh energy by resting well.",
        hinglishHint: "Nayi energy bharna, jaise battery full karna.",
      },
      {
        word: "polished",
        phonics: "pol-isht",
        meaning: "Cleaned until shiny and sparkling bright.",
        hinglishHint: "Bilkul chamakta hua saaf.",
      },
      {
        word: "cozy",
        phonics: "koh-zee",
        meaning: "Warm, soft, and super comfortable.",
        hinglishHint: "Garam aur aaramdaayak.",
      },
      {
        word: "sunrise",
        phonics: "sun-ryz",
        meaning: "The bright morning moment when the sun comes up.",
        hinglishHint: "Subah jab sooraj nikalta hai.",
      },
    ],
    choiceMission: {
      question: "It is 9:00 PM bedtime, and your eyes feel sleepy, but you remember one more car video. What does a Smart Champion pick?",
      options: [
        {
          text: "Park the phone for the night, pull up the cozy quilt, and recharge for tomorrow!",
          outcome: "Sleep Champion! Your brain gets 100% turbo battery for tomorrow's games!",
          isBestChoice: true,
        },
        {
          text: "Keep scrolling videos until late at night and wake up grumpy for school.",
          outcome: "A race car with an empty battery cannot zoom in the morning—sleep is your superpower!",
          isBestChoice: false,
        },
      ],
    },
  },
];

export const DEFAULT_CURATED_REELS: CuratedVideoReel[] = [
  {
    id: "curated-traffic-rules",
    title: "Traffic Rules & Zebra Crossing for Kids",
    youtubeId: "0sxJhjRRVZ8",
    category: "Cars & Road Safety",
    learningGoal: "Learn seatbelts, red-yellow-green lights, and safe zebra crossings.",
    talkPrompt: "Ask your child: What are the 3 traffic light colours and what does each one tell cars to do?",
    durationLabel: "3 min",
  },
  {
    id: "curated-car-adventure",
    title: "Road Safety Inside the Family Car",
    youtubeId: "lOAsJIgdG9s",
    category: "Smart Car Habits",
    learningGoal: "Understand why buckling up and keeping hands inside the window keeps everyone safe.",
    talkPrompt: "Ask your child: What is the very first thing you should do after sitting in the back seat?",
    durationLabel: "4 min",
  },
  {
    id: "curated-pedestrian-tips",
    title: "Stop, Look Left-Right-Left Before Crossing",
    youtubeId: "IL3rZeXKBPY",
    category: "Smart Street Habits",
    learningGoal: "Build real-world observation and listening skills near streets and school buses.",
    talkPrompt: "Practice together: Show me how you look left, right, and left again before taking a step!",
    durationLabel: "3 min",
  },
  {
    id: "curated-buckle-song",
    title: "Buckle Up & Follow Signals Musical Short",
    youtubeId: "4VyK-d5C8lA",
    category: "Music & Safety",
    learningGoal: "Catchy musical reinforcement of car safety and listening to traffic helpers.",
    talkPrompt: "Ask your child: Which safety rule from the song will you teach Papa on our next drive?",
    durationLabel: "2 min",
  },
];

export const INTEREST_PRESETS = [
  "Sheru Bhai & Turbo Thar",
  "Family Vlog & Haryanvi Dholak",
  "Mahindra Thar & 4x4 SUVs",
  "Rally & Sports Cars",
  "Gully Cricket & Teamwork",
  "Indian Grandparents & Village Life",
];

export const HABIT_PRESETS = [
  "Listening patiently to Maa & Papa",
  "Speaking politely in clear sentences",
  "Brushing teeth & happy 9 PM bedtime",
  "Sharing toys & taking turns",
  "Telling the truth bravely",
  "Handling anger with deep breaths",
  "Asking smart curious questions",
];

export const STORY_STYLE_PRESETS = [
  "Sheru Bhai swag + Haryanvi dholak adventure",
  "Warm Indian middle-class neighborhood tale",
  "Playful family vlog style bedtime story",
  "Curious science-meets-cars mystery",
];

export const DAILY_TRIVIA_BANK: QuizQuestion[] = [
  {
    id: "q-sheru-seatbelt",
    category: "car_facts",
    question: "Before Sheru Bhai puts his Red Thar in gear for a mustard-field rescue, what is his #1 rule?",
    options: [
      "Lock the seatbelt with a loud CLICK first",
      "Honk the horn 20 times in the lane",
      "Roll down every window and stand up",
      "Drive as fast as possible over speed-breakers",
    ],
    correctIndex: 0,
    funFact: "Shabash Sher! Seatbelt first, speed second — even Sheru Bhai never rolls without clicking in!",
  },
  {
    id: "q-sheru-vlog-turns",
    category: "moral_stories",
    question: "In Sheru Bhai's Desi Family Vlog, why did puppy Oreo get confused?",
    options: [
      "Everyone talked loudly at the exact same time",
      "The dholak started dancing by itself",
      "The tripod flew into the clouds",
      "Someone whispered too softly",
    ],
    correctIndex: 0,
    funFact: "Passing the mic one person at a time makes every family vlog—and dinner chat—super clear!",
  },
  {
    id: "q-car-4x4",
    category: "car_facts",
    question: "What does '4x4' mean on a mighty off-road jeep like a Mahindra Thar?",
    options: [
      "The engine sends power to all four wheels",
      "The car has four steering wheels inside",
      "It can only drive at four o'clock",
      "It has four horns on the bumper",
    ],
    correctIndex: 0,
    funFact: "Shabash! In a 4x4, all four tyres grip mud, sand, and hills together—just like teamwork!",
  },
  {
    id: "q-moral-patience",
    category: "moral_stories",
    question: "In 'The Red Thar of Sarso Gully', why did Chacha shift into slow gear over bumpy stones?",
    options: [
      "Because going patiently keeps the car and everyone safe",
      "Because the red jeep forgot how to go fast",
      "Because he wanted to take a nap on the road",
      "Because slow cars do not need tyres",
    ],
    correctIndex: 0,
    funFact: "Wah! Real strength is knowing when to slow down, listen, and be patient.",
  },
  {
    id: "q-car-traffic-yellow",
    category: "car_facts",
    question: "What does the yellow (amber) traffic light tell smart drivers to do?",
    options: [
      "Slow down carefully and get ready to stop",
      "Zoom faster than a rocket",
      "Honk the horn ten times loudly",
      "Turn off the headlights in daytime",
    ],
    correctIndex: 0,
    funFact: "Spot on! Red means Stop, Yellow means Slow & Wait, and Green means Go safely.",
  },
  {
    id: "q-moral-honesty",
    category: "moral_stories",
    question: "If you accidentally break a toy wheel indoors, what does the Honest Little Mechanic do?",
    options: [
      "Tell Maa and Papa the truth bravely and ask to fix it together",
      "Hide the broken toy behind the sofa forever",
      "Blame the neighbor's puppy",
      "Pretend the car only had three wheels",
    ],
    correctIndex: 0,
    funFact: "Super brave! Telling the truth makes your heart feel light as a feather and builds huge trust.",
  },
  {
    id: "q-desi-dholak",
    category: "desi_habits",
    question: "Why does a traditional wooden dholak make BOTH a deep bass sound and a crisp high sound?",
    options: [
      "One side is wider for deep 'Dha' beats and the other side is smaller for sharp 'Ta' beats",
      "It has tiny batteries hidden inside the rope",
      "It only plays bass notes on Sundays",
      "You have to blow air into it like a whistle",
    ],
    correctIndex: 0,
    funFact: "Dha-ge-na-ti! Folk musicians in Haryana play both sides together to create catchy dance rhythms!",
  },
  {
    id: "q-car-spoiler",
    category: "car_facts",
    question: "Why do fast rally and racing cars have a wing (spoiler) on the back?",
    options: [
      "It pushes the car gently down so the tyres grip the road tightly",
      "It helps the car fly up into the clouds",
      "It holds extra lunchboxes for the driver",
      "It works like an umbrella in the rain",
    ],
    correctIndex: 0,
    funFact: "Turbo brain! That downward air push is called downforce—it keeps rally cars super steady on turns.",
  },
  {
    id: "q-moral-speaking",
    category: "moral_stories",
    question: "In 'Dholak Beat & The Blue Rally Car', how did speaking on a steady beat help?",
    options: [
      "Everyone understood the smart question clearly and cheered",
      "It made the rally car start honking by itself",
      "It made everyone cover their ears",
      "It made the story end before anyone talked",
    ],
    correctIndex: 0,
    funFact: "Shabash! Taking one deep breath and speaking clearly helps adults listen to your coolest ideas.",
  },
  {
    id: "q-car-seatbelt",
    category: "car_facts",
    question: "What is the very first superhero habit to do as soon as you sit in the car?",
    options: [
      "Click your seatbelt snugly before the engine rolls",
      "Wave both hands outside the window",
      "Stand up between the front seats",
      "Press every dashboard button quickly",
    ],
    correctIndex: 0,
    funFact: "Click-clack, champ! Even the fastest Formula 1 drivers never move an inch without strapping in first.",
  },
  {
    id: "q-moral-sharing",
    category: "moral_stories",
    question: "When two friends both want the same steering wheel on the veranda, what works best?",
    options: [
      "Become a Pit-Stop Crew—share roles and swap turns fairly",
      "Pull hard until the toy snaps in half",
      "Take the wheel and run into another room",
      "Stop playing completely and sit grumpy",
    ],
    correctIndex: 0,
    funFact: "Pit-Stop Champion! Teamwork lets you build twice as much and have twice as many laughs.",
  },
  {
    id: "q-car-electric",
    category: "car_facts",
    question: "What powers an Electric Car (EV) instead of petrol or diesel?",
    options: [
      "A big rechargeable battery pack under the floor",
      "Buckets of chilled mango lassi",
      "Giant rubber bands wound by hand",
      "Windmills spinning inside the glovebox",
    ],
    correctIndex: 0,
    funFact: "Cool science! Electric cars are super quiet and create zero tailpipe smoke, helping keep our air clean!",
  },
  {
    id: "q-desi-bedtime",
    category: "desi_habits",
    question: "Why do smart 6-year-olds need 9 to 10 hours of peaceful sleep every night?",
    options: [
      "Sleep recharges the brain, strengthens memory, and helps you grow taller",
      "Because toys turn into pumpkins after 9 PM",
      "So your school bag packs itself magically",
      "Because the moon only shines when you snore",
    ],
    correctIndex: 0,
    funFact: "Nighttime is your brain's pit-stop recharge! Waking up fresh makes school and sports super fun.",
  },
  {
    id: "q-car-zebra",
    category: "car_facts",
    question: "Before stepping onto a white zebra crossing, which way should a smart Traffic Captain look?",
    options: [
      "Look right, look left, and look right again while holding an elder's hand",
      "Look straight down at your shoes and run fast",
      "Close both eyes and count to three",
      "Look straight up at the clouds",
    ],
    correctIndex: 0,
    funFact: "Wah, Captain! Checking both sides carefully and holding hands keeps every crossing 100% safe.",
  },
  {
    id: "q-moral-elders",
    category: "moral_stories",
    question: "When an elder like Dadi or Dada enters the room, what is a warm Indian good-manners greeting?",
    options: [
      "Smile brightly, say Namaste, and offer them a comfortable seat",
      "Keep staring at a phone screen without looking up",
      "Shout loudly from the other room",
      "Hide behind the curtain",
    ],
    correctIndex: 0,
    funFact: "Golden manners! Greeting elders with respect and a smile brings instant blessings and warmth.",
  },
  {
    id: "q-car-tyres",
    category: "car_facts",
    question: "Why do car tyres have deep zig-zag grooves (treads) carved into the rubber?",
    options: [
      "To push rainwater away and grip wet roads without slipping",
      "To make pretty footprints in birthday cake",
      "To hold small pebbles as souvenirs",
      "So the tyres weigh less than feathers",
    ],
    correctIndex: 0,
    funFact: "Smart engineer! Without grooves, tyres would slide on monsoon puddles like skates on ice.",
  },
  {
    id: "q-desi-anger",
    category: "desi_habits",
    question: "If your toy tower falls down and you feel angry heat rising inside, what cools your engine down?",
    options: [
      "Take 3 slow deep breaths and ask for a little help rebuilding",
      "Throw the wooden blocks across the bedroom",
      "Shout at everyone in the house",
      "Give up and never build anything again",
    ],
    correctIndex: 0,
    funFact: "Shabash! Three slow turbo-cooldown breaths calm your brain so you can build an even stronger tower!",
  },
];

export function getDailyTriviaSet(dateKey = getTodayDateKey()): QuizQuestion[] {
  // Deterministic daily rotation of 5 balanced questions from the bank
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) % 10007;
  }
  const offset = hash % DAILY_TRIVIA_BANK.length;
  const picked: QuizQuestion[] = [];
  for (let i = 0; i < 5; i++) {
    picked.push(DAILY_TRIVIA_BANK[(offset + i * 3) % DAILY_TRIVIA_BANK.length]);
  }
  return picked;
}

