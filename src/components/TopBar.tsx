import React from 'react';
import { DayNightCycle, SimulationStats } from '../sim/types';
import { Volume2, VolumeX, HelpCircle, ShieldAlert, Sparkles, Dna, Droplet, Thermometer, Sun, Moon, Sunset, Eye, HeartHandshake } from 'lucide-react';

interface TopBarProps {
  stats: SimulationStats;
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenGuide: () => void;
  redFilterActive: boolean;
  onToggleRedFilter: () => void;
  dayCycle: DayNightCycle;
  onCycleDayNight: () => void;
  onTogglePeace: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  stats,
  isMuted,
  onToggleMute,
  onOpenGuide,
  redFilterActive,
  onToggleRedFilter,
  dayCycle,
  onCycleDayNight,
  onTogglePeace,
}) => {
  const getEdictBadge = () => {
    switch (stats.currentEdict) {
      case 'SYMBIOSIS':
        return { text: 'Edict: Peace Accord (Symbiosis)', color: 'bg-teal-950/80 text-teal-300 border-teal-400/50' };
      case 'GATHER':
        return { text: 'Edict: Gather Nectar', color: 'bg-amber-950/80 text-amber-300 border-amber-600/40' };
      case 'CRUSADE':
        return { text: 'Edict: Mandible Crusade', color: 'bg-red-950/80 text-red-300 border-red-600/40' };
      case 'QUARANTINE':
        return { text: 'Edict: Sanctum Quarantine', color: 'bg-emerald-950/80 text-emerald-300 border-emerald-600/40' };
      case 'PRAISE':
        return { text: 'Edict: Devotional Orbit', color: 'bg-purple-950/80 text-purple-300 border-purple-600/40' };
      case 'HARMONY':
      default:
        return { text: 'Edict: Sanctum Harmony', color: 'bg-yellow-950/80 text-yellow-300 border-yellow-600/40' };
    }
  };

  const edict = getEdictBadge();

  return (
    <header className="fixed top-3 left-3 right-3 z-30 flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2 rounded-xl bg-stone-950/90 backdrop-blur-md border border-amber-500/25 shadow-2xl">
      {/* Title & Holy Mother Status */}
      <div className="flex items-center gap-2.5">
        <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-amber-950/60 border border-amber-500/40 shadow-inner">
          <Dna className="w-4 h-4 text-amber-400 animate-pulse" />
          <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-amber-400 animate-ping" />
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <h1 className="text-sm font-bold tracking-wider font-['Cinzel',serif] text-amber-200">
              Hive Xant
            </h1>
            <span className="text-[9px] tracking-widest uppercase font-mono px-1.5 py-0.5 rounded bg-amber-900/40 text-amber-300 border border-amber-500/30">
              Formicarium & Vestibule
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-stone-400 font-mono">
            <span className="flex items-center gap-1 text-amber-300">
              <Sparkles className="w-3 h-3 text-amber-400" />
              Virgin Parthenogenesis
            </span>
            <span>•</span>
            <span className="text-stone-300">Ichor: {stats.maternalIchor}%</span>
          </div>
        </div>
      </div>

      {/* Vital Colony Statistics Badges */}
      <div className="flex items-center flex-wrap gap-1.5 text-xs font-mono">
        {/* Edict Badge */}
        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold tracking-wide ${edict.color}`}>
          {edict.text}
        </span>

        {/* Xants Count & Castes breakdown */}
        <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-stone-900/80 border border-stone-800 text-stone-200 shadow-sm" title="Workers / Soldiers / Acolytes / Scouts">
          <span className="text-stone-400 text-[10px]">Sisters:</span>
          <span className="font-bold text-amber-300">{stats.xantCount}</span>
          <span className="text-[9px] text-stone-500 font-mono">
            (W:{stats.workerCount} S:{stats.soldierCount} A:{stats.acolyteCount} Sc:{stats.scoutCount})
          </span>
        </div>

        {/* Virgin Eggs */}
        <div className="flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-stone-900/80 border border-stone-800 text-stone-200">
          <span className="text-stone-400 text-[10px]">Eggs:</span>
          <span className="font-bold text-yellow-200">{stats.eggCount}</span>
        </div>

        {/* Formicarium Climate Indicators */}
        <div className="flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-sky-950/40 border border-sky-500/30 text-sky-200" title="Nest Relative Humidity">
          <Droplet className="w-3 h-3 text-sky-400" />
          <span className="text-[10px] text-stone-400">RH:</span>
          <span className="font-bold">{stats.nestHumidity}%</span>
        </div>

        <div className="flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-stone-900/80 border border-stone-800 text-stone-200" title="Nest Temperature">
          <Thermometer className="w-3 h-3 text-amber-400" />
          <span className="text-[10px] text-stone-400">Temp:</span>
          <span className="font-bold">{stats.nestTemperature}°C</span>
        </div>

        {/* Pathogen Blight indicator */}
        <div className={`flex items-center gap-1 px-2.5 py-0.5 rounded-lg border transition-colors ${
          stats.infectedCount > 0 
            ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300 animate-pulse' 
            : 'bg-stone-900/80 border-stone-800 text-stone-400'
        }`}>
          <ShieldAlert className={`w-3 h-3 ${stats.infectedCount > 0 ? 'text-emerald-400' : 'text-stone-500'}`} />
          <span className="text-[10px]">Pathogenesis:</span>
          <span className={`font-bold ${stats.infectedCount > 0 ? 'text-emerald-300' : 'text-stone-400'}`}>
            {stats.infectedCount} ({stats.pathogenPrevalence}%)
          </span>
        </div>

        {/* Xroach Peace / Status Pill */}
        <button
          onClick={onTogglePeace}
          className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg border transition-all active:scale-95 ${
            stats.peaceTreatyActive
              ? 'bg-teal-950/80 border-teal-400/60 text-teal-200 shadow-sm'
              : 'bg-stone-900/80 hover:bg-teal-950/40 border-stone-800 hover:border-teal-500/40 text-stone-300'
          }`}
          title={stats.peaceTreatyActive ? 'Peace Accord Active: Xants & Xroaches coexist peacefully (Click to toggle)' : 'Proclaim Peace Accord between Xroaches and Xants'}
        >
          <HeartHandshake className={`w-3.5 h-3.5 ${stats.peaceTreatyActive ? 'text-teal-400' : 'text-amber-400'}`} />
          <span className="text-[10px]">Roaches:</span>
          <span className={`font-bold ${stats.peaceTreatyActive ? 'text-teal-300' : 'text-red-400'}`}>
            {stats.roachCount}
          </span>
          <span className={`text-[9px] px-1 rounded ${stats.peaceTreatyActive ? 'bg-teal-900/60 text-teal-300' : 'bg-stone-800 text-stone-400'}`}>
            {stats.peaceTreatyActive ? 'PEACE' : 'TENSE'}
          </span>
        </button>

        {/* Granary & Midden */}
        <div className="hidden lg:flex items-center gap-2 px-2 py-0.5 rounded-lg bg-stone-900/60 border border-stone-800 text-stone-400 text-[10px]">
          <span>Granary: <strong className="text-amber-300">{stats.granaryStores}</strong></span>
          <span>•</span>
          <span>Midden: <strong className="text-stone-300">{stats.middenWaste}</strong></span>
        </div>
      </div>

      {/* Action Utility Buttons */}
      <div className="flex items-center gap-1.5">
        {/* Day / Twilight / Night cycle toggle */}
        <button
          onClick={onCycleDayNight}
          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-stone-900/90 hover:bg-stone-800 border border-stone-700 text-stone-300 text-xs font-mono transition-all active:scale-95"
          title={`Outworld Lighting: ${dayCycle} (Click to toggle)`}
        >
          {dayCycle === 'DAY' ? (
            <Sun className="w-3.5 h-3.5 text-amber-400" />
          ) : dayCycle === 'TWILIGHT' ? (
            <Sunset className="w-3.5 h-3.5 text-purple-400" />
          ) : (
            <Moon className="w-3.5 h-3.5 text-sky-400" />
          )}
          <span className="text-[10px] hidden sm:inline">{dayCycle}</span>
        </button>

        {/* Red Acrylic Filter Toggle */}
        <button
          onClick={onToggleRedFilter}
          className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-xs font-mono transition-all active:scale-95 ${
            redFilterActive
              ? 'bg-red-950/80 border-red-500 text-red-300 shadow-md animate-pulse'
              : 'bg-stone-900/90 hover:bg-stone-800 border-stone-700 text-stone-300'
          }`}
          title="Toggle Red Acrylic Observation Filter (650nm Anti-Alarm Lens)"
        >
          <Eye className={`w-3.5 h-3.5 ${redFilterActive ? 'text-red-400' : 'text-stone-400'}`} />
          <span className="text-[10px] hidden sm:inline">Red Filter</span>
        </button>

        {/* Audio Mute */}
        <button
          onClick={onToggleMute}
          className="p-1.5 rounded-lg bg-stone-900/90 hover:bg-amber-950/50 border border-amber-500/20 text-amber-300 transition-all active:scale-95"
          title={isMuted ? 'Unmute Subterranean Drone' : 'Mute Soundscape'}
          aria-label="Toggle Sound"
        >
          {isMuted ? <VolumeX className="w-3.5 h-3.5 text-stone-500" /> : <Volume2 className="w-3.5 h-3.5 text-amber-400" />}
        </button>

        {/* Biome Codex */}
        <button
          onClick={onOpenGuide}
          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-950/40 hover:bg-amber-900/60 border border-amber-500/40 text-xs text-amber-200 font-mono transition-all active:scale-95"
          title="Open Bio-Computational Codex"
        >
          <HelpCircle className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden md:inline text-[10px]">Codex</span>
        </button>
      </div>
    </header>
  );
};

