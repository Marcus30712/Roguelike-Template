/* ── 설정 ── 설정을 더할 때는 shell.html의 맞는 묶음에 .srow 한 줄로. 켬/끔은 체크 칸, 고르기는 <select>로 두면 아래가 모습을 입힌다 */
const SET_TABS = ['base', 'view', 'save', 'app'];

let setTab = 'base';

function showSetTab(k) {
  setTab = k;
  for (const id of SET_TABS) {
    $('#pane-' + id).hidden = id !== k;
    $('#tab-' + id).setAttribute('aria-selected', String(id === k));
  }
  if (modal === 'settings') $('#overlay').scrollTop = 0;
}

for (const id of SET_TABS) $('#tab-' + id).onclick = () => showSetTab(id);

function setTabNames() {
  $('#tab-base').textContent = _t('기본|탭');
  $('#tab-view').textContent = _t('화면|탭');
  $('#tab-save').textContent = _t('저장|탭');
  $('#tab-app').textContent = _t('앱|탭');
}

/* 크기 막대: 옆의 숫자와 막대의 붉은 자리. 브라우저가 그리는 막대는 기기마다 달라 한지 위에서 빈 자리가 안 보이기도 해서 직접 그린다 */
function barMark(id, v) {
  $(id + 'N').textContent = v;
  $(id).style.setProperty('--v', v);
}

/* 나란한 단추를 누름 = <select>에서 그 값을 고름. 아니라고 하면(「진하게」) <select>가 되돌린 값을 다시 읽는다 */
function segPick(sel, v) {
  if (sel.value === v) return;
  sel.value = v;
  sel.onchange({
    target: sel
  });
  segMark(sel);
}

function segMark(sel) {
  const s = sel._seg;
  if (!s) return;
  if (s.dataset.sw) s.setAttribute('aria-checked', String(sel.value === 'on'));
  else for (const b of s.children) b.setAttribute('aria-pressed', String(b.value === sel.value));
}

/* 켬·끔 둘뿐이면 스위치 하나, 아니면 나란한 단추. 글은 <option>에서 읽으므로 언어를 바꾸면 다시 그린다 */
function segDraw(sel) {
  const name = sel.closest('.srow').querySelector('.nm').firstChild.textContent.trim(),
    O = [...sel.options],
    sw = O.length === 2 && O.every(o => o.value === 'on' || o.value === 'off');
  if (sel._seg) sel._seg.remove();
  const s = (sel._seg = document.createElement(sw ? 'button' : 'div'));
  s.className = sw ? 'sw' : 'seg';
  s.setAttribute('aria-label', name);
  if (sw) {
    s.type = 'button';
    s.dataset.sw = '1';
    s.setAttribute('role', 'switch');
    s.onclick = () => segPick(sel, sel.value === 'on' ? 'off' : 'on');
  } else {
    s.setAttribute('role', 'group');
    for (const o of O) {
      const b = document.createElement('button');
      b.type = 'button';
      b.value = o.value;
      b.textContent = o.textContent;
      if (o.lang) b.lang = o.lang;
      b.onclick = () => segPick(sel, o.value);
      s.appendChild(b);
    }
  }
  sel.hidden = true;
  sel.after(s);
  segMark(sel);
}

function segAll() {
  for (const sel of document.querySelectorAll('#settings select')) segDraw(sel);
}

