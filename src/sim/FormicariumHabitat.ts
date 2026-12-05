import { FormicariumChamber, DayNightCycle } from './types';
import { DiffusionGrid } from './DiffusionGrid';

export class FormicariumHabitat {
  public width: number;
  public height: number;
  public vestibuleHeight: number; // Top sector for Terrestrial Vestibule
  public bedrockY: number; // Dividing boundary between outworld and subterranean formicarium

  public chambers: FormicariumChamber[] = [];
  public transferTubes: { x: number; yTop: number; yBottom: number; width: number }[] = [];

  // Environmental climate
  public nestHumidity: number = 84; // 84% RH
  public nestTemperature: number = 24.6; // 24.6 °C
  public dayCycle: DayNightCycle = 'DAY';
  public redFilterEnabled: boolean = false;
  public hydrationWaterLevel: number = 88; // 0 to 100%
  public middenWasteCount: number = 0;
  public granaryStores: number = 42;

  // Visual effects
  private surfacePlants: { x: number; y: number; height: number; type: 'moss' | 'grass' | 'flower' }[] = [];
  private surfaceStones: { x: number; y: number; rx: number; ry: number }[] = [];
  private condensationBeads: { x: number; y: number; radius: number }[] = [];

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.vestibuleHeight = Math.max(160, Math.floor(height * 0.28));
    this.bedrockY = this.vestibuleHeight;

