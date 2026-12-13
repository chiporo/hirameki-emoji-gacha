import { emojiExclusions, exclusions, fields, modes } from './options.mjs';
import { allowedEmoji, allowedOptions, allowsCharacterDraw, drawEmoji, historyLimit, permitted, promptFor, readState, storageKey, updateValues } from './engine.mjs';

const icons = {
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  heart: '<path d="M20.8 8.4c0 4.2-8.8 9.6-8.8 9.6S3.2 12.6 3.2 8.4A4.3 4.3 0 0 1 12 7.1a4.3 4.3 0 0 1 8.8 1.3Z"/>',
  reroll: '<path d="M20 11a8 8 0 1 0-1.9 6.3M20 5v6h-6"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
  unlock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7.5-2M12 15v2"/>',
  trash: '<path d="M4 7h16m-14 0 1 13h10l1-13M9 7V4h6v3m-5 4v5m4-5v5"/>',
  genre: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  style: '<path d="M12 3a9 9 0 1 0 0 18 2 2 0 0 0 1.4-3.4 1.4 1.4 0 0 1 1-2.4H17a4 4 0 0 0 4-4c0-4.5-4-8.2-9-8.2Z"/><path d="M7 12h.01M9 7.5h.01m4-.9h.01m3.8 2.3h.01" stroke-width="2.7"/>',
  framing: '<path d="M4 7h4l1.5-3h5L16 7h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="3.5"/>',
  mood: '<path d="M12 2.8c1.5 6 3.2 7.7 9.2 9.2-6 1.5-7.7 3.2-9.2 9.2C10.5 15.2 8.8 13.5 2.8 12c6-1.5 7.7-3.2 9.2-9.2Z"/>',
};

const byId = id => document.getElementById(id);
const countInputs = [...document.querySelectorAll('[name="count"]')];
const stage = byId('stage');
const display = byId('emoji-display');
const drawButton = byId('draw-button');
const skipAnimation = byId('skip-animation');
const includeCharacters = byId('include-characters');
const prompt = byId('prompt');
const promptSheet = prompt.parentElement;
const promptEmpty = byId('prompt-empty');
const lockEmoji = byId('lock-emoji');
const copyPrompt = byId('copy-prompt');
const favorite = byId('favorite');
const clearHistory = byId('clear-history');
const savedTabs = [...document.querySelectorAll('.saved-tabs [role="tab"]')];
const notice = byId('settings-notice');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
let saved;
try { saved = localStorage.getItem(storageKey); } catch {}
const state = readState(saved);
let activeList = 'history';
let pending = null;
let feedbackTimer;
let emojiLocked = false;

skipAnimation.checked = state.settings.skipAnimation;
includeCharacters.checked = state.settings.includeCharacters;

function make(tag, classes, content) {
  const node = document.createElement(tag);
  if (classes) node.className = classes;
  if (content !== undefined) node.textContent = content;
  return node;
}

function setIcon(node, name) {
  node.setAttribute('aria-hidden', 'true');
  node.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' + icons[name] + '</svg>';
}

document.querySelectorAll('[data-icon]').forEach(node => setIcon(node, node.dataset.icon));

function flash(message) {
  const feedback = byId('feedback');
  feedback.textContent = message;
  clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => { feedback.textContent = ''; }, 2700);
}

function storeState() {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); }
  catch { flash('このブラウザでは設定や結果を保存できません。'); }
}

function currentResult() {
  return permitted(state.current, state.settings.excluded) ? state.current : null;
}

function canLockCondition(key, value) {
  return Boolean(value) && allowsCharacterDraw(key, value, state.settings.includeCharacters);
}

function renderEmojiLock(hasResult) {
  lockEmoji.disabled = !hasResult || Boolean(pending);
  lockEmoji.setAttribute('aria-pressed', String(emojiLocked));
  lockEmoji.title = emojiLocked ? '絵文字のロックを解除' : '絵文字をロック';
  setIcon(lockEmoji.firstElementChild, emojiLocked ? 'lock' : 'unlock');
}

