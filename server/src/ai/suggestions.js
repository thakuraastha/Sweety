// Lifestyle suggestions used by the record analysis, and the immediate-help steps shown after a
// risky reading. Each one is backed by a knowledge-base entry (`source`), which links to the
// official page it comes from. Keep every sentence within what that source says.
const config = require('../config');
const { entries } = require('./knowledgeBase');

const SUGGESTIONS = {
  lows: [
    {
      text: 'When you are below 70 mg/dl, use the 15-15 rule: 15 grams of fast-acting carbohydrate (such as half a cup of juice or regular soda, or 3–4 glucose tablets), check again after 15 minutes, and repeat if you are still low.',
      source: 'treat-low-15-15',
    },
    {
      text: 'Keep glucose tablets or gel with you. Chocolate and peanut butter are poor choices for a low because their fat slows the sugar down.',
      source: 'fast-carbs',
    },
    {
      text: 'Physical activity can lower blood glucose for up to 24 hours, so check your readings after being active.',
      source: 'low-niddk',
    },
    {
      text: 'If you drink alcohol, eat while drinking: alcohol can cause lows hours later, and a low can look like being drunk.',
      source: 'alcohol',
    },
    {
      text: 'If lows keep happening, share your readings with your doctor. Don’t change your medicines on your own.',
      source: 'treat-low-15-15',
    },
  ],
  veryLows: [
    {
      text: 'A reading below 54 mg/dl is a level 2 low. Any level 2 low should prompt a review of your treatment plan with your doctor.',
      source: 'severe-low',
    },
    {
      text: 'Make sure family or friends know how to give glucagon if you have it, and to call emergency services right after giving it or if none is available.',
      source: 'glucagon',
    },
  ],
  veryHighs: [
    {
      text: 'Above 240 mg/dl, check your urine for ketones. If ketones are present, don’t exercise, because it can raise your glucose further.',
      source: 'high-glucose',
    },
    {
      text: 'Get emergency care if your blood sugar stays at 300 mg/dl or above, your breath smells fruity, you are vomiting and can’t keep food or drink down, or you have trouble breathing.',
      source: 'dka',
    },
    {
      text: 'Tell your care team if your readings are often above your target.',
      source: 'when-to-contact',
    },
  ],
  afterMeals: [
    {
      text: 'Build meals with the Diabetes Plate Method: half the plate non-starchy vegetables, a quarter lean protein and a quarter carbohydrate foods, with water to drink.',
      source: 'plate-method',
    },
    {
      text: 'Cut down on added sugars and refined grains such as white bread, rice and pasta, and choose whole fruit over juice, which raises blood sugar faster.',
      source: 'meal-planning',
    },
    {
      text: 'Try a short walk after meals. The CDC suggests a 10-minute walk after dinner; your blood sugar will likely be lower afterwards.',
      source: 'get-active',
    },
    {
      text: 'Break up long periods of sitting at least every 30 minutes by briefly standing or walking.',
      source: 'physical-activity',
    },
  ],
  fasting: [
    {
      text: 'Morning highs are often caused by the dawn phenomenon (hormones that release glucose between about 3 and 8 a.m.). Checking at bedtime, during the night and on waking helps your doctor find the cause.',
      source: 'morning-highs',
    },
    {
      text: 'Don’t increase your insulin on your own for morning highs; work out the right change with your doctor.',
      source: 'morning-highs',
    },
    {
      text: 'Aim for 7 or more hours of sleep. Even one night of too little sleep can make your body use insulin less efficiently.',
      source: 'blood-sugar-spikes',
    },
  ],
  timeInRange: [
    {
      text: 'A common goal is more than 70% of readings between 70 and 180 mg/dl, with less than 4% below 70.',
      source: 'time-in-range',
    },
    {
      text: 'Aim for at least 150 minutes of activity a week, spread over 3 or more days, with no more than 2 days in a row off.',
      source: 'physical-activity',
    },
    {
      text: 'Plan regular meals with about the same amount of carbohydrate at each.',
      source: 'meal-planning',
    },
  ],
  rising: [
    {
      text: 'Illness and stress are common causes of high blood sugar. Think about what has changed recently.',
      source: 'high-glucose',
    },
    {
      text: 'On sick days, keep taking your medicines as usual, check every 4 hours and drink plenty of water.',
      source: 'sick-days',
    },
    {
      text: 'Swap sugary drinks, including fruit juice, for water or zero-calorie drinks.',
      source: 'eating-standards',
    },
  ],
  variability: [
    {
      text: 'Eating regular meals with about the same amount of carbohydrate at each can make readings steadier.',
      source: 'meal-planning',
    },
    {
      text: 'Know your carbohydrates: sugars and starches raise blood sugar, fiber doesn’t.',
      source: 'carb-counting',
    },
    {
      text: 'Stress hormones can make blood sugar rise or fall unpredictably. Tell your care team if stress is getting in the way.',
      source: 'stress',
    },
  ],
  logging: [
    {
      text: 'Ask your doctor how often to check. Common times are on waking, before meals, 2 hours after meals and at bedtime.',
      source: 'manage-blood-sugar',
    },
    {
      text: 'Record each result and anything that may have affected it, and share your log with your care team.',
      source: 'monitoring',
    },
  ],
  onTrack: [
    {
      text: 'Keep up at least 150 minutes of activity a week, and add strength exercise 2–3 times a week on non-consecutive days.',
      source: 'physical-activity',
    },
    {
      text: 'If you are overweight, losing 5–7% of your body weight helps manage blood glucose, cholesterol and blood pressure.',
      source: 'healthy-living',
    },
  ],
};

