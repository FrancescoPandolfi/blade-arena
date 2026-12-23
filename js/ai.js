window.FG = window.FG || {};

class CPUController {
    constructor(difficulty = 'normal') {
        this.setDifficulty(difficulty);
        this.reset();
    }

    setDifficulty(difficulty) {
        const presets = {
            easy: {
                decisionInterval: 0.30,
                blockChance: 0.22,
                parryChance: 0.02,
                attackChance: 0.38,
                comboChance: 0.30,
                specialChance: 0.22,
                dashChance: 0.12,
                jumpChance: 0.08,
                breatherAfterAttack: 0.22
            },
            normal: {
                decisionInterval: 0.19,
                blockChance: 0.40,
                parryChance: 0.06,
                attackChance: 0.54,
                comboChance: 0.48,
                specialChance: 0.38,
                dashChance: 0.22,
                jumpChance: 0.11,
                breatherAfterAttack: 0.12
            },
            hard: {
                decisionInterval: 0.11,
                blockChance: 0.62,
                parryChance: 0.16,
                attackChance: 0.72,
                comboChance: 0.72,
                specialChance: 0.60,
                dashChance: 0.34,
                jumpChance: 0.15,
                breatherAfterAttack: 0.05
            }
        };
        this.difficulty = presets[difficulty] ? difficulty : 'normal';
        this.params = presets[this.difficulty];
    }

    reset() {
        this.decisionTimer = 0.15;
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
            this.breatherTimer = p.breatherAfterAttack * (0.75 + Math.random() * 0.5);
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

        // Combo follow-up rolled once per connected move
        if (self.state === 'attack' && self.canCancelCombo) {
            if (this.comboCheckedForMove !== self.currentMoveKey) {
                this.comboCheckedForMove = self.currentMoveKey;
                if (self.currentMoveKey === 'light' && Math.random() < p.comboChance) {
                    input.attackPressed = true;
                } else if (self.meter >= cfg.SPECIAL_COST && Math.random() < p.specialChance * 0.85) {
                    input.specialPressed = true;
                }
            }
            return input;
        }

        // Brief human-like beat after finishing an attack string
        if (this.breatherTimer > 0) {
            this.breatherTimer = Math.max(0, this.breatherTimer - dt);
            return input;
        }

        // Reactive defense when opponent attacks within strike range
        if (opponent.isThreatening() && dist < 210 && self.isGrounded && self.canAct()) {
            this.decisionTimer -= dt * 1.15;
            if (this.decisionTimer <= 0) {
                this.decisionTimer = p.decisionInterval;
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
            this.decisionTimer = p.decisionInterval * (0.75 + Math.random() * 0.5);

            // Punish guard-broken or whiffed opponent
            if (opponent.state === 'guardBreak' && dist < 240) {
                if (self.meter >= cfg.SPECIAL_COST) {
                    input.specialPressed = true;
                } else {
                    input.attackPressed = true;
                }
                this.moveIntent = toward;
            } else if (dist > 250) {
                // Approach or dash in
                this.moveIntent = toward;
                if (Math.random() < p.dashChance && self.dashCooldown <= 0) {
                    input.dashPressed = true;
                } else if (Math.random() < p.jumpChance && self.isGrounded) {
                    input.jump = true;
                    input.jumpPressed = true;
                }
            } else if (dist > 155) {
                // Footsies range
                const roll = Math.random();
                if (self.meter >= cfg.SPECIAL_COST && roll < p.specialChance * 0.45) {
                    input.specialPressed = true;
                    this.moveIntent = 0;
                } else if (roll < p.attackChance * 0.7) {
                    input.attackPressed = true;
                    this.moveIntent = toward;
                } else if (roll < 0.78) {
                    this.moveIntent = toward;
                } else {
                    this.moveIntent = -toward;
                }
            } else {
                // Close range
                const roll = Math.random();
                if (self.meter >= cfg.SPECIAL_COST && roll < p.specialChance * 0.5) {
                    input.specialPressed = true;
                } else if (roll < p.attackChance) {
                    input.attackPressed = true;
                } else if (roll < p.attackChance + 0.14 && self.dashCooldown <= 0) {
                    this.moveIntent = -toward;
                    input.dashPressed = true;
                } else if (roll < p.attackChance + 0.24) {
                    input.block = true;
                    this.holdBlockTimer = 0.2;
                } else {
                    this.moveIntent = Math.random() < 0.5 ? -toward : 0;
                }
            }
        }

        if (this.moveIntent < 0) input.left = true;
        if (this.moveIntent > 0) input.right = true;
        return input;
    }
}

window.FG.CPUController = CPUController;
