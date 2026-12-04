import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emojiRows, emojiVersion } from '../dist/emoji.mjs';
import { exclusions, fields } from '../dist/options.mjs';
import { allowedEmoji, allowedOptions, defaultSettings, drawEmoji, emojiCategory, permitted, promptFor, readState, updateValues } from '../dist/engine.mjs';

const result = (emoji, values = {}, modes = {}) => ({ id: 'stored', emoji, values, modes, time: 0 });
const fixtures = defaultSettings();
const sample = ['🍓', '🌙', '🎨'];

test('1–3 draws avoid both recent and same-draw matches and handle exhausted pools', () => {
  for (const count of [1, 2, 3]) {
    const items = drawEmoji(sample, count, ['🍓'], () => 0);
    assert.equal(items.length, count);
    assert.equal(new Set(items).size, count);
    assert.equal(items[0], '🌙');
  }
  assert.deepEqual(drawEmoji(['🍓'], 3, sample), ['🍓']);
  assert.deepEqual(drawEmoji([], 3), []);
});

test('standard Unicode data retains distinct people and normalizes redundant variations', () => {
  const emoji = allowedEmoji(fixtures.excluded);
  for (const symbol of ['🏊', '👋', '🤴', '👸', '🎅', '🤶', '👰', '🤵', '🧑‍⚕️', '🇯🇵', '🏏']) assert(emoji.includes(symbol), symbol);
  for (const symbol of ['🏊‍♂️', '🏊‍♀️', '👋🏻', '👨‍⚕️', '👩‍⚕️']) assert(!emoji.includes(symbol), symbol);
  assert.match(emojiVersion, /^\d+\.\d+$/);
  assert(emoji.length > 1000);
});

test('all tagged bugs are excluded from the same pool used by preview and final draw', () => {
  const off = allowedEmoji(fixtures.excluded);
  const on = allowedEmoji({ ...fixtures.excluded, bugs: true });
  const bugs = emojiRows.filter(([, , tag]) => tag === 'bugs').map(([symbol]) => symbol);
  for (const symbol of ['🐌', '🐛', '🦋', '🪳', '🕷️', '🕸️', '🦂', '🪱', '🪰', '🦟']) assert(bugs.includes(symbol), symbol);
  for (const symbol of bugs) assert(off.includes(symbol) && !on.includes(symbol), symbol);
  assert(on.includes('🏏'));
  for (let index = 0; index < 100; index++) {
    const items = drawEmoji(on, 3, sample);
    assert(permitted(result(items), { bugs: true }));
  }
});

test('saved bug glyphs including variation selector aliases remain in storage while hidden', () => {
  const spider = result(['🌙', '🕷']);
  const settings = { ...fixtures, excluded: { bugs: true } };
  const saved = readState(JSON.stringify({ settings, history: [spider], favorites: [spider], current: spider }));
  assert.equal(saved.current, null);
  for (const list of [saved.history, saved.favorites]) {
    assert.equal(list.length, 1);
    assert(!permitted(list[0], saved.settings.excluded));
    assert.equal(promptFor(list[0], saved.settings.excluded), '');
    assert(permitted(list[0], { bugs: false }));
  }
});

test('person and country-flag filters independently exclude their categories without adding prompt text', () => {
  const base = allowedEmoji(fixtures.excluded);
  const people = { person: true };
  const flags = { 'country-flag': true };
  for (const filter of [people, flags, { ...people, ...flags }]) {
    const pool = allowedEmoji(filter);
    assert.deepEqual(pool, base.filter(emoji => !filter[emojiCategory(emoji)]));
    for (const emoji of ['😀', '🙋', '👋', '🧑‍🍳', '🏁', '🏳️']) assert(pool.includes(emoji), emoji);
    assert.equal(promptFor(result(sample), filter), promptFor(result(sample), {}));
    assert.deepEqual(allowedOptions('style', filter), allowedOptions('style', {}));
  }
  const previous = result(['🧑', '🇯🇵']);
  const restored = readState(JSON.stringify({
    settings: { excluded: { ...people, ...flags } },
    history: [previous],
    favorites: [previous],
    current: previous,
  }));
  assert.equal(restored.settings.excluded.person, true);
  assert.equal(restored.settings.excluded['country-flag'], true);
  assert.equal(restored.current, null);
  assert.deepEqual(restored.history, [previous]);
  assert.deepEqual(restored.favorites, [previous]);
  assert(permitted(previous, {}));
  assert.equal(readState(null).settings.excluded.person, false);
  assert.equal(readState(null).settings.excluded['country-flag'], false);
});

