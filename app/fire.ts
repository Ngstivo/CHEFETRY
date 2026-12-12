// Sample a rising, turbulent field above the back edge of the grill.
export function illuminate(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return () => {};
  const grid = Float32Array.from({ length: 65536 }, () => Math.random() - 0.5);
  function noise(x: number, y: number) {
    const i = Math.floor(x),
      j = Math.floor(y),
      k = i + j * 256;
    let a = x - i,
      b = y - j;
    a *= a * (3 - 2 * a);
    b *= b * (3 - 2 * b);
    return (
      (1 - b) * ((1 - a) * grid[k & 65535] + a * grid[(k + 1) & 65535]) +
      b * ((1 - a) * grid[(k + 256) & 65535] + a * grid[(k + 257) & 65535])
    );
  }
  const sparks = Array.from({ length: 72 }, () => [
    Math.random(),
    Math.random(),
    Math.random(),
  ]);
  let frame = 0,
    last = 0;
  let layer = ctx.createImageData(1, 1);
  function draw(now: number) {
    frame = requestAnimationFrame(draw);
    if (now - last < 32 || !ctx) return;
    last = now;
    const t = now * 0.001,
      ratio = canvas.clientWidth / canvas.clientHeight,
      portrait = ratio <= 1;
    if (!Number.isFinite(ratio) || !ratio) return;
    const h = portrait ? 550 : 320,
      w = Math.min(720, Math.round(h * ratio));
    if (layer.width !== w || layer.height !== h) {
      canvas.width = w;
      canvas.height = h;
      layer = ctx.createImageData(w, h);
    }
    const pixels = layer.data;
    for (let i = 0; i < w; i++) {
      const x = i / w,
        side = Math.abs(2 * x - 1);
      const edge =
        (portrait ? 0.47 : 0.445) + (portrait ? 0.055 : 0.14) * side ** 3;
      const height =
        0.065 +
        side ** 3 * 0.36 +
        0.14 * Math.exp(-((side - 0.79) ** 2) / 0.024);
      const u = x * (portrait ? 9 : 22);
      for (let j = 0; j < h * 0.66; j++) {
        const z = edge - j / h,
          k = (j * w + i) * 4;
        pixels[k + 3] = 255;
        if (z < -0.07 || z > height * 1.6) {
          pixels[k] = pixels[k + 1] = pixels[k + 2] = 0;
          continue;
        }
        const v = z * 6 - t * 2.7;
        const a = u + noise(u * 0.65, v) * 1.45 + 0.32 * noise(u * 2, v * 2);
        const heat =
          0.4 -
          z / height +
          noise(a, v) * 0.94 +
          0.49 * noise(a * 2.3, v * 2.1) +
          0.22 * noise(a * 5, v * 5) +
          0.1 * noise(a * 12, v * 11);
        const mask =
          Math.max(0, Math.min(1, 1 + z * 23)) *
          Math.min(1, 0.17 + side ** 2 * 1.14 + 0.24 * noise(u, t));
        const glow =
          Math.exp(-Math.abs(z) * 14) * (0.4 + side) * (0.65 + noise(u, t * 4));
        pixels[k] = mask * (75 * glow + Math.max(0, heat + 0.15) * 480);
        pixels[k + 1] = mask * (19 * glow + Math.max(0, heat - 0.04) * 235);
        pixels[k + 2] = mask * Math.max(0, heat - 0.4) * 115;
      }
    }
    ctx.putImageData(layer, 0, 0);
    for (const [x, seed, speed] of sparks) {
      const age = (seed + t * (0.24 + 0.32 * speed)) % 1;
      ctx.fillStyle =
        "rgba(255,172,78," + 0.9 * Math.sin(age * Math.PI) ** 2 + ")";
      ctx.fillRect(
        x * w + Math.sin(age * 10 + seed * 50) * 7,
        h * (0.58 - age * 0.59),
        0.45 + speed * 0.55,
        1 + speed,
      );
    }
  }
  frame = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(frame);
}
