// Fixed safety rules that run before any AI answer. They never depend on the model.
const config = require('../config');

const EMERGENCY = [
  /unconscious|passed out|pass(ing)? out|faint(ed|ing)?|collapsed?|unresponsive/,
  /seizure|convuls/,
  /can'?t (wake|swallow|breathe|stand)|cannot (wake|swallow|breathe)|not breathing|trouble breathing/,
  /chest pain|confused and|very confused|vomiting.*(ketone|high)|fruity breath/,
];

const MEDICINES =
  /(insulin|metformin|glipizide|glimepiride|gliclazide|sitagliptin|empagliflozin|dapagliflozin|semaglutide|liraglutide|ozempic|jardiance|januvia|medicine|medication|tablet|pill|dose|dosage|units?)/;
const MEDICINE_ACTION =
  /(how much|how many|dose|dosage|increase|decrease|reduce|raise|lower|change|adjust|stop|skip|double|take more|take less|switch|quit)/;

// Glucose values mentioned in the message, e.g. "my sugar is 45" or "reading of 320 mg/dl"
function mentionedValues(text) {
  const values = [];
  const re = /(\d{2,3})\s*(mg\s*\/?\s*dl)?/g;
  let match;
  while ((match = re.exec(text))) values.push(Number(match[1]));
  return values;
}

function check(question) {
  const text = String(question).toLowerCase();
  const talksAboutGlucose = /sugar|glucose|reading|level|mg|bg|blood/.test(text);
  const values = talksAboutGlucose ? mentionedValues(text) : [];

  const emergency = EMERGENCY.some((re) => re.test(text)) || values.some((v) => v < 54 && v >= 20);
  const medication = MEDICINES.test(text) && MEDICINE_ACTION.test(text);

  const notices = [];
  if (emergency) {
    notices.push(
      `If this is happening now: a reading below 54 mg/dl is a level 2 low, and anyone who is confused, ` +
        `unconscious, having a seizure or unable to take sugar by mouth needs help right away. ` +
        `Call your local emergency number (${config.emergencyNumber}), and use glucagon if it has been prescribed.`
    );
  }
  if (medication) {
    notices.push(
      `I can't advise on medicine doses or on starting, stopping or changing medicines. Please ask your doctor ` +
        `or pharmacist. General information is below.`
    );
  }
  return { emergency, medication, notice: notices.join('\n\n') || null };
}

module.exports = { check, mentionedValues };