test('each condition supports all three modes and individual rerolls preserve other conditions', () => {
  const settings = defaultSettings();
  for (const [key, field] of Object.entries(fields)) settings.rules[key] = { mode: 'fixed', value: field.options[0].value };
  const fixed = updateValues(settings, null, 'all', () => 0);
  assert.equal(Object.keys(fixed.values).length, 4);
  assert.deepEqual(updateValues(settings, fixed, 'all', () => .9), fixed);
  for (const key of Object.keys(fields)) settings.rules[key].mode = 'random';
  const first = updateValues(settings, null, 'all', () => 0);
  for (const key of Object.keys(fields)) {
    const next = updateValues(settings, first, key, () => 0);
    assert.notEqual(next.values[key], first.values[key]);
    for (const other of Object.keys(fields).filter(field => field !== key)) assert.equal(next.values[other], first.values[other]);
  }
  assert.deepEqual(updateValues(defaultSettings(), first), { values: {}, modes: {} });
});

test('horror conflicts are excluded while adaptable motifs remain available', () => {
  const excluded = { ...fixtures.excluded, horror: true };
  assert(!allowedOptions('genre', excluded).some(option => option.value === 'ホラー'));
  assert(!allowedOptions('mood', excluded).some(option => option.value === '不気味'));
  assert(!allowedOptions('mood', excluded).some(option => option.value === '不穏'));
  assert(!permitted(result(['🌙'], { mood: '不穏' }), excluded));
  for (const emoji of ['👻', '🎃', '💀', '🧛']) assert(permitted(result([emoji]), excluded));
  for (const emoji of ['🧟', '🩸']) assert(!permitted(result([emoji]), excluded));
  const settings = { ...fixtures, excluded, rules: { genre: { mode: 'fixed', value: 'ホラー' } } };
  assert.equal(readState(JSON.stringify({ settings })).settings.rules.genre.mode, 'none');
});

test('locked random conditions survive subsequent draws and saved settings', () => {
  const settings = defaultSettings();
  settings.rules.style = { mode: 'random', value: '', lockedValue: 'カラー点描' };
  settings.rules.mood.mode = 'random';
  const first = updateValues(settings, null, 'all', () => 0);
  const restored = readState(JSON.stringify({ settings })).settings;
  const next = updateValues(restored, first, 'all', () => 0);
  assert.equal(next.values.style, 'カラー点描');
  assert.equal(next.modes.style, 'random');
  assert.notEqual(next.values.mood, first.values.mood);
  assert.equal(updateValues(restored, next, 'style', () => 0).values.style, 'カラー点描');

  restored.excluded.clusters = true;
  assert.notEqual(updateValues(restored, next, 'all', () => 0).values.style, 'カラー点描');
  const filtered = readState(JSON.stringify({ settings: restored })).settings;
  assert.deepEqual(filtered.rules.style, { mode: 'random', value: '' });

  settings.rules.style.mode = 'none';
  const inactive = readState(JSON.stringify({ settings })).settings;
  assert.deepEqual(inactive.rules.style, { mode: 'none', value: '' });
});

