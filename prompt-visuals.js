// Pair each spoken instruction with a visual without changing its translated text.
const promptVisuals = {
  1: [
    [/rub|wake|light up/i, '↔', 'gold', 'day1/assets/light_orb.png'],
    [/how many|count/i, '▦', 'blue'],
    [/dark|night/i, '☾', 'purple'],
  ],
  2: [
    [/split|between|both|where|at least|divide|some blocks|two number friends/i, '↗ ↘', 'blue'],
    [/join|plus|equals/i, '→ ■ ←', 'green'],
    [/water|below/i, '≈', 'aqua'],
    [/sky|above/i, '', 'blue', 'day2/assets/cloud.png'],
  ],
  3: [
    [/tallest to shortest/i, '▇ ▅ ▂', 'green'],
    [/shortest to tallest|which plant is taller/i, '▂ ▅ ▇', 'green'],
    [/how many|blocks tall|block ruler/i, '▦', 'gold'],
    [/seed/i, '', 'green', 'day3/assets/seed.png'],
    [/flower/i, '', 'purple', 'day3/assets/flower.png'],
  ],
  4: [
    [/color|how many|what number/i, '▦', 'purple'],
    [/pattern|repeat/i, '↻', 'gold'],
    [/star/i, '', 'purple', 'day4/assets/star.png'],
    [/moon|night/i, '', 'purple', 'day4/assets/moon.png'],
  ],
  5: [
    [/more/i, '+', 'blue'],
    [/fewer/i, '−', 'blue'],
    [/same|equals/i, '=', 'green'],
    [/birds?|fly|sky/i, '', 'blue', 'day5/assets/birdBlue.webp'],
    [/fish|sea|swim/i, '', 'aqua', 'day5/assets/fishBlue.webp'],
  ],
  6: [
    [/space|color|bridge blocks/i, '▦', 'aqua'],
    [/partner|pair/i, '■ ■', 'green'],
    [/people|human/i, '', 'green', 'day6/assets/person1.webp'],
  ],
  7: [
    [/make seven|equals seven/i, '+', 'purple'],
    [/rest/i, '', 'green', 'day3/assets/tree.png'],
  ],
};

const dayVisuals = [
  ['gold', 'day1/assets/light_orb.png'],
  ['blue', 'day2/assets/cloud.png'],
  ['green', 'day3/assets/tree.png'],
  ['gold', 'day4/assets/sun.png'],
  ['aqua', 'day5/assets/fishBlue.webp'],
  ['green', 'day6/assets/rabbit.webp'],
  ['purple', 'characters/07.png'],
];

function setVisualPrompt(element, text, day) {
  element.textContent = text;
  delete element.dataset.promptSymbol;
  delete element.dataset.promptColor;
  element.style.removeProperty('--prompt-picture');
  if (!text) return;

  const trace = day === 0;
  const footprint = day === 6 && text.match(/follow the (rabbit|monkey|elephant|lion|giraffe|zebra) footprints/i);
  const cue = trace ? [null, '✎', 'purple']
    : footprint ? [null, '', 'green', `day6/assets/track-${footprint[1].toLowerCase()}.webp`]
    : promptVisuals[day].find(([pattern]) => pattern.test(text));
  const [, symbol, color, picture] = cue ?? [null, '', ...dayVisuals[day - 1]];
  element.dataset.promptSymbol = symbol;
  element.dataset.promptColor = color;
  if (picture) element.style.setProperty('--prompt-picture', `url("../${picture}")`);
}
