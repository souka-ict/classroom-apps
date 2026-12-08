"use strict";

const stories = [
  [["みお","いっしょにあそぼう"],["はる","おにごっこをしようよ"],"といいました。"],
  [["うさぎ","にんじんをたべよう"],["りす","ここでおべんとうたべよう"],"といいました。"],
  [["そら","どんぐりをさがそう"],["ゆい","もりのなかにいこうよ"],"といいました。"],
  [["くま","かわまであるこう"],["きつね","いっしょにさかなみよう"],"といいました。"],
  [["りく","なにをつくるの"],["はな","おおきなおしろつくるよ"],"とききました。"],
  [["あおい","どのほんがすきなの"],["れん","どうぶつのほんがすきだよ"],"とききました。"],
  [["ねこ","どこへいくの"],["いぬ","こうえんまでさんぽしよう"],"とききました。"],
  [["なな","あのくもをみてごらん"],["けん","うさぎのかたちにみえる"],"といいました。"]
];

const rules = {
  open: ["はじめの かぎかっこは どこ？","みぎした","みぎうえ","ひだりした"],
  close: ["おわりの かぎかっこと「。」は どこ？","ひだりうえに かぎ、みぎうえに「。」","みぎうえに かぎ、ひだりうえに「。」","ひだりしたに かぎ、みぎしたに「。」"],
  edge: ["いちばん したの マスで おわるよ。どう かく？","もじと おなじ マスの した","つぎの ぎょうの はじめ","もじと おなじ マスの うえ"],
  start: ["いった ことばは どこから かく？","つぎの ぎょうの いちばん うえ","そのまま したに つづける","つぎの ぎょうの ふたつめの マス"],
  end: ["「といいました。」は どこに かく？","おはなしの あと、つぎの ぎょう","おはなしの あと、おなじ ぎょう","おはなしの まえ"],
  prose: ["「りすが、」のように、だれが いったかを どこに かく？","そのひとが いった ことばの まえ","そのひとが いった ことばの あと","そのひとが いった ことばの なか"]
};

const opening = ['', [['open', 'br']]];
const closing = ['', [['close', 'tl'], ['dot', 'tr']]];
const speaker = [['り', [], 'pink'], ['す', [], 'pink'], ['が', [], 'pink'], ['', [['comma', 'tr']], 'pink']];
const speech = [opening, ['い'], ['く'], closing];
const ending = [...[...'といいました'].map(char => [char, [], 'pink']), ['', [['dot', 'tr']], 'pink']];

const repairPictures = {
  open: ['br', 'tr', 'bl'].map(position => [[['', [['open', position]], 'pink'], ['い'], ['く']]]),
  close: [
    [['close', 'tl'], ['dot', 'tr']],
    [['close', 'tr'], ['dot', 'tl']],
    [['close', 'bl'], ['dot', 'br']]
  ].map(marks => [[['い'], ['く'], ['', marks, 'pink']]]),
  edge: [
    [[['ぼ'], ['う', [['close', 'bl'], ['dot', 'br']], 'pink']]],
    [[['ぼ'], ['う']], [['', closing[1], 'pink'], []]],
    [[['ぼ'], ['う', closing[1], 'pink']]]
  ],
  start: [[speaker, speech], [[...speaker, ...speech]], [speaker, [[], ...speech]]],
  end: [[speech, ending], [[...speech, ...ending]], [ending, speech]],
  prose: [[speaker, speech], [speech, speaker], [[opening, ...speaker, ...speech.slice(1)]]]
};

const el = id => document.getElementById(id);
const random = items => items[Math.floor(Math.random() * items.length)];
const shuffle = items => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

let level = 1;
let question = 0;
let story;
let errors;
let selected;
let fixed;
let phase;
let repairKind;
let repairOrder = [];
const attackLength = 10;
const attackRecords = new Map();
let attack;

function recordsForLevel() {
  if (!attackRecords.has(level)) {
    let record = {};
    try {
      record = JSON.parse(localStorage.getItem('kagikakko-attack-' + level)) ?? {};
    } catch {
      // Practice and in-session records also work when storage is unavailable.
    }
    attackRecords.set(level, record);
  }
  return attackRecords.get(level);
}

function timeLabel(ms) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  return (minutes ? minutes + 'ふん' : '') + (seconds % 60) + 'びょう';
}

function stopAttack() {
  attack = undefined;
  document.body.classList.remove('attack-active');
}