function openSettings(from) {
  prevScreen = from;
  if (modal !== 'settings') setTab = 'base';
  diagRender();
  saveUndoShow();
  homeUI();
  const s = meta.set;
  {
    const L = $('#setLang');
    if (L) L.value = LANG;
  }
  $('#setVol').value = s.vol;
  $('#setBgm').value = s.bgm;
  barMark('#setVol', s.vol);
  barMark('#setBgm', s.bgm);
  $('#setShake').checked = s.shake;
  $('#setNums').checked = s.nums;
  $('#setFlash').checked = s.flash;
  $('#setFxA').value = String(s.fxA);
  $('#setScale').value = s.scale;
  $('#setVfx').value = s.vfx;
  $('#setFeel').value = s.feel;
  {
    const r = $('#setRefine');
    if (r) r.value = s.refine;
  }
  $('#setEnt').value = String(entOff ? 1 : s.ent);
  entNote();
  $('#setJoy').checked = s.joy;
  $('#setPerf').value = s.perf;
  $('#setFps').checked = s.fps;
  perfNote();
  if (modal !== 'settings') UPD.st = UPD.st === 'get' ? 'get' : '';
  // 앞서 확인한 대답은 지움
  updDraw();
  setTabNames();
  segAll();
  showSetTab(setTab);
  show('settings');
  $('#overlay').scrollTop = 0;
}

function entNote() {
  $('#setEntNote').textContent = entOff
    ? _t('화면이 느려져 기본 크기로 돌렸습니다. 2배를 누르면 다시 켭니다')
    : _t('보이는 넓이와 맞는 범위는 그대로');
}

function perfNote() {
  const n = $('#perfNote');
  if (n)
    n.textContent =
      meta.set.perf === 'auto' ? (autoLow ? _t('느려져서 절약으로 도는 중') : _t('지금 고화질 · 느려지면 절약')) : '';
}

function bindSettings() {
  const s = meta.set,
    save = () => {
      saveMeta();
    };
  $('#diagCopy').onclick = diagCopy;
  $('#diagClear').onclick = () => {
    diagClear();
    diagRender(_t('지웠습니다'));
  };
  $('#setVol').oninput = e => {
    s.vol = +e.target.value;
    barMark('#setVol', s.vol);
    save();
  };
  $('#setVol').onchange = () => {
    initAudio();
    snd(660, 0.1, 'triangle');
  };
  $('#setBgm').oninput = e => {
    s.bgm = +e.target.value;
    barMark('#setBgm', s.bgm);
    save();
  };
  $('#setShake').onchange = e => {
    s.shake = e.target.checked;
    save();
  };
  $('#setNums').onchange = e => {
    s.nums = e.target.checked;
    save();
  };
  $('#setFlash').onchange = e => {
    s.flash = e.target.checked;
    save();
  };
  $('#setFxA').onchange = e => {
    const v = +e.target.value;
    s.fxA = v === 0.7 || v === 0.4 ? v : 1;
    save();
  };
  $('#setScale').onchange = e => {
    s.scale = e.target.value;
    save();
    resize();
  };
  $('#setEnt').onchange = e => {
    const v = +e.target.value;
    s.ent = v === 2 ? 2 : 1;
    entOff = false;
    entNote();
    save();
    resize();
  };
  $('#setJoy').onchange = e => {
    s.joy = e.target.checked;
    save();
  };
  $('#setVfx').onchange = e => {
    const v = e.target.value;
    s.vfx = ['on', 'soft', 'off'].includes(v) ? v : 'on';
    VFXS.dk.key = '';
    save();
  };
  $('#setFeel').onchange = e => {
    s.feel = ['full', 'soft', 'off'].includes(e.target.value) ? e.target.value : 'full';
    feReset();
    save();
  };
  $('#setRefine').onchange = e => {
    s.refine = e.target.value === 'off' ? 'off' : 'on';
    refreshSlots();
    save();
  };
  $('#setPerf').onchange = e => {
    s.perf = e.target.value;
    autoLow = false;
    save();
    applyPerf();
    resize();
    perfNote();
  };
  $('#setFps').onchange = e => {
    s.fps = e.target.checked;
    save();
  };
}

$('#setBtn').onclick = () => openSettings('title');

$('#pauseSet').onclick = () => openSettings('pause');

$('#setBack').onclick = () => {
  if (prevScreen === 'pause') show('pause');
  else {
    renderTitle();
    show('title');
  }
};

