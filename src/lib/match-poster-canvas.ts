export interface MatchPosterCanvasData {
  primaryHex: string;
  isCrimsonTheme?: boolean;
  roundLabel: string;
  seasonName: string;
  p1Name: string;
  t1Name: string;
  logo1Src?: string;
  p2Name: string;
  t2Name: string;
  logo2Src?: string;
  isCompleted: boolean;
  player1Score?: number;
  player2Score?: number;
  isMatchBo3?: boolean;
  formattedDate: string;
  formattedTime: string;
}

function loadImage(src?: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    const timer = setTimeout(() => resolve(null), 4000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let truncated = text;
  while (truncated.length > 1 && ctx.measureText(truncated + '…').width > maxWidth) {
    truncated = truncated.slice(0, -1);
  }
  return truncated + '…';
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(204, 253, 1, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Renders the BM League 88 Match Card poster directly onto an HTML5 Canvas 2D.
 * Works 100% natively on iOS Safari PWA, Android Chrome PWA, and Desktop
 * without html-to-image / SVG foreignObject limitations.
 */
export async function renderMatchPosterCanvas(data: MatchPosterCanvasData): Promise<Blob> {
  const W = 1000;
  const H = 640;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context tidak tersedia.');
  }

  const primary = data.primaryHex || '#CCFD01';
  const badgeTextColor = data.isCrimsonTheme ? '#FFFFFF' : '#000000';

  // Load both logos in parallel (gracefully null if unavailable)
  const [img1, img2] = await Promise.all([
    loadImage(data.logo1Src),
    loadImage(data.logo2Src),
  ]);

  // 1. Background
  ctx.fillStyle = '#05070B';
  ctx.fillRect(0, 0, W, H);

  // Outer card rounded border
  drawRoundedRect(ctx, 16, 16, W - 32, H - 32, 36);
  ctx.fillStyle = '#05070B';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = hexToRgba(primary, 0.45);
  ctx.stroke();

  // Clip inside card
  ctx.save();
  drawRoundedRect(ctx, 18, 18, W - 36, H - 36, 34);
  ctx.clip();

  // Cyber grid
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 1;
  const gridSize = 40;
  for (let x = 20; x < W - 20; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 20);
    ctx.lineTo(x, H - 20);
    ctx.stroke();
  }
  for (let y = 20; y < H - 20; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(20, y);
    ctx.lineTo(W - 20, y);
    ctx.stroke();
  }

  // Center radial neon glow
  const glow = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, 380);
  glow.addColorStop(0, hexToRgba(primary, 0.22));
  glow.addColorStop(1, 'rgba(5, 7, 11, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Corner accents
  ctx.strokeStyle = primary;
  ctx.lineWidth = 4;
  const cLen = 36;
  // top-left
  ctx.beginPath(); ctx.moveTo(24, 24 + cLen); ctx.lineTo(24, 24); ctx.lineTo(24 + cLen, 24); ctx.stroke();
  // top-right
  ctx.beginPath(); ctx.moveTo(W - 24 - cLen, 24); ctx.lineTo(W - 24, 24); ctx.lineTo(W - 24, 24 + cLen); ctx.stroke();
  // bottom-left
  ctx.beginPath(); ctx.moveTo(24, H - 24 - cLen); ctx.lineTo(24, H - 24); ctx.lineTo(24 + cLen, H - 24); ctx.stroke();
  // bottom-right
  ctx.beginPath(); ctx.moveTo(W - 24 - cLen, H - 24); ctx.lineTo(W - 24, H - 24); ctx.lineTo(W - 24, H - 24 - cLen); ctx.stroke();

  // 2. TOP HEADER BAR
  const padX = 56;
  const headerY = 56;

  // League badge
  ctx.font = '900 20px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  const leagueText = 'BM LEAGUE 88';
  const leagueW = ctx.measureText(leagueText).width + 44;
  drawRoundedRect(ctx, padX, headerY, leagueW, 44, 10);
  ctx.fillStyle = primary;
  ctx.fill();
  ctx.fillStyle = badgeTextColor;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(leagueText, padX + 22, headerY + 23);

  // Round badge
  ctx.font = '800 18px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  const roundText = data.roundLabel.toUpperCase();
  const roundW = ctx.measureText(roundText).width + 32;
  const roundX = padX + leagueW + 14;
  drawRoundedRect(ctx, roundX, headerY + 3, roundW, 38, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(roundText, roundX + 16, headerY + 23);

  // Season pill (right aligned)
  ctx.font = '800 18px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  const maxSeasonW = W - padX - (roundX + roundW + 24) - 36;
  const seasonText = truncateText(ctx, `⚡ ${data.seasonName.toUpperCase()}`, Math.max(120, maxSeasonW));
  const seasonW = ctx.measureText(seasonText).width + 36;
  const seasonX = W - padX - seasonW;
  drawRoundedRect(ctx, seasonX, headerY + 2, seasonW, 40, 20);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillText(seasonText, seasonX + 18, headerY + 23);

  // Header divider
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, 128);
  ctx.lineTo(W - padX, 128);
  ctx.stroke();

  // 3. MAIN BATTLE ARENA
  const drawPlayerSide = (
    centerX: number,
    playerName: string,
    teamName: string,
    logoImg: HTMLImageElement | null
  ) => {
    const boxSize = 176;
    const boxX = centerX - boxSize / 2;
    const boxY = 180;

    // Logo glow
    const lGlow = ctx.createRadialGradient(centerX, boxY + boxSize / 2, 10, centerX, boxY + boxSize / 2, 130);
    lGlow.addColorStop(0, hexToRgba(primary, 0.35));
    lGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lGlow;
    ctx.fillRect(centerX - 130, boxY - 40, 260, 260);

    // Logo box
    drawRoundedRect(ctx, boxX, boxY, boxSize, boxSize, 28);
    const boxGrad = ctx.createLinearGradient(boxX, boxY, boxX, boxY + boxSize);
    boxGrad.addColorStop(0, '#151C28');
    boxGrad.addColorStop(1, '#0A0F16');
    ctx.fillStyle = boxGrad;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.stroke();

    if (logoImg) {
      const pad = 20;
      const avail = boxSize - pad * 2;
      const ratio = Math.min(avail / logoImg.width, avail / logoImg.height);
      const dw = logoImg.width * ratio;
      const dh = logoImg.height * ratio;
      ctx.drawImage(logoImg, centerX - dw / 2, boxY + (boxSize - dh) / 2, dw, dh);
    } else {
      // Clean initial fallback
      ctx.font = '900 56px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((playerName || '?').charAt(0).toUpperCase(), centerX, boxY + boxSize / 2);
    }

    // Player Name
    ctx.font = '900 32px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const pText = truncateText(ctx, playerName.toUpperCase(), 290);
    ctx.fillText(pText, centerX, boxY + boxSize + 44);

    // Club Pill
    ctx.font = '800 18px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const cText = truncateText(ctx, teamName.toUpperCase(), 250);
    const pillW = Math.min(280, ctx.measureText(cText).width + 36);
    drawRoundedRect(ctx, centerX - pillW / 2, boxY + boxSize + 72, pillW, 36, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = primary;
    ctx.fillText(cText, centerX, boxY + boxSize + 91);
  };

  drawPlayerSide(215, data.p1Name, data.t1Name, img1);
  drawPlayerSide(W - 215, data.p2Name, data.t2Name, img2);

  // Center Score or VS Box
  const centerX = W / 2;
  if (data.isCompleted) {
    const scoreW = 210;
    const scoreH = 104;
    const scoreX = centerX - scoreW / 2;
    const scoreY = 232;

    drawRoundedRect(ctx, scoreX, scoreY, scoreW, scoreH, 26);
    ctx.fillStyle = 'rgba(5, 7, 11, 0.9)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = hexToRgba(primary, 0.75);
    ctx.stroke();

    ctx.font = '900 62px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(String(data.player1Score ?? 0), centerX - 52, scoreY + scoreH / 2 + 2);
    ctx.fillText(String(data.player2Score ?? 0), centerX + 52, scoreY + scoreH / 2 + 2);

    ctx.font = '900 36px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillText(':', centerX, scoreY + scoreH / 2);

    // "HASIL AKHIR" pill
    const badgeW = 166;
    drawRoundedRect(ctx, centerX - badgeW / 2, scoreY + scoreH + 22, badgeW, 34, 17);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.2)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.font = '900 15px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#34D399';
    ctx.fillText('🏆 HASIL AKHIR', centerX, scoreY + scoreH + 40);
  } else {
    const vsSize = 104;
    const vsX = centerX - vsSize / 2;
    const vsY = 232;

    drawRoundedRect(ctx, vsX, vsY, vsSize, vsSize, 26);
    ctx.fillStyle = '#0C111C';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = hexToRgba(primary, 0.7);
    ctx.stroke();

    ctx.font = '900 42px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = primary;
    ctx.fillText('VS', centerX, vsY + vsSize / 2 + 2);

    const subLabel = data.isMatchBo3 ? 'BEST OF 3' : 'MATCH DUEL';
    const badgeW = 148;
    drawRoundedRect(ctx, centerX - badgeW / 2, vsY + vsSize + 22, badgeW, 34, 17);
    ctx.fillStyle = hexToRgba(primary, 0.15);
    ctx.fill();
    ctx.strokeStyle = hexToRgba(primary, 0.45);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.font = '900 15px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = primary;
    ctx.fillText(subLabel, centerX, vsY + vsSize + 40);
  }

  // 4. BOTTOM FOOTER
  const footerLineY = H - 96;
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, footerLineY);
  ctx.lineTo(W - padX, footerLineY);
  ctx.stroke();

  ctx.font = '700 20px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(`📅  ${data.formattedDate}`, padX, H - 56);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(`🕒  ${data.formattedTime}`, W - padX, H - 56);

  ctx.restore();

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob && blob.size > 0) {
          resolve(blob);
        } else {
          reject(new Error('Gagal menghasilkan file PNG dari canvas.'));
        }
      },
      'image/png',
      1.0
    );
  });
}
