import mongoose from "mongoose";
import dotenv from "dotenv";
import { TarotCard } from "./schema/tarot-card.model.js";

dotenv.config();

const MONGODB_URI = `${process.env.MONGODB_URI}/${process.env.DB_NAME}`;

/**
 * Convert card name to image filename
 * Example: "THE FOOL" => "/cards/the_fool.png"
 */
function cardNameToImagePath(cardName: string): string {
  return `/cards/${
    cardName
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "") // Remove special chars
      .replace(/\s+/g, "_") // Replace spaces with underscores
  }.png`;
}

// Comprehensive list of all 78 tarot cards
let TAROT_CARDS = [
  // MAJOR ARCANA (SE-00 – SE-21)
  {
    code: "SE-00",
    name: "THE FOOL",
    suit: "MAJOR_ARCANA",
    number: 0,
    coreMeaning:
      "Quantum beginning. A leap into the unknown. Activation of potential.",
    keyThemes: [
      "New path",
      "Trust",
      "Courage",
      "Innocence",
      "Risk",
      "Openness",
    ],
    archetypeEnergy:
      "The Initiator. The soul before structure. Pure potential.",
    symbolism: [
      "Cliff edge",
      "Open sky",
      "Light travel bag",
      "Dog as instinct",
      "First step into infinity",
    ],
    foundationalGuidance:
      "Trust the beginning. Do not overcalculate. Move with courage and curiosity.",
    imagePath: "/cards/SE-00.png",
    isPremium: false,
  },
  {
    code: "SE-01",
    name: "THE MAGICIAN",
    suit: "MAJOR_ARCANA",
    number: 1,
    coreMeaning: "Manifestation power. Conscious creation.",
    keyThemes: [
      "Focus",
      "Intention",
      "Execution",
      "Alignment",
      "Personal power",
    ],
    archetypeEnergy: "The Creator. The channel between vision and reality.",
    symbolism: [
      "Raised hand",
      "Tools on table",
      "Infinity symbol",
      "Directed will",
    ],
    foundationalGuidance:
      "Your thoughts and actions are aligned — use them deliberately.",
    imagePath: "/cards/SE-01.png",
    isPremium: false,
  },
  {
    code: "SE-02",
    name: "THE HIGH PRIESTESS",
    suit: "MAJOR_ARCANA",
    number: 2,
    coreMeaning: "Hidden knowledge. Inner wisdom.",
    keyThemes: ["Intuition", "Silence", "Mystery", "Subconscious awareness"],
    archetypeEnergy: "The Guardian of inner truth.",
    symbolism: ["Veil", "Moon energy", "Pillars of duality", "Sacred scroll"],
    foundationalGuidance: "Pause. Listen before acting.",
    imagePath: "/cards/SE-02.png",
    isPremium: false,
  },
  {
    code: "SE-03",
    name: "THE EMPRESS",
    suit: "MAJOR_ARCANA",
    number: 3,
    coreMeaning: "Creative expansion. Growth, fertility, abundance.",
    keyThemes: ["Growth", "Fertility", "Abundance", "Creation", "Nurture"],
    archetypeEnergy: "The Creator of all forms. Divine feminine at full power.",
    symbolism: ["Crown", "Flowing fields", "Water", "Throne"],
    foundationalGuidance:
      "Nurture what matters. Your creative power is unlimited.",
    imagePath: "/cards/SE-03.png",
    isPremium: false,
  },
  {
    code: "SE-04",
    name: "THE EMPEROR",
    suit: "MAJOR_ARCANA",
    number: 4,
    coreMeaning: "Authority & Structure. Leadership, stability, order.",
    keyThemes: ["Leadership", "Stability", "Order", "Control", "Authority"],
    archetypeEnergy:
      "The wielder of structured power. Divine masculine mastery.",
    symbolism: ["Crown", "Throne", "Scepter", "Fortress"],
    foundationalGuidance: "Build firm foundations. Order creates power.",
    imagePath: "/cards/SE-04.png",
    isPremium: false,
  },
  {
    code: "SE-05",
    name: "THE HIEROPHANT",
    suit: "MAJOR_ARCANA",
    number: 5,
    coreMeaning: "Spiritual law. Tradition, higher principles, teaching.",
    keyThemes: ["Tradition", "Higher principles", "Teaching", "System values"],
    archetypeEnergy: "The keeper of sacred knowledge.",
    symbolism: ["Religious vestments", "Keys", "Disciples"],
    foundationalGuidance:
      "Wisdom is passed down. Respect the teachings that matter.",
    imagePath: "/cards/SE-05.png",
    isPremium: false,
  },
  {
    code: "SE-06",
    name: "THE LOVERS",
    suit: "MAJOR_ARCANA",
    number: 6,
    coreMeaning: "Choice & Duality. Decision, relationship, alignment.",
    keyThemes: [
      "Decision",
      "Relationship",
      "Alignment",
      "Moral test",
      "Choice",
    ],
    archetypeEnergy: "The union of opposites. The test of authentic alignment.",
    symbolism: ["Two figures", "Angel", "Garden", "Apple"],
    foundationalGuidance: "Choose alignment. What you choose defines you.",
    imagePath: "/cards/SE-06.png",
    isPremium: false,
  },
  {
    code: "SE-07",
    name: "THE CHARIOT",
    suit: "MAJOR_ARCANA",
    number: 7,
    coreMeaning: "Controlled movement. Direction, discipline, victory.",
    keyThemes: [
      "Direction",
      "Discipline",
      "Victory",
      "Determination",
      "Control",
    ],
    archetypeEnergy: "The force of determined will in motion.",
    symbolism: ["Chariot", "Sphinxes", "Forward momentum"],
    foundationalGuidance:
      "Direct your force. Victory comes through focused power.",
    imagePath: "/cards/SE-07.png",
    isPremium: false,
  },
  {
    code: "SE-08",
    name: "STRENGTH",
    suit: "MAJOR_ARCANA",
    number: 8,
    coreMeaning: "Inner stability. Courage, calm power, emotional mastery.",
    keyThemes: ["Courage", "Calm power", "Emotional mastery", "Resilience"],
    archetypeEnergy: "The grace of inner strength. Gentle yet unstoppable.",
    symbolism: ["Woman with lion", "Infinity symbol", "Soft hands"],
    foundationalGuidance:
      "Strength is calm. Real power is quiet and unstoppable.",
    imagePath: "/cards/SE-08.png",
    isPremium: false,
  },
  {
    code: "SE-09",
    name: "THE HERMIT",
    suit: "MAJOR_ARCANA",
    number: 9,
    coreMeaning: "Inner guidance. Reflection, wisdom, solitude.",
    keyThemes: ["Reflection", "Wisdom", "Solitude", "Insight", "Searching"],
    archetypeEnergy: "The seeker within. Wisdom through introspection.",
    symbolism: ["Lantern", "Mountain", "Staff", "Solitary figure"],
    foundationalGuidance: "Go inward for answers. Wisdom is found in silence.",
    imagePath: "/cards/SE-09.png",
    isPremium: false,
  },
  {
    code: "SE-10",
    name: "WHEEL OF FORTUNE",
    suit: "MAJOR_ARCANA",
    number: 10,
    coreMeaning: "Timeline shift. Change, cycle, destiny, turning point.",
    keyThemes: ["Change", "Cycle", "Destiny", "Turning point", "Luck"],
    archetypeEnergy: "The alignment of seasons. Destiny in motion.",
    symbolism: ["Spinning wheel", "Creatures", "Higher plane"],
    foundationalGuidance:
      "The cycle turns. What rises will fall; what falls will rise.",
    imagePath: "/cards/SE-10.png",
    isPremium: false,
  },
  {
    code: "SE-11",
    name: "JUSTICE",
    suit: "MAJOR_ARCANA",
    number: 11,
    coreMeaning: "Energetic balance. Fairness, accountability, alignment.",
    keyThemes: [
      "Fairness",
      "Accountability",
      "Alignment",
      "Consequence",
      "Truth",
    ],
    archetypeEnergy: "The keeper of cosmic balance. Impartial and fair.",
    symbolism: ["Scales", "Sword", "Justness"],
    foundationalGuidance: "Truth has weight. Justice is always balanced.",
    imagePath: "/cards/SE-11.png",
    isPremium: false,
  },
  {
    code: "SE-12",
    name: "THE HANGED MAN",
    suit: "MAJOR_ARCANA",
    number: 12,
    coreMeaning: "Perspective reset. Pause, surrender, new vision.",
    keyThemes: ["Pause", "Surrender", "New vision", "Shift", "Suspension"],
    archetypeEnergy:
      "The one who surrenders to see truth. Wisdom through reversal.",
    symbolism: ["Hanging figure", "Halo", "Rope", "Tree"],
    foundationalGuidance: "Pause the familiar. Surrender opens new sight.",
    imagePath: "/cards/SE-12.png",
    isPremium: false,
  },
  {
    code: "SE-13",
    name: "DEATH",
    suit: "MAJOR_ARCANA",
    number: 13,
    coreMeaning: "Transformation portal. End of cycle, rebirth, deep change.",
    keyThemes: ["Release", "Rebirth", "Change", "Ending", "Transition"],
    archetypeEnergy: "The great transformer. Ending that births beginning.",
    symbolism: ["Skeleton", "Scythe", "Rising sun"],
    foundationalGuidance:
      "Let go completely. Partial release will not transform.",
    imagePath: "/cards/SE-13.png",
    isPremium: false,
  },
  {
    code: "SE-14",
    name: "TEMPERANCE",
    suit: "MAJOR_ARCANA",
    number: 14,
    coreMeaning: "Frequency alignment. Harmony, balance, integration.",
    keyThemes: ["Harmony", "Balance", "Integration", "Patience", "Healing"],
    archetypeEnergy: "The balancer of all elements. Perfect calibration.",
    symbolism: ["Two cups", "Angel", "Water flowing"],
    foundationalGuidance: "Blend your forces. Harmony accelerates healing.",
    imagePath: "/cards/SE-14.png",
    isPremium: false,
  },
  {
    code: "SE-15",
    name: "THE DEVIL",
    suit: "MAJOR_ARCANA",
    number: 15,
    coreMeaning: "Attachment matrix. Addiction, illusion, shadow.",
    keyThemes: ["Addiction", "Illusion", "Shadow", "Bondage", "Materialism"],
    archetypeEnergy: "The revealer of chains we wear. Master of illusion.",
    symbolism: ["Devil figure", "Chained humans", "Fire"],
    foundationalGuidance: "See what binds you. Awareness is the first key.",
    imagePath: "/cards/SE-15.png",
    isPremium: false,
  },
  {
    code: "SE-16",
    name: "THE TOWER",
    suit: "MAJOR_ARCANA",
    number: 16,
    coreMeaning: "Structure collapse. Sudden shift, revelation, breakdown.",
    keyThemes: [
      "Sudden shift",
      "Revelation",
      "Breakdown",
      "Awakening",
      "Release",
    ],
    archetypeEnergy:
      "The destroys false foundations. Liberation through rupture.",
    symbolism: ["Falling tower", "Lightning", "Destroyed crown"],
    foundationalGuidance:
      "What falls is not loss. It is awakening to what was already false.",
    imagePath: "/cards/SE-16.png",
    isPremium: false,
  },
  {
    code: "SE-17",
    name: "THE STAR",
    suit: "MAJOR_ARCANA",
    number: 17,
    coreMeaning: "Divine signal. Hope, inspiration, renewal.",
    keyThemes: ["Hope", "Inspiration", "Renewal", "Guidance", "Clarity"],
    archetypeEnergy: "The beacon of possibility. Light after darkness.",
    symbolism: ["Bright star", "Pouring water", "Nakedness"],
    foundationalGuidance: "Follow the light. Hope is always present.",
    imagePath: "/cards/SE-17.png",
    isPremium: false,
  },
  {
    code: "SE-18",
    name: "THE MOON",
    suit: "MAJOR_ARCANA",
    number: 18,
    coreMeaning: "Subconscious activation. Fear, intuition, hidden truth.",
    keyThemes: ["Fear", "Intuition", "Hidden truth", "Dreams", "Illusion"],
    archetypeEnergy: "The keeper of dreams and fears. Intuition made visible.",
    symbolism: ["Rising moon", "Path", "Dog and wolf"],
    foundationalGuidance:
      "Trust what you sense. The invisible is as real as the visible.",
    imagePath: "/cards/SE-18.png",
    isPremium: false,
  },
  {
    code: "SE-19",
    name: "THE SUN",
    suit: "MAJOR_ARCANA",
    number: 19,
    coreMeaning: "Conscious success. Joy, clarity, achievement.",
    keyThemes: ["Joy", "Clarity", "Achievement", "Vitality", "Success"],
    archetypeEnergy: "The life-giver. Pure radiance and achievement.",
    symbolism: ["Bright sun", "Child", "Horse", "Light"],
    foundationalGuidance: "You have arrived. Celebrate this brightness fully.",
    imagePath: "/cards/SE-19.png",
    isPremium: false,
  },
  {
    code: "SE-20",
    name: "JUDGEMENT",
    suit: "MAJOR_ARCANA",
    number: 20,
    coreMeaning: "Awakening call. Rebirth, decision, identity shift.",
    keyThemes: [
      "Rebirth",
      "Decision",
      "Identity shift",
      "Higher purpose",
      "Calling",
    ],
    archetypeEnergy: "The voice that calls you to your deeper self.",
    symbolism: ["Angel", "Figures rising", "Trumpet"],
    foundationalGuidance:
      "Hear the call to your higher self. This moment changes everything.",
    imagePath: "/cards/SE-20.png",
    isPremium: false,
  },
  {
    code: "SE-21",
    name: "THE WORLD",
    suit: "MAJOR_ARCANA",
    number: 21,
    coreMeaning: "Completion cycle. Fulfillment, integration, achievement.",
    keyThemes: ["Integration", "Success", "Mastery", "Wholeness", "Completion"],
    archetypeEnergy: "The integrated self. Completion and expansion.",
    symbolism: ["Wreath circle", "Four elements", "Cosmic harmony"],
    foundationalGuidance:
      "Recognize how far you have come. Completion opens new beginning.",
    imagePath: "/cards/SE-21.png",
    isPremium: false,
  },

  // WANDS (Fire/Action) - SE-22 to SE-35
  {
    code: "SE-22",
    name: "ACE OF WANDS",
    suit: "WANDS",
    number: 1,
    coreMeaning: "Quantum spark. Initiative, potential, raw energy.",
    keyThemes: [
      "Initiative",
      "Potential",
      "Raw energy",
      "Spark",
      "Inspiration",
    ],
    archetypeEnergy: "Pure creative fire. Instant possibility.",
    symbolism: ["Wand of fire", "Lightning", "New growth"],
    foundationalGuidance: "Your creative spark is alive. Act on it now.",
    imagePath: "/cards/SE-22.png",
    isPremium: false,
  },
  {
    code: "SE-23",
    name: "2 OF WANDS",
    suit: "WANDS",
    number: 2,
    coreMeaning: "Vision expansion. Planning, foresight, future-building.",
    keyThemes: [
      "Planning",
      "Foresight",
      "Future-building",
      "Vision",
      "Control",
    ],
    archetypeEnergy: "The planner of possibility.",
    symbolism: ["Two wands", "Globe", "Planning"],
    foundationalGuidance: "You see the path ahead. Plan with confidence.",
    imagePath: "/cards/SE-23.png",
    isPremium: false,
  },
  {
    code: "SE-24",
    name: "3 OF WANDS",
    suit: "WANDS",
    number: 3,
    coreMeaning: "Growth momentum. Exploration, progress, expansion.",
    keyThemes: ["Exploration", "Progress", "Expansion", "Vision", "Momentum"],
    archetypeEnergy: "Progress acceleration. Momentum unstoppable.",
    symbolism: ["Three wands", "Ships", "Forward view"],
    foundationalGuidance: "Your expansion is assured. Keep the momentum.",
    imagePath: "/cards/SE-24.png",
    isPremium: false,
  },
  {
    code: "SE-25",
    name: "4 OF WANDS",
    suit: "WANDS",
    number: 4,
    coreMeaning:
      "Foundation celebration. Stability, community, accomplishment.",
    keyThemes: [
      "Stability",
      "Community",
      "Accomplishment",
      "Celebration",
      "Foundation",
    ],
    archetypeEnergy: "Solid ground and joy together.",
    symbolism: ["Four wands", "Festival", "Celebration"],
    foundationalGuidance: "Celebrate your foundation. Community gathers.",
    imagePath: "/cards/SE-25.png",
    isPremium: false,
  },
  {
    code: "SE-26",
    name: "5 OF WANDS",
    suit: "WANDS",
    number: 5,
    coreMeaning: "Dynamic conflict. Competition, friction, growth challenge.",
    keyThemes: [
      "Competition",
      "Friction",
      "Growth through challenge",
      "Conflict",
    ],
    archetypeEnergy: "The forge that forges strength.",
    symbolism: ["Five clashing wands", "Struggle", "Tension"],
    foundationalGuidance: "Conflict sharpens you. Use this friction wisely.",
    imagePath: "/cards/SE-26.png",
    isPremium: false,
  },
  {
    code: "SE-27",
    name: "6 OF WANDS",
    suit: "WANDS",
    number: 6,
    coreMeaning: "Victory alignment. Recognition, success, confidence.",
    keyThemes: ["Recognition", "Success", "Confidence", "Victory", "Praise"],
    archetypeEnergy: "Victory earned and celebrated.",
    symbolism: ["Victory wreaths", "Recognition", "Laurel"],
    foundationalGuidance: "Your success is recognized. Own your victory.",
    imagePath: "/cards/SE-27.png",
    isPremium: false,
  },
  {
    code: "SE-28",
    name: "7 OF WANDS",
    suit: "WANDS",
    number: 7,
    coreMeaning: "Defiant resilience. Persistence, standing ground, courage.",
    keyThemes: [
      "Persistence",
      "Standing ground",
      "Courage",
      "Defense",
      "Resilience",
    ],
    archetypeEnergy: "The unmovable force.",
    symbolism: ["Defending wand", "High ground", "Stand"],
    foundationalGuidance: "Stand firm. Your position is strong.",
    imagePath: "/cards/SE-28.png",
    isPremium: false,
  },
  {
    code: "SE-29",
    name: "8 OF WANDS",
    suit: "WANDS",
    number: 8,
    coreMeaning: "Rapid frequency. Speed, movement, rapid alignment.",
    keyThemes: ["Speed", "Movement", "Rapid alignment", "Action", "Swiftness"],
    archetypeEnergy: "Velocity itself. Arrow toward target.",
    symbolism: ["Swift wands", "Flying", "Speed"],
    foundationalGuidance: "Move quickly. The window is now.",
    imagePath: "/cards/SE-29.png",
    isPremium: false,
  },
  {
    code: "SE-30",
    name: "9 OF WANDS",
    suit: "WANDS",
    number: 9,
    coreMeaning: "Sustained power. Endurance, vigilance, final push.",
    keyThemes: [
      "Endurance",
      "Vigilance",
      "Final push",
      "Strength",
      "Resilience",
    ],
    archetypeEnergy: "The almost-finished warrior.",
    symbolism: ["Nine wands", "Bandaged figure", "Readiness"],
    foundationalGuidance: "You are almost there. Endure to the finish.",
    imagePath: "/cards/SE-30.png",
    isPremium: false,
  },
  {
    code: "SE-31",
    name: "10 OF WANDS",
    suit: "WANDS",
    number: 10,
    coreMeaning: "Responsibility burden. Overload, heavy lifting, completion.",
    keyThemes: ["Overload", "Responsibility", "Heavy lifting", "Completion"],
    archetypeEnergy: "The final weight before release.",
    symbolism: ["Ten heavy wands", "Burdened figure"],
    foundationalGuidance: "You carry much. Release what isn't yours.",
    imagePath: "/cards/SE-31.png",
    isPremium: false,
  },
  {
    code: "SE-32",
    name: "PAGE OF WANDS",
    suit: "WANDS",
    number: 11,
    coreMeaning: "Creative explorer. Inspiration, curiosity, new approach.",
    keyThemes: ["Inspiration", "Curiosity", "New approach", "Youth", "Wonder"],
    archetypeEnergy: "The young seeker of fire.",
    symbolism: ["Young figure", "Wand", "Adventure"],
    foundationalGuidance: "Explore with curiosity. Your wonder is your power.",
    imagePath: "/cards/SE-32.png",
    isPremium: false,
  },
  {
    code: "SE-33",
    name: "KNIGHT OF WANDS",
    suit: "WANDS",
    number: 12,
    coreMeaning: "Impulse action. Adventure, speed, passion.",
    keyThemes: ["Adventure", "Speed", "Passion", "Energy", "Courage"],
    archetypeEnergy: "The rider of fire. Unstoppable energy.",
    symbolism: ["Knight on horse", "Wand high", "Fire"],
    foundationalGuidance: "Move with passion. Your fire cannot be stopped.",
    imagePath: "/cards/SE-33.png",
    isPremium: false,
  },
  {
    code: "SE-34",
    name: "QUEEN OF WANDS",
    suit: "WANDS",
    number: 13,
    coreMeaning: "Radiant confidence. Charisma, independence, vitality.",
    keyThemes: ["Charisma", "Independence", "Vitality", "Warmth", "Magnetism"],
    archetypeEnergy: "Confidence made flesh. Magnetic presence.",
    symbolism: ["Queen on throne", "Lion", "Wand"],
    foundationalGuidance: "Shine your light fully. Your charisma attracts.",
    imagePath: "/cards/SE-34.png",
    isPremium: false,
  },
  {
    code: "SE-35",
    name: "KING OF WANDS",
    suit: "WANDS",
    number: 14,
    coreMeaning: "Visionary leader. Authority, enterprise, mastery.",
    keyThemes: ["Authority", "Enterprise", "Mastery", "Leadership", "Vision"],
    archetypeEnergy: "The fire king. Absolute vision.",
    symbolism: ["King on throne", "Wand of command", "Royal"],
    foundationalGuidance: "Lead with vision. Your authority is unquestioned.",
    imagePath: "/cards/SE-35.png",
    isPremium: false,
  },

  // CUPS (Water/Emotion) - SE-36 to SE-49
  {
    code: "SE-36",
    name: "ACE OF CUPS",
    suit: "CUPS",
    number: 1,
    coreMeaning: "Emotional source. New love, intuition, pure feeling.",
    keyThemes: ["New love", "Intuition", "Pure feeling", "Emotion", "Gift"],
    archetypeEnergy: "Pure love itself. Emotional awakening.",
    symbolism: ["Cup overflowing", "Water", "Gift"],
    foundationalGuidance: "Open your heart. Love is flowing toward you.",
    imagePath: "/cards/SE-36.png",
    isPremium: false,
  },
  {
    code: "SE-37",
    name: "2 OF CUPS",
    suit: "CUPS",
    number: 2,
    coreMeaning: "Harmonic connection. Partnership, duality, balance.",
    keyThemes: ["Partnership", "Duality", "Balance", "Connection", "Union"],
    archetypeEnergy: "Two hearts aligned.",
    symbolism: ["Two cups", "Figures facing", "Connection"],
    foundationalGuidance: "Partnership deepens. Connection is mutual.",
    imagePath: "/cards/SE-37.png",
    isPremium: false,
  },
  {
    code: "SE-38",
    name: "3 OF CUPS",
    suit: "CUPS",
    number: 3,
    coreMeaning: "Joyful community. Celebration, friendship, connection.",
    keyThemes: ["Celebration", "Friendship", "Connection", "Joy", "Gathering"],
    archetypeEnergy: "Joy shared magnifies.",
    symbolism: ["Three figures", "Cups raised", "Celebration"],
    foundationalGuidance: "Join the celebration. Community enlivens you.",
    imagePath: "/cards/SE-38.png",
    isPremium: false,
  },
  {
    code: "SE-39",
    name: "4 OF CUPS",
    suit: "CUPS",
    number: 4,
    coreMeaning:
      "Inner withdrawal. Contemplation, re-evaluation, missed opportunities.",
    keyThemes: [
      "Contemplation",
      "Re-evaluation",
      "Missed opportunities",
      "Pause",
    ],
    archetypeEnergy: "The internal review.",
    symbolism: ["Figure contemplating", "Cups", "Stillness"],
    foundationalGuidance:
      "Reflect before responding. Something important awaits.",
    imagePath: "/cards/SE-39.png",
    isPremium: false,
  },
  {
    code: "SE-40",
    name: "5 OF CUPS",
    suit: "CUPS",
    number: 5,
    coreMeaning: "Emotional release. Grief, letting go, focus shift.",
    keyThemes: ["Grief", "Letting go", "Focus shift", "Loss", "Release"],
    archetypeEnergy: "Sorrow that purifies.",
    symbolism: ["Spilled cups", "Grieving figure", "Water"],
    foundationalGuidance: "Grieve what needs releasing. New clarity comes.",
    imagePath: "/cards/SE-40.png",
    isPremium: false,
  },
  {
    code: "SE-41",
    name: "6 OF CUPS",
    suit: "CUPS",
    number: 6,
    coreMeaning: "Past resonance. Nostalgia, innocence, childhood memory.",
    keyThemes: [
      "Nostalgia",
      "Innocence",
      "Childhood memory",
      "Warmth",
      "Comfort",
    ],
    archetypeEnergy: "Innocence remembered.",
    symbolism: ["Childhood figures", "Flowers", "Gift"],
    foundationalGuidance: "Honor what you once knew. Innocence guides you.",
    imagePath: "/cards/SE-41.png",
    isPremium: false,
  },
  {
    code: "SE-42",
    name: "7 OF CUPS",
    suit: "CUPS",
    number: 7,
    coreMeaning: "Illusionary choice. Imagination, options, projection.",
    keyThemes: ["Imagination", "Options", "Projection", "Illusion", "Choice"],
    archetypeEnergy: "Many illusions. One truth beneath.",
    symbolism: ["Seven cups", "Visions", "Choice"],
    foundationalGuidance: "Not all options are real. Choose the authentic.",
    imagePath: "/cards/SE-42.png",
    isPremium: false,
  },
  {
    code: "SE-43",
    name: "8 OF CUPS",
    suit: "CUPS",
    number: 8,
    coreMeaning: "Conscious departure. Moving on, seeking depth, withdrawal.",
    keyThemes: [
      "Moving on",
      "Seeking depth",
      "Withdrawal",
      "Search",
      "Journey",
    ],
    archetypeEnergy: "The seeker leaving comfort for deeper truth.",
    symbolism: ["Figure walking away", "Cups left behind", "Journey"],
    foundationalGuidance: "What you seek lies ahead. Move toward it.",
    imagePath: "/cards/SE-43.png",
    isPremium: false,
  },
  {
    code: "SE-44",
    name: "9 OF CUPS",
    suit: "CUPS",
    number: 9,
    coreMeaning: "Emotional fulfillment. Satisfaction, gratitude, contentment.",
    keyThemes: [
      "Satisfaction",
      "Gratitude",
      "Contentment",
      "Fulfillment",
      "Joy",
    ],
    archetypeEnergy: "Wishes come true.",
    symbolism: ["Nine cups", "Content figure", "Feast"],
    foundationalGuidance: "You have what you need. Enjoy it fully.",
    imagePath: "/cards/SE-44.png",
    isPremium: false,
  },
  {
    code: "SE-45",
    name: "10 OF CUPS",
    suit: "CUPS",
    number: 10,
    coreMeaning: "Total alignment. Harmony, family, ultimate joy.",
    keyThemes: ["Harmony", "Family", "Ultimate joy", "Alignment", "Completion"],
    archetypeEnergy: "Perfect family joy.",
    symbolism: ["Rainbow", "Family", "Joy"],
    foundationalGuidance: "Harmony is yours. Celebrate the wholeness.",
    imagePath: "/cards/SE-45.png",
    isPremium: false,
  },
  {
    code: "SE-46",
    name: "PAGE OF CUPS",
    suit: "CUPS",
    number: 11,
    coreMeaning:
      "Intuitive messenger. Creativity, softness, emotional insight.",
    keyThemes: [
      "Creativity",
      "Softness",
      "Emotional insight",
      "Intuition",
      "Wonder",
    ],
    archetypeEnergy: "The young dreamer.",
    symbolism: ["Young figure", "Cup", "Fish"],
    foundationalGuidance: "Listen to your intuition. Your heart knows.",
    imagePath: "/cards/SE-46.png",
    isPremium: false,
  },
  {
    code: "SE-47",
    name: "KNIGHT OF CUPS",
    suit: "CUPS",
    number: 12,
    coreMeaning: "Romantic traveler. Idealism, grace, following the heart.",
    keyThemes: [
      "Idealism",
      "Grace",
      "Following the heart",
      "Romance",
      "Vision",
    ],
    archetypeEnergy: "The romantic quest.",
    symbolism: ["Knight on horse", "Cup", "Journey"],
    foundationalGuidance: "Follow your heart's calling. Grace guides you.",
    imagePath: "/cards/SE-47.png",
    isPremium: false,
  },
  {
    code: "SE-48",
    name: "QUEEN OF CUPS",
    suit: "CUPS",
    number: 13,
    coreMeaning: "Empathic wisdom. Sensitivity, compassion, inner reflection.",
    keyThemes: [
      "Sensitivity",
      "Compassion",
      "Inner reflection",
      "Empathy",
      "Wisdom",
    ],
    archetypeEnergy: "The compassionate heart.",
    symbolism: ["Queen on throne", "Cup", "Water"],
    foundationalGuidance: "Your empathy is your strength. Trust your feelings.",
    imagePath: "/cards/SE-48.png",
    isPremium: false,
  },
  {
    code: "SE-49",
    name: "KING OF CUPS",
    suit: "CUPS",
    number: 14,
    coreMeaning: "Emotional mastery. Stability, diplomacy, calm influence.",
    keyThemes: [
      "Stability",
      "Diplomacy",
      "Calm influence",
      "Mastery",
      "Balance",
    ],
    archetypeEnergy: "The emotionally balanced ruler.",
    symbolism: ["King on throne", "Cup", "Control"],
    foundationalGuidance: "Master your emotions. Balance brings power.",
    imagePath: "/cards/SE-49.png",
    isPremium: false,
  },

  // SWORDS (Air/Mind) - SE-50 to SE-63
  {
    code: "SE-50",
    name: "ACE OF SWORDS",
    suit: "SWORDS",
    number: 1,
    coreMeaning: "Mental breakthrough. Clarity, truth, mental edge.",
    keyThemes: ["Clarity", "Truth", "Mental edge", "Breakthrough", "Awareness"],
    archetypeEnergy: "Truth cuts through illusion.",
    symbolism: ["Sword from sky", "Crown", "Clarity"],
    foundationalGuidance: "Truth is sharp and clear. Embrace it.",
    imagePath: "/cards/SE-50.png",
    isPremium: false,
  },
  {
    code: "SE-51",
    name: "2 OF SWORDS",
    suit: "SWORDS",
    number: 2,
    coreMeaning: "Decision stall. Indecision, stalemate, mental block.",
    keyThemes: [
      "Indecision",
      "Stalemate",
      "Mental block",
      "Confusion",
      "Blindness",
    ],
    archetypeEnergy: "The frozen moment of choice.",
    symbolism: ["Blindfolded figure", "Two swords", "Balance"],
    foundationalGuidance: "You know what to choose. Remove the blindfold.",
    imagePath: "/cards/SE-51.png",
    isPremium: false,
  },
  {
    code: "SE-52",
    name: "3 OF SWORDS",
    suit: "SWORDS",
    number: 3,
    coreMeaning: "Heart-mind split. Sorrow, release, painful realization.",
    keyThemes: [
      "Sorrow",
      "Release",
      "Painful realization",
      "Heartbreak",
      "Truth",
    ],
    archetypeEnergy: "Painful clarity.",
    symbolism: ["Three swords", "Heart pierced", "Rain"],
    foundationalGuidance: "This pain is truth. Let it break what's false.",
    imagePath: "/cards/SE-52.png",
    isPremium: false,
  },
  {
    code: "SE-53",
    name: "4 OF SWORDS",
    suit: "SWORDS",
    number: 4,
    coreMeaning: "Mental pause. Rest, recovery, inner stillness.",
    keyThemes: [
      "Rest",
      "Recovery",
      "Inner stillness",
      "Peace",
      "Contemplation",
    ],
    archetypeEnergy: "The necessary pause.",
    symbolism: ["Resting figure", "Swords", "Peace"],
    foundationalGuidance: "Rest your mind. Recovery begins in stillness.",
    imagePath: "/cards/SE-53.png",
    isPremium: false,
  },
  {
    code: "SE-54",
    name: "5 OF SWORDS",
    suit: "SWORDS",
    number: 5,
    coreMeaning: "Conflict logic. Challenge, discord, difficult outcome.",
    keyThemes: [
      "Challenge",
      "Discord",
      "Difficult outcome",
      "Conflict",
      "Loss",
    ],
    archetypeEnergy: "Victory that costs too much.",
    symbolism: ["Victorious figure", "Scattered swords", "Defeat"],
    foundationalGuidance:
      "Some victories hollow the winner. Choose differently.",
    imagePath: "/cards/SE-54.png",
    isPremium: false,
  },
  {
    code: "SE-55",
    name: "6 OF SWORDS",
    suit: "SWORDS",
    number: 6,
    coreMeaning: "Mental transition. Moving forward, relief, travel.",
    keyThemes: ["Moving forward", "Relief", "Travel", "Transition", "Escape"],
    archetypeEnergy: "The passage from one shore to another.",
    symbolism: ["Boat journey", "Six swords", "Water crossing"],
    foundationalGuidance: "Move toward what heals. The crossing succeeds.",
    imagePath: "/cards/SE-55.png",
    isPremium: false,
  },
  {
    code: "SE-56",
    name: "7 OF SWORDS",
    suit: "SWORDS",
    number: 7,
    coreMeaning: "Strategic stealth. Strategy, avoidance, cleverness.",
    keyThemes: ["Strategy", "Avoidance", "Cleverness", "Deception", "Cunning"],
    archetypeEnergy: "Clever escape.",
    symbolism: ["Sneaking figure", "Stolen swords", "Stealth"],
    foundationalGuidance:
      "Strategy only works briefly. Truth always catches up.",
    imagePath: "/cards/SE-56.png",
    isPremium: false,
  },
  {
    code: "SE-57",
    name: "8 OF SWORDS",
    suit: "SWORDS",
    number: 8,
    coreMeaning: "Limited perception. Confinement, self-imposed restriction.",
    keyThemes: [
      "Confinement",
      "Self-imposed restriction",
      "Anxiety",
      "Limitation",
    ],
    archetypeEnergy: "Prison of perspective.",
    symbolism: ["Bound figure", "Eight swords", "Trapped"],
    foundationalGuidance: "Your cage is perception. See beyond it.",
    imagePath: "/cards/SE-57.png",
    isPremium: false,
  },
  {
    code: "SE-58",
    name: "9 OF SWORDS",
    suit: "SWORDS",
    number: 9,
    coreMeaning: "Mental nightmare. Anxiety, fear, overthinking.",
    keyThemes: ["Anxiety", "Fear", "Overthinking", "Nightmare", "Despair"],
    archetypeEnergy: "The mind turned against itself.",
    symbolism: ["Waking nightmare", "Nine swords", "Darkness"],
    foundationalGuidance:
      "Your thoughts are not truth. Breathe. Let them pass.",
    imagePath: "/cards/SE-58.png",
    isPremium: false,
  },
  {
    code: "SE-59",
    name: "10 OF SWORDS",
    suit: "SWORDS",
    number: 10,
    coreMeaning: "Final cycle. Completion, ending, painful truth.",
    keyThemes: [
      "Completion",
      "Ending",
      "Painful truth",
      "Rock bottom",
      "Release",
    ],
    archetypeEnergy: "The absolute ending that births new beginning.",
    symbolism: ["Ten swords", "Fallen figure", "Dawn"],
    foundationalGuidance: "This ends. What comes next is liberation.",
    imagePath: "/cards/SE-59.png",
    isPremium: false,
  },
  {
    code: "SE-60",
    name: "PAGE OF SWORDS",
    suit: "SWORDS",
    number: 11,
    coreMeaning: "Mindful scout. Curiosity, communication, alertness.",
    keyThemes: [
      "Curiosity",
      "Communication",
      "Alertness",
      "Truth-seeking",
      "Youth",
    ],
    archetypeEnergy: "The young truth-seeker.",
    symbolism: ["Young figure", "Sword", "Alert"],
    foundationalGuidance: "Question everything. Your curiosity reveals truth.",
    imagePath: "/cards/SE-60.png",
    isPremium: false,
  },
  {
    code: "SE-61",
    name: "KNIGHT OF SWORDS",
    suit: "SWORDS",
    number: 12,
    coreMeaning: "Direct intellect. Speed, logic, decisive action.",
    keyThemes: ["Speed", "Logic", "Decisive action", "Intellect", "Truth"],
    archetypeEnergy: "The intellect in motion.",
    symbolism: ["Knight on horse", "Sword raised", "Speed"],
    foundationalGuidance: "Think sharply. Act decisively. Truth moves fast.",
    imagePath: "/cards/SE-61.png",
    isPremium: false,
  },
  {
    code: "SE-62",
    name: "QUEEN OF SWORDS",
    suit: "SWORDS",
    number: 13,
    coreMeaning: "Objective truth. Independence, clarity, precision.",
    keyThemes: [
      "Independence",
      "Clarity",
      "Precision",
      "Objectivity",
      "Intellect",
    ],
    archetypeEnergy: "The woman who sees clearly.",
    symbolism: ["Queen on throne", "Sword", "Clear sight"],
    foundationalGuidance: "See without emotion. Your clarity cuts through.",
    imagePath: "/cards/SE-62.png",
    isPremium: false,
  },
  {
    code: "SE-63",
    name: "KING OF SWORDS",
    suit: "SWORDS",
    number: 14,
    coreMeaning: "Mental authority. Justice, logic, wisdom.",
    keyThemes: ["Justice", "Logic", "Wisdom", "Authority", "Truth"],
    archetypeEnergy: "The master of mind.",
    symbolism: ["King on throne", "Sword of justice", "Authority"],
    foundationalGuidance: "Your mind has authority. Use it justly.",
    imagePath: "/cards/SE-63.png",
    isPremium: false,
  },

  // PENTACLES (Earth/Material) - SE-64 to SE-77
  {
    code: "SE-64",
    name: "ACE OF PENTACLES",
    suit: "PENTACLES",
    number: 1,
    coreMeaning: "Material potential. Opportunity, abundance, grounding.",
    keyThemes: [
      "Opportunity",
      "Abundance",
      "Grounding",
      "Potential",
      "Prosperity",
    ],
    archetypeEnergy: "Opportunity materialized.",
    symbolism: ["Pentacle falling", "Foundation", "Abundance"],
    foundationalGuidance: "Opportunity knocks in material form. Claim it.",
    imagePath: "/cards/SE-64.png",
    isPremium: false,
  },
  {
    code: "SE-65",
    name: "2 OF PENTACLES",
    suit: "PENTACLES",
    number: 2,
    coreMeaning: "Dynamic balance. Adaptation, juggling, flexibility.",
    keyThemes: ["Adaptation", "Juggling", "Flexibility", "Balance", "Movement"],
    archetypeEnergy: "Flowing balance.",
    symbolism: ["Juggling pentacles", "Figure dancing", "Balance"],
    foundationalGuidance: "Balance requires movement. Stay flexible.",
    imagePath: "/cards/SE-65.png",
    isPremium: false,
  },
  {
    code: "SE-66",
    name: "3 OF PENTACLES",
    suit: "PENTACLES",
    number: 3,
    coreMeaning: "Constructive effort. Collaboration, skill, building.",
    keyThemes: ["Collaboration", "Skill", "Building", "Teamwork", "Craft"],
    archetypeEnergy: "Master craftsmanship.",
    symbolism: ["Three pentacles", "Craftspeople", "Building"],
    foundationalGuidance: "Skill builds masterpieces. Collaborate fully.",
    imagePath: "/cards/SE-66.png",
    isPremium: false,
  },
  {
    code: "SE-67",
    name: "4 OF PENTACLES",
    suit: "PENTACLES",
    number: 4,
    coreMeaning: "Resource security. Control, stability, material hold.",
    keyThemes: [
      "Control",
      "Stability",
      "Material hold",
      "Security",
      "Possession",
    ],
    archetypeEnergy: "The secure grip.",
    symbolism: ["Figure holding pentacles", "Control", "Fortress"],
    foundationalGuidance: "Hold firmly, but not too tight. Flow matters.",
    imagePath: "/cards/SE-67.png",
    isPremium: false,
  },
  {
    code: "SE-68",
    name: "5 OF PENTACLES",
    suit: "PENTACLES",
    number: 5,
    coreMeaning: "Material lack. Hardship, resilience, seeking support.",
    keyThemes: [
      "Hardship",
      "Resilience",
      "Seeking support",
      "Lack",
      "Struggle",
    ],
    archetypeEnergy: "Hardship that teaches.",
    symbolism: ["Poor figures", "Cold", "Struggle"],
    foundationalGuidance: "Help is closer than you think. Reach out.",
    imagePath: "/cards/SE-68.png",
    isPremium: false,
  },
  {
    code: "SE-69",
    name: "6 OF PENTACLES",
    suit: "PENTACLES",
    number: 6,
    coreMeaning: "Balanced flow. Charity, sharing, fairness.",
    keyThemes: ["Charity", "Sharing", "Fairness", "Reciprocity", "Generosity"],
    archetypeEnergy: "Generosity balanced.",
    symbolism: ["Fair exchange", "Giving and receiving", "Balance"],
    foundationalGuidance: "Generosity returns. Give and receive equally.",
    imagePath: "/cards/SE-69.png",
    isPremium: false,
  },
  {
    code: "SE-70",
    name: "7 OF PENTACLES",
    suit: "PENTACLES",
    number: 7,
    coreMeaning: "Patient cultivation. Investment, assessment, results.",
    keyThemes: ["Investment", "Assessment", "Results", "Patience", "Growth"],
    archetypeEnergy: "The harvest being tended.",
    symbolism: ["Farmer assessing", "Growing pentacles", "Care"],
    foundationalGuidance: "Your investment yields fruit. Patience pays.",
    imagePath: "/cards/SE-70.png",
    isPremium: false,
  },
  {
    code: "SE-71",
    name: "8 OF PENTACLES",
    suit: "PENTACLES",
    number: 8,
    coreMeaning: "Skilled mastery. Dedication, craft, diligence.",
    keyThemes: ["Dedication", "Craft", "Diligence", "Mastery", "Learning"],
    archetypeEnergy: "Mastery through dedication.",
    symbolism: ["Craftsperson working", "Skill development", "Focus"],
    foundationalGuidance: "Mastery comes through dedication. Keep practicing.",
    imagePath: "/cards/SE-71.png",
    isPremium: false,
  },
  {
    code: "SE-72",
    name: "9 OF PENTACLES",
    suit: "PENTACLES",
    number: 9,
    coreMeaning: "Self-sustenance. Luxury, independence, fruition.",
    keyThemes: ["Luxury", "Independence", "Fruition", "Success", "Abundance"],
    archetypeEnergy: "Abundant self-sufficiency.",
    symbolism: ["Prosperous figure", "Garden abundance", "Luxury"],
    foundationalGuidance: "You have earned this. Enjoy your abundance.",
    imagePath: "/cards/SE-72.png",
    isPremium: false,
  },
  {
    code: "SE-73",
    name: "10 OF PENTACLES",
    suit: "PENTACLES",
    number: 10,
    coreMeaning: "Generational abundance. Legacy, stability, wholeness.",
    keyThemes: ["Legacy", "Stability", "Wholeness", "Family", "Inheritance"],
    archetypeEnergy: "Lasting abundance.",
    symbolism: ["Multigenerational family", "Wealth legacy", "Foundation"],
    foundationalGuidance: "You build for generations. Your legacy stands.",
    imagePath: "/cards/SE-73.png",
    isPremium: false,
  },
  {
    code: "SE-74",
    name: "PAGE OF PENTACLES",
    suit: "PENTACLES",
    number: 11,
    coreMeaning: "Grounded student. Manifestation, study, potential.",
    keyThemes: ["Manifestation", "Study", "Potential", "Learning", "Growth"],
    archetypeEnergy: "The eager earth student.",
    symbolism: ["Young figure with pentacle", "Study", "Potential"],
    foundationalGuidance: "Learn the craft. Your potential is real.",
    imagePath: "/cards/SE-74.png",
    isPremium: false,
  },
  {
    code: "SE-75",
    name: "KNIGHT OF PENTACLES",
    suit: "PENTACLES",
    number: 12,
    coreMeaning: "Steady progress. Reliability, persistence, rhythm.",
    keyThemes: [
      "Reliability",
      "Persistence",
      "Rhythm",
      "Steady progress",
      "Loyalty",
    ],
    archetypeEnergy: "The reliable worker.",
    symbolism: ["Knight with pentacle", "Steady horse", "Progress"],
    foundationalGuidance: "Steady work yields results. Keep the rhythm.",
    imagePath: "/cards/SE-75.png",
    isPremium: false,
  },
  {
    code: "SE-76",
    name: "QUEEN OF PENTACLES",
    suit: "PENTACLES",
    number: 13,
    coreMeaning: "Nurturing provider. Prosperity, care, stability.",
    keyThemes: ["Prosperity", "Care", "Stability", "Nurture", "Abundance"],
    archetypeEnergy: "The abundant caregiver.",
    symbolism: ["Queen with pentacle", "Garden abundance", "Care"],
    foundationalGuidance: "Nurture grows abundance. Care for yourself.",
    imagePath: "/cards/SE-76.png",
    isPremium: false,
  },
  {
    code: "SE-77",
    name: "KING OF PENTACLES",
    suit: "PENTACLES",
    number: 14,
    coreMeaning: "Material mastery. Wealth, success, solid foundation.",
    keyThemes: [
      "Wealth",
      "Success",
      "Solid foundation",
      "Mastery",
      "Authority",
    ],
    archetypeEnergy: "The wealthy master.",
    symbolism: ["King with pentacle", "Kingdom", "Authority"],
    foundationalGuidance: "Your kingdom is secure. Wealth is yours.",
    imagePath: "/cards/SE-77.png",
    isPremium: false,
  },
];

