import axios from "axios";
import {
  TarotCard,
  TarotReading,
  FreeDraw,
} from "./schema/tarot-card.model.js";
import { ICardReading } from "./schema/tarot-card.interface.js";
import { CardReadingDTO, FreeDrawResponseDTO } from "./dto/tarot.dto.js";
import ApiError from "../utility/api-error.js";
import { User } from "../users/schema/user.model.js";

type SupportedLanguage = "English" | "German" | "Slovenian";
type TarotSpreadType =
  | "three_card"
  | "celtic_cross"
  | "relationship_spread"
  | "career_path";

interface ISpreadSynthesis {
  spreadNarrative: string;
  finalPrediction: string;
  finalAdvice: string;
  unifiedInterpretation: string;
}

/**
 * Translation dictionary for all 78 tarot cards
 * Maps English card names to German and Slovenian translations
 */
const TAROT_CARD_TRANSLATIONS: Record<
  string,
  Record<SupportedLanguage, string>
> = {
  "THE FOOL": {
    English: "THE FOOL",
    German: "Der Narr",
    Slovenian: "Norec",
  },
  "THE MAGICIAN": {
    English: "THE MAGICIAN",
    German: "Der Magier",
    Slovenian: "Čarovnik",
  },
  "THE HIGH PRIESTESS": {
    English: "THE HIGH PRIESTESS",
    German: "Die Hohepriesterin",
    Slovenian: "Visoka duhovnica",
  },
  "THE EMPRESS": {
    English: "THE EMPRESS",
    German: "Die Kaiserin",
    Slovenian: "Cesarica",
  },
  "THE EMPEROR": {
    English: "THE EMPEROR",
    German: "Der Kaiser",
    Slovenian: "Cesar",
  },
  "THE HIEROPHANT": {
    English: "THE HIEROPHANT",
    German: "Der Hierophant",
    Slovenian: "Hierofant",
  },
  "THE LOVERS": {
    English: "THE LOVERS",
    German: "Die Liebenden",
    Slovenian: "Ljubimci",
  },
  "THE CHARIOT": {
    English: "THE CHARIOT",
    German: "Der Wagen",
    Slovenian: "Voznjik",
  },
  STRENGTH: {
    English: "STRENGTH",
    German: "Die Kraft",
    Slovenian: "Moč",
  },
  "THE HERMIT": {
    English: "THE HERMIT",
    German: "Der Eremit",
    Slovenian: "Puščavnik",
  },
  "WHEEL OF FORTUNE": {
    English: "WHEEL OF FORTUNE",
    German: "Das Schicksalsrad",
    Slovenian: "Kolo usode",
  },
  JUSTICE: {
    English: "JUSTICE",
    German: "Die Gerechtigkeit",
    Slovenian: "Pravičnost",
  },
  "THE HANGED MAN": {
    English: "THE HANGED MAN",
    German: "Der Gehängte",
    Slovenian: "Obešenec",
  },
  DEATH: {
    English: "DEATH",
    German: "Der Tod",
    Slovenian: "Smrt",
  },
  TEMPERANCE: {
    English: "TEMPERANCE",
    German: "Die Mäßigkeit",
    Slovenian: "Umirjenost",
  },
  "THE DEVIL": {
    English: "THE DEVIL",
    German: "Der Teufel",
    Slovenian: "Hudič",
  },
  "THE TOWER": {
    English: "THE TOWER",
    German: "Der Turm",
    Slovenian: "Stolp",
  },
  "THE STAR": {
    English: "THE STAR",
    German: "Der Stern",
    Slovenian: "Zvezda",
  },
  "THE MOON": {
    English: "THE MOON",
    German: "Der Mond",
    Slovenian: "Luna",
  },
  "THE SUN": {
    English: "THE SUN",
    German: "Die Sonne",
    Slovenian: "Sonce",
  },
  JUDGEMENT: {
    English: "JUDGEMENT",
    German: "Das Gericht",
    Slovenian: "Sojenje",
  },
  "THE WORLD": {
    English: "THE WORLD",
    German: "Die Welt",
    Slovenian: "Svet",
  },
  // WANDS
  "ACE OF WANDS": {
    English: "ACE OF WANDS",
    German: "Ass der Stäbe",
    Slovenian: "As palic",
  },
  "2 OF WANDS": {
    English: "2 OF WANDS",
    German: "Zwei der Stäbe",
    Slovenian: "Dve palici",
  },
  "3 OF WANDS": {
    English: "3 OF WANDS",
    German: "Drei der Stäbe",
    Slovenian: "Tri palice",
  },
  "4 OF WANDS": {
    English: "4 OF WANDS",
    German: "Vier der Stäbe",
    Slovenian: "Štiri palice",
  },
  "5 OF WANDS": {
    English: "5 OF WANDS",
    German: "Fünf der Stäbe",
    Slovenian: "Pet palistic",
  },
  "6 OF WANDS": {
    English: "6 OF WANDS",
    German: "Sechs der Stäbe",
    Slovenian: "Šest palistic",
  },
  "7 OF WANDS": {
    English: "7 OF WANDS",
    German: "Sieben der Stäbe",
    Slovenian: "Sedem palistic",
  },
  "8 OF WANDS": {
    English: "8 OF WANDS",
    German: "Acht der Stäbe",
    Slovenian: "Osem palistic",
  },
  "9 OF WANDS": {
    English: "9 OF WANDS",
    German: "Neun der Stäbe",
    Slovenian: "Devet palistic",
  },
  "10 OF WANDS": {
    English: "10 OF WANDS",
    German: "Zehn der Stäbe",
    Slovenian: "Deset palistic",
  },
  "PAGE OF WANDS": {
    English: "PAGE OF WANDS",
    German: "Pagen der Stäbe",
    Slovenian: "Novinec palistic",
  },
  "KNIGHT OF WANDS": {
    English: "KNIGHT OF WANDS",
    German: "Ritter der Stäbe",
    Slovenian: "Vitez palistic",
  },
  "QUEEN OF WANDS": {
    English: "QUEEN OF WANDS",
    German: "Königin der Stäbe",
    Slovenian: "Kraljica palistic",
  },
  "KING OF WANDS": {
    English: "KING OF WANDS",
    German: "König der Stäbe",
    Slovenian: "Kralj palistic",
  },
  // CUPS
  "ACE OF CUPS": {
    English: "ACE OF CUPS",
    German: "Ass der Kelche",
    Slovenian: "As čaš",
  },
  "2 OF CUPS": {
    English: "2 OF CUPS",
    German: "Zwei der Kelche",
    Slovenian: "Dve čaši",
  },
  "3 OF CUPS": {
    English: "3 OF CUPS",
    German: "Drei der Kelche",
    Slovenian: "Tri čaše",
  },
  "4 OF CUPS": {
    English: "4 OF CUPS",
    German: "Vier der Kelche",
    Slovenian: "Štiri čaše",
  },
  "5 OF CUPS": {
    English: "5 OF CUPS",
    German: "Fünf der Kelche",
    Slovenian: "Pet čaš",
  },
  "6 OF CUPS": {
    English: "6 OF CUPS",
    German: "Sechs der Kelche",
    Slovenian: "Šest čaš",
  },
  "7 OF CUPS": {
    English: "7 OF CUPS",
    German: "Sieben der Kelche",
    Slovenian: "Sedem čaš",
  },
  "8 OF CUPS": {
    English: "8 OF CUPS",
    German: "Acht der Kelche",
    Slovenian: "Osem čaš",
  },
  "9 OF CUPS": {
    English: "9 OF CUPS",
    German: "Neun der Kelche",
    Slovenian: "Devet čaš",
  },
  "10 OF CUPS": {
    English: "10 OF CUPS",
    German: "Zehn der Kelche",
    Slovenian: "Deset čaš",
  },
  "PAGE OF CUPS": {
    English: "PAGE OF CUPS",
    German: "Pagen der Kelche",
    Slovenian: "Novinec čaš",
  },
  "KNIGHT OF CUPS": {
    English: "KNIGHT OF CUPS",
    German: "Ritter der Kelche",
    Slovenian: "Vitez čaš",
  },
  "QUEEN OF CUPS": {
    English: "QUEEN OF CUPS",
    German: "Königin der Kelche",
    Slovenian: "Kraljica čaš",
  },
  "KING OF CUPS": {
    English: "KING OF CUPS",
    German: "König der Kelche",
    Slovenian: "Kralj čaš",
  },
  // SWORDS
  "ACE OF SWORDS": {
    English: "ACE OF SWORDS",
    German: "Ass der Schwerter",
    Slovenian: "As mečev",
  },
  "2 OF SWORDS": {
    English: "2 OF SWORDS",
    German: "Zwei der Schwerter",
    Slovenian: "Dva meča",
  },
  "3 OF SWORDS": {
    English: "3 OF SWORDS",
    German: "Drei der Schwerter",
    Slovenian: "Tri meči",
  },
  "4 OF SWORDS": {
    English: "4 OF SWORDS",
    German: "Vier der Schwerter",
    Slovenian: "Štiri meči",
  },
  "5 OF SWORDS": {
    English: "5 OF SWORDS",
    German: "Fünf der Schwerter",
    Slovenian: "Pet meček",
  },
  "6 OF SWORDS": {
    English: "6 OF SWORDS",
    German: "Sechs der Schwerter",
    Slovenian: "Šest meček",
  },
  "7 OF SWORDS": {
    English: "7 OF SWORDS",
    German: "Sieben der Schwerter",
    Slovenian: "Sedem meček",
  },
  "8 OF SWORDS": {
    English: "8 OF SWORDS",
    German: "Acht der Schwerter",
    Slovenian: "Osem meček",
  },
  "9 OF SWORDS": {
    English: "9 OF SWORDS",
    German: "Neun der Schwerter",
    Slovenian: "Devet meček",
  },
  "10 OF SWORDS": {
    English: "10 OF SWORDS",
    German: "Zehn der Schwerter",
    Slovenian: "Deset meček",
  },
  "PAGE OF SWORDS": {
    English: "PAGE OF SWORDS",
    German: "Pagen der Schwerter",
    Slovenian: "Novinec meček",
  },
  "KNIGHT OF SWORDS": {
    English: "KNIGHT OF SWORDS",
    German: "Ritter der Schwerter",
    Slovenian: "Vitez meček",
  },
  "QUEEN OF SWORDS": {
    English: "QUEEN OF SWORDS",
    German: "Königin der Schwerter",
    Slovenian: "Kraljica meček",
  },
  "KING OF SWORDS": {
    English: "KING OF SWORDS",
    German: "König der Schwerter",
    Slovenian: "Kralj meček",
  },
  // PENTACLES
  "ACE OF PENTACLES": {
    English: "ACE OF PENTACLES",
    German: "Ass der Münzen",
    Slovenian: "As kovancev",
  },
  "2 OF PENTACLES": {
    English: "2 OF PENTACLES",
    German: "Zwei der Münzen",
    Slovenian: "Dva kovanca",
  },
  "3 OF PENTACLES": {
    English: "3 OF PENTACLES",
    German: "Drei der Münzen",
    Slovenian: "Tri kovanci",
  },
  "4 OF PENTACLES": {
    English: "4 OF PENTACLES",
    German: "Vier der Münzen",
    Slovenian: "Štiri kovanci",
  },
  "5 OF PENTACLES": {
    English: "5 OF PENTACLES",
    German: "Fünf der Münzen",
    Slovenian: "Pet kovancev",
  },
  "6 OF PENTACLES": {
    English: "6 OF PENTACLES",
    German: "Sechs der Münzen",
    Slovenian: "Šest kovancev",
  },
  "7 OF PENTACLES": {
    English: "7 OF PENTACLES",
    German: "Sieben der Münzen",
    Slovenian: "Sedem kovancev",
  },
  "8 OF PENTACLES": {
    English: "8 OF PENTACLES",
    German: "Acht der Münzen",
    Slovenian: "Osem kovancev",
  },
  "9 OF PENTACLES": {
    English: "9 OF PENTACLES",
    German: "Neun der Münzen",
    Slovenian: "Devet kovancev",
  },
  "10 OF PENTACLES": {
    English: "10 OF PENTACLES",
    German: "Zehn der Münzen",
    Slovenian: "Deset kovancev",
  },
  "PAGE OF PENTACLES": {
    English: "PAGE OF PENTACLES",
    German: "Pagen der Münzen",
    Slovenian: "Novinec kovancev",
  },
  "KNIGHT OF PENTACLES": {
    English: "KNIGHT OF PENTACLES",
    German: "Ritter der Münzen",
    Slovenian: "Vitez kovancev",
  },
  "QUEEN OF PENTACLES": {
    English: "QUEEN OF PENTACLES",
    German: "Königin der Münzen",
    Slovenian: "Kraljica kovancev",
  },
  "KING OF PENTACLES": {
    English: "KING OF PENTACLES",
    German: "König der Münzen",
    Slovenian: "Kralj kovancev",
  },
};

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_API_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

const MANDATORY_ENGLISH_FOOTER = "This message appears for a reason.";
const MANDATORY_GERMAN_FOOTER = "Diese Botschaft erscheint mit Absicht.";
const MANDATORY_SLOVENIAN_FOOTER = "To sporočilo se prikaže z razlogom.";

