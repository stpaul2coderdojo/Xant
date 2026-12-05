import React, { useEffect, useRef, useState } from 'react';
import { Simulation } from './sim/Simulation';
import { ActiveTool, DayNightCycle, QueenEdict, SimulationStats, ViewMode } from './sim/types';
import { soundEngine } from './sim/AudioSynth';
import { TopBar } from './components/TopBar';
import { ControlsPanel } from './components/ControlsPanel';
import { CommunicatorPanel } from './components/CommunicatorPanel';
import { InspectorModal } from './components/InspectorModal';
import { InfoGuideModal } from './components/InfoGuideModal';
import { Xant } from './sim/Xant';
import { Xroach } from './sim/Xroach';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<Simulation | null>(null);
  const isPointerDownRef = useRef(false);

  // Simulation state
  const [stats, setStats] = useState<SimulationStats>({
    xantCount: 31,
    workerCount: 18,
    soldierCount: 5,
    acolyteCount: 4,
    scoutCount: 4,
    eggCount: 6,
    roachCount: 2,
    pacifiedRoachCount: 0,
    peaceTreatyActive: false,
    infectedCount: 0,
    zombieCount: 0,
    foodSourcesCount: 4,
    maternalIchor: 68,
    currentEdict: 'HARMONY',
    totalEggsLaid: 6,
    totalRoachesPurged: 0,
    totalFoodHarvested: 0,
    pathogenPrevalence: 0,
    nestHumidity: 84,
    nestTemperature: 24.6,
    vestibuleLux: 850,
    granaryStores: 42,
    middenWaste: 0,
    dayCycle: 'DAY',
  });

  const [activeTool, setActiveTool] = useState<ActiveTool>('FOOD');
  const [viewMode, setViewMode] = useState<ViewMode>('COMPOSITE');
  const [speed, setSpeed] = useState<number>(1.0);
  const [eggInterval, setEggInterval] = useState<number>(7);
  const [currentEdict, setCurrentEdict] = useState<QueenEdict>('HARMONY');

  // Formicarium Observation & Climate state
  const [redFilterActive, setRedFilterActive] = useState<boolean>(false);
  const [dayCycle, setDayCycleState] = useState<DayNightCycle>('DAY');

  // Selected Entity for Inspector
  const [selectedType, setSelectedType] = useState<'XANT' | 'QUEEN' | 'EGG' | 'ROACH' | 'CHAMBER' | null>(null);
  const [selectedEntity, setSelectedEntity] = useState<any | null>(null);

  // Audio & Modals
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [isGuideOpen, setIsGuideOpen] = useState<boolean>(false);

  // Initialize Simulation on Mount
  useEffect(() => {
    if (!canvasRef.current) return;

    const sim = new Simulation(canvasRef.current);
    simRef.current = sim;

    sim.onStatsUpdate = (newStats) => {
      setStats(newStats);
      setCurrentEdict(newStats.currentEdict);
      setDayCycleState(newStats.dayCycle);
    };

    sim.onEntitySelected = (type, entity) => {
      setSelectedType(type);
      setSelectedEntity(entity);
    };

    sim.start();

    const handleResize = () => {
      sim.resize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      sim.stop();
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Sync controls with simulation
  useEffect(() => {
    if (simRef.current) {
      simRef.current.activeTool = activeTool;
    }
  }, [activeTool]);

  useEffect(() => {
    if (simRef.current) {
      simRef.current.viewMode = viewMode;
    }
  }, [viewMode]);

  useEffect(() => {
    if (simRef.current) {
      simRef.current.speedMultiplier = speed;
    }
  }, [speed]);

  useEffect(() => {
    if (simRef.current) {
      simRef.current.mother.eggCycleDuration = eggInterval;
    }
  }, [eggInterval]);

  const handleToggleMute = () => {
    const isNowEnabled = soundEngine.toggleMute();
    setIsMuted(!isNowEnabled);
  };

  const handleToggleRedFilter = () => {
    if (simRef.current) {
      const active = simRef.current.toggleRedFilter();
      setRedFilterActive(active);
    }
  };

  const handleCycleDayNight = () => {
    if (simRef.current) {
      const nextCycle: DayNightCycle =
        dayCycle === 'DAY' ? 'TWILIGHT' : dayCycle === 'TWILIGHT' ? 'NIGHT' : 'DAY';
      simRef.current.setDayCycle(nextCycle);
      setDayCycleState(nextCycle);
    }
  };

  const handleSetEdict = (edict: QueenEdict) => {
    setCurrentEdict(edict);
    if (simRef.current) {
      simRef.current.setEdict(edict);
    }
  };

  const handleCleanseXant = (xant: Xant) => {
    xant.cleanse();
  };

  const handleForceEgg = () => {
    if (simRef.current) {
      simRef.current.triggerForceEgg();
    }
  };

  const handleTogglePeace = () => {
    if (simRef.current) {
      simRef.current.setPeaceTreaty(!simRef.current.isPeaceActive);
    }
  };

  const handlePacifyRoach = (roach: Xroach) => {
    if (simRef.current) {
      simRef.current.pacifyRoach(roach);
    }
  };

  // Canvas Mouse & Touch Event Handlers
  const getCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    isPointerDownRef.current = true;
    const { x, y } = getCanvasCoords(e);
    simRef.current?.handlePointerDown(x, y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPointerDownRef.current) return;
    const { x, y } = getCanvasCoords(e);
    simRef.current?.handlePointerDrag(x, y);
  };

  const handlePointerUp = () => {
    isPointerDownRef.current = false;
  };

  // Determine cursor based on activeTool
  const getCursorClass = () => {
    switch (activeTool) {
      case 'INSPECT':
        return 'cursor-help';
      case 'FOOD':
      case 'SPORE':
      case 'ANTISEPTIC':
      case 'EGG':
      case 'ROACH':
      case 'DIG':
        return 'cursor-crosshair';
      case 'HYDRATE':
        return 'cursor-pointer';
      case 'WALL':
        return 'cursor-cell';
      default:
        return 'cursor-default';
    }
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-stone-950 select-none">
      {/* Simulation Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`absolute inset-0 w-full h-full block ${getCursorClass()} touch-none`}
      />

      {/* Top HUD Bar */}
      <TopBar
        stats={stats}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        onOpenGuide={() => setIsGuideOpen(true)}
        redFilterActive={redFilterActive}
        onToggleRedFilter={handleToggleRedFilter}
        dayCycle={dayCycle}
        onCycleDayNight={handleCycleDayNight}
        onTogglePeace={handleTogglePeace}
      />

      {/* Left Directives & Simulation Controls */}
      <ControlsPanel
        sim={simRef.current}
        activeTool={activeTool}
        setActiveTool={setActiveTool}
        viewMode={viewMode}
        setViewMode={setViewMode}
        speed={speed}
        setSpeed={setSpeed}
        eggInterval={eggInterval}
        setEggInterval={setEggInterval}
        currentEdict={currentEdict}
        onSetEdict={handleSetEdict}
        peaceTreatyActive={stats.peaceTreatyActive}
        onTogglePeace={handleTogglePeace}
      />

      {/* Right Bottom Chemical Oracle / Communicator */}
      <CommunicatorPanel
        sim={simRef.current}
        stats={stats}
      />

      {/* Entity Bio-Inspector Modal */}
      <InspectorModal
        type={selectedType}
        entity={selectedEntity}
        onClose={() => {
          setSelectedType(null);
          setSelectedEntity(null);
        }}
        onCleanse={handleCleanseXant}
        onForceEgg={handleForceEgg}
        onPacifyRoach={handlePacifyRoach}
      />

      {/* Bio-Computational Codex Modal */}
      {isGuideOpen && (
        <InfoGuideModal onClose={() => setIsGuideOpen(false)} />
      )}
    </div>
  );
}