    this.initLayout();
  }

  public resize(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.vestibuleHeight = Math.max(160, Math.floor(height * 0.28));
    this.bedrockY = this.vestibuleHeight;
    this.initLayout();
  }

  public initLayout() {
    const w = this.width;
    const h = this.height;
    const bY = this.bedrockY;

    // Chambers configuration
    this.chambers = [
      // 1. Central Sacred Sanctum Brood Chamber (Holy Mother's Throne)
      {
        id: 'sanctum',
        name: 'Sanctum Brood Chamber',
        type: 'SANCTUM',
        x: w * 0.5,
        y: bY + (h - bY) * 0.52,
        radiusX: Math.min(105, w * 0.12),
        radiusY: Math.min(85, (h - bY) * 0.18),
        humidity: 88,
        temperature: 25.2,
        description: 'Deep subterranean humid core where the Holy Mother rests with diploid virgin clutches.'
      },
      // 2. Royal Nursery (Larval Incubation)
      {
        id: 'nursery',
        name: 'Incubation Nursery',
        type: 'NURSERY',
        x: w * 0.26,
        y: bY + (h - bY) * 0.62,
        radiusX: Math.min(75, w * 0.09),
        radiusY: Math.min(55, (h - bY) * 0.13),
        humidity: 92,
        temperature: 25.5,
        description: 'Moist nursery alcove attended by Acolytes for newly laid blastoderm eggs.'
      },
      // 3. Foraging Granary & Honeycomb Vault
      {
        id: 'granary',
        name: 'Nectar Granary',
        type: 'GRANARY',
        x: w * 0.74,
        y: bY + (h - bY) * 0.58,
        radiusX: Math.min(80, w * 0.095),
        radiusY: Math.min(58, (h - bY) * 0.13),
        humidity: 68,
        temperature: 23.8,
        description: 'Dry storehouse where foraging sisters deposit sweet honeydew droplets from the vestibule.'
      },
      // 4. Hydration Moisture Well & Sponge Core
      {
        id: 'hydration',
        name: 'Hydration Moisture Well',
        type: 'HYDRATION',
        x: w * 0.16,
        y: bY + (h - bY) * 0.32,
        radiusX: Math.min(65, w * 0.075),
        radiusY: Math.min(50, (h - bY) * 0.11),
        humidity: 98,
        temperature: 22.5,
        description: 'Porous hydration block saturated with pure water, maintaining relative humidity.'
      },
      // 5. Midden / Waste Quarantine Chamber (Necrophoresis)
      {
        id: 'midden',
        name: 'Midden Quarantine Vault',
        type: 'MIDDEN',
        x: w * 0.86,
        y: bY + (h - bY) * 0.78,
        radiusX: Math.min(65, w * 0.075),
        radiusY: Math.min(48, (h - bY) * 0.11),
        humidity: 50,
        temperature: 23.0,
        description: 'Ventilated refuse chamber where dead pathogens, frass, and roach carapaces are quarantined.'
      },
      // 6. Terrestrial Vestibule (The Outworld)
      {
        id: 'vestibule',
        name: 'Terrestrial Vestibule (Outworld)',
        type: 'VESTIBULE_OUTWORLD',
        x: w * 0.5,
        y: bY * 0.5,
        radiusX: w * 0.46,
        radiusY: bY * 0.44,
        humidity: 45,
        temperature: 22.0,
        description: 'Open-air surface foraging arena enclosed in acrylic with natural flora and honeydew drops.'
      }
    ];

    // Transfer Tubes (connecting Outworld Vestibule into the Subterranean Nest)
    this.transferTubes = [
      {
        x: w * 0.38,
        yTop: bY - 25,
        yBottom: bY + 50,
        width: 32
      },
      {
        x: w * 0.62,
        yTop: bY - 25,
        yBottom: bY + 50,
        width: 32
      }
    ];

    // Generate natural decorative features in the outworld
    this.surfacePlants = [];
    for (let i = 0; i < 28; i++) {
      this.surfacePlants.push({
        x: 30 + Math.random() * (w - 60),
        y: bY - 8 - Math.random() * 8,
        height: 10 + Math.random() * 16,
        type: i % 3 === 0 ? 'flower' : i % 2 === 0 ? 'moss' : 'grass'
      });
    }

    this.surfaceStones = [];
    for (let i = 0; i < 14; i++) {
      this.surfaceStones.push({
        x: 40 + Math.random() * (w - 80),
        y: bY - 6 - Math.random() * 6,
        rx: 12 + Math.random() * 18,
        ry: 6 + Math.random() * 8
      });
    }

    // Condensation beads in the humid nest zone
    this.condensationBeads = [];
    for (let i = 0; i < 40; i++) {
      this.condensationBeads.push({
        x: w * 0.1 + Math.random() * (w * 0.3),
        y: bY + 30 + Math.random() * (h - bY - 60),
        radius: 1.5 + Math.random() * 3.5
      });
    }
  }

  // Carve Formicarium architecture into the continuous DiffusionGrid
  public carveIntoGrid(grid: DiffusionGrid) {
    const cols = grid.cols;
    const rows = grid.rows;
    const cw = grid.cellWidth;
    const ch = grid.cellHeight;
    const bY = this.bedrockY;

    // 1. Subterranean bedrock starts completely solid (walls = 1)
    // The Terrestrial Vestibule (above bedrockY) is wide open (walls = 0)
    for (let r = 0; r < rows; r++) {
      const worldY = r * ch;
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const worldX = c * cw;

        // Outer habitat glass frame borders
        if (worldX < 14 || worldX > this.width - 14 || worldY < 12 || worldY > this.height - 12) {
          grid.walls[idx] = 1;
        } else if (worldY < bY) {
          // Open Terrestrial Vestibule Outworld
          grid.walls[idx] = 0;
        } else {
          // Subterranean Bedrock
          grid.walls[idx] = 1;
        }
      }
    }

    // 2. Carve Subterranean Formicarium Chambers (Open space: walls = 0)
    for (const chm of this.chambers) {
      if (chm.type === 'VESTIBULE_OUTWORLD') continue;
      this.carveOvalChamber(grid, chm.x, chm.y, chm.radiusX, chm.radiusY);
    }

    // 3. Carve Connecting Tunnels & Shafts
    const sanctum = this.chambers.find(c => c.id === 'sanctum')!;
    const nursery = this.chambers.find(c => c.id === 'nursery')!;
    const granary = this.chambers.find(c => c.id === 'granary')!;
    const hydration = this.chambers.find(c => c.id === 'hydration')!;
    const midden = this.chambers.find(c => c.id === 'midden')!;

    // Tunnel: Nursery <-> Sanctum
    this.carveTunnelLine(grid, nursery.x, nursery.y, sanctum.x, sanctum.y, 20);
    // Tunnel: Sanctum <-> Granary
    this.carveTunnelLine(grid, sanctum.x, sanctum.y, granary.x, granary.y, 20);
    // Tunnel: Hydration <-> Nursery
    this.carveTunnelLine(grid, hydration.x, hydration.y, nursery.x, nursery.y, 16);
    // Tunnel: Granary <-> Midden
    this.carveTunnelLine(grid, granary.x, granary.y, midden.x, midden.y, 18);

    // 4. Carve Vertical Vestibule Transfer Tubes through the Bedrock
    for (const tube of this.transferTubes) {
      this.carveTunnelLine(grid, tube.x, tube.yTop - 10, tube.x, tube.yBottom + 20, tube.width);
      // Connect Left Tube to Nursery / Sanctum
      this.carveTunnelLine(grid, tube.x, tube.yBottom, sanctum.x * 0.85, sanctum.y * 0.85, 18);
    }
    // Connect Right Tube to Granary
    const rightTube = this.transferTubes[1];
    if (rightTube) {
      this.carveTunnelLine(grid, rightTube.x, rightTube.yBottom, granary.x, granary.y, 18);
    }
  }

  private carveOvalChamber(grid: DiffusionGrid, cx: number, cy: number, rx: number, ry: number) {
    const { col: minC, row: minR } = grid.worldToGrid(cx - rx - 4, cy - ry - 4);
    const { col: maxC, row: maxR } = grid.worldToGrid(cx + rx + 4, cy + ry + 4);

    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        const wx = c * grid.cellWidth;
        const wy = r * grid.cellHeight;
        const dx = (wx - cx) / rx;
        const dy = (wy - cy) / ry;
        if (dx * dx + dy * dy <= 1.0) {
          const idx = r * grid.cols + c;
          grid.walls[idx] = 0;
        }
      }
    }
  }

  private carveTunnelLine(grid: DiffusionGrid, x1: number, y1: number, x2: number, y2: number, thickness: number) {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.ceil(dist / 4);
    const rWorld = thickness * 0.5;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = x1 + (x2 - x1) * t;
      const py = y1 + (y2 - y1) * t;

      const { col: minC, row: minR } = grid.worldToGrid(px - rWorld, py - rWorld);
      const { col: maxC, row: maxR } = grid.worldToGrid(px + rWorld, py + rWorld);

      for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
          const wx = c * grid.cellWidth;
          const wy = r * grid.cellHeight;
          if (Math.hypot(wx - px, wy - py) <= rWorld) {
            const idx = r * grid.cols + c;
            grid.walls[idx] = 0;
          }
        }
      }
    }
  }

  // Hydrate the Nest Moisture Well
  public hydrateNest(): number {
    this.hydrationWaterLevel = Math.min(100, this.hydrationWaterLevel + 25);
    this.nestHumidity = Math.min(96, this.nestHumidity + 6);
    return this.nestHumidity;
  }

  public update(dt: number, speedMultiplier: number) {
    // Gradual evaporation of hydration core
    this.hydrationWaterLevel = Math.max(30, this.hydrationWaterLevel - 0.015 * dt * speedMultiplier);
    this.nestHumidity = Math.round(55 + (this.hydrationWaterLevel / 100) * 38);
  }

  // Render the Formicarium Habitat and Terrestrial Vestibule Outworld
  public render(ctx: CanvasRenderingContext2D) {
    const w = this.width;
    const h = this.height;
    const bY = this.bedrockY;

    // 1. TERRESTRIAL VESTIBULE BACKGROUND (The Outworld Sky & Terrain)
    this.renderOutworldSky(ctx, w, bY);

    // 2. TERRESTRIAL VEGETATION & PEBBLES
    this.renderOutworldTerrain(ctx, w, bY);

    // 3. SUBTERRANEAN STRATA MATRIX & CARVED CHAMBERS
    this.renderSubterraneanMatrix(ctx, w, h, bY);

    // 4. VERTICAL ACRYLIC VESTIBULE TRANSFER PORTALS
    this.renderTransferTubes(ctx, bY);

    // 5. CHAMBER LABELS & SCIENTIFIC HUD PLAQUES
    this.renderChamberPlaques(ctx);

    // 6. ACRYLIC FORMICARIUM GLASS CASING & CONDENSATION
    this.renderAcrylicEnclosure(ctx, w, h, bY);

    // 7. SCIENTIFIC RED ACRYLIC OBSERVATION FILTER
    if (this.redFilterEnabled) {
      this.renderRedAcrylicLens(ctx, w, h);
    }
  }

  private renderOutworldSky(ctx: CanvasRenderingContext2D, w: number, bY: number) {
    ctx.save();
    let skyGrad: CanvasGradient;

    switch (this.dayCycle) {
      case 'DAY':
        skyGrad = ctx.createLinearGradient(0, 0, 0, bY);
        skyGrad.addColorStop(0, '#1a1f1b');
        skyGrad.addColorStop(0.5, '#1e281f');
        skyGrad.addColorStop(1, '#2c2214');
        break;
      case 'TWILIGHT':
        skyGrad = ctx.createLinearGradient(0, 0, 0, bY);
        skyGrad.addColorStop(0, '#24142c');
        skyGrad.addColorStop(0.5, '#2e1c24');
        skyGrad.addColorStop(1, '#2c1e14');
        break;
      case 'NIGHT':
      default:
        skyGrad = ctx.createLinearGradient(0, 0, 0, bY);
        skyGrad.addColorStop(0, '#0a0d10');
        skyGrad.addColorStop(0.7, '#0f1412');
        skyGrad.addColorStop(1, '#1a140d');
        break;
    }

    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, bY);

    // Subtle sunbeam / ambient outdoor light
    if (this.dayCycle === 'DAY') {
      const sunGrad = ctx.createRadialGradient(w * 0.5, 0, 10, w * 0.5, 0, bY * 1.2);
      sunGrad.addColorStop(0, 'rgba(255, 235, 180, 0.12)');
      sunGrad.addColorStop(0.6, 'rgba(212, 175, 55, 0.04)');
      sunGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, w, bY);
    }

    ctx.restore();
  }

  private renderOutworldTerrain(ctx: CanvasRenderingContext2D, w: number, bY: number) {
    ctx.save();

    // Topsoil / Surface Bedrock dividing line
    const soilGrad = ctx.createLinearGradient(0, bY - 20, 0, bY);
    soilGrad.addColorStop(0, 'rgba(60, 44, 28, 0.0)');
    soilGrad.addColorStop(0.6, 'rgba(78, 56, 34, 0.7)');
    soilGrad.addColorStop(1, '#4a321d');
    ctx.fillStyle = soilGrad;
    ctx.fillRect(0, bY - 20, w, 20);

    // Surface Stones / Pebbles
    for (const stone of this.surfaceStones) {
      ctx.fillStyle = '#3a3229';
      ctx.strokeStyle = '#5a4d3f';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(stone.x, stone.y, stone.rx, stone.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Surface Vegetation / Wild Flora
    for (const plant of this.surfacePlants) {
      if (plant.type === 'flower') {
        // Nectar-producing floral stamen
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(plant.x, plant.y);
        ctx.lineTo(plant.x, plant.y - plant.height);
        ctx.stroke();

        ctx.fillStyle = '#38bdf8';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.arc(plant.x, plant.y - plant.height, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (plant.type === 'moss') {
        ctx.fillStyle = '#2d5a27';
        ctx.beginPath();
        ctx.arc(plant.x, plant.y, 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#3e7a33';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(plant.x, plant.y);
        ctx.lineTo(plant.x - 2, plant.y - plant.height);
        ctx.moveTo(plant.x, plant.y);
        ctx.lineTo(plant.x + 3, plant.y - plant.height * 0.8);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  private renderSubterraneanMatrix(ctx: CanvasRenderingContext2D, w: number, h: number, bY: number) {
    ctx.save();

    // Bedrock Stratum Line
    ctx.strokeStyle = '#785328';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, bY);
    ctx.lineTo(w, bY);
    ctx.stroke();

    // Chamber 3D Bevels and Underglows
    for (const chm of this.chambers) {
      if (chm.type === 'VESTIBULE_OUTWORLD') continue;

      let glowColor = 'rgba(212, 175, 55, 0.08)';
      let borderColor = '#8c6239';

      if (chm.type === 'SANCTUM') {
        glowColor = 'rgba(255, 215, 0, 0.16)';
        borderColor = '#ffd700';
      } else if (chm.type === 'HYDRATION') {
        glowColor = 'rgba(56, 189, 248, 0.22)';
        borderColor = '#38bdf8';
      } else if (chm.type === 'NURSERY') {
        glowColor = 'rgba(253, 224, 71, 0.12)';
        borderColor = '#fde047';
      } else if (chm.type === 'GRANARY') {
        glowColor = 'rgba(245, 158, 11, 0.14)';
        borderColor = '#f59e0b';
      } else if (chm.type === 'MIDDEN') {
        glowColor = 'rgba(16, 185, 129, 0.12)';
        borderColor = '#10b981';
      }

      // Chamber Floor Glow
      const floorGrad = ctx.createRadialGradient(chm.x, chm.y, 10, chm.x, chm.y, chm.radiusX);
      floorGrad.addColorStop(0, glowColor);
      floorGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = floorGrad;
      ctx.beginPath();
      ctx.ellipse(chm.x, chm.y, chm.radiusX, chm.radiusY, 0, 0, Math.PI * 2);
      ctx.fill();

      // Carved Ytong/Chitin Chamber Wall Bevel
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  private renderTransferTubes(ctx: CanvasRenderingContext2D, bY: number) {
    ctx.save();
    for (const tube of this.transferTubes) {
      // Acrylic glass tube connecting Vestibule down to Formicarium
      const halfW = tube.width * 0.5;

      // Tube Glass Body
      ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.fillRect(tube.x - halfW, tube.yTop, tube.width, tube.yBottom - tube.yTop);

      // Glass Walls with highlights
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tube.x - halfW, tube.yTop);
      ctx.lineTo(tube.x - halfW, tube.yBottom);
      ctx.moveTo(tube.x + halfW, tube.yTop);
      ctx.lineTo(tube.x + halfW, tube.yBottom);
      ctx.stroke();

      // Entrance collar at surface
      ctx.fillStyle = 'rgba(212, 175, 55, 0.5)';
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(tube.x, tube.yTop, halfW + 3, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Descent Indicator Chevron
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      const midY = (tube.yTop + tube.yBottom) * 0.5;
      ctx.beginPath();
      ctx.moveTo(tube.x - 6, midY - 4);
      ctx.lineTo(tube.x, midY + 4);
      ctx.lineTo(tube.x + 6, midY - 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderChamberPlaques(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.font = '9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';

    for (const chm of this.chambers) {
      if (chm.type === 'VESTIBULE_OUTWORLD') {
        // Outworld Plaque in top center
        ctx.fillStyle = 'rgba(212, 175, 55, 0.75)';
        ctx.fillText('◈ TERRESTRIAL VESTIBULE • FORAGING OUTWORLD ◈', chm.x, 26);
        continue;
      }

      const plaqueY = chm.y - chm.radiusY - 6;

      // Badge pill background
      const text = chm.name.toUpperCase();
      const textWidth = ctx.measureText(text).width + 12;

      ctx.fillStyle = 'rgba(18, 14, 10, 0.85)';
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(chm.x - textWidth * 0.5, plaqueY - 10, textWidth, 14, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e6dfd5';
      ctx.fillText(text, chm.x, plaqueY);
    }
    ctx.restore();
  }

  private renderAcrylicEnclosure(ctx: CanvasRenderingContext2D, w: number, h: number, bY: number) {
    ctx.save();

    // 1. Condensation droplets near moisture well
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 0.5;
    for (const bead of this.condensationBeads) {
      ctx.beginPath();
      ctx.arc(bead.x, bead.y, bead.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 2. Beveled acrylic frame around entire Formicarium
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    // Inner glass bevel highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.strokeRect(12, 12, w - 24, h - 24);

    // 3. Corner Hex Bolts / Fasteners
    const hexRadius = 5;
    const corners = [
      { x: 18, y: 18 },
      { x: w - 18, y: 18 },
      { x: 18, y: h - 18 },
      { x: w - 18, y: h - 18 },
      { x: 18, y: bY },
      { x: w - 18, y: bY }
    ];

    ctx.fillStyle = '#3a2d1e';
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 1;
    for (const c of corners) {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3;
        const hx = c.x + Math.cos(angle) * hexRadius;
        const hy = c.y + Math.sin(angle) * hexRadius;
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 4. Escape-Proof Fluon / PTFE Barrier Line at the top rim of the Outworld
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(15, 34);
    ctx.lineTo(w - 15, 34);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }

  // Red Acrylic Observation Filter (Myrmecology laboratory view)
  private renderRedAcrylicLens(ctx: CanvasRenderingContext2D, w: number, h: number) {
    ctx.save();
    // Warm scientific ruby acrylic tint
    ctx.fillStyle = 'rgba(195, 25, 25, 0.32)';
    ctx.fillRect(0, 0, w, h);

    // Grid reticle
    ctx.strokeStyle = 'rgba(255, 80, 80, 0.12)';
    ctx.lineWidth = 0.5;
    const gridStep = 50;
    for (let x = 0; x < w; x += gridStep) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += gridStep) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    // Top indicator badge
    ctx.fillStyle = '#ff6b6b';
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText('● RED ACRYLIC FILTER ACTIVE (650nm ANTI-ALARM LENS)', w - 24, 26);

    ctx.restore();
  }
}
