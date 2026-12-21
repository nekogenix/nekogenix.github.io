const colors = [
  '#ffb3da',
  '#fff4d2',
  '#b8a0ff',
  '#7de5ea',
  '#ff859f',
  '#ffda8c',
];
const sparks = Array.from({ length: 72 }, (_, i) => {
  const angle = i * 2.39996;
  const speed = 0.35 + ((i * 43) % 70) / 100;
  return {
    x: Math.cos(angle) * speed,
    y: Math.sin(angle) * speed,
    color: colors[i % colors.length]!,
    life: 0.65 + ((i * 29) % 36) / 100,
  };
});

const ring = Array.from({ length: 112 }, (_, i) => {
  const angle = (Math.PI * i) / 56;
  return { x: Math.cos(angle), y: Math.sin(angle) * 0.72 };
});

const heart = [
  [0, -2],
  [0, 6],
  [-1, -3],
  [-2, -4],
  [-4, -4],
  [-5, -3],
  [-6, -2],
  [-6, 0],
  [-5, 1],
  [-4, 2],
  [-3, 3],
  [-2, 4],
  [-1, 5],
] as const;

export function kitFireworks(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d');
  if (!context) return;
  const ctx = context;

  function star(x: number, y: number, radius: number) {
    ctx.fillRect(x - radius, y, radius * 2 + 1, 1);
    ctx.fillRect(x, y - radius, 1, radius * 2 + 1);
  }

  function shower(
    x: number,
    y: number,
    t: number,
    size: number,
    count: number,
  ) {
    if (t < 0 || t >= 1) return;
    for (let i = 0; i < count; i++) {
      const spark = sparks[i]!;
      const age = t / spark.life;
      if (age >= 1) continue;
      const spread = size * (1 - (1 - age) ** 3);
      const px = Math.round(x + spark.x * spread);
      const py = Math.round(y + spark.y * spread + size * age * (age - 0.45));
      ctx.fillStyle = spark.color;
      ctx.globalAlpha = Math.min(1, (1 - age) * 2.2);
      if (i % 3 === 0) star(px, py, age < 0.5 ? 2 : 1);
      else ctx.fillRect(px, py, (i % 2) + 1, 2);
      ctx.globalAlpha *= 0.4;
      ctx.fillRect(
        px - Math.round(spark.x * 5),
        py - Math.round(spark.y * 5 + age * 4),
        1,
        1,
      );
    }
    ctx.globalAlpha = 1;
  }

  function rocket(x: number, y: number, age: number, color: string) {
    if (age < -0.32 || age >= 1) return;
    if (age < 0) {
      ctx.fillStyle = '#fff3cb';
      const py = y + Math.round(age ** 2 * canvas.height * 7);
      star(x, py, 1);
      ctx.fillStyle = color;
      for (let n = 1; n <= 6; n++) ctx.fillRect(x + (n % 2), py + n * 3, 1, 2);
      return;
    }
    shower(x, y, age, 36, 25);
    const scale = 1 + Math.min(2.5, canvas.width / 102) * (1 - (1 - age) ** 5);
    ctx.fillStyle = color;
    ctx.globalAlpha = Math.min(1, (1 - age) * 2);
    for (const [dx, dy] of heart) {
      const sy = y + Math.round(dy * scale + age * age * 10);
      const sx = Math.round(dx * scale);
      ctx.fillRect(x + sx, sy, 2, 2);
      ctx.fillRect(x - sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  return {
    clear() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    },
    reveal(ms: number) {
      const x = Math.round(canvas.width / 2);
      const y = Math.round(canvas.height / 2);
      if (ms < 0) {
        const time = ms / 1000;
        for (let i = 0; i < 16; i++) {
          const phase = (time + 2 + i * 0.31) % 1;
          ctx.fillStyle = i % 2 ? '#ffc3dd' : '#ffe4ad';
          ctx.globalAlpha = Math.sin(phase * Math.PI);
          const dx = (i % 2 ? -1 : 1) * (21 + ((i * 11) % 31));
          star(x + dx, y + Math.round(24 - phase * 54), i % 3 ? 0 : 1);
        }
        ctx.globalAlpha = 1;
        return;
      }
      if (ms < 450) {
        const t = ms / 450;
        ctx.fillStyle = '#ffdcf2';
        ctx.globalAlpha = (1 - t) ** 2;
        const radius = (1 - (1 - t) ** 3) * Math.min(x, y * 1.4);
        for (let i = 0; i < ring.length; i++) {
          const point = ring[i]!;
          ctx.fillRect(
            x + Math.round(point.x * radius),
            y + Math.round(point.y * radius),
            2,
            2,
          );
          if (i % 7 === 0) {
            const length = radius * 0.7;
            for (let step = 2; step <= 8; step++) {
              const distance = (length * step) / 8;
              ctx.fillRect(
                x + Math.round(point.x * distance),
                y + Math.round(point.y * distance),
                2,
                2,
              );
            }
          }
        }
        ctx.globalAlpha = 1;
      }
      shower(x, y, ms / 1420, Math.min(x, 130), sparks.length);
      const side = Math.max(19, Math.round(x * 0.24));
      rocket(side, Math.round(y * 0.61), (ms - 415) / 1180, '#ffb8df');
      rocket(
        canvas.width - side,
        Math.round(y * 0.76),
        (ms - 670) / 1180,
        '#ffe2aa',
      );
    },
    pick(x: number, y: number, ms: number) {
      shower(x, y, ms / 680, 36, 23);
    },
  };
}
