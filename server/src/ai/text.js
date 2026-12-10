// Small text helpers for keyword search: tokenising, stop words, light stemming and synonyms.

const STOP_WORDS = new Set(
  `a an and are as at be been but by can could do does for from had has have how i if in into is it its
  just me my of on or our should so than that the their them then there these they this to too was we
  were what when where which who why will with would you your am im i'm ive i've about after before
  also any get got some very much many more most per like look feel all`.split(/\s+/)
);

// Different words people use for the same thing. Both sides are added to the query.
const SYNONYMS = {
  hypo: ['low', 'hypoglycemia'],
  hypoglycemia: ['low'],
  hypoglycaemia: ['low', 'hypoglycemia'],
  hyper: ['high', 'hyperglycemia'],
  hyperglycemia: ['high'],
  hyperglycaemia: ['high', 'hyperglycemia'],
  sugar: ['glucose'],
  glucose: ['sugar'],
  bg: ['glucose'],
  exercise: ['activity', 'physical'],
  workout: ['exercise', 'activity'],
  gym: ['exercise', 'activity'],
  walk: ['activity', 'walking'],
  walking: ['activity'],
  diet: ['eating', 'food', 'meal'],
  food: ['eating', 'meal'],
  eat: ['eating', 'food'],
  carb: ['carbohydrate'],
  carbs: ['carbohydrate'],
  drink: ['alcohol'],
  beer: ['alcohol'],
  wine: ['alcohol'],
  sick: ['illness'],
  fever: ['sick', 'illness'],
  flu: ['sick', 'illness'],
  ketone: ['ketones'],
  dka: ['ketoacidosis', 'ketones'],
  a1c: ['hba1c', 'target'],
  hba1c: ['a1c'],
  morning: ['fasting'],
  fasting: ['morning'],
  dawn: ['morning', 'fasting'],
  weight: ['lose', 'loss'],
  stress: ['anxiety'],
  tired: ['sleep', 'fatigue'],
  sleep: ['tired'],
  range: ['target'],
  target: ['range'],
  doctor: ['care', 'team', 'call'],
  shaky: ['low', 'symptoms'],
  dizzy: ['low', 'symptoms'],
  thirsty: ['high', 'symptoms'],
};

// Very light stemming: enough to match "walking"/"walks"/"walk", "meals"/"meal", "stressed"/"stress".
function stem(word) {
  if (word.length <= 4) return word;
  if (word.endsWith('ies') && word.length > 5) return `${word.slice(0, -3)}y`;
  for (const suffix of ['ingly', 'ing', 'edly', 'ed', 'ly']) {
    if (word.endsWith(suffix) && word.length - suffix.length >= 3) return word.slice(0, -suffix.length);
  }
  // Plural "s", but not "ss" (stress), "us" (status) or "is" (analysis)
  if (word.endsWith('s') && !/(ss|us|is)$/.test(word)) return word.slice(0, -1);
  return word;
}

function tokenize(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/[\s-]+/)
    .filter((t) => t && !STOP_WORDS.has(t))
    .map(stem);
}

// Query tokens plus synonyms (synonyms count a little less, handled by the caller).
function expandQuery(text) {
  const raw = String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/[\s-]+/)
    .filter((t) => t && !STOP_WORDS.has(t));
  const tokens = raw.map(stem);
  const extra = raw.flatMap((t) => SYNONYMS[t] || []).map(stem);
  return { tokens, synonyms: extra.filter((t) => !tokens.includes(t)) };
}

module.exports = { tokenize, expandQuery, stem, STOP_WORDS };
