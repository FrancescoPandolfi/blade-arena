window.FG = window.FG || {};

class InputManager {
    constructor() {
        this.held = new Set();
        this.justPressed = new Set();
        this.justReleased = new Set();
        this.dirStacks = { p1: [], p2: [] };
        this.gameCodes = new Set();

        for (const side of ['p1', 'p2']) {
            for (const codes of Object.values(window.FG.CONTROLS[side])) {
                for (const code of codes) {
                    this.gameCodes.add(code);
                }
            }
        }
        this.gameCodes.add('Space');
        this.gameCodes.add('ArrowUp');
        this.gameCodes.add('ArrowDown');
        this.gameCodes.add('ArrowLeft');
        this.gameCodes.add('ArrowRight');

        this._onKeyDown = (e) => this.handleKeyDown(e);
        this._onKeyUp = (e) => this.handleKeyUp(e);
        this._onClear = () => this.clearAll();

        window.addEventListener('keydown', this._onKeyDown);
        window.addEventListener('keyup', this._onKeyUp);
        window.addEventListener('blur', this._onClear);
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) this.clearAll();
        });
    }

    handleKeyDown(e) {
        if (this.gameCodes.has(e.code)) {
            e.preventDefault();
        }
        if (e.repeat) return;

        if (!this.held.has(e.code)) {
            this.held.add(e.code);
            this.justPressed.add(e.code);
            this._pushDir('p1', e.code);
            this._pushDir('p2', e.code);
        }
    }

    handleKeyUp(e) {
        if (this.held.has(e.code)) {
            this.held.delete(e.code);
            this.justReleased.add(e.code);
            this._removeDir('p1', e.code);
            this._removeDir('p2', e.code);
        }
    }

    _pushDir(side, code) {
        const ctrl = window.FG.CONTROLS[side];
        const stack = this.dirStacks[side];
        if (ctrl.left.includes(code)) {
            const idx = stack.indexOf('left');
            if (idx !== -1) stack.splice(idx, 1);
            stack.push('left');
        } else if (ctrl.right.includes(code)) {
            const idx = stack.indexOf('right');
            if (idx !== -1) stack.splice(idx, 1);
            stack.push('right');
        }
    }

    _removeDir(side, code) {
        const ctrl = window.FG.CONTROLS[side];
        const stack = this.dirStacks[side];
        if (ctrl.left.includes(code)) {
            const idx = stack.indexOf('left');
            if (idx !== -1) stack.splice(idx, 1);
        } else if (ctrl.right.includes(code)) {
            const idx = stack.indexOf('right');
            if (idx !== -1) stack.splice(idx, 1);
        }
    }

    clearAll() {
        this.held.clear();
        this.justPressed.clear();
        this.justReleased.clear();
        this.dirStacks.p1.length = 0;
        this.dirStacks.p2.length = 0;
    }

    _any(set, codes) {
        for (const c of codes) {
            if (set.has(c)) return true;
        }
        return false;
    }

    getPlayerInput(side) {
        const ctrl = window.FG.CONTROLS[side];
        const stack = this.dirStacks[side];
        const topDir = stack.length > 0 ? stack[stack.length - 1] : null;
        return {
            left: topDir === 'left',
            right: topDir === 'right',
            jump: this._any(this.held, ctrl.jump),
            jumpPressed: this._any(this.justPressed, ctrl.jump),
            jumpReleased: this._any(this.justReleased, ctrl.jump),
            block: this._any(this.held, ctrl.block),
            blockPressed: this._any(this.justPressed, ctrl.block),
            attackPressed: this._any(this.justPressed, ctrl.attack),
            specialPressed: this._any(this.justPressed, ctrl.special),
            dashPressed: this._any(this.justPressed, ctrl.dash)
        };
    }

    consumeStepTransitions() {
        this.justPressed.clear();
        this.justReleased.clear();
    }
}

function boxesOverlap(a, b) {
    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    );
}

