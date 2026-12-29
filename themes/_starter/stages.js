/* 막: 등록한 차례대로 나온다. ob = 장애물(뼈대의 rock · tree 또는 defObstacle로 만든 것) */
defObstacle('lamp', (b, x, y) => {
  b.fillStyle = 'rgba(255,216,112,0.12)';
  b.beginPath();
  b.ellipse(x, y - 8, 30, 24, 0, 0, TAU);
  b.fill();
  b.fillStyle = '#7a7288';
  b.fillRect(x - 1, y - 24, 2, 24);
  b.fillRect(x - 4, y - 2, 8, 2);
  b.fillRect(x - 4, y - 26, 8, 2);
  b.fillStyle = '#ffd870';
  b.fillRect(x - 3, y - 32, 6, 6);
  b.fillStyle = '#fff8d8';
  b.fillRect(x - 1, y - 30, 2, 3);
  b.fillStyle = '#5a5264';
  b.fillRect(x - 4, y - 34, 8, 2);
});
defStage({
  sub: '첫째 밤',
  name: '가로등 거리',
  early: ['blot', 'bat'],
  late: ['horn'],
  elite: 'gargoyle',
  mid: 'spider',
  boss: 'knight',
  bossHp: 900,
  ob: 'lamp',
  paved: true,
  ground: ['#2c2c38', '#33333f', '#24242e', '#454556'],
  mood: {night: 0.28, tint: '#0c1030', weather: 'mist', ground: {k: 'slab', c: ['#363644', '#3f3f50', '#22222c']}}
});
defStage({
  sub: '둘째 밤',
  name: '등대 숲',
  early: ['bat', 'horn'],
  late: ['blot'],
  elite: 'gargoyle',
  mid: 'spider',
  boss: 'nightking',
  bossHp: 3000,
  ob: 'tree',
  ground: ['#26332c', '#2c3b32', '#1e2a24', '#46604c'],
  mood: {night: 0.34, tint: '#100a2c', lamp: 'firefly', weather: 'leaf', ground: {k: 'leaf', c: ['#33402f', '#5a6a3a', '#7a6a34']}, grass: ['#2c4a34', '#3f6a48', '#6a9a5a']}
});
