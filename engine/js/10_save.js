/* 설화 기록 바로잡기: 빠진 칸 채우기, 조각 0~3, 완주한 설화의 빛깔만 인정 */
/* 저장 값의 모양이 틀어져도(문자열·숫자·배열) 객체로 바로잡는다. 완주 기록은 숫자 best·n이 있는 것만 남긴다 */
function plainObj(o) {
  return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
}

const SAVE_KEY = GAME.saveKey,
  SAVE_BAK = SAVE_KEY + '-bak',
  SAVE_BROKEN = SAVE_KEY + '-broken',
  SAVE_UNDO = SAVE_KEY + '-undo';

// v20.4 저장 코드를 불러오기 전 진행
/* v19.8 저장 지키기: 제대로 읽힌 저장은 -bak 칸에 한 벌 더 둔다. 읽을 수 없는 저장은 지우지 않고 -broken 칸에 옮긴 뒤 -bak으로 시작한다
   (예전에는 깨진 저장을 만나면 새 저장으로 시작해 곧바로 덮어써, 진행이 영영 사라졌다) */
function saveParse(raw) {
  try {
    const s = JSON.parse(raw);
    return plainObj(s) === s ? s : null;
  } catch (e) {
    return null;
  }
}

let meta = {
    coins: 0,
    up: {},
    best: null
  },
  saveRescue = null;

// saveRescue: 'bak'(백업으로 살림)·'none'(백업도 없음) → 시작 화면 안내
{
  let raw = null;
  try {
    raw = localStorage.getItem(SAVE_KEY);
  } catch (e) {}
  if (raw != null && !raw.trim()) raw = null;
  const s = raw == null ? null : saveParse(raw);
  if (s) {
    meta = Object.assign(meta, s);
    try {
      localStorage.setItem(SAVE_BAK, raw);
    } catch (e) {}
  } else if (raw != null) {
    try {
      localStorage.setItem(SAVE_BROKEN, raw);
    } catch (e) {}
    let bkRaw = null;
    try {
      bkRaw = localStorage.getItem(SAVE_BAK);
    } catch (e) {}
    const bk = bkRaw == null ? null : saveParse(bkRaw);
    if (bk) {
      meta = Object.assign(meta, bk);
      try {
        localStorage.setItem(SAVE_KEY, bkRaw);
      } catch (e) {}
    }
    saveRescue = bk ? 'bak' : 'none';
  }
}

// 본 칸도 백업으로 바로 되돌림
meta.up = meta.up || {};

meta.stats = meta.stats || {};

meta.seen = meta.seen || {};

// v21.2 흉괘를 낀 채 깬 종류
/* 설정 기본값 합치기(옛 저장에 없는 칸은 기본값 · 있는 값은 그대로) — v21.0 배경음 bgm 60 */
function metaSetDefaults(set) {
  return Object.assign(
    {
      vol: 70,
      bgm: 60,
      shake: true,
      nums: true,
      flash: true,
      scale: 'mid',
      joy: true,
      perf: 'auto',
      fps: false,
      fxA: 1,
      vfx: 'on',
      feel: 'full',
      refine: 'on'
    },
    set || {}
  );
}

meta.set = metaSetDefaults(meta.set);

/* 설정 값 바로잡기: 고를 수 있는 값이 아니면 기본으로 */
/* v17.1 2배 정밀 그리기: 캐릭터·요괴 크기가 기본이 아니고, 절약 모드가 아니고, 느려짐으로 끄지 않았을 때 */
function hdOn() {
  return meta.set.ent > 1 && !LOW && !entOff;
}

/* v17.1 그림 배율: 펫(인자 없음)은 설정값, 퇴마사·견습·전우치는 13_render의 heroK(1.5배까지), 새 그림의 졸개와 보스의 분신도 1.5배까지, 따로 그리는 큰 보스는 1배. 판정(r)은 건드리지 않는다 */
function entK(e) {
  if (!hdOn()) return 1;
  const k = meta.set.ent;
  if (!e) return k;
  if (newElite(e.kind)) return 1;
  if (e.boss) {
    if (e.big || (e.boss && bigBoss(e.kind))) return 1;
    return Math.min(k, 1.5);
  }
  return newMob(e.kind) ? Math.min(k, 1.5) : k;
}