const conditionUi = Object.fromEntries(Object.entries(fields).map(([key, field]) => {
  const section = make('div', 'condition');
  section.dataset.field = key;
  const heading = make('div', 'condition-label');
  const icon = make('span', 'condition-icon');
  setIcon(icon, key);
  const title = make('h3', '', field.label);
  title.id = 'condition-' + key;
  const result = make('div', 'condition-result');
  const value = make('strong', 'condition-value');
  const labelText = make('div', 'condition-text');
  const reroll = make('button', 'reroll');
  reroll.type = 'button';
  reroll.setAttribute('aria-label', field.label + 'を引き直す');
  reroll.title = field.label + 'を引き直す';
  const rerollIcon = make('span');
  setIcon(rerollIcon, 'reroll');
  reroll.append(rerollIcon);
  reroll.addEventListener('click', () => {
    const current = currentResult();
    const rule = state.settings.rules[key];
    if (!current || pending || rule.mode !== 'random' || canLockCondition(key, rule.lockedValue)) return;
    commit(makeResult(current.emoji, updateValues(state.settings, current, key)));
    byId('draw-status').textContent = field.label + ' ' + state.current.values[key];
  });
  const lock = make('button', 'lock');
  lock.type = 'button';
  lock.setAttribute('aria-label', field.label + 'のロック');
  const lockIcon = make('span');
  lock.append(lockIcon);
  lock.addEventListener('click', () => {
    const rule = state.settings.rules[key];
    const currentValue = currentResult()?.values[key];
    if (pending || rule.mode !== 'random') return;
    if (canLockCondition(key, rule.lockedValue)) delete rule.lockedValue;
    else if (canLockCondition(key, currentValue)) rule.lockedValue = currentValue;
    else return;
    storeState();
    renderSettings();
  });
  labelText.append(title, value);
  result.append(reroll, lock);
  heading.append(icon, labelText, result);

  const modeGroup = make('fieldset', 'mode-switch');
  modeGroup.append(make('legend', 'sr-only', field.label + 'の設定方法'));
  const inputs = Object.fromEntries(Object.entries(modes).map(([mode, text]) => {
    const label = make('label');
    const input = make('input');
    input.type = 'radio';
    input.name = 'mode-' + key;
    input.value = mode;
    input.addEventListener('change', () => {
      const rule = state.settings.rules[key];
      rule.mode = mode;
      if (mode !== 'random') delete rule.lockedValue;
      if (mode === 'fixed') {
        const options = allowedOptions(key, state.settings.excluded);
        if (!options.some(option => option.value === rule.value)) {
          rule.value = currentResult()?.values[key] || options[0]?.value || '';
        }
      }
      settingsChanged();
    });
    label.append(input, make('span', '', text));
    modeGroup.append(label);
    return [mode, input];
  }));
  const select = make('select', 'fixed-select');
  select.setAttribute('aria-label', field.label + 'の固定条件');
  select.addEventListener('change', () => {
    state.settings.rules[key].value = select.value;
    settingsChanged();
  });
  section.append(heading, modeGroup, select);
  byId('conditions').append(section);
  return [key, { inputs, select, value, reroll, lock, lockIcon }];
}));

function updateExpressionExclusions() {
  const messages = [];
  for (const [fieldKey, rule] of Object.entries(state.settings.rules)) {
    const options = allowedOptions(fieldKey, state.settings.excluded).map(({ value }) => value);
    const label = fields[fieldKey].label;
    if (rule.mode === 'fixed' && !options.includes(rule.value)) {
      rule.mode = 'none';
      messages.push(label + 'を「指定なし」に変更しました。');
    }
    if (rule.lockedValue && !options.includes(rule.lockedValue)) {
      delete rule.lockedValue;
      messages.push(label + 'のロックを解除しました。');
    }
  }
  notice.hidden = !messages.length;
  notice.textContent = messages.join('');
  settingsChanged();
}