// Steps shown straight after saving a risky reading.
const HELP = {
  low: {
    source: 'treat-low-15-15',
    title: 'Treat it now: the 15-15 rule',
    text: [
      '1. Have 15 grams of fast-acting carbohydrate: half a cup (4 oz) of juice or regular soda, 1 tablespoon of sugar or honey, or 3–4 glucose tablets.',
      '2. Wait 15 minutes and check again.',
      '3. Still below 70 mg/dl? Repeat.',
      '4. Once you are back in range, eat a snack or meal with protein and carbohydrate.',
    ].join('\n'),
  },
  very_low: {
    source: 'severe-low',
    title: 'If you feel confused or can’t treat it yourself',
    text: () =>
      `Ask someone nearby for help right away. Anyone who is not alert or can’t take sugar by mouth needs emergency help: ` +
      `call ${config.emergencyNumber}. If glucagon has been prescribed, someone else can give it.`,
  },
  very_high: {
    source: 'high-glucose',
    title: 'Check for ketones',
    text: 'Above 240 mg/dl, check your urine for ketones. If ketones are present, don’t exercise, because it can raise your glucose further. Follow the plan your doctor gave you.',
  },
  dka: {
    source: 'dka',
    title: 'Get emergency care if…',
    text: 'your blood sugar stays at 300 mg/dl or above, your breath smells fruity, you are vomiting and can’t keep food or drink down, you have trouble breathing, or you have several of these signs at once.',
  },
  repeated_lows: {
    source: 'treat-low-15-15',
    title: 'Frequent lows need a review',
    text: 'Lows that keep happening are worth discussing with your doctor, who may adjust your treatment. Share your readings, and don’t change your medicines on your own.',
  },
  repeated_highs: {
    source: 'when-to-contact',
    title: 'Tell your care team',
    text: 'Readings that are often above your target are a reason to contact your care team.',
  },
};

const HELP_FOR_ALERT = {
  low: ['low'],
  very_low: ['low', 'very_low'],
  very_high: ['very_high', 'dka'],
  repeated_lows: ['repeated_lows'],
  repeated_highs: ['repeated_highs'],
};

const byId = new Map(entries.map((e) => [e.id, e]));

// The immediate-help blocks for a set of new alerts, with their sources.
function helpFor(alerts) {
  const keys = [...new Set(alerts.flatMap((a) => HELP_FOR_ALERT[a.type] || []))];
  return keys.map((key) => {
    const help = HELP[key];
    const entry = byId.get(help.source);
    return {
      id: key,
      title: help.title,
      text: typeof help.text === 'function' ? help.text() : help.text,
      organisation: entry.organisation,
      url: entry.url,
    };
  });
}

module.exports = { SUGGESTIONS, HELP, helpFor };