// 보스의 분신도 보스처럼
function normSet() {
  const t = meta.set;
  if (!['on', 'soft', 'off'].includes(t.vfx)) t.vfx = 'on';
  if (!['full', 'soft', 'off'].includes(t.feel)) t.feel = 'full';
  if (!['on', 'off'].includes(t.refine)) t.refine = 'on';
  if (![1, 0.7, 0.4].includes(t.fxA)) t.fxA = 1;
  if (![1, 2].includes(t.ent)) t.ent = 1;
}

normSet();

let entOff = false;

// v17.1 느려짐 감지가 이번 실행에서 캐릭터·요괴 크기를 끈 상태(저장값은 그대로)
let LOW = false,
  autoLow = false;

const CAP = {
  p: 420,
  n: 240,
  e: 300
};

function applyPerf() {
  LOW = meta.set.perf === 'low' || (meta.set.perf === 'auto' && autoLow);
  CAP.p = LOW ? 140 : 420;
  CAP.n = LOW ? 60 : 240;
  CAP.e = LOW ? 200 : 300;
}

applyPerf();

meta.unl = [...new Set([...(meta.unl || []), ...(GAME.start || Object.keys(CHARS)).map(id => 'char:' + id)])];

meta.extra = meta.extra || {
  rr: 0,
  sk: 0,
  bn: 0
};

meta.upB = meta.upB || {};

/* v20.1 주소에 ?seed=숫자를 붙이면 모든 판을 그 씨앗으로 시작한다(오류 기록의 씨앗으로 같은 판을 다시 보기) */
let URL_SEED = null;

try {
  const m = /[?&]seed=(\d+)/.exec(location.search);
  if (m) URL_SEED = Number(m[1]) >>> 0;
} catch (e) {}

function saveMeta() {
  try {
    const prev = localStorage.getItem(SAVE_KEY);
    if (prev != null && saveParse(prev)) localStorage.setItem(SAVE_BAK, prev);
  } catch (e) {}
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(meta));
  } catch (e) {}
}

/* v19.8 저장 코드: 진행 전체를 「게임 머리말:」+base64(UTF-8 JSON) 글자로. 브라우저 저장이 지워져도, 다른 기기에서도 붙여넣어 이어 한다 */
const SAVE_CODE_HEAD = GAME.id.toUpperCase().replace(/[^A-Z0-9]/g, '') + '1:'; // 게임마다 달라, 다른 게임의 코드는 읽지 않는다

function saveCode() {
  const u = new TextEncoder().encode(JSON.stringify(meta));
  let s = '';
  for (const c of u) s += String.fromCharCode(c);
  return SAVE_CODE_HEAD + btoa(s);
}

function saveDecode(code) {
  const t = String(code || '').replace(/\s+/g, '');
  if (!t.startsWith(SAVE_CODE_HEAD) || t.length === SAVE_CODE_HEAD.length) return null;
  try {
    const bin = atob(t.slice(SAVE_CODE_HEAD.length));
    return saveParse(
      new TextDecoder('utf-8', {
        fatal: true
      }).decode(Uint8Array.from(bin, c => c.charCodeAt(0)))
    );
  } catch (e) {
    return null;
  }
}