function createExclusionRows(options, container, onChange) {
  return Object.entries(options).map(([key, option]) => {
    const label = make('label', 'exclude-row');
    const input = make('input');
    input.type = 'checkbox';
    input.id = 'exclude-' + key;
    const switchTrack = make('span', 'switch');
    switchTrack.setAttribute('aria-hidden', 'true');
    label.append(make('span', '', option.label), input, switchTrack);
    input.addEventListener('change', () => {
      state.settings.excluded[key] = input.checked;
      onChange();
    });
    container.append(label);
    return [key, input];
  });
}

const excludeUi = Object.fromEntries([
  ...createExclusionRows(exclusions, byId('exclusions'), updateExpressionExclusions),
  ...createExclusionRows(emojiExclusions, byId('emoji-exclusions'), settingsChanged),
]);

function renderSettings() {
  for (const input of countInputs) input.checked = Number(input.value) === state.settings.count;
  for (const [key, input] of Object.entries(excludeUi)) input.checked = state.settings.excluded[key];
  const current = currentResult();
  for (const [key, ui] of Object.entries(conditionUi)) {
    const { mode, value, lockedValue } = state.settings.rules[key];
    ui.inputs[mode].checked = true;
    ui.select.hidden = mode !== 'fixed';
    if (mode === 'fixed') {
      const options = allowedOptions(key, state.settings.excluded).map(option => option.value);
      if (options.join('|') !== ui.select.dataset.options) {
        ui.select.replaceChildren(...options.map(option => {
          const node = make('option', '', option);
          node.value = option;
          return node;
        }));
        ui.select.dataset.options = options.join('|');
      }
      ui.select.value = value;
    }
    const locked = canLockCondition(key, lockedValue);
    ui.value.hidden = mode === 'none';
    ui.value.textContent = mode === 'fixed' ? value : current?.values[key] || (locked ? lockedValue : '');
    ui.reroll.hidden = ui.lock.hidden = mode !== 'random';
    ui.reroll.disabled = !current || Boolean(pending) || locked;
    ui.lock.disabled = Boolean(pending) || (!locked && !canLockCondition(key, current?.values[key]));
    ui.lock.setAttribute('aria-pressed', String(locked));
    ui.lock.title = locked ? 'ロックを解除' : '次のガチャでもこの条件をキープ';
    setIcon(ui.lockIcon, locked ? 'lock' : 'unlock');
  }
}

function showEmoji(emoji) {
  const count = emoji.length || state.settings.count;
  display.dataset.count = count;
  const capsules = Array.from({ length: count }, (_, index) => {
    const capsule = make('span', 'result-capsule');
    if (emoji[index]) capsule.append(make('span', 'emoji-glyph', emoji[index]));
    else capsule.setAttribute('aria-hidden', 'true');
    return capsule;
  });
  display.replaceChildren(...capsules);
}

function renderResult(reveal = false) {
  const result = currentResult();
  const visible = pending ? null : result;
  const hasResult = Boolean(visible);
  const selected = hasResult && state.favorites.some(item => item.id === result.id);
  stage.dataset.capsule = pending ? 'rolling' : hasResult ? 'settled' : 'idle';
  stage.classList.toggle('reveal', hasResult && reveal && !motion.matches);
  display.toggleAttribute('aria-hidden', Boolean(pending));
  showEmoji((pending?.result ?? result)?.emoji ?? []);
  const labels = Object.entries((pending?.result ?? visible)?.values ?? {}).map(([key, value]) => {
    const label = make('span', '', value);
    label.title = fields[key].label;
    return label;
  });
  byId('draw-values').replaceChildren(...labels);
  byId('draw-values').hidden = !labels.length;
  drawButton.lastElementChild.textContent = pending ? '結果を見る' : '絵文字ガチャを引く';
  if (!result) emojiLocked = false;
  renderEmojiLock(Boolean(result));
  copyPrompt.disabled = favorite.disabled = !hasResult;
  favorite.setAttribute('aria-pressed', String(selected));
  favorite.title = selected ? 'お気に入りから外す' : 'お気に入りに保存';
  renderPrompt();
}

