export type CasteType = 'WORKER' | 'SOLDIER' | 'ACOLYTE' | 'SCOUT';

export type InfectionStage = 'HEALTHY' | 'EXPOSED' | 'PATHOGENIC' | 'CORDYCEPS_ZOMBIE';

export type QueenEdict = 'HARMONY' | 'GATHER' | 'CRUSADE' | 'QUARANTINE' | 'PRAISE' | 'SYMBIOSIS';

export type ViewMode = 'COMPOSITE' | 'TRAILS' | 'PATHOGEN' | 'MATERNAL_AURA' | 'SENSORS';

export type DayNightCycle = 'DAY' | 'TWILIGHT' | 'NIGHT';

export type ActiveTool = 
  | 'INSPECT'
  | 'FOOD'
  | 'SPORE'
  | 'ANTISEPTIC'
  | 'EGG'
  | 'ROACH'
  | 'DIG'
  | 'WALL'
  | 'HYDRATE';

export type FormicariumChamberType = 
  | 'SANCTUM' 
  | 'NURSERY' 
  | 'GRANARY' 
  | 'HYDRATION' 
  | 'MIDDEN' 
  | 'VESTIBULE_OUTWORLD';

export interface FormicariumChamber {
  id: string;
  name: string;
  type: FormicariumChamberType;
  x: number;
  y: number;
  radiusX: number;
  radiusY: number;
  humidity: number; // % RH
  temperature: number; // °C
  description: string;
}

export interface FoodSource {
  id: string;
  x: number;
  y: number;
  amount: number;
  maxAmount: number;
  radius: number;
  type: 'NECTAR' | 'ORGANIC_CARCASS' | 'WILD_SEED';
  zone?: 'VESTIBULE' | 'NEST';
}

export interface WallObstacle {
  x: number;
  y: number;
  radius: number;
}

export interface PheromonePulse {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
  lineWidth: number;
  type: 'HOLY' | 'ALARM' | 'ANTISEPTIC' | 'EGG' | 'HYDRATE' | 'PEACE';
}

export interface SimulationStats {
  xantCount: number;
  workerCount: number;
  soldierCount: number;
  acolyteCount: number;
  scoutCount: number;
  eggCount: number;
  roachCount: number;
  pacifiedRoachCount: number;
  peaceTreatyActive: boolean;
  infectedCount: number;
  zombieCount: number;
  foodSourcesCount: number;
  maternalIchor: number;
  currentEdict: QueenEdict;
  totalEggsLaid: number;
  totalRoachesPurged: number;
  totalFoodHarvested: number;
  pathogenPrevalence: number; // 0 to 100%
  // Formicarium Habitat metrics
  nestHumidity: number; // % RH
  nestTemperature: number; // °C
  vestibuleLux: number; // Lux
  granaryStores: number;
  middenWaste: number;
  dayCycle: DayNightCycle;
}