test('prompts omit unspecified fields and include format details and every selected restriction', () => {
  const bare = promptFor(result(['🍓']), {});
  const integration = '絵文字そのものを画面に描く必要はありません。連想した状況や空気感に反映しても構いません。絵文字の形をそのまま貼り付けたり、飾りとして機械的に並べたりするだけの表現は避けてください。';
  assert(bare.includes(integration));
  for (const { label } of Object.values(fields)) assert(!bare.includes(label + '：'));
  const excluded = { bugs: true, horror: true, clusters: true };
  const prompt = promptFor(result(sample, { style: '絵本', mood: '幻想的' }), excluded);
  assert(prompt.startsWith('お題：🍓 🌙 🎨\n表現形式・画風：絵本\n雰囲気：幻想的'));
  assert(prompt.includes('自由に組み合わせ'));
  assert(prompt.includes(integration));
  assert(prompt.includes('絵本の挿絵のように形や色を工夫し、物語の一場面を感じさせる表現にしてください。'));
  for (const option of Object.values(exclusions)) assert(prompt.includes(option.guidance));
});

test('malformed storage starts safely and history remains capped at 20', () => {
  for (const data of ['broken JSON', 'null', '[]', '{"settings":{"rules":{"style":3}},"history":{}}']) {
    assert.deepEqual(readState(data), { settings: defaultSettings(), history: [], favorites: [], current: null });
  }
  const history = [result(['unknown glyph']), result(['🍓', '🍓']), ...Array.from({ length: 28 }, (_, index) => ({ ...result(['🌙']), id: String(index) }))];
  const loaded = readState(JSON.stringify({ history, favorites: false, current: result(['unknown glyph']) }));
  assert.equal(loaded.history.length, 20);
  assert.equal(loaded.history[0].id, '0');
  assert.equal(loaded.current, null);
});

test('multi-emoji draws cap each fine-grained category at one, including country and regional flags', () => {
  assert.equal(emojiCategory('🇯🇵'), emojiCategory('🇫🇷'));
  assert.equal(emojiCategory('🇯🇵'), emojiCategory('🏴\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}'));
  assert.notEqual(emojiCategory('😄'), emojiCategory('💢'));
  assert.notEqual(emojiCategory('👋'), emojiCategory('🧑‍⚕️'));
  assert.deepEqual(drawEmoji(['🇯🇵', '🇫🇷', '😄', '💢'], 3, [], () => 0), ['🇯🇵', '😄', '💢']);
  assert.deepEqual(drawEmoji(['🇯🇵', '🇫🇷'], 3, [], () => 0), ['🇯🇵']);
  assert.deepEqual(drawEmoji(['👋', '✌️', '🧑‍⚕️'], 3, [], () => 0), ['👋', '🧑‍⚕️']);
  const pool = allowedEmoji(fixtures.excluded);
  assert(pool.every(emoji => emojiCategory(emoji)));
  for (let index = 0; index < 200; index++) {
    const draw = drawEmoji(pool, 3, []);
    assert.equal(new Set(draw.map(emojiCategory)).size, 3);
  }
});

test('legacy fixed settings and saved draws migrate to the current terms', () => {
  const rules = { genre: { mode: 'fixed', value: 'コメディ' } };
  const legacy = result(['🇯🇵', '🇫🇷'], { genre: 'ダークファンタジー' }, { genre: 'random' });
  const migrated = readState(JSON.stringify({ settings: { rules }, history: [legacy], favorites: [legacy], current: legacy }));
  assert.equal(migrated.settings.rules.genre.mode, 'none');
  assert.deepEqual(migrated.settings.rules.mood, { mode: 'fixed', value: 'コミカル' });
  assert.deepEqual(migrated.current.emoji, legacy.emoji);
  assert.deepEqual(migrated.current.values, { genre: 'ファンタジー', mood: 'ダーク' });
  assert.deepEqual(migrated.current.modes, { genre: 'random', mood: 'random' });
  assert.deepEqual(migrated.favorites[0], migrated.history[0]);

  const saved = [result(['🌙'], { genre: 'シュール' }), result(['🎨'], { mood: '不条理' }),
    result(['🍓'], { genre: 'コメディ', mood: '夢幻的' })];
  const existingMood = { ...rules, mood: { mode: 'fixed', value: '夢幻的' } };
  const loaded = readState(JSON.stringify({ settings: { rules: existingMood }, history: saved }));
  assert.deepEqual(loaded.settings.rules.mood, { mode: 'fixed', value: '幻想的' });
  assert.deepEqual(loaded.history.map(entry => entry.values), [{ mood: 'シュール' }, { mood: 'シュール' }, { mood: '幻想的' }]);
});