function formatPrompt(result) {
  return promptFor(result, state.settings.excluded, state.settings.includeCharacters);
}

function renderPrompt() {
  promptSheet.inert = Boolean(pending);
  if (pending) {
    promptEmpty.hidden = true;
    return;
  }
  const value = formatPrompt(currentResult());
  if (prompt.value !== value) {
    prompt.value = value;
    prompt.scrollTop = 0;
  }
  prompt.hidden = !value;
  promptEmpty.hidden = Boolean(value);
}

function renderSaved() {
  const items = state[activeList].filter(item => permitted(item, state.settings.excluded));
  const content = byId('saved-content');
  clearHistory.hidden = activeList !== 'history';
  clearHistory.disabled = !state.history.length;
  if (!items.length) {
    const empty = state[activeList].length ? '現在の除外設定で表示できる結果はありません。' :
      activeList === 'history' ? 'ガチャを引くと、ここに履歴が残ります。' : '気に入ったお題を保存すると、ここから開けます。';
    content.replaceChildren(make('p', 'saved-empty', empty));
    return;
  }
  const list = make('ul', 'saved-list');
  for (const result of items) {
    const item = make('li', 'saved-item');
    const open = make('button', 'saved-open');
    open.type = 'button';
    const emoji = result.emoji.join(' ');
    const values = Object.values(result.values).join(' ・ ');
    const label = values ? emoji + ' ' + values : emoji;
    open.setAttribute('aria-label', label + ' の結果を開く');
    open.title = label;
    const glyphs = make('span', 'saved-emoji');
    glyphs.append(...result.emoji.map(value => make('span', 'emoji-glyph', value)));
    open.append(glyphs);
    if (values) open.append(make('span', 'saved-values', values));
    open.addEventListener('click', () => {
      if (!permitted(result, state.settings.excluded)) return;
      cancelAnimation();
      emojiLocked = false;
      state.current = result;
      state.settings.count = result.emoji.length;
      for (const key of Object.keys(fields)) {
        state.settings.rules[key] = { mode: result.modes[key] ?? 'none', value: result.values[key] ?? '' };
      }
      storeState();
      render();
      drawButton.focus({ preventScroll: true });
      byId('draw').scrollIntoView({ block: 'start' });
      byId('draw-status').textContent = emoji + ' の保存結果を開きました。';
    });
    const copy = make('button', 'saved-copy');
    copy.type = 'button';
    copy.setAttribute('aria-label', emoji + ' のプロンプトをコピー');
    copy.title = 'プロンプトをコピー';
    const icon = make('span');
    setIcon(icon, 'copy');
    copy.append(icon);
    copy.addEventListener('click', () => copyText(formatPrompt(result), 'プロンプトをコピーしました。'));
    item.append(open, copy);
    list.append(item);
  }
  content.replaceChildren(list);
}

function render(reveal) {
  renderResult(reveal);
  renderSettings();
  renderSaved();
}

function makeResult(emoji, conditions) {
  const time = Date.now();
  const id = globalThis.crypto?.randomUUID?.() ?? time.toString(36) + '-' + Math.random().toString(36).slice(2);
  return { id, emoji, ...conditions, time };
}

function commit(result, reveal = false) {
  if (!permitted(result, state.settings.excluded)) return;
  state.current = result;
  state.history = [result, ...state.history].slice(0, historyLimit);
  storeState();
  render(reveal);
}

function cancelAnimation() {
  const result = pending?.result;
  clearTimeout(pending?.timeout);
  pending = null;
  return result;
}

