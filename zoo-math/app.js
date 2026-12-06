const topics = [
  { animal: 'ライオン', labels: ['おす', 'めす'], icons: ['🦁', '🐱'], pairs: [[3, 2], [4, 3], [2, 6], [5, 4], [4, 6]] },
  { animal: 'サル', labels: ['やまに いる', 'これから くる'], icons: ['🐵', '🐵'], pairs: [[4, 3], [2, 2], [5, 3], [3, 6], [6, 4]] },
  { animal: 'アヒル', labels: ['はじめに いけに いる'], icons: ['🦆'], pairs: [[7, 3], [5, 2], [8, 3], [6, 6], [10, 2]] },
  { animal: 'ペンギン', labels: ['おとな', 'こども'], icons: ['🐧', '🐤'], pairs: [[6, 3], [2, 5], [8, 4], [3, 7], [9, 2]] },
];

const get = (id) => document.getElementById(id);
const roundLength = 10;

function shuffledQuestions(previous) {
  const questions = topics.flatMap((topic, type) =>
    topic.pairs.map((pair) => ({ type, pair }))
  );
  for (let i = questions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [questions[i], questions[j]] = [questions[j], questions[i]];
  }
  if (questions[0].pair === previous) {
    [questions[0], questions[1]] = [questions[1], questions[0]];
  }
  return questions.slice(0, roundLength);
}

let questions = shuffledQuestions();
let position = 0;
let selectedOperation = null;
let mode = 'practice';
let startedAt = null;
let timer = null;
let timedScore = 0;
let selectedNumber = null;
let selectedGroup = null;
let solved = false;
let score = 0;
try {
  score = Number(localStorage.getItem('zoo-math-score')) || 0;
} catch {}

function updateScore() {
  get('score').textContent = '★　せいかい ' + score + ' もん';
}

function makeButton(label, onClick, className) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = label;
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', onClick);
  return button;
}

['たしざん ＋', 'ひきざん −'].forEach((label, index) => {
  const button = makeButton(label, () => {
    selectedOperation = index;
    get('answer').hidden = false;
    setChoice(get('operations'), button);
  }, 'choice');
  get('operations').append(button);
});

function setChoice(container, button) {
  for (const child of container.children) child.setAttribute('aria-pressed', String(child === button));
  get('check').disabled = selectedOperation === null || selectedNumber === null ||
    (questions[position].type === 3 && selectedGroup === null);
  get('feedback').textContent = '';
  get('feedback').className = '';
}

const recordKey = `zoo-math-timed-records-${roundLength}`;
let records = { best: null, latest: null };
try {
  const saved = JSON.parse(localStorage.getItem(recordKey));
  if ([saved?.best, saved?.latest].every((value) => Number.isInteger(value) && value >= 0)) {
    records = saved;
  }
} catch {}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  return minutes ? `${minutes}ふん${seconds % 60}びょう` : `${seconds}びょう`;
}

function showRecords(previous) {
  get('best-record').textContent = records.best === null ? '—' : formatTime(records.best);
  get('previous-record').textContent = previous === null ? '—' : formatTime(previous);
}

function elapsedSeconds() {
  return Math.floor((performance.now() - startedAt) / 1000);
}

function stopTimer() {
  clearInterval(timer);
  timer = null;
  startedAt = null;
  get('clock').hidden = true;
}

function finishTimed(completed) {
  const elapsed = elapsedSeconds();
  const previous = records.latest;
  stopTimer();
  get('exercise').hidden = true;
  get('timed-panel').hidden = false;
  get('timed-title').textContent = completed ? 'ぜんもん クリア！' : 'チャレンジ おわり';
  if (completed) {
    const newBest = records.best === null || elapsed < records.best;
    records = { best: newBest ? elapsed : records.best, latest: elapsed };
    try {
      localStorage.setItem(recordKey, JSON.stringify(records));
    } catch {}
    get('timed-summary').textContent = `こんかいの きろく ${formatTime(elapsed)}${newBest ? '　★ ベストきろく！' : ''}`;
  } else {
    get('timed-summary').textContent = `${timedScore}もん せいかい！ もういちど チャレンジしよう。`;
  }
  showRecords(previous);
  get('timed-start').textContent = 'もういちど ちょうせん';
  get('timed-title').focus();
}

