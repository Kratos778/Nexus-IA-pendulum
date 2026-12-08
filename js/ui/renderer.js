/**
 * Renderização da simulação no Canvas
 */

export class SimulatorRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = canvas.width;
    this.height = canvas.height;
  }

  draw(state, params) {
    const ctx = this.ctx;
    const W = this.width;
    const H = this.height;

    // Fundo
    ctx.fillStyle = '#0b0d11';
    ctx.fillRect(0, 0, W, H);

    // Pista
    const trackY = H * 0.72;
    ctx.strokeStyle = '#2a2f3a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(40, trackY);
    ctx.lineTo(W - 40, trackY);
    ctx.stroke();

    // Escala: x de -2.4 a 2.4 mapeado para a largura útil
    const scaleX = (W - 120) / 4.8;
    const cartX = W / 2 + state[0] * scaleX;

    // Carrinho
    const cartW = 60;
    const cartH = 28;
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(cartX - cartW / 2, trackY - cartH, cartW, cartH);

    // Rodas
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(cartX - 18, trackY, 8, 0, Math.PI * 2);
    ctx.arc(cartX + 18, trackY, 8, 0, Math.PI * 2);
    ctx.fill();

    // Haste
    const poleLen = params.length * 2 * 180; // escala visual
    const theta = state[2];
    const poleX = cartX + Math.sin(theta) * poleLen;
    const poleY = trackY - cartH - Math.cos(theta) * poleLen;

    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cartX, trackY - cartH);
    ctx.lineTo(poleX, poleY);
    ctx.stroke();

    // Ponta da haste
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(poleX, poleY, 8, 0, Math.PI * 2);
    ctx.fill();

    // Texto de debug
    ctx.fillStyle = '#8b93a7';
    ctx.font = '12px system-ui';
    ctx.fillText(`x=${state[0].toFixed(2)}  θ=${((state[2] * 180) / Math.PI).toFixed(1)}°`, 12, 20);
  }
}
