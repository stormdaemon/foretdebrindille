import * as THREE from 'three';

export class TextureGenerator {
  constructor() {
    this.cache = {};
  }

  wood(opts = {}) {
    const key = `wood_${JSON.stringify(opts)}`;
    if (this.cache[key]) return this.cache[key];

    const W = 512, H = 512;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const base = opts.baseColor || [101, 67, 33];
    const planks = opts.planks || 8;
    const horiz = opts.horizontal !== false;
    const variation = opts.variation || 25;

    ctx.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`;
    ctx.fillRect(0, 0, W, H);

    const plankSize = (horiz ? H : W) / planks;

    for (let i = 0; i < planks; i++) {
      const shade = (Math.random() - 0.5) * variation;
      const r = Math.max(0, Math.min(255, base[0] + shade)) | 0;
      const g = Math.max(0, Math.min(255, base[1] + shade)) | 0;
      const b = Math.max(0, Math.min(255, base[2] + shade)) | 0;

      ctx.fillStyle = `rgb(${r},${g},${b})`;
      if (horiz) {
        ctx.fillRect(0, i * plankSize, W, plankSize - 1);
      } else {
        ctx.fillRect(i * plankSize, 0, plankSize - 1, H);
      }

      // Wood grain
      ctx.strokeStyle = 'rgba(0,0,0,0.07)';
      ctx.lineWidth = 0.5;
      for (let j = 0; j < 6; j++) {
        ctx.beginPath();
        if (horiz) {
          const y = i * plankSize + Math.random() * plankSize;
          ctx.moveTo(0, y);
          for (let x = 0; x < W; x += 15) {
            ctx.lineTo(x, y + (Math.random() - 0.5) * 2);
          }
        } else {
          const x = i * plankSize + Math.random() * plankSize;
          ctx.moveTo(x, 0);
          for (let y = 0; y < H; y += 15) {
            ctx.lineTo(x + (Math.random() - 0.5) * 2, y);
          }
        }
        ctx.stroke();
      }

      // Gap between planks
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      if (horiz) {
        ctx.fillRect(0, (i + 1) * plankSize - 1, W, 2);
      } else {
        ctx.fillRect((i + 1) * plankSize - 1, 0, 2, H);
      }
    }

    this._addNoise(ctx, W, H, 8);

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(1, 1);
    this.cache[key] = texture;
    return texture;
  }

  stone() {
    if (this.cache.stone) return this.cache.stone;

    const W = 512, H = 512;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, W, H);

    const bw = 64, bh = 32;
    for (let y = 0; y < H; y += bh) {
      const offset = (Math.floor(y / bh) % 2) * (bw / 2);
      for (let x = -bw; x < W + bw; x += bw) {
        const shade = (Math.random() * 25 + 20) | 0;
        ctx.fillStyle = `rgb(${shade},${shade},${(shade + 3) | 0})`;
        ctx.fillRect(x + offset + 1, y + 1, bw - 2, bh - 2);
      }
    }

    this._addNoise(ctx, W, H, 12);

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2, 2);
    this.cache.stone = texture;
    return texture;
  }

  overgrown() {
    if (this.cache.overgrown) return this.cache.overgrown;

    const W = 512, H = 512;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Dark green base
    ctx.fillStyle = '#0a1a0a';
    ctx.fillRect(0, 0, W, H);

    // Random moss patches
    for (let i = 0; i < 40; i++) {
      const x = Math.random() * W;
      const y = Math.random() * H;
      const r = Math.random() * 50 + 20;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      const g = (Math.random() * 30 + 15) | 0;
      grad.addColorStop(0, `rgba(${g},${g + 20},${g},0.6)`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // Root-like lines
    ctx.strokeStyle = 'rgba(40,25,10,0.6)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      let x = Math.random() * W;
      let y = Math.random() * H;
      ctx.moveTo(x, y);
      for (let j = 0; j < 10; j++) {
        x += (Math.random() - 0.5) * 80;
        y += Math.random() * 60;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    this._addNoise(ctx, W, H, 10);

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    this.cache.overgrown = texture;
    return texture;
  }

  _addNoise(ctx, w, h, amount) {
    const imageData = ctx.getImageData(0, 0, w, h);
    const d = imageData.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (Math.random() - 0.5) * amount;
      d[i] = Math.max(0, Math.min(255, d[i] + n));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
    }
    ctx.putImageData(imageData, 0, 0);
  }
}