// Update imagePaths based on card names
TAROT_CARDS = TAROT_CARDS.map((card) => ({
  ...card,
  imagePath: cardNameToImagePath(card.name),
}));

async function connectDB(): Promise<void> {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log("✅ Connected to MongoDB");
  } catch (error) {
    console.error("❌ MongoDB connection error:", error);
    process.exit(1);
  }
}

async function seedTarotCards(): Promise<void> {
  try {
    // Check if cards already exist
    const existingCount = await TarotCard.countDocuments();

    if (existingCount > 0) {
      console.log(
        `⚠️  ${existingCount} tarot cards already exist. Skipping seeding...`,
      );
      return;
    }

    // Insert all cards
    const createdCards = await TarotCard.insertMany(TAROT_CARDS);

    console.log("✅ Tarot cards seeded successfully!");
    console.log(`📿 Total cards created: ${createdCards.length}`);
    console.log(`✨ Major Arcana: 22 cards (SE-00 to SE-21)`);
    console.log(`🔥 Wands: 14 cards (SE-22 to SE-35)`);
    console.log(`💧 Cups: 14 cards (SE-36 to SE-49)`);
    console.log(`⚔️  Swords: 14 cards (SE-50 to SE-63)`);
    console.log(`🌿 Pentacles: 14 cards (SE-64 to SE-77)`);
  } catch (error) {
    console.error("❌ Error seeding tarot cards:", error);
    throw error;
  }
}

