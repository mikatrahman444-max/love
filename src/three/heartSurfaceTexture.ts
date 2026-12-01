import * as THREE from 'three';
import { LOVE_PHRASES_120 } from '../data/loveLanguages';

const PINK_STOPS = [
  '#fff0f7', // Rose Pearl
  '#fbcfe8', // Soft Sakura
  '#f9a8d4', // Blush Pink
  '#f472b6', // Flamingo Pink
  '#ec4899', // Vibrant Rose
  '#db2777', // Deep Magenta Pink
];

/**
 * Generates a high-resolution seamless text sheet packed with all 120 countries'
 * "I Love You" translations in pink color grading, plus a larger luminous
 * "I love you" centerpiece for both the front and back heart centers.
 */
export function createDenseHeartTextTexture(
  maxTextureSize: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const width = maxTextureSize >= 4096 ? 4096 : 2048;
  const height = width / 2; // 2:1 matches 3D heart circumference-to-height ratio

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Deep void base (letters glow out of darkness)
  ctx.fillStyle = '#030105';
  ctx.fillRect(0, 0, width, height);

  const scale = width / 4096;
  const rowCount = 46;
  const rowHeight = height / rowCount;
  const fontSize = Math.round(25 * scale);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  let phraseCursor = 0;
  const totalPhrases = LOVE_PHRASES_120.length;

  for (let row = 0; row < rowCount; row++) {
    const y = (row + 0.5) * rowHeight;

    // Horizontal pink color gradient across the row
    const rowGrad = ctx.createLinearGradient(0, y - rowHeight * 0.5, width, y + rowHeight * 0.5);
    const shift = row % PINK_STOPS.length;
    rowGrad.addColorStop(0.0, PINK_STOPS[shift]);
    rowGrad.addColorStop(0.25, PINK_STOPS[(shift + 1) % PINK_STOPS.length]);
    rowGrad.addColorStop(0.5, PINK_STOPS[(shift + 2) % PINK_STOPS.length]);
    rowGrad.addColorStop(0.75, PINK_STOPS[(shift + 3) % PINK_STOPS.length]);
    rowGrad.addColorStop(1.0, PINK_STOPS[shift]);

    ctx.font = `500 ${fontSize}px "Plus Jakarta Sans", "Cormorant Garamond", "Noto Sans", sans-serif`;
    ctx.fillStyle = rowGrad;
    ctx.shadowColor = 'rgba(244, 114, 182, 0.45)';
    ctx.shadowBlur = 4 * scale;

    // Stagger start x slightly per row for organic typographic weaving
    let x = -((row * 173 * scale) % (260 * scale));

    while (x < width + 240 * scale) {
      const item = LOVE_PHRASES_120[phraseCursor % totalPhrases];
      phraseCursor++;

      const token = `${item.phrase}  ·  `;
      // Slightly scale horizontally (0.78) so text stays crisp around cylindrical wrap
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(0.84, 1);
      ctx.fillText(token, 0, 0);
      const tokenWidth = ctx.measureText(token).width * 0.84;
      ctx.restore();

      x += tokenWidth;
    }
  }

  // Draw the larger prominent "I love you" at BOTH Front Center (u=0.5) and Back Center (u=0.0/1.0)
  const centerY = height * 0.49;
  const drawCenterEmblem = (centerX: number) => {
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.scale(0.86, 1);

    // Soft dark vignette clearing space behind the center "I love you"
    const rx = 380 * scale;
    const ry = 135 * scale;
    ctx.save();
    ctx.scale(1, ry / rx);
    const maskGrad = ctx.createRadialGradient(0, 0, rx * 0.25, 0, 0, rx);
    maskGrad.addColorStop(0, 'rgba(5, 2, 9, 0.96)');
    maskGrad.addColorStop(0.58, 'rgba(5, 2, 9, 0.85)');
    maskGrad.addColorStop(1, 'rgba(5, 2, 9, 0)');
    ctx.fillStyle = maskGrad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Subtle rose-pink glow behind center text
    const auraGrad = ctx.createRadialGradient(0, 0, 10 * scale, 0, 0, 260 * scale);
    auraGrad.addColorStop(0, 'rgba(236, 72, 153, 0.28)');
    auraGrad.addColorStop(1, 'rgba(236, 72, 153, 0)');
    ctx.fillStyle = auraGrad;
    ctx.fillRect(-320 * scale, -120 * scale, 640 * scale, 240 * scale);

    // Large pink-graded "I love you" text
    const titleSize = Math.round(138 * scale);
    ctx.font = `italic 700 ${titleSize}px "Cormorant Garamond", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const textGrad = ctx.createLinearGradient(-240 * scale, -40 * scale, 240 * scale, 45 * scale);
    textGrad.addColorStop(0, '#fff5fa');
    textGrad.addColorStop(0.32, '#fbcfe8');
    textGrad.addColorStop(0.66, '#f472b6');
    textGrad.addColorStop(1, '#ec4899');

    ctx.shadowColor = 'rgba(244, 114, 182, 0.9)';
    ctx.shadowBlur = 18 * scale;
    ctx.fillStyle = textGrad;
    ctx.fillText('I love you', 0, 0);

    ctx.restore();
  };

  // Front face center (u = 0.5)
  drawCenterEmblem(width * 0.5);
  // Back face center (wraps seamlessly across u = 0 / u = 1)
  drawCenterEmblem(0);
  drawCenterEmblem(width);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = Math.min(maxAnisotropy, 8);
  texture.needsUpdate = true;

  return texture;
}