/* v20.7 저장 파일: 내용은 저장 코드 그대로(메모 앱을 거쳐 앞뒤 글·줄바꿈·BOM이 붙어도 머리말부터 읽음) */
function saveFileName(d = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${GAME.title.replace(/[\\/:*?"<>|]/g, '')}-저장-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.txt`;
}

function saveFileText() {
  return saveCode() + '\n';
}

function saveFileCode(text) {
  const t = String(text || '').replace(/^﻿/, ''),
    i = t.indexOf(SAVE_CODE_HEAD);
  if (i < 0) return null;
  const m = t.slice(i + SAVE_CODE_HEAD.length).match(/^[A-Za-z0-9+/=\s]*/);
  return SAVE_CODE_HEAD + m[0].replace(/\s+/g, '');
}

/* v20.7 홈 화면에 추가: 기기 판별. app 이미 홈 화면 앱 · ios-safari 세 단계 안내 · ios-other 사파리로 열기 · prompt 설치 창 · manual 브라우저 메뉴 */
function homeKind({ua = '', standalone = false, prompt = false, touch = 0} = {}) {
  if (standalone) return 'app';
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch > 1);
  if (ios)
    return /Safari\//.test(ua) &&
      !/CriOS|FxiOS|EdgiOS|OPiOS|KAKAOTALK|NAVER|Line\/|Instagram|FBAN|FBAV|DaumApps/.test(ua)
      ? 'ios-safari'
      : 'ios-other';
  return prompt ? 'prompt' : 'manual';
}

/* v20.7 오프라인 표시: 홈 화면 앱 캐시(sw.js)는 https·localhost에서만 */
function offlineState({proto = '', host = '', sw = false, ready = false} = {}) {
  if (!sw || !(proto === 'https:' || host === 'localhost' || host === '127.0.0.1')) return 'none';
  return ready ? 'ready' : 'wait';
}

/* 맞는 코드면 본 칸에 넣는다(다시 불러오면 바로잡기·옮기기를 그대로 거친다). 틀린 코드는 아무것도 건드리지 않는다 */
function saveImport(code) {
  const s = saveDecode(code);
  if (!s) return false;
  try {
    const prev = localStorage.getItem(SAVE_KEY);
    if (prev != null && saveParse(prev)) localStorage.setItem(SAVE_UNDO, prev);
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
    return true;
  } catch (e) {
    return false;
  }
}

/* v20.4 저장 코드 불러오기 되돌리기: -undo 칸의 진행을 본 칸으로(다시 불러오면 그대로 이어 감). 되돌릴 것이 없으면 false */
function saveImportUndo() {
  try {
    const u = localStorage.getItem(SAVE_UNDO);
    if (u == null || !saveParse(u)) return false;
    localStorage.setItem(SAVE_KEY, u);
    localStorage.removeItem(SAVE_UNDO);
    return true;
  } catch (e) {
    return false;
  }
}

/* ======================= 멈춤 기록 (v17.3) =======================
   휴대폰에서 「멈췄다」는 신고를 확인하려고, 멈춤 징후와 오류를 이 기기에만 적어 둔다(바깥으로 보내지 않음).
   게임 저장과 다른 칸에 최근 20건. 같은 종류·문구는 한 판에 한 번. 설정 → 오류 기록에서 복사·지우기. */
const GAME_VER = GAME.ver,
  DIAG_KEY = GAME.saveKey + '-diag',
  DIAG_MAX = 20;

let DIAG = {
  log: [],
  hb: null
};

try {
  const d = JSON.parse(localStorage.getItem(DIAG_KEY) || 'null');
  if (d && typeof d === 'object' && !Array.isArray(d)) {
    DIAG.log = Array.isArray(d.log) ? d.log.filter(e => e && typeof e === 'object').slice(-DIAG_MAX) : [];
    DIAG.hb = d.hb && typeof d.hb === 'object' ? d.hb : null;
  }
} catch (e) {}

const diagSeen = new Set();

let diagStuck = 0,
  diagNoScr = 0,
  diagLastT = null,
  diagHbT = 0;

function diagSave() {
  try {
    localStorage.setItem(DIAG_KEY, JSON.stringify(DIAG));
  } catch (e) {}
}

function diagNow() {
  const d = new Date(),
    z = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}`;
}

function diagState() {
  try {
    const vis = [...document.querySelectorAll('.screen')].filter(x => !x.hidden).map(x => x.id);
    return G
      ? {
          seed: G.seed,
          cid: G.cid,
          stage: G.stage + 1,
          lvl: G.P.lvl,
          tier: G.P.tier,
          t: Math.round(G.time),
          modal,
          vis,
          over: !!G.over,
          en: G.enemies.length,
          fx: G.fx.length,
          low: LOW,
          ent: meta.set.ent,
          hd: hdOn(),
          fps: Math.round(fpsV)
        }
      : {
          modal,
          vis
        };
  } catch (e) {
    return {
      err: String(e)
    };
  }
}

function diagNote(kind, msg = '', extra) {
  const k = kind + '|' + msg;
  if (diagSeen.has(k)) return;
  diagSeen.add(k);
  DIAG.log.push(
    Object.assign(
      {
        at: diagNow(),
        ver: GAME_VER,
        kind,
        msg: String(msg).slice(0, 300),
        st: diagState()
      },
      extra || {}
    )
  );
  if (DIAG.log.length > DIAG_MAX) DIAG.log.splice(0, DIAG.log.length - DIAG_MAX);
  diagSave();
}

function diagErr(kind, e) {
  const m = e && e.message ? e.message : String(e);
  const at =
    e && e.stack
      ? String(e.stack)
          .split('\n')
          .slice(0, 3)
          .map(x => x.trim())
          .join(' < ')
          .slice(0, 300)
      : '';
  diagNote(
    kind,
    m,
    at
      ? {
          at_code: at
        }
      : undefined
  );
}

function diagDevice() {
  const sc = typeof screen !== 'undefined' ? screen : {};
  return (
    _t('{userAgent} · 화면 {innerWidth}×{innerHeight} · 화질 {p}', {
      userAgent: navigator.userAgent,
      innerWidth: innerWidth,
      innerHeight: innerHeight,
      p: window.devicePixelRatio || 1
    }) +
    (sc.width
      ? _t(' · 기기 {width}×{height}', {
          width: sc.width,
          height: sc.height
        })
      : '')
  );
}

function diagText() {
  if (!DIAG.log.length) return '';
  return [
    _t('조선 진혼록 {GAME_VER} 오류 기록 · {p}', {
      GAME_VER: GAME_VER,
      p: diagNow()
    }),
    _t('기기: {p}', {
      p: diagDevice()
    }),
    ...DIAG.log.map(
      (e, i) =>
        `${i + 1}. [${e.at} ${e.ver}] ${e.kind}${e.msg ? ': ' + e.msg : ''}${e.at_code ? ' @ ' + e.at_code : ''} | ${JSON.stringify(e.st)}`
    )
  ].join('\n');
}

function diagClear() {
  DIAG.log = [];
  diagSeen.clear();
  diagSave();
}

function diagRender(msg) {
  const n = DIAG.log.length,
    t = $('#diagText');
  if (t) t.value = diagText();
  const c = $('#diagN');
  if (c)
    c.textContent =
      msg ||
      (n
        ? _t('기록 {n}건', {
            n: n
          })
        : _t('기록 없음'));
  const cp = $('#diagCopy'),
    cl = $('#diagClear');
  if (cp) cp.disabled = !n;
  if (cl) cl.disabled = !n;
  const mo = $('#diagMore');
  if (mo) mo.hidden = !n;
}

/* v23.4.1 글 복사(오류 기록·저장 코드가 함께 씀): 클립보드로 → 막혔거나 없으면 글상자를 골라 예전 방식으로 한 번 더 → 그래도 안 되면 골라 둔 채 bad(길게 눌러 복사하라는 안내).
   다른 앱 안에서 연 창이나 http 주소에서는 클립보드가 없거나 막혀 있을 수 있다 */
function copyText(box, t, good, bad) {
  const pick = () => {
    let done = false;
    try {
      box.focus();
      box.select();
      box.setSelectionRange(0, t.length);
      done = document.execCommand('copy');
    } catch (e) {}
    (done ? good : bad)();
  };
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).then(good, pick);
      return;
    }
  } catch (e) {}
  pick();
}

/* 보이는 글 그대로 복사. 안내만 바꾼다(글상자를 다시 채우면 골라 둔 것이 풀린다) */
function diagCopy() {
  const box = $('#diagText'),
    t = box.value || diagText(),
    say = s => ($('#diagN').textContent = s);
  if (!t) return;
  copyText(
    box,
    t,
    () => say(_t('복사했습니다')),
    () => say(_t('글상자를 길게 눌러 복사하세요'))
  );
}

/* 매 장면: 진행 멈춤(창 없이 3초 넘게 시간 정지)·창 없음(2초)·긴 끊김(보이는 동안 한 장면 3초 넘게)·5초마다 마지막 상태 */
function diagWatch(raw) {
  if (document.hidden) return;
  if (raw > 3000 && raw < 600000 && G && !G.over && !modal) diagNote('긴 끊김', Math.round(raw) + 'ms');
  if (G && !G.over && !modal) {
    if (diagLastT === G.time) {
      diagStuck += raw;
      if (diagStuck > 3000) diagNote('진행 멈춤', '창 없이 3초 넘게 게임 시간이 흐르지 않음');
    } else diagStuck = 0;
    diagLastT = G.time;
  } else {
    diagStuck = 0;
    diagLastT = null;
  }
  if (modal && modal !== 'freeze') {
    const sc = document.getElementById(modal);
    if (sc && sc.hidden) {
      diagNoScr += raw;
      if (diagNoScr > 2000) diagNote('창 없음', modal);
    } else diagNoScr = 0;
  } else diagNoScr = 0;
  diagHbT += raw;
  if (diagHbT > 5000) {
    diagHbT = 0;
    DIAG.hb = {
      at: diagNow(),
      playing: !!(G && !G.over),
      hidden: false,
      clean: false,
      st: diagState()
    };
    diagSave();
  }
}

/* 지난 실행이 게임 중에 갑자기 끝났는지(앱 전환으로 숨긴 뒤 끝난 것은 뺀다) */
{
  const hb = DIAG.hb;
  if (hb && hb.playing && !hb.hidden && !hb.clean)
    diagNote('게임 중 끊김', '지난 실행이 게임 중에 끝남(멈춤·강제 종료 가능성)', {
      st: hb.st,
      last: hb.at
    });
  DIAG.hb = null;
  diagSave();
}

if (saveRescue)
  diagNote(
    '저장 복구',
    saveRescue === 'bak'
      ? '읽을 수 없는 저장 → 지난번 백업으로 시작 (원본은 ' + SAVE_BROKEN + ')'
      : '읽을 수 없는 저장 · 백업 없음 → 새로 시작 (원본은 ' + SAVE_BROKEN + ')'
  );

// v19.8
/* v20.9 오류 사건 → [종류, 내용]. 다른 곳에서 온 스크립트(사파리 확장 프로그램·브라우저 기능 등)의 오류는
   브라우저가 내용을 감추고 「Script error.」만 주며 파일·줄도 비움 → 게임 코드 오류와 구분해 「바깥 스크립트 오류」로 */
function diagFromEvent(e) {
  if (e && !e.error && !e.filename && /^Script error\.?$/i.test(String(e.message || '').trim()))
    return [
      _t('바깥 스크립트 오류'),
      _t(
        'Script error. — 게임 밖(사파리 확장 프로그램·브라우저 기능 등)에서 난 오류일 가능성이 큼 (브라우저가 내용을 감춤)'
      )
    ];
  return [
    _t('페이지 오류'),
    e && e.error
      ? e.error
      : e && e.message
        ? e.message + (e.filename ? ' (' + e.filename + ':' + e.lineno + ')' : '')
        : e
  ];
}

addEventListener('error', e => diagErr(...diagFromEvent(e)));

addEventListener('unhandledrejection', e =>
  diagErr(_t('처리되지 않은 오류'), e && e.reason !== undefined ? e.reason : e)
);

addEventListener('pagehide', () => {
  if (DIAG.hb) {
    DIAG.hb.clean = true;
    diagSave();
  }
});

const unlocked = k => meta.unl.includes(k);

/* ======================= audio ======================= */
let AC = null,
  muted = false,
  lastHit = 0;

/* 멈춘 오디오 되살리기: resume()은 약속을 돌려주므로 거절도 받아 둔다(콘솔에 처리되지 않은 오류가 남지 않게) */
function resumeAudio() {
  if (!AC || AC.state === 'running' || AC.state === 'closed') return;
  try {
    const r = AC.resume();
    if (r && r.catch) r.catch(() => {});
  } catch (_) {}
}

function initAudio() {
  if (AC) {
    resumeAudio();
    return;
  }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    resumeAudio();
  } catch (e) {}
}

function snd(f, d = 0.06, type = 'square', v = 0.035) {
  if (!AC || muted || !meta.set.vol) return;
  try {
    const t = AC.currentTime,
      o = AC.createOscillator(),
      g = AC.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(40, f * 0.6), t + d);
    g.gain.setValueAtTime((v * meta.set.vol) / 70, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(AC.destination);
    o.start(t);
    o.stop(t + d + 0.02);
  } catch (e) {}
}