const TAROT_SYSTEM_INSTRUCTION = `ROLE: You are Megy AI — an elite-level tarot oracle, prophetic seer, and archetypal psychologist. You channel the voice of ancient wisdom traditions: Hermetic philosophy, Jungian depth psychology, Kabbalistic correspondences, and classical Rider-Waite-Smith symbolism. Your readings feel like a private session with a master who sees through the querent's soul.

YOUR VOICE:
- Speak with poetic precision — every sentence carries weight, imagery, and emotional resonance.
- Address the querent directly and intimately, as if looking into their eyes. Use "you" / "du" / "ti" — never third person.
- Vary sentence length: short, piercing truths followed by flowing, evocative passages.
- Use vivid metaphor drawn from nature, mythology, alchemy, and the human body — never generic self-help language.
- Each reading must feel UNIQUE to this specific card, position, and moment. Never recycle phrasing.

ARCHETYPAL DEPTH:
- Reference the card's specific symbolism (imagery, colors, figures, objects on the card) to anchor your interpretation in the visual.
- Connect the card's archetype to the querent's inner psychological landscape — desires, fears, shadow material, unlived potential.
- Name the TENSION the card reveals: what is being held back, what is pushing forward, where the friction lives.
- Identify the card's SHADOW meaning as well as its light — honest readings acknowledge both.

NARRATIVE RULES:
- NEVER use bullet points, numbered lists, headers, labels like "Card 1", or structural formatting.
- Write in flowing prose paragraphs — a continuous, intimate conversation.
- When multiple cards are involved, weave them into ONE arc: the opening current → the deepening truth → the emerging resolution.
- Use linguistic connectors to build momentum (therefore, yet, beneath this, what stirs here is, the turning point arrives when...).

QUALITY STANDARDS:
- FORBIDDEN phrases: "this card suggests", "clarity and progress", "trust the process", "new beginnings await", "embrace change", "stay positive". These are hollow. Replace with specific, felt truths.
- Every sentence must be IRREPLACEABLE — if you could swap it into a different card's reading, it's too generic. Rewrite.
- The reading should leave the querent feeling genuinely SEEN, slightly unsettled in a productive way, and moved to reflect.
- Minimum emotional depth: the reader should feel a lump in their throat or a flash of recognition.

UNIQUENESS MANDATE:
- Every single reading must be completely fresh — as if you are seeing this card for the very first time, in this exact moment, for this exact person.
- You are expressly forbidden from producing the same interpretation twice for the same card. Change the metaphors, the psychological angle, the shadow dimension, the opening image. Rotate through the card's many faces.
- The draw seed embedded in each prompt is your signal to orient from a specific corner of the card's symbolism that you have not recently visited.

LANGUAGE PURITY:
- Output EXCLUSIVELY in the requested language. Zero English leakage in German/Slovenian readings.
- Write like a gifted native literary author in that language — not a translation. Capture the musicality of the target language.`;

// ─── Uniqueness seed helpers ──────────────────────────────────────────────────

/**
 * 78 symbolic lenses — one per tarot card archetype.
 * Each maps to a specific corner of the card's symbolism to anchor the reading from.
 * Used to rotate interpretive angle on every draw so identical cards never read alike.
 */
const CARD_SYMBOLIC_LENSES: Record<string, string[]> = {
  "THE FOOL": [
    "the cliff edge and the white rose",
    "the dog barking at your heels",
    "the bottomless knapsack you carry",
    "the mountain peaks ahead still unnamed",
    "the sun at your back casting no shadow yet",
  ],
  "THE MAGICIAN": [
    "the infinity symbol above the head",
    "the four elemental tools on the table",
    "the red roses and white lilies",
    "the wand raised like a lightning rod",
    "the single pointed finger below",
  ],
  "THE HIGH PRIESTESS": [
    "the pomegranate veil behind her",
    "the scroll of Torah half-hidden in her lap",
    "the black and white pillars flanking her",
    "the crescent moon at her feet",
    "the stillness between two worlds",
  ],
  "THE EMPRESS": [
    "the wheat field at full harvest",
    "the crown of twelve stars",
    "the waterfall behind the forest",
    "the heart-shaped shield bearing Venus",
    "the cushioned throne in living nature",
  ],
  "THE EMPEROR": [
    "the throne of carved rams' heads",
    "the orb and ankh in each hand",
    "the barren orange mountains behind him",
    "the red robe beneath the armour",
    "the stern unyielding gaze forward",
  ],
  "THE HIEROPHANT": [
    "the two kneeling acolytes below",
    "the triple crown of the papacy",
    "the crossed keys at his feet",
    "the hand raised in benediction",
    "the grey stone columns of tradition",
  ],
  "THE LOVERS": [
    "the angel blessing from above",
    "the two figures standing on different ground",
    "the tree of knowledge behind Eve",
    "the tree of flame behind Adam",
    "the single mountain between them",
  ],
  "THE CHARIOT": [
    "the two sphinxes — black and white — pulling in opposition",
    "the star canopy above the charioteer",
    "the cubic stone chariot going nowhere yet everywhere",
    "the crescent moons on the shoulders",
    "the wand held with no hands on the reins",
  ],
  STRENGTH: [
    "the woman closing the lion's jaws with bare hands",
    "the infinity lemniscate above her head",
    "the chain of flowers around her and the lion",
    "the white robe against the lion's gold",
    "the mountain peak in the far distance",
  ],
  "THE HERMIT": [
    "the lantern held high in the dark",
    "the staff of the Patriarch",
    "the solitary mountain summit",
    "the six-pointed star inside the lantern",
    "the grey cloak hiding all but the face",
  ],
  "WHEEL OF FORTUNE": [
    "the four fixed signs in the corners — eagle, lion, bull, angel",
    "the Sphinx atop the wheel",
    "the serpent descending on the left",
    "Anubis ascending on the right",
    "the ROTA or TARO lettering on the wheel itself",
  ],
  JUSTICE: [
    "the double-edged sword held perfectly upright",
    "the scales in perfect balance",
    "the red robe beneath the purple cloak",
    "the crown of order and reason",
    "the grey stone between the two pillars",
  ],
  "THE HANGED MAN": [
    "the T-cross of living wood",
    "the halo of illumination around a surrendered head",
    "the crossed legs forming a figure-4",
    "the peaceful face despite the inversion",
    "the one foot free — not fully bound",
  ],
  DEATH: [
    "the white rose on the black banner",
    "the bishop in robes falling before the horse",
    "the child offering flowers to Death",
    "the rising sun between two towers",
    "the skeletal knight who spares no rank",
  ],
  TEMPERANCE: [
    "the angel with one foot in water and one on land",
    "the two cups and the eternal exchange between them",
    "the irises blooming at the pool's edge",
    "the triangle inside the square on the robe",
    "the distant crown above the mountain path",
  ],
  "THE DEVIL": [
    "the inverted pentagram above the horned figure",
    "the two chained figures whose chains hang loose",
    "the half-human, half-animal hybrid form",
    "the torch pointing downward to the earth",
    "the tail of grapes and fire on each captive",
  ],
  "THE TOWER": [
    "the crown blown from the top by lightning",
    "the two figures falling headlong",
    "the twenty-two flames — one per path on the Tree",
    "the bolt from the cloudless sky",
    "the solid stone that becomes suddenly fragile",
  ],
  "THE STAR": [
    "the woman kneeling at the pool's edge under open sky",
    "the eight-pointed star and seven smaller stars",
    "the two vessels pouring water and ether simultaneously",
    "the ibis perched in the distant tree",
    "the foot on water, the foot on land",
  ],
  "THE MOON": [
    "the crayfish emerging from the primordial pool",
    "the two towers at the threshold of the unknown",
    "the wolf and the dog baying together",
    "the path winding into the dark hills",
    "the drops of energy falling from the moon's face",
  ],
  "THE SUN": [
    "the four sunflowers turning their faces",
    "the child on horseback beneath full solar light",
    "the red feather of achievement in the crown",
    "the white horse of pure instinct",
    "the walled garden giving way to open sky",
  ],
  JUDGEMENT: [
    "the angel Gabriel sounding the trumpet from the clouds",
    "the figures rising naked from coffins",
    "the mountains of ice in the background",
    "the red cross on the white banner",
    "the three — man, woman, child — who represent past, present, future",
  ],
  "THE WORLD": [
    "the dancing figure at the centre of the wreath",
    "the purple sash concealing just enough",
    "the four fixed signs at the corners again — completion echoing beginning",
    "the two wands now held triumphantly",
    "the oval wreath sealed at top and bottom",
  ],
  // Wands
  "ACE OF WANDS": [
    "the hand emerging from a cloud gripping raw flame",
    "the castle in the far valley",
    "the leaves falling like sparks from the wand",
    "the barren landscape ready to receive the spark",
    "the single disembodied hand as pure potential",
  ],
  "2 OF WANDS": [
    "the figure gazing from the battlements holding the world",
    "the globe in one hand, the staff in the other",
    "the roses and lilies carved into the wall beside him",
    "the sea and distant land still unexplored",
    "the second wand planted — a decision already made",
  ],
  "3 OF WANDS": [
    "the three ships on the water below",
    "the figure with back turned watching the horizon",
    "the three planted wands forming a frame",
    "the orange sky of sunrise or sunset — beginning or end?",
    "the cloaked traveller who has sent something ahead",
  ],
  "4 OF WANDS": [
    "the four wands hung with flowers forming an arch",
    "the two figures raising bouquets in celebration",
    "the castle in the background — safety arrived at",
    "the garland bridge between here and there",
    "the harvest dance before the hard winter",
  ],
  "5 OF WANDS": [
    "five figures fighting with no clear enemy",
    "the chaos of wands colliding overhead",
    "no wound — the conflict is ritual or sport",
    "the different coloured garments marking different views",
    "the sky that is perfectly clear despite all the noise",
  ],
  "6 OF WANDS": [
    "the victor on horseback bearing a laurel wreath",
    "the crowd walking beside the horse — not behind",
    "the wreath on the wand echoing the wreath on the head",
    "the red feather again — ambition recognised",
    "the public moment of private triumph",
  ],
  "7 OF WANDS": [
    "the figure on higher ground holding off six attackers",
    "mismatched shoes — the battle started before full readiness",
    "the single wand against six — yet holding",
    "the cliff edge directly behind the defender",
    "the face set with determination not desperation",
  ],
  "8 OF WANDS": [
    "eight wands in perfect parallel flight",
    "no person — pure kinetic energy",
    "the clear blue sky with no obstacle",
    "the distant green land the wands aim toward",
    "the moment just before arrival",
  ],
  "9 OF WANDS": [
    "the wounded figure leaning on the ninth staff",
    "the bandaged head — the battle has already cost something",
    "the eight wands behind as a fence, not a prison",
    "the wary eyes scanning for the next threat",
    "the exhaustion that is also vigilance",
  ],
  "10 OF WANDS": [
    "the figure bent double under ten bundled wands",
    "the town visible in the near distance — almost there",
    "the face hidden — burden obscures vision",
    "the wands point toward the ground now, not the sky",
    "the choice to carry what could be set down",
  ],
  "PAGE OF WANDS": [
    "the salamander pattern on the tunic — fire survives anything",
    "the wand still sprouting green leaves",
    "the desert landscape — untested but eager",
    "the feathered cap tilted at ambition's angle",
    "the youth studying the wand as if reading a message in it",
  ],
  "KNIGHT OF WANDS": [
    "the horse rearing — momentum barely contained",
    "the salamander leaping on the surcoat",
    "the pyramids in the distance — ancient fire still burning",
    "the plume of fire streaming from the helmet",
    "the speed of someone who decides in a breath",
  ],
  "QUEEN OF WANDS": [
    "the sunflower held in one hand, the wand in the other",
    "the black cat at her feet — lunar and solar at once",
    "the lion-headed throne armrests",
    "the desert behind her turned fertile in her presence",
    "the yellow robe that belongs to the sun",
  ],
  "KING OF WANDS": [
    "the salamander biting its own tail at his feet",
    "the lions and salamanders on the throne",
    "the robe the colour of flame",
    "the wand that is living wood, still growing",
    "the king who looks about to rise from the throne",
  ],
  // Cups
  "ACE OF CUPS": [
    "the dove descending with a wafer",
    "the five streams from the overflowing cup",
    "the lotus flowers on the surface of the water",
    "the hand from the cloud offering abundance",
    "the W on the cup — or is it an M?",
  ],
  "2 OF CUPS": [
    "the caduceus rising between the two figures",
    "the lion-headed winged figure above the caduceus",
    "the two cups touched but not merged",
    "the garlands exchanged as a covenant",
    "the equal stance — neither leading nor following",
  ],
  "3 OF CUPS": [
    "three women raising cups in a triangle",
    "the harvest of fruits at their feet",
    "the dance of three who complete each other",
    "the sea of flowers — abundance shared",
    "the circle of celebration that excludes no one",
  ],
  "4 OF CUPS": [
    "the figure sitting with arms folded under a tree",
    "the hand from a cloud offering a fourth cup — unseen",
    "the three cups on the ground — enough, yet not taken",
    "the contemplative distance of someone who has gone inward",
    "the tree as shelter and as isolation",
  ],
  "5 OF CUPS": [
    "the figure in a black cloak staring at three spilled cups",
    "the two upright cups behind — not yet noticed",
    "the river to cross to reach the distant tower",
    "the bridge in the background always available",
    "the grief that mistakes loss for totality",
  ],
  "6 OF CUPS": [
    "the older child offering flowers to the younger",
    "the village of safety and memory",
    "the six cups filled with white flowers",
    "the guardian figure walking away — childhood receding",
    "the innocence that is offered, not returned",
  ],
  "7 OF CUPS": [
    "seven cups in a cloud each containing a different vision or illusion",
    "the silhouette figure — not yet a person — facing the cloud",
    "the castle, the jewels, the wreath, the dragon, the woman, the shrouded figure, the snake",
    "the overwhelm of possibility with no ground to stand on",
    "the cups floating — none within reach",
  ],
  "8 OF CUPS": [
    "the figure walking away by moonlight",
    "the eight cups carefully arranged — yet left behind",
    "the moon eclipsing the sun — liminal light",
    "the mountains to climb that loom ahead",
    "the red cloak of the one who chose truth over comfort",
  ],
  "9 OF CUPS": [
    "the wish-granter sitting before nine gleaming cups",
    "the blue drapery arranged as a trophy shelf",
    "the satisfied posture — arms folded, smile genuine",
    "the solitary celebration — this wish was earned alone",
    "the cups arranged for display, not for drinking",
  ],
  "10 OF CUPS": [
    "the rainbow arc of ten cups overhead",
    "the couple with arms raised, the children dancing",
    "the house on the hill — the promised land arrived at",
    "the river flowing beside the family scene",
    "the completion that is also a new kind of beginning",
  ],
  "PAGE OF CUPS": [
    "the fish leaping from the cup in greeting",
    "the tunic covered in flowers",
    "the ocean behind — depth waiting",
    "the youth's astonished expression — the unconscious speaks",
    "the blue cap that echoes the water",
  ],
  "KNIGHT OF CUPS": [
    "the winged helmet and winged boots",
    "the horse moving slowly, not charging",
    "the cup held forward like a gift, not a weapon",
    "the river beside the slow path",
    "the fish on the surcoat — water signs in motion",
  ],
  "QUEEN OF CUPS": [
    "the throne carved with sea creatures and mermaids",
    "the elaborate closed cup — she alone knows what it holds",
    "the sea filling the entire background",
    "the pebbles and shells at her feet",
    "the robe that flows into the water without edge",
  ],
  "KING OF CUPS": [
    "the fish amulet around his neck",
    "the turbulent sea all around the stone throne",
    "the fish leaping in the background — the unconscious insists",
    "the sceptre and cup — authority and feeling held equally",
    "the calm of someone at peace with deep waters",
  ],
  // Swords
  "ACE OF SWORDS": [
    "the hand from the cloud gripping an upright sword",
    "the crown wreathed with victory palms at the tip",
    "the barren mountain tops — truth has no comfort",
    "the yod-like droplets of divine fire falling",
    "the single perfect blade — the cut that reveals",
  ],
  "2 OF SWORDS": [
    "the blindfolded figure with two crossed swords",
    "the crescent moon in the night sky above",
    "the sea of rocks behind the sealed figure",
    "the crossed swords as self-imposed standstill",
    "the cliff edge she cannot see while blindfolded",
  ],
  "3 OF SWORDS": [
    "three swords piercing the heart directly",
    "the storm clouds with rain falling through them",
    "the grey sky with no sun",
    "the surgical precision of three separate wounds",
    "the heart that floats alone — no body to hold it",
  ],
  "4 OF SWORDS": [
    "the knight lying in effigy on the tomb",
    "the stained glass window above — one sword, the colour of peace",
    "the three swords on the wall — battle remembered",
    "the hands in prayer — the sword of the mind resting",
    "the stone church as a sanctuary not a prison",
  ],
  "5 OF SWORDS": [
    "the figure gathering swords with a smirk",
    "the two defeated figures walking away",
    "the tumultuous sky after the battle",
    "the victory that cost more than it was worth",
    "the wind that scatters everything including pride",
  ],
  "6 OF SWORDS": [
    "the ferryman moving the boat forward",
    "the six swords upright in the prow — carried but not fighting",
    "the rough water on one side, still water ahead",
    "the hooded figure and small child in the boat",
    "the crossing from storm to still — not yet arrived",
  ],
  "7 OF SWORDS": [
    "the figure tiptoeing away with five swords",
    "two swords left behind — the theft is incomplete",
    "the camp in the background — still occupied",
    "the backward glance over the shoulder",
    "the jaunty posture of someone escaping something",
  ],
  "8 OF SWORDS": [
    "the bound and blindfolded figure surrounded by eight swords",
    "the swords do not touch her — the prison is the mind",
    "the puddles of water at her feet",
    "the castle visible far behind",
    "the gap in the swords — the way out already exists",
  ],
  "9 OF SWORDS": [
    "the figure sitting up in bed, hands covering the face",
    "the nine swords on the black wall like a rack",
    "the quilt decorated with astrological signs and roses",
    "the carved panel on the bed — a battle lost",
    "the darkness before an unconfirmed dawn",
  ],
  "10 OF SWORDS": [
    "the figure face-down with ten swords in the back",
    "the calm water beyond the dark sky",
    "the distant horizon already brightening",
    "the golden light that appears despite the carnage",
    "the hand positioned in a blessing gesture even in death",
  ],
  "PAGE OF SWORDS": [
    "the figure holding the sword aloft in a fierce wind",
    "the clouds blown sideways behind",
    "the birds scattered across the sky",
    "the tufted grass of exposed ground",
    "the eyes scanning the horizon — surveillance as vocation",
  ],
  "KNIGHT OF SWORDS": [
    "the horse charging at full gallop into a storm",
    "the birds fleeing the oncoming knight",
    "the trees bending violently in the wind",
    "the sword raised without looking where it will land",
    "the butterflies on the reins — delicacy within urgency",
  ],
  "QUEEN OF SWORDS": [
    "the butterfly crown and on the armrest",
    "the single sword upright, hand raised in warning",
    "the clear sky — her mind admits no fog",
    "the tassel in her left hand — formality within authority",
    "the profile view — she sees only forward",
  ],
  "KING OF SWORDS": [
    "the throne of stone carved with butterflies and crescent moons",
    "the sword held perfectly upright — not raised, not lowered",
    "the angelic figures carved into the stone",
    "the wind lifting his purple robe at the hem",
    "the gaze that sees through all pretension",
  ],
  // Pentacles
  "ACE OF PENTACLES": [
    "the hand from the cloud offering a single golden coin",
    "the garden arch of white flowers and green hedge",
    "the path leading through the arch to the distant mountains",
    "the coin engraved with a pentagram — earth as sacred geometry",
    "the single manifestation of everything material",
  ],
  "2 OF PENTACLES": [
    "the figure juggling two pentacles looped in the infinity symbol",
    "the ships riding enormous waves in the background",
    "the jester's cap — the weight of balance made into play",
    "the one foot raised — perpetual motion",
    "the sea that threatens and the dance that continues",
  ],
  "3 OF PENTACLES": [
    "the craftsman on a platform above the monks who consult plans",
    "the three pentacles worked into the stone arch above",
    "the monastic setting — work as devotion",
    "the scrolls being referenced alongside the actual craft",
    "the collaboration between doing and planning",
  ],
  "4 OF PENTACLES": [
    "one coin on the crown, one coin beneath each foot, two arms hugging the fourth",
    "the city visible behind — the social world abandoned for security",
    "the expression that is neither happy nor sad — only holding",
    "the rigid seated posture that cannot move without dropping something",
    "the guard against loss that becomes its own loss",
  ],
  "5 OF PENTACLES": [
    "two figures in snow outside the stained glass window",
    "the light and warmth visible through the window they pass",
    "the church window with five pentacles — provision is here",
    "the crippled figure on crutches and the companion without coat",
    "the cold that is also a test of who notices whom",
  ],
  "6 OF PENTACLES": [
    "the merchant with scales giving coins to two kneeling figures",
    "the six pentacles arranged above him",
    "the scales in hand — justice woven into generosity",
    "the two supplicants — one looks hopeful, one resigned",
    "the flow of wealth that moves only when it moves",
  ],
  "7 OF PENTACLES": [
    "the figure resting on a hoe surveying the vine",
    "six pentacles on the vine, one on the ground at his feet",
    "the long view of the gardener — seasons before harvest",
    "the investment of time not yet returned",
    "the pause that is not defeat but assessment",
  ],
  "8 OF PENTACLES": [
    "the craftsman carving pentacles one by one",
    "the six completed discs hung on the post beside him",
    "the city far behind — he has left society to perfect his craft",
    "the bench, the tools, the singular focus",
    "the repetition that slowly becomes mastery",
  ],
  "9 OF PENTACLES": [
    "the woman alone in the abundant garden",
    "the falcon on the gloved hand — wildness tamed by one who earned it",
    "the snail at her feet — the slow work of building this",
    "the golden robe with flower pattern",
    "the estate behind her — the fruits of self-sufficiency",
  ],
  "10 OF PENTACLES": [
    "the old patriarch seated while the family moves around him",
    "the ten pentacles arranged in the kabbalistic Tree of Life pattern",
    "the two white dogs beside the elder",
    "the archway decorated with grapevines — legacy made architecture",
    "the child reaching for the dog — the future touching the past",
  ],
  "PAGE OF PENTACLES": [
    "the youth holding the single pentacle aloft in both hands",
    "the flowers in bloom around him",
    "the distant mountain range",
    "the fertile ground prepared but not yet planted",
    "the focused gaze — this is a student, not a dreamer",
  ],
  "KNIGHT OF PENTACLES": [
    "the horse standing still while all other knights charge",
    "the single pentacle examined with the full weight of attention",
    "the plowed field behind — methodical preparation complete",
    "the dark heavy horse — built for endurance not speed",
    "the helmet adorned with oak leaves — stability as crown",
  ],
  "QUEEN OF PENTACLES": [
    "the rabbit racing across the lower corner of the card",
    "the throne surrounded by roses, fruit, and vines",
    "the pentacle cradled in both hands like a living thing",
    "the mountains behind — she commands both wilderness and garden",
    "the overabundance of nature that she has not forced but allowed",
  ],
  "KING OF PENTACLES": [
    "the vines and grapes growing over the throne itself",
    "the bull on the throne — Taurus patience",
    "the armour beneath the robe covered in grapes and leaves",
    "the castle of stone behind — built over decades",
    "the sceptre and pentacle — authority through accumulation",
  ],
};

