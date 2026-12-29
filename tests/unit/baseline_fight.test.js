// 조선 진혼록에서 잰 싸움의 기준값과 같다
// @include tests/baseline/measure.js
{
  const f = [], ok = (c, m) => c || f.push(m), CID = Object.keys(CHARS)[0];
  setLang('ko', false);
  const A = JSON.parse(fs.readFileSync('tests/baseline/joseon.json', 'utf8')), B = measureBase();
  for (const k in A) [].concat(A[k]).forEach((v, i) => { const w = [].concat(B[k])[i]; ok(Math.abs(w - v) <= Math.abs(v) * 0.01, `${k}[${i}] ${w} ≠ ${v}`); });
  console.log(f.length ? 'FAIL baseline_fight | ' + f.join(' | ') : 'PASS baseline_fight');
  if (f.length) process.exitCode = 1;
}