function startAttack() {
  el('attack-result').close();
  attack = {started: performance.now(), cleared: 0};
  question = 0;
  newQuestion();
  focusFirstCell();
}

function openPractice() {
  el('attack-result').close();
  stopAttack();
  question = 0;
  newQuestion();
  el('attack-start').focus();
}

function focusFirstCell() {
  el('grid').querySelector('button')?.focus();
}

function endAttack(clearedAll) {
  const current = {cleared: attack.cleared};
  if (clearedAll) current.ms = Math.floor(performance.now() - attack.started);
  stopAttack();
  const records = recordsForLevel();
  const previous = records.last;
  const newBest = clearedAll && (!records.best || current.ms < records.best.ms);
  if (newBest) records.best = current;
  records.last = current;
  try {
    localStorage.setItem('kagikakko-attack-' + level, JSON.stringify(records));
  } catch {
    // The record remains available for this session.
  }
  el('attack-result-level').textContent = 'レベル ' + level + ' · タイムアタック';
  el('attack-result-title').textContent = clearedAll ? (newBest ? '10もん クリア！ ベストこうしん' : '10もん クリア！') : 'まちがえたので おしまい';
  el('attack-current').textContent = 'こんかい　' + current.cleared + ' / 10 もん' + (clearedAll ? '　' + timeLabel(current.ms) : '');
  el('attack-best').textContent = clearedAll && records.best ? timeLabel(records.best.ms) : '—';
  el('attack-best-detail').textContent = records.best ? '10もん クリア' : '10もん クリアで きろく';
  el('attack-previous').textContent = clearedAll && previous?.cleared === attackLength ? timeLabel(previous.ms) : '—';
  el('attack-previous-detail').textContent = previous ? previous.cleared + ' / 10 もん' : 'まだ きろくが ないよ';
  el('repair').hidden = true;
  el('attack-result').showModal();
}

el('attack-start').onclick = startAttack;
el('attack-retry').onclick = startAttack;
el('attack-quit').onclick = openPractice;
el('attack-practice').onclick = openPractice;
el('attack-result').addEventListener('cancel', event => {
  event.preventDefault();
  openPractice();
});

function newQuestion() {
  const previous = story;
  story = random(stories.filter(item => item !== previous));
  const count = level % 2 ? 1 : random([2, 3]);
  const first = ['open', 'close', 'start'];
  if (story[0][1].length < 10) first.push('end');
  const second = story[1][1].length === 11 ? ['open', 'edge'] : ['open', 'close'];
  if (story[1][1].length > 11) second.push('end');
  const slots = shuffle([0, 1, 2]).slice(0, count);
  errors = new Map(slots.map(slot => [slot, slot === 2 ? 'prose' : random(slot === 0 ? first : second)]));
  selected = new Set();
  fixed = new Set();
  phase = 'find';
  question++;
  el('feedback').hidden = true;
  render();
}

function makePaper() {
  const columns = [[]];
  const line = () => columns.push([]);
  const current = () => columns.at(-1);
  const add = (id, char = '', marks = []) => {
    if (current().length === 12) line();
    current().push({id, char, marks});
  };
  const write = (value, id) => [...value].forEach((char, i) => {
    const mark = {'、':'comma','。':'dot'}[char];
    add(i === 0 ? id : undefined, mark ? '' : char, mark ? [[mark, 'tr']] : []);
  });
  const issue = slot => fixed.has(slot) ? undefined : errors.get(slot);
  const narration = (slot, who) => write(who + 'が、', slot === 1 ? 'prose' : undefined);
  narration(0, story[0][0]);
  story.slice(0, 2).forEach(([who, speech], slot) => {
    const error = issue(slot);
    const prefix = String(slot);
    if (error !== 'start') line();
    add(prefix + '-open', '', [['open', error === 'open' ? 'tr' : 'br']]);
    write(speech);
    const edge = current().length === 12;
    if (edge && error !== 'edge') {
      const last = current().at(-1);
      last.id = prefix + '-close';
      last.marks.push(['close', 'bl'], ['dot', 'br']);
    } else {
      add(prefix + '-close', '', error === 'close' ? [['close','tr'],['dot','tl']] : [['close','tl'],['dot','tr']]);
    }
    if (error !== 'end') line();
    write(slot === 0 ? story[2] : 'といいました。', prefix + '-end');
    if ((slot === 0 && issue(2) !== 'prose') || (slot === 1 && issue(2) === 'prose')) {
      narration(1, story[1][0]);
    }
  });
  return columns;
}