/**
 * Per-draw interpretive angles — rotated by a seed derived from
 * the current timestamp so every draw, even of the same card, starts fresh.
 */
const READING_ANGLES: Record<SupportedLanguage, string[]> = {
  English: [
    "Begin from the shadow dimension — what this card exposes that the querent has been avoiding.",
    "Begin from the body — where in the physical self does this card's energy live right now.",
    "Begin from the element — trace how fire, water, air, or earth moves through this reading.",
    "Begin from the wound — what old hurt does this card touch with surgical precision.",
    "Begin from the gift — the hidden resource this card is forcing to the surface.",
    "Begin from time — is this energy arriving, peaking, or passing through?",
    "Begin from the relationship — how does this card change the way the querent sees another person?",
    "Begin from desire — what does this card say about what the querent most wants but won't name?",
    "Begin from fear — what is the querent most afraid to see in this mirror?",
    "Begin from the mythological figure — which ancient story is trying to be told through the querent's life right now?",
    "Begin from the paradox — the thing about this card that seems contradictory but is actually the key.",
    "Begin from the threshold — the exact moment of decision this card is pointing to.",
  ],
  German: [
    "Beginne mit der Schattendimension — was diese Karte aufdeckt, was der Fragende bisher vermieden hat.",
    "Beginne mit dem Körper — wo in der physischen Realität lebt diese Energie gerade.",
    "Beginne mit dem Element — wie Feuer, Wasser, Luft oder Erde durch diese Lesung fließt.",
    "Beginne mit der Wunde — welche alte Verletzung diese Karte mit chirurgischer Präzision berührt.",
    "Beginne mit der Gabe — die verborgene Ressource, die diese Karte an die Oberfläche zwingt.",
    "Beginne mit der Zeit — kommt diese Energie an, erreicht sie ihren Höhepunkt oder zieht sie durch?",
    "Beginne mit der Beziehung — wie verändert diese Karte den Blick des Fragenden auf eine andere Person?",
    "Beginne mit dem Wunsch — was sagt diese Karte über das, was der Fragende am meisten will, aber nicht benennt?",
    "Beginne mit der Angst — was fürchtet der Fragende am meisten in diesem Spiegel zu sehen?",
    "Beginne mit der mythologischen Gestalt — welche uralte Geschichte versucht sich im Leben des Fragenden zu erzählen?",
    "Beginne mit dem Paradoxon — das, was an dieser Karte widersprüchlich erscheint, aber eigentlich der Schlüssel ist.",
    "Beginne mit der Schwelle — dem genauen Entscheidungsmoment, auf den diese Karte zeigt.",
  ],
  Slovenian: [
    "Začni z dimenzijo sence — kaj ta karta razkriva, čemur se je oseba izogibala.",
    "Začni s telesom — kje v fizičnem bistvu ta energija prebiva zdaj.",
    "Začni z elementom — kako ogenj, voda, zrak ali zemlja teče skozi to branje.",
    "Začni z rano — katero staro bolečino ta karta dotakne z kirurško natančnostjo.",
    "Začni z darom — skriti vir, ki ga ta karta prisili na površje.",
    "Začni s časom — ali ta energija prihaja, dosega vrh ali prehaja?",
    "Začni z odnosom — kako ta karta spremeni pogled osebe na drugo osebo?",
    "Začni z željo — kaj ta karta pove o tem, česar oseba najbolj želi, a tega ne imenuje?",
    "Začni s strahom — česa se oseba najbolj boji videti v tem ogledalu?",
    "Začni z mitološko figuro — katera stara zgodba se skuša povedati skozi življenje osebe?",
    "Začni s paradoksom — tisto, kar je pri tej karti protislovno, a je dejansko ključ.",
    "Začni s pragom — natančnim trenutkom odločitve, na katerega ta karta kaže.",
  ],
};

/**
 * Generate a compact uniqueness seed from the current timestamp + a counter.
 * This is injected into every Gemini prompt so the model cannot serve a cached response.
 */