function updateTimer() {
  get('clock').textContent = formatTime(elapsedSeconds());
}

get('practice-mode').addEventListener('click', () => {
  if (mode === 'practice') return;
  stopTimer();
  mode = 'practice';
  document.body.classList.remove('timed-theme');
  questions = shuffledQuestions();
  position = 0;
  get('practice-mode').setAttribute('aria-pressed', 'true');
  get('timed-mode').setAttribute('aria-pressed', 'false');
  get('timed-panel').hidden = true;
  get('exercise').hidden = false;
  render();
});

get('timed-mode').addEventListener('click', () => {
  if (mode === 'timed') return;
  mode = 'timed';
  document.body.classList.add('timed-theme');
  get('practice-mode').setAttribute('aria-pressed', 'false');
  get('timed-mode').setAttribute('aria-pressed', 'true');
  get('exercise').hidden = true;
  get('timed-panel').hidden = false;
  get('timed-title').textContent = 'タイムアタック';
  get('timed-summary').textContent = `${roundLength}もん せいかいするまでの タイムを はかるよ。 1もんでも まちがえたら おわり。`;
  showRecords(records.latest);
  get('timed-start').textContent = 'スタート！';
});

get('timed-start').addEventListener('click', () => {
  if (mode !== 'timed' || startedAt !== null) return;
  timedScore = 0;
  position = 0;
  questions = shuffledQuestions();
  get('timed-panel').hidden = true;
  get('exercise').hidden = false;
  render();
  startedAt = performance.now();
  get('clock').hidden = false;
  updateTimer();
  timer = setInterval(updateTimer, 200);
  get('prompt').focus();
});

function showSuccess(message) {
  const feedback = get('feedback');
  const mark = document.createElement('span');
  mark.setAttribute('aria-hidden', 'true');
  mark.textContent = '✓';
  feedback.className = 'success';
  feedback.replaceChildren(mark, 'せいかい！' + (message ? ' ' + message : ''));
}

function render() {
  const { type: topicIndex, pair: [a, b] } = questions[position];
  const topic = topics[topicIndex];
  const prompts = [
    `おすの ライオンが ${a}とう、めすが ${b}とう います。\nあわせて なんとう いますか？`,
    `やまに サルが ${a}ひき います。\n${b}ひき のぼってくると、なんびきに なりますか？`,
    `いけに アヒルが ${a}わ います。\n${b}わ でていくと、なんわ のこりますか？`,
    `おとなの ペンギンが ${a}わ、こどもが ${b}わ います。\nどちらが なんわ おおいですか？`,
  ];
  selectedNumber = null;
  selectedGroup = null;
  solved = false;
  selectedOperation = null;
  get('answer').hidden = true;
  for (const button of get('operations').children) {
    button.disabled = false;
    button.setAttribute('aria-pressed', 'false');
  }
  get('question-tag').textContent = `もんだい ${position + 1} / ${questions.length}`;
  const prompt = get('prompt');
  const [story, question] = prompts[topicIndex].split('\n');
  const lead = ['', `${b}ひき のぼってくると、`, `${b}わ でていくと、`, ''][topicIndex];
  const focus = document.createElement('span');
  focus.className = mode === 'practice' ? 'question-focus' : '';
  focus.textContent = question.slice(lead.length);
  prompt.replaceChildren(story + '\n' + lead, focus);
  const groupContainer = get('groups');
  groupContainer.replaceChildren();
  topic.labels.forEach((label, index) => {
    const group = document.createElement('div');
    group.className = 'herd';
    const title = document.createElement('div');
    title.className = 'herd-title';
    title.textContent = label;
    const animals = document.createElement('div');
    animals.className = 'animals';
    for (let i = 0; i < [a, b][index]; i++) {
      const animal = makeButton(topic.icons[index], () => {
        animal.setAttribute('aria-pressed', String(animal.getAttribute('aria-pressed') !== 'true'));
      }, 'animal');
      animal.setAttribute('aria-label', `${label}の ${topic.animal} ${i + 1}`);
      animals.append(animal);
    }
    group.append(title, animals);
    groupContainer.append(group);
  });
  const compare = get('compare');
  compare.replaceChildren();
  compare.hidden = topicIndex !== 3;
  if (!compare.hidden) {
    topic.labels.forEach((label, index) => {
      const button = makeButton(label, () => {
        selectedGroup = index;
        setChoice(compare, button);
      }, 'choice');
      compare.append(button);
    });
  }
  const numbers = get('numbers');
  numbers.replaceChildren();
  for (let i = 0; i <= 10; i++) {
    const button = makeButton(String(i), () => {
      selectedNumber = i;
      setChoice(numbers, button);
    }, 'choice');
    numbers.append(button);
  }
  get('check').innerHTML = 'こたえあわせ <span aria-hidden="true">→</span>';
  get('check').disabled = true;
  get('feedback').textContent = '';
  get('feedback').className = '';
}