test('current options consolidate overlapping terms and prompt openings use the same reference to the emoji', () => {
  const genres = fields.genre.options.map(({ value }) => value);
  const moods = fields.mood.options.map(({ value }) => value);
  for (const value of ['コメディ', 'ダークファンタジー', 'シュール']) assert(!genres.includes(value));
  for (const value of ['不条理', '夢幻的']) assert(!moods.includes(value));
  for (const value of ['コミカル', 'ダーク', 'シュール', '幻想的']) assert(moods.includes(value));
  for (const emoji of [['🌙'], ['🌙', '🎨'], ['🌙', '🎨', '🍓']]) {
    assert(promptFor(result(emoji), {}).split('\n\n')[1].startsWith('お題の絵文字'));
  }
  assert(promptFor(result(['🌙', '🎨']), {}).includes('自由に組み合わせ'));
});


test('non-human faces draw separately and retired glyphs stay out of new and visible saved results', () => {
  const pool = new Set(allowedEmoji(fixtures.excluded));
  for (const glyph of ['😈', '👿', '💀', '👻', '🤖', '😺', '🙈']) {
    assert(pool.has(glyph));
    assert.equal(emojiCategory(glyph), 'non-human-face');
  }
  assert.equal(emojiCategory('🤬'), 'face');
  assert.deepEqual(drawEmoji(['😄', '😈', '👻'], 3, [], () => 0), ['😄', '😈']);
  for (const glyph of ['©️', '®️', '™️', '✝️', '☯️', '♀️', '♂️', '⚧️', '🏳️‍⚧️', '👪', '👭', '👫', '👬', '👩‍❤️‍👩', '👨‍👩‍👧']) {
    assert(!pool.has(glyph));
    assert(!permitted(result([glyph]), {}));
  }
  assert.deepEqual([...pool].filter(glyph => emojiCategory(glyph) === 'family'),
    ['🧑‍🤝‍🧑', '💏', '💑', '🧑‍🧑‍🧒', '🧑‍🧑‍🧒‍🧒', '🧑‍🧒', '🧑‍🧒‍🧒']);
  const stored = result(['©', '🌙']);
  const loaded = readState(JSON.stringify({ history: [stored], favorites: [stored], current: stored }));
  assert.equal(loaded.current, null);
  assert.deepEqual(loaded.history[0].emoji, ['©️', '🌙']);
  assert.deepEqual(loaded.favorites[0].emoji, ['©️', '🌙']);
  assert.equal(promptFor(loaded.favorites[0], {}), '');
});

test('illustration styles supply guidance and common prompts leave color optional', () => {
  const expected = ['木版画', '水墨画', 'ガッシュ', '色鉛筆', 'リソグラフ', 'フラット', 'ポップアート', 'ミニマル', 'ステンドグラス'];
  for (const name of ['漫画', '4コマ漫画', 'グラフィックノベル']) {
    assert(!fields.style.options.some(({ value }) => value === name));
  }
  for (const name of expected) {
    const style = fields.style.options.find(({ value }) => value === name);
    assert(style?.guidance);
    const prompt = promptFor(result(['🌙'], { style: name }), {});
    assert(prompt.includes('表現形式・画風：' + name));
    assert(prompt.includes(style.guidance));
  }
  for (const emoji of [['🌙'], ['🌙', '🍓', '🎨']]) {
    const prompt = promptFor(result(emoji), {});
    assert(!prompt.includes('少なくとも一部に色を入れてください。'));
    assert(prompt.includes('明示的に指定されていない実在のキャラクターやブランドロゴは追加しないでください。'));
  }
  assert(promptFor(result(['🌙'], { style: '水墨画' }), {}).includes('淡い藍や朱などを添えても構いません。'));
  const previous = result(['🌙'], { style: '漫画', mood: '静謐' });
  const loaded = readState(JSON.stringify({
    settings: { rules: { style: { mode: 'fixed', value: '漫画' } } }, favorites: [previous],
  }));
  assert.equal(loaded.settings.rules.style.mode, 'none');
  assert.deepEqual(loaded.favorites[0].values, { mood: '静謐' });
});