function finishAnimation(reveal = false) {
  let result = cancelAnimation();
  if (result?.modes.framing === 'random' && !allowsCharacterDraw('framing', result.values.framing, state.settings.includeCharacters)) {
    result = { ...result, ...updateValues(state.settings, result, 'framing') };
  }
  if (result && permitted(result, state.settings.excluded)) {
    commit(result, reveal);
    byId('draw-status').textContent = '抽選結果 ' + result.emoji.join(' ');
  } else {
    render();
  }
}

function startDraw() {
  if (pending) return finishAnimation();
  const current = currentResult();
  if (emojiLocked && current) {
    const conditions = updateValues(state.settings, current, 'all');
    if (Object.keys(fields).every(key => conditions.values[key] === current.values[key])) {
      flash('引き直せる創作条件がありません。ガチャに設定した項目を確認してください。');
      return;
    }
    commit(makeResult(current.emoji, conditions));
    byId('draw-status').textContent = '創作条件を引き直しました。';
    return;
  }
  const pool = allowedEmoji(state.settings.excluded);
  const recent = [state.current, ...state.history.slice(0, 5)].filter(Boolean).flatMap(item => item.emoji);
  const emoji = drawEmoji(pool, state.settings.count, recent);
  if (!emoji.length) return flash('抽選できる絵文字がありません。');
  const result = makeResult(emoji, updateValues(state.settings, current, 'all'));
  if (motion.matches || state.settings.skipAnimation) {
    commit(result);
    byId('draw-status').textContent = '抽選結果 ' + result.emoji.join(' ');
    return;
  }
  pending = { result, timeout: setTimeout(() => finishAnimation(true), 460) };
  render();
}

function settingsChanged() {
  cancelAnimation();
  const current = state.current;
  const excluded = state.settings.excluded;
  if (current) {
    const conditions = updateValues(state.settings, current);
    const candidate = { ...current, ...conditions };
    if (!permitted(candidate, excluded)) {
      state.current = null;
      flash('現在のお題を非表示にしました。');
    } else {
      const same = JSON.stringify(current.values) === JSON.stringify(conditions.values) &&
        JSON.stringify(current.modes) === JSON.stringify(conditions.modes);
      state.current = same ? current : makeResult(current.emoji, conditions);
    }
  }
  storeState();
  render();
}

async function copyText(value, message, manualSelection) {
  if (!value) return false;
  try {
    await navigator.clipboard.writeText(value);
    flash(message);
    return true;
  } catch {}
  const selection = make('textarea', 'sr-only');
  selection.value = value;
  selection.readOnly = true;
  const previousFocus = document.activeElement;
  document.body.append(selection);
  selection.select();
  let copied = false;
  try { copied = document.execCommand('copy'); } catch {}
  selection.remove();
  previousFocus?.focus({ preventScroll: true });
  if (copied) flash(message);
  else if (manualSelection && !prompt.hidden) {
    prompt.focus();
    prompt.select();
    flash('コピーできませんでした。選択した文章を手動でコピーできます。');
  } else flash('コピーできませんでした。ブラウザの設定を確認してください。');
  return copied;
}