function answerId(slot) {
  const error = errors.get(slot);
  if (error === 'prose') return 'prose';
  if (error === 'open' || error === 'start') return slot + '-open';
  if (error === 'end') return slot + '-end';
  return slot + '-close';
}

function render() {
  document.body.classList.toggle('attack-active', Boolean(attack));
  el('counter').textContent = 'もんだい ' + question + (attack ? ' / ' + attackLength : '');
  el('attack-start').hidden = Boolean(attack);
  el('attack-running').hidden = !attack;
  el('attack-caption').textContent = attack ? 'レベル ' + level + '　' + attack.cleared + ' / ' + attackLength + ' もん クリア' : 'レベル ' + level + ' · 10もん れんぞく。まちがえたら おしまい。';
  el('prompt').textContent = phase === 'done' ? 'これで ばっちり！' :
    phase === 'repair' ? 'まちがいを なおそう' : 'まちがいを ' + errors.size + 'つ みつけよう';
  document.querySelectorAll('.level').forEach((button, i) => button.setAttribute('aria-pressed', i + 1 === level));
  el('tally-title').textContent = phase === 'find' ? 'えらんだ ところ' : 'できた ところ';
  el('selected').textContent = phase === 'find' ? selected.size : fixed.size;
  el('total').textContent = '/ ' + errors.size + (phase === 'repair' ? ' なおした' : ' かしょ');
  el('steps').replaceChildren(...Array.from({length:errors.size}, (_, i) => {
    const segment = document.createElement('i');
    if (i < (phase === 'find' ? selected.size : fixed.size)) segment.className = 'on';
    return segment;
  }));
  el('guide').textContent = phase === 'find' ? 'おかしいな、と おもう マスを タップ。' :
    phase === 'repair' ? 'マスと おなじ ばんごうの もんだいを とこう。' : 'つぎの もんだいにも ちょうせんしよう。';
  const repair = el('repair');
  repair.hidden = true;
  repairKind = undefined;
  el('reset').hidden = phase !== 'find';
  el('check').hidden = phase === 'repair';
  el('check').innerHTML = (phase === 'done' ? 'つぎの もんだい' : 'こたえあわせ') + ' <span aria-hidden="true">→</span>';
  const activeCell = document.activeElement?.dataset.cell;
  let focusCell;
  el('grid').classList.toggle('numbered-grid', phase === 'repair');
  el('grid').replaceChildren(...makePaper().map((items, col) => {
    const column = document.createElement('div');
    column.className = 'column';
    for (let row = 0; row < 12; row++) {
      const item = items[row];
      const id = item?.id || (col + ':' + row);
      const slot = [...errors.keys()].find(key => answerId(key) === id);
      const interactive = item && (phase === 'find' || (phase === 'repair' && slot !== undefined && !fixed.has(slot)));
      const cell = document.createElement(interactive ? 'button' : 'span');
      cell.className = 'cell' + (!item ? ' empty' : '') + (selected.has(id) && !fixed.has(slot) ? ' chosen' : '') + (fixed.has(slot) ? ' fixed' : '');
      const marks = item?.marks || [];
      cell.textContent = item?.char || '';
      addMarks(cell, marks);
      if (item) {
        const symbols = {open:'「',close:'」',dot:'。',comma:'、'};
        const label = (col + 1) + '行め ' + (row + 1) + 'マスめ ' + item.char + marks.map(([kind]) => symbols[kind]).join('');
        const number = phase === 'repair' ? repairOrder.indexOf(slot) + 1 : 0;
        if (number) cell.append(repairNumber(number));
        if (interactive) cell.setAttribute('aria-label', number ? number + 'ばん、' + label : label);
        else if (marks.length) {
          cell.setAttribute('role', 'img');
          cell.setAttribute('aria-label', label);
        }
      }
      if (interactive) {
        cell.type = 'button';
        cell.dataset.cell = id;
        if (id === activeCell) focusCell = cell;
        if (phase === 'find') cell.setAttribute('aria-pressed', selected.has(id));
        cell.onclick = () => {
          if (phase === 'repair') return offerRepair(slot);
          if (selected.has(id)) selected.delete(id);
          else if (selected.size < errors.size) selected.add(id);
          else return showFeedback('えらべるのは ' + errors.size + 'つまで。もういちど おすと、えらびなおせるよ。');
          el('feedback').hidden = true;
          render();
        };
      }
      column.append(cell);
    }
    return column;
  }));
  focusCell?.focus();
}