test('travel and official-emblem flag exclusions use the maintained snapshot', () => {
  const policy = JSON.parse(readFileSync(new URL('../scripts/travel-flag-exclusions.json', import.meta.url), 'utf8'));
  const flagFor = code => String.fromCodePoint(...[...code].map(letter => 0x1f1e6 + letter.charCodeAt(0) - 65));
  const excludedFlags = new Set([...policy.countryCodes, 'EU', 'UN'].map(flagFor));
  const retiredFlags = emojiRows.filter(([, category, tag]) => category === 'country-flag' && tag === 'retired').map(([emoji]) => emoji);
  assert.deepEqual(new Set(retiredFlags), excludedFlags);
  const pool = new Set(allowedEmoji({}));
  for (const emoji of [...excludedFlags, '🕋']) {
    assert(!pool.has(emoji));
    assert(!permitted(result([emoji]), {}));
  }
  for (const emoji of ['🇯🇵', '🇹🇭', '🇽🇰', '⛪', '🕌', '🛕', '🕍', '⛩️']) assert(pool.has(emoji));
});

test('medical-mark emoji add a fictional-mark instruction once, including saved results', () => {
  const phrase = '赤十字、赤新月、レッドクリスタルの標章は描かないでください。';
  const fictional = '色や形が異なる架空の医療マークを使ってください。';
  for (const emoji of ['🚑', '🏥', '⛑️', '⛑', '🧑‍⚕️', '🧑‍⚕', '⚕️', '⚕']) {
    const prompt = promptFor(result([emoji]), {});
    assert(prompt.includes(phrase), emoji);
    assert(prompt.includes(fictional), emoji);
  }
  const bandage = promptFor(result(['🩹']), {});
  assert(bandage.startsWith('お題：🩹'));
  assert(!bandage.includes(phrase));
  assert(!bandage.includes(fictional));
  const multiple = result(['🚑', '🧑‍⚕️', '⚕️'], { style: '水墨画' });
  const restored = readState(JSON.stringify({ history: [multiple] })).history[0];
  const prompt = promptFor(restored, { bugs: true });
  assert.equal(prompt.split(phrase).length, 2);
  assert(prompt.includes('淡い藍や朱'));
  assert(prompt.includes(exclusions.bugs.guidance));
  assert(!promptFor(result(['🌙', '🖊️']), {}).includes(phrase));
});


test('white-cane and wheelchair person emoji are excluded in both orientations', () => {
  const pool = new Set(allowedEmoji({}));
  for (const person of ['🧑‍🦯', '🧑‍🦼', '🧑‍🦽']) {
    for (const emoji of [person, person + '‍➡️']) {
      assert(!pool.has(emoji));
      assert(!permitted(result([emoji]), {}));
    }
  }
  for (const emoji of ['🦯', '🦼', '🦽', '🦻', '🧏', '🦮', '🐕‍🦺', '♿']) assert(pool.has(emoji));
  const saved = result(['🧑‍🦽', '🌙']);
  const restored = readState(JSON.stringify({ history: [saved], favorites: [saved], current: saved }));
  assert.deepEqual(restored.history[0].emoji, saved.emoji);
  assert.deepEqual(restored.favorites[0].emoji, saved.emoji);
  assert.equal(restored.current, null);
});


