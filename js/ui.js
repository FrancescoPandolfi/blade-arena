window.FG = window.FG || {};

class UIManager {
    constructor(callbacks) {
        this.cb = callbacks;
        this.el = {
            stage: document.getElementById('stageWrapper'),
            p1Name: document.getElementById('p1Name'),
            p2Name: document.getElementById('p2Name'),
            p1Health: document.getElementById('p1Health'),
            p1Trail: document.getElementById('p1HealthTrail'),
            p2Health: document.getElementById('p2Health'),
            p2Trail: document.getElementById('p2HealthTrail'),
            p1Meter: document.getElementById('p1Meter'),
            p2Meter: document.getElementById('p2Meter'),
            p1MeterReady: document.getElementById('p1MeterReady'),
            p2MeterReady: document.getElementById('p2MeterReady'),
            p1Guard: document.getElementById('p1Guard'),
            p2Guard: document.getElementById('p2Guard'),
            p1Rounds: document.getElementById('p1Rounds'),
            p2Rounds: document.getElementById('p2Rounds'),
            timer: document.getElementById('timer'),
            roundLabel: document.getElementById('roundLabel'),
            controlsHint: document.getElementById('controlsHint'),
            menuOverlay: document.getElementById('menuOverlay'),
            bannerOverlay: document.getElementById('bannerOverlay'),
            bannerMain: document.getElementById('bannerMain'),
            bannerSub: document.getElementById('bannerSub'),
            pauseOverlay: document.getElementById('pauseOverlay'),
            matchEndOverlay: document.getElementById('matchEndOverlay'),
            winnerTitle: document.getElementById('winnerTitle'),
            winnerScore: document.getElementById('winnerScore'),
            difficultyGroup: document.getElementById('difficultyGroup'),
            p1RosterBtns: document.getElementById('p1RosterBtns'),
            p2RosterBtns: document.getElementById('p2RosterBtns'),
            p1PreviewCanvas: document.getElementById('p1PreviewCanvas'),
            p2PreviewCanvas: document.getElementById('p2PreviewCanvas'),
            p1PreviewName: document.getElementById('p1PreviewName'),
            p1PreviewTitle: document.getElementById('p1PreviewTitle'),
            p2PreviewName: document.getElementById('p2PreviewName'),
            p2PreviewTitle: document.getElementById('p2PreviewTitle'),
            p1HudPortrait: document.getElementById('p1HudPortrait'),
            p2HudPortrait: document.getElementById('p2HudPortrait'),
            muteBtn: document.getElementById('muteBtn'),
            crtBtn: document.getElementById('crtBtn'),
            fullBtn: document.getElementById('fullBtn'),
            pauseBtn: document.getElementById('pauseBtn')
        };

        this.portraitImages = {};
        this._preloadPortraits();

        this.selection = {
            mode: '1p',
            difficulty: 'normal',
            p1Roster: 'king',
            p2Roster: 'kenji',
            crt: true
        };

        this._buildRosterButtons();
        this._bindEvents();
        this._syncMenuUI();
    }

    _preloadPortraits() {
        for (const id of window.FG.ROSTER_ORDER) {
            const f = window.FG.ROSTER[id];
            const img = new Image();
            img.src = f.portrait.src;
            img.onload = () => this._refreshAllPortraits();
            this.portraitImages[id] = img;
        }
    }

    _drawPortrait(canvas, rosterId, targetFacing) {
        if (!canvas) return;
        const f = window.FG.ROSTER[rosterId];
        const img = this.portraitImages[rosterId];
        const ctx = canvas.getContext('2d');
        const w = canvas.width;
        const h = canvas.height;
        ctx.imageSmoothingEnabled = false;

        // Retro gradient backdrop tinted with fighter color
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#1e293b');
        grad.addColorStop(1, '#09090f');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = f.color;
        ctx.globalAlpha = 0.18;
        ctx.fillRect(0, h * 0.55, w, h * 0.45);
        ctx.globalAlpha = 1;

        if (!img || !img.complete || img.naturalWidth === 0) return;
        const p = f.portrait;
        const flipX = f.nativeFacing === targetFacing ? 1 : -1;

        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.scale(flipX, 1);
        ctx.drawImage(img, p.sx, p.sy, p.sw, p.sh, -w / 2, -h / 2, w, h);
        ctx.restore();
    }

    _refreshAllPortraits() {
        this.el.p1RosterBtns.querySelectorAll('canvas[data-portrait]').forEach((cv) => {
            this._drawPortrait(cv, cv.dataset.portrait, 1);
        });
        this.el.p2RosterBtns.querySelectorAll('canvas[data-portrait]').forEach((cv) => {
            this._drawPortrait(cv, cv.dataset.portrait, -1);
        });
        this._drawPortrait(this.el.p1PreviewCanvas, this.selection.p1Roster, 1);
        this._drawPortrait(this.el.p2PreviewCanvas, this.selection.p2Roster, -1);
        this._drawPortrait(this.el.p1HudPortrait, this.selection.p1Roster, 1);
        this._drawPortrait(this.el.p2HudPortrait, this.selection.p2Roster, -1);
    }