class Game {
    constructor() {
        const cfg = window.FG.CONFIG;
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.canvas.width = cfg.CANVAS_WIDTH;
        this.canvas.height = cfg.CANVAS_HEIGHT;
        this.ctx.imageSmoothingEnabled = false;

        this.bgImage = new Image();
        this.bgImage.src = './img/environment.jpg';

        this.audio = new window.FG.AudioManager();
        this.effects = new window.FG.EffectsManager();
        this.flyingEye = new window.FG.FlyingEyeProp();
        this.input = new InputManager();
        this.cpu = new window.FG.CPUController('normal');

        this.mode = '1p';
        this.difficulty = 'normal';
        this.p1Roster = 'king';
        this.p2Roster = 'kenji';

        this.phase = 'MENU'; // MENU | INTRO | FIGHTING | ROUND_END | MATCH_END
        this.paused = false;
        this.phaseTimer = 0;
        this.introStage = 0;
        this.roundNumber = 1;
        this.roundTimer = cfg.ROUND_TIME;
        this.hitstopTimer = 0;
        this.koSlowMoTimer = 0;

        this.p1 = null;
        this.p2 = null;
        this._spawnPreviewFighters();

        this.ui = new window.FG.UIManager({
            onStartMatch: (opts) => this.startMatch(opts),
            onRematch: () => this.rematch(),
            onReturnMenu: () => this.returnToMenu(),
            onTogglePause: () => this.togglePause(),
            onToggleMute: () => this.audio.toggleMute(),
            onMenuSound: (s) => this.audio.play(s)
        });

        this._bindGlobalShortcuts();
        this.ui.showMenu();
        this.ui.updateHUD(this.p1, this.p2, this.roundTimer, this.roundNumber);

        this.lastTime = performance.now();
        this.accumulator = 0;
        this._rafId = window.requestAnimationFrame((t) => this._loop(t));
    }

    _spawnPreviewFighters() {
        this.p1 = new window.FG.Fighter({
            slot: 'p1',
            rosterId: this.p1Roster,
            startX: 250,
            facing: 1,
            audio: this.audio,
            effects: this.effects
        });
        this.p2 = new window.FG.Fighter({
            slot: 'p2',
            rosterId: this.p2Roster,
            startX: 774,
            facing: -1,
            audio: this.audio,
            effects: this.effects
        });
    }

    _bindGlobalShortcuts() {
        const unlockOnce = () => this.audio.unlock();
        window.addEventListener('pointerdown', unlockOnce, { once: true });
        window.addEventListener('keydown', (e) => {
            this.audio.unlock();
            if (e.repeat) return;

            if (e.code === 'KeyM') {
                const muted = this.audio.toggleMute();
                this.ui.setMuted(muted);
                return;
            }
            if (e.code === 'KeyP' || e.code === 'Escape') {
                if (this.phase === 'FIGHTING' || this.phase === 'INTRO') {
                    this.togglePause();
                } else if (this.phase === 'MATCH_END' && e.code === 'Escape') {
                    this.returnToMenu();
                }
                return;
            }
            if (e.code === 'Enter' && this.phase === 'MENU') {
                this.audio.play('menuSelect');
                this.startMatch({ ...this.ui.selection });
                return;
            }
            if ((e.code === 'KeyR' || e.code === 'Enter') && this.phase === 'MATCH_END') {
                this.audio.play('menuSelect');
                this.rematch();
                return;
            }
            if (e.code === 'KeyR' && this.paused) {
                this.audio.play('menuSelect');
                this.rematch();
            }
        });
    }

    startMatch(opts) {
        this.mode = opts.mode;
        this.difficulty = opts.difficulty;
        this.p1Roster = opts.p1Roster;
        this.p2Roster = opts.p2Roster;
        this.cpu.setDifficulty(this.difficulty);

        this.p1 = new window.FG.Fighter({
            slot: 'p1',
            rosterId: this.p1Roster,
            startX: 250,
            facing: 1,
            audio: this.audio,
            effects: this.effects
        });
        this.p2 = new window.FG.Fighter({
            slot: 'p2',
            rosterId: this.p2Roster,
            startX: 774,
            facing: -1,
            audio: this.audio,
            effects: this.effects
        });

        this.roundNumber = 1;
        this.paused = false;
        this.ui.hideMenu();
        this.ui.hideMatchEnd();
        this.ui.showPause(false);
        this.ui.setupMatchHUD(this.p1, this.p2, this.mode, this.difficulty);
        this.audio.startMusic();
        this._startRound(true);
    }

    rematch() {
        this.startMatch({
            mode: this.mode,
            difficulty: this.difficulty,
            p1Roster: this.p1Roster,
            p2Roster: this.p2Roster
        });
    }

    returnToMenu() {
        this.paused = false;
        this.phase = 'MENU';
        this.hitstopTimer = 0;
        this.koSlowMoTimer = 0;
        this.input.clearAll();
        this.effects.reset();
        this.audio.stopMusic();
        this._spawnPreviewFighters();
        this.roundNumber = 1;
        this.roundTimer = window.FG.CONFIG.ROUND_TIME;
        this.ui.showMenu();
        this.ui.updateHUD(this.p1, this.p2, this.roundTimer, this.roundNumber);
    }

    togglePause() {
        if (this.phase !== 'FIGHTING' && this.phase !== 'INTRO') return;
        this.paused = !this.paused;
        this.input.clearAll();
        this.ui.showPause(this.paused);
    }

