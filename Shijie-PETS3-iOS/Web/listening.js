'use strict';

const practiceSpeeds = [0.8, 0.9, 1, 1.2];
let dictation = null;

function nextSpeed(speed) {
  return practiceSpeeds[(practiceSpeeds.indexOf(speed) + 1) % practiceSpeeds.length];
}

function audioControls(playAction, group) {
  const exam = playAction === 'xplay';
  return '<div class="studyAudio">' +
    small(playAction, 'play', exam ? '播放材料' : '重听材料') +
    button('paperSpeed', (data.paperRate || 1) + '×', 'speed', '切换模考语速') +
    button('silence', icon('stop', 16), 'round', '停止播放') +
    (exam ? '' : button('dictate:' + group, '逐句精听', 'link dissect')) + '</div>';
}

function studySentences(text) {
  // Preserve the source punctuation, abbreviations and decimal numbers.
  const lines = [];
  const boundary = /[.?!]+["'”’]?\s+/g;
  let start = 0;
  let match;
  while ((match = boundary.exec(text))) {
    const part = text.slice(start, boundary.lastIndex).trim();
    if (/(?:\b(?:Mr|Mrs|Ms|Dr|St|Prof|e\.g|i\.e)|\b[A-Z])\.$/.test(part)) continue;
    if (/\b[ap]\.m\.$/i.test(part) && /^[a-z]/.test(text.slice(boundary.lastIndex))) continue;
    if (part) lines.push(part);
    start = boundary.lastIndex;
  }
  const last = text.slice(start).trim();
  if (last) lines.push(last);
  return lines;
}

function beginDictation(group) {
  const isBank = group === 'item';
  const source = isBank ? (bank[currentId]||syllabusBank[currentId]).passage : getPaper().groups[+group].text;
  stopSpeech();
  dictation = {
    lines: studySentences(source), index: 0, drafts: [], checked: [],
    refs: studySentences(source).map((_,i)=>isBank?'b.'+currentId+'.'+i:'m.'+paperIndex+'.'+group+'.'+i),
    assist:[],played:[],notes:[],
    speed: isBank ? rate : (data.paperRate || 1)
  };
  renderDictation();
}

function renderDictation() {
  const {lines, index, speed, drafts, checked} = dictation;
  const label = '逐句精听　' + (index + 1) + ' / ' + lines.length;
  sheet(label, '<div class="dictation">' +
    bar(index + 1, lines.length) +
    '<div class="studyAudio">' +
    button('linePlay', icon('play', 18) + '播放本句', 'primary compact') +
    button('lineRate', speed + '×', 'speed', '切换精听语速') +
    button('silence', icon('stop', 16), 'round', '停止播放') +
    '</div><textarea id="heard" lang="en" maxlength="500" autocomplete="off" spellcheck="false" ' +
    'placeholder="写下听到的英文，或直接查看原句" aria-label="本句听写">' + enc(drafts[index]) +
    '</textarea><div class="between">' + button('lineShow', '查看原句', 'link') +
    button('lineCheck', '核对听写', 'small') + '</div>' +
    '<div id="comparison" aria-live="polite"></div><div class="lineNav">' +
    button('lineMove:-1', icon('left',16) + '上一句', 'small', '', index === 0) +
    (index + 1 < lines.length ? button('lineMove:1', '下一句' + icon('right',16), 'small') :
      button('close', '结束精听', 'primary compact')) + '</div></div>');
  $('heard').oninput = event => {
    drafts[index] = event.target.value;
    checked[index] = false;
    $('comparison').innerHTML = '';
  };
  if (checked[index]) compareLine(checked[index],true);
}

function tokens(line) {
  return line.toLowerCase().replace(/’/g, "'").match(/[a-z0-9]+(?:['.][a-z0-9]+)*/g) || [];
}

// Use an ordered match so one omission does not mark every word after it as incorrect.
function lineMatch(reference, typed) {
  const expected = tokens(reference);
  const actual = tokens(typed);
  const rows = Array.from({length: expected.length + 1}, () => new Uint16Array(actual.length + 1));
  for (let i = 1; i <= expected.length; i++) {
    for (let j = 1; j <= actual.length; j++) {
      rows[i][j] = expected[i - 1] === actual[j - 1] ?
        rows[i - 1][j - 1] + 1 : Math.max(rows[i - 1][j], rows[i][j - 1]);
    }
  }
  let i = expected.length, j = actual.length;
  const missing = [], extra = [];
  while (i || j) {
    if (i && j && expected[i - 1] === actual[j - 1]) {
      i--;
      j--;
    } else if (i && (!j || rows[i - 1][j] >= rows[i][j - 1])) {
      missing.unshift(expected[--i]);
    } else {
      extra.unshift(actual[--j]);
    }
  }
  return {missing, extra};
}

function compareLine(mode,restoring=false) {
  const {index, lines, drafts, checked} = dictation;
  const text = lines[index];
  let note = '',correct=false;
  if (mode === 'check') {
    const typed = drafts[index] || '';
    if (!tokens(typed).length) {
      $('comparison').innerHTML = '<p>请先输入听到的英文。</p>';
      return;
    }
    const {missing, extra} = lineMatch(text, typed);
    correct=!missing.length&&!extra.length;
    if (correct) note = '<b>单词和顺序都正确</b>';
    if (missing.length) note += '<p>再听这些词　' + enc(missing.join(' · ')) + '</p>';
    if (extra.length) note += '<p>核对你的用词　' + enc(extra.join(' · ')) + '</p>';
  }
  if(!restoring)dictation.notes[index]=saveListen(correct,mode==='show');
  if(!correct&&mode==='check')note+=button('lineFocus','慢听漏词附近','link');
  note+='<p class="fpHint">'+enc(dictation.notes[index])+'</p>';
  checked[index] = mode;
  $('comparison').innerHTML = '<div class="heardResult"><small>原句</small><p lang="en">' +
    enc(text) + '</p>' + note + '</div>';
}

function lineAction(action, id) {
  if (!dictation) return;
  if (action === 'lineFocus')return listenFocus();
  if (action === 'lineCheck') return compareLine('check');
  if (action === 'lineShow') return compareLine('show');
  if (action === 'lineMove') {
    const index = dictation.index + Number(id);
    if (index < 0 || index >= dictation.lines.length) return;
    stopSpeech();
    dictation.index = index;
    renderDictation();
    return;
  }
  if (action === 'lineRate') {
    dictation.speed = nextSpeed(dictation.speed);
    document.querySelector('.dictation .speed').textContent = dictation.speed + '×';
  }
  dictation.played[dictation.index]=true;
  say(dictation.lines[dictation.index], dictation.speed);
}