function showFeedback(message, success = false) {
  const feedback = el('feedback');
  feedback.textContent = message;
  if (success) {
    const icon = document.createElement('span');
    icon.className = 'success-check';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = '✓';
    feedback.prepend(icon);
  }
  feedback.classList.toggle('success', success);
  feedback.hidden = false;
}

function finish() {
  if (attack) {
    attack.cleared++;
    if (attack.cleared === attackLength) return endAttack(true);
    newQuestion();
    showFeedback('せいかい！ つぎの もんだいだよ。', true);
    focusFirstCell();
    return;
  }
  phase = 'done';
  fixed = new Set(errors.keys());
  render();
  showFeedback('せいかい！ マス目で 正しい かきかたを みてみよう。', true);
  el('check').focus();
}

function repairNumber(number) {
  const badge = document.createElement('span');
  badge.className = 'repair-number';
  badge.textContent = number;
  return badge;
}

function offerRepair(slot, message) {
  for (const cell of el('grid').querySelectorAll('button')) {
    cell.classList.toggle('repair-target', cell.dataset.cell === answerId(slot));
  }
  const kind = errors.get(slot);
  repairKind = kind;
  const [prompt, correct, ...others] = rules[kind];
  const repair = el('repair');
  const title = document.createElement('p');
  title.className = 'repair-heading';
  title.append(repairNumber(repairOrder.indexOf(slot) + 1), prompt);
  repair.replaceChildren(title);
  const choices = document.createElement('div');
  choices.className = 'repair-options';
  for (const [position, option] of shuffle([correct, ...others]).entries()) {
    const button = document.createElement('button');
    const index = rules[kind].indexOf(option) - 1;
    const picture = exampleGrid(repairPictures[kind][index]);
    picture.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.className = 'repair-option-label';
    label.textContent = option;
    const number = repairNumber(position + 1);
    number.classList.add('choice-number');
    button.append(number, picture, label);
    button.onclick = () => {
      if (option !== correct) {
        if (attack) return endAttack(false);
        return showFeedback('もういちど かんがえてみよう。ヒントも みられるよ。');
      }
      fixed.add(slot);
      if (fixed.size === errors.size) return finish();
      render();
      const next = repairOrder.find(key => !fixed.has(key));
      offerRepair(next, 'せいかい！ つぎの マスも なおそう。');
    };
    choices.append(button);
  }
  repair.append(choices);
  repair.hidden = false;
  if (message) showFeedback(message, true);
  else el('feedback').hidden = true;
  repair.querySelector('button').focus();
}

el('check').onclick = () => {
  if (phase === 'done') {
    newQuestion();
    el('grid').querySelector('button')?.focus();
    return;
  }
  if (selected.size !== errors.size) return showFeedback('マスを ' + errors.size + 'つ えらんでね。');
  if (![...errors.keys()].every(slot => selected.has(answerId(slot)))) {
    if (attack) return endAttack(false);
    return showFeedback('えらんだ マスを もういちど みてみよう。');
  }
  if (level < 3) return finish();
  const slots = new Map([...errors.keys()].map(slot => [answerId(slot), slot]));
  repairOrder = makePaper().flat().filter(item => slots.has(item.id)).map(item => slots.get(item.id));
  phase = 'repair';
  render();
  offerRepair(repairOrder[0], 'せいかい！ どう かくか えらぼう。');
};

el('reset').onclick = () => {
  selected.clear();
  el('feedback').hidden = true;
  render();
};

function addMarks(cell, marks) {
  for (const [kind, position] of marks) {
    const mark = document.createElement('span');
    mark.className = 'mark ' + kind + ' ' + position;
    if (kind === 'comma') mark.textContent = '、';
    mark.setAttribute('aria-hidden', 'true');
    cell.append(mark);
  }
}

function exampleCell(char = '', marks = [], color = '') {
  const cell = document.createElement('span');
  cell.className = 'cell ' + color;
  cell.textContent = char;
  addMarks(cell, marks);
  return cell;
}

function exampleGrid(columns) {
  const grid = document.createElement('span');
  grid.className = 'hint-grid';
  for (const cells of columns) {
    const column = document.createElement('span');
    column.className = 'hint-column';
    cells.forEach(args => column.append(exampleCell(...args)));
    grid.append(column);
  }
  return grid;
}

