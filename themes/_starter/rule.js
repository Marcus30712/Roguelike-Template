/* 고유 규칙의 보기 「등불 방패」: 가만히 서 있으면 방패가 차오르고, 다음에 맞을 때 한 번 막는다.
   부르기 단추(button)를 두면 화면 오른쪽 아래에 단추가 생긴다: 쓰러뜨릴 때마다 차고, 가득 차면 누를 수 있다 */
defRule({
  start(G) {
    G.lampShield = 0;
  },
  tick(G, dt) {
    if (!G.P.moving) G.lampShield = Math.min(1, G.lampShield + dt / 3);
  },
  hit(G, dmg) {
    if (G.lampShield < 1) return dmg;
    G.lampShield = 0;
    particle(G.P.x, G.P.y - 6, '#ffd870', 20, 90, 0.5);
    snd(900, 0.15, 'triangle', 0.05);
    return 0;
  },
  button(G) {
    const P = G.P;
    toastUlt(className(), _t('큰 불빛'));
    flash('255,230,160', 0.4);
    for (const e of G.enemies.slice()) if (inView(e)) hurt(e, 80 * P.might * (1 + G.stage), 60, P.x, P.y);
    heal(P.maxHp * 0.2);
  },
  under(G) {
    if (G.lampShield <= 0) return;
    b.globalAlpha = G.lampShield < 1 ? 0.35 : 0.9;
    pxRing(G.P.x, G.P.y - 6, 15, 15, G.lampShield < 1 ? '#c9a24a' : '#ffd870', G.time * 6, 6, Math.ceil(G.lampShield * 6));
    b.globalAlpha = 1;
  }
});
