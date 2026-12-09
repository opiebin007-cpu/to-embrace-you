/**
 * Spinning Glowing Antique-Gold Coins with Magnet Pull & Starlight Glints
 */

export class CoinSystem {
  constructor() {
    this.coins = []; // { x, y, r, phase, taken, magnet }
  }

  reset() {
    this.coins = [];
  }

  spawnArc(startX, baseY, count = 3, spacing = 48, arcHeight = 46) {
    for (let i = 0; i < count; i += 1) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const yOff = Math.sin(t * Math.PI) * arcHeight;
      this.coins.push({
        x: startX + i * spacing,
        y: baseY - yOff,
        r: 14,
        phase: i * 0.65,
        taken: false,
      });
    }
  }

  spawnLine(startX, y, count = 3, spacing = 48) {
    for (let i = 0; i < count; i += 1) {
      this.coins.push({
        x: startX + i * spacing,
        y,
        r: 14,
        phase: i * 0.65,
        taken: false,
      });
    }
  }

  update(dt, speed, runner, audio, world) {
    const rx = runner.x;
    const ry = runner.y - 58;

    for (let i = this.coins.length - 1; i >= 0; i -= 1) {
      const c = this.coins[i];
      c.x -= speed * dt;
      c.phase += dt * 5.2;

      const dist = Math.hypot(rx - c.x, ry - c.y);
      const magnetR = runner.isBursting ? 320 : 105;
      const magnetSpd = runner.isBursting ? 920 : 460;
      if (dist < magnetR && dist > 1) {
        const pull = (1 - dist / magnetR) * magnetSpd * dt;
        c.x += ((rx - c.x) / dist) * pull;
        c.y += ((ry - c.y) / dist) * pull;
      }

      if (dist < 44) {
        c.taken = true;
        runner.coins += 1;
        runner.addScore(100, true);
        runner.addWarmth(8, audio, world, !runner.isBursting);
        audio.playCoin(runner.combo);
        world.spawnBurst(c.x, c.y, '#ffe478', 10);
        world.spawnDiamondSparks(c.x, c.y, '#ffea94', 6, 0.72);
        world.spawnRing(c.x, c.y, '#fff0a6', 34, 2.5);
      }

      if (c.taken || c.x < -50) {
        this.coins.splice(i, 1);
      }
    }
  }

  draw(ctx, assets = null) {
    const coinImg = assets ? assets.get('sprite:prop_warmth_coin') : null;
    const hasSprite = Boolean(coinImg && coinImg.naturalWidth > 0);

    for (const c of this.coins) {
      const spin = Math.cos(c.phase);
      const scaleX = Math.max(0.2, Math.abs(spin));
      const bob = Math.sin(c.phase * 0.8) * 3.5;
      const cx = c.x;
      const cy = c.y + bob;

      ctx.save();
      // Outer golden halo
      const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, c.r * 1.95);
      halo.addColorStop(0, 'rgba(255, 224, 112, 0.58)');
      halo.addColorStop(1, 'rgba(255, 224, 112, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, c.r * 1.95, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(cx, cy);

      if (hasSprite) {
        // 3D sculpted antique bronze rim depth while spinning
        ctx.fillStyle = '#a86b18';
        ctx.beginPath();
        ctx.ellipse(spin >= 0 ? -2.2 : 2.2, 0, c.r * 1.04 * scaleX, c.r * 1.04, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.scale(scaleX, 1);
        const size = c.r * 2.38;
        ctx.drawImage(coinImg, -size * 0.5, -size * 0.5, size, size);
        ctx.restore();

        // Razor-sharp 4-point white-gold glint on upper-right edge
        const glintWave = Math.sin(c.phase * 1.4);
        if (glintWave > 0.62) {
          const gr = ((glintWave - 0.62) / 0.38) * 5.2;
          const gx = c.r * 0.56 * scaleX;
          const gy = -c.r * 0.56;
          ctx.fillStyle = '#fffbe0';
          ctx.beginPath();
          ctx.moveTo(gx, gy - gr);
          ctx.lineTo(gx + gr * 0.32, gy - gr * 0.32);
          ctx.lineTo(gx + gr, gy);
          ctx.lineTo(gx + gr * 0.32, gy + gr * 0.32);
          ctx.lineTo(gx, gy + gr);
          ctx.lineTo(gx - gr * 0.32, gy + gr * 0.32);
          ctx.lineTo(gx - gr, gy);
          ctx.lineTo(gx - gr * 0.32, gy - gr * 0.32);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        // 3D rim thickness when turning
        ctx.fillStyle = '#b97b1e';
        ctx.beginPath();
        ctx.ellipse(spin >= 0 ? -2.2 : 2.2, 0, c.r * scaleX, c.r, 0, 0, Math.PI * 2);
        ctx.fill();

        // Main gold face
        const faceGrad = ctx.createLinearGradient(-c.r, -c.r, c.r, c.r);
        faceGrad.addColorStop(0, '#fff2a6');
        faceGrad.addColorStop(0.5, '#f5c249');
        faceGrad.addColorStop(1, '#cf8d24');
        ctx.fillStyle = faceGrad;
        ctx.strokeStyle = '#7b4f11';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, c.r * scaleX, c.r, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Inner ring & 4-point star emblem
        if (scaleX > 0.35) {
          ctx.strokeStyle = 'rgba(255, 248, 200, 0.72)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(0, 0, c.r * 0.72 * scaleX, c.r * 0.72, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#fff9d6';
          ctx.beginPath();
          const sr = 5.5;
          ctx.moveTo(0, -sr);
          ctx.lineTo(sr * 0.28 * scaleX, -sr * 0.28);
          ctx.lineTo(sr * scaleX, 0);
          ctx.lineTo(sr * 0.28 * scaleX, sr * 0.28);
          ctx.lineTo(0, sr);
          ctx.lineTo(-sr * 0.28 * scaleX, sr * 0.28);
          ctx.lineTo(-sr * scaleX, 0);
          ctx.lineTo(-sr * 0.28 * scaleX, -sr * 0.28);
          ctx.closePath();
          ctx.fill();
        }
      }

      ctx.restore();
    }
  }
}
