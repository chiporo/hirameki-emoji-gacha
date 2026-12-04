import { emojiRows } from './emoji.mjs';
import { emojiExclusions, exclusions, fields, modes } from './options.mjs';

export const storageKey = 'hirameki-emoji-v1';
export const historyLimit = 20;
const emojiKey = emoji => emoji.replace(/[\uFE0E\uFE0F]/gu, '');
const catalog = new Map(emojiRows.map(([emoji, category, tag]) => [emojiKey(emoji), { emoji, category, tag }]));
const fieldEntries = Object.entries(fields);
const medicalMarkEmoji = new Set(['🚑', '🏥', '⛑️', '🧑‍⚕️', '⚕️'].map(emojiKey));

const previousMoods = new Map([
  ['不条理', 'シュール'],
  ['夢幻的', '幻想的'],
]);
const previousGenres = new Map([
  ['コメディ', { mood: 'コミカル' }],
  ['ダークファンタジー', { genre: 'ファンタジー', mood: 'ダーク' }],
  ['シュール', { mood: 'シュール' }],
]);

export function defaultSettings() {
  return {
    count: 1,
    skipAnimation: false,
    includeCharacters: false,
    rules: Object.fromEntries(fieldEntries.map(([key]) => [key, { mode: 'none', value: '' }])),
    excluded: Object.fromEntries([...Object.keys(exclusions), ...Object.keys(emojiExclusions)].map(key => [key, false])),
  };
}

export function allowedOptions(key, excluded) {
  return fields[key].options.filter(({ value }) => !Object.entries(exclusions).some(
    ([type, rule]) => excluded[type] && rule.conflicts?.[key]?.includes(value)
  ));
}

export function allowsCharacterDraw(key, value, includeCharacters) {
  return !includeCharacters || key !== 'framing' || !['背景主体', 'ディテールの接写'].includes(value);
}

function allowsEmoji({ category, tag }, excluded) {
  const categoryExcluded = Object.hasOwn(emojiExclusions, category) && excluded[category];
  return tag !== 'retired' && !excluded[tag] && !categoryExcluded;
}

export function allowedEmoji(excluded) {
  return [...catalog.values()].filter(entry => allowsEmoji(entry, excluded)).map(({ emoji }) => emoji);
}

export function emojiCategory(emoji) {
  return catalog.get(emojiKey(emoji))?.category;
}

export function permitted(result, excluded) {
  return Boolean(result) && result.emoji.every(emoji => {
    const entry = catalog.get(emojiKey(emoji));
    return entry && allowsEmoji(entry, excluded);
  }) && fieldEntries.every(([key]) => !result.values[key] ||
    allowedOptions(key, excluded).some(({ value }) => value === result.values[key]));
}

function cleanResult(raw) {
  if (typeof raw?.id !== 'string' || !Array.isArray(raw.emoji) || raw.emoji.length < 1 || raw.emoji.length > 3) return null;
  const emoji = raw.emoji.map(value => typeof value === 'string' && catalog.get(emojiKey(value))?.emoji);
  if (emoji.some(value => !value) || new Set(emoji).size !== emoji.length) return null;
  const legacyGenre = previousGenres.get(raw.values?.genre);
  const storedValues = { ...raw.values, mood: previousMoods.get(raw.values?.mood) ?? raw.values?.mood };
  const storedModes = { ...raw.modes };
  if (legacyGenre) {
    storedValues.genre = legacyGenre.genre;
    if (!fields.mood.options.some(option => option.value === storedValues.mood)) {
      storedValues.mood = legacyGenre.mood;
      storedModes.mood = storedModes.genre;
    }
  }
  const values = {};
  const resultModes = {};
  for (const [key, field] of fieldEntries) {
    if (field.options.some(option => option.value === storedValues[key])) {
      values[key] = storedValues[key];
      resultModes[key] = storedModes[key] === 'random' ? 'random' : 'fixed';
    }
  }
  return { id: raw.id, emoji, values, modes: resultModes, time: Number.isFinite(raw.time) && Math.abs(raw.time) <= 8.64e15 ? raw.time : 0 };
}

function migrateRules(source) {
  const rules = { ...source };
  const previousMood = previousMoods.get(rules.mood?.value);
  if (previousMood) rules.mood = { ...rules.mood, value: previousMood };

  const legacyGenre = previousGenres.get(rules.genre?.value);
  if (!legacyGenre) return rules;

  const wasFixed = rules.genre.mode === 'fixed';
  rules.genre = legacyGenre.genre
    ? { ...rules.genre, value: legacyGenre.genre }
    : { ...rules.genre, mode: wasFixed ? 'none' : rules.genre.mode, value: '' };
  if (wasFixed && rules.mood?.mode !== 'fixed' && rules.mood?.mode !== 'random') {
    rules.mood = { mode: 'fixed', value: legacyGenre.mood };
  }
  return rules;
}

export function readState(raw) {
  let saved;
  try { saved = JSON.parse(raw); } catch { saved = null; }
  const settings = defaultSettings();
  if ([1, 2, 3].includes(saved?.settings?.count)) settings.count = saved.settings.count;
  settings.skipAnimation = saved?.settings?.skipAnimation === true;
  settings.includeCharacters = saved?.settings?.includeCharacters === true;
  for (const key of Object.keys(settings.excluded)) settings.excluded[key] = saved?.settings?.excluded?.[key] === true;
  const savedRules = migrateRules(saved?.settings?.rules);
  for (const [key, field] of fieldEntries) {
    const stored = savedRules[key];
    if (!Object.hasOwn(modes, stored?.mode)) continue;
    const value = field.options.some(option => option.value === stored.value) ? stored.value : '';
    const options = allowedOptions(key, settings.excluded).map(option => option.value);
    const mode = stored.mode === 'fixed' && !options.includes(value) ? 'none' : stored.mode;
    const rule = { mode, value };
    if (mode === 'random' && options.includes(stored.lockedValue)) rule.lockedValue = stored.lockedValue;
    settings.rules[key] = rule;
  }
  const list = value => Array.isArray(value) ? value.map(cleanResult).filter(Boolean) : [];
  const history = list(saved?.history).slice(0, historyLimit);
  const favorites = list(saved?.favorites);
  const current = cleanResult(saved?.current);
  return { settings, history, favorites, current: permitted(current, settings.excluded) ? current : null };
}

