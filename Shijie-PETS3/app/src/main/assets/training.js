'use strict';

const studyAreas = ['v', 'g', 'l', 'r'];
const shortNames = {v: '词汇', g: '语法', l: '听力', r: '阅读'};

function areaSummary(type) {
  const questions = items(level, type);
  const stats = questions.map(score);
  const attempts = stats.reduce((total, s) => total + (s.attempts || 0), 0);
  const right = stats.reduce((total, s) => total + (s.right || 0), 0);
  const wrong = stats.filter(s => s.wrong).length;
  const due = stats.filter(s => !s.wrong && s.due && s.due <= day()).length;
  const tried = stats.filter(s => s.attempts).length;
  // Smooth very small samples. A missed question is more urgent than a low historic average.
  const weight = 1 + 3 * (attempts - right + 1) / (attempts + 2)
    + Math.min(wrong, 4) + Math.min(due, 4) / 2;
  return {type, attempts, right, wrong, due, tried, total: questions.length, weight};
}

function trainingQueue(questions) {
  function priority(q) {
    const s = score(q);
    if (s.wrong) return 0;
    if (s.due && s.due <= day()) return 1;
    return s.attempts ? 3 : 2;
  }
  return questions.slice().sort((a, b) => {
    const rank = priority(a) - priority(b);
    if (rank) return rank;
    if (priority(a) === 1) return score(a).due.localeCompare(score(b).due);
    return (score(a).time || 0) - (score(b).time || 0);
  });
}

function adaptiveMix(size) {
  const areas = studyAreas.map(areaSummary);
  const counts = {v: 1, g: 1, l: 1, r: 1};
  // Allocate the other places proportionally, allowing for limited question pools.
  for (let i = areas.length; i < size; i++) {
    const available = areas.filter(area => counts[area.type] < area.total);
    const best = available.reduce((a, b) =>
      a.weight / (counts[a.type] + 1) >= b.weight / (counts[b.type] + 1) ? a : b);
    counts[best.type]++;
  }
  return counts;
}

function dailyQuestions() {
  const counts = dailyMix();
  const order = ['vglr', 'lvr', 'rvl', 'vglr'][data.style].split('');
  const selected = [];
  for (const type of order) {
    selected.push(...trainingQueue(items(level, type)).slice(0, counts[type]));
  }
  return (data.style === 3 ? trainingQueue(selected) : selected).map(q => q.id);
}

function dateNumber(value) {
  const parts = value.split('-').map(Number);
  return Date.UTC(parts[0], parts[1] - 1, parts[2]) / 86400000;
}

function examTargetLabel() {
  if (!data.examDay) return '设置考试日';
  const days = dateNumber(data.examDay) - dateNumber(day());
  if (days < 0) return '更新考试日';
  return days === 0 ? '今天考试' : '距考试 ' + days + ' 天';
}

function editExamDate() {
  const initial = data.examDay && data.examDay >= day() ? data.examDay : '';
  sheet('设置考试日',
    '<p>选取你的笔试日期，首页会按本地日期显示倒计时。</p>' +
    '<input id="examDate" type="date" aria-label="考试日期" min="' + day() +
    '" max="2099-12-31" value="' + enc(initial) + '">' +
    '<div id="dateError" role="alert"></div>' +
    button('setDate', '保存日期', 'primary full') +
    (data.examDay ? button('clearDate', '取消倒计时', 'plain') : ''));
}

function updateExamDate(clear) {
  const field = $('examDate');
  if (!clear && (!field.value || !field.checkValidity() || field.value < day() ||
      field.value > '2099-12-31' || day(0, new Date(field.value + 'T12:00:00')) !== field.value)) {
    $('dateError').textContent = '请选择今天或之后的有效日期';
    return;
  }
  delete data.practiceUntil;
  if (clear) delete data.examDay;
  else data.examDay = field.value;
  save();
  render(false);
}

function homeTools() {
  const active = Object.keys(data.papers || {}).filter(i => !data.papers[i].submitted)
    .sort((a, b) => data.papers[a].deadline - data.papers[b].deadline);
  let extra = '';
  if (active.length) {
    const id = active[0];
    const paper = data.papers[id];
    const time = new Date(paper.deadline);
    const deadline = pad(time.getHours()) + ':' + pad(time.getMinutes());
    extra = button('xopen:' + id,
      icon('clock', 19) + '<span class="grow">' + paperName(+id) + ' · 已答 ' +
      completedCount(paper) + '/56</span><span>' + deadline + ' 交卷</span>' + icon('right', 15),
      'resumePaper');
  }
  return sprintEntry()+'<div class="studyTools">' +
    button('examDate', icon('flag', 16) + examTargetLabel(), 'link') +
    button('report', icon('wave', 16) + '学习报告' + icon('right', 15), 'link') +
    '</div>' + extra;
}