    _startRound(resetMeter) {
        const cfg = window.FG.CONFIG;
        this.p1.resetForRound(resetMeter);
        this.p2.resetForRound(resetMeter);
        this.cpu.reset();
        this.effects.reset();
        this.input.clearAll();

        this.roundTimer = cfg.ROUND_TIME;
        this.hitstopTimer = 0;
        this.koSlowMoTimer = 0;
        this.phase = 'INTRO';
        this.introStage = 0;
        this.phaseTimer = 1.05;

        const isFinal = this.p1.roundWins === cfg.ROUNDS_TO_WIN - 1 && this.p2.roundWins === cfg.ROUNDS_TO_WIN - 1;
        const label = isFinal ? 'FINAL ROUND' : `ROUND ${this.roundNumber}`;
        this.ui.showBanner(label, 'GET READY', 'gold');
        this.audio.play('roundStart');
        this.ui.updateHUD(this.p1, this.p2, this.roundTimer, this.roundNumber);
    }

    _endRound(reason) {
        if (this.phase !== 'FIGHTING') return;
        const cfg = window.FG.CONFIG;
        this.phase = 'ROUND_END';
        this.phaseTimer = 2.2;
        this.input.clearAll();

        let headline = 'TIME OVER';
        let sub = '';
        let tone = 'gold';

        const p1Dead = this.p1.health <= 0;
        const p2Dead = this.p2.health <= 0;

        if (p1Dead && p2Dead) {
            headline = 'DOUBLE K.O.!';
            tone = 'red';
            if (this.p1.roundWins < cfg.ROUNDS_TO_WIN - 1) this.p1.roundWins++;
            if (this.p2.roundWins < cfg.ROUNDS_TO_WIN - 1) this.p2.roundWins++;
            sub = 'DRAW ROUND';
        } else if (p2Dead || (reason === 'time' && this.p1.health > this.p2.health)) {
            this.p1.roundWins++;
            const perfect = this.p1.health === cfg.MAX_HEALTH;
            headline = reason === 'time' ? 'TIME OVER' : (perfect ? 'PERFECT K.O.!' : 'K.O.!');
            sub = `${this.p1.config.name} WINS ROUND`;
            tone = perfect ? 'cyan' : 'gold';
        } else if (p1Dead || (reason === 'time' && this.p2.health > this.p1.health)) {
            this.p2.roundWins++;
            const perfect = this.p2.health === cfg.MAX_HEALTH;
            headline = reason === 'time' ? 'TIME OVER' : (perfect ? 'PERFECT K.O.!' : 'K.O.!');
            sub = `${this.p2.config.name} WINS ROUND`;
            tone = perfect ? 'cyan' : 'red';
        } else {
            headline = 'DRAW!';
            sub = 'EQUAL HEALTH';
        }

        this.ui.showBanner(headline, sub, tone);
        this.ui.updateHUD(this.p1, this.p2, this.roundTimer, this.roundNumber);
    }

    _resolvePushbox() {
        if (this.p1.dead || this.p2.dead) return;
        const cfg = window.FG.CONFIG;
        if (Math.abs(this.p1.y - this.p2.y) > 105) return;

        const dx = this.p2.cx - this.p1.cx;
        const minDist = cfg.PUSHBOX_WIDTH;
        const absDx = Math.abs(dx);
        if (absDx < minDist) {
            const overlap = (minDist - absDx) / 2;
            const dir = dx === 0 ? (this.p1.facing === 1 ? 1 : -1) : Math.sign(dx);
            this.p1.x -= dir * overlap;
            this.p2.x += dir * overlap;

            // Clamp both to arena bounds
            for (const f of [this.p1, this.p2]) {
                if (f.x < cfg.ARENA_LEFT) f.x = cfg.ARENA_LEFT;
                if (f.x + f.width > cfg.ARENA_RIGHT) f.x = cfg.ARENA_RIGHT - f.width;
            }
        }
    }

    _resolveCombat() {
        const p1Box = this.p1.getActiveHitbox();
        const p2Box = this.p2.getActiveHitbox();
        const p1Hits = p1Box && boxesOverlap(p1Box, this.p2.getHurtbox());
        const p2Hits = p2Box && boxesOverlap(p2Box, this.p1.getHurtbox());

        let maxHitstop = 0;

        if (p1Hits) {
            const move = this.p1.currentMove;
            this.p1.hasHitCurrentMove = true;
            this.p1.canCancelCombo = true;
            const res = this.p2.receiveHit(this.p1, move);
            maxHitstop = Math.max(maxHitstop, res.hitstop || 0);
            if (res.type === 'ko') this.koSlowMoTimer = 0.65;
        }

        if (p2Hits) {
            const move = this.p2.currentMove;
            this.p2.hasHitCurrentMove = true;
            this.p2.canCancelCombo = true;
            const res = this.p1.receiveHit(this.p2, move);
            maxHitstop = Math.max(maxHitstop, res.hitstop || 0);
            if (res.type === 'ko') this.koSlowMoTimer = 0.65;
        }

        if (maxHitstop > 0) {
            this.hitstopTimer = Math.max(this.hitstopTimer, maxHitstop);
        }
    }

