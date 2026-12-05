import {
  CasteType,
  DayNightCycle,
  FoodSource,
  FormicariumChamber,
  InfectionStage,
  PheromonePulse,
  QueenEdict,
  SimulationStats,
  ViewMode,
  ActiveTool,
} from './types';
import { DiffusionGrid } from './DiffusionGrid';
import { FormicariumHabitat } from './FormicariumHabitat';
import { MotherQueen } from './MotherQueen';
import { Xant } from './Xant';
import { Egg } from './Egg';
import { Xroach } from './Xroach';
import { soundEngine } from './AudioSynth';

export class Simulation {
  public canvas: HTMLCanvasElement;
  public ctx: CanvasRenderingContext2D;
  public grid: DiffusionGrid;
  public habitat: FormicariumHabitat;
  public mother: MotherQueen;

  public xants: Xant[] = [];
  public eggs: Egg[] = [];
  public roaches: Xroach[] = [];
  public foods: FoodSource[] = [];
  public pulses: PheromonePulse[] = [];

  // Runtime settings
  public speedMultiplier: number = 1.0;
  public viewMode: ViewMode = 'COMPOSITE';
  public activeTool: ActiveTool = 'FOOD';
  public isPeaceActive: boolean = false;
  public isRunning: boolean = true;
  private animFrameId: number | null = null;
  private lastTime: number = 0;

  // Selected entity for inspection
  public selectedEntity: any | null = null;
  public selectedType: 'XANT' | 'QUEEN' | 'EGG' | 'ROACH' | 'CHAMBER' | null = null;

  // Callbacks
  public onStatsUpdate?: (stats: SimulationStats) => void;
  public onEntitySelected?: (type: 'XANT' | 'QUEEN' | 'EGG' | 'ROACH' | 'CHAMBER' | null, entity: any | null) => void;

  // Trackers
  public totalRoachesPurged: number = 0;
  public totalFoodHarvested: number = 0;

  public get width(): number {
    return this.canvas.width;
  }

  public get height(): number {
    return this.canvas.height;
  }

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;

    const width = window.innerWidth;
    const height = window.innerHeight;
    this.canvas.width = width;
    this.canvas.height = height;

    // Grid: 220 cols x 140 rows for high FPS continuous diffusion
    this.grid = new DiffusionGrid(220, 140, width, height);

    // Formicarium Habitat and Outworld Terrestrial Vestibule
    this.habitat = new FormicariumHabitat(width, height);

    // Holy Mother Queen inside Central Sanctum Chamber
    const sanctum = this.habitat.chambers.find(c => c.id === 'sanctum')!;
    this.mother = new MotherQueen(sanctum.x, sanctum.y);
    this.grid.updateMotherField(this.mother.x, this.mother.y);