// A tap and a completed turn both use the same draw action.
function bindLever(button) {
  const lever = button.querySelector('.lever');
  let drag = null;
  let turned = false;

  button.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    turned = false;
    if (pending) return;
    const rect = button.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    button.setPointerCapture(event.pointerId);
    drag = {
      id: event.pointerId, x, y, angle: 0,
      previous: Math.atan2(event.clientY - y, event.clientX - x),
      nearCenter: Math.hypot(event.clientX - x, event.clientY - y) < 8
    };
  });

  button.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.hypot(dx, dy) < 8) return;
    const next = Math.atan2(dy, dx);
    const delta = next - drag.previous;
    if (!drag.nearCenter) drag.angle += Math.atan2(Math.sin(delta), Math.cos(delta));
    drag.nearCenter = false;
    drag.previous = next;
    if (Math.abs(drag.angle) > 0.15) turned = true;
    if (turned) lever.style.rotate = drag.angle + 'rad';
  });

  function release(event) {
    if (drag?.id !== event.pointerId) return;
    const angle = drag.angle % (2 * Math.PI);
    drag = null;
    lever.style.removeProperty('rotate');
    if (event.type !== 'pointerup' || !turned) return;
    lever.style.setProperty('--start-angle', angle + 'rad');
    lever.style.setProperty('--end-angle', angle < 0 ? '-360deg' : '360deg');
    startDraw();
  }
  button.addEventListener('pointerup', release);
  button.addEventListener('pointercancel', release);
  button.addEventListener('lostpointercapture', release);
  button.addEventListener('click', event => {
    // Ignore the pointer-generated click following a drag, while keeping keyboard activation.
    if (event.detail && turned) return;
    lever.style.removeProperty('--start-angle');
    lever.style.removeProperty('--end-angle');
    startDraw();
  });
}
bindLever(drawButton);

skipAnimation.addEventListener('change', () => {
  state.settings.skipAnimation = skipAnimation.checked;
  if (skipAnimation.checked && pending) finishAnimation();
  else storeState();
});
includeCharacters.addEventListener('change', () => {
  const autoExclude = !state.settings.includeCharacters && includeCharacters.checked && !state.settings.excluded.person;
  state.settings.includeCharacters = includeCharacters.checked;
  if (autoExclude) {
    state.settings.excluded.person = true;
    settingsChanged();
    return;
  }
  storeState();
  renderPrompt();
  renderSettings();
});
motion.addEventListener('change', event => { if (event.matches && pending) finishAnimation(); });
for (const input of countInputs) input.addEventListener('change', () => {
  emojiLocked = false;
  state.settings.count = Number(input.value);
  settingsChanged();
});
savedTabs.forEach((tab, index) => {
  tab.addEventListener('click', () => {
    if (activeList === tab.dataset.list) return;
    activeList = tab.dataset.list;
    for (const item of savedTabs) {
      item.setAttribute('aria-selected', String(item === tab));
      item.tabIndex = item === tab ? 0 : -1;
    }
    byId('saved-panel').setAttribute('aria-labelledby', tab.id);
    byId('saved-content').scrollTop = 0;
    renderSaved();
  });
  tab.addEventListener('keydown', event => {
    const next = {
      ArrowLeft: savedTabs.at(index - 1),
      ArrowRight: savedTabs[(index + 1) % savedTabs.length],
      Home: savedTabs[0],
      End: savedTabs.at(-1),
    }[event.key];
    if (!next) return;
    event.preventDefault();
    next.focus();
    next.click();
  });
});
clearHistory.addEventListener('click', () => {
  if (!state.history.length) return;
  state.history = [];
  storeState();
  renderSaved();
  byId('history-tab').focus({ preventScroll: true });
  flash('履歴を消去しました。');
});
lockEmoji.addEventListener('click', () => {
  if (!currentResult() || pending) return;
  emojiLocked = !emojiLocked;
  renderEmojiLock(true);
});
prompt.addEventListener('pointerdown', () => { prompt.dataset.pointerFocus = ''; });
prompt.addEventListener('blur', () => { delete prompt.dataset.pointerFocus; });
copyPrompt.addEventListener('click', () => copyText(prompt.value, 'プロンプトをコピーしました。', true));
favorite.addEventListener('click', () => {
  const result = currentResult();
  if (!result || pending) return;
  const existing = state.favorites.some(item => item.id === result.id);
  state.favorites = existing ? state.favorites.filter(item => item.id !== result.id) : [result, ...state.favorites];
  storeState();
  renderResult();
  renderSaved();
  flash(existing ? 'お気に入りから外しました。' : 'お気に入りに保存しました。');
});
render();
