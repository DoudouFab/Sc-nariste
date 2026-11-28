/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { GameSystemProvider } from './context/GameSystemContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { OfflineIndicator } from './components/common/PWAInstallButton';
import { ScenarioCreator, ScenarioCreatorHandle } from './components/scenario/ScenarioCreator';
import {
  GeneratedScenario,
  ScenarioMode,
  scenarioModeToGameSystem,
} from './types/scenario';
import { SCENARIO_MODES } from './data/scenarioPresets';

const STORAGE_SAVED_SCENARIOS_KEY = 'co_saved_scenarios_v1';
const STORAGE_SCENARIO_MODE_KEY = 'co_scenario_mode_v1';

export default function App() {
  const [scenarioMode, setScenarioMode] = useState<ScenarioMode>(() => {
    if (typeof window !== 'undefined') {
      try {
        const params = new URLSearchParams(window.location.search);
        const sysParam = params.get('sys') || params.get('mode');
        if (
          sysParam === 'cof' ||
          sysParam === 'cof_tharnea' ||
          sysParam === 'hp' ||
          sysParam === 'coc'
        ) {
          return sysParam;
        }
        const saved = localStorage.getItem(STORAGE_SCENARIO_MODE_KEY);
        if (
          saved === 'cof' ||
          saved === 'cof_tharnea' ||
          saved === 'hp' ||
          saved === 'coc'
        ) {
          return saved;
        }
      } catch {}
    }
    return 'cof';
  });

  const [savedScenarios, setSavedScenarios] = useState<GeneratedScenario[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SAVED_SCENARIOS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  const [showLibrary, setShowLibrary] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [notification, setNotification] = useState<string | null>(null);
  const creatorRef = useRef<ScenarioCreatorHandle | null>(null);
  const [undoState, setUndoState] = useState<{ canUndo: boolean; label?: string }>({
    canUndo: false,
  });

  const { gameSystem } = scenarioModeToGameSystem(scenarioMode);

  // Appliquer immédiatement le thème visuel complet sur :root[data-system]
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.system = scenarioMode;
    }
  }, [scenarioMode]);

  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => setNotification(null), 3500);
    return () => clearTimeout(timer);
  }, [notification]);

  const showToast = (msg: string) => {
    setNotification(msg);
  };

  const handleSelectMode = (nextMode: ScenarioMode) => {
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
    if (nextMode === scenarioMode) return;
    const prevMeta = SCENARIO_MODES.find((m) => m.id === scenarioMode);
    creatorRef.current?.pushSnapshot(
      `Changement d’univers (${prevMeta?.shortLabel || scenarioMode})`
    );
    setScenarioMode(nextMode);
    try {
      localStorage.setItem(STORAGE_SCENARIO_MODE_KEY, nextMode);
    } catch {}
    const meta = SCENARIO_MODES.find((m) => m.id === nextMode);
    if (meta) {
      showToast(`Thème et univers basculés sur ${meta.label}.`);
    }
  };

  const handleUpdateSavedScenarios = (list: GeneratedScenario[]) => {
    setSavedScenarios(list);
    try {
      localStorage.setItem(STORAGE_SAVED_SCENARIOS_KEY, JSON.stringify(list.slice(0, 20)));
    } catch {}
  };

  const handleRestoreAppState = (restored: {
    scenarioMode: ScenarioMode;
    savedScenarios: GeneratedScenario[];
    showLibrary: boolean;
  }) => {
    setScenarioMode(restored.scenarioMode);
    setSavedScenarios(restored.savedScenarios);
    setShowLibrary(restored.showLibrary);
    try {
      localStorage.setItem(STORAGE_SCENARIO_MODE_KEY, restored.scenarioMode);
      localStorage.setItem(
        STORAGE_SAVED_SCENARIOS_KEY,
        JSON.stringify(restored.savedScenarios.slice(0, 20))
      );
    } catch {}
  };

  const isHp = scenarioMode === 'hp';
  const isCoc = scenarioMode === 'coc';
  const isTharnea = scenarioMode === 'cof_tharnea';

  const rootThemeClass = isHp
    ? 'bg-[#0c0914] text-[#ede7f6]'
    : isCoc
    ? 'bg-[#070c12] text-[#e2eef8]'
    : 'bg-[#0f0d0b] text-[#ede3d1]';

  const toastThemeClass = isHp
    ? 'bg-[#1f1436] border-[#c084fc] text-[#f3e8ff]'
    : isCoc
    ? 'bg-[#0c1d30] border-[#38bdf8] text-[#bae6fd]'
    : isTharnea
    ? 'bg-[#261123] border-[#b8389e] text-[#f5c2ef]'
    : 'bg-[#291712] border-[#d4a84a] text-[#f3d48d]';

  const footerThemeClass = isHp
    ? 'border-[#3b2a63]/60 bg-[#090610] text-[#a799c2]'
    : isCoc
    ? 'border-[#1e354d]/60 bg-[#05090e] text-[#8ba4bf]'
    : isTharnea
    ? 'border-[#782966]/60 bg-[#120f0c] text-[#9e907d]'
    : 'border-[#3d3023]/60 bg-[#120f0c] text-[#9e907d]';

  return (
    <GameSystemProvider
      gameSystem={gameSystem}
      setGameSystem={(sys) => {
        if (sys === 'hp') handleSelectMode('hp');
        else if (sys === 'coc') handleSelectMode('coc');
        else handleSelectMode(scenarioMode === 'cof_tharnea' ? 'cof_tharnea' : 'cof');
      }}
    >
      <div className={`min-h-screen ${rootThemeClass} flex flex-col font-sans transition-colors duration-300`}>
        <Header
          scenarioMode={scenarioMode}
          onSelectMode={handleSelectMode}
          savedCount={savedScenarios.length}
          showLibrary={showLibrary}
          onToggleLibrary={() => {
            if (typeof window !== 'undefined') window.scrollTo(0, 0);
            setShowLibrary((v) => !v);
          }}
          canUndo={undoState.canUndo}
          undoLabel={undoState.label}
          onUndo={() => {
            creatorRef.current?.undo();
          }}
          onResetWorkflow={() => {
            if (typeof window !== 'undefined') window.scrollTo(0, 0);
            creatorRef.current?.pushSnapshot('Clic sur Nouveau');
            setShowLibrary(false);
            setResetSignal((n) => n + 1);
            showToast('Nouvel atelier prêt (cliquez sur « Retour » pour récupérer le précédent).');
          }}
        />

        {notification && (
          <div className={`no-print fixed top-16 right-4 z-50 border px-4 py-2.5 rounded-lg shadow-xl text-xs font-semibold flex items-center gap-2 ${toastThemeClass}`}>
            <span>{notification}</span>
          </div>
        )}

        <main className="flex-1 px-3 sm:px-5 py-3 max-w-[1400px] w-full mx-auto pb-8">
          <ErrorBoundary
            resetKey={scenarioMode}
            fallbackTitle="Erreur d'affichage"
            fallbackMessage="Un problème est survenu dans le créateur de scénarios. Vous pouvez réinitialiser l'affichage sans perdre vos scénarios sauvegardés."
            resetLabel="Recharger l'atelier"
          >
            <ScenarioCreator
              ref={creatorRef}
              scenarioMode={scenarioMode}
              onSelectScenarioMode={handleSelectMode}
              savedScenarios={savedScenarios}
              onUpdateSavedScenarios={handleUpdateSavedScenarios}
              showLibrary={showLibrary}
              onCloseLibrary={() => setShowLibrary(false)}
              resetSignal={resetSignal}
              onShowToast={showToast}
              onRestoreAppState={handleRestoreAppState}
              onUndoStateChange={(canUndo, label) => setUndoState({ canUndo, label })}
            />
          </ErrorBoundary>
        </main>

        <footer className={`no-print border-t py-3 px-4 text-center text-xs ${footerThemeClass}`}>
          <div className="flex flex-col sm:flex-row items-center justify-between max-w-6xl mx-auto gap-2">
            <span>
              Créateur de Scénarios · Chroniques Oubliées Fantasy, Tharnéa, Monde des Sorciers &amp; Contemporain
            </span>
            <span className="text-[11px] opacity-80">
              Fiches PNJ exportées au format JSON compatible Console MJ
            </span>
          </div>
        </footer>

        <OfflineIndicator />
      </div>
    </GameSystemProvider>
  );
}
