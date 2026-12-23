window.FG = window.FG || {};

class EffectsManager {
    constructor() {
        this.particles = [];
        this.ghosts = [];
        this.callouts = [];
        this.rings = [];
        this.shakeTime = 0;
        this.shakeDuration = 0;
        this.shakeMagnitude = 0;
        this.flashAlpha = 0;
        this.flashColor = '#ffffff';
    }

    reset() {
        this.particles.length = 0;
        this.ghosts.length = 0;
        this.callouts.length = 0;
        this.rings.length = 0;
        this.shakeTime = 0;
        this.shakeDuration = 0;
        this.shakeMagnitude = 0;
        this.flashAlpha = 0;
    }

    addShake(magnitude, duration) {
        if (magnitude >= this.shakeMagnitude || this.shakeTime <= 0) {
            this.shakeMagnitude = magnitude;
            this.shakeDuration = Math.max(duration, 0.01);
            this.shakeTime = duration;
        }
    }

    addFlash(color = '#ffffff', alpha = 0.35) {
        this.flashColor = color;
        this.flashAlpha = Math.max(this.flashAlpha, alpha);
    }

    spawnHitSparks(x, y, color = '#facc15', count = 14, speed = 340) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const mag = speed * (0.35 + Math.random() * 0.85);
            this.particles.push({
                x,
                y,
                vx: Math.cos(angle) * mag,
                vy: Math.sin(angle) * mag - 40,
                size: 3 + Math.floor(Math.random() * 4),
                color: i % 3 === 0 ? '#ffffff' : color,
                life: 0.18 + Math.random() * 0.22,
                maxLife: 0.4,
                gravity: 650
            });
        }
    }

    spawnBlockSparks(x, y, isParry = false) {
        const color = isParry ? '#fde047' : '#38bdf8';
        this.spawnHitSparks(x, y, color, isParry ? 20 : 10, isParry ? 420 : 240);
        this.rings.push({
            x,
            y,
            radius: isParry ? 14 : 10,
            maxRadius: isParry ? 86 : 46,
            color,
            lineWidth: isParry ? 5 : 3,
            life: isParry ? 0.28 : 0.18,
            maxLife: isParry ? 0.28 : 0.18
        });
    }

    spawnDust(x, y, direction = 0, count = 7) {
        for (let i = 0; i < count; i++) {
            this.particles.push({
                x: x + (Math.random() - 0.5) * 20,
                y: y - Math.random() * 6,
                vx: direction * (80 + Math.random() * 140) + (Math.random() - 0.5) * 90,
                vy: -(40 + Math.random() * 110),
                size: 4 + Math.floor(Math.random() * 4),
                color: i % 2 === 0 ? '#cbd5e1' : '#94a3b8',
                life: 0.22 + Math.random() * 0.18,
                maxLife: 0.4,
                gravity: 260
            });
        }
    }

    spawnGhost(fighter, color) {
        const sprite = fighter.currentSprite;
        if (!sprite || !sprite.image || !sprite.image.complete || sprite.image.naturalWidth === 0) return;
        this.ghosts.push({
            image: sprite.image,
            frame: fighter.framesCurrent,
            framesMax: sprite.framesMax,
            cx: fighter.cx,
            bottomY: fighter.bottomY,
            anchorX: sprite.anchorX,
            anchorY: sprite.anchorY,
            scale: sprite.scale || 1,
            flipX: fighter.getFlipX(),
            tint: color || fighter.config.color,
            life: 0.18,
            maxLife: 0.18
        });
    }

    spawnCallout(text, x, y, color = '#fde047', size = 18) {
        this.callouts.push({
            text,
            x,
            y,
            vy: -55,
            color,
            size,
            life: 0.75,
            maxLife: 0.75
        });
    }

    update(dt) {
        if (this.shakeTime > 0) {
            this.shakeTime = Math.max(0, this.shakeTime - dt);
        }
        if (this.flashAlpha > 0) {
            this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.9);
        }

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life -= dt;
            if (p.life <= 0) {
                this.particles.splice(i, 1);
                continue;
            }
            p.vy += p.gravity * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
        }

        for (let i = this.rings.length - 1; i >= 0; i--) {
            const r = this.rings[i];
            r.life -= dt;
            if (r.life <= 0) {
                this.rings.splice(i, 1);
                continue;
            }
            const t = 1 - r.life / r.maxLife;
            r.radius = r.maxRadius * (0.2 + 0.8 * t);
        }

        for (let i = this.ghosts.length - 1; i >= 0; i--) {
            const g = this.ghosts[i];
            g.life -= dt;
            if (g.life <= 0) {
                this.ghosts.splice(i, 1);
            }
        }

        for (let i = this.callouts.length - 1; i >= 0; i--) {
            const c = this.callouts[i];
            c.life -= dt;
            if (c.life <= 0) {
                this.callouts.splice(i, 1);
                continue;
            }
            c.y += c.vy * dt;
            c.vy *= 0.94;
        }
    }

    getShakeOffset() {
        if (this.shakeTime <= 0) return { x: 0, y: 0 };
        const decay = this.shakeTime / this.shakeDuration;
        const mag = this.shakeMagnitude * decay;
        return {
            x: (Math.random() * 2 - 1) * mag,
            y: (Math.random() * 2 - 1) * mag
        };
    }

    drawGhosts(ctx) {
        for (const g of this.ghosts) {
            const alpha = (g.life / g.maxLife) * 0.42;
            const fw = g.image.naturalWidth / g.framesMax;
            const sx = Math.round(g.frame * fw);
            const sw = Math.round((g.frame + 1) * fw) - sx;
            const sh = g.image.naturalHeight;

            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(Math.round(g.cx), Math.round(g.bottomY));
            ctx.scale(g.flipX, 1);
            ctx.drawImage(
                g.image,
                sx, 0, sw, sh,
                -g.anchorX * g.scale, -g.anchorY * g.scale,
                sw * g.scale, sh * g.scale
            );
            ctx.restore();
        }
    }

    drawForeground(ctx, width, height) {
        for (const r of this.rings) {
            const alpha = Math.max(0, r.life / r.maxLife);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = r.color;
            ctx.lineWidth = r.lineWidth;
            ctx.beginPath();
            ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        for (const p of this.particles) {
            const alpha = Math.max(0, Math.min(1, p.life / (p.maxLife * 0.6)));
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
            ctx.restore();
        }

        for (const callout of this.callouts) {
            const alpha = Math.max(0, Math.min(1, callout.life / (callout.maxLife * 0.5)));
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.font = `bold ${callout.size}px "Press Start 2P", monospace`;
            ctx.textAlign = 'center';
            ctx.lineWidth = 4;
            ctx.strokeStyle = '#09090b';
            ctx.strokeText(callout.text, Math.round(callout.x), Math.round(callout.y));
            ctx.fillStyle = callout.color;
            ctx.fillText(callout.text, Math.round(callout.x), Math.round(callout.y));
            ctx.restore();
        }

        if (this.flashAlpha > 0.005) {
            ctx.save();
            ctx.globalAlpha = this.flashAlpha;
            ctx.fillStyle = this.flashColor;
            ctx.fillRect(0, 0, width, height);
            ctx.restore();
        }
    }
}

