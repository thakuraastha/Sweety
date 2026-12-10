// Sweety's knowledge base: the only information the assistant may use.
//
// Every entry is a short summary, written in our own words, of one official public health page
// (CDC, NIH/NIDDK, the American Diabetes Association, WHO). Each one links to its source, and all
// sources were checked against the live pages on the date in CHECKED.
//
// To add an entry: keep it to what the source actually says, add the URL, and run the tests
// (tests/knowledgeBase.test.js checks that every entry is complete).

const CHECKED = '2026-12-10';

const ORG = {
  cdc: 'CDC',
  niddk: 'NIH (NIDDK)',
  ada: 'American Diabetes Association',
  who: 'WHO',
  consensus: 'International consensus (Diabetes Care)',
};

const URL = {
  cdcLowAbout: 'https://www.cdc.gov/diabetes/about/low-blood-sugar-hypoglycemia.html',
  cdcLowTreat: 'https://www.cdc.gov/diabetes/treatment/treatment-low-blood-sugar-hypoglycemia.html',
  adaLow: 'https://diabetes.org/living-with-diabetes/hypoglycemia-low-blood-glucose/symptoms-treatment',
  adaSevereLow: 'https://diabetes.org/living-with-diabetes/hypoglycemia-low-blood-glucose',
  niddkLow: 'https://www.niddk.nih.gov/health-information/diabetes/overview/preventing-problems/low-blood-glucose-hypoglycemia',
  adaStandards6: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12690178/',
  adaStandards5: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12690188/',
  adaHigh: 'https://diabetes.org/living-with-diabetes/treatment-care/hyperglycemia',
  niddkManaging: 'https://www.niddk.nih.gov/health-information/diabetes/overview/managing-diabetes',
  cdcDka: 'https://www.cdc.gov/diabetes/about/diabetic-ketoacidosis.html',
  cdcManage: 'https://www.cdc.gov/diabetes/treatment/index.html',
  cdcSymptoms: 'https://www.cdc.gov/diabetes/signs-symptoms/index.html',
  cdcMonitoring: 'https://www.cdc.gov/diabetes/diabetes-testing/monitoring-blood-sugar.html',
  consensusTir: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6973648/',
  cdcActive: 'https://www.cdc.gov/diabetes/living-with/physical-activity.html',
  adaExercise: 'https://diabetes.org/health-wellness/fitness/blood-glucose-and-exercise',
  adaPlate: 'https://diabetesfoodhub.org/blog/what-diabetes-plate',
  cdcMeals: 'https://www.cdc.gov/diabetes/healthy-eating/diabetes-meal-planning.html',
  cdcCarbs: 'https://www.cdc.gov/diabetes/healthy-eating/carb-counting-manage-blood-sugar.html',
  niddkHealthy: 'https://www.niddk.nih.gov/health-information/diabetes/overview/healthy-living-with-diabetes',
  cdcPrevent: 'https://www.cdc.gov/diabetes/prevention-type-2/prediabetes-prevent-type-2.html',
  niddkDpp: 'https://www.niddk.nih.gov/about-niddk/research-areas/diabetes/diabetes-prevention-program-dpp',
  cdcSleep: 'https://www.cdc.gov/sleep/about/index.html',
  cdcSpikes: 'https://www.cdc.gov/diabetes/living-with/10-things-that-spike-blood-sugar.html',
  cdcMental: 'https://www.cdc.gov/diabetes/living-with/mental-health.html',
  cdcSick: 'https://www.cdc.gov/diabetes/living-with/managing-sick-days.html',
  adaSick: 'https://diabetes.org/getting-sick-with-diabetes/sick-days',
  adaAlcohol: 'https://diabetes.org/health-wellness/alcohol-and-diabetes',
  adaMorning: 'https://diabetes.org/living-with-diabetes/high-morning-blood-glucose',
  who: 'https://www.who.int/news-room/fact-sheets/detail/diabetes',
};

