window.FG = window.FG || {};

class Fighter {
    constructor({ slot, rosterId, startX, facing, audio, effects }) {
        this.slot = slot;
        this.audio = audio;
        this.effects = effects;
        this.config = window.FG.ROSTER[rosterId];
        this.nativeFacing = this.config.nativeFacing;
        this.width = this.config.stats.hurtbox.width;
        this.height = this.config.stats.hurtbox.height;

        this.sprites = {};
        for (const [key, def] of Object.entries(this.config.sprites)) {
            const img = new Image();
            img.src = def.src;
            this.sprites[key] = { ...def, image: img };
        }

        this.startX = startX;
        this.startFacing = facing;
        this.roundWins = 0;
        this.meter = 0;
        this.resetForRound(true);
    }

    resetForRound(resetMeter = false) {
        const cfg = window.FG.CONFIG;
        this.x = this.startX - this.width / 2;
        this.y = cfg.GROUND_Y - this.height;
        this.vx = 0;
        this.vy = 0;
        this.facing = this.startFacing;
        this.isGrounded = true;

        this.health = cfg.MAX_HEALTH;
        this.displayHealth = cfg.MAX_HEALTH;
        this.guard = cfg.MAX_GUARD;
        this.guardRegenDelay = 0;
        if (resetMeter) {
            this.meter = 0;
        }

        this.state = 'idle';
        this.stateTimer = 0;
        this.currentMoveKey = null;
        this.currentMove = null;
        this.hasHitCurrentMove = false;
        this.canCancelCombo = false;
        this.comboHitCount = 0;
        this.comboTimer = 0;

        this.parryTimer = 0;
        this.parryCooldown = 0;
        this.dashTimer = 0;
        this.dashCooldown = 0;
        this.dashDir = 0;
        this.ghostTimer = 0;
        this.flashTimer = 0;
        this.invulnTimer = 0;
        this.dead = false;
        this.deathAnimDone = false;

        this.inputBuffer = { action: null, timer: 0 };

        this.currentSpriteKey = null;
        this.currentSprite = null;
        this.framesCurrent = 0;
        this.frameTimer = 0;
        this.setSprite('idle', true);
    }

    get cx() {
        return this.x + this.width / 2;
    }

    get bottomY() {
        return this.y + this.height;
    }

    getFlipX() {
        const spriteFacing = this.currentSprite && this.currentSprite.nativeFacing != null
            ? this.currentSprite.nativeFacing
            : this.nativeFacing;
        return this.facing === spriteFacing ? 1 : -1;
    }

    setSprite(key, force = false) {
        const target = this.sprites[key] || this.sprites.idle;
        if (!force && this.currentSpriteKey === key) return;
        this.currentSpriteKey = key;
        this.currentSprite = target;
        this.framesCurrent = 0;
        this.frameTimer = 0;
    }

    isThreatening() {
        return this.state === 'attack' && this.currentMove != null;
    }

    canAct() {
        return this.state === 'idle' || this.state === 'run' || this.state === 'jump' || this.state === 'fall' || this.state === 'block';
    }

    getActiveHitbox() {
        if (this.state !== 'attack' || !this.currentMove || this.hasHitCurrentMove) return null;
        const [startF, endF] = this.currentMove.activeFrames;
        if (this.framesCurrent < startF || this.framesCurrent > endF) return null;

        const hb = this.currentMove.hitbox;
        const x = this.facing === 1
            ? this.cx + hb.offsetX
            : this.cx - hb.offsetX - hb.width;
        return {
            x,
            y: this.y + hb.offsetY,
            width: hb.width,
            height: hb.height
        };
    }

