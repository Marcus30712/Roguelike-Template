// 막이 하나여도 열여섯이어도 끝까지 간다
{
  const f = [], ok = (c, m) => c || f.push(m), CID = Object.keys(CHARS)[0];
  setLang('ko', false);
  const keep = [STAGES.slice(), STAGE_VFX.slice(), BOSS_HP.slice()], T = [STAGES, STAGE_VFX, BOSS_HP];
  for (const n of [1, 16]) {
    T.forEach((t, j) => { t.length = 0; for (let i = 0; i < n; i++) t.push(keep[j][i % keep[j].length]); });
    newGame(CID, {seed: 2, diff: 'hard'}); let ends = 0, seen = new Set(); const oe = endGame; endGame = w => (ends++, oe(w));
    for (let k = 0; k < 60 * 60 * 20 && !G.over; k++) {
      seen.add(G.stage); if (modal) { modal === 'chest' ? $('#chestOk').onclick() : show(null); continue; }
      G.queue.length = 0; G.P.hp = G.P.maxHp; if (G.st < GAME.midT) G.st = GAME.midT; else if (!G.mid && G.midDone && G.st < GAME.stageT) G.st = GAME.stageT;
      const b = G.boss || G.mid; if (b && !G.morph) { b.hp -= b.maxHp * 0.01; if (b.hp <= 0) kill(b); }
      if (k % 200 === 0) render(); update(1 / 60);
    }
    endGame = oe; ok(G.over && ends === 1 && seen.size === n, `막 ${n}: 끝 ${ends}번 · 본 막 ${seen.size}`);
  }
  T.forEach((t, j) => (t.length = 0, t.push(...keep[j])));
  console.log(f.length ? 'FAIL stage_count | ' + f.join(' | ') : 'PASS stage_count');
  if (f.length) process.exitCode = 1;
}