function pick(values, avoid = new Set(), random = Math.random) {
  const preferred = values.filter(value => !avoid.has(value));
  const pool = preferred.length ? preferred : values;
  return pool[Math.floor(random() * pool.length)];
}

export function drawEmoji(pool, count, recent = [], random = Math.random) {
  const result = [];
  const avoid = new Set(recent);
  let remaining = pool;
  while (result.length < count && remaining.length) {
    const chosen = pick(remaining, avoid, random);
    const category = emojiCategory(chosen) ?? chosen;
    result.push(chosen);
    remaining = remaining.filter(emoji => (emojiCategory(emoji) ?? emoji) !== category);
  }
  return result;
}

export function updateValues(settings, current, reroll = null, random = Math.random) {
  const values = {};
  const resultModes = {};
  for (const [key] of fieldEntries) {
    const { mode, value, lockedValue } = settings.rules[key];
    const options = allowedOptions(key, settings.excluded).map(option => option.value);
    const previous = current?.values[key];
    if (mode === 'fixed' && options.includes(value)) values[key] = value;
    if (mode === 'random' && options.length) {
      const keep = reroll !== 'all' && reroll !== key && current?.modes[key] === 'random' && options.includes(previous);
      const canUseLock = options.includes(lockedValue) && allowsCharacterDraw(key, lockedValue, settings.includeCharacters);
      if (canUseLock) values[key] = lockedValue;
      else if (keep) values[key] = previous;
      else if (reroll === 'all' || reroll === key) {
        const pool = options.filter(option => allowsCharacterDraw(key, option, settings.includeCharacters));
        values[key] = pick(pool, new Set([previous]), random);
      }
    }
    if (values[key]) resultModes[key] = mode;
  }
  return { values, modes: resultModes };
}

function characterGuidance(framing) {
  const cast = framing === 'POV（一人称視点）'
    ? '複数人を指定している場合は、第三者の視点から全員を描くか、指定人物の一人の視点からほかの指定人物全員を描いてください。指定人物が視点主になる場合も、手元や相手の視線・しぐさなどを通じて、その人物の存在と関係性が伝わるようにしてください。'
    : '複数人を指定している場合は、全員を描いてください。';
  return [
    'この作品には、この会話であらかじめ指定したメインの登場人物を必ず登場させてください。' + cast,
    'これまでに共有した設定や参考画像を優先し、顔立ち・髪型・瞳・体格など、人物を識別するうえで大切な特徴と、人物同士の関係性を維持してください。',
    '衣装や持ち物などに明確な固定指定がある場合は、その指定を優先してください。指定がなければ、人物の個性や識別しやすさを保ちながら、お題の絵文字や創作条件を衣装・小物・背景・構図・ポーズ・場面づくりに自然に反映してください。',
  ].join('\n');
}

export function promptFor(result, excluded, includeCharacters = false) {
  if (!permitted(result, excluded)) return '';
  const header = ['お題：' + result.emoji.join(' ')];
  for (const [key, field] of fieldEntries) {
    if (result.values[key]) header.push(field.label + '：' + result.values[key]);
  }
  const concept = result.emoji.length > 1
    ? 'お題の絵文字を自由に組み合わせ、それぞれから得た発想をひとつのまとまりのある作品にしてください。'
    : 'お題の絵文字から自由に発想を広げ、独創的な作品を生成してください。';
  const freedom = includeCharacters ? '' : '場面や登場人物の有無は自由です。';
  const guidance = '絵文字の見た目・意味・象徴・感情や、そこから連想される出来事や物語を手がかりに、新しい場面を考えてください。' + freedom;
  const integration = '絵文字そのものを画面に描く必要はありません。連想した状況や空気感に反映しても構いません。絵文字の形をそのまま貼り付けたり、飾りとして機械的に並べたりするだけの表現は避けてください。';
  const original = includeCharacters
    ? '指定された登場人物以外の実在のキャラクターや、明示的に指定されていないブランドロゴは追加しないでください。'
    : '明示的に指定されていない実在のキャラクターやブランドロゴは追加しないでください。';
  const optionGuidance = fieldEntries.map(([key, { options }]) =>
    options.find(option => option.value === result.values[key])?.guidance
  );
  const medical = result.emoji.some(emoji => medicalMarkEmoji.has(emojiKey(emoji)))
    ? '赤十字、赤新月、レッドクリスタルの標章は描かないでください。医療マークを描く場合は、色や形が異なる架空の医療マークを使ってください。'
    : '';
  const limits = Object.entries(exclusions).filter(([key]) => excluded[key]).map(([, rule]) => rule.guidance);
  const body = [concept, guidance, integration, original, ...optionGuidance, medical].filter(Boolean).join('\n');
  const instructions = [includeCharacters && characterGuidance(result.values.framing), body, limits.join('\n')].filter(Boolean);
  return header.join('\n') + '\n\n' + instructions.join(includeCharacters ? '\n' : '\n\n');
}