get('check').addEventListener('click', () => {
  if (mode === 'timed' && startedAt === null) return;
  const { type: topicIndex, pair } = questions[position];
  const topic = topics[topicIndex];
  if (solved) {
    position += 1;
    if (position === questions.length) {
      questions = shuffledQuestions(pair);
      position = 0;
    }
    render();
    get('prompt').focus();
    return;
  }
  const [a, b] = pair;
  const expected = topicIndex < 2 ? a + b : Math.abs(a - b);
  const larger = a > b ? 0 : 1;
  const feedback = get('feedback');
  const wrongOperation = selectedOperation !== (topicIndex < 2 ? 0 : 1);
  const wrongAnswer = selectedNumber !== expected || (topicIndex === 3 && selectedGroup !== larger);
  if (mode === 'timed' && (wrongOperation || wrongAnswer)) {
    finishTimed(false);
    return;
  }
  if (wrongOperation) {
    feedback.className = 'wrong';
    feedback.textContent = 'なにを きかれているかな？ もんだいを もういちど よんでみよう。';
    return;
  }
  if (wrongAnswer) {
    feedback.className = 'wrong';
    feedback.textContent = [
      'ふたつの グループを ぜんぶ かぞえてみよう。',
      'はじめに いる サルと、あとから くる サルを かぞえよう。',
      `アヒルを ${b}わ タップして、マークの ない アヒルを かぞえよう。`,
      'おとなと こどもを 1わずつ ペアにして、あまる かずを かぞえよう。',
    ][topicIndex];
    return;
  }
  solved = true;
  score += 1;
  try {
    localStorage.setItem('zoo-math-score', String(score));
  } catch {}
  updateScore();
  if (mode === 'timed') {
    timedScore += 1;
    if (timedScore === questions.length) {
      finishTimed(true);
      return;
    }
    position += 1;
    render();
    get('prompt').focus();
    showSuccess();
    return;
  }
  const equation = topicIndex < 2 ? `${a} ＋ ${b}` : `${Math.max(a, b)} − ${Math.min(a, b)}`;
  const comparison = topicIndex === 3 ? `${topic.labels[larger]}が ${expected}わ おおいよ。 ` : '';
  showSuccess(`${comparison}${equation} ＝ ${expected}`);
  get('response').querySelectorAll('.choice').forEach((button) => { button.disabled = true; });
  get('check').innerHTML = position + 1 === questions.length
    ? 'もういちど あそぶ <span aria-hidden="true">→</span>'
    : 'つぎの もんだい <span aria-hidden="true">→</span>';
});

updateScore();
render();
