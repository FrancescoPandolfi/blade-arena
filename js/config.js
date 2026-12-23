window.FG = window.FG || {};

window.FG.CONFIG = {
    CANVAS_WIDTH: 1024,
    CANVAS_HEIGHT: 576,
    GROUND_Y: 452,
    ARENA_LEFT: 52,
    ARENA_RIGHT: 972,
    FIXED_DT: 1 / 60,
    MAX_DT: 0.05,
    GRAVITY: 2550,
    ROUND_TIME: 60,
    ROUNDS_TO_WIN: 2,
    MAX_HEALTH: 100,
    MAX_GUARD: 100,
    MAX_METER: 100,
    SPECIAL_COST: 50,
    PARRY_WINDOW: 0.16,
    INPUT_BUFFER_TIME: 0.14,
    COMBO_WINDOW: 0.32,
    DASH_DURATION: 0.16,
    DASH_COOLDOWN: 0.55,
    GUARD_REGEN_DELAY: 1.1,
    GUARD_REGEN_RATE: 22,
    GUARD_BREAK_STUN: 0.85,
    PUSHBOX_WIDTH: 52
};

window.FG.CONTROLS = {
    p1: {
        left: ['KeyA'],
        right: ['KeyD'],
        jump: ['KeyW'],
        block: ['KeyS'],
        attack: ['KeyF', 'Space'],
        special: ['KeyG'],
        dash: ['KeyE', 'ShiftLeft']
    },
    p2: {
        left: ['ArrowLeft'],
        right: ['ArrowRight'],
        jump: ['ArrowUp'],
        block: ['ArrowDown'],
        attack: ['KeyK', 'Numpad1'],
        special: ['KeyL', 'Numpad2'],
        dash: ['KeyO', 'ShiftRight']
    }
};