function weeklyView() {
  const week = Array.from({length: 7}, (_, i) => day(i - 6));
  const values = week.map(date => data.history[date] || 0);
  const max = Math.max(1, ...values);
  return '<section class="weekView white"><div class="between"><h3>近 7 天</h3><small>学习 ' +
    values.filter(Boolean).length + ' 天</small></div><div class="activityBars">' +
    values.map((n, i) => '<div><strong>' + n + '</strong><div class="activityTrack"><i style="height:' +
      (100 * n / max) + '%"></i></div><small>' +
      (i === 6 ? '今天' : week[i].slice(5).replace('-', '/')) + '</small></div>').join('') +
    '</div><small>专项作答、大纲核对、自查和有作答的模考各记 1 次。另计独立听写和辨音练习。</small></section>';
}

function focusRow(area) {
  const rate = area.attempts ? Math.round(100 * area.right / area.attempts) + '%' : '未练';
  const detail = area.wrong || area.due ?
    '错题 ' + area.wrong + ' · 到期 ' + area.due : '已练 ' + area.tried + ' / ' + area.total;
  return button('focus:' + area.type,
    '<span class="focusName">' + shortNames[area.type] + '</span><div class="grow">' +
    '<div class="between"><small>' + detail + '</small><b>' + rate + '</b></div>' +
    bar(area.right, area.attempts || 1) + '</div><span class="focusCTA">练 6 题' + icon('right', 15) + '</span>',
    'focusRow');
}

function trainingReport() {
  const areas = studyAreas.map(areaSummary);
  const practiced = areas.filter(area => area.attempts);
  const priority = practiced.sort((a,b) => b.weight - a.weight)[0];
  const title = priority && (priority.wrong || priority.due || priority.right < priority.attempts)
    ? '建议先练' + shortNames[priority.type] : '按专项练习';
  return head('学习报告') + weeklyView() + sub(title, '<small>累计正确率</small>') +
    levelSwitch() + '<section class="white focusRows">' + areas.map(focusRow).join('') + '</section>' +
    '<p class="note">点击一行开始练习。先练错题和到期题，再补新题。正确率按该阶段专项答题次数计算。</p>' +
    coachTile() + syllabusReport() + examHistory();
}

function examHistory() {
  const all = [];
  for (const id of Object.keys(data.records || {})) {
    const list = data.records[id];
    list.forEach((record, index) => all.push({record, id: +id, index}));
  }
  const heading = sub('模考成绩', '<small>全部阶段 · 共 ' + all.length + ' 次</small>');
  if (!all.length) {
    return heading + button('xhub', '去做一套模拟卷' + icon('arr', 18), 'small full');
  }
  all.sort((a, b) => b.record.date.localeCompare(a.record.date) ||
    (b.record.time || 0) - (a.record.time || 0) || b.index - a.index);
  const rows = all.map(({id, record, index}) => {
    const total = record.l + record.r;
    const canOpen = data.papers[id] && data.papers[id].submitted && index === data.records[id].length - 1;
    const label = '<div class="grow"><div><b>' + paperName(id) + '</b> <small>' + enc(record.date) +
      '</small></div><small>听力 ' + record.l + '/25　阅读 ' + record.r + '/30</small></div>' +
      '<strong>' + total + '<small> /55</small></strong>';
    return canOpen ? button('xopen:' + id, label + icon('right', 16), 'resultRow') :
      '<div class="resultRow">' + label + '</div>';
  });
  return heading + '<div class="white">' + rows.slice(0, 5).join('') +
    (rows.length > 5 ? '<details><summary class="moreScores">更早的成绩</summary>' +
      rows.slice(5).join('') + '</details>' : '') +
    '</div><p class="note">显示客观题答对数。带箭头的最近一次答卷可查看解析。</p>';
}

// Rebuilding the list after an expiry must not submit a paper twice.
function settleExpiredPapers() {
  let changed = false;
  for (const key of Object.keys(data.papers || {})) {
    const paper = data.papers[key];
    if (paper.submitted || paper.deadline > Date.now() || !exams[key]) continue;
    recordSubmission(+key, paper);
    changed = true;
  }
  if (changed) save();
}

function recordSubmission(index, paper) {
  if (paper.submitted) return;
  paper.submitted = Math.min(paper.deadline, Date.now());
  const date = day(0, new Date(paper.submitted));
  if (!data.records) data.records = {};
  if (!data.records[index]) data.records[index] = [];
  data.records[index].push({
    date,
    time: paper.submitted,
    l: countCorrect(index, paper, 0, 25),
    r: countCorrect(index, paper, 25, 55)
  });
  if (completedCount(paper)) logStudy(date);
}