    this.initWorld();
  }

  public initWorld() {
    this.xants = [];
    this.eggs = [];
    this.roaches = [];
    this.foods = [];
    this.pulses = [];

    // Carve Formicarium architecture and tunnels into grid
    this.habitat.carveIntoGrid(this.grid);

    const sanctum = this.habitat.chambers.find(c => c.id === 'sanctum')!;
    const nursery = this.habitat.chambers.find(c => c.id === 'nursery')!;
    const granary = this.habitat.chambers.find(c => c.id === 'granary')!;

    this.mother.x = sanctum.x;
    this.mother.y = sanctum.y;
    this.grid.updateMotherField(this.mother.x, this.mother.y);

    // Brood distribution across chambers and tunnels
    // Workers near Sanctum and Granary
    for (let i = 0; i < 18; i++) {
      const startInVestibule = i < 4;
      const x = startInVestibule ? this.width * (0.3 + Math.random() * 0.4) : sanctum.x + (Math.random() - 0.5) * 50;
      const y = startInVestibule ? 50 + Math.random() * 70 : sanctum.y + (Math.random() - 0.5) * 40;
      this.xants.push(new Xant(x, y, 'WORKER'));
    }

    // Soldiers guarding Sanctum, Tunnels & Vestibule Portal
    for (let i = 0; i < 5; i++) {
      const x = i % 2 === 0 ? this.habitat.transferTubes[0].x : sanctum.x + (Math.random() - 0.5) * 40;
      const y = i % 2 === 0 ? this.habitat.bedrockY - 10 : sanctum.y + (Math.random() - 0.5) * 30;
      this.xants.push(new Xant(x, y, 'SOLDIER'));
    }

    // Acolytes attending Nursery and Sanctum
    for (let i = 0; i < 4; i++) {
      this.xants.push(new Xant(nursery.x + (Math.random() - 0.5) * 35, nursery.y + (Math.random() - 0.5) * 30, 'ACOLYTE'));
    }

    // Scouts exploring the Terrestrial Vestibule (The Outworld)
    for (let i = 0; i < 4; i++) {
      this.xants.push(new Xant(this.width * (0.2 + Math.random() * 0.6), 40 + Math.random() * 80, 'SCOUT'));
    }

    // Initial parthenogenic eggs in the Nursery and Sanctum
    for (let i = 0; i < 6; i++) {
      const inNursery = i % 2 === 0;
      const ex = inNursery ? nursery.x : sanctum.x;
      const ey = inNursery ? nursery.y : sanctum.y;
      this.eggs.push(new Egg(ex, ey, this.mother.pickNextCaste()));
    }

    // Terrestrial Vestibule Floral Honeydew & Seeds (Outworld Foraging)
    this.spawnFoodCluster(this.width * 0.25, 75, 140, 'NECTAR', 'VESTIBULE');
    this.spawnFoodCluster(this.width * 0.72, 85, 140, 'NECTAR', 'VESTIBULE');
    this.spawnFoodCluster(this.width * 0.50, 50, 100, 'WILD_SEED', 'VESTIBULE');

    // Granary cached reserve inside nest
    this.spawnFoodCluster(granary.x, granary.y, 80, 'NECTAR', 'NEST');

    // Invasive Roaches roam the Terrestrial Vestibule Outworld
    this.roaches.push(new Xroach(80, 70));
    this.roaches.push(new Xroach(this.width - 90, 85));

    // Update chemical fields
    this.grid.updateFoodField(this.foods);
  }

  public resize(width: number, height: number) {
    this.canvas.width = width;
    this.canvas.height = height;
    this.grid.resize(width, height);
    this.habitat.resize(width, height);

    const sanctum = this.habitat.chambers.find(c => c.id === 'sanctum')!;
    this.mother.x = sanctum.x;
    this.mother.y = sanctum.y;
    this.grid.updateMotherField(this.mother.x, this.mother.y);
    this.habitat.carveIntoGrid(this.grid);
  }

  public start() {
    this.isRunning = true;
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  public stop() {
    this.isRunning = false;
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
    }
  }

  // Main simulation loop
  private loop = (time: number) => {
    if (!this.isRunning) return;

    const dt = Math.min(0.05, (time - this.lastTime) / 1000);
    this.lastTime = time;

    this.update(dt);
    this.render();

    this.animFrameId = requestAnimationFrame(this.loop);
  };

  private update(dt: number) {
    const spd = this.speedMultiplier;
    const mx = this.mother.x;
    const my = this.mother.y;

    // 1. Advance Continuous 2D Chemical Diffusion Grid
    this.grid.step(spd);

    // 2. Advance Formicarium Habitat Climate & Hydration
    this.habitat.update(dt, spd);

    // 3. Mother Queen Update & Asexual Parthenogenesis
    const queenResult = this.mother.update(dt, spd);
    if (queenResult.laidEgg && queenResult.caste) {
      const nursery = this.habitat.chambers.find(c => c.id === 'nursery');
      const eggX = nursery && Math.random() < 0.6 ? nursery.x : mx;
      const eggY = nursery && Math.random() < 0.6 ? nursery.y : my;
      this.eggs.push(new Egg(eggX, eggY, queenResult.caste));
      this.createPulse(eggX, eggY, '#ffd700', 80, 'EGG');
    }

    // 4. Update Eggs (Hydration boosts incubation speed!)
    const humidityBonus = (this.habitat.nestHumidity - 50) * 0.004; // High RH speeds embryonic growth
    for (let i = this.eggs.length - 1; i >= 0; i--) {
      const egg = this.eggs[i];
      const localPath = this.grid.samplePathogen(egg.x, egg.y);
      const hatched = egg.update(dt * (1.0 + humidityBonus), spd, localPath);

      if (hatched) {
        const newborn = new Xant(egg.x, egg.y, egg.caste);
        if (egg.isInfected) {
          newborn.sporeLoad = 65;
          newborn.infection = 'PATHOGENIC';
        }
        this.xants.push(newborn);
        this.eggs.splice(i, 1);
        this.createPulse(egg.x, egg.y, '#fef08a', 25, 'HOLY');
      }
    }

    // 5. Update Roaches
    for (let i = this.roaches.length - 1; i >= 0; i--) {
      const roach = this.roaches[i];
      const alive = roach.update(dt, spd, this.grid, mx, my, this.isPeaceActive);

      if (!alive) {
        // Drop organic carcass in place
        this.foods.push({
          id: Math.random().toString(),
          x: roach.x,
          y: roach.y,
          amount: 60,
          maxAmount: 60,
          radius: 12,
          type: 'ORGANIC_CARCASS',
          zone: roach.y < this.habitat.bedrockY ? 'VESTIBULE' : 'NEST',
        });
        this.totalRoachesPurged++;
        this.habitat.middenWasteCount++;
        this.grid.updateFoodField(this.foods);
        this.roaches.splice(i, 1);
        continue;
      }

      // Only unpacified roaches during conflict disturb/infect eggs
      if (!this.isPeaceActive && !roach.isPacified) {
        for (let e = this.eggs.length - 1; e >= 0; e--) {
          const egg = this.eggs[e];
          if (Math.hypot(egg.x - roach.x, egg.y - roach.y) < 18) {
            egg.isInfected = true;
            this.grid.addAlarm(roach.x, roach.y, 0.4);
          }
        }
      }
    }

    // 6. Update Xants (Chemotaxis, Foraging, Granary Deposits, Cleanse)
    const granary = this.habitat.chambers.find(c => c.id === 'granary')!;

    for (let i = this.xants.length - 1; i >= 0; i--) {
      const ant = this.xants[i];
      const alive = ant.update(dt, spd, this.grid, mx, my, this.mother.edict, this.isPeaceActive);

      if (!alive) {
        this.xants.splice(i, 1);
        continue;
      }

      // Check interaction with Food Sources
      if (!ant.hasFood && ant.infection !== 'CORDYCEPS_ZOMBIE') {
        for (const food of this.foods) {
          if (food.amount <= 0) continue;
          const distF = Math.hypot(ant.x - food.x, ant.y - food.y);
          if (distF < food.radius + 6) {
            ant.hasFood = true;
            ant.foodValue = 1;
            food.amount -= 1;
            ant.angle += Math.PI; // Turn back towards nest/granary
            if (food.amount <= 0) {
              this.grid.updateFoodField(this.foods);
            }
            break;
          }
        }
      }

      // Delivering food back to Holy Mother or Nectar Granary
      if (ant.hasFood) {
        const distToMother = Math.hypot(ant.x - mx, ant.y - my);
        const distToGranary = Math.hypot(ant.x - granary.x, ant.y - granary.y);

        if (distToMother < this.mother.radius + 15) {
          ant.hasFood = false;
          this.mother.feedIchor(4);
          this.totalFoodHarvested++;
          ant.angle += Math.PI; // Return to foraging
        } else if (distToGranary < granary.radiusX * 0.7) {
          // Deposit into granary reserves
          ant.hasFood = false;
          this.habitat.granaryStores++;
          this.totalFoodHarvested++;
          ant.angle += Math.PI;
        }
      }

      // Acolyte nurses nearby eggs
      if (ant.caste === 'ACOLYTE') {
        for (const egg of this.eggs) {
          if (Math.hypot(egg.x - ant.x, egg.y - ant.y) < 22) {
            egg.nurse(0.003 * spd);
            if (egg.isInfected && Math.random() < 0.05) {
              egg.cleanse();
            }
          }
        }
      }

      // Interaction: Peace Symbiosis vs Combat with Roaches
      for (const roach of this.roaches) {
        const distR = Math.hypot(ant.x - roach.x, ant.y - roach.y);
        if (distR < 22) {
          if (this.isPeaceActive || roach.isPacified) {
            // Peaceful Trophallaxis & Cuticular Grooming
            if (ant.infection === 'HEALTHY') {
              roach.isPacified = true;
              roach.peaceBond = Math.min(100, roach.peaceBond + 1.8 * spd);
              if (roach.peaceBond >= 50) {
                roach.carriesSpore = false;
              }
              ant.health = Math.min(ant.maxHealth, ant.health + 0.1 * spd);
              if (roach.greetingCooldown <= 0) {
                roach.greetingCooldown = 4.5;
                this.mother.feedIchor(0.35);
                this.createPulse(
                  (ant.x + roach.x) * 0.5,
                  (ant.y + roach.y) * 0.5,
                  '#2dd4bf',
                  26,
                  'PEACE'
                );
              }
            }
          } else if (distR < 20) {
            const dmg = ant.caste === 'SOLDIER' ? 0.9 * spd : 0.25 * spd;
            roach.takeDamage(dmg, this.grid);
            if (ant.caste !== 'SOLDIER' && Math.random() < 0.03) {
              ant.health -= 0.5;
            }
          }
        }
      }

      // Quarantine: Soldiers vs Cordyceps Zombies
      if (ant.caste === 'SOLDIER' || this.mother.edict === 'QUARANTINE') {
        for (const other of this.xants) {
          if (other.infection === 'CORDYCEPS_ZOMBIE') {
            const distZ = Math.hypot(ant.x - other.x, ant.y - other.y);
            if (distZ < 18) {
              other.health -= 1.2 * spd;
              if (Math.random() < 0.08) {
                this.grid.cleansePathogen(other.x, other.y, 18, 0.4);
              }
            }
          }
        }
      }
    }

    // Clean up empty food sources
    this.foods = this.foods.filter(f => f.amount > 0);

    // 7. Update Pheromone Visual Pulses
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.radius += 2.8 * spd;
      p.alpha -= 0.016 * spd;
      if (p.alpha <= 0 || p.radius >= p.maxRadius) {
        this.pulses.splice(i, 1);
      }
    }

    // 8. Emit Stats periodically
    if (this.onStatsUpdate && Math.random() < 0.12) {
      this.emitStats();
    }
  }

  private emitStats() {
    let workerCount = 0;
    let soldierCount = 0;
    let acolyteCount = 0;
    let scoutCount = 0;
    let infectedCount = 0;
    let zombieCount = 0;

    for (const ant of this.xants) {
      if (ant.caste === 'WORKER') workerCount++;
      else if (ant.caste === 'SOLDIER') soldierCount++;
      else if (ant.caste === 'ACOLYTE') acolyteCount++;
      else if (ant.caste === 'SCOUT') scoutCount++;

      if (ant.infection === 'CORDYCEPS_ZOMBIE') {
        zombieCount++;
        infectedCount++;
      } else if (ant.infection !== 'HEALTHY') {
        infectedCount++;
      }
    }

    const total = this.xants.length;
    const pathogenPrevalence = total > 0 ? (infectedCount / total) * 100 : 0;
    const pacifiedRoachCount = this.roaches.filter(r => r.isPacified || this.isPeaceActive).length;

    const stats: SimulationStats = {
      xantCount: total,
      workerCount,
      soldierCount,
      acolyteCount,
      scoutCount,
      eggCount: this.eggs.length,
      roachCount: this.roaches.length,
      pacifiedRoachCount,
      peaceTreatyActive: this.isPeaceActive,
      infectedCount,
      zombieCount,
      foodSourcesCount: this.foods.length,
      maternalIchor: Math.round(this.mother.maternalIchor),
      currentEdict: this.mother.edict,
      totalEggsLaid: this.mother.totalEggsLaid,
      totalRoachesPurged: this.totalRoachesPurged,
      totalFoodHarvested: this.totalFoodHarvested,
      pathogenPrevalence: Math.round(pathogenPrevalence),
      // Formicarium Habitat climate metrics
      nestHumidity: this.habitat.nestHumidity,
      nestTemperature: this.habitat.nestTemperature,
      vestibuleLux: this.habitat.dayCycle === 'DAY' ? 850 : this.habitat.dayCycle === 'TWILIGHT' ? 240 : 18,
      granaryStores: this.habitat.granaryStores,
      middenWaste: this.habitat.middenWasteCount,
      dayCycle: this.habitat.dayCycle,
    };

    this.onStatsUpdate?.(stats);
  }

  private render() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Dark subterranean bedrock background
    ctx.fillStyle = '#090705';
    ctx.fillRect(0, 0, w, h);

    // 1. Render Formicarium Habitat & Terrestrial Vestibule Outworld
    this.habitat.render(ctx);

    // 2. Render Continuous Chemical Diffusion Fields (Trails, Pathogens, Mother aura)
    this.grid.renderToCanvas(ctx, this.viewMode);

    // 3. Render Pheromone Pulses
    for (const p of this.pulses) {
      ctx.save();
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.lineWidth;
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Render Food Sources
    for (const f of this.foods) {
      this.drawFoodSource(ctx, f);
    }

    // 5. Render Eggs
    for (const egg of this.eggs) {
      egg.draw(ctx);
    }

    // 6. Render Holy Mother Queen
    this.mother.draw(ctx);

    // 7. Render Roaches
    for (const roach of this.roaches) {
      const isSel = this.selectedType === 'ROACH' && this.selectedEntity === roach;
      roach.draw(ctx, isSel, this.isPeaceActive);
    }

    // 8. Render Xants
    for (const ant of this.xants) {
      const isSel = this.selectedType === 'XANT' && this.selectedEntity === ant;
      ant.draw(ctx, isSel);

      // In SENSORS view mode, draw antenna sensory lines
      if (this.viewMode === 'SENSORS') {
        this.drawAntSensors(ctx, ant);
      }
    }
  }

  private drawFoodSource(ctx: CanvasRenderingContext2D, f: FoodSource) {
    ctx.save();
    ctx.translate(f.x, f.y);

    const isSeed = f.type === 'WILD_SEED';
    const isCarcass = f.type === 'ORGANIC_CARCASS';
    const isNectar = f.type === 'NECTAR';
    const rad = Math.max(5, f.radius * (f.amount / f.maxAmount));

    // Glow
    ctx.shadowColor = isNectar ? '#38bdf8' : isSeed ? '#a3e635' : '#eab308';
    ctx.shadowBlur = 10;

    // Body
    if (isSeed) {
      ctx.fillStyle = 'rgba(163, 230, 53, 0.85)';
      ctx.strokeStyle = '#d9f99d';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, rad * 1.2, rad * 0.7, Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = isNectar ? 'rgba(56, 189, 248, 0.85)' : 'rgba(234, 179, 8, 0.85)';
      ctx.strokeStyle = isNectar ? '#bae6fd' : '#fef08a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Core
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, rad * 0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawAntSensors(ctx: CanvasRenderingContext2D, ant: Xant) {
    ctx.save();
    ctx.translate(ant.x, ant.y);
    const d = ant.sensorDistance;
    const phi = ant.sensorAngle;

    const lx = Math.cos(ant.angle - phi) * d;
    const ly = Math.sin(ant.angle - phi) * d;
    const rx = Math.cos(ant.angle + phi) * d;
    const ry = Math.sin(ant.angle + phi) * d;

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(lx, ly);
    ctx.moveTo(0, 0); ctx.lineTo(rx, ry);
    ctx.stroke();

    // Left sensor dot
    ctx.fillStyle = ant.leftReading > ant.rightReading ? '#22c55e' : '#f59e0b';
    ctx.beginPath();
    ctx.arc(lx, ly, 1.5, 0, Math.PI * 2);
    ctx.arc(rx, ry, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  public createPulse(x: number, y: number, color: string, maxRadius: number, type: 'HOLY' | 'ALARM' | 'ANTISEPTIC' | 'EGG' | 'HYDRATE' | 'PEACE') {
    this.pulses.push({
      x,
      y,
      radius: 8,
      maxRadius,
      color,
      alpha: 0.9,
      lineWidth: 2,
      type,
    });
  }

  // Habitat Controls
  public toggleRedFilter(): boolean {
    this.habitat.redFilterEnabled = !this.habitat.redFilterEnabled;
    return this.habitat.redFilterEnabled;
  }

  public setDayCycle(cycle: DayNightCycle) {
    this.habitat.dayCycle = cycle;
  }

  public hydrateNest() {
    const rh = this.habitat.hydrateNest();
    const hyd = this.habitat.chambers.find(c => c.id === 'hydration');
    if (hyd) {
      this.createPulse(hyd.x, hyd.y, '#38bdf8', 120, 'HYDRATE');
    }
    soundEngine.playCleanse();
    return rh;
  }

  public focusChamber(chamberId: string) {
    const chm = this.habitat.chambers.find(c => c.id === chamberId);
    if (chm) {
      this.selectedEntity = chm;
      this.selectedType = 'CHAMBER';
      this.onEntitySelected?.('CHAMBER', chm);
      this.createPulse(chm.x, chm.y, '#38bdf8', 80, 'HOLY');
    }
  }

  // User Actions
  public spawnFoodCluster(x: number, y: number, amount: number = 100, type: 'NECTAR' | 'ORGANIC_CARCASS' | 'WILD_SEED' = 'NECTAR', zone?: 'VESTIBULE' | 'NEST') {
    this.foods.push({
      id: Math.random().toString(),
      x,
      y,
      amount,
      maxAmount: amount,
      radius: 16,
      type,
      zone: zone || (y < this.habitat.bedrockY ? 'VESTIBULE' : 'NEST'),
    });
    this.grid.updateFoodField(this.foods);
    this.createPulse(x, y, '#38bdf8', 60, 'HOLY');
  }

  public spawnRoach(x: number, y: number) {
    // Default to Terrestrial Vestibule if spawned randomly
    const ry = y || Math.min(this.habitat.bedrockY - 30, Math.random() * 100 + 40);
    const rx = x || Math.random() * (this.width - 80) + 40;
    this.roaches.push(new Xroach(rx, ry, this.isPeaceActive));
    this.createPulse(rx, ry, this.isPeaceActive ? '#2dd4bf' : '#ef4444', 50, this.isPeaceActive ? 'PEACE' : 'ALARM');
    if (this.isPeaceActive) {
      soundEngine.playCleanse();
    } else {
      soundEngine.playMandibleClick();
    }
  }

  public seedPathogenSpore(x: number, y: number) {
    this.grid.addPathogen(x, y, 2.5, 3);
    this.createPulse(x, y, '#22c55e', 90, 'ALARM');
    soundEngine.playSporeBurst();

    for (const ant of this.xants) {
      if (Math.hypot(ant.x - x, ant.y - y) < 40) {
        ant.sporeLoad = Math.min(100, ant.sporeLoad + 45);
      }
    }
  }

  public sprayAntiseptic(x: number, y: number, radius: number = 90) {
    this.grid.cleansePathogen(x, y, radius, 1.0);
    this.createPulse(x, y, '#a7f3d0', radius, 'ANTISEPTIC');
    soundEngine.playCleanse();

    for (const ant of this.xants) {
      if (Math.hypot(ant.x - x, ant.y - y) <= radius) {
        ant.cleanse();
      }
    }
    for (const egg of this.eggs) {
      if (Math.hypot(egg.x - x, egg.y - y) <= radius) {
        egg.cleanse();
      }
    }
  }

  public triggerHolyCleansingWave() {
    const mx = this.mother.x;
    const my = this.mother.y;
    this.sprayAntiseptic(mx, my, 420);
    this.createPulse(mx, my, '#ffd700', 440, 'HOLY');
    soundEngine.playHolyPulse();
  }

  public triggerForceEgg(): CasteType {
    const caste = this.mother.forceLayEgg();
    const nursery = this.habitat.chambers.find(c => c.id === 'nursery');
    const ex = nursery ? nursery.x : this.mother.x;
    const ey = nursery ? nursery.y : this.mother.y;
    this.eggs.push(new Egg(ex, ey, caste));
    this.createPulse(ex, ey, '#ffd700', 90, 'EGG');
    return caste;
  }

  public triggerBroodSurge() {
    for (let i = 0; i < 4; i++) {
      const caste = this.mother.forceLayEgg();
      this.eggs.push(new Egg(this.mother.x, this.mother.y, caste));
    }
    this.createPulse(this.mother.x, this.mother.y, '#ffd700', 140, 'EGG');
    soundEngine.playHolyPulse();
  }

  public setPeaceTreaty(active: boolean) {
    this.isPeaceActive = active;
    if (active) {
      this.mother.setEdict('SYMBIOSIS');
      this.grid.alarm.fill(0);
      for (const roach of this.roaches) {
        roach.pacify(false);
        this.createPulse(roach.x, roach.y, '#2dd4bf', 55, 'PEACE');
      }
      this.createPulse(this.mother.x, this.mother.y, '#2dd4bf', 420, 'PEACE');
      this.createPulse(this.mother.x, this.mother.y, '#ffd700', 260, 'HOLY');
      soundEngine.playHolyPulse();
    } else {
      if (this.mother.edict === 'SYMBIOSIS') {
        this.mother.setEdict('HARMONY');
      }
      for (const roach of this.roaches) {
        roach.breakPeace();
      }
      this.createPulse(this.mother.x, this.mother.y, '#ef4444', 220, 'ALARM');
    }
    this.emitStats();
  }

  public pacifyRoach(roach: Xroach) {
    roach.pacify(true);
    this.createPulse(roach.x, roach.y, '#2dd4bf', 60, 'PEACE');
    soundEngine.playCleanse();
    this.emitStats();
  }

  public deleteAllXantsAndRoaches() {
    this.xants = [];
    this.roaches = [];
    this.grid.alarm.fill(0);

    if (this.selectedType === 'XANT' || this.selectedType === 'ROACH') {
      this.selectedEntity = null;
      this.selectedType = null;
      this.onEntitySelected?.(null, null);
    }

    this.createPulse(this.mother.x, this.mother.y, '#f87171', 260, 'ALARM');
    soundEngine.playMandibleClick();
    this.emitStats();
  }

  public setEdict(edict: QueenEdict) {
    if (edict === 'SYMBIOSIS') {
      this.setPeaceTreaty(true);
      return;
    }
    if (edict === 'CRUSADE') {
      this.isPeaceActive = false;
      for (const roach of this.roaches) {
        roach.breakPeace();
      }
    }
    this.mother.setEdict(edict);
    this.createPulse(this.mother.x, this.mother.y, '#eab308', 300, 'HOLY');
    this.emitStats();
  }

  // Pointer Interaction
  public handlePointerDown(worldX: number, worldY: number) {
    switch (this.activeTool) {
      case 'INSPECT': {
        // 1. Check Queen
        if (Math.hypot(worldX - this.mother.x, worldY - this.mother.y) < this.mother.radius + 15) {
          this.selectedEntity = this.mother;
          this.selectedType = 'QUEEN';
          this.onEntitySelected?.('QUEEN', this.mother);
          return;
        }

        // 2. Check Xants
        let nearestAnt: Xant | null = null;
        let minDist = 25;
        for (const ant of this.xants) {
          const d = Math.hypot(ant.x - worldX, ant.y - worldY);
          if (d < minDist) {
            minDist = d;
            nearestAnt = ant;
          }
        }
        if (nearestAnt) {
          this.selectedEntity = nearestAnt;
          this.selectedType = 'XANT';
          this.onEntitySelected?.('XANT', nearestAnt);
          return;
        }

        // 3. Check Roaches
        for (const roach of this.roaches) {
          if (Math.hypot(roach.x - worldX, roach.y - worldY) < 22) {
            this.selectedEntity = roach;
            this.selectedType = 'ROACH';
            this.onEntitySelected?.('ROACH', roach);
            return;
          }
        }

        // 4. Check Eggs
        for (const egg of this.eggs) {
          if (Math.hypot(egg.x - worldX, egg.y - worldY) < 16) {
            this.selectedEntity = egg;
            this.selectedType = 'EGG';
            this.onEntitySelected?.('EGG', egg);
            return;
          }
        }

        // 5. Check Formicarium Chambers
        for (const chm of this.habitat.chambers) {
          const dx = (worldX - chm.x) / chm.radiusX;
          const dy = (worldY - chm.y) / chm.radiusY;
          if (dx * dx + dy * dy <= 1.0) {
            this.selectedEntity = chm;
            this.selectedType = 'CHAMBER';
            this.onEntitySelected?.('CHAMBER', chm);
            return;
          }
        }

        // Deselect
        this.selectedEntity = null;
        this.selectedType = null;
        this.onEntitySelected?.(null, null);
        break;
      }

      case 'DIG':
        // Excavate substrate/Ytong (carve new tunnels)
        this.grid.toggleWall(worldX, worldY, 20, false);
        this.createPulse(worldX, worldY, '#d4af37', 25, 'HOLY');
        break;

      case 'WALL':
        // Seal tunnel / deposit soil substrate
        this.grid.toggleWall(worldX, worldY, 20, true);
        break;

      case 'HYDRATE':
        this.hydrateNest();
        break;

      case 'FOOD':
        this.spawnFoodCluster(worldX, worldY, 120);
        break;

      case 'SPORE':
        this.seedPathogenSpore(worldX, worldY);
        break;

      case 'ANTISEPTIC':
        this.sprayAntiseptic(worldX, worldY, 80);
        break;

      case 'EGG': {
        const caste = this.triggerForceEgg();
        break;
      }

      case 'ROACH':
        this.spawnRoach(worldX, worldY);
        break;
    }
  }

  public handlePointerDrag(worldX: number, worldY: number) {
    if (this.activeTool === 'DIG') {
      this.grid.toggleWall(worldX, worldY, 18, false);
    } else if (this.activeTool === 'WALL') {
      this.grid.toggleWall(worldX, worldY, 18, true);
    } else if (this.activeTool === 'ANTISEPTIC') {
      this.sprayAntiseptic(worldX, worldY, 40);
    } else if (this.activeTool === 'SPORE') {
      this.grid.addPathogen(worldX, worldY, 0.4, 2);
    }
  }
}