window.FG.ROSTER = {
    king: {
        id: 'king',
        name: 'FURIOUS KING',
        title: 'ROYAL BRUISER',
        color: '#f5b700',
        accent: '#3b82f6',
        nativeFacing: 1,
        portrait: { src: './img/king/Idle.png', sx: 192, sy: 142, sw: 86, sh: 86 },
        stats: {
            speed: 315,
            jumpForce: 900,
            dashSpeed: 760,
            hurtbox: { width: 56, height: 148 }
        },
        audio: {
            sword: 'kingSword',
            voice: 'kingVoice'
        },
        sprites: {
            idle: { src: './img/king/Idle.png', framesMax: 8, fps: 9, anchorX: 229, anchorY: 302, scale: 1 },
            run: { src: './img/king/Run.png', framesMax: 8, fps: 12, anchorX: 223, anchorY: 302, scale: 1 },
            jump: { src: './img/king/Jump.png', framesMax: 2, fps: 8, anchorX: 228, anchorY: 302, scale: 1 },
            fall: { src: './img/king/Fall.png', framesMax: 2, fps: 8, anchorX: 225, anchorY: 287, scale: 1 },
            attack1: { src: './img/king/Attack1.png', framesMax: 4, fps: 13, anchorX: 230, anchorY: 302, scale: 1 },
            attack2: { src: './img/king/Attack2.png', framesMax: 4, fps: 12, anchorX: 80, anchorY: 104, scale: 2.88 },
            special: { src: './img/king/Attack3.png', framesMax: 4, fps: 11, anchorX: 49, anchorY: 104, scale: 2.88 },
            takeHit: { src: './img/king/Take-Hit-silhouette.png', framesMax: 4, fps: 12, anchorX: 229, anchorY: 303, scale: 1 },
            death: { src: './img/king/Death.png', framesMax: 6, fps: 8, anchorX: 229, anchorY: 302, scale: 1 }
        },
        moves: {
            light: {
                sprite: 'attack1',
                damage: 9,
                chip: 2,
                guardDamage: 14,
                hitstun: 0.24,
                blockstun: 0.16,
                knockback: 185,
                hitstop: 0.05,
                meterGain: 12,
                meterCost: 0,
                lunge: 95,
                activeFrames: [2, 2],
                hitbox: { offsetX: 26, offsetY: 28, width: 158, height: 74 }
            },
            heavy: {
                sprite: 'attack2',
                damage: 14,
                chip: 3,
                guardDamage: 24,
                hitstun: 0.34,
                blockstun: 0.22,
                knockback: 300,
                hitstop: 0.08,
                meterGain: 16,
                meterCost: 0,
                lunge: 150,
                activeFrames: [2, 2],
                hitbox: { offsetX: 20, offsetY: 18, width: 175, height: 88 }
            },
            special: {
                name: 'ROYAL CHARGE',
                sprite: 'special',
                damage: 24,
                chip: 6,
                guardDamage: 38,
                hitstun: 0.45,
                blockstun: 0.26,
                knockback: 450,
                hitstop: 0.13,
                meterGain: 0,
                meterCost: 50,
                lunge: 460,
                armor: true,
                activeFrames: [2, 3],
                hitbox: { offsetX: 20, offsetY: 10, width: 195, height: 105 }
            }
        }
    },
    kenji: {
        id: 'kenji',
        name: 'KENJI',
        title: 'SHADOW BLADE',
        color: '#38bdf8',
        accent: '#a855f7',
        nativeFacing: -1,
        portrait: { src: './img/kenji/Idle.png', sx: 224, sy: 186, sw: 76, sh: 76 },
        stats: {
            speed: 355,
            jumpForce: 940,
            dashSpeed: 840,
            hurtbox: { width: 54, height: 144 }
        },
        audio: {
            sword: 'kenjiSword',
            voice: 'kenjiVoice'
        },
        sprites: {
            idle: { src: './img/kenji/Idle.png', framesMax: 4, fps: 8, anchorX: 271, anchorY: 338, scale: 1 },
            run: { src: './img/kenji/Run.png', framesMax: 8, fps: 13, anchorX: 280, anchorY: 341, scale: 1 },
            jump: { src: './img/kenji/Jump.png', framesMax: 2, fps: 8, anchorX: 254, anchorY: 338, scale: 1 },
            fall: { src: './img/kenji/Fall.png', framesMax: 2, fps: 8, anchorX: 260, anchorY: 341, scale: 1 },
            attack1: { src: './img/kenji/Attack1.png', framesMax: 4, fps: 15, anchorX: 282, anchorY: 337, scale: 1 },
            attack2: { src: './img/kenji/Attack2.png', framesMax: 4, fps: 14, anchorX: 104, anchorY: 127, scale: 2.65, nativeFacing: 1 },
            special: { src: './img/kenji/Attack2.png', framesMax: 4, fps: 12, anchorX: 104, anchorY: 127, scale: 2.65, nativeFacing: 1 },
            takeHit: { src: './img/kenji/Take-Hit.png', framesMax: 3, fps: 12, anchorX: 252, anchorY: 332, scale: 1 },
            death: { src: './img/kenji/Death.png', framesMax: 7, fps: 8, anchorX: 261, anchorY: 332, scale: 1 }
        },
        moves: {
            light: {
                sprite: 'attack1',
                damage: 8,
                chip: 2,
                guardDamage: 12,
                hitstun: 0.22,
                blockstun: 0.14,
                knockback: 165,
                hitstop: 0.045,
                meterGain: 12,
                meterCost: 0,
                lunge: 115,
                activeFrames: [2, 2],
                hitbox: { offsetX: 20, offsetY: 22, width: 185, height: 76 }
            },
            heavy: {
                sprite: 'attack2',
                damage: 12,
                chip: 3,
                guardDamage: 20,
                hitstun: 0.30,
                blockstun: 0.20,
                knockback: 260,
                hitstop: 0.075,
                meterGain: 15,
                meterCost: 0,
                lunge: 185,
                activeFrames: [2, 3],
                hitbox: { offsetX: 24, offsetY: 20, width: 180, height: 82 }
            },
            special: {
                name: 'SHADOW CUT',
                sprite: 'special',
                damage: 22,
                chip: 5,
                guardDamage: 34,
                hitstun: 0.42,
                blockstun: 0.24,
                knockback: 420,
                hitstop: 0.125,
                meterGain: 0,
                meterCost: 50,
                lunge: 540,
                armor: true,
                activeFrames: [2, 3],
                hitbox: { offsetX: 22, offsetY: 16, width: 200, height: 92 }
            }
        }
    },
    knight: {
        id: 'knight',
        name: 'HERO KNIGHT',
        title: 'IRON VANGUARD',
        color: '#e2e8f0',
        accent: '#ef4444',
        nativeFacing: 1,
        portrait: { src: './img/hero-knight/Idle.png', sx: 222, sy: 168, sw: 82, sh: 82 },
        stats: {
            speed: 330,
            jumpForce: 915,
            dashSpeed: 790,
            hurtbox: { width: 56, height: 146 }
        },
        audio: {
            sword: 'kingSword',
            voice: 'kenjiVoice'
        },
        sprites: {
            idle: { src: './img/hero-knight/Idle.png', framesMax: 11, fps: 10, anchorX: 268, anchorY: 315, scale: 1 },
            run: { src: './img/hero-knight/Run.png', framesMax: 8, fps: 12, anchorX: 259, anchorY: 318, scale: 1 },
            jump: { src: './img/hero-knight/Jump.png', framesMax: 3, fps: 9, anchorX: 256, anchorY: 313, scale: 1 },
            fall: { src: './img/hero-knight/Fall.png', framesMax: 3, fps: 9, anchorX: 258, anchorY: 313, scale: 1 },
            attack1: { src: './img/hero-knight/Attack1.png', framesMax: 7, fps: 18, anchorX: 240, anchorY: 316, scale: 1 },
            attack2: { src: './img/hero-knight/Attack2.png', framesMax: 7, fps: 17, anchorX: 77, anchorY: 113, scale: 2.78 },
            special: { src: './img/hero-knight/Attack2.png', framesMax: 7, fps: 15, anchorX: 77, anchorY: 113, scale: 2.78 },
            takeHit: { src: './img/hero-knight/Take-Hit.png', framesMax: 4, fps: 12, anchorX: 96, anchorY: 113, scale: 2.78 },
            death: { src: './img/hero-knight/Death.png', framesMax: 11, fps: 11, anchorX: 96, anchorY: 113, scale: 2.78 }
        },
        moves: {
            light: {
                sprite: 'attack1',
                damage: 8,
                chip: 2,
                guardDamage: 14,
                hitstun: 0.23,
                blockstun: 0.16,
                knockback: 175,
                hitstop: 0.05,
                meterGain: 13,
                meterCost: 0,
                lunge: 105,
                activeFrames: [3, 4],
                hitbox: { offsetX: 24, offsetY: 22, width: 165, height: 80 }
            },
            heavy: {
                sprite: 'attack2',
                damage: 13,
                chip: 3,
                guardDamage: 22,
                hitstun: 0.32,
                blockstun: 0.21,
                knockback: 280,
                hitstop: 0.08,
                meterGain: 16,
                meterCost: 0,
                lunge: 165,
                activeFrames: [3, 4],
                hitbox: { offsetX: 22, offsetY: 16, width: 175, height: 88 }
            },
            special: {
                name: 'AEGIS CLEAVE',
                sprite: 'special',
                damage: 23,
                chip: 6,
                guardDamage: 36,
                hitstun: 0.44,
                blockstun: 0.26,
                knockback: 440,
                hitstop: 0.13,
                meterGain: 0,
                meterCost: 50,
                lunge: 480,
                armor: true,
                activeFrames: [3, 5],
                hitbox: { offsetX: 20, offsetY: 10, width: 195, height: 100 }
            }
        }
    },
    shogun: {
        id: 'shogun',
        name: 'SHOGUN ONI',
        title: 'CRIMSON WARLORD',
        color: '#ef4444',
        accent: '#f59e0b',
        nativeFacing: -1,
        portrait: { src: './img/shogun/Idle.png', sx: 224, sy: 186, sw: 76, sh: 76 },
        stats: {
            speed: 300,
            jumpForce: 890,
            dashSpeed: 810,
            hurtbox: { width: 56, height: 146 }
        },
        audio: {
            sword: 'kenjiSword',
            voice: 'kingVoice'
        },
        sprites: {
            idle: { src: './img/shogun/Idle.png', framesMax: 4, fps: 7, anchorX: 271, anchorY: 338, scale: 1 },
            run: { src: './img/shogun/Run.png', framesMax: 8, fps: 12, anchorX: 280, anchorY: 341, scale: 1 },
            jump: { src: './img/shogun/Jump.png', framesMax: 2, fps: 8, anchorX: 254, anchorY: 338, scale: 1 },
            fall: { src: './img/shogun/Fall.png', framesMax: 2, fps: 8, anchorX: 260, anchorY: 341, scale: 1 },
            attack1: { src: './img/shogun/Attack1.png', framesMax: 4, fps: 13, anchorX: 282, anchorY: 337, scale: 1 },
            attack2: { src: './img/shogun/Attack2.png', framesMax: 4, fps: 12, anchorX: 104, anchorY: 127, scale: 2.65, nativeFacing: 1 },
            special: { src: './img/shogun/Attack2.png', framesMax: 4, fps: 11, anchorX: 104, anchorY: 127, scale: 2.65, nativeFacing: 1 },
            takeHit: { src: './img/shogun/Take-Hit.png', framesMax: 3, fps: 11, anchorX: 252, anchorY: 332, scale: 1 },
            death: { src: './img/shogun/Death.png', framesMax: 7, fps: 8, anchorX: 261, anchorY: 332, scale: 1 }
        },
        moves: {
            light: {
                sprite: 'attack1',
                damage: 10,
                chip: 2,
                guardDamage: 16,
                hitstun: 0.25,
                blockstun: 0.16,
                knockback: 210,
                hitstop: 0.055,
                meterGain: 13,
                meterCost: 0,
                lunge: 110,
                activeFrames: [2, 2],
                hitbox: { offsetX: 20, offsetY: 20, width: 188, height: 78 }
            },
            heavy: {
                sprite: 'attack2',
                damage: 16,
                chip: 4,
                guardDamage: 26,
                hitstun: 0.35,
                blockstun: 0.22,
                knockback: 340,
                hitstop: 0.085,
                meterGain: 16,
                meterCost: 0,
                lunge: 180,
                activeFrames: [2, 3],
                hitbox: { offsetX: 22, offsetY: 18, width: 185, height: 86 }
            },
            special: {
                name: 'ONI WRATH',
                sprite: 'special',
                damage: 27,
                chip: 7,
                guardDamage: 42,
                hitstun: 0.48,
                blockstun: 0.28,
                knockback: 490,
                hitstop: 0.14,
                meterGain: 0,
                meterCost: 50,
                lunge: 500,
                armor: true,
                activeFrames: [2, 3],
                hitbox: { offsetX: 20, offsetY: 12, width: 205, height: 96 }
            }
        }
    }
};

window.FG.ROSTER_ORDER = ['king', 'kenji', 'knight', 'shogun'];
