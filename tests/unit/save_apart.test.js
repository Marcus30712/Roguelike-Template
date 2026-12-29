// 다른 게임의 저장 코드는 거절하고, 저장 열쇠는 게임마다 다르다
{
  const f = [], ok = (c, m) => c || f.push(m), CID = Object.keys(CHARS)[0];
  setLang('ko', false);
  ok(SAVE_KEY === GAME.saveKey, '저장 열쇠'); meta.best = {stage: 0, kills: 5}; const c = saveCode(); ok(c.startsWith(SAVE_CODE_HEAD) && SAVE_CODE_HEAD.startsWith('STARTER') , '머리말 ' + c.slice(0, 12));
  ok(saveDecode(c) && saveDecode(c).best.kills === 5, '제 코드'); ok(!saveDecode(c.replace(SAVE_CODE_HEAD, 'OTHER1:')), '남의 코드'); ok(!saveDecode('') && !saveDecode(SAVE_CODE_HEAD + '%%%'), '깨진 코드');
  ok(saveLoadFlow('OTHER1:' + c.split(':')[1]) === 'bad', '거절'); saveMeta(); ok(__store[SAVE_KEY] && Object.keys(__store).every(k => k.startsWith(SAVE_KEY)), '다른 칸을 씀: ' + Object.keys(__store));
  console.log(f.length ? 'FAIL save_apart | ' + f.join(' | ') : 'PASS save_apart');
  if (f.length) process.exitCode = 1;
}
