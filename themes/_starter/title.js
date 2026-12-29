/* 시작 화면의 풍경: 작은 그림판(폭 210쯤)에 그린다. build는 크기가 바뀔 때 한 번, draw는 매 장면. 글과 카드가 위에 얹히므로 어둡게 */
{
  let far, near2;
  const layer = (w, h, f) => {
    const c = keepCanvas();
    c.width = w;
    c.height = h;
    f(c.getContext('2d'));
    return c;
  };
  const roofs = (g, w, h, base, col, lit, n, sd) => {
    for (let i = 0; i < n; i++) {
      const bw = 16 + hash(i, sd) * 16,
        bh = 18 + hash(i, sd + 1) * 26,
        x = Math.round((i / n) * w + hash(i, sd + 2) * 6 - 6),
        y = Math.round(base - bh);
      g.fillStyle = col;
      g.fillRect(x, y, bw, h - y);
      for (let k = 0; k < 7; k++) g.fillRect(x - 2 + k * 1.3, y - k, bw + 4 - k * 2.6, 1);
      g.fillStyle = lit;
      for (let k = 0; k < 3; k++) if (hash(i * 3 + k, sd + 5) < 0.5) g.fillRect(Math.round(x + 4 + k * 5), Math.round(y + 8 + hash(k, i) * 8), 2, 3);
    }
  };
  defTitle({
    color: '#0c0e22',
    build(w, h) {
      far = layer(w, h, g => {
        const s = g.createLinearGradient(0, 0, 0, h);
        s.addColorStop(0, '#0a0c1e');
        s.addColorStop(0.6, '#1c1c40');
        s.addColorStop(1, '#3a2a4a');
        g.fillStyle = s;
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#f4ecd0';
        g.beginPath();
        g.arc(w * 0.8, h * 0.13, 11, 0, TAU);
        g.fill();
        g.fillStyle = '#d8ccaa';
        g.fillRect(w * 0.8 - 4, h * 0.13 - 3, 3, 2);
        g.fillRect(w * 0.8 + 2, h * 0.13 + 3, 4, 2);
        roofs(g, w, h, h * 0.86, '#15162e', '#7a6a3a', 11, 3);
      });
      near2 = layer(w, h, g => roofs(g, w, h, h * 0.99, '#0a0a18', '#e0b048', 8, 9));
    },
    draw(c, w, h, t) {
      c.drawImage(far, 0, 0);
      for (let i = 0; i < 40; i++) {
        c.globalAlpha = 0.35 + 0.35 * Math.sin(t * (0.6 + hash(i, 7)) + i);
        c.fillStyle = '#ffffff';
        c.fillRect(Math.floor(hash(i, 1) * w), Math.floor(hash(i, 2) * h * 0.55), 1, 1);
      }
      c.globalAlpha = 1;
      c.drawImage(near2, 0, 0);
      for (let i = 0; i < 9; i++) {
        const x = (hash(i, 21) * w + Math.sin(t * 0.4 + i) * 9 + w) % w,
          y = h - ((t * (3 + hash(i, 22) * 4) + hash(i, 23) * h) % (h * 0.7));
        c.globalAlpha = 0.5 + 0.4 * Math.sin(t * 2 + i * 2);
        c.fillStyle = '#ffd870';
        c.fillRect(Math.floor(x), Math.floor(y), 1, 1);
        c.globalAlpha *= 0.25;
        c.fillRect(Math.floor(x) - 1, Math.floor(y) - 1, 3, 3);
      }
      c.globalAlpha = 1;
    }
  });
}
