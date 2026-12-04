import { readFileSync, writeFileSync } from 'node:fs';

const input = readFileSync(process.argv[2] ?? '/usr/share/unicode/emoji/emoji-test.txt', 'utf8');
const flagPolicy = JSON.parse(readFileSync(new URL('./travel-flag-exclusions.json', import.meta.url), 'utf8'));
const travelFlagExclusions = new Set(flagPolicy.countryCodes);
const organizationFlags = new Set(['flag: European Union', 'flag: United Nations']);
const version = input.match(/^# Version: ([\d.]+)/m)?.[1];
if (!version) throw new Error('Unicode emoji-test.txt is required.');

let subgroup;
const entries = [];
for (const line of input.split('\n')) {
  if (line.startsWith('# subgroup: ')) subgroup = line.slice(12);
  const match = line.match(/^([0-9A-F ]+)\s*; fully-qualified\s*# (\S+) E[\d.]+ (.+)$/);
  if (!match) continue;
  const [, points, emoji, name] = match;
  if (points.trim().split(/\s+/).some(point => /^1F3F[B-F]$/.test(point))) continue;
  entries.push({ emoji, name, subgroup });
}

const names = new Set(entries.map(entry => entry.name));
const symbols = new Set(entries.map(entry => entry.emoji));
const nonHumanFaces = new Set(['smiling face with horns', 'angry face with horns', 'skull', 'skull and crossbones']);
const mobilityPersonNames = new Set([
  'person with white cane',
  'person in motorized wheelchair',
  'person in manual wheelchair',
]);
const rightsMarks = new Set(['copyright', 'registered', 'trade mark']);
const neutralCouples = new Set(['people holding hands', 'kiss', 'couple with heart']);
const isNeutralFamily = name => name.startsWith('family: adult,');
const horror = new Set(['drop of blood', 'zombie', 'man zombie', 'woman zombie', 'anatomical heart', 'lungs']);
const relatedBugs = /\b(?:snail|scorpion|centipede|millipede|caterpillar|insect|butterfly|moth|spider|worm|larva|cockroach|beetle|mosquito|fly|ant|honeybee|ladybug|locust|wasp|dragonfly|flea|tick)\b/i;
const hasNeutralForm = ({ emoji, name, subgroup }) => {
  if (!['person', 'person-gesture', 'person-role', 'person-fantasy', 'person-activity', 'person-sport', 'person-resting'].includes(subgroup)) return false;
  const neutralSymbol = emoji.replace(/\u200d[♀♂]\ufe0f?/gu, '');
  if (neutralSymbol !== emoji && symbols.has(neutralSymbol)) return true;
  const match = name.match(/^(?:man|woman) (.+)$/);
  return Boolean(match && (names.has(match[1]) || names.has('person ' + match[1])));
};
// Keep close variants together while separating distinct Unicode subgroups.
function drawCategory(subgroup, name) {
  if (subgroup === 'face-costume' || subgroup === 'cat-face' || subgroup === 'monkey-face' || nonHumanFaces.has(name)) return 'non-human-face';
  if (subgroup.startsWith('face-')) return 'face';
  if (isNeutralFamily(name)) return 'family';
  if (subgroup.startsWith('hand-') || subgroup === 'hands') return 'hand';
  if (subgroup === 'subdivision-flag') return 'country-flag';
  return subgroup;
}

function flagCode(emoji) {
  const regionalIndicatorA = 0x1f1e6;
  return [...emoji].map(symbol => String.fromCharCode(65 + symbol.codePointAt(0) - regionalIndicatorA)).join('');
}

function drawTag(emoji, subgroup, name) {
  // Keep retired entries recognizable in browser history.
  if (mobilityPersonNames.has(name.replace(/ facing right$/, ''))) return 'retired';
  if (name === 'kaaba' || organizationFlags.has(name)) return 'retired';
  if (subgroup === 'country-flag' && travelFlagExclusions.has(flagCode(emoji))) return 'retired';
  if (subgroup === 'religion' || subgroup === 'gender' || rightsMarks.has(name) || name === 'transgender flag') return 'retired';
  if (subgroup === 'family' && !neutralCouples.has(name) && !isNeutralFamily(name)) return 'retired';
  if (subgroup === 'person-symbol' && name === 'family') return 'retired';
  if (subgroup === 'animal-bug' || relatedBugs.test(name)) return 'bugs';
  return horror.has(name) ? 'horror' : '';
}

const catalog = entries.filter(entry => !hasNeutralForm(entry)).map(({ emoji, name, subgroup }) => {
  const tag = drawTag(emoji, subgroup, name);
  return [emoji, drawCategory(subgroup, name), ...(tag ? [tag] : [])];
});
if (catalog.length < 1000 || !catalog.some(([, , tag]) => tag === 'bugs')) throw new Error('Unexpected emoji catalog.');
const source = '// Generated from Unicode emoji-test.txt ' + version + '. See THIRD-PARTY.md.\n';
writeFileSync(new URL('../dist/emoji.mjs', import.meta.url), source + 'export const emojiVersion = ' + JSON.stringify(version) + ';\nexport const emojiRows = [\n' + catalog.map(row => '  ' + JSON.stringify(row)).join(',\n') + '\n];\n');
console.log(catalog.length + ' emoji from Unicode Emoji ' + version);