const paperSkills = [
  {label: '听力选择', first: 0, end: 20},
  {label: '听力填空', first: 20, end: 25},
  {label: '阅读理解', first: 25, end: 40},
  {label: '观点匹配', first: 40, end: 45},
  {label: '选词填空', first: 45, end: 55}
];

function reviewGroups(index) {
  const paper = data.papers[index];
  const groups = {errors: [], pending: [], flagged: []};
  const progress = (data.corrections || {})[index];
  const fixed = progress && progress.start === paper.start ? progress.fixed : {};
  exams[index].questions.forEach((q, i) => {
    if (paper.flags[i]) groups.flagged.push(i);
    if (isRight(q, paper.picks[i])) return;
    groups.errors.push(i);
    if (!fixed[i]) groups.pending.push(i);
  });
  return groups;
}

function recordCorrection(i, correct) {
  const q = getPaper().questions[i];
  if (isRight(q, session.picks[i])) return;
  if (!data.corrections) data.corrections = {};
  let entry = data.corrections[paperIndex];
  if (!entry || entry.start !== session.start) {
    entry = {start: session.start, fixed: {}};
    data.corrections[paperIndex] = entry;
  }
  if (correct) entry.fixed[i] = true;
  else delete entry.fixed[i];
  save();
}

function paperReviewLink() {
  const submitted = Object.keys(data.papers || {})
    .filter(i => data.papers[i].submitted)
    .sort((a, b) => data.papers[b].submitted - data.papers[a].submitted);
  let total = 0;
  const rows = [];
  for (const key of submitted) {
    const index = +key;
    const {pending, errors, flagged} = reviewGroups(index);
    if (!errors.length && !flagged.length) continue;
    total += pending.length;
    const line = (errors.length ? '已订正 ' + (errors.length - pending.length) + '/' + errors.length : '全部答对') +
      (flagged.length ? ' · 标记 ' + flagged.length : '');
    rows.push(button('xopen:' + key,
      '<div class="grow"><b>' + paperName(index) + '</b><small>' + line + '</small></div>' +
      '<span>' + (pending.length ? '待练 ' + pending.length : '查看复盘') + '</span>' + icon('right', 16),
      'resultRow'));
  }
  if (!rows.length) return '';
  return '<details class="paperReview white"><summary>模考错题与标记<span>' + total +
    ' 题待练</span></summary>' + rows.join('') + '</details>';
}

function paperBreakdown() {
  const groups = reviewGroups(paperIndex);
  const fixed = groups.errors.length - groups.pending.length;
  let result = sub('分项表现', '<small>本次原卷 · 答对数</small>') +
    '<section class="white breakdown">';
  paperSkills.forEach(({label, first, end}, index) => {
    const count = end - first;
    const missed = groups.errors.filter(i => i >= first && i < end).length;
    const pending = groups.pending.filter(i => i >= first && i < end).length;
    const labelCTA = pending ? '练 ' + pending + ' 题' : missed ? '已订正' : '全对';
    result += button('xskill:' + index,
      '<b>' + label + '</b>' + bar(count - missed, count) +
      '<span>' + (count - missed) + '/' + count + '</span><span class="skillAction">' +
      labelCTA + (pending ? icon('right', 13) : '') + '</span>',
      'skillRow', '', !pending);
  });
  result += '</section>';
  if (groups.errors.length) {
    result += '<div class="between corrected"><b>已订正 ' + fixed + ' / ' + groups.errors.length +
      '</b><small>错题含未答题</small></div>';
    if (groups.pending.length) {
      result += button('xpending', (fixed ? '继续订正' : '开始订正') + ' · 剩余 ' +
        groups.pending.length + ' 题' + icon('arr', 16), 'primary full correctNext');
    }
    result += button('xredo', '重练全部错题 · ' + groups.errors.length + ' 题', 'small full correctNext');
  }
  if (groups.flagged.length) {
    result += button('xmarked', icon('flag', 17) + '重练标记题 · ' +
      groups.flagged.length + ' 题', 'small full correctNext');
  }
  return result;
}

function redoSelection(kind) {
  const {errors, pending, flagged} = reviewGroups(paperIndex);
  if (kind === 'all') return errors;
  if (kind === 'marked') return flagged;
  if (kind === 'pending') return pending;
  const skill = paperSkills[kind];
  return pending.filter(i => i >= skill.first && i < skill.end);
}