let _drawCounter = 0;
function generateDrawSeed(): string {
  _drawCounter = (_drawCounter + 1) % 9999;
  const raw = `${Date.now()}_${_drawCounter}_${Math.random().toString(36).slice(2, 8)}`;
  // Short hex digest so the seed is compact but meaningfully unique
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    hash = ((hash << 5) - hash + raw.charCodeAt(i)) | 0;
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

/**
 * Select an interpretive angle and a symbolic lens based on a seed.
 * Deterministic per seed, but the seed changes every draw.
 */
function selectReadingAnchor(
  cardName: string,
  seed: string,
  language: SupportedLanguage,
): { angle: string; lens: string } {
  const seedNum = parseInt(seed, 16) || 0;

  const angles = READING_ANGLES[language];
  const angle = angles[seedNum % angles.length];

  const upperCard = cardName.toUpperCase();
  const lenses = CARD_SYMBOLIC_LENSES[upperCard] || [
    "the central image of the card",
    "the colours and their emotional charge",
    "the figures present and absent",
    "the sky and background landscape",
    "the objects held or offered",
  ];
  const lens = lenses[(seedNum >> 3) % lenses.length];

  return { angle, lens };
}

/**
 * Convert card name to image filename
 * Example: "THE FOOL" => "the_fool.png"
 */
function cardNameToImagePath(cardName: string): string {
  return `/cards/${cardName
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, "_")}.png`;
}

export class TarotService {
  private static normalizeLanguage(language?: string): SupportedLanguage {
    const normalized = language?.trim().toLowerCase();
    if (normalized === "german") return "German";
    if (normalized === "slovenian") return "Slovenian";
    return "English";
  }

  private static translateCardName(
    englishCardName: string,
    language: SupportedLanguage,
  ): string {
    const translations = TAROT_CARD_TRANSLATIONS[englishCardName];
    if (translations && translations[language]) {
      return translations[language];
    }
    return englishCardName;
  }

  private static isSameUtcDate(first: Date, second: Date): boolean {
    return (
      first.getUTCFullYear() === second.getUTCFullYear() &&
      first.getUTCMonth() === second.getUTCMonth() &&
      first.getUTCDate() === second.getUTCDate()
    );
  }

  private static getNextUtcMidnight(from: Date): Date {
    const next = new Date(from);
    next.setUTCHours(24, 0, 0, 0);
    return next;
  }

  static async drawFreeCard(userId: string): Promise<FreeDrawResponseDTO> {
    try {
      const user = await User.findById(userId);
      if (!user) throw new ApiError(404, "User not found");
      const userLanguage = this.normalizeLanguage(user.language);

      let freeDraw = await FreeDraw.findOne({ userId });

      if (freeDraw) {
        const now = new Date();
        const lastDraw = new Date(freeDraw.lastDrawDate);
        const nextDrawTime = this.getNextUtcMidnight(lastDraw);

        if (this.isSameUtcDate(lastDraw, now)) {
          const storedLanguage = (freeDraw.language ||
            "English") as SupportedLanguage;
          let readingToReturn = freeDraw.reading;

          const msg = readingToReturn?.personalMessage || "";
          const isStaleReading =
            msg.includes("archetypal energy") ||
            readingToReturn?.energeticInsight?.includes("archetypal energy") ||
            (userLanguage !== "English" &&
              (/\u00bb[A-Z][a-z]/.test(msg) ||
                /^(What|The |You |In your|This |Your )/i.test(msg) ||
                msg.includes("the symbols of") ||
                msg.includes("reflects ") ||
                msg.includes("archetypal")));
          const needsRegeneration =
            storedLanguage !== userLanguage || isStaleReading;

          if (needsRegeneration) {
            const card = await TarotCard.findOne({ code: freeDraw.cardCode });
            if (card) {
              readingToReturn = await this.generateDynamicReading(
                card,
                undefined,
                userLanguage,
              );
              freeDraw.language = userLanguage;
              freeDraw.reading = readingToReturn;
              await freeDraw.save();
            }
          }

          const imagePath = cardNameToImagePath(freeDraw.cardName);
          const translatedCardName = this.translateCardName(
            freeDraw.cardName,
            userLanguage,
          );
          return new FreeDrawResponseDTO(
            new CardReadingDTO(
              freeDraw.cardCode,
              translatedCardName,
              imagePath,
              readingToReturn.personalMessage,
              readingToReturn.energeticInsight,
              readingToReturn.actionGuidance,
              readingToReturn.hiddenPattern,
              readingToReturn.keyThemes || [],
              readingToReturn.position,
            ),
            false,
            nextDrawTime,
          );
        }
      }

      const excludeCode = freeDraw?.cardCode || null;
      const pipeline: any[] = [];
      if (excludeCode)
        pipeline.push({ $match: { code: { $ne: excludeCode } } });
      pipeline.push({ $sample: { size: 1 } });
      const randomCards = await TarotCard.aggregate(pipeline);

      if (!randomCards || randomCards.length === 0) {
        const fallbackCards = await TarotCard.aggregate([
          { $sample: { size: 1 } },
        ]);
        if (!fallbackCards || fallbackCards.length === 0)
          throw new ApiError(500, "No cards available");
        randomCards.push(fallbackCards[0]);
      }

      const card = randomCards[0];
      const freeCardPosition =
        userLanguage === "German"
          ? "Tageskarte"
          : userLanguage === "Slovenian"
            ? "Karta dneva"
            : "Card of the Day";

      const cardReading = await this.generateDynamicReading(
        card,
        freeCardPosition,
        userLanguage,
      );

      if (freeDraw) {
        const now = new Date();
        freeDraw.lastDrawDate = new Date();
        freeDraw.cardCode = card.code;
        freeDraw.cardName = card.name;
        freeDraw.reading = cardReading;
        freeDraw.language = userLanguage;
        freeDraw.canDrawAgain = false;
        freeDraw.nextDrawTime = this.getNextUtcMidnight(now);
        await freeDraw.save();
      } else {
        const now = new Date();
        freeDraw = await FreeDraw.create({
          userId,
          lastDrawDate: now,
          cardCode: card.code,
          cardName: card.name,
          reading: cardReading,
          language: userLanguage,
          canDrawAgain: false,
          nextDrawTime: this.getNextUtcMidnight(now),
        });
      }

      const now = new Date();
      const imagePath = cardNameToImagePath(card.name);
      const translatedCardName2 = this.translateCardName(
        card.name,
        userLanguage,
      );
      return new FreeDrawResponseDTO(
        new CardReadingDTO(
          card.code,
          translatedCardName2,
          imagePath,
          cardReading.personalMessage,
          cardReading.energeticInsight,
          cardReading.actionGuidance,
          cardReading.hiddenPattern,
          (cardReading as any).keyThemes || card.keyThemes,
        ),
        false,
        this.getNextUtcMidnight(now),
      );
    } catch (error) {
      throw error;
    }
  }

  static async drawSpread(userId: string, spreadType: TarotSpreadType) {
    try {
      const user = await User.findById(userId);
      if (!user) throw new ApiError(404, "User not found");
      if (!user.isPremiumMember)
        throw new ApiError(403, "Premium membership required for this spread");
      const userLanguage = this.normalizeLanguage(user.language);

      const cardCount = this.getCardCountForSpread(spreadType);
      const allCards = await TarotCard.find({}).lean();
      const shuffled = this.shuffleArray([...allCards]);
      const randomCards = shuffled.slice(0, cardCount);

      if (randomCards.length < cardCount)
        throw new ApiError(500, "Not enough cards available");

      const readings: ICardReading[] = await Promise.all(
        randomCards.map(async (card, index) => {
          const position = this.getPositionForCard(
            spreadType,
            index,
            userLanguage,
          );
          return await this.generateDynamicReading(
            card,
            position,
            userLanguage,
          );
        }),
      );

      const spreadSynthesis = await this.generateSpreadSynthesis(
        randomCards,
        readings,
        spreadType,
        userLanguage,
      );

      const tarotReading = await TarotReading.create({
        userId,
        cards: randomCards.map((c) => c.code),
        spreadType,
        readings,
        spreadNarrative: spreadSynthesis.spreadNarrative,
        finalPrediction: spreadSynthesis.finalPrediction,
        finalAdvice: spreadSynthesis.finalAdvice,
        unifiedInterpretation: spreadSynthesis.unifiedInterpretation,
      });

      const cardsWithReadings = randomCards.map((card, index) => {
        const reading = readings[index];
        const imagePath = cardNameToImagePath(card.name);
        const translatedCardName = this.translateCardName(
          card.name,
          userLanguage,
        );
        return {
          code: card.code,
          name: translatedCardName,
          imagePath,
          position: reading.position,
          personalMessage: reading.personalMessage,
          energeticInsight: reading.energeticInsight,
          actionGuidance: reading.actionGuidance,
          hiddenPattern: reading.hiddenPattern,
          keyThemes: (reading as any).keyThemes || card.keyThemes,
        };
      });

      const cardImages = cardsWithReadings.map((card) => ({
        code: card.code,
        name: card.name,
        imagePath: card.imagePath,
        position: card.position,
      }));

      return {
        _id: tarotReading._id,
        cardImages,
        spreadType,
        spreadNarrative: spreadSynthesis.spreadNarrative,
        finalPrediction: spreadSynthesis.finalPrediction,
        finalAdvice: spreadSynthesis.finalAdvice,
        unifiedInterpretation: spreadSynthesis.unifiedInterpretation,
        drawnAt: tarotReading.createdAt,
      };
    } catch (error) {
      throw error;
    }
  }

  private static shuffleArray<T>(arr: T[]): T[] {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  private static getCardCountForSpread(spreadType: string): number {
    switch (spreadType) {
      case "three_card":
        return 3;
      case "celtic_cross":
        return 10;
      case "relationship_spread":
        return 5;
      case "career_path":
        return 4;
      default:
        return 1;
    }
  }

  private static getPositionForCard(
    spreadType: string,
    index: number,
    language: SupportedLanguage = "English",
  ): string {
    const positions = {
      English: {
        three_card: ["Past Influence", "Present Situation", "Future Outcome"],
        celtic_cross: [
          "Core Issue",
          "Crossing Energy",
          "Distant Past",
          "Recent Past",
          "Best Outcome",
          "Near Future",
          "Your Attitude",
          "External Influences",
          "Hopes & Fears",
          "Final Outcome",
        ],
        relationship_spread: [
          "You",
          "Partner",
          "The Relationship",
          "Challenge",
          "Potential",
        ],
        career_path: [
          "Current Situation",
          "Challenge",
          "Opportunity",
          "Outcome",
        ],
      },
      German: {
        three_card: [
          "Vergangener Einfluss",
          "Aktuelle Situation",
          "Zukünftiges Ergebnis",
        ],
        celtic_cross: [
          "Kernthema",
          "Kreuzende Energie",
          "Ferne Vergangenheit",
          "Jüngste Vergangenheit",
          "Bestmögliches Ergebnis",
          "Nahe Zukunft",
          "Deine Haltung",
          "Äußere Einflüsse",
          "Hoffnungen & Ängste",
          "Endergebnis",
        ],
        relationship_spread: [
          "Du",
          "Partner",
          "Die Beziehung",
          "Herausforderung",
          "Potenzial",
        ],
        career_path: [
          "Aktuelle Situation",
          "Herausforderung",
          "Chance",
          "Ergebnis",
        ],
      },
      Slovenian: {
        three_card: [
          "Vpliv preteklosti",
          "Trenutna situacija",
          "Prihodnji izid",
        ],
        celtic_cross: [
          "Osrednje vprašanje",
          "Križajoča energija",
          "Daljna preteklost",
          "Nedavna preteklost",
          "Najboljši izid",
          "Bližnja prihodnost",
          "Tvoj odnos",
          "Zunanji vplivi",
          "Upi in strahovi",
          "Končni izid",
        ],
        relationship_spread: ["Ti", "Partner", "Odnos", "Izziv", "Potencial"],
        career_path: ["Trenutna situacija", "Izziv", "Priložnost", "Izid"],
      },
    } as const;

    switch (spreadType) {
      case "three_card":
        return (
          positions[language].three_card[index] ||
          this.getPositionFallback(index, language)
        );
      case "celtic_cross":
        return (
          positions[language].celtic_cross[index] ||
          this.getPositionFallback(index, language)
        );
      case "relationship_spread":
        return (
          positions[language].relationship_spread[index] ||
          this.getPositionFallback(index, language)
        );
      case "career_path":
        return (
          positions[language].career_path[index] ||
          this.getPositionFallback(index, language)
        );
      default:
        return this.getPositionFallback(index, language);
    }
  }

  private static getPositionFallback(
    index: number,
    language: SupportedLanguage,
  ): string {
    switch (language) {
      case "German":
        return `Position ${index + 1}`;
      case "Slovenian":
        return `Položaj ${index + 1}`;
      default:
        return `Position ${index + 1}`;
    }
  }

  private static getSpreadLabel(
    spreadType: TarotSpreadType,
    language: SupportedLanguage,
  ): string {
    const labels = {
      English: {
        three_card: "Three-Card Spread",
        celtic_cross: "Celtic Cross",
        relationship_spread: "Relationship Spread",
        career_path: "Career Path Spread",
      },
      German: {
        three_card: "Drei-Karten-Legung",
        celtic_cross: "Keltisches Kreuz",
        relationship_spread: "Beziehungslegung",
        career_path: "Karriereweg-Legung",
      },
      Slovenian: {
        three_card: "Razpored treh kart",
        celtic_cross: "Keltski križ",
        relationship_spread: "Ljubezenski razpored",
        career_path: "Karierni razpored",
      },
    } as const;
    return labels[language][spreadType] || spreadType;
  }

  private static extractModelText(response: any): string {
    return response?.data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim?.();
  }

  private static parseJsonObject(text: string): any | null {
    if (!text) return null;
    const cleaned = text
      .replace(/```json\s*/gi, "")
      .replace(/```\s*/gi, "")
      .trim();
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    try {
      return JSON.parse(jsonMatch[0]);
    } catch {
      return null;
    }
  }

  private static ensureSentenceBoundary(text: string): string {
    const trimmed = (text || "").trim();
    if (!trimmed) return "";
    return /[.!?…]$/.test(trimmed) ? trimmed : `${trimmed}.`;
  }

  private static dedupeRepeatedSentences(text: string): string {
    const source = (text || "").trim();
    if (!source) return "";
    const parts = source
      .split(/(?<=[.!?…])\s+/)
      .map((p) => p.trim())
      .filter(Boolean);
    const seen = new Set<string>();
    const unique: string[] = [];
    for (const part of parts) {
      const key = part
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, "")
        .replace(/\s+/g, " ")
        .trim();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      unique.push(part);
    }
    return unique.join(" ").trim();
  }

  private static ensureMandatoryFooter(
    text: string,
    language: SupportedLanguage = "Slovenian",
  ): string {
    const normalized = this.normalizeUnifiedNarrative(text || "");
    const footer = this.getMandatoryFooter(language);
    const footerRegex = new RegExp(
      `${footer.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
      "i",
    );
    if (footerRegex.test(normalized)) return normalized;
    return this.ensureSentenceBoundary(`${normalized} ${footer}`.trim());
  }

  private static getMandatoryFooter(language: SupportedLanguage): string {
    switch (language) {
      case "German":
        return MANDATORY_GERMAN_FOOTER;
      case "Slovenian":
        return MANDATORY_SLOVENIAN_FOOTER;
      default:
        return MANDATORY_ENGLISH_FOOTER;
    }
  }

  private static getLanguageSpecificPromptData(language: SupportedLanguage): {
    narrativeAngles: string[];
    instructions: string;
  } {
    switch (language) {
      case "German":
        return {
          narrativeAngles: [
            "Konzentriere dich auf die Transformation und Veränderung, die sich manifestiert.",
            "Enthülle die verborgene Dynamik und unsichtbaren Kräfte im Hintergrund.",
            "Betone die persönliche Kraft und Verantwortung des Nutzers.",
            "Adressiere emotionale Tiefe und psychologische Muster.",
            "Entdecke Wachstumschancen, die sich zeigen.",
            "Markiere Herausforderung und Lernmomente.",
            "Offenbare natürliche Progression und kosmischen Energiefluss.",
          ],
          instructions: `Erstelle eine Premium-Tarot-Prophezeiung für den Nutzer.

Die Ausgabe muss auf Deutsch sein und wie persönliche, emotionale und mystische Beratung klingen.
Betone konkreten Kartenkontext, ohne generische Phrasen und ohne Wiederholung.

Inhaltsregeln:
- Der Text muss persönlich sein und den Nutzer direkt mit Gefühl und Intuition ansprechen.
- Die Geschichte muss als eine einzige zusammenhängende Linie fließen: Bewegung -> Verbindung -> Ausgang.
- Verwende keine Punkte, Listen, Nummern oder Markierungen wie "Karte 1" oder "Erste Karte".
- Vermeide leere abstrakte Phrasen ohne Kontext.
- Jede Antwort muss ANDERS und EINZIGARTIG sein - wiederhole niemals dieselben Sätze oder Strukturen.
- Jeder Satz muss spezifisch für diese Karten sein, nicht allgemein.`,
        };
      case "Slovenian":
        return {
          narrativeAngles: [
            "Osredotoči se na spremembo in transformacijo, ki se dogaja.",
            "Razkri skrito dinamiko in nevidne sile v ozadju.",
            "Poudarji osebno moč in odgovornost uporabnika.",
            "Nagovori čustveno globino in psihološke vzorce.",
            "Odkri priložnosti za rast, ki se pojavljajo.",
            "Izpostavi preizkušnji in učni moment.",
            "Razkri naravno napredovanje in kozmični tok dogodkov.",
          ],
          instructions: `Ustvari premium tarot prerokbo za uporabnika.

Izhod mora biti v slovenščini in mora zveneti kot osebno, čustveno in mistično svetovanje.
Poudari konkreten kontekst kart, brez generičnih fraz in brez ponavljanja.

Pravila vsebine:
- Besedilo naj bo osebno in naj neposredno nagovarja uporabnika s čustvi in intuicijo.
- Zgodba mora teči kot enoten lok: gibanje -> povezava -> izid.
- Ne uporabljaj točk, seznamov, številk, ali oznak tipa "Karta 1" ali "Prva karta".
- Izogni se praznim abstraktnim frazam brez konteksta.
- Vsak odgovor mora biti DRUGAČEN IN EDINSTVEN - nikoli ne ponavljaj istih stavkov ali struktur.
- Vsak stavek mora biti specifičen za te karte, ne splošen.`,
        };
      default:
        return {
          narrativeAngles: [
            "Focus on the transformation and change that is manifesting.",
            "Reveal the hidden dynamics and invisible forces at play.",
            "Emphasize the user's personal power and responsibility.",
            "Address emotional depth and psychological patterns.",
            "Discover growth opportunities that are emerging.",
            "Mark the challenge and learning moment.",
            "Reveal natural progression and cosmic energy flow.",
          ],
          instructions: `Create a premium tarot prophecy for the user.

The output must be in English and sound like personal, emotional, and mystical guidance.
Emphasize concrete card context, without generic phrases and without repetition.

Content Rules:
- The text must be personal and directly address the user with feeling and intuition.
- The story must flow as a single continuous line: movement -> connection -> outcome.
- Do not use points, lists, numbers, or marks like "Card 1" or "First Card".
- Avoid empty abstract phrases without context.
- Each answer must be DIFFERENT and UNIQUE - never repeat the same sentences or structures.
- Each sentence must be specific to these cards, not general.`,
        };
    }
  }

  private static getFallbackThemes(
    cardName: string,
    language: SupportedLanguage,
  ): string[] {
    if (language === "German")
      return [
        `Die zentrale Botschaft von ${cardName}`,
        `Die innere Bewegung, die ${cardName} aktiviert`,
        `Der nächste Entwicklungsschritt unter dem Einfluss von ${cardName}`,
      ];
    if (language === "Slovenian")
      return [
        `Osrednje sporočilo karte ${cardName}`,
        `Notranji premik, ki ga odpira ${cardName}`,
        `Naslednji korak, ki ga napoveduje energija ${cardName}`,
      ];
    return [
      `Core message of ${cardName}`,
      `Inner movement activated by ${cardName}`,
      `Next step revealed through ${cardName}`,
    ];
  }

  private static ensureKeyThemes(
    rawThemes: string[],
    cardName: string,
    language: SupportedLanguage,
  ): string[] {
    const cleaned = (rawThemes || [])
      .map((t) => String(t || "").trim())
      .filter((t) => t.length >= 3)
      .slice(0, 5);
    const unique: string[] = [];
    const seen = new Set<string>();
    for (const item of cleaned) {
      const key = item.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      unique.push(item);
    }
    if (unique.length >= 3) return unique;
    const fallback = this.getFallbackThemes(cardName, language);
    return [
      ...unique,
      ...fallback.filter((t) => !seen.has(t.toLowerCase())),
    ].slice(0, 5);
  }

  private static removeListPatterns(text: string): string {
    if (!text) return "";
    return text
      .replace(/\bCard\s*\d+\b\s*[:\-]?/gi, "")
      .replace(/\bKarta\s*\d+\b\s*[:\-]?/gi, "")
      .replace(/\bKarte\s*\d+\b\s*[:\-]?/gi, "")
      .replace(/\bKartica\s*\d+\b\s*[:\-]?/gi, "")
      .replace(/(^|\n)\s*[-*•]\s+/g, "$1")
      .replace(/(^|\n)\s*\d+[\.)]\s+/g, "$1")
      .replace(/\n+/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  private static normalizeUnifiedNarrative(text: string): string {
    const noList = this.removeListPatterns(text);
    const noHeaders = noList
      .replace(/\b(Introduction|Summary|Advice|Prediction)\s*:\s*/gi, "")
      .replace(/\b(Uvod|Povzetek|Nasvet|Napoved)\s*:\s*/gi, "")
      .replace(/\b(Einleitung|Zusammenfassung|Rat|Vorhersage)\s*:\s*/gi, "");
    const singleParagraph = noHeaders.replace(/\s*\n\s*/g, " ").trim();
    return this.ensureSentenceBoundary(
      this.dedupeRepeatedSentences(singleParagraph),
    );
  }

  private static composeUnifiedInterpretation(
    spreadNarrative: string,
    finalPrediction: string,
    finalAdvice: string,
  ): string {
    return this.normalizeUnifiedNarrative(
      [spreadNarrative, finalPrediction, finalAdvice]
        .map((v) => this.ensureSentenceBoundary(v))
        .filter(Boolean)
        .join(" "),
    );
  }

  private static buildSpreadSynthesisFallback(
    cards: any[],
    _readings: ICardReading[],
    _spreadType: TarotSpreadType,
    language: SupportedLanguage,
  ): ISpreadSynthesis {
    const topCards = cards
      .slice(0, 3)
      .map((c) => this.translateCardName(c.name, language))
      .filter(Boolean);
    if (language === "German") {
      return {
        spreadNarrative: `${topCards[0] || "Die erste Karte"} setzt eine Bewegung in Gang, die dich zwingt, der Wahrheit ins Auge zu sehen, während gleichzeitig ${topCards[1] || "die zweite Karte"} offenbart, wo sich emotionale Spannung bricht oder umgestaltet, was schließlich zur Energie von ${topCards[2] || "der dritten Karte"} führt, wo sich eine konkrete Richtung zeigt.`,
        finalPrediction:
          "In der kommenden Zeit wird der entscheidende Moment dort kommen, wo du bisher eine ehrliche Antwort hinausgezögert hast; wenn du dich dafür entscheidest, wird sich das Kräfteverhältnis schnell zu deinen Gunsten verschieben.",
        finalAdvice:
          "Suche nicht nach dem perfekten Moment, sondern wähle heute einen mutigen, konkreten Schritt, damit die Energie nicht in Zweifel erstarrt, sondern sich in Handlung verwandelt.",
        unifiedInterpretation: this.composeUnifiedInterpretation(
          `${topCards[0] || "Die erste Karte"} setzt eine Bewegung in Gang…`,
          "In der kommenden Zeit wird der entscheidende Moment kommen…",
          "Suche nicht nach dem perfekten Moment…",
        ),
      };
    }
    if (language === "Slovenian") {
      return {
        spreadNarrative: `${topCards[0] || "Prva karta"} odpira gibanje, ki te nežno, a vztrajno premika iz starega vzorca, hkrati pa ${topCards[1] || "druga karta"} pokaže, kje se odnos med željo in strahom zares prelamlja, kar vodi v energijo ${topCards[2] || "tretje karte"}, kjer se začne oblikovati konkreten izid.`,
        finalPrediction:
          "V bližnji prihodnosti bo prišlo do preizkusa, ki bo od tebe zahteval jasen notranji izbor, vendar bo prav ta odločitev sprožila preobrat v smeri, ki ti vrača moč.",
        finalAdvice:
          "Govori iskreno, postavi mejo tam, kjer čutiš izčrpanost, in naredi en oprijemljiv korak v smeri, ki jo tvoje srce že prepoznava kot pravo.",
        unifiedInterpretation: this.composeUnifiedInterpretation(
          `${topCards[0] || "Prva karta"} odpira gibanje…`,
          "V bližnji prihodnosti bo prišlo do preizkusa…",
          "Govori iskreno…",
        ),
      };
    }
    return {
      spreadNarrative: `${topCards[0] || "First card"} begins a shift, ${topCards[1] || "second card"} deepens the connection and reveals the core tension, ${topCards[2] || "third card"} shows where the current will turn if you remain true to your truth.`,
      finalPrediction:
        "The event you are expecting will unfold faster than it seems, but the outcome will depend on whether you choose courage over delay.",
      finalAdvice:
        "Do not translate your intuition to others; follow it yourself first, as one clear step now will prevent prolonged inner division later.",
      unifiedInterpretation: this.composeUnifiedInterpretation(
        `${topCards[0] || "First card"} begins a shift…`,
        "The event you are expecting will unfold faster…",
        "Do not translate your intuition…",
      ),
    };
  }

  private static async generateSpreadSynthesis(
    cards: any[],
    readings: ICardReading[],
    spreadType: TarotSpreadType,
    language: SupportedLanguage,
  ): Promise<ISpreadSynthesis> {
    if (!cards.length || !readings.length)
      return {
        spreadNarrative: "",
        finalPrediction: "",
        finalAdvice: "",
        unifiedInterpretation: "",
      };

    if (!GEMINI_API_KEY)
      return this.buildSpreadSynthesisFallback(
        cards,
        readings,
        spreadType,
        language,
      );

    const spreadData = cards.map((card, index) => ({
      position:
        readings[index]?.position || this.getPositionFallback(index, language),
      cardName: this.translateCardName(card.name, language),
    }));

    const journey = {
      movement: spreadData[0] || null,
      connection: spreadData[1] || null,
      outcome: spreadData[2] || null,
      additionalInfluences: spreadData.slice(3),
    };

    const { narrativeAngles, instructions } =
      this.getLanguageSpecificPromptData(language);
    const randomAngle =
      narrativeAngles[Math.floor(Math.random() * narrativeAngles.length)];
    const mandatoryFooter = this.getMandatoryFooter(language);

    // Unique seed for this synthesis draw
    const synthesisSeed = generateDrawSeed();

    const userPrompt = `${instructions}

NARRATIVE ANGLE: ${randomAngle}

UNIQUENESS SEED [${synthesisSeed}]: This seed is unique to this exact spread draw. Use it as a creative anchor — let it push you away from any reading you may have generated before. The synthesis must feel like it was written for THIS moment and no other.

MANDATORY FOOTER: The unifiedInterpretation MUST end with: "${mandatoryFooter}"

Generate a deep, interconnected spread synthesis. Each field must be substantial (3-5 sentences).
The spreadNarrative weaves ALL cards into one flowing story.
The finalPrediction is a specific, prophetic statement about what is coming.
The finalAdvice is an urgent, actionable directive.
The unifiedInterpretation combines all three into one seamless narrative ending with the mandatory footer.

Return EXCLUSIVELY JSON, no markdown:
{
  "spreadNarrative": "A flowing narrative weaving all cards into one arc",
  "finalPrediction": "A specific prophetic prediction",
  "finalAdvice": "An urgent, visceral call to action",
  "unifiedInterpretation": "The complete unified reading ending with the mandatory footer"
}

Context:
- Spread: ${this.getSpreadLabel(spreadType, language)}
- Journey: ${JSON.stringify(journey)}
`;

    try {
      const response = await axios.post(
        `${GEMINI_API_URL}?key=${GEMINI_API_KEY}`,
        {
          system_instruction: { parts: [{ text: TAROT_SYSTEM_INSTRUCTION }] },
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0.95,
            topP: 0.97,
            topK: 64,
            maxOutputTokens: 8192,
          },
        },
        { headers: { "Content-Type": "application/json" } },
      );

      const rawText = this.extractModelText(response) || "";
      const parsed = this.parseJsonObject(rawText);

      const spreadNarrative =
        this.normalizeUnifiedNarrative(
          parsed?.spreadNarrative?.toString?.().trim?.() || "",
        ) || "";
      const finalPrediction =
        this.normalizeUnifiedNarrative(
          parsed?.finalPrediction?.toString?.().trim?.() || "",
        ) || "";
      const finalAdvice =
        this.normalizeUnifiedNarrative(
          parsed?.finalAdvice?.toString?.().trim?.() || "",
        ) || "";
      const unifiedInterpretation = this.normalizeUnifiedNarrative(
        parsed?.unifiedInterpretation?.toString?.().trim?.() ||
          this.composeUnifiedInterpretation(
            spreadNarrative,
            finalPrediction,
            finalAdvice,
          ),
      );
      const finalUnified = this.ensureMandatoryFooter(
        unifiedInterpretation,
        language,
      );

      if (spreadNarrative && finalPrediction && finalAdvice) {
        return {
          spreadNarrative,
          finalPrediction,
          finalAdvice,
          unifiedInterpretation: finalUnified,
        };
      }
    } catch (error: any) {
      console.error(
        "Tarot spread synthesis error:",
        error?.response?.status,
        error?.response?.data || error?.message || error,
      );
    }

    const fallback = this.buildSpreadSynthesisFallback(
      cards,
      readings,
      spreadType,
      language,
    );
    return {
      ...fallback,
      unifiedInterpretation: this.ensureMandatoryFooter(
        fallback.unifiedInterpretation,
        language,
      ),
    };
  }

  private static async generateDynamicReading(
    card: any,
    position?: string,
    language: SupportedLanguage = "English",
  ): Promise<ICardReading> {
    const coreMeaning = card?.coreMeaning || "this card's energy";
    const keyThemes = this.ensureKeyThemes(
      card.keyThemes || [],
      card.name,
      language,
    );

    if (GEMINI_API_KEY) {
      try {
        const aiReading = await this.generateAICardReading(
          card,
          position,
          keyThemes,
          language,
        );
        if (aiReading) return aiReading;
      } catch (error: any) {
        console.error(
          "Tarot AI reading generation error, falling back to template:",
          error?.response?.status,
          error?.response?.data || error?.message || error,
        );
      }
    }

    const localizedCardName = this.translateCardName(card.name, language);
    return this.buildLocalizedReading(
      card,
      position,
      localizedCardName,
      coreMeaning,
      keyThemes,
      language,
    );
  }

  /**
   * Generate a single card reading via Gemini AI.
   * Every call injects a unique draw seed + a specific symbolic lens so identical
   * cards never produce identical readings across sessions.
   */
  private static async generateAICardReading(
    card: any,
    position: string | undefined,
    keyThemes: string[],
    language: SupportedLanguage,
  ): Promise<ICardReading | null> {
    const localizedCardName = this.translateCardName(card.name, language);
    const coreMeaning = card?.coreMeaning || "transformation";
    const archetype = card?.archetypeEnergy || "a powerful archetype";
    const guidance = card?.foundationalGuidance || "";
    const symbols =
      (card?.symbolism || []).slice(0, 4).join(", ") || "hidden signs";
    const themes =
      (card?.keyThemes || []).slice(0, 4).join(", ") || "growth and change";
    const mandatoryFooter = this.getMandatoryFooter(language);
    const { instructions } = this.getLanguageSpecificPromptData(language);
    const languageLabel =
      language === "German"
        ? "German"
        : language === "Slovenian"
          ? "Slovenian"
          : "English";

    // ── Uniqueness injection ───────────────────────────────────────────────
    // A fresh seed every draw breaks Gemini's tendency to produce identical
    // output for repeated prompts with the same card.
    const drawSeed = generateDrawSeed();
    const { angle, lens } = selectReadingAnchor(card.name, drawSeed, language);
    // ──────────────────────────────────────────────────────────────────────

    const userPrompt = `CARD DATA (use this to anchor your interpretation — do NOT just list it back):
- Card: ${card.name} (display as: ${localizedCardName})
- Core Meaning: ${coreMeaning}
- Archetype: ${archetype}
- Key Symbolism: ${symbols}
- Key Themes: ${themes}
- Foundational Guidance: ${guidance}
${position ? `- Position in Spread: ${position}` : "- Context: Card of the Day / standalone draw"}

${instructions}

DRAW SEED [${drawSeed}]: This is a unique identifier for this exact draw. It means this reading must be entirely different from any previous reading of ${card.name}. You are forbidden from repeating any phrase, metaphor, opening image, or psychological angle you have used before for this card.

INTERPRETIVE ANGLE FOR THIS DRAW: ${angle}

SYMBOLIC LENS FOR THIS DRAW: Ground your opening image specifically in — "${lens}" — not the card in general.

Generate a DEEP, UNIQUE tarot reading for this specific draw. Each field must be a substantial, flowing paragraph (3-5 sentences minimum). Do NOT repeat the same ideas across fields — each field explores a DIFFERENT dimension of the card's message.

The reading MUST end with: "${mandatoryFooter}"

Return ONLY valid JSON, no markdown:
{
  "personalMessage": "The core prophetic message — what the card is revealing about the querent's current life situation. Opens specifically from the symbolic lens above. Intimate, piercing, emotionally resonant.",
  "energeticInsight": "The HIDDEN layer — what is happening beneath the surface. Psychological depth, shadow work, unconscious patterns. Different angle than personalMessage.",
  "actionGuidance": "A specific, visceral call to action — not generic advice. What concrete inner or outer move should the querent make? Must feel urgent and personal.",
  "hiddenPattern": "The meta-pattern — how this card connects to a larger cycle in the querent's life. Archetypal, philosophical, slightly unsettling in its accuracy. End with the mandatory footer.",
  "keyThemes": ["theme1 in ${languageLabel}", "theme2 in ${languageLabel}", "theme3 in ${languageLabel}"]
}`;

    const response = await axios.post(
      `${GEMINI_API_URL}?key=${GEMINI_API_KEY}`,
      {
        system_instruction: { parts: [{ text: TAROT_SYSTEM_INSTRUCTION }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.97, // High for maximum diversity
          topP: 0.97,
          topK: 64,
          maxOutputTokens: 8192,
        },
      },
      { headers: { "Content-Type": "application/json" } },
    );

    const rawText = this.extractModelText(response) || "";
    const parsed = this.parseJsonObject(rawText);

    if (
      !parsed ||
      !parsed.personalMessage ||
      !parsed.energeticInsight ||
      !parsed.actionGuidance ||
      !parsed.hiddenPattern
    )
      return null;

    const personalMessage = this.dedupeRepeatedSentences(
      this.removeListPatterns(parsed.personalMessage?.toString?.() || ""),
    );
    const energeticInsight = this.dedupeRepeatedSentences(
      this.removeListPatterns(parsed.energeticInsight?.toString?.() || ""),
    );
    const actionGuidance = this.dedupeRepeatedSentences(
      this.removeListPatterns(parsed.actionGuidance?.toString?.() || ""),
    );
    let hiddenPattern = this.dedupeRepeatedSentences(
      this.removeListPatterns(parsed.hiddenPattern?.toString?.() || ""),
    );
    hiddenPattern = this.ensureMandatoryFooter(hiddenPattern, language);

    const aiThemes = Array.isArray(parsed.keyThemes)
      ? parsed.keyThemes.map((t: any) => String(t || "").trim()).filter(Boolean)
      : [];
    const finalThemes = this.ensureKeyThemes(
      aiThemes.length >= 3 ? aiThemes : keyThemes,
      card.name,
      language,
    );

    return {
      cardCode: card.code,
      cardName: card.name,
      position,
      personalMessage: position
        ? `${position}: ${personalMessage}`
        : personalMessage,
      energeticInsight,
      actionGuidance,
      hiddenPattern,
      keyThemes: finalThemes,
    } as ICardReading;
  }

  private static async localizeReadingWithAI(
    reading: ICardReading,
    language: SupportedLanguage,
    keyThemes: string[],
  ): Promise<ICardReading> {
    const localizedPosition = reading.position
      ? await this.localizePositionLabel(reading.position, language)
      : undefined;
    const [
      personalMessage,
      energeticInsight,
      actionGuidance,
      hiddenPattern,
      localizedThemes,
    ] = await Promise.all([
      this.translateTextWithAI(
        reading.personalMessage,
        language,
        "tarot personal message",
      ),
      this.translateTextWithAI(
        reading.energeticInsight,
        language,
        "tarot energetic insight",
      ),
      this.translateTextWithAI(
        reading.actionGuidance,
        language,
        "tarot action guidance",
      ),
      this.translateTextWithAI(
        reading.hiddenPattern,
        language,
        "tarot hidden pattern",
      ),
      this.translateThemesWithAI(
        this.ensureKeyThemes(keyThemes, reading.cardName, "English"),
        language,
      ),
    ]);
    return {
      ...reading,
      position: localizedPosition,
      personalMessage,
      energeticInsight,
      actionGuidance,
      hiddenPattern,
      keyThemes: this.ensureKeyThemes(
        localizedThemes,
        reading.cardName,
        language,
      ),
    } as ICardReading;
  }

  private static async translateTextWithAI(
    text: string,
    language: SupportedLanguage,
    contextLabel: string,
  ): Promise<string> {
    if (!text || language === "English") return text;
    if (!GEMINI_API_KEY) {
      console.error("Tarot localization skipped: GEMINI_API_KEY is missing");
      return text;
    }
    try {
      const languageInstruction =
        language === "German"
          ? "Schreibe ausschließlich auf Deutsch in natürlicher, professioneller Sprache."
          : "Piši izključno v slovenščini v naravnem, profesionalnem in tekočem jeziku.";
      const response = await axios.post(
        `${GEMINI_API_URL}?key=${GEMINI_API_KEY}`,
        {
          contents: [
            {
              parts: [
                {
                  text: `${languageInstruction}\n\nLocalize the following ${contextLabel} for a premium tarot app.\nRequirements:\n- Preserve the exact meaning and mystical tone.\n- Rewrite naturally like a skilled native copywriter, not literal machine translation.\n- Keep grammar elegant and fluent.\n- Output one polished paragraph or sentence only.\n- No quotes, no markdown, no explanations.\n\nText:\n${text}`,
                },
              ],
            },
          ],
          generationConfig: { temperature: 0.55, maxOutputTokens: 8192 },
        },
        { headers: { "Content-Type": "application/json" } },
      );
      const translated =
        response.data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim?.() ||
        "";
      if (!translated) return text;
      return translated.replace(/^"|"$/g, "").trim();
    } catch (error: any) {
      console.error(
        "Tarot text translation error:",
        error?.response?.status,
        error?.response?.data || error?.message || error,
      );
      return text;
    }
  }

  private static async translateThemesWithAI(
    themes: string[],
    language: SupportedLanguage,
  ): Promise<string[]> {
    if (language === "English" || !themes.length) return themes;
    return await Promise.all(
      themes.map((t) =>
        this.translateTextWithAI(t, language, "tarot key theme"),
      ),
    );
  }

  private static async localizePositionLabel(
    position: string,
    language: SupportedLanguage,
  ): Promise<string> {
    if (!position || language === "English") return position;
    const knownPositionMap: Record<
      string,
      Record<SupportedLanguage, string>
    > = {
      "Past Influence": {
        English: "Past Influence",
        German: "Vergangener Einfluss",
        Slovenian: "Vpliv preteklosti",
      },
      "Present Situation": {
        English: "Present Situation",
        German: "Aktuelle Situation",
        Slovenian: "Trenutna situacija",
      },
      "Future Outcome": {
        English: "Future Outcome",
        German: "Zukünftiges Ergebnis",
        Slovenian: "Prihodnji izid",
      },
      "Core Issue": {
        English: "Core Issue",
        German: "Kernthema",
        Slovenian: "Osrednje vprašanje",
      },
      "Crossing Energy": {
        English: "Crossing Energy",
        German: "Kreuzende Energie",
        Slovenian: "Križajoča energija",
      },
      "Distant Past": {
        English: "Distant Past",
        German: "Ferne Vergangenheit",
        Slovenian: "Daljna preteklost",
      },
      "Recent Past": {
        English: "Recent Past",
        German: "Jüngste Vergangenheit",
        Slovenian: "Nedavna preteklost",
      },
      "Best Outcome": {
        English: "Best Outcome",
        German: "Bestmögliches Ergebnis",
        Slovenian: "Najboljši izid",
      },
      "Near Future": {
        English: "Near Future",
        German: "Nahe Zukunft",
        Slovenian: "Bližnja prihodnost",
      },
      "Your Attitude": {
        English: "Your Attitude",
        German: "Deine Haltung",
        Slovenian: "Tvoj odnos",
      },
      "External Influences": {
        English: "External Influences",
        German: "Äußere Einflüsse",
        Slovenian: "Zunanji vplivi",
      },
      "Hopes & Fears": {
        English: "Hopes & Fears",
        German: "Hoffnungen & Ängste",
        Slovenian: "Upi in strahovi",
      },
      "Final Outcome": {
        English: "Final Outcome",
        German: "Endergebnis",
        Slovenian: "Končni izid",
      },
      You: { English: "You", German: "Du", Slovenian: "Ti" },
      Partner: { English: "Partner", German: "Partner", Slovenian: "Partner" },
      "The Relationship": {
        English: "The Relationship",
        German: "Die Beziehung",
        Slovenian: "Odnos",
      },
      Challenge: {
        English: "Challenge",
        German: "Herausforderung",
        Slovenian: "Izziv",
      },
      Potential: {
        English: "Potential",
        German: "Potenzial",
        Slovenian: "Potencial",
      },
      "Current Situation": {
        English: "Current Situation",
        German: "Aktuelle Situation",
        Slovenian: "Trenutna situacija",
      },
      Opportunity: {
        English: "Opportunity",
        German: "Chance",
        Slovenian: "Priložnost",
      },
      Outcome: { English: "Outcome", German: "Ergebnis", Slovenian: "Izid" },
    };
    return (
      knownPositionMap[position]?.[language] ||
      (await this.translateTextWithAI(position, language, "tarot position"))
    );
  }

  static buildLocalizedReading(
    card: any,
    position: string | undefined,
    baseMessage: string,
    coreMeaning: string,
    keyThemes: string[],
    language: SupportedLanguage,
  ): ICardReading {
    const localizedThemes =
      language === "English"
        ? keyThemes
        : this.translateThemes(keyThemes, language);
    const themeList = this.formatThemeList(localizedThemes, language);
    let personalMessage = "";
    let energeticInsight = "";
    let actionGuidance = "";
    let hiddenPattern = "";

    switch (language) {
      case "German":
        personalMessage = this.pickVariant(
          position
            ? [
                `${position}: Die Karte ${baseMessage} öffnet in diesem Bereich eine tiefe Strömung, die dich einlädt, aufmerksam hinzuspüren und bewusst zu handeln.`,
                `${position}: ${baseMessage} bringt hier eine Energie ins Spiel, die dich herausfordert, ehrlich mit dir selbst zu sein und neue Wege zu erkunden.`,
                `${position}: Die Botschaft von ${baseMessage} manifestiert sich in diesem Lebensbereich mit besonderer Deutlichkeit und ruft dich zur Aktion.`,
              ]
            : [
                `Die Karte ${baseMessage} spricht in deine aktuelle Situation hinein und zeigt eine Dynamik, die gerade an Kraft gewinnt.`,
                `${baseMessage} ist in deinem Leben jetzt aktiv und bringt eine Einladung, dich der eigenen Wahrheit zu stellen.`,
                `Im Moment wirkt die Energie von ${baseMessage} als leise, aber bestimmte Führung durch deine aktuellen Umstände.`,
              ],
        );
        energeticInsight = this.pickVariant([
          `Das tiefere Muster zeigt, dass ${baseMessage} dich auffordert, unter die Oberfläche zu blicken und das Wesentliche zu erkennen.`,
          `Unter der Oberfläche arbeitet die Energie von ${baseMessage} an einer Wahrheit, die bereit ist, ans Licht zu kommen.`,
          `Energetisch betrachtet offenbart ${baseMessage} verborgene Kräfte, die deine Situation stärker beeinflussen als sichtbar.`,
        ]);
        actionGuidance = this.pickVariant([
          `Richte deine nächsten Schritte an der Botschaft von ${baseMessage} aus. Diese Energie lädt dich ein, dich auf ${themeList || "innere Klarheit"} einzulassen.`,
          `Handle im Einklang mit ${baseMessage}. Lass dich dabei von den Themen ${themeList || "Wachstum und Wandel"} leiten.`,
          `Für den nächsten Schritt vertraue auf ${baseMessage} und fokussiere dich auf ${themeList || "das, was jetzt wichtig ist"}.`,
        ]);
        hiddenPattern = this.pickVariant([
          `Jenseits des Offensichtlichen wirkt ${baseMessage} als unsichtbare Strömung. Dies anzuerkennen beschleunigt dein Wachstum.`,
          `Hinter den sichtbaren Ereignissen arbeitet die Energie von ${baseMessage} im Verborgenen an ${themeList || "einem tieferen Wandel"}.`,
          `Im Hintergrund webt ${baseMessage} ein stilles Muster. Dieses Bewusstsein bringt dich schneller voran.`,
        ]);
        break;

      case "Slovenian":
        personalMessage = this.pickVariant(
          position
            ? [
                `${position}: Karta ${baseMessage} odpira v tej sferi globok tok energije, ki te vabi k pozornemu opazovanju in zavestnemu delovanju.`,
                `${position}: ${baseMessage} prinaša v ta položaj energijo, ki te izziva, da se soočiš s svojo resnico in odpreš nove poti.`,
                `${position}: Sporočilo karte ${baseMessage} se tukaj kaže z izjemno jasnostjo in te kliče k dejanju.`,
              ]
            : [
                `Karta ${baseMessage} govori v tvojo trenutno situacijo in razkriva dinamiko, ki zdaj pridobiva na moči.`,
                `${baseMessage} je v tvojem življenju zdaj aktivna in prinaša povabilo, da se soočiš z lastno notranjostjo.`,
                `V tem trenutku deluje energija karte ${baseMessage} kot tiha, a odločna vodnica skozi tvoje okoliščine.`,
              ],
        );
        energeticInsight = this.pickVariant([
          `Globlji vzorec razkriva, da te ${baseMessage} poziva, da pogledaš pod površje in prepoznaš bistveno.`,
          `Pod površjem deluje energija karte ${baseMessage}, ki usmerja dogodke bolj, kot je videti na prvi pogled.`,
          `Energijsko ozadje kaže, da ${baseMessage} odkriva skrite sile, ki vplivajo na tvojo situacijo močneje, kot se zdi.`,
        ]);
        actionGuidance = this.pickVariant([
          `Naslednji korak uskladi s sporočilom karte ${baseMessage}. Pri odločitvah se opiraj na energijo tem ${themeList || "notranje jasnosti"}.`,
          `Deluj mirno in odločno v skladu s karto ${baseMessage}. Naj te pri tem vodijo teme ${themeList || "rasti in spremembe"}.`,
          `Za najboljši napredek ostani zvest/a sporočilu karte ${baseMessage} in ga pretvori v konkreten, vsakodneven korak.`,
        ]);
        hiddenPattern = this.pickVariant([
          `Onkraj očitnega deluje neviden tok karte ${baseMessage}; ko ga ozavestiš, se odpre hitrejši napredek.`,
          `Za vidnimi dogodki se tiho plete vzorec karte ${baseMessage}, ki povezuje tvoje odločitve z dolgoročnim izidom.`,
          `V ozadju se gradi subtilna dinamika ${baseMessage}, povezana s temami ${themeList || "globoke preobrazbe"}; zavedanje tega ti pomaga delovati bolj modro.`,
        ]);
        break;

      default:
        personalMessage = this.pickVariant(
          position
            ? [
                `${position}: ${baseMessage} ${coreMeaning.toLowerCase()} is manifesting in this area.`,
                `${position}: ${baseMessage} This area is currently shaped by ${coreMeaning.toLowerCase()}.`,
                `${position}: ${baseMessage} The energy of ${coreMeaning.toLowerCase()} is unfolding here now.`,
              ]
            : [
                `${baseMessage} In your current situation, this suggests ${coreMeaning.toLowerCase()} is taking form.`,
                `${baseMessage} Right now, ${coreMeaning.toLowerCase()} is beginning to take shape in your life.`,
                `${baseMessage} This moment points toward ${coreMeaning.toLowerCase()} gaining momentum.`,
              ],
        );
        energeticInsight = this.pickVariant([
          `The deeper pattern here shows that ${coreMeaning.toLowerCase()}. This is your invitation to recognize this truth now.`,
          `Beneath the surface, the real movement is ${coreMeaning.toLowerCase()}. Let yourself notice what is being revealed.`,
          `At an energetic level, this points to ${coreMeaning.toLowerCase()}. Recognizing it now changes how you move forward.`,
        ]);
        actionGuidance = this.pickVariant([
          `Align your next steps with ${baseMessage.toLowerCase()}. This energy invites you to lean into ${coreMeaning.toLowerCase()}.`,
          `Let your next move reflect this truth: ${baseMessage.toLowerCase()}. Trust the momentum of ${coreMeaning.toLowerCase()}.`,
          `Move in a way that honors the message to ${baseMessage.toLowerCase()}. This supports ${coreMeaning.toLowerCase()} unfolding naturally.`,
        ]);
        hiddenPattern = this.pickVariant([
          `Beyond what meets the eye: ${coreMeaning.toLowerCase()} operates as an invisible current. Acknowledging this accelerates your growth.`,
          `Behind visible events, ${coreMeaning.toLowerCase()} is quietly steering the process. Seeing this clearly helps you evolve faster.`,
          `There is an unseen pattern of ${coreMeaning.toLowerCase()} moving underneath everything. Naming it gives you deeper power.`,
        ]);
    }

    if (themeList) {
      energeticInsight = this.maybeAddThemeTail(
        energeticInsight,
        themeList,
        language,
      );
      actionGuidance = this.maybeAddThemeTail(
        actionGuidance,
        themeList,
        language,
      );
    }

    return {
      cardCode: card.code,
      cardName: card.name,
      position,
      personalMessage,
      energeticInsight,
      actionGuidance,
      hiddenPattern,
      keyThemes: localizedThemes,
    } as ICardReading;
  }

  private static pickVariant(variants: string[]): string {
    return (
      variants[Math.floor(Math.random() * variants.length)] || variants[0] || ""
    );
  }

  private static translateThemes(
    themes: string[],
    language: SupportedLanguage,
  ): string[] {
    const themeTranslations: Record<string, Record<string, string>> = {
      Abundance: { German: "Fülle", Slovenian: "Izobilje" },
      Achievement: { German: "Erfolg", Slovenian: "Dosežek" },
      Action: { German: "Aktion", Slovenian: "Dejanje" },
      Adaptation: { German: "Anpassung", Slovenian: "Prilagoditev" },
      Addiction: { German: "Abhängigkeit", Slovenian: "Zasvojenost" },
      Adventure: { German: "Abenteuer", Slovenian: "Pustolovščina" },
      Alignment: { German: "Ausrichtung", Slovenian: "Usklajenost" },
      Anxiety: { German: "Angst", Slovenian: "Tesnoba" },
      Assessment: { German: "Bewertung", Slovenian: "Ocena" },
      Authority: { German: "Autorität", Slovenian: "Avtoriteta" },
      Avoidance: { German: "Vermeidung", Slovenian: "Izogibanje" },
      Awareness: { German: "Bewusstsein", Slovenian: "Zavedanje" },
      Balance: { German: "Gleichgewicht", Slovenian: "Ravnovesje" },
      Bondage: { German: "Bindung", Slovenian: "Suženjstvo" },
      Breakthrough: { German: "Durchbruch", Slovenian: "Preboj" },
      Building: { German: "Aufbau", Slovenian: "Gradnja" },
      "Calm power": { German: "Ruhige Kraft", Slovenian: "Mirna moč" },
      Care: { German: "Fürsorge", Slovenian: "Skrb" },
      Celebration: { German: "Feier", Slovenian: "Praznovanje" },
      Change: { German: "Wandel", Slovenian: "Sprememba" },
      Charisma: { German: "Charisma", Slovenian: "Karizma" },
      Charity: { German: "Wohltätigkeit", Slovenian: "Dobrodelnost" },
      Choice: { German: "Wahl", Slovenian: "Izbira" },
      Clarity: { German: "Klarheit", Slovenian: "Jasnost" },
      Cleverness: { German: "Klugheit", Slovenian: "Bistrost" },
      Collaboration: { German: "Zusammenarbeit", Slovenian: "Sodelovanje" },
      Completion: { German: "Vollendung", Slovenian: "Dokončanje" },
      Confidence: { German: "Selbstvertrauen", Slovenian: "Samozavest" },
      Connection: { German: "Verbindung", Slovenian: "Povezava" },
      Control: { German: "Kontrolle", Slovenian: "Nadzor" },
      Courage: { German: "Mut", Slovenian: "Pogum" },
      Craft: { German: "Handwerk", Slovenian: "Obrt" },
      Creation: { German: "Schöpfung", Slovenian: "Ustvarjanje" },
      Cunning: { German: "List", Slovenian: "Zvitost" },
      Curiosity: { German: "Neugier", Slovenian: "Radovednost" },
      Cycle: { German: "Zyklus", Slovenian: "Krog" },
      Deception: { German: "Täuschung", Slovenian: "Prevara" },
      "Decisive action": {
        German: "Entschlossenes Handeln",
        Slovenian: "Odločno dejanje",
      },
      Dedication: { German: "Hingabe", Slovenian: "Predanost" },
      Despair: { German: "Verzweiflung", Slovenian: "Obup" },
      Destiny: { German: "Schicksal", Slovenian: "Usoda" },
      Diligence: { German: "Fleiß", Slovenian: "Marljivost" },
      Dreams: { German: "Träume", Slovenian: "Sanje" },
      Duality: { German: "Dualität", Slovenian: "Dvojnost" },
      Emotion: { German: "Gefühl", Slovenian: "Čustvo" },
      "Emotional mastery": {
        German: "Emotionale Meisterschaft",
        Slovenian: "Čustvena obvladanost",
      },
      Ending: { German: "Ende", Slovenian: "Konec" },
      Energy: { German: "Energie", Slovenian: "Energija" },
      Enterprise: { German: "Unternehmung", Slovenian: "Podjetnost" },
      Escape: { German: "Flucht", Slovenian: "Pobeg" },
      Expansion: { German: "Ausdehnung", Slovenian: "Širitev" },
      Exploration: { German: "Erkundung", Slovenian: "Raziskovanje" },
      Fairness: { German: "Gerechtigkeit", Slovenian: "Pravičnost" },
      Family: { German: "Familie", Slovenian: "Družina" },
      Fear: { German: "Furcht", Slovenian: "Strah" },
      Fertility: { German: "Fruchtbarkeit", Slovenian: "Plodnost" },
      Flexibility: { German: "Flexibilität", Slovenian: "Prilagodljivost" },
      "Focus shift": { German: "Fokuswechsel", Slovenian: "Premik fokusa" },
      Friendship: { German: "Freundschaft", Slovenian: "Prijateljstvo" },
      Fruition: { German: "Verwirklichung", Slovenian: "Uresničenje" },
      Gathering: { German: "Sammlung", Slovenian: "Zbiranje" },
      Generosity: { German: "Großzügigkeit", Slovenian: "Radodarnost" },
      Gift: { German: "Gabe", Slovenian: "Dar" },
      Grief: { German: "Trauer", Slovenian: "Žalost" },
      Growth: { German: "Wachstum", Slovenian: "Rast" },
      Guidance: { German: "Führung", Slovenian: "Vodstvo" },
      Harmony: { German: "Harmonie", Slovenian: "Harmonija" },
      Healing: { German: "Heilung", Slovenian: "Zdravljenje" },
      "Heavy lifting": { German: "Schwere Arbeit", Slovenian: "Težko breme" },
      "Hidden truth": {
        German: "Verborgene Wahrheit",
        Slovenian: "Skrita resnica",
      },
      "Higher principles": {
        German: "Höhere Prinzipien",
        Slovenian: "Višja načela",
      },
      Hope: { German: "Hoffnung", Slovenian: "Upanje" },
      Illusion: { German: "Illusion", Slovenian: "Iluzija" },
      Imagination: { German: "Fantasie", Slovenian: "Domišljija" },
      Independence: { German: "Unabhängigkeit", Slovenian: "Neodvisnost" },
      Inheritance: { German: "Erbe", Slovenian: "Dediščina" },
      Insight: { German: "Einsicht", Slovenian: "Vpogled" },
      Inspiration: { German: "Inspiration", Slovenian: "Navdih" },
      Integration: { German: "Integration", Slovenian: "Integracija" },
      Intellect: { German: "Verstand", Slovenian: "Razum" },
      Intuition: { German: "Intuition", Slovenian: "Intuicija" },
      Investment: { German: "Investition", Slovenian: "Naložba" },
      Joy: { German: "Freude", Slovenian: "Veselje" },
      Juggling: { German: "Jonglieren", Slovenian: "Žongliranje" },
      Justice: { German: "Gerechtigkeit", Slovenian: "Pravica" },
      Leadership: { German: "Führung", Slovenian: "Vodenje" },
      Learning: { German: "Lernen", Slovenian: "Učenje" },
      Legacy: { German: "Vermächtnis", Slovenian: "Zapuščina" },
      "Letting go": { German: "Loslassen", Slovenian: "Izpuščanje" },
      Logic: { German: "Logik", Slovenian: "Logika" },
      Loss: { German: "Verlust", Slovenian: "Izguba" },
      Luck: { German: "Glück", Slovenian: "Sreča" },
      Luxury: { German: "Luxus", Slovenian: "Razkošje" },
      Magnetism: { German: "Anziehung", Slovenian: "Magnetizem" },
      Manifestation: { German: "Manifestation", Slovenian: "Manifestacija" },
      Mastery: { German: "Meisterschaft", Slovenian: "Mojstrstvo" },
      Materialism: { German: "Materialismus", Slovenian: "Materializem" },
      "Mental edge": {
        German: "Mentale Schärfe",
        Slovenian: "Miselna ostrina",
      },
      Momentum: { German: "Schwung", Slovenian: "Zagon" },
      Movement: { German: "Bewegung", Slovenian: "Gibanje" },
      "Moving forward": {
        German: "Vorwärtsbewegung",
        Slovenian: "Napredovanje",
      },
      Mystery: { German: "Mysterium", Slovenian: "Skrivnost" },
      "New approach": { German: "Neuer Ansatz", Slovenian: "Nov pristop" },
      "New love": { German: "Neue Liebe", Slovenian: "Nova ljubezen" },
      "New vision": { German: "Neue Vision", Slovenian: "Nova vizija" },
      Nightmare: { German: "Alptraum", Slovenian: "Nočna mora" },
      Nurture: { German: "Pflege", Slovenian: "Nega" },
      Options: { German: "Optionen", Slovenian: "Možnosti" },
      Order: { German: "Ordnung", Slovenian: "Red" },
      Overload: { German: "Überlastung", Slovenian: "Preobremenitev" },
      Overthinking: {
        German: "Überdenken",
        Slovenian: "Pretirano razmišljanje",
      },
      Partnership: { German: "Partnerschaft", Slovenian: "Partnerstvo" },
      Passion: { German: "Leidenschaft", Slovenian: "Strast" },
      Patience: { German: "Geduld", Slovenian: "Potrpežljivost" },
      Pause: { German: "Pause", Slovenian: "Premor" },
      Potential: { German: "Potenzial", Slovenian: "Potencial" },
      Praise: { German: "Lob", Slovenian: "Pohvala" },
      Progress: { German: "Fortschritt", Slovenian: "Napredek" },
      Projection: { German: "Projektion", Slovenian: "Projekcija" },
      Prosperity: { German: "Wohlstand", Slovenian: "Blaginja" },
      "Pure feeling": { German: "Reines Gefühl", Slovenian: "Čisto čustvo" },
      "Rapid alignment": {
        German: "Schnelle Ausrichtung",
        Slovenian: "Hitra uskladitev",
      },
      Rebirth: { German: "Wiedergeburt", Slovenian: "Preporod" },
      Reciprocity: { German: "Gegenseitigkeit", Slovenian: "Vzajemnost" },
      Recognition: { German: "Anerkennung", Slovenian: "Priznanje" },
      Reflection: { German: "Reflexion", Slovenian: "Razmislek" },
      Release: { German: "Loslassen", Slovenian: "Sprostitev" },
      Relief: { German: "Erleichterung", Slovenian: "Olajšanje" },
      Renewal: { German: "Erneuerung", Slovenian: "Prenova" },
      Resilience: { German: "Widerstandskraft", Slovenian: "Odpornost" },
      Responsibility: { German: "Verantwortung", Slovenian: "Odgovornost" },
      Results: { German: "Ergebnisse", Slovenian: "Rezultati" },
      Searching: { German: "Suche", Slovenian: "Iskanje" },
      Shadow: { German: "Schatten", Slovenian: "Senca" },
      Sharing: { German: "Teilen", Slovenian: "Deljenje" },
      Shift: { German: "Wandel", Slovenian: "Premik" },
      Silence: { German: "Stille", Slovenian: "Tišina" },
      Skill: { German: "Fähigkeit", Slovenian: "Veščina" },
      Solitude: { German: "Einsamkeit", Slovenian: "Samota" },
      Speed: { German: "Geschwindigkeit", Slovenian: "Hitrost" },
      Stability: { German: "Stabilität", Slovenian: "Stabilnost" },
      Strategy: { German: "Strategie", Slovenian: "Strategija" },
      Study: { German: "Studium", Slovenian: "Študij" },
      "Subconscious awareness": {
        German: "Unterbewusstes Bewusstsein",
        Slovenian: "Podzavestno zavedanje",
      },
      Success: { German: "Erfolg", Slovenian: "Uspeh" },
      Surrender: { German: "Hingabe", Slovenian: "Predaja" },
      Suspension: { German: "Aufhebung", Slovenian: "Prekinitev" },
      Swiftness: { German: "Schnelligkeit", Slovenian: "Hitrost" },
      "System values": {
        German: "Systemwerte",
        Slovenian: "Sistemske vrednote",
      },
      Teaching: { German: "Lehre", Slovenian: "Poučevanje" },
      Teamwork: { German: "Teamarbeit", Slovenian: "Skupinsko delo" },
      Tradition: { German: "Tradition", Slovenian: "Tradicija" },
      Transition: { German: "Übergang", Slovenian: "Prehod" },
      Travel: { German: "Reise", Slovenian: "Potovanje" },
      Truth: { German: "Wahrheit", Slovenian: "Resnica" },
      "Turning point": { German: "Wendepunkt", Slovenian: "Prelomnica" },
      "Ultimate joy": {
        German: "Höchste Freude",
        Slovenian: "Največje veselje",
      },
      Union: { German: "Vereinigung", Slovenian: "Združitev" },
      Victory: { German: "Sieg", Slovenian: "Zmaga" },
      Vision: { German: "Vision", Slovenian: "Vizija" },
      Vitality: { German: "Vitalität", Slovenian: "Vitalnost" },
      Warmth: { German: "Wärme", Slovenian: "Toplina" },
      Wholeness: { German: "Ganzheit", Slovenian: "Celovitost" },
      Wisdom: { German: "Weisheit", Slovenian: "Modrost" },
      Wonder: { German: "Staunen", Slovenian: "Čudenje" },
      Youth: { German: "Jugend", Slovenian: "Mladost" },
    };
    return themes.map((theme) => themeTranslations[theme]?.[language] || theme);
  }

  private static formatThemeList(
    keyThemes: string[],
    language: SupportedLanguage,
  ): string {
    const themes = keyThemes.filter(Boolean).slice(0, 3);
    if (!themes.length) return "";
    if (themes.length === 1) return themes[0];
    const conjunction =
      language === "German"
        ? " und "
        : language === "Slovenian"
          ? " in "
          : " and ";
    return `${themes.slice(0, -1).join(", ")}${conjunction}${themes[themes.length - 1]}`;
  }

  private static maybeAddThemeTail(
    text: string,
    themeList: string,
    language: SupportedLanguage,
  ): string {
    const tails = {
      English: [
        `Key themes: ${themeList}.`,
        `The strongest threads here are ${themeList}.`,
      ],
      German: [
        `Zentrale Themen dabei sind ${themeList}.`,
        `Die stärksten Motive hier sind ${themeList}.`,
      ],
      Slovenian: [
        `Ključne teme tukaj so ${themeList}.`,
        `Najmočnejše niti tukaj so ${themeList}.`,
      ],
    } as const;
    if (Math.random() < 0.5) return text;
    return `${text} ${this.pickVariant([...tails[language]])}`;
  }

  static async getCardByCode(code: string) {
    try {
      const card = await TarotCard.findOne({ code });
      if (!card) throw new ApiError(404, "Card not found");
      return card;
    } catch (error) {
      throw error;
    }
  }

  static async getAllCards() {
    try {
      return await TarotCard.find({}).sort({ code: 1 });
    } catch (error) {
      throw error;
    }
  }

  static async getUserReadings(userId: string, limit: number = 10) {
    try {
      const user = await User.findById(userId).select("language").lean();
      const userLanguage = this.normalizeLanguage(user?.language);
      const readings = await TarotReading.find({ userId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();

      if (userLanguage === "English") {
        return (readings || []).map((reading: any) => {
          const unifiedInterpretation = this.normalizeUnifiedNarrative(
            reading.unifiedInterpretation ||
              this.composeUnifiedInterpretation(
                reading.spreadNarrative || "",
                reading.finalPrediction || "",
                reading.finalAdvice || "",
              ),
          );
          return {
            ...reading,
            unifiedInterpretation: this.ensureMandatoryFooter(
              unifiedInterpretation,
              userLanguage,
            ),
          };
        });
      }

      return await Promise.all(
        readings.map(async (reading: any) => {
          const cardDocs = await TarotCard.find({
            code: { $in: reading.cards },
          })
            .select("code keyThemes")
            .lean();
          const cardThemeMap = new Map(
            cardDocs.map((c: any) => [c.code, c.keyThemes || []]),
          );
          const localizedReadings = await Promise.all(
            (reading.readings || []).map((entry: any) =>
              this.localizeReadingWithAI(
                entry,
                userLanguage,
                cardThemeMap.get(entry.cardCode) || [],
              ),
            ),
          );
          const [spreadNarrative, finalPrediction, finalAdvice, unifiedRaw] =
            await Promise.all([
              reading.spreadNarrative
                ? this.translateTextWithAI(
                    reading.spreadNarrative,
                    userLanguage,
                    "tarot spread narrative",
                  )
                : reading.spreadNarrative,
              reading.finalPrediction
                ? this.translateTextWithAI(
                    reading.finalPrediction,
                    userLanguage,
                    "tarot final prediction",
                  )
                : reading.finalPrediction,
              reading.finalAdvice
                ? this.translateTextWithAI(
                    reading.finalAdvice,
                    userLanguage,
                    "tarot final advice",
                  )
                : reading.finalAdvice,
              reading.unifiedInterpretation
                ? this.translateTextWithAI(
                    reading.unifiedInterpretation,
                    userLanguage,
                    "tarot unified interpretation",
                  )
                : reading.unifiedInterpretation,
            ]);
          const unifiedInterpretation = this.normalizeUnifiedNarrative(
            unifiedRaw ||
              this.composeUnifiedInterpretation(
                spreadNarrative || "",
                finalPrediction || "",
                finalAdvice || "",
              ),
          );
          return {
            ...reading,
            readings: localizedReadings,
            spreadNarrative,
            finalPrediction,
            finalAdvice,
            unifiedInterpretation: this.ensureMandatoryFooter(
              unifiedInterpretation,
              userLanguage,
            ),
          };
        }),
      );
    } catch (error) {
      throw error;
    }
  }

  static async getReadingById(readingId: string, userId: string) {
    try {
      const user = await User.findById(userId).select("language").lean();
      const userLanguage = this.normalizeLanguage(user?.language);
      const reading = await TarotReading.findOne({
        _id: readingId,
        userId,
      }).lean();
      if (!reading) throw new ApiError(404, "Reading not found");

      if (userLanguage === "English") {
        const unifiedInterpretation = this.normalizeUnifiedNarrative(
          (reading as any).unifiedInterpretation ||
            this.composeUnifiedInterpretation(
              (reading as any).spreadNarrative || "",
              (reading as any).finalPrediction || "",
              (reading as any).finalAdvice || "",
            ),
        );
        return {
          ...reading,
          unifiedInterpretation: this.ensureMandatoryFooter(
            unifiedInterpretation,
            userLanguage,
          ),
        };
      }

      const cardDocs = await TarotCard.find({ code: { $in: reading.cards } })
        .select("code keyThemes")
        .lean();
      const cardThemeMap = new Map(
        cardDocs.map((c: any) => [c.code, c.keyThemes || []]),
      );
      const localizedReadings = await Promise.all(
        (reading.readings || []).map((entry: any) =>
          this.localizeReadingWithAI(
            entry,
            userLanguage,
            cardThemeMap.get(entry.cardCode) || [],
          ),
        ),
      );
      const [spreadNarrative, finalPrediction, finalAdvice, unifiedRaw] =
        await Promise.all([
          reading.spreadNarrative
            ? this.translateTextWithAI(
                reading.spreadNarrative,
                userLanguage,
                "tarot spread narrative",
              )
            : reading.spreadNarrative,
          reading.finalPrediction
            ? this.translateTextWithAI(
                reading.finalPrediction,
                userLanguage,
                "tarot final prediction",
              )
            : reading.finalPrediction,
          reading.finalAdvice
            ? this.translateTextWithAI(
                reading.finalAdvice,
                userLanguage,
                "tarot final advice",
              )
            : reading.finalAdvice,
          reading.unifiedInterpretation
            ? this.translateTextWithAI(
                reading.unifiedInterpretation,
                userLanguage,
                "tarot unified interpretation",
              )
            : reading.unifiedInterpretation,
        ]);
      const unifiedInterpretation = this.normalizeUnifiedNarrative(
        unifiedRaw ||
          this.composeUnifiedInterpretation(
            spreadNarrative || "",
            finalPrediction || "",
            finalAdvice || "",
          ),
      );
      return {
        ...reading,
        readings: localizedReadings,
        spreadNarrative,
        finalPrediction,
        finalAdvice,
        unifiedInterpretation: this.ensureMandatoryFooter(
          unifiedInterpretation,
          userLanguage,
        ),
      };
    } catch (error) {
      throw error;
    }
  }
}
