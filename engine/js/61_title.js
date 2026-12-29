function renderTitle() {
  {
    const rb = $('#rescueBak'),
      rn = $('#rescueNone');
    if (rb) rb.hidden = saveRescue !== 'bak';
    if (rn) rn.hidden = saveRescue !== 'none';
  }
  if (selChar && !unlocked('char:' + selChar)) selChar = null;
  if (!selChar) selChar = Object.keys(CHARS).find(id => unlocked('char:' + id)) || null;
  drawFaces();
  $('#startBtn').disabled = !drawCard();
  diffChips($('#titleDiffChips'), $('#titleDiffDesc'), renderTitle);
  $('#titleCoins').textContent = meta.best
    ? _t('최고 기록 {sub}{p} · 처치 {kills}', {
        sub: STAGES[Math.min(meta.best.stage, STAGES.length - 1)].sub,
        p: meta.best.win ? _t(' 완주') : '',
        kills: meta.best.kills
      })
    : '';
  updDraw();
  // 새 판 알림(10b_update.js)
  fitTitle();
}

function diffChips(box, desc, after) {
  box.innerHTML = '';
  for (const k of ['easy', 'normal', 'hard']) {
    const bt = document.createElement('button');
    bt.textContent = DIFFS[k].n;
    bt.setAttribute('aria-pressed', diffSel === k);
    bt.onclick = () => {
      diffSel = k;
      meta.diff = k;
      saveMeta();
      after();
    };
    box.appendChild(bt);
  }
  desc.textContent = DIFFS[diffSel].d;
}

/* ======================= 시작 화면 ======================= 얼굴 줄(#chars) + 보고 있는 인물의 카드(#charCard). 뒤의 풍경은 테마가 defTitle로 그린다 */

/* ── 시작 화면 ── */
let titleView = null;

// 카드에 보이는 인물(잠긴 것도 됨). null이면 고른 인물. 다른 창에 가면 show()가 비운다
const FACES = {};

// 이름표 → 얼굴 단추. 누를 때마다 새로 만들면 그림이 깜빡이고 글쇠로 옮겨 온 자리를 잃는다
function titleFaces() {
  const v = titleView || selChar;
  return Object.keys(CHARS).map(id => ({
    id,
    open: unlocked('char:' + id),
    sel: id === v
  }));
}

/* 얼굴을 누름: 열린 인물면 고르고, 잠긴 인물면 여는 방법만 보인다(고른 인물은 그대로) */
function pickFace(id) {
  titleView = id;
  if (unlocked('char:' + id)) selChar = id;
  renderTitle();
}

function drawFaces() {
  const N = Object.keys(CHARS).length;
  $('#chars').hidden = N < 2; // 한 사람뿐이면 고를 것이 없다
  $('#chars').style.setProperty('--heroes', Math.min(7, Math.max(N, 4)));
  for (const {id, open, sel} of titleFaces()) {
    let bt = FACES[id];
    if (!bt) {
      bt = FACES[id] = document.createElement('button');
      bt.id = 'ch-' + id;
      bt.pic = document.createElement('img');
      bt.pic.alt = '';
      bt.appendChild(bt.pic);
      bt.onclick = () => pickFace(id);
      bt.ondblclick = () => {
        if (unlocked('char:' + id)) begin();
      };
      $('#chars').appendChild(bt);
    }
    const src = big(charSpr(CHARS[id].look).n, 6);
    if (bt.shown !== src) bt.pic.src = bt.shown = src;
    // 차림이나 「그림 다듬기」를 바꾸면
    bt.className = 'face' + (open ? '' : ' locked');
    bt.setAttribute('aria-pressed', String(sel));
    bt.setAttribute('aria-label', CHARS[id].name + (open ? '' : ' · ' + _t('잠김')));
  }
}

