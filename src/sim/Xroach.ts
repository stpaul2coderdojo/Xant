import { DiffusionGrid } from './DiffusionGrid';
import { soundEngine } from './AudioSynth';

export class Xroach {
  public id: string;
  public name: string;
  public x: number;
  public y: number;
  public angle: number;
  public speed: number = 1.6;
  public baseSpeed: number = 1.6;
  public health: number = 75;
  public maxHealth: number = 75;
  public legPhase: number = Math.random() * Math.PI * 2;
  public isScared: boolean = false;
  public carriesSpore: boolean = true;

  // Symbiosis & Peace Pact state
  public isPacified: boolean = false;
  public peaceBond: number = 0; // 0 to 100 hydrocarbon mimicry bond
  public harmonyPulse: number = Math.random() * Math.PI * 2;
  public greetingCooldown: number = 0;

  constructor(x: number, y: number, pacified: boolean = false) {
    this.id = Math.random().toString(36).substring(2, 9);
    this.name = `Carapace-${Math.floor(10 + Math.random() * 90)}`;
    this.x = x;
    this.y = y;
    this.angle = Math.random() * Math.PI * 2;
    if (pacified) {
      this.pacify(true);
    }
  }

  public pacify(instantCleanse: boolean = false) {
    this.isPacified = true;
    this.isScared = false;
    this.peaceBond = Math.max(this.peaceBond, instantCleanse ? 100 : 50);
    if (instantCleanse || this.peaceBond >= 50) {
      this.carriesSpore = false;
    }
  }

  public breakPeace() {
    this.isPacified = false;
    this.peaceBond = 0;
    this.carriesSpore = true;
  }

  public update(
    dt: number,
    speedMultiplier: number,
    grid: DiffusionGrid,
    motherX: number,
    motherY: number,
    isPeaceActive: boolean = false
  ): boolean {
    const effSpeed = this.speed * speedMultiplier;
    this.legPhase += 0.35 * effSpeed;
    this.harmonyPulse += 0.05 * speedMultiplier;
    if (this.greetingCooldown > 0) {
      this.greetingCooldown = Math.max(0, this.greetingCooldown - dt * speedMultiplier);
    }

    const peaceful = isPeaceActive || this.isPacified;

    if (peaceful) {
      this.isScared = false;
      this.speed = this.baseSpeed * 0.85;
      // Gradually deepen cuticular hydrocarbon bond & heal under the peace accord
      this.peaceBond = Math.min(100, this.peaceBond + 4.0 * dt * speedMultiplier);
      if (this.peaceBond >= 50) {
        this.carriesSpore = false;
      }
      if (this.health < this.maxHealth) {
        this.health = Math.min(this.maxHealth, this.health + 1.5 * dt * speedMultiplier);
      }

      // Gently navigate along trails or towards food & sanctum harmony
      const { col, row } = grid.worldToGrid(this.x, this.y);
      const localPath = grid.pathogen[row * grid.cols + col];
      if (!this.carriesSpore && localPath > 0.05) {
        // Cleansed symbiotic Xroaches act as beneficial detritivores, digesting stray fungal spores
        grid.cleansePathogen(this.x, this.y, 16, 0.25 * speedMultiplier);
      }

      if (grid.food[row * grid.cols + col] > 0.1) {
        this.speed = this.baseSpeed * 0.65;
      } else {
        this.angle += (Math.random() - 0.5) * 0.2;
      }
    } else {
      // Hostile / fearful state: flee away from Holy Mother Sanctum
      const dx = this.x - motherX;
      const dy = this.y - motherY;
      const distToMother = Math.hypot(dx, dy);

      if (distToMother < 220) {
        this.isScared = true;
        this.speed = this.baseSpeed * 2.2;
        this.angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.3;
      } else {
        this.isScared = false;
        this.speed = this.baseSpeed;
        // Scavenge: gently attracted to food scent
        const { col, row } = grid.worldToGrid(this.x, this.y);
        if (grid.food[row * grid.cols + col] > 0.1) {
          this.speed = this.baseSpeed * 0.8;
        } else {
          this.angle += (Math.random() - 0.5) * 0.25;
        }
      }

      // Leaks pathogen spores into the diffusion grid when unpacified
      if (this.carriesSpore && Math.random() < 0.3) {
        grid.addPathogen(this.x, this.y, 0.02 * speedMultiplier, 0);
      }
    }

    // Move
    const nextX = this.x + Math.cos(this.angle) * effSpeed;
    const nextY = this.y + Math.sin(this.angle) * effSpeed;

    if (grid.isWall(nextX, nextY)) {
      this.angle += Math.PI * 0.7 + (Math.random() - 0.5) * 0.5;
    } else {
      this.x = nextX;
      this.y = nextY;
    }

    // Screen bounds bounce
    if (this.x < 12) { this.x = 12; this.angle = Math.PI - this.angle; }
    if (this.x > grid.width - 12) { this.x = grid.width - 12; this.angle = Math.PI - this.angle; }
    if (this.y < 12) { this.y = 12; this.angle = -this.angle; }
    if (this.y > grid.height - 12) { this.y = grid.height - 12; this.angle = -this.angle; }

    return this.health > 0;
  }

