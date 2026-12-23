window.FG = window.FG || {};

class CPUController {
    constructor(difficulty = 'normal') {
        this.setDifficulty(difficulty);
        this.reset();
    }

    setDifficulty(difficulty) {
        const presets = {
            easy: {
                decisionInterval: 0.44,
                blockChance: 0.16,
                parryChance: 0.0,
                attackChance: 0.30,
                comboChance: 0.14,
                specialChance: 0.16,
                dashChance: 0.08,
                jumpChance: 0.06,
                breatherAfterAttack: 0.55
            },
            normal: {
                decisionInterval: 0.28,
                blockChance: 0.30,
                parryChance: 0.03,
                attackChance: 0.44,
                comboChance: 0.28,
                specialChance: 0.30,
                dashChance: 0.16,
                jumpChance: 0.09,
                breatherAfterAttack: 0.34
            },
            hard: {
                decisionInterval: 0.17,
                blockChance: 0.50,
                parryChance: 0.10,
                attackChance: 0.60,
                comboChance: 0.52,
                specialChance: 0.48,
                dashChance: 0.26,
                jumpChance: 0.13,
                breatherAfterAttack: 0.16
            }
        };
        this.difficulty = presets[difficulty] ? difficulty : 'normal';
        this.params = presets[this.difficulty];
    }

    reset() {
        this.decisionTimer = 0.25;
        this.holdBlockTimer = 0;
        this.breatherTimer = 0;
        this.moveIntent = 0;
        this.wasBlocking = false;
        this.comboCheckedForMove = null;
        this.wasAttacking = false;
    }

    update(dt, self, opponent) {
        const input = {
            left: false,
            right: false,
            jump: false,
            jumpPressed: false,
            jumpReleased: false,
            block: false,
            blockPressed: false,
            attackPressed: false,
            specialPressed: false,
            dashPressed: false
        };

        if (!self || !opponent || self.dead || opponent.dead) return input;

        const dx = opponent.cx - self.cx;
        const dist = Math.abs(dx);
        const toward = dx >= 0 ? 1 : -1;
        const p = this.params;
        const cfg = window.FG.CONFIG;

        if (this.wasAttacking && self.state !== 'attack') {
            this.breatherTimer = p.breatherAfterAttack * (0.7 + Math.random() * 0.6);
            this.comboCheckedForMove = null;
        }
        this.wasAttacking = self.state === 'attack';

        if (this.holdBlockTimer > 0) {
            this.holdBlockTimer = Math.max(0, this.holdBlockTimer - dt);
            input.block = true;
            if (!this.wasBlocking) {
                input.blockPressed = true;
            }
            this.wasBlocking = true;
            return input;
        }
        this.wasBlocking = false;

        // Roll combo follow-up ONCE per connected move instead of every frame
        if (self.state === 'attack' && self.canCancelCombo) {
            if (this.comboCheckedForMove !== self.currentMoveKey) {
                this.comboCheckedForMove = self.currentMoveKey;
                if (self.currentMoveKey === 'light' && Math.random() < p.comboChance) {
                    input.attackPressed = true;
                } else if (self.meter >= cfg.SPECIAL_COST && Math.random() < p.specialChance * 0.7) {
                    input.specialPressed = true;
                }
            }
            return input;
        }

        // Brief recovery/breathing pause after finishing an attack so player can counterplay
        if (this.breatherTimer > 0) {
            this.breatherTimer = Math.max(0, this.breatherTimer - dt);
            if (dist < 140) {
                input.left = toward > 0;
                input.right = toward < 0;
            }
            return input;
        }

        // Reactive defense when opponent attacks within strike range
        if (opponent.isThreatening() && dist < 200 && self.isGrounded && self.canAct()) {
            this.decisionTimer -= dt;
            if (this.decisionTimer <= 0) {
                this.decisionTimer = p.decisionInterval * 1.1;
                if (Math.random() < p.parryChance) {
                    input.block = true;
                    input.blockPressed = true;
                    this.holdBlockTimer = 0.12;
                    this.wasBlocking = true;
                    return input;
                }
                if (Math.random() < p.blockChance) {
                    input.block = true;
                    this.holdBlockTimer = 0.22 + Math.random() * 0.14;
                    this.wasBlocking = true;
                    return input;
                }
            }
        }

        this.decisionTimer -= dt;
        if (this.decisionTimer <= 0) {
            this.decisionTimer = p.decisionInterval * (0.8 + Math.random() * 0.55);

            // Punish guard-broken opponent
            if (opponent.state === 'guardBreak' && dist < 220) {
                if (self.meter >= cfg.SPECIAL_COST && Math.random() < p.specialChance) {
                    input.specialPressed = true;
                } else {
                    input.attackPressed = true;
                }
                this.moveIntent = toward;
            } else if (dist > 260) {
                this.moveIntent = toward;
                if (Math.random() < p.dashChance && self.dashCooldown <= 0) {
                    input.dashPressed = true;
                } else if (Math.random() < p.jumpChance && self.isGrounded) {
                    input.jump = true;
                    input.jumpPressed = true;
                }
            } else if (dist > 155) {
                const roll = Math.random();
                if (self.meter >= cfg.SPECIAL_COST && roll < p.specialChance * 0.35) {
                    input.specialPressed = true;
                    this.moveIntent = 0;
                } else if (roll < p.attackChance * 0.55) {
                    input.attackPressed = true;
                    this.moveIntent = toward;
                } else if (roll < 0.72) {
                    this.moveIntent = toward;
                } else if (roll < 0.88) {
                    this.moveIntent = 0;
                } else {
                    this.moveIntent = -toward;
                }
            } else {
                const roll = Math.random();
                if (self.meter >= cfg.SPECIAL_COST && roll < p.specialChance * 0.35) {
                    input.specialPressed = true;
                } else if (roll < p.attackChance) {
                    input.attackPressed = true;
                } else if (roll < p.attackChance + 0.16 && self.dashCooldown <= 0) {
                    this.moveIntent = -toward;
                    input.dashPressed = true;
                } else if (roll < p.attackChance + 0.28) {
                    input.block = true;
                    this.holdBlockTimer = 0.2;
                } else {
                    this.moveIntent = Math.random() < 0.6 ? -toward : 0;
                }
            }
        }

        if (this.moveIntent < 0) input.left = true;
        if (this.moveIntent > 0) input.right = true;
        return input;
    }
}

window.FG.CPUController = CPUController;