test('conditions with and without guidance can be drawn and fixed', () => {
  const additions = {
    genre: ['ゴシック', 'シュルレアリスム', 'シンセウェーブ', '西部劇', 'サーカス', '怪盗・スパイ', '民俗・伝承'],
    style: ['アルコールマーカー画', 'カラーボールペン画', 'クレヨン画', 'パステル画',
      'アール・ヌーヴォー', 'ジオメトリック', 'ステッカー風', 'シルクスクリーン',
      '90年代セルアニメ風', 'ローポリ3D', 'ドゥードゥル', 'カラースクラッチアート',
      'クロスステッチ風', 'クレイアート', 'カラー点描', 'ストリートアート', 'グリッチアート',
      '七宝焼き風', 'ろうけつ染め風', 'タイルモザイク', 'フェルトアップリケ', 'マーブリング', 'モード系',
      '図鑑・標本画', 'コミックの1コマ', 'フィルム写真風'],
    framing: ['アイソメトリック', '鏡越し', '対称構図', 'ディテールの接写', 'フレームインフレーム'],
    mood: ['ネオン照明', '孤独', '祝祭的', '不穏', '浮遊感'],
  };
  assert.deepEqual(Object.values(fields).map(({ options }) => options.length), [26, 47, 20, 22]);
  const withoutGuidance = new Set(['西部劇', 'サーカス', '怪盗・スパイ', 'アニメイラスト', '祝祭的']);
  additions.style.push('アニメイラスト');
  const [, common] = promptFor(result(['🌙']), {}).split('\n\n');
  for (const [key, names] of Object.entries(additions)) {
    const { label, options } = fields[key];
    const settings = defaultSettings();
    settings.rules[key].mode = 'random';
    for (const name of names) {
      const index = options.findIndex(({ value }) => value === name);
      const option = options[index];
      assert.equal(Boolean(option?.guidance), !withoutGuidance.has(name), name);
      const drawn = updateValues(settings, null, 'all', () => (index + .5) / options.length);
      assert.equal(drawn.values[key], name);
      const prompt = promptFor(result(['🌙'], drawn.values, drawn.modes), {});
      assert.equal(prompt, 'お題：🌙\n' + label + '：' + name + '\n\n' + common + (option.guidance ? '\n' + option.guidance : ''));
      const fixedSettings = { ...settings, rules: { ...settings.rules, [key]: { mode: 'fixed', value: name } } };
      const fixed = updateValues(fixedSettings, null, 'all');
      assert.equal(promptFor(result(['🌙'], fixed.values, fixed.modes), {}), prompt);
    }
  }
  const selections = { genre: 'ゴシック', style: 'モード系', framing: 'アイソメトリック', mood: 'ネオン照明' };
  const combined = promptFor(result(['🌙'], selections), {}).split('\n');
  const guidance = Object.entries(selections).map(([key, value]) => fields[key].options.find(option => option.value === value).guidance);
  assert.deepEqual(combined.slice(-guidance.length), guidance);
  assert(!fields.genre.options.some(({ value }) => value === 'ゴシック建築'));
});

test('cluster exclusion removes color pointillism from fixed and random choices and hides matching history', () => {
  const settings = defaultSettings();
  const style = 'カラー点描';
  const options = allowedOptions('style', {});
  const position = options.findIndex(({ value }) => value === style);
  assert(position >= 0);
  settings.rules.style = { mode: 'random', value: '' };
  const random = () => (position + 0.5) / options.length;
  assert.equal(updateValues(settings, null, 'all', random).values.style, style);
  settings.excluded.clusters = true;
  assert(!allowedOptions('style', settings.excluded).some(({ value }) => value === style));
  assert.notEqual(updateValues(settings, null, 'all', random).values.style, style);
  settings.rules.style = { mode: 'fixed', value: style };
  assert.equal(updateValues(settings, null, 'all').values.style, undefined);
  const saved = result(['🌙'], { style });
  const restored = readState(JSON.stringify({ settings, current: saved, history: [saved] }));
  assert.equal(restored.settings.rules.style.mode, 'none');
  assert.equal(restored.current, null);
  assert.equal(restored.history[0].values.style, style);
  assert.equal(promptFor(restored.history[0], settings.excluded), '');
  assert(promptFor(restored.history[0], { clusters: false }).includes(style));
});