  public takeDamage(dmg: number, grid: DiffusionGrid) {
    this.health -= dmg;
    this.speed = this.baseSpeed * 1.8;
    // Release alarm and burst of spores
    grid.addAlarm(this.x, this.y, 0.4);
    if (this.carriesSpore) {
      grid.addPathogen(this.x, this.y, 0.08, 1);
    }
    soundEngine.playMandibleClick();
  }

  public draw(ctx: CanvasRenderingContext2D, isSelected: boolean = false, isPeaceActive: boolean = false) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    const peaceful = isPeaceActive || this.isPacified;

    if (isSelected) {
      ctx.strokeStyle = peaceful ? '#2dd4bf' : '#ef4444';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Symbiotic Cuticular Peace Halo
    if (peaceful) {
      const auraR = 20 + Math.sin(this.harmonyPulse) * 2.5;
      const grad = ctx.createRadialGradient(0, 0, 6, 0, 0, auraR);
      grad.addColorStop(0, 'rgba(45, 212, 191, 0.28)');
      grad.addColorStop(0.6, 'rgba(251, 191, 36, 0.14)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Long whipping antennae
    ctx.strokeStyle = peaceful ? '#5eead4' : '#a16207';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(12, -3); ctx.bezierCurveTo(24, -14, 30, -18, 36, -22);
    ctx.moveTo(12, 3); ctx.bezierCurveTo(24, 14, 30, 18, 36, 22);
    ctx.stroke();

    // Spiny Roach Legs (6 fast legs)
    const legPhase = Math.sin(this.legPhase);
    ctx.strokeStyle = peaceful ? '#5c4028' : '#451a03';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    // Left legs
    ctx.moveTo(4, -5); ctx.lineTo(8, -14 + legPhase * 4); ctx.lineTo(14, -20 + legPhase * 4);
    ctx.moveTo(-2, -5); ctx.lineTo(-4, -16 - legPhase * 4); ctx.lineTo(-8, -22 - legPhase * 4);
    ctx.moveTo(-8, -5); ctx.lineTo(-14, -15 + legPhase * 4); ctx.lineTo(-20, -19 + legPhase * 4);
    // Right legs
    ctx.moveTo(4, 5); ctx.lineTo(8, 14 - legPhase * 4); ctx.lineTo(14, 20 - legPhase * 4);
    ctx.moveTo(-2, 5); ctx.lineTo(-4, 16 + legPhase * 4); ctx.lineTo(-8, 22 + legPhase * 4);
    ctx.moveTo(-8, 5); ctx.lineTo(-14, 15 - legPhase * 4); ctx.lineTo(-20, 19 - legPhase * 4);
    ctx.stroke();

    // Roach Flat Dorsal Pronotum & Elytra (Wings)
    ctx.fillStyle = peaceful ? '#292218' : '#2a1104';
    ctx.strokeStyle = peaceful ? '#2dd4bf' : '#713f12';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Shimmering wing cover (Iridescent gold-teal when peaceful, amber-brown otherwise)
    ctx.fillStyle = peaceful ? 'rgba(45, 212, 191, 0.35)' : 'rgba(180, 83, 9, 0.45)';
    ctx.beginPath();
    ctx.ellipse(-2, 0, 14, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Golden Sacred Truce Mark on Dorsal Shield
    if (peaceful) {
      ctx.fillStyle = '#fcd34d';
      ctx.beginPath();
      ctx.arc(-2, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Head shield
    ctx.fillStyle = peaceful ? '#1f2926' : '#1c0a02';
    ctx.beginPath();
    ctx.ellipse(11, 0, 6, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Health bar above roach if damaged
    if (this.health < this.maxHealth) {
      const pct = Math.max(0, this.health / this.maxHealth);
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(-12, -15, 24, 3);
      ctx.fillStyle = peaceful ? '#2dd4bf' : '#ef4444';
      ctx.fillRect(-12, -15, 24 * pct, 3);
    }

    ctx.restore();
  }
}