async function removeTarotCards(): Promise<void> {
  try {
    const result = await TarotCard.deleteMany({});

    if (result.deletedCount > 0) {
      console.log(
        `✅ ${result.deletedCount} tarot cards removed successfully!`,
      );
    } else {
      console.log("⚠️  No tarot cards found to remove");
    }
  } catch (error) {
    console.error("❌ Error removing tarot cards:", error);
    throw error;
  }
}

async function listTarotCards(): Promise<void> {
  try {
    const cards = await TarotCard.find({}).select("code name suit").sort({
      code: 1,
    });

    if (cards.length === 0) {
      console.log("⚠️  No tarot cards found");
      return;
    }

    console.log(`📿 Total Cards: ${cards.length}\n`);

    // Group by suit
    const groupedCards = cards.reduce((acc: any, card: any) => {
      const suit = card.suit || "MAJOR_ARCANA";
      if (!acc[suit]) acc[suit] = [];
      acc[suit].push(`${card.code} - ${card.name}`);
      return acc;
    }, {});

    // Display grouped cards
    for (const [suit, cardList] of Object.entries(groupedCards)) {
      console.log(`\n${suit}:`);
      (cardList as string[]).forEach((card) => console.log(`  ${card}`));
    }
  } catch (error) {
    console.error("❌ Error listing tarot cards:", error);
    throw error;
  }
}

// Main execution
async function main(): Promise<void> {
  await connectDB();

  const command = process.argv[2];

  switch (command) {
    case "seed":
      await seedTarotCards();
      break;
    case "remove":
      await removeTarotCards();
      break;
    case "list":
      await listTarotCards();
      break;
    default:
      console.log("Usage: tsx src/tarot/tarot.seeder.ts <seed|remove|list>");
  }

  await mongoose.connection.close();
  console.log("✅ Database connection closed");
}

main().catch((error) => {
  console.error("❌ Fatal error:", error);
  process.exit(1);
});