test('character instructions are opt-in and preserve the original prompt when disabled', () => {
  const draw = result(['🏥', '🌙'], { style: '水彩画' });
  const base = promptFor(draw, {});
  const withCharacters = promptFor(draw, {}, true);
  assert.match(base, /登場人物の有無は自由です/);
  assert.doesNotMatch(withCharacters, /登場人物の有無は自由です/);
  const sections = withCharacters.split('\n\n');
  assert.equal(sections.length, 2);
  assert.equal(sections[0], 'お題：🏥 🌙\n表現形式・画風：水彩画');
  assert.match(sections[1], /^この作品には/);
  assert.equal(withCharacters.split('複数人を指定している場合は、全員を描いてください。').length, 2);
  assert.match(withCharacters, /共有した設定や参考画像を優先/);
  assert.match(withCharacters, /顔立ち・髪型・瞳・体格.+人物同士の関係性を維持/);
  assert.match(withCharacters, /固定指定がある場合は、その指定を優先/);
  assert.match(withCharacters, /指定がなければ、人物の個性や識別しやすさを保ちながら.+衣装・小物・背景・構図・ポーズ・場面づくりに自然に反映/);
  assert.match(withCharacters, /指定された登場人物以外の実在のキャラクター/);
  assert.match(withCharacters, /表現形式・画風：水彩画/);
  assert.match(withCharacters, /架空の医療マーク/);
  assert.equal(promptFor(draw, {}, false), base);
});

test('character mode excludes two framings from draws while preserving POV and saved choices', () => {
  const settings = defaultSettings();
  settings.rules.framing.mode = 'random';
  const framingPool = (reroll, length) => Array.from({ length }, (_, index) =>
    updateValues(settings, null, reroll, () => (index + .5) / length).values.framing);
  const all = framingPool('all', fields.framing.options.length);
  const blocked = ['背景主体', 'ディテールの接写'];
  const pov = 'POV（一人称視点）';
  for (const value of blocked) assert(all.includes(value));
  settings.includeCharacters = true;
  for (const reroll of ['all', 'framing']) {
    assert.deepEqual(framingPool(reroll, all.length - blocked.length), all.filter(value => !blocked.includes(value)));
  }
  for (const value of blocked) {
    const draw = result(['🌙'], { framing: value }, { framing: 'random' });
    settings.rules.framing.lockedValue = value;
    const restored = readState(JSON.stringify({ settings, current: draw, history: [draw], favorites: [draw] }));
    assert.equal(restored.settings.rules.framing.lockedValue, value);
    assert.deepEqual(restored.current, draw);
    assert.deepEqual(restored.history, [draw]);
    assert.deepEqual(restored.favorites, [draw]);
    assert(!blocked.includes(updateValues(restored.settings, draw, 'all', () => 0).values.framing));
    assert(!blocked.includes(updateValues(restored.settings, draw, 'framing', () => 0).values.framing));
    restored.settings.includeCharacters = false;
    assert.equal(updateValues(restored.settings, draw, 'all', () => 0).values.framing, value);
    restored.settings.includeCharacters = true;
    restored.settings.rules.framing = { mode: 'fixed', value };
    assert.equal(updateValues(restored.settings, draw, 'all', () => 0).values.framing, value);
  }
  const prompt = promptFor(result(['🌙'], { framing: pov }), {}, true);
  assert.match(prompt, /第三者の視点から全員/);
  assert.match(prompt, /一人の視点からほかの指定人物全員/);
  assert.match(prompt, /その人物の存在と関係性/);
  assert.doesNotMatch(prompt, /複数人を指定している場合は、全員を描いてください。/);
});

test('animation and character preferences restore alongside legacy history and favorites', () => {
  const draw = result(sample);
  const saved = { settings: { count: 3 }, current: draw, history: [draw], favorites: [draw] };
  const legacy = readState(JSON.stringify(saved));
  assert.equal(legacy.settings.skipAnimation, false);
  assert.equal(legacy.settings.includeCharacters, false);

  Object.assign(saved.settings, { skipAnimation: true, includeCharacters: true });
  const restored = readState(JSON.stringify(saved));
  assert.equal(restored.settings.skipAnimation, true);
  assert.equal(restored.settings.includeCharacters, true);
  assert.equal(restored.settings.count, 3);
  for (const key of ['current', 'history', 'favorites']) assert.deepEqual(restored[key], legacy[key]);
});