    _buildRosterButtons() {
        const roster = window.FG.ROSTER;
        const order = window.FG.ROSTER_ORDER;

        const buildFor = (container, key, facing) => {
            container.innerHTML = '';
            for (const id of order) {
                const f = roster[id];
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'retro-chip fighter-card';
                btn.dataset.roster = id;

                const cv = document.createElement('canvas');
                cv.className = 'card-portrait';
                cv.width = 44;
                cv.height = 44;
                cv.dataset.portrait = id;

                const labelWrap = document.createElement('span');
                labelWrap.className = 'card-meta';
                labelWrap.innerHTML = `<span class="card-name">${f.name}</span><span class="card-role" style="color:${f.color}">${f.title}</span>`;

                btn.appendChild(cv);
                btn.appendChild(labelWrap);

                btn.addEventListener('click', () => {
                    this.selection[key] = id;
                    this.cb.onMenuSound('menuMove');
                    this._syncMenuUI();
                });
                container.appendChild(btn);
                this._drawPortrait(cv, id, facing);
            }
        };

        buildFor(this.el.p1RosterBtns, 'p1Roster', 1);
        buildFor(this.el.p2RosterBtns, 'p2Roster', -1);
    }

    _bindEvents() {
        document.querySelectorAll('[data-mode]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.selection.mode = btn.dataset.mode;
                this.cb.onMenuSound('menuMove');
                this._syncMenuUI();
            });
        });

        document.querySelectorAll('[data-diff]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.selection.difficulty = btn.dataset.diff;
                this.cb.onMenuSound('menuMove');
                this._syncMenuUI();
            });
        });

        document.getElementById('startBtn').addEventListener('click', () => {
            this.cb.onMenuSound('menuSelect');
            this.cb.onStartMatch({ ...this.selection });
        });

        document.getElementById('resumeBtn').addEventListener('click', () => {
            this.cb.onMenuSound('menuSelect');
            this.cb.onTogglePause();
        });

        document.getElementById('pauseRematchBtn').addEventListener('click', () => {
            this.cb.onMenuSound('menuSelect');
            this.cb.onRematch();
        });

        document.getElementById('pauseMenuBtn').addEventListener('click', () => {
            this.cb.onMenuSound('menuMove');
            this.cb.onReturnMenu();
        });

        document.getElementById('rematchBtn').addEventListener('click', () => {
            this.cb.onMenuSound('menuSelect');
            this.cb.onRematch();
        });

        document.getElementById('endMenuBtn').addEventListener('click', () => {
            this.cb.onMenuSound('menuMove');
            this.cb.onReturnMenu();
        });

        this.el.muteBtn.addEventListener('click', () => {
            const muted = this.cb.onToggleMute();
            this.setMuted(muted);
        });

        this.el.crtBtn.addEventListener('click', () => {
            this.selection.crt = !this.selection.crt;
            this.el.stage.classList.toggle('crt-on', this.selection.crt);
            this.el.crtBtn.textContent = this.selection.crt ? 'CRT:ON' : 'CRT:OFF';
            this.cb.onMenuSound('menuMove');
        });

        this.el.fullBtn.addEventListener('click', () => {
            const shell = document.querySelector('.arcade-shell');
            if (!document.fullscreenElement) {
                (shell.requestFullscreen ? shell.requestFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
            } else {
                document.exitFullscreen().catch(() => {});
            }
            this.cb.onMenuSound('menuMove');
        });

        document.addEventListener('fullscreenchange', () => {
            this.el.fullBtn.textContent = document.fullscreenElement ? 'EXIT' : 'FULL';
        });

        this.el.pauseBtn.addEventListener('click', () => {
            this.cb.onTogglePause();
        });
    }

    _syncMenuUI() {
        document.querySelectorAll('[data-mode]').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.mode === this.selection.mode);
        });
        document.querySelectorAll('[data-diff]').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.diff === this.selection.difficulty);
        });
        this.el.difficultyGroup.classList.toggle('hidden', this.selection.mode !== '1p');

        this.el.p1RosterBtns.querySelectorAll('.retro-chip').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.roster === this.selection.p1Roster);
        });
        this.el.p2RosterBtns.querySelectorAll('.retro-chip').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.roster === this.selection.p2Roster);
        });

        const p1F = window.FG.ROSTER[this.selection.p1Roster];
        const p2F = window.FG.ROSTER[this.selection.p2Roster];
        this.el.p1PreviewName.textContent = p1F.name;
        this.el.p1PreviewTitle.textContent = p1F.title;
        this.el.p1PreviewTitle.style.color = p1F.color;
        this.el.p2PreviewName.textContent = p2F.name;
        this.el.p2PreviewTitle.textContent = p2F.title;
        this.el.p2PreviewTitle.style.color = p2F.color;
        this._drawPortrait(this.el.p1PreviewCanvas, this.selection.p1Roster, 1);
        this._drawPortrait(this.el.p2PreviewCanvas, this.selection.p2Roster, -1);
    }

    setMuted(muted) {
        this.el.muteBtn.textContent = muted ? 'SFX:OFF' : 'SFX:ON';
        this.el.muteBtn.classList.toggle('muted', muted);
    }

    showMenu() {
        this.el.menuOverlay.classList.remove('hidden');
        this.el.pauseOverlay.classList.add('hidden');
        this.el.matchEndOverlay.classList.add('hidden');
        this.hideBanner();
    }

    hideMenu() {
        this.el.menuOverlay.classList.add('hidden');
    }

    showPause(show) {
        this.el.pauseOverlay.classList.toggle('hidden', !show);
    }

    showBanner(main, sub = '', tone = 'gold') {
        this.el.bannerMain.textContent = main;
        this.el.bannerSub.textContent = sub;
        this.el.bannerOverlay.dataset.tone = tone;
        this.el.bannerOverlay.classList.remove('hidden');
    }

    hideBanner() {
        this.el.bannerOverlay.classList.add('hidden');
    }

    showMatchEnd(winnerText, scoreText) {
        this.hideBanner();
        this.el.winnerTitle.textContent = winnerText;
        this.el.winnerScore.textContent = scoreText;
        this.el.matchEndOverlay.classList.remove('hidden');
    }

    hideMatchEnd() {
        this.el.matchEndOverlay.classList.add('hidden');
    }

    setupMatchHUD(p1, p2, mode, difficulty) {
        this.el.p1Name.textContent = `${p1.config.name}`;
        this.el.p2Name.textContent = mode === '1p'
            ? `${p2.config.name} [CPU ${difficulty.toUpperCase()}]`
            : `${p2.config.name} [P2]`;
        this._drawPortrait(this.el.p1HudPortrait, p1.config.id, 1);
        this._drawPortrait(this.el.p2HudPortrait, p2.config.id, -1);

        if (mode === '1p') {
            this.el.controlsHint.textContent = 'P1: A/D MOVE · W JUMP · S BLOCK/PARRY · F/SPACE ATK · G SPECIAL · E/SHIFT DASH · P PAUSE · M MUTE';
        } else {
            this.el.controlsHint.textContent = 'P1: WASD + F/G/E  |  P2: ARROWS + K/L/O  |  P PAUSE · M MUTE';
        }
    }

    updateHUD(p1, p2, roundTimer, roundNumber) {
        const cfg = window.FG.CONFIG;

        const p1HpPct = Math.max(0, Math.min(100, (p1.health / cfg.MAX_HEALTH) * 100));
        const p1TrailPct = Math.max(0, Math.min(100, (p1.displayHealth / cfg.MAX_HEALTH) * 100));
        const p2HpPct = Math.max(0, Math.min(100, (p2.health / cfg.MAX_HEALTH) * 100));
        const p2TrailPct = Math.max(0, Math.min(100, (p2.displayHealth / cfg.MAX_HEALTH) * 100));

        this.el.p1Health.style.width = `${p1HpPct}%`;
        this.el.p1Trail.style.width = `${p1TrailPct}%`;
        this.el.p2Health.style.width = `${p2HpPct}%`;
        this.el.p2Trail.style.width = `${p2TrailPct}%`;

        this.el.p1Health.classList.toggle('low', p1HpPct <= 25);
        this.el.p2Health.classList.toggle('low', p2HpPct <= 25);

        const p1MeterPct = Math.max(0, Math.min(100, (p1.meter / cfg.MAX_METER) * 100));
        const p2MeterPct = Math.max(0, Math.min(100, (p2.meter / cfg.MAX_METER) * 100));
        this.el.p1Meter.style.width = `${p1MeterPct}%`;
        this.el.p2Meter.style.width = `${p2MeterPct}%`;
        this.el.p1Meter.classList.toggle('ready', p1.meter >= cfg.SPECIAL_COST);
        this.el.p2Meter.classList.toggle('ready', p2.meter >= cfg.SPECIAL_COST);
        this.el.p1MeterReady.classList.toggle('visible', p1.meter >= cfg.SPECIAL_COST);
        this.el.p2MeterReady.classList.toggle('visible', p2.meter >= cfg.SPECIAL_COST);

        this.el.p1Guard.style.width = `${Math.max(0, (p1.guard / cfg.MAX_GUARD) * 100)}%`;
        this.el.p2Guard.style.width = `${Math.max(0, (p2.guard / cfg.MAX_GUARD) * 100)}%`;

        const secs = Math.max(0, Math.ceil(roundTimer));
        this.el.timer.textContent = String(secs).padStart(2, '0');
        this.el.timer.classList.toggle('urgent', secs <= 10);
        this.el.roundLabel.textContent = `R${roundNumber}`;

        this._renderRoundPips(this.el.p1Rounds, p1.roundWins);
        this._renderRoundPips(this.el.p2Rounds, p2.roundWins);
    }

    _renderRoundPips(container, wins) {
        const pips = container.children;
        for (let i = 0; i < pips.length; i++) {
            pips[i].classList.toggle('won', i < wins);
        }
    }
}

window.FG.UIManager = UIManager;
