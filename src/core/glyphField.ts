import * as THREE from 'three';

class GlyphFieldGenerator {
  private cache = new Map<string, THREE.DataTexture>();
  private fontsReady = false;

  async ensureFontsReady(): Promise<void> {
    if (this.fontsReady || typeof document === 'undefined') return;
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    this.fontsReady = true;
  }

  getTexture(text: string, twoLine = false): THREE.DataTexture {
    const key = `${text}::${twoLine ? '2' : '1'}`;
    const existing = this.cache.get(key);
    if (existing) return existing;

    const tex = this.rasterizeField(text, twoLine);
    this.cache.set(key, tex);
    return tex;
  }

  private rasterizeField(text: string, twoLine: boolean): THREE.DataTexture {
    const width = 512;
    const height = 192;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    const data = new Uint8Array(width * height * 4);
    if (!ctx) {
      const fallback = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
      fallback.needsUpdate = true;
      return fallback;
    }

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);

    const lines = twoLine ? text.split(/\s+/) : [text];
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    if (twoLine && lines.length > 1) {
      ctx.font = '800 66px "Inter", "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(lines[0], 18, height * 0.34);
      ctx.fillText(lines.slice(1).join(' '), 18, height * 0.72);
    } else {
      ctx.font = '800 62px "Inter", "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(text, 16, height * 0.52);
    }

    // Build smooth distance-like height field via multi-radius box blur passes
    const src = ctx.getImageData(0, 0, width, height).data;
    const len = width * height;
    let bufA = new Float32Array(len);
    let bufB = new Float32Array(len);
    const hardMask = new Float32Array(len);

    for (let i = 0; i < len; i += 1) {
      const v = src[i * 4] / 255;
      bufA[i] = v;
      hardMask[i] = v;
    }

    // Separable multi-pass chamfer/blur to create beveled chrome height profile
    const radii = [1, 2, 4, 7];
    for (let rIdx = 0; rIdx < radii.length; rIdx += 1) {
      const rad = radii[rIdx];
      // Horizontal
      for (let y = 0; y < height; y += 1) {
        const row = y * width;
        for (let x = 0; x < width; x += 1) {
          let sum = 0;
          let cnt = 0;
          for (let dx = -rad; dx <= rad; dx += Math.max(1, Math.floor(rad / 2))) {
            const nx = Math.max(0, Math.min(width - 1, x + dx));
            sum += bufA[row + nx];
            cnt += 1;
          }
          bufB[row + x] = sum / cnt;
        }
      }
      // Vertical
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          let sum = 0;
          let cnt = 0;
          for (let dy = -rad; dy <= rad; dy += Math.max(1, Math.floor(rad / 2))) {
            const ny = Math.max(0, Math.min(height - 1, y + dy));
            sum += bufB[ny * width + x];
            cnt += 1;
          }
          bufA[y * width + x] = sum / cnt;
        }
      }
    }

    // Pack R: crisp mask, G: smooth beveled heightfield, B: edge gradient
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const idx = y * width + x;
        const glY = height - 1 - y; // flip Y for WebGL texture coords
        const outIdx = (glY * width + x) * 4;
        const maskVal = Math.round(Math.min(1, hardMask[idx] * 1.15) * 255);
        const heightVal = Math.round(Math.min(1, bufA[idx] * 1.35) * 255);
        const edgeVal = Math.round(
          Math.max(0, Math.min(1, Math.abs(hardMask[idx] - bufA[idx]) * 2.4)) * 255
        );
        data[outIdx] = maskVal;
        data[outIdx + 1] = heightVal;
        data[outIdx + 2] = edgeVal;
        data[outIdx + 3] = 255;
      }
    }

    const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.needsUpdate = true;
    return texture;
  }

  dispose(): void {
    this.cache.forEach((tex) => tex.dispose());
    this.cache.clear();
  }
}

export const glyphField = new GlyphFieldGenerator();