const entries = [
  // ---------- Low blood glucose ----------
  {
    id: 'low-glucose-signs',
    title: 'Low blood sugar: what counts as low, and the signs',
    organisation: ORG.cdc,
    url: URL.cdcLowAbout,
    keywords: ['low', 'hypoglycemia', 'hypo', 'symptoms', 'signs', 'shaky', 'sweating', 'dizzy', 'unawareness'],
    summary: 'A blood sugar below 70 mg/dl is low; below 54 mg/dl is severely low.',
    text:
      'Common signs of a low are a fast heartbeat, shaking, sweating, feeling nervous or anxious, irritability or confusion, dizziness and hunger. ' +
      'In a severe low a person may feel weak, have trouble walking or seeing clearly, act strangely or confused, or have a seizure, and often needs help from someone else. ' +
      'Some people stop noticing the early signs ("hypoglycemia unawareness"); this is more likely after many years with diabetes, with frequent lows, or with some heart medicines (beta blockers). ' +
      'Alcohol, exercise and hot weather can all contribute to lows, and drinking alcohol at night raises the risk of a low while asleep.',
  },
  {
    id: 'treat-low-15-15',
    title: 'Treating a low: the 15-15 rule',
    organisation: ORG.cdc,
    url: URL.cdcLowTreat,
    keywords: ['low', 'low sugar', 'sugar low', 'treat', 'treatment', '15-15', 'rule', 'carbs', 'juice', 'glucose tablets', 'hypo', 'fix'],
    summary:
      'If you are below 70 mg/dl, have 15 grams of carbohydrate, wait 15 minutes and check again; repeat until you are back in range, then eat a snack or meal with protein and carbs.',
    text:
      'Examples of 15 grams of carbohydrate: 4 ounces (half a cup) of juice or regular (not diet) soda; 1 tablespoon of sugar, honey or syrup; hard candies, jellybeans or gumdrops (check the label for the amount); 3–4 glucose tablets; or 1 dose of glucose gel (usually one tube). ' +
      'Young children usually need less than 15 grams; ask their doctor how much. ' +
      'Once your blood sugar is back in range, eat a balanced snack or meal with protein and carbohydrate, for example crackers and cheese. ' +
      'If lows keep happening, share your readings, medicines, activity and food with your doctor, who may adjust your treatment. Do not change your medicines without talking to your doctor.',
  },
  {
    id: 'fast-carbs',
    title: 'What to use for a low, and what to avoid',
    organisation: ORG.ada,
    url: URL.adaLow,
    keywords: ['low', 'fast-acting', 'carbs', 'glucose tablets', 'gel', 'juice', 'chocolate', 'peanut butter', 'cgm', 'treat'],
    summary:
      'Use fast-acting sugar such as glucose tablets or gel, half a cup of juice or regular soda, or a tablespoon of sugar; avoid chocolate or peanut butter, whose fat slows the sugar down.',
    text:
      'The 15-15 rule applies when blood glucose is 70 mg/dl or below: take 15 grams of carbohydrate and check again after 15 minutes. If it is still below 70 (or a CGM is not trending up), take another 15 grams. ' +
      'Once above 70, eat a snack with protein and carbohydrate if a meal is not coming soon. ' +
      'Honey should not be given to children under 1 year. Infants usually need about 8 grams and small children about 10 grams of carbohydrate to treat a low. ' +
      'Other possible signs of a low include chills, nausea, pale skin, blurred vision, headache and nightmares.',
  },
  {
    id: 'low-niddk',
    title: 'Low blood glucose: amounts, timing and exercise',
    organisation: ORG.niddk,
    url: URL.niddkLow,
    keywords: ['low', 'hypoglycemia', 'treat', 'exercise', 'snack', 'kidney', 'carbs', 'after exercise'],
    summary: 'NIDDK advises 15–20 grams of fast-acting carbohydrate for a low, then checking again after 15 minutes.',
    text:
      'Options include 4 glucose tablets or 1 tube of glucose gel, half a cup (4 ounces) of juice (not orange juice if you have kidney disease), half a can (4–6 ounces) of regular soda, or 1 tablespoon of sugar, honey or corn syrup. ' +
      'Repeat if you are still low after 15 minutes. If your next meal is more than an hour away, have a snack once you are back in range. ' +
      'If you take medicines that slow down how carbohydrates are digested, use glucose tablets or gel. ' +
      'Physical activity can lower blood glucose for up to 24 hours afterwards.',
  },
  {
    id: 'severe-low',
    title: 'Levels of low blood glucose and when a low is an emergency',
    organisation: `${ORG.ada} (Standards of Care 2026)`,
    url: URL.adaStandards6,
    keywords: ['severe', 'level 2', 'level 3', 'low', 'emergency', 'glucagon', 'unconscious', 'below 54'],
    summary:
      'Level 1 low is 54–69 mg/dl, level 2 is below 54 mg/dl, and level 3 is any low where the person needs someone else’s help because they are confused or can’t act normally.',
    text:
      'Glucose is the preferred treatment for a conscious person below 70 mg/dl; avoid high-fat or high-protein foods for the first treatment and repeat after 15 minutes if still low. ' +
      'Emergency services should be called for anyone who is not alert or cannot take carbohydrate by mouth. ' +
      'Glucagon should be prescribed for people who take insulin or are at high risk of lows, and family, caregivers and school staff should know where it is and how to give it. ' +
      'Any level 2 or level 3 low should prompt a review of the treatment plan with the care team.',
  },
  {
    id: 'glucagon',
    title: 'Severe lows: glucagon and calling for help',
    organisation: ORG.niddk,
    url: URL.niddkLow,
    keywords: ['glucagon', 'severe', 'low', 'passed out', 'unconscious', 'emergency', 'medical id', 'family'],
    summary:
      'Glucagon (an injection or nasal spray) is the best treatment for a severe low; call emergency services right after giving it, or straight away if no glucagon is available.',
    text:
      'A severe low means you cannot treat it yourself. Teach family, friends and coworkers how to give glucagon and when to call for help. ' +
      'Wearing a medical ID helps others know you have diabetes.',
  },
  {
    id: 'severe-low-ada',
    title: 'A severe low is an emergency',
    organisation: ORG.ada,
    url: URL.adaSevereLow,
    keywords: ['severe', 'low', 'emergency', 'glucagon', 'unconscious', 'call'],
    summary: 'Severe low blood glucose is an emergency that needs glucagon.',
    text:
      'Call emergency services if the person is unconscious and glucagon is not available, or if no one nearby knows how to use it.',
  },

  // ---------- High blood glucose ----------
  {
    id: 'high-glucose',
    title: 'High blood sugar (hyperglycemia): signs and ketones',
    organisation: ORG.ada,
    url: URL.adaHigh,
    keywords: ['high', 'hyperglycemia', 'hyper', 'ketones', 'thirsty', 'urination', '240', 'exercise', 'stress', 'illness'],
    summary:
      'Signs of high blood glucose include feeling very thirsty and urinating often; above 240 mg/dl the ADA advises checking your urine for ketones.',
    text:
      'If ketones are present, do not exercise, because exercise can push blood glucose even higher. ' +
      'Warning signs of diabetic ketoacidosis (DKA) include shortness of breath, breath that smells fruity, nausea and vomiting, and a very dry mouth. ' +
      'Common causes of high blood glucose include illness, stress and the dawn phenomenon (an early-morning rise in hormones).',
  },
  {
    id: 'dka',
    title: 'Diabetic ketoacidosis (DKA): when to get emergency care',
    organisation: ORG.cdc,
    url: URL.cdcDka,
    keywords: ['dka', 'ketoacidosis', 'ketones', 'emergency', 'fruity breath', 'vomiting', '300', 'very high', 'er'],
    summary:
      'Go to the emergency room or call emergency services if your blood sugar stays at 300 mg/dl or above, your breath smells fruity, you are vomiting and can’t keep food or drink down, you have trouble breathing, or you have several signs of DKA at once.',
    text:
      'Early signs of DKA are being very thirsty and urinating a lot. Later signs include fast, deep breathing, dry skin and mouth, a flushed face, fruity-smelling breath, headache, muscle stiffness or aches, being very tired, nausea or vomiting, and stomach pain. ' +
      'If you are sick or your blood sugar is 250 mg/dl or above, check your blood sugar every 4–6 hours and check your urine for ketones.',
  },
  {
    id: 'manage-blood-sugar',
    title: 'Managing blood sugar day to day',
    organisation: ORG.cdc,
    url: URL.cdcManage,
    keywords: ['check', 'when', 'times', 'monitor', 'how often', 'ketones', 'sick', 'alcohol', 'cgm', 'meter'],
    summary:
      'Common times to check are when you wake up, before meals, 2 hours after meals and at bedtime; your doctor will tell you how often you should check.',
    text:
      'People with type 1 diabetes, people who take insulin and people who often have lows may need to check more often. If you use a continuous glucose monitor (CGM), still check with a meter every day to confirm its readings. ' +
      'If you are sick and your blood sugar is 240 mg/dl or above, test for ketones and call your doctor if they are high; DKA is a medical emergency. ' +
      'If you drink alcohol, keep to 2 drinks a day or fewer for men and 1 or fewer for women.',
  },
  {
    id: 'know-your-numbers',
    title: 'Knowing your blood glucose numbers',
    organisation: ORG.niddk,
    url: URL.niddkManaging,
    keywords: ['high', 'above 180', 'target', 'numbers', 'confusion', 'fainting', 'tired', 'blurry'],
    summary: 'For most people with diabetes, blood glucose above 180 mg/dl is considered high.',
    text:
      'Signs of high blood glucose include feeling tired or thirsty, blurry vision and needing to urinate often. ' +
      'Very high blood glucose can cause confusion or fainting, which is a serious emergency.',
  },
  {
    id: 'when-to-contact',
    title: 'When to contact your care team',
    organisation: ORG.niddk,
    url: URL.niddkManaging,
    keywords: ['doctor', 'care team', 'call', 'contact', 'when', 'often high', 'often low', 'records', 'ketones'],
    summary:
      'Tell your care team if your blood glucose is often above or below your target, or if you have frequent lows or highs.',
    text:
      'Contact them if you have large amounts of ketones in your urine, and get emergency care for signs of DKA such as being very tired, trouble breathing, fruity-smelling breath or fainting. ' +
      'Keep a record of the date, time and result of each check along with notes about food and activity, and bring it to your visits.',
  },
  {
    id: 'diabetes-symptoms',
    title: 'Symptoms of diabetes',
    organisation: ORG.cdc,
    url: URL.cdcSymptoms,
    keywords: ['symptoms', 'signs', 'diabetes', 'thirst', 'urination', 'weight loss', 'blurry', 'infections'],
    summary:
      'Common symptoms of diabetes include urinating often, feeling very thirsty or hungry, losing weight without trying, feeling tired, blurry vision and frequent infections.',
    text: 'If you notice these symptoms, talk to your doctor.',
  },

  // ---------- Targets ----------
  {
    id: 'glucose-targets',
    title: 'Blood glucose targets for many adults with diabetes',
    organisation: `${ORG.ada} (Standards of Care 2026)`,
    url: URL.adaStandards6,
    keywords: ['target', 'normal', 'goal', 'range', 'before meals', 'after meals', 'a1c', '80-130', '180', 'fasting'],
    summary:
      'For many non-pregnant adults: 80–130 mg/dl before meals, below 180 mg/dl 1–2 hours after the start of a meal, and an A1C below 7%.',
    text:
      'These are general goals; your doctor may set different targets for you, for example to lower the risk of lows. ' +
      'A1C (your average blood glucose over about 3 months) should be checked at least twice a year.',
  },
  {
    id: 'time-in-range',
    title: 'Time in range: the 70–180 mg/dl goal',
    organisation: ORG.consensus,
    url: URL.consensusTir,
    keywords: ['time in range', 'range', '70-180', 'percent', 'target', 'goal', 'cgm', 'level 2', 'above 250'],
    summary:
      'For most adults with type 1 or type 2 diabetes the goal is more than 70% of the time between 70 and 180 mg/dl, less than 4% below 70 and less than 1% below 54.',
    text:
      'The same consensus aims for less than 25% of the time above 180 mg/dl and less than 5% above 250 mg/dl. For older or high-risk adults the goals are relaxed: more than 50% in range and less than 1% below 70. ' +
      'It defines level 1 lows as 54–69 mg/dl, level 2 lows as below 54, level 1 highs as 181–250 and level 2 highs as above 250. ' +
      'These targets were designed for continuous glucose monitors (CGMs); Sweety applies them to logged readings as a guide.',
  },

  // ---------- Physical activity ----------
  {
    id: 'physical-activity',
    title: 'How much physical activity is recommended',
    organisation: `${ORG.ada} (Standards of Care 2026)`,
    url: URL.adaStandards5,
    keywords: ['exercise', 'activity', '150 minutes', 'walking', 'resistance', 'strength', 'sitting', 'workout'],
    summary:
      'Most adults with diabetes should get at least 150 minutes a week of moderate-to-vigorous aerobic activity, spread over at least 3 days, with no more than 2 days in a row without activity.',
    text:
      'Add resistance (strength) exercise 2–3 times a week on non-consecutive days; older adults should also do flexibility and balance training 2–3 times a week. ' +
      'Break up long periods of sitting at least every 30 minutes, for example by briefly standing or walking, to help blood glucose. ' +
      'People who take insulin or medicines that make the body release more insulin may need some carbohydrate if their glucose is below 90 mg/dl before exercise, and lows can happen hours after exercise.',
  },
  {
    id: 'get-active',
    title: 'Getting active with diabetes',
    organisation: ORG.cdc,
    url: URL.cdcActive,
    keywords: ['exercise', 'activity', 'walk', 'after dinner', 'after meals', '30 minutes', 'check'],
    summary:
      'Aim for at least 150 minutes of moderate activity a week, such as 30 minutes on most days, without going more than 2 days in a row inactive.',
    text:
      'Checking your blood sugar before and after a walk shows the effect: it will likely be lower afterwards. ' +
      'One easy way to start is a 10-minute walk after dinner.',
  },
  {
    id: 'exercise-glucose',
    title: 'Blood glucose and exercise',
    organisation: ORG.ada,
    url: URL.adaExercise,
    keywords: ['exercise', 'before exercise', '100', 'low', 'activity', '24 hours'],
    summary: 'Physical activity can lower blood glucose for up to 24 hours or more afterwards.',
    text:
      'If your blood glucose is 100 mg/dl or below before exercise, have 15–20 grams of carbohydrate, check again after 15 minutes, and wait until it is above 100 before starting.',
  },

  // ---------- Eating ----------
  {
    id: 'plate-method',
    title: 'The Diabetes Plate Method',
    organisation: ORG.ada,
    url: URL.adaPlate,
    keywords: ['plate', 'meal', 'food', 'diet', 'eat', 'vegetables', 'protein', 'carbohydrate', 'portion', 'water'],
    summary:
      'Using a 9-inch plate, fill half with non-starchy vegetables, a quarter with lean protein and a quarter with quality carbohydrate foods, and drink water or another zero-calorie drink.',
    text:
      'Water is the best choice of drink; other zero- or low-calorie drinks are fine. ' +
      'Beans and other legumes count as protein but also contain a lot of carbohydrate.',
  },
  {
    id: 'meal-planning',
    title: 'Planning meals for steady blood sugar',
    organisation: ORG.cdc,
    url: URL.cdcMeals,
    keywords: ['meal', 'planning', 'sugar', 'refined', 'white bread', 'rice', 'juice', 'fruit', 'regular meals', 'diet'],
    summary:
      'Eat fewer added sugars and refined grains such as white bread, white rice and pasta, and plan regular meals with about the same amount of carbohydrate at each.',
    text:
      'The plate method (half non-starchy vegetables, a quarter protein, a quarter carbohydrate, with water or a low-calorie drink) makes balanced meals easy. ' +
      'Fruit juice raises blood sugar faster than whole fruit.',
  },
  {
    id: 'carb-counting',
    title: 'Carbohydrates and carb counting',
    organisation: ORG.cdc,
    url: URL.cdcCarbs,
    keywords: ['carbs', 'carbohydrate', 'counting', 'fiber', 'sugar', 'starch', 'grams', 'serving'],
    summary: 'Sugars and starches raise blood sugar, while fiber does not; one carbohydrate serving is about 15 grams.',
    text:
      'Eating a consistent amount of carbohydrate at each meal may help keep blood sugar steady, although this is not needed for people using an insulin pump or multiple daily injections. ' +
      'Your care team can tell you how many carbohydrates are right for you.',
  },
  {
    id: 'eating-standards',
    title: 'Healthy eating recommendations',
    organisation: `${ORG.ada} (Standards of Care 2026)`,
    url: URL.adaStandards5,
    keywords: ['diet', 'eating', 'sugary drinks', 'juice', 'water', 'fiber', 'whole grains', 'vegetables', 'processed'],
    summary:
      'Eat more non-starchy vegetables, whole fruits, legumes, lean proteins and whole grains, and limit sugary drinks, sweets, refined grains and processed foods.',
    text:
      'Replace sugar-sweetened drinks, including fruit juices, with water or low- or no-calorie drinks; water is the best choice. ' +
      'Choose high-fiber carbohydrates, aiming for at least 14 grams of fiber per 1,000 calories. ' +
      'People on fixed insulin doses should keep the timing and amount of carbohydrate consistent from day to day.',
  },
  {
    id: 'healthy-living',
    title: 'Healthy living with diabetes: weight, sleep and drinks',
    organisation: ORG.niddk,
    url: URL.niddkHealthy,
    keywords: ['weight', 'lose', 'sleep', 'soda', 'juice', 'alcohol', 'lifestyle', 'healthy', 'cholesterol', 'blood pressure'],
    summary:
      'Losing 5–7% of your body weight, if you are overweight, helps manage blood glucose, cholesterol and blood pressure.',
    text:
      'Limit soda, juice, flavored coffee drinks and sports drinks. Not everyone needs to count carbohydrates. ' +
      'Aim for 7–8 hours of sleep; sleeping too little or too much may raise blood glucose. ' +
      'If you drink alcohol, eat when you drink and check your blood glucose afterwards.',
  },
  {
    id: 'weight-prevention',
    title: 'Weight loss and preventing type 2 diabetes',
    organisation: ORG.cdc,
    url: URL.cdcPrevent,
    keywords: ['prevent', 'prediabetes', 'weight', 'lose', 'type 2', 'risk', 'program'],
    summary:
      'Losing 5–7% of body weight (10–14 pounds for a 200-pound person) and being active 150 minutes a week lowers the risk of type 2 diabetes.',
    text:
      'The National Diabetes Prevention Program lowered the risk of developing type 2 diabetes by 58% (71% for people over 60). ' +
      'More than 2 in 5 US adults have prediabetes.',
  },
  {
    id: 'dpp-study',
    title: 'The Diabetes Prevention Program study',
    organisation: ORG.niddk,
    url: URL.niddkDpp,
    keywords: ['prevention', 'study', 'dpp', 'weight', 'lifestyle', 'metformin', 'risk'],
    summary:
      'In the Diabetes Prevention Program, 7% weight loss plus 150 minutes of activity a week cut the risk of type 2 diabetes by 58% (71% at age 60 and over).',
    text: 'The benefit lasted: 15 years later the risk was still 27% lower in the lifestyle group.',
  },

  // ---------- Sleep, stress, illness, alcohol ----------
  {
    id: 'sleep',
    title: 'How much sleep adults need',
    organisation: ORG.cdc,
    url: URL.cdcSleep,
    keywords: ['sleep', 'hours', 'tired', 'rest', 'night'],
    summary: 'Adults aged 18–60 need 7 or more hours of sleep a night (7–9 hours at 61–64, 7–8 hours at 65 and over).',
    text: 'Getting enough sleep lowers the risk of type 2 diabetes and other chronic conditions.',
  },
  {
    id: 'blood-sugar-spikes',
    title: 'Everyday things that can raise blood sugar',
    organisation: ORG.cdc,
    url: URL.cdcSpikes,
    keywords: ['spike', 'raise', 'sleep', 'dawn', 'breakfast', 'dehydration', 'coffee', 'morning', 'why high'],
    summary:
      'Even one night of too little sleep can make your body use insulin less efficiently, which can raise blood sugar.',
    text:
      'Other things that can raise blood sugar include the dawn phenomenon (an early-morning hormone surge), skipping breakfast, dehydration and coffee.',
  },
  {
    id: 'stress',
    title: 'Stress, mental health and blood sugar',
    organisation: ORG.cdc,
    url: URL.cdcMental,
    keywords: ['stress', 'stressed', 'anxiety', 'depression', 'distress', 'mental health', 'mood', 'worried', 'overwhelmed'],
    summary: 'Stress hormones can make blood sugar rise or fall unpredictably.',
    text:
      'Diabetes distress (feeling overwhelmed by managing diabetes) is common: 33–50% of people with diabetes have it at some point in an 18-month period. ' +
      'People with diabetes are 2–3 times more likely to have depression. Tell your care team if stress or low mood is getting in the way.',
  },
  {
    id: 'sick-days',
    title: 'Managing sick days',
    organisation: ORG.cdc,
    url: URL.cdcSick,
    keywords: ['sick', 'illness', 'flu', 'fever', 'vomiting', 'ketones', 'fluids', 'water', 'cold'],
    summary:
      'When you are sick, keep taking your insulin and diabetes pills as usual, check your blood sugar every 4 hours, drink plenty of water and check your urine for ketones.',
    text:
      'If you can’t eat normally, take about 50 grams of carbohydrate every 4 hours (for example 1½ cups of unsweetened applesauce or juice). Call your doctor right away if you have ketones. ' +
      'Go to the emergency room if you have trouble breathing, ketones in your urine, can’t keep liquids down for more than 4 hours or food for more than 24 hours, lose 5 pounds or more, have blood sugar below 60 mg/dl, vomiting or severe diarrhea for more than 6 hours, or a temperature over 101°F (38.3°C) for 24 hours.',
  },
  {
    id: 'sick-days-ada',
    title: 'Planning for sick days',
    organisation: ORG.ada,
    url: URL.adaSick,
    keywords: ['sick', 'illness', 'vomiting', 'diarrhea', 'fever', 'ketones', 'call doctor'],
    summary: 'When you are sick, test for ketones every 4–6 hours; if you can’t keep water down, take small sips about every 15 minutes.',
    text:
      'Call your doctor if you vomit or have diarrhea more than 3 times in 24 hours, or have a fever over 101°F (38.3°C) for 24 hours. ' +
      'Signs of DKA include trouble breathing, fruity-smelling breath, nausea or vomiting, and confusion.',
  },
  {
    id: 'alcohol',
    title: 'Alcohol and diabetes',
    organisation: ORG.ada,
    url: URL.adaAlcohol,
    keywords: ['alcohol', 'drink', 'beer', 'wine', 'spirits', 'low', 'night'],
    summary:
      'If you drink, limit it to 1 drink a day for women and 2 for men, and eat while drinking: alcohol can cause lows hours later.',
    text:
      'One drink is 5 ounces of wine, 12 ounces of beer or 1.5 ounces of spirits. ' +
      'Delayed lows are more likely after exercise and for people taking insulin or sulfonylurea pills; a sugary drink will not reliably prevent them. ' +
      'The signs of a low can look like being drunk, so wear a medical ID and check your blood glucose. More than 3 drinks a day can raise blood glucose and A1C.',
  },

  // ---------- Monitoring and patterns ----------
  {
    id: 'monitoring',
    title: 'Monitoring your blood sugar and keeping a log',
    organisation: ORG.cdc,
    url: URL.cdcMonitoring,
    keywords: ['monitor', 'check', 'log', 'record', 'track', 'patterns', 'share', 'how often'],
    summary:
      'Checking your blood sugar shows patterns that help you and your care team make decisions; your doctor will tell you how often to check.',
    text:
      'Record each result and note anything that might have affected it, and share your log with your care team. ' +
      'Many meters and apps save results so you can share them. Have your A1C checked at least twice a year.',
  },
  {
    id: 'morning-highs',
    title: 'High morning blood glucose: dawn phenomenon and Somogyi effect',
    organisation: ORG.ada,
    url: URL.adaMorning,
    keywords: ['morning', 'fasting', 'dawn', 'phenomenon', 'somogyi', 'wake', 'high', 'overnight'],
    summary:
      'High morning readings are often caused by the dawn phenomenon: overnight hormones make the liver release glucose, usually between about 3 and 8 a.m.; it affects about half of people with diabetes.',
    text:
      'Other causes are insulin wearing off overnight and, much less often, the Somogyi effect: a rebound high after a low during the night. ' +
      'To find the cause, check at bedtime, during the night and when you wake up (or use a CGM) and share the results with your doctor. ' +
      'Do not simply increase long-acting insulin on your own; work out the right change with your doctor.',
  },

  // ---------- Background ----------
  {
    id: 'who-diabetes',
    title: 'Diabetes around the world',
    organisation: ORG.who,
    url: URL.who,
    keywords: ['world', 'global', 'how many', 'statistics', 'prevention', 'type 2', 'tobacco', 'what is diabetes'],
    summary:
      'About 830 million people had diabetes in 2022 (14% of adults), up from 200 million in 1990; type 2 diabetes makes up more than 95% of cases.',
    text:
      'Type 2 diabetes can often be prevented or delayed by keeping a healthy body weight, being active for at least 150 minutes a week, eating a healthy diet that avoids sugar and saturated fat, and not using tobacco.',
  },
];

module.exports = { entries, CHECKED, ORG };