bindSettings();

/* 홈 화면 앱: 오프라인 캐시 (https 배포에서만) */
if (
  'serviceWorker' in navigator &&
  (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')
) {
  addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}

/* v19.8 저장 코드: 복사는 지금 진행을 글상자에 채워 클립보드로(안 되면 글상자를 골라 둠), 불러오기는 글상자의 코드를 확인한 뒤 다시 시작 */
$('#saveCodeCopy').onclick = () => {
  const a = $('#saveCodeText'),
    n = $('#saveCodeN'),
    code = saveCode();
  a.value = code;
  copyText(
    a,
    code,
    () => (n.textContent = _t('복사했습니다. 메모 앱 같은 곳에 붙여 두세요')),
    () => (n.textContent = _t('글상자를 길게 눌러 복사하세요'))
  );
};

/* v20.7 불러오기 흐름 하나(저장 코드 글상자·저장 파일이 함께 씀): 'bad' 맞지 않음 · 'cancel' 아니요 · 'ok' 바꿈(부른 쪽이 다시 시작) · 'fail' */
function saveLoadFlow(code) {
  const s = saveDecode(code);
  if (!s) return 'bad';
  if (
    !confirm(
      _t(
        '이 코드의 진행({coin} {n}{coinU})으로 바꾸고 다시 시작합니다. 지금 진행은 설정 → 「저장」의 「불러오기 전으로」로 되돌릴 수 있습니다. 바꿀까요?',
        {
          n: Math.floor(+s.coins || 0)
        }
      )
    )
  )
    return 'cancel';
  return saveImport(code) ? 'ok' : 'fail';
}

$('#saveCodeLoad').onclick = () => {
  const n = $('#saveCodeN'),
    r = saveLoadFlow($('#saveCodeText').value);
  if (r === 'ok') location.reload();
  else if (r === 'bad') n.textContent = _t('저장 코드가 맞지 않습니다 ({h}로 시작하는 글 전체를 붙여넣으세요)', {h: SAVE_CODE_HEAD});
  else if (r === 'fail') n.textContent = _t('불러오지 못했습니다');
};

/* v20.7 저장 파일 내보내기·가져오기 */
$('#saveFileOut').onclick = () => {
  const n = $('#saveFileN'),
    name = saveFileName();
  try {
    const url = URL.createObjectURL(
        new Blob([saveFileText()], {
          type: 'text/plain'
        })
      ),
      a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    n.textContent = _t('내보냈습니다: {name} · 다른 기기에서는 「저장 가져오기」로 이 파일을 고르세요', {
      name
    });
  } catch (e) {
    n.textContent = _t('파일로 내보내지 못했습니다. 아래 「저장 코드」를 쓰세요');
  }
};

$('#saveFileIn').onclick = () => {
  const p = $('#saveFilePick');
  p.value = '';
  p.click();
};

$('#saveFilePick').onchange = e => {
  const f = e.target.files && e.target.files[0],
    n = $('#saveFileN');
  if (!f) return;
  const go = t => {
    const r = saveLoadFlow(saveFileCode(t) || '');
    if (r === 'ok') location.reload();
    else if (r === 'bad') n.textContent = _t('이 게임의 저장 파일이 아닙니다');
    else if (r === 'fail') n.textContent = _t('불러오지 못했습니다');
  };
  if (f.size > 2e6) return void (n.textContent = _t('이 게임의 저장 파일이 아닙니다'));
  const rd = new FileReader();
  rd.onload = () => go(String(rd.result || ''));
  rd.onerror = () => (n.textContent = _t('파일을 읽지 못했습니다'));
  rd.readAsText(f);
};

/* v20.7 오프라인 표시 · 홈 화면에 추가 */
let swReady = false,
  installEv = null;

if ('serviceWorker' in navigator && navigator.serviceWorker.ready)
  navigator.serviceWorker.ready.then(
    () => {
      swReady = true;
      homeUI();
    },
    () => {}
  );

addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installEv = e;
  homeUI();
});