/* 카드의 글. 일곱 사람 것을 한 자리에 겹쳐 두고 하나만 보인다 → 카드 높이가 늘 같아 아래가 출렁이지 않는다 */
function charCard(on) {
  return Object.keys(CHARS)
    .map(id => {
      const C = CHARS[id],
        open = unlocked('char:' + id),
        ways = C.branches
          .filter(b => b.tiers.length)
          .map(b => `<span class="way">${b.name} · ${b.tiers.length > 2 ? b.tiers[0].name + ' → … → ' + b.tiers[b.tiers.length - 1].name : b.tiers.map(t => t.name).join(' → ')}</span>`);
      return (
        `<div class="cc${id === on ? ' on' : ''}"><h3>${C.name}<i>${open ? C.trait : _t('잠김')}</i></h3>` +
        `<p>${open ? C.desc : C.lock || ''}</p>${open ? `<div class="path">${ways.join('')}</div>` : ''}</div>`
      );
    })
    .join('');
}

function drawCard() {
  const v = titleView || selChar,
    box = $('#charCard');
  if (!v) return false;
  const open = unlocked('char:' + v),
    html = `<span class="seal">${CHARS[v].seal}</span><img src="${big(charSpr(CHARS[v].look).n, 6)}" alt=""><div class="ccs">${charCard(v)}</div>`;
  box.className = 'charcard' + (open ? '' : ' locked');
  if (box.drawn !== html) box.innerHTML = box.drawn = html;
  return open;
}

/* 시작 화면을 한 장에 담는다: 넘칠 때만 한 단계씩 줄인다. f1 난이도 설명을 뺌 → f2 소개 글도 뺌 → f3 간격과 단추를 촘촘히(shell.html의 묶음).
   화면 높이로 어림하지 않고 실제로 잰다: 안전 여백 · 글꼴 · 언어 · 알림에 따라 필요한 높이가 저마다 다르다. 펴 둔 코드 칸은 세지 않는다.
   끝나면 배경의 달이 비켜설 자리(titleTop · titleRight · titleEdge)도 적어 둔다 */
function fitTitle() {
  const T = $('#title'),
    o = $('#overlay');
  if (T.hidden || o.hidden) return;
  for (let k = 0; k <= 3; k++) {
    for (let i = 1; i <= 3; i++) T.classList.toggle('f' + i, i <= k);
    if (o.scrollHeight <= o.clientHeight) break;
  }
  titleTop = $('#setBtn').getBoundingClientRect().bottom + (o.scrollTop || 0);
  titleEdge = T.getBoundingClientRect().right;
  if (document.createRange) {
    const q = document.createRange(),
      end = el => {
        q.selectNodeContents(el);
        return q.getBoundingClientRect().right;
      };
    titleRight = Math.max(end($('#title h1')), end($('#title .eyebrow')));
  }
}

addEventListener('resize', fitTitle);

if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', fitTitle);

/* 배경: 한 칸을 화면 여러 점으로 키운 작은 그림판에 테마가 그린다. TITLE = {build(W, H) 한 번만 · draw(c, W, H, t) 매 장면} */
const TV = {key: '', view: null};
let titleT = 0,
  titleAt = 0,
  titleTop = 0,
  titleRight = 0,
  titleEdge = 0;
function drawTitleBg() {
  const now = performance.now();
  titleT += clamp((now - titleAt) / 1000, 0, 0.05);
  titleAt = now;
  const q = Math.max(1, Math.round(Math.min(W, H) / 210)) * S,
    w = Math.ceil((W * S) / q),
    h = Math.ceil((H * S) / q);
  if (!TV.view) TV.view = document.createElement('canvas');
  const c = TV.view.getContext('2d');
  if (TV.key !== w + 'x' + h) {
    TV.key = w + 'x' + h;
    TV.view.width = w;
    TV.view.height = h;
    if (TITLE.build) TITLE.build(w, h);
  }
  c.globalAlpha = 1;
  c.fillStyle = TITLE.color || '#14121c';
  c.fillRect(0, 0, w, h);
  if (TITLE.draw) TITLE.draw(c, w, h, titleT);
  ctx.imageSmoothingEnabled = false;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(TV.view, 0, 0, w, h, 0, 0, w * q * DPR, h * q * DPR);
}
