window.FG = window.FG || {};

class AudioManager {
    constructor() {
        this.muted = false;
        this.unlocked = false;
        this.ctx = null;
        this.master = null;
        this.bgMusic = null;
        this.samples = {};
        this._initAudioElements();
    }

    _initAudioElements() {
        const files = {
            kingSword: { src: './audio/mixkit-metal-hit-woosh-1485.wav', volume: 0.34 },
            kingVoice: { src: './audio/mixkit-effort-man-voice-2170.wav', volume: 0.26 },
            kenjiVoice: { src: './audio/mixkit-fighting-man-voice-2172.wav', volume: 0.26 },
            kenjiSword: { src: './audio/mixkit-fantasy-sword-slide-2798.wav', volume: 0.34 }
        };

        for (const [key, cfg] of Object.entries(files)) {
            this.samples[key] = cfg;
        }

        try {
            this.bgMusic = new Audio('./audio/bg-music.mp3');
            this.bgMusic.loop = true;
            this.bgMusic.volume = 0.15;
            this.bgMusic.preload = 'auto';
        } catch (_) {
            this.bgMusic = null;
        }
    }

    unlock() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                try {
                    this.ctx = new AudioCtx();
                    const comp = this.ctx.createDynamicsCompressor();
                    comp.threshold.value = -10;
                    comp.ratio.value = 6;
                    comp.connect(this.ctx.destination);
                    this.master = comp;
                } catch (_) {
                    this.ctx = null;
                    this.master = null;
                }
            }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
        this.unlocked = true;
    }

    startMusic() {
        if (!this.bgMusic || this.muted) return;
        this.unlock();
        if (this.bgMusic.paused) {
            this.bgMusic.play().catch(() => {});
        }
    }

    stopMusic() {
        if (!this.bgMusic) return;
        try {
            this.bgMusic.pause();
            this.bgMusic.currentTime = 0;
        } catch (_) {}
    }

    toggleMute() {
        this.muted = !this.muted;
        if (this.bgMusic) {
            if (this.muted) {
                this.bgMusic.pause();
            } else if (this.unlocked) {
                this.bgMusic.play().catch(() => {});
            }
        }
        return this.muted;
    }

    playSample(key, volumeScale = 1) {
        if (this.muted || !this.samples[key]) return;
        const { src, volume } = this.samples[key];
        try {
            const el = new Audio(src);
            el.volume = Math.min(1, volume * volumeScale);
            el.play().catch(() => {});
        } catch (_) {}
    }

    _tone(freq, endFreq, duration, type = 'square', gainVal = 0.14, delay = 0) {
        if (this.muted) return;
        this.unlock();
        if (!this.ctx) return;

        const now = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq !== freq) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
        }
        gain.gain.setValueAtTime(gainVal, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        osc.connect(gain);
        gain.connect(this.master || this.ctx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.01);
    }

    _noise(duration, gainVal = 0.14, filterFreq = 1200, delay = 0) {
        if (this.muted) return;
        this.unlock();
        if (!this.ctx) return;

        const sampleRate = this.ctx.sampleRate;
        const frameCount = Math.max(1, Math.floor(sampleRate * duration));
        const buffer = this.ctx.createBuffer(1, frameCount, sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < frameCount; i++) {
            data[i] = (Math.random() * 2 - 1) * (1 - i / frameCount);
        }

        const now = this.ctx.currentTime + delay;
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(filterFreq, now);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(gainVal, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        source.connect(filter);
        filter.connect(gain);
        gain.connect(this.master || this.ctx.destination);
        source.start(now);
    }

    play(name) {
        if (this.muted) return;
        switch (name) {
            case 'hitLight':
                // Punchy arcade slap + low-end thud + crisp slash bite
                this._noise(0.11, 0.55, 1100);
                this._tone(220, 52, 0.12, 'triangle', 0.52);
                this._tone(420, 120, 0.07, 'square', 0.24);
                break;
            case 'hitHeavy':
                // Heavy crunching impact + sub drop + steel snap
                this._noise(0.18, 0.68, 780);
                this._tone(180, 38, 0.2, 'sawtooth', 0.55);
                this._tone(120, 32, 0.22, 'sine', 0.6);
                this._tone(620, 140, 0.09, 'square', 0.28, 0.01);
                break;
            case 'hitSpecial':
                // Explosive arcade super impact
                this._noise(0.28, 0.78, 920);
                this._tone(240, 36, 0.28, 'sawtooth', 0.62);
                this._tone(130, 28, 0.32, 'sine', 0.65);
                this._tone(780, 190, 0.2, 'square', 0.34, 0.02);
                this._noise(0.16, 0.45, 2200, 0.04);
                break;
            case 'block':
                // Sharp metallic blade-on-blade guard clang
                this._tone(740, 420, 0.11, 'triangle', 0.46);
                this._tone(1180, 760, 0.09, 'square', 0.24);
                this._noise(0.08, 0.36, 2600);
                break;
            case 'parry':
                // Bright resonant golden parry chime
                this._tone(980, 1480, 0.16, 'triangle', 0.52);
                this._tone(1480, 2080, 0.24, 'sine', 0.44, 0.03);
                this._noise(0.06, 0.28, 3400);
                break;
            case 'guardBreak':
                this._noise(0.26, 0.65, 1600);
                this._tone(480, 75, 0.28, 'sawtooth', 0.52);
                this._tone(260, 50, 0.3, 'square', 0.34, 0.03);
                break;
            case 'dash':
                this._noise(0.11, 0.22, 1900);
                this._tone(260, 520, 0.08, 'triangle', 0.14);
                break;
            case 'jump':
                this._tone(190, 420, 0.09, 'square', 0.11);
                break;
            case 'specialCast':
                this._tone(260, 780, 0.2, 'sawtooth', 0.3);
                this._tone(520, 1040, 0.18, 'square', 0.22, 0.04);
                break;
            case 'roundStart':
                this._tone(330, 330, 0.12, 'square', 0.2, 0);
                this._tone(440, 440, 0.16, 'square', 0.22, 0.14);
                break;
            case 'fight':
                this._tone(523, 523, 0.1, 'square', 0.26, 0);
                this._tone(784, 784, 0.24, 'square', 0.3, 0.1);
                break;
            case 'ko':
                this._noise(0.42, 0.72, 520);
                this._tone(260, 36, 0.48, 'sawtooth', 0.56);
                this._tone(160, 28, 0.54, 'sine', 0.62, 0.05);
                break;
            case 'victory':
                this._tone(523, 523, 0.12, 'square', 0.2, 0);
                this._tone(659, 659, 0.12, 'square', 0.2, 0.12);
                this._tone(784, 784, 0.14, 'square', 0.22, 0.24);
                this._tone(1046, 1046, 0.32, 'square', 0.26, 0.38);
                break;
            case 'menuMove':
                this._tone(440, 540, 0.05, 'square', 0.14);
                break;
            case 'menuSelect':
                this._tone(520, 880, 0.09, 'square', 0.18);
                break;
        }
    }
}

window.FG.AudioManager = AudioManager;
