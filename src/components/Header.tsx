import React from 'react';
import { FolderOpen, RotateCcw, Undo2 } from 'lucide-react';
import { ScenarioMode } from '../types/scenario';
import { SCENARIO_MODES } from '../data/scenarioPresets';
import { PWAInstallButton } from './common/PWAInstallButton';

interface HeaderProps {
  scenarioMode: ScenarioMode;
  onSelectMode: (mode: ScenarioMode) => void;
  savedCount: number;
  showLibrary: boolean;
  onToggleLibrary: () => void;
  canUndo: boolean;
  undoLabel?: string;
  onUndo: () => void;
  onResetWorkflow: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  scenarioMode,
  onSelectMode,
  savedCount,
  showLibrary,
  onToggleLibrary,
  canUndo,
  undoLabel,
  onUndo,
  onResetWorkflow,
}) => {
  const isHp = scenarioMode === 'hp';
  const isCoc = scenarioMode === 'coc';
  const isTharnea = scenarioMode === 'cof_tharnea';

  const headerThemeClass = isHp
    ? 'bg-gradient-to-b from-[#1e1236] via-[#130d24] to-[#0c0914] border-b border-[#4c3480]'
    : isCoc
    ? 'bg-gradient-to-b from-[#0f1d2e] via-[#0a131f] to-[#070c12] border-b border-[#1e354d]'
    : isTharnea
    ? 'bg-gradient-to-b from-[#26140f] via-[#17110c] to-[#110e0b] border-b border-[#782966]'
    : 'bg-gradient-to-b from-[#26140f] via-[#17110c] to-[#110e0b] border-b border-[#3d3023]';

  const badgeGradient = isHp
    ? 'bg-gradient-to-br from-[#c084fc] to-[#6b21a8]'
    : isCoc
    ? 'bg-gradient-to-br from-[#38bdf8] to-[#0369a1]'
    : isTharnea
    ? 'bg-gradient-to-br from-[#d4a84a] via-[#b8389e] to-[#7a5518]'
    : 'bg-gradient-to-br from-[#d4a84a] to-[#7a5518]';

  const titleColorClass = isHp
    ? 'text-[#e9d5ff]'
    : isCoc
    ? 'text-[#7dd3fc]'
    : isTharnea
    ? 'text-[#f5c2ef]'
    : 'text-[#f3d48d]';

  const pillBoxClass = isHp
    ? 'bg-[#0b0813] border-[#3b2a63]'
    : isCoc
    ? 'bg-[#070d15] border-[#1e354d]'
    : isTharnea
    ? 'bg-[#100d0a] border-[#782966]'
    : 'bg-[#100d0a] border-[#3d3023]';

  const getModeBtnClass = (id: ScenarioMode, active: boolean) => {
    if (!active) {
      return 'text-[var(--co-muted)] hover:text-[var(--co-text)] hover:bg-white/5';
    }
    switch (id) {
      case 'cof_tharnea':
        return 'bg-[#261123] border border-[#b8389e] text-[#f5c2ef] shadow-xs';
      case 'hp':
        return 'bg-gradient-to-r from-[#a855f7] via-[#7e22ce] to-[#d4a84a] text-white shadow-xs';
      case 'coc':
        return 'bg-gradient-to-r from-[#38bdf8] to-[#0284c7] text-[#071521] shadow-xs';
      case 'cof':
      default:
        return 'bg-gradient-to-r from-[#d4a84a] to-[#ab8230] text-[#1a1208] shadow-xs';
    }
  };

  const getModeIcon = (id: ScenarioMode) => {
    switch (id) {
      case 'cof_tharnea':
        return '✨';
      case 'hp':
        return '🪄';
      case 'coc':
        return '🕶️';
      case 'cof':
      default:
        return '⚔️';
    }
  };

  return (
    <header className={`no-print sticky top-0 z-40 ${headerThemeClass} shadow-lg transition-colors duration-300`}>
      <div className="max-w-6xl mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-4">
        {/* Zone 1 : Identité & Logo */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className={`w-10 h-10 rounded-xl p-[2px] shadow-md flex items-center justify-center shrink-0 ${badgeGradient}`}>
            <img
              src="/Mon-Compagnon/pwa-192x192.png"
              alt="Logo Créateur de Scénarios Chroniques Oubliées"
              className="w-full h-full rounded-[10px] object-cover bg-[#100903]"
            />
          </div>
          <div className="flex flex-col leading-tight">
            <h1 className={`font-serif-co text-sm sm:text-base font-bold tracking-wide whitespace-nowrap ${titleColorClass}`}>
              Créateur de Scénarios
            </h1>
            <span className="hidden sm:block text-[10px] font-medium tracking-wider uppercase opacity-75 text-[var(--co-muted)]">
              Chroniques Oubliées · Atelier MJ
            </span>
          </div>
        </div>

        {/* Zone 2 : Sélecteur des 4 modes (reprend exactement les thèmes et couleurs de l'app principale) */}
        <div
          className={`inline-flex items-center p-1 rounded-lg border shadow-inner overflow-x-auto max-w-full ${pillBoxClass}`}
          role="group"
          aria-label="Univers et thème du scénario"
        >
          {SCENARIO_MODES.map((m) => {
            const active = scenarioMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMode(m.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${getModeBtnClass(
                  m.id,
                  active
                )}`}
              >
                <span>{getModeIcon(m.id)}</span>
                <span>{m.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Zone 3 : Actions de l'atelier */}
        <div className="flex items-center gap-2 shrink-0">
          {savedCount > 0 && (
            <button
              type="button"
              onClick={onToggleLibrary}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                showLibrary
                  ? 'border-[var(--co-accent-strong,var(--co-border-strong))] bg-[var(--co-accent-bg)] text-[var(--co-accent-bright)]'
                  : 'border-[var(--co-border)] bg-[var(--co-sub)] hover:bg-[var(--co-elev)] text-[var(--co-text)]'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5 text-[var(--co-accent-soft)]" />
              <span>Mes scénarios ({savedCount})</span>
            </button>
          )}
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title={
              canUndo
                ? undoLabel
                  ? `Annuler : ${undoLabel}`
                  : 'Revenir juste avant le dernier clic'
                : 'Aucune action récente à annuler'
            }
            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              canUndo
                ? 'border-[var(--co-accent)] bg-[var(--co-accent-bg)] hover:brightness-110 text-[var(--co-accent-bright)] cursor-pointer'
                : 'border-[var(--co-border-subtle)] bg-[var(--co-sub)] text-[var(--co-muted)] opacity-45 cursor-not-allowed'
            }`}
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>Retour</span>
          </button>
          <button
            type="button"
            onClick={onResetWorkflow}
            className="px-3 py-1.5 rounded-lg border border-[var(--co-border)] bg-[var(--co-sub)] hover:bg-[var(--co-elev)] text-xs font-semibold text-[var(--co-text-soft)] hover:text-[var(--co-text)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Nouveau</span>
          </button>
          <PWAInstallButton />
        </div>
      </div>
    </header>
  );
};