addEventListener('appinstalled', () => {
  installEv = null;
  homeUI();
});

function homeUI() {
  try {
    homeUIDraw();
  } catch (e) {}
}

function homeUIDraw() {
  const L = typeof location !== 'undefined' ? location : {},
    st = offlineState({
      proto: L.protocol,
      host: L.hostname,
      sw: 'serviceWorker' in navigator,
      ready: swReady
    }),
    o = $('#offlineN');
  o.textContent =
    st === 'ready'
      ? _t('✓ 오프라인 준비 완료 · 인터넷 없이도 열립니다')
      : st === 'wait'
        ? _t('오프라인 준비 중… (한 번 연 뒤 잠시 기다리면 됩니다)')
        : _t('이 주소에서는 오프라인을 쓸 수 없습니다 (플레이 사이트 주소로 열면 됩니다)');
  o.className = st === 'ready' ? 'ok' : '';
  const k = homeKind({
      ua: navigator.userAgent || '',
      standalone: !!((window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone),
      prompt: !!installEv,
      touch: navigator.maxTouchPoints || 0
    }),
    T = {
      app: _t('홈 화면 앱으로 실행 중입니다. 진행은 이 앱 안에 저장됩니다.'),
      'ios-safari': _t('아이폰·아이패드 사파리에서는 홈 화면에 추가해 두면 앱처럼 열리고 기록도 더 안전합니다.'),
      'ios-other': _t(
        '아이폰·아이패드에서는 사파리에서만 홈 화면에 추가할 수 있습니다. 이 주소를 사파리로 열어 주세요.'
      ),
      prompt: _t('홈 화면(또는 바탕 화면)에 추가하면 앱처럼 한 화면으로 열리고, 인터넷 없이도 할 수 있습니다.'),
      manual: _t('브라우저 메뉴(⋮)에서 「홈 화면에 추가」 또는 「앱 설치」를 고르면 앱처럼 열립니다.')
    };
  $('#a2hsN').textContent = T[k];
  const b = $('#a2hsBtn');
  b.hidden = k === 'app' || k === 'manual' || k === 'ios-other';
  b.textContent = k === 'prompt' ? _t('추가하기') : _t('방법 보기');
  b.dataset.k = k;
  if (k !== 'ios-safari') $('#a2hsSteps').hidden = true;
}

$('#a2hsBtn').onclick = () => {
  const b = $('#a2hsBtn');
  if (b.dataset.k === 'prompt' && installEv) {
    const ev = installEv;
    installEv = null;
    ev.prompt();
    (ev.userChoice || Promise.resolve()).then(homeUI, homeUI);
  } else $('#a2hsSteps').hidden = !$('#a2hsSteps').hidden;
};

/* v20.4 저장 코드를 불러오기 전 진행으로 되돌리기: 되돌릴 진행이 있을 때만 단추를 보임 */
function saveUndoShow() {
  let has = false;
  try {
    has = !!saveParse(localStorage.getItem(SAVE_UNDO) || 'null');
  } catch (e) {}
  $('#saveCodeUndo').hidden = !has;
  if (has) $('details.savecode').open = true;
}

$('#saveCodeUndo').onclick = () => {
  if (!confirm(_t('저장 코드를 불러오기 전의 진행으로 되돌리고 다시 시작합니다. 되돌릴까요?'))) return;
  if (saveImportUndo()) location.reload();
  else $('#saveCodeN').textContent = _t('되돌릴 진행이 없습니다');
};

$('#resetBtn').onclick = () => {
  if (
    !confirm(
      _t('엽전·과업·해금·본부·기록관을 모두 지우고 처음(선비만)부터 다시 시작합니다. 되돌릴 수 없습니다. 지울까요?')
    )
  )
    return;
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch (e) {}
  location.reload();
};