class FlyingEyeProp {
    constructor() {
        this.image = new Image();
        this.image.src = './img/flying-eye/Flight.png';
        this.framesMax = 8;
        this.frame = 0;
        this.timer = 0;
        this.fps = 11;
        this.x = 260;
        this.baseY = 82;
        this.vx = 58;
        this.t = 0;
    }

    update(dt) {
        this.t += dt;
        this.timer += dt;
        const frameTime = 1 / this.fps;
        while (this.timer >= frameTime) {
            this.timer -= frameTime;
            this.frame = (this.frame + 1) % this.framesMax;
        }
        this.x += this.vx * dt;
        if (this.x > 840) {
            this.x = 840;
            this.vx = -Math.abs(this.vx);
        } else if (this.x < 180) {
            this.x = 180;
            this.vx = Math.abs(this.vx);
        }
    }

    draw(ctx) {
        if (!this.image.complete || this.image.naturalWidth === 0) return;
        const fw = this.image.naturalWidth / this.framesMax;
        const sx = Math.round(this.frame * fw);
        const sw = Math.round((this.frame + 1) * fw) - sx;
        const sh = this.image.naturalHeight;
        const y = this.baseY + Math.sin(this.t * 2.6) * 14;
        const flip = this.vx < 0 ? -1 : 1;

        ctx.save();
        ctx.translate(Math.round(this.x), Math.round(y));
        ctx.scale(flip * 0.8, 0.8);
        ctx.drawImage(this.image, sx, 0, sw, sh, -sw / 2, -sh / 2, sw, sh);
        ctx.restore();
    }
}

window.FG.EffectsManager = EffectsManager;
window.FG.FlyingEyeProp = FlyingEyeProp;