    _fixedUpdate(dt) {
        this.flyingEye.update(dt);

        if (this.phase === 'MENU') {
            this.p1.update(dt, null, this.p2, false);
            this.p2.update(dt, null, this.p1, false);
            this.effects.update(dt);
            this.input.consumeStepTransitions();
            return;
        }

        if (this.paused) {
            this.input.consumeStepTransitions();
            return;
        }

        if (this.hitstopTimer > 0) {
            this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
            this.effects.update(dt * 0.5);
            return;
        }

        let simDt = dt;
        if (this.koSlowMoTimer > 0) {
            this.koSlowMoTimer = Math.max(0, this.koSlowMoTimer - dt);
            simDt = dt * 0.34;
        }

        const p1Input = this.input.getPlayerInput('p1');
        const p2Input = this.mode === '1p'
            ? (this.phase === 'FIGHTING' ? this.cpu.update(simDt, this.p2, this.p1) : null)
            : this.input.getPlayerInput('p2');

        const controlsActive = this.phase === 'FIGHTING';
        this.p1.update(simDt, p1Input, this.p2, controlsActive);
        this.p2.update(simDt, p2Input, this.p1, controlsActive);
        this._resolvePushbox();
        this.effects.update(simDt);

        if (this.phase === 'INTRO') {
            this.phaseTimer -= dt;
            if (this.introStage === 0 && this.phaseTimer <= 0) {
                this.introStage = 1;
                this.phaseTimer = 0.65;
                this.ui.showBanner('FIGHT!', '', 'cyan');
                this.audio.play('fight');
            } else if (this.introStage === 1 && this.phaseTimer <= 0) {
                this.ui.hideBanner();
                this.phase = 'FIGHTING';
            }
        } else if (this.phase === 'FIGHTING') {
            this._resolveCombat();

            if (this.p1.health <= 0 || this.p2.health <= 0) {
                this._endRound('ko');
            } else {
                this.roundTimer = Math.max(0, this.roundTimer - simDt);
                if (this.roundTimer <= 0) {
                    this._endRound('time');
                }
            }
        } else if (this.phase === 'ROUND_END') {
            this.phaseTimer -= dt;
            if (this.phaseTimer <= 0) {
                const targetWins = window.FG.CONFIG.ROUNDS_TO_WIN;
                if (this.p1.roundWins >= targetWins || this.p2.roundWins >= targetWins) {
                    this.phase = 'MATCH_END';
                    const winner = this.p1.roundWins >= targetWins
                        ? `${this.p1.config.name} WINS!`
                        : `${this.p2.config.name} WINS!`;
                    this.audio.play('victory');
                    this.ui.showMatchEnd(winner, `ROUNDS ${this.p1.roundWins} - ${this.p2.roundWins}`);
                } else {
                    this.roundNumber++;
                    this._startRound(false);
                }
            }
        }

        this.ui.updateHUD(this.p1, this.p2, this.roundTimer, this.roundNumber);
        this.input.consumeStepTransitions();
    }

    _render() {
        const cfg = window.FG.CONFIG;
        const ctx = this.ctx;
        const shake = this.effects.getShakeOffset();

        ctx.save();
        ctx.fillStyle = '#09090b';
        ctx.fillRect(0, 0, cfg.CANVAS_WIDTH, cfg.CANVAS_HEIGHT);
        ctx.translate(Math.round(shake.x), Math.round(shake.y));

        if (this.bgImage.complete && this.bgImage.naturalWidth > 0) {
            ctx.drawImage(this.bgImage, 0, 0, cfg.CANVAS_WIDTH, cfg.CANVAS_HEIGHT);
        }

        this.flyingEye.draw(ctx);
        this.effects.drawGhosts(ctx);

        // Draw attacking fighter on top for cleaner readability
        if (this.p2.state === 'attack' && this.p1.state !== 'attack') {
            this.p1.draw(ctx);
            this.p2.draw(ctx);
        } else {
            this.p2.draw(ctx);
            this.p1.draw(ctx);
        }

        this.effects.drawForeground(ctx, cfg.CANVAS_WIDTH, cfg.CANVAS_HEIGHT);
        ctx.restore();
    }

    _loop(now) {
        const cfg = window.FG.CONFIG;
        const rawDt = Math.min(Math.max(0, (now - this.lastTime) / 1000), cfg.MAX_DT);
        this.lastTime = now;

        this.accumulator += rawDt;
        while (this.accumulator >= cfg.FIXED_DT) {
            this._fixedUpdate(cfg.FIXED_DT);
            this.accumulator -= cfg.FIXED_DT;
        }

        this._render();
        this._rafId = window.requestAnimationFrame((t) => this._loop(t));
    }
}

window.FG.Game = Game;