const hintPages = [
  {
    lines: ['いった ことばの はじめ', 'つぎの ぎょうの いちばん うえ。', 'かぎかっこは みぎした。'],
    label: '「ねこが、」のつぎのぎょうの、いちばんうえに、はじめのかぎかっこ。',
    columns: [
      [['ね'], ['こ'], ['が'], ['', [['comma','tr']]]],
      [['', [['open','br']], 'pink'], ['あ'], ['そ'], ['ぼ'], ['う']]
    ]
  },
  {
    lines: ['いった ことばの おわり', 'つぎの マスに ふたつ。', 'ひだりうえに かぎかっこ。', 'みぎうえに まる。'],
    label: 'うのつぎのマスに、おわりのかぎかっことまる。',
    columns: [[['ぼ'], ['う'], ['', [['close','tl'],['dot','tr']], 'pink']]]
  },
  {
    lines: ['いちばん したで おわるとき', 'もじと おなじ マス。', 'ひだりしたに かぎかっこ。', 'みぎしたに まる。'],
    label: 'じゅうにマスめの「う」とおなじマスのしたに、かぎかっことまる。',
    row: '12マスめ',
    columns: [[['', [['open','br']]], ...[...'いっしょにさかなみよ'].map(char => [char]), ['う', [['close','bl'],['dot','br']], 'pink']]]
  },
  {
    lines: ['いった ことばの あと', 'つぎの ぎょうの うえから', '「といいました。」を かく。'],
    label: '「いこう」のつぎのぎょうに「といいました。」。',
    columns: [
      [['', [['open','br']]], ['い'], ['こ'], ['う'], ['', [['close','tl'],['dot','tr']]]],
      [...'といいました'.split('').map(char => [char, [], 'mint']), ['', [['dot','tr']], 'mint']]
    ]
  },
  {
    lines: ['「といいました。」の あとに', 'つぎの ひとの なまえ。', 'おなじ ぎょうに かけるよ。'],
    label: 'おなじぎょうに「といいました。りすが、」とつづけてかける。',
    columns: [[
      ...'といいました'.split('').map(char => [char, [], 'mint']), ['', [['dot','tr']], 'mint'],
      ...'りすが'.split('').map(char => [char, [], 'pink']), ['', [['comma','tr']], 'pink']
    ]]
  }
];

let hintIndex = 0;
function renderHint() {
  const hint = hintPages[hintIndex];
  const words = document.createElement('div');
  words.className = 'hint-words';
  hint.lines.forEach((line, index) => {
    const text = document.createElement(index === 0 ? 'strong' : 'span');
    text.textContent = line;
    words.append(text);
  });
  const figure = document.createElement('div');
  figure.className = 'hint-figure';
  figure.setAttribute('role', 'img');
  figure.setAttribute('aria-label', hint.label);
  const grid = exampleGrid(hint.columns);
  if (hint.row) {
    const caption = document.createElement('div');
    caption.className = 'hint-row-label';
    const number = document.createElement('span');
    number.className = 'hint-row-number';
    number.textContent = hint.row.slice(0, 2);
    caption.append(number, hint.row.slice(2));
    figure.classList.add('edge-example');
    figure.append(caption);
  }
  figure.append(grid);
  if (hint.row) grid.classList.add('last-row');
  el('hint-example').replaceChildren(words, figure);
  el('hint-page').textContent = (hintIndex + 1) + ' / ' + hintPages.length;
  el('hint-prev').disabled = hintIndex === 0;
  el('hint-next').disabled = hintIndex === hintPages.length - 1;
}

el('hint').onclick = () => {
  hintIndex = ({open:0,start:0,close:1,edge:2,end:3,prose:4})[repairKind] ?? 0;
  renderHint();
  el('hint-dialog').showModal();
};
el('hint-prev').onclick = () => {
  hintIndex--;
  renderHint();
  if (el('hint-prev').disabled) el('hint-next').focus();
};
el('hint-next').onclick = () => {
  hintIndex++;
  renderHint();
  if (el('hint-next').disabled) el('hint-prev').focus();
};

['1つ みつける','2〜3つ みつける','1つ なおす','2〜3つ なおす'].forEach((label, i) => {
  const button = document.createElement('button');
  button.className = 'level';
  button.innerHTML = '<span class="level-number">' + (i + 1) + '</span><span><strong>レベル ' + (i + 1) + '</strong><small>' + label + '</small></span>';
  button.onclick = () => {
    if (level === i + 1) return;
    stopAttack();
    level = i + 1;
    question = 0;
    newQuestion();
  };
  el('levels').append(button);
});
newQuestion();