    getHurtbox() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }

    bufferAction(action) {
        this.inputBuffer.action = action;
        this.inputBuffer.timer = window.FG.CONFIG.INPUT_BUFFER_TIME;
    }

    consumeBufferedAction() {
        const action = this.inputBuffer.action;
        this.inputBuffer.action = null;
        this.inputBuffer.timer = 0;
        return action;
    }

    startAttack(moveKey) {
        const move = this.config.moves[moveKey];
        if (!move) return false;
        if (move.meterCost > 0 && this.meter < move.meterCost) return false;

        if (move.meterCost > 0) {
            this.meter = Math.max(0, this.meter - move.meterCost);
            this.audio.play('specialCast');
            this.effects.addFlash(this.config.color, 0.22);
            this.effects.spawnCallout(move.name || 'SPECIAL!', this.cx, this.y - 22, this.config.color, 15);
            this.effects.spawnGhost(this, this.config.color);
        }

        this.state = 'attack';
        this.currentMoveKey = moveKey;
        this.currentMove = move;
        this.hasHitCurrentMove = false;
        this.canCancelCombo = false;
        if (this.isGrounded) {
            this.vx = this.facing * (move.lunge || 0);
        }
        this.setSprite(move.sprite, true);

        this.audio.playSample(this.config.audio.sword, moveKey === 'special' ? 1.15 : 0.9);
        if (moveKey !== 'light' || Math.random() < 0.45) {
            this.audio.playSample(this.config.audio.voice, moveKey === 'special' ? 1.1 : 0.85);
        }
        return true;
    }

    startDash(dir) {
        const cfg = window.FG.CONFIG;
        if (this.dashCooldown > 0 || !this.isGrounded) return false;
        this.state = 'dash';
        this.dashDir = dir || this.facing;
        this.dashTimer = cfg.DASH_DURATION;
        this.dashCooldown = cfg.DASH_COOLDOWN;
        this.ghostTimer = 0;
        this.vx = this.dashDir * this.config.stats.dashSpeed;
        this.setSprite('run', true);
        this.audio.play('dash');
        this.effects.spawnDust(this.cx, this.bottomY, -this.dashDir, 8);
        this.effects.spawnGhost(this, this.config.color);
        return true;
    }

    update(dt, input, opponent, controlsEnabled) {
        const cfg = window.FG.CONFIG;

        if (this.displayHealth > this.health) {
            this.displayHealth = Math.max(this.health, this.displayHealth - dt * 52);
        } else {
            this.displayHealth = this.health;
        }

        if (this.parryTimer > 0) this.parryTimer = Math.max(0, this.parryTimer - dt);
        if (this.parryCooldown > 0) this.parryCooldown = Math.max(0, this.parryCooldown - dt);
        if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
        if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);
        if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
        if (this.inputBuffer.timer > 0) {
            this.inputBuffer.timer = Math.max(0, this.inputBuffer.timer - dt);
            if (this.inputBuffer.timer === 0) this.inputBuffer.action = null;
        }
        if (this.comboTimer > 0) {
            this.comboTimer = Math.max(0, this.comboTimer - dt);
            if (this.comboTimer === 0) this.comboHitCount = 0;
        }

        if (this.guardRegenDelay > 0) {
            this.guardRegenDelay = Math.max(0, this.guardRegenDelay - dt);
        } else if (this.state !== 'block' && this.state !== 'guardBreak' && this.guard < cfg.MAX_GUARD) {
            this.guard = Math.min(cfg.MAX_GUARD, this.guard + cfg.GUARD_REGEN_RATE * dt);
        }

        if (this.dead) {
            this.vx *= Math.pow(0.08, dt);
            this._applyPhysics(dt);
            this._advanceAnimation(dt, false);
            if (this.framesCurrent >= this.currentSprite.framesMax - 1) {
                this.deathAnimDone = true;
            }
            return;
        }

        // Auto-facing when grounded and not locked into an attack or dash
        if (opponent && !opponent.dead && this.isGrounded && (this.state === 'idle' || this.state === 'run' || this.state === 'block')) {
            if (Math.abs(opponent.cx - this.cx) > 6) {
                this.facing = opponent.cx >= this.cx ? 1 : -1;
            }
        }

        // Queue pressed actions into input buffer
        if (controlsEnabled && input) {
            if (input.blockPressed && this.parryCooldown <= 0 && this.isGrounded && this.canAct()) {
                this.parryTimer = cfg.PARRY_WINDOW;
                this.parryCooldown = 0.28;
            }
            if (input.specialPressed) {
                this.bufferAction('special');
            } else if (input.attackPressed) {
                this.bufferAction('attack');
            } else if (input.dashPressed) {
                this.bufferAction('dash');
            } else if (input.jumpPressed) {
                this.bufferAction('jump');
            }
        }

        const moveDir = controlsEnabled && input ? (input.right ? 1 : 0) - (input.left ? 1 : 0) : 0;
        const holdingBack = moveDir !== 0 && moveDir === -this.facing;
        const wantsBlock = controlsEnabled && input && this.isGrounded && (
            input.block || (holdingBack && opponent && opponent.isThreatening() && Math.abs(opponent.cx - this.cx) < 260)
        );

        // State machine updates
        if (this.state === 'hitstun' || this.state === 'blockstun' || this.state === 'guardBreak') {
            this.stateTimer -= dt;
            this.vx *= Math.pow(0.02, dt);
            if (this.stateTimer <= 0) {
                if (this.state === 'blockstun' && wantsBlock) {
                    this.state = 'block';
                    this.setSprite('idle');
                } else {
                    this.state = this.isGrounded ? 'idle' : 'fall';
                    this.setSprite(this.isGrounded ? 'idle' : 'fall');
                }
            }
        } else if (this.state === 'dash') {
            this.dashTimer -= dt;
            this.ghostTimer -= dt;
            if (this.ghostTimer <= 0) {
                this.effects.spawnGhost(this, this.config.color);
                this.ghostTimer = 0.045;
            }
            if (this.dashTimer <= 0) {
                this.vx *= 0.35;
                this.state = 'idle';
                this.setSprite('idle');
            }
        } else if (this.state === 'attack') {
            this.vx *= Math.pow(0.015, dt);
            if (this.currentMoveKey === 'special') {
                this.ghostTimer -= dt;
                if (this.ghostTimer <= 0) {
                    this.effects.spawnGhost(this, this.config.color);
                    this.ghostTimer = 0.05;
                }
            }

            // Combo cancel window on hit/block
            if (this.canCancelCombo && this.inputBuffer.action) {
                if (this.inputBuffer.action === 'special' && this.currentMoveKey !== 'special' && this.meter >= cfg.SPECIAL_COST) {
                    this.consumeBufferedAction();
                    this.startAttack('special');
                } else if (this.inputBuffer.action === 'attack' && this.currentMoveKey === 'light') {
                    this.consumeBufferedAction();
                    this.startAttack('heavy');
                }
            }

            const finished = this._advanceAnimation(dt, false);
            if (finished) {
                this.state = this.isGrounded ? 'idle' : 'fall';
                this.currentMoveKey = null;
                this.currentMove = null;
                this.hasHitCurrentMove = false;
                this.canCancelCombo = false;
                this.setSprite(this.isGrounded ? 'idle' : 'fall');
            }
            this._applyPhysics(dt);
            return;
        } else {
            // Free / neutral states: idle, run, jump, fall, block
            const buffered = controlsEnabled ? this.inputBuffer.action : null;

            if (buffered === 'special' && this.meter >= cfg.SPECIAL_COST) {
                this.consumeBufferedAction();
                this.startAttack('special');
                this._applyPhysics(dt);
                return;
            }
            if (buffered === 'attack') {
                this.consumeBufferedAction();
                this.startAttack('light');
                this._applyPhysics(dt);
                return;
            }
            if (buffered === 'dash' && this.isGrounded && this.dashCooldown <= 0) {
                this.consumeBufferedAction();
                this.startDash(moveDir || this.facing);
                this._applyPhysics(dt);
                return;
            }
            if (buffered === 'jump' && this.isGrounded) {
                this.consumeBufferedAction();
                this.vy = -this.config.stats.jumpForce;
                this.isGrounded = false;
                this.state = 'jump';
                this.setSprite('jump', true);
                this.audio.play('jump');
                this.effects.spawnDust(this.cx, this.bottomY, 0, 6);
            }

            // Variable jump height: damp upward velocity only when releasing jump
            if (controlsEnabled && input && input.jumpReleased && this.vy < -280) {
                this.vy *= 0.52;
            }

            if (wantsBlock && this.state !== 'jump' && this.state !== 'fall') {
                this.state = 'block';
                this.vx = 0;
                this.setSprite('idle');
            } else {
                const airControl = this.isGrounded ? 1 : 0.85;
                this.vx = moveDir * this.config.stats.speed * airControl;
                if (this.isGrounded) {
                    if (moveDir !== 0) {
                        this.state = 'run';
                        this.setSprite('run');
                    } else {
                        this.state = 'idle';
                        this.setSprite('idle');
                    }
                } else {
                    if (this.vy < 0) {
                        this.state = 'jump';
                        this.setSprite('jump');
                    } else {
                        this.state = 'fall';
                        this.setSprite('fall');
                    }
                }
            }
        }

        const prevGrounded = this.isGrounded;
        this._applyPhysics(dt);
        if (!prevGrounded && this.isGrounded) {
            this.effects.spawnDust(this.cx, this.bottomY, 0, 5);
        }

        const loop = this.state !== 'hitstun' && this.state !== 'guardBreak' && this.state !== 'death';
        this._advanceAnimation(dt, loop);
    }

    _applyPhysics(dt) {
        const cfg = window.FG.CONFIG;
        this.x += this.vx * dt;
        this.y += this.vy * dt;

        if (this.y + this.height >= cfg.GROUND_Y) {
            this.y = cfg.GROUND_Y - this.height;
            this.vy = 0;
            this.isGrounded = true;
        } else {
            this.vy += cfg.GRAVITY * dt;
            this.isGrounded = false;
        }

        if (this.x < cfg.ARENA_LEFT) this.x = cfg.ARENA_LEFT;
        if (this.x + this.width > cfg.ARENA_RIGHT) this.x = cfg.ARENA_RIGHT - this.width;
    }

    _advanceAnimation(dt, loop = true) {
        if (!this.currentSprite) return false;
        const frameTime = 1 / (this.currentSprite.fps || 10);
        this.frameTimer += dt;
        let finished = false;

        while (this.frameTimer >= frameTime) {
            this.frameTimer -= frameTime;
            if (this.framesCurrent < this.currentSprite.framesMax - 1) {
                this.framesCurrent++;
            } else if (loop) {
                this.framesCurrent = 0;
            } else {
                finished = true;
                break;
            }
        }
        return finished;
    }

    receiveHit(attacker, move) {
        const cfg = window.FG.CONFIG;
        if (this.dead) return { type: 'ignored', hitstop: 0 };

        const hitX = (attacker.cx + this.cx) / 2;
        const hitY = this.y + this.height * 0.42;
        const pushDir = attacker.cx <= this.cx ? 1 : -1;

        // Check Parry (Just Guard)
        const canDefend = this.isGrounded && (this.state === 'block' || this.state === 'blockstun' || this.parryTimer > 0) && this.state !== 'attack' && this.state !== 'hitstun' && this.state !== 'guardBreak';
        if (canDefend && this.parryTimer > 0) {
            this.parryTimer = 0;
            this.meter = Math.min(cfg.MAX_METER, this.meter + 18);
            this.guard = Math.min(cfg.MAX_GUARD, this.guard + 16);
            this.vx = pushDir * 140;
            attacker.applyParriedStagger(pushDir);
            this.audio.play('parry');
            this.effects.spawnBlockSparks(hitX, hitY, true);
            this.effects.addShake(7, 0.14);
            this.effects.addFlash('#fde047', 0.22);
            this.effects.spawnCallout('PARRY!', this.cx, this.y - 24, '#fde047', 18);
            return { type: 'parry', hitstop: 0.11 };
        }

        // Check Normal Block (including continuous blockstun against combos)
        if (canDefend && (this.state === 'block' || this.state === 'blockstun')) {
            this.guardRegenDelay = cfg.GUARD_REGEN_DELAY;
            this.guard = Math.max(0, this.guard - move.guardDamage);
            this.meter = Math.min(cfg.MAX_METER, this.meter + 6);
            attacker.meter = Math.min(cfg.MAX_METER, attacker.meter + Math.round(move.meterGain * 0.5));

            // Chip damage cannot KO
            if (this.health > 1 && move.chip > 0) {
                this.health = Math.max(1, this.health - move.chip);
            }

            if (this.guard <= 0) {
                this.state = 'guardBreak';
                this.stateTimer = cfg.GUARD_BREAK_STUN;
                this.guard = 45;
                this.vx = pushDir * move.knockback * 1.1;
                this.setSprite('takeHit', true);
                this.audio.play('guardBreak');
                this.effects.spawnHitSparks(hitX, hitY, '#fb923c', 22, 400);
                this.effects.addShake(11, 0.22);
                this.effects.spawnCallout('GUARD BREAK!', this.cx, this.y - 26, '#fb923c', 16);
                return { type: 'guardBreak', hitstop: 0.11 };
            }

            this.state = 'blockstun';
            this.stateTimer = move.blockstun;
            this.vx = pushDir * move.knockback * 0.72;
            this.audio.play('block');
            this.effects.spawnBlockSparks(hitX, hitY, false);
            this.effects.addShake(4, 0.09);
            return { type: 'block', hitstop: move.hitstop * 0.7 };
        }

        // Counter-hit check
        const isCounter = this.state === 'attack' && !(this.currentMove && this.currentMove.armor);

        // Combo scaling
        this.comboHitCount = this.comboTimer > 0 ? this.comboHitCount + 1 : 1;
        this.comboTimer = Math.max(move.hitstun + 0.35, 0.7);
        const scaling = Math.max(0.5, 1 - (this.comboHitCount - 1) * 0.15);
        const rawDamage = Math.max(1, Math.round(move.damage * scaling * (isCounter ? 1.15 : 1)));

        this.health = Math.max(0, this.health - rawDamage);
        this.meter = Math.min(cfg.MAX_METER, this.meter + 8);
        attacker.meter = Math.min(cfg.MAX_METER, attacker.meter + move.meterGain);

        const isKO = this.health <= 0;
        const hasArmor = !isKO && this.state === 'attack' && this.currentMove && this.currentMove.armor;

        if (isKO) {
            this.dead = true;
            this.state = 'death';
            this.currentMoveKey = null;
            this.currentMove = null;
            this.vx = pushDir * Math.max(220, move.knockback * 0.85);
            if (!this.isGrounded) {
                this.vy = -160;
            }
            this.setSprite('death', true);
            this.audio.play('ko');
            this.effects.spawnHitSparks(hitX, hitY, '#ef4444', 32, 480);
            this.effects.addShake(16, 0.34);
            this.effects.addFlash('#ffffff', 0.45);
            return { type: 'ko', hitstop: 0.15, damage: rawDamage, combo: this.comboHitCount };
        }

        if (!hasArmor) {
            this.state = 'hitstun';
            this.stateTimer = move.hitstun * (isCounter ? 1.15 : 1);
            this.currentMoveKey = null;
            this.currentMove = null;
            this.hasHitCurrentMove = false;
            this.canCancelCombo = false;
            this.vx = pushDir * move.knockback;
            if (!this.isGrounded) {
                this.vy = -220;
            }
            this.setSprite('takeHit', true);
        } else {
            this.flashTimer = 0.14;
            this.effects.spawnCallout('ARMOR!', this.cx, this.y - 22, '#f97316', 14);
        }

        const hitSound = move.meterCost > 0 ? 'hitSpecial' : (move.damage >= 12 ? 'hitHeavy' : 'hitLight');
        this.audio.play(hitSound);
        this.effects.spawnHitSparks(hitX, hitY, move.meterCost > 0 ? attacker.config.color : '#facc15', move.meterCost > 0 ? 24 : 15, move.meterCost > 0 ? 440 : 320);
        this.effects.addShake(move.meterCost > 0 ? 12 : (move.damage >= 12 ? 8 : 5), move.meterCost > 0 ? 0.22 : 0.12);

        if (isCounter) {
            this.effects.spawnCallout('COUNTER!', this.cx, this.y - 24, '#f87171', 15);
        } else if (this.comboHitCount >= 2) {
            this.effects.spawnCallout(`${this.comboHitCount} HITS!`, attacker.cx, attacker.y - 28, '#fde047', 16);
        }

        return { type: 'hit', hitstop: move.hitstop, damage: rawDamage, combo: this.comboHitCount };
    }

    applyParriedStagger(pushDir) {
        this.state = 'hitstun';
        this.stateTimer = 0.3;
        this.currentMoveKey = null;
        this.currentMove = null;
        this.hasHitCurrentMove = false;
        this.canCancelCombo = false;
        this.vx = -pushDir * 210;
        this.setSprite('takeHit', true);
    }

    draw(ctx) {
        const cfg = window.FG.CONFIG;
        // Ground shadow
        const heightAboveGround = Math.max(0, cfg.GROUND_Y - this.bottomY);
        const shadowScale = Math.max(0.45, 1 - heightAboveGround / 320);
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
        ctx.beginPath();
        ctx.ellipse(Math.round(this.cx), cfg.GROUND_Y + 4, 34 * shadowScale, 9 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Special aura
        if (this.state === 'attack' && this.currentMoveKey === 'special') {
            ctx.save();
            ctx.globalAlpha = 0.28;
            ctx.fillStyle = this.config.color;
            ctx.beginPath();
            ctx.ellipse(Math.round(this.cx), Math.round(this.y + this.height * 0.55), 52, 82, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Main sprite
        const sp = this.currentSprite;
        if (sp && sp.image && sp.image.complete && sp.image.naturalWidth > 0) {
            const fw = sp.image.naturalWidth / sp.framesMax;
            const sx = Math.round(this.framesCurrent * fw);
            const sw = Math.round((this.framesCurrent + 1) * fw) - sx;
            const sh = sp.image.naturalHeight;
            const scale = sp.scale || 1;
            const flipX = this.getFlipX();

            ctx.save();
            ctx.translate(Math.round(this.cx), Math.round(this.bottomY));
            ctx.scale(flipX, 1);
            if (this.flashTimer > 0) {
                ctx.filter = 'brightness(2.2)';
            }
            ctx.drawImage(
                sp.image,
                sx, 0, sw, sh,
                -sp.anchorX * scale, -sp.anchorY * scale,
                sw * scale, sh * scale
            );
            ctx.restore();
        }

        // Guard / Parry shield indicator
        if (this.state === 'block' || this.state === 'blockstun' || this.parryTimer > 0) {
            const isParry = this.parryTimer > 0;
            const shieldX = this.cx + this.facing * 36;
            const shieldY = this.y + this.height * 0.48;
            ctx.save();
            ctx.strokeStyle = isParry ? '#fde047' : '#38bdf8';
            ctx.fillStyle = isParry ? 'rgba(253, 224, 71, 0.24)' : 'rgba(56, 189, 248, 0.18)';
            ctx.lineWidth = isParry ? 5 : 3;
            ctx.beginPath();
            ctx.arc(
                Math.round(shieldX),
                Math.round(shieldY),
                isParry ? 46 : 40,
                this.facing === 1 ? -Math.PI * 0.42 : Math.PI * 0.58,
                this.facing === 1 ? Math.PI * 0.42 : Math.PI * 1.42
            );
            ctx.stroke();
            ctx.fill();
            ctx.restore();
        }

        // Guard break dizzy stars
        if (this.state === 'guardBreak') {
            const t = performance.now() * 0.01;
            ctx.save();
            ctx.fillStyle = '#fde047';
            for (let i = 0; i < 3; i++) {
                const a = t + (i * Math.PI * 2) / 3;
                const sx = this.cx + Math.cos(a) * 26;
                const sy = this.y - 12 + Math.sin(a) * 7;
                ctx.fillRect(Math.round(sx - 3), Math.round(sy - 3), 6, 6);
            }
            ctx.restore();
        }
    }
}

window.FG.Fighter = Fighter;
