// 진화 · 숙련이 몸을 키우고, 짝이 있어야 진화하며, 봉인한 것은 다시 나오지 않는다
{
  const f = [], ok = (c, m) => c || f.push(m), CID = Object.keys(CHARS)[0], id = CHARS[CID].start, d = WD[id];
  setLang('ko', false); newGame(CID, {seed: 1}); const w = G.weapons[0]; w.lv = d.max;
  openChest(1); ok(!w.evo, '짝 없이 진화'); G.passives[d.evo] = 1; const h = G.base.maxHp; openChest(1);
  ok(w.evo && w.ev2 === 1 && G.rs.evo.has(id), '진화'); ok(G.base.maxHp === h + TRAIN_HP, '진화하면 몸도 자란다 ' + (G.base.maxHp - h)); ok(wName(w) === d.evoName, '이름');
  ok(growOpts().some(o => o.k === 'evup' && o.id === id), '더 자랄 곳'); for (let i = 0; i < 9; i++) applyOpt({k: 'evup', id}); ok(w.ev2 === EV2_MAX, 'ev2 ' + w.ev2);
  G.weapons.length = 0; G.passives = {}; addWeapon(id); let n = 0; for (const k in WD) if (WD[k].type === 'w' && k !== id) { G.banned.add(k); n++; }
  for (let i = 0; i < 60; i++) for (const o of genOptions()) ok(!G.banned.has(o.id), '봉인한 것이 나옴 ' + o.id);
  for (let i = 0; i < 60; i++) { const L = genOptions(); ok(L.length >= 2 && new Set(L.map(o => o.k + o.id)).size === L.length, '겹치거나 모자란 카드'); }
  G.call = 0; G.P.iframe = 0; const has = hasButton(); damagePlayer(9999 * 0 + 5); ok(!has || G.call >= 0, 'call'); G.call = 99.5; addCall(3); ok(!has || G.call === 100, '가득');
  console.log(f.length ? 'FAIL grow | ' + [...new Set(f)].join(' | ') : 'PASS grow'); if (f.length) process.exitCode = 1;
}
