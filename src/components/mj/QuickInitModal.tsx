import React, { useEffect, useRef, useState } from 'react';
import { Dices, RotateCcw, ArrowUpDown, X, Eraser } from 'lucide-react';
import { Character, Combatant } from '../../types/chroniques';
import { getPjColor } from '../../utils/pjColors';

interface QuickInitModalProps {
  isOpen: boolean;
  onClose: () => void;
  combatants: Combatant[];
  pjs: Character[];
  onApply: (updates: Record<string, { init: number | null; lastRoll?: number }>, sortAfter: boolean) => void;
}

export const QuickInitModal: React.FC<QuickInitModalProps> = ({
  isOpen,
  onClose,
  combatants,
  pjs,
  onApply,
}) => {
  // Draft string par combatant id : vide par défaut pour saisie directe immédiate
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [rolls, setRolls] = useState<Record<string, number | undefined>>({});
  const [clearedIds, setClearedIds] = useState<Record<string, boolean>>({});
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    setDrafts({});
    setRolls({});
    setClearedIds({});
    setTimeout(() => {
      inputRefs.current[0]?.focus();
    }, 40);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleChangeDraft = (id: string, val: string) => {
    setDrafts((prev) => ({ ...prev, [id]: val }));
    setClearedIds((prev) => {
      if (!prev[id]) return prev;
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
    setRolls((prev) => {
      if (prev[id] === undefined) return prev;
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  };

  const handleRollRow = (c: Combatant) => {
    const d20 = Math.floor(Math.random() * 20) + 1;
    const total = d20 + (c.baseInit || 10);
    setDrafts((prev) => ({ ...prev, [c.id]: String(total) }));
    setRolls((prev) => ({ ...prev, [c.id]: d20 }));
    setClearedIds((prev) => {
      const copy = { ...prev };
      delete copy[c.id];
      return copy;
    });
  };

  const handleRollMonsters = () => {
    const nextDrafts = { ...drafts };
    const nextRolls = { ...rolls };
    const nextCleared = { ...clearedIds };
    combatants.forEach((c) => {
      if (!c.isPj) {
        const d20 = Math.floor(Math.random() * 20) + 1;
        nextDrafts[c.id] = String(d20 + (c.baseInit || 10));
        nextRolls[c.id] = d20;
        delete nextCleared[c.id];
      }
    });
    setDrafts(nextDrafts);
    setRolls(nextRolls);
    setClearedIds(nextCleared);
  };

  const handleClearPjCases = () => {
    const nextDrafts = { ...drafts };
    const nextRolls = { ...rolls };
    const nextCleared = { ...clearedIds };
    combatants.forEach((c) => {
      if (c.isPj) {
        nextDrafts[c.id] = '';
        delete nextRolls[c.id];
        nextCleared[c.id] = true;
      }
    });
    setDrafts(nextDrafts);
    setRolls(nextRolls);
    setClearedIds(nextCleared);
    const firstPjIdx = combatants.findIndex((c) => c.isPj);
    if (firstPjIdx >= 0) {
      setTimeout(() => inputRefs.current[firstPjIdx]?.focus(), 20);
    }
  };

  const handleClearSingle = (id: string) => {
    setDrafts((prev) => ({ ...prev, [id]: '' }));
    setRolls((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
    setClearedIds((prev) => ({ ...prev, [id]: true }));
  };

  const handleSubmit = (sortAfter: boolean) => {
    const updates: Record<string, { init: number | null; lastRoll?: number }> = {};
    combatants.forEach((c) => {
      const raw = (drafts[c.id] ?? '').trim();
      if (raw !== '') {
        const parsed = parseInt(raw, 10);
        if (!Number.isNaN(parsed)) {
          updates[c.id] = {
            init: parsed,
            lastRoll: rolls[c.id],
          };
        }
      } else if (clearedIds[c.id]) {
        updates[c.id] = {
          init: null,
          lastRoll: undefined,
        };
      }
    });
    onApply(updates, sortAfter);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xs p-3 sm:p-5 animate-fadeIn">
      <div className="bg-[var(--co-panel)] border-2 border-[var(--co-accent)] rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[88vh] overflow-hidden text-[var(--co-text)]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--co-border)] bg-gradient-to-r from-[var(--co-grad-from)] via-[var(--co-panel)] to-[var(--co-grad-to)] flex items-center justify-between gap-3">
          <div>
            <h3 className="font-serif-co text-lg sm:text-xl font-bold text-[var(--co-accent-bright)] flex items-center gap-2">
              <Dices className="w-5 h-5 text-[var(--co-accent)]" />
              <span>Saisie Rapide des Initiatives</span>
            </h3>
            <p className="text-xs text-[var(--co-muted)] mt-0.5">
              Toutes les cases démarrent vides : tapez directement le score d&apos;initiative et appuyez sur Entrée pour passer au suivant.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--co-muted)] hover:text-[var(--co-text)] hover:bg-[var(--co-sub)] cursor-pointer"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Toolbar */}
        <div className="px-5 py-2.5 bg-[var(--co-inset)] border-b border-[var(--co-border-subtle)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRollMonsters}
              className="px-3 py-1.5 rounded-lg bg-[#3a2954] hover:bg-[#4d3670] border border-[#654a93] text-[#dccbff] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Dices className="w-3.5 h-3.5" />
              <span>Tirer auto Monstres</span>
            </button>
            <button
              type="button"
              onClick={handleClearPjCases}
              className="px-3 py-1.5 rounded-lg bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-[var(--co-accent-bright)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              title="Remettre toutes les initiatives des PJ à vide"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[var(--co-accent)]" />
              <span>Init PJ à vide</span>
            </button>
          </div>
          <span className="text-[11px] text-[var(--co-muted)]">
            {combatants.length} combattant{combatants.length > 1 ? 's' : ''}
          </span>
        </div>

        {/* Rows */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2">
          {combatants.length === 0 ? (
            <p className="text-center text-xs text-[var(--co-muted)] py-8">
              Aucun combattant sur la piste de combat.
            </p>
          ) : (
            combatants.map((c, idx) => {
              const matchedPj = c.isPj
                ? pjs.find(
                    (p) =>
                      (c.pjRefId && p.id === c.pjRefId) ||
                      (p.name && c.n.toLowerCase().startsWith(p.name.toLowerCase()))
                  )
                : undefined;
              const pjCol = c.isPj ? getPjColor(matchedPj || { id: c.pjRefId, name: c.n }, pjs) : null;
              const isCleared = Boolean(clearedIds[c.id]);

              return (
                <div
                  key={c.id || idx}
                  style={
                    pjCol
                      ? {
                          borderColor: pjCol.borderHex,
                          backgroundImage: `linear-gradient(${pjCol.softBg}, ${pjCol.softBg})`,
                        }
                      : undefined
                  }
                  className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 p-2.5 sm:px-3.5 rounded-xl bg-[var(--co-inset)] border border-[var(--co-border)]"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    {pjCol && (
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: pjCol.hex }}
                        aria-hidden="true"
                      />
                    )}
                    <span
                      style={
                        pjCol
                          ? {
                              backgroundColor: pjCol.tagBg,
                              color: pjCol.hex,
                              borderColor: pjCol.borderHex,
                            }
                          : undefined
                      }
                      className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase border shrink-0 ${
                        c.isPj
                          ? 'bg-[var(--co-accent-bg)] text-[var(--co-accent-bright)] border-[var(--co-accent)]/40'
                          : 'bg-[#381616] text-[#ff9d9d] border-[#6d2525]'
                      }`}
                    >
                      {c.isPj ? 'PJ' : 'PNJ/M'}
                    </span>
                    <div className="min-w-0">
                      <div
                        className="text-sm font-bold truncate"
                        style={{ color: pjCol ? pjCol.hex : 'var(--co-text)' }}
                      >
                        {c.n}
                      </div>
                      <div className="text-[10px] text-[var(--co-muted)] flex items-center gap-2">
                        <span>Base : {c.baseInit ?? 10}</span>
                        <span>•</span>
                        <span>
                          Actuel :{' '}
                          <b className="text-[var(--co-text-soft)]">
                            {isCleared ? 'Vide' : c.init !== null && c.init !== undefined ? c.init : 'Vide'}
                          </b>
                        </span>
                        {rolls[c.id] !== undefined && (
                          <span className="text-[#c084fc] font-mono">(d20: {rolls[c.id]})</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Direct empty input + roll + clear */}
                  <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                    <input
                      ref={(el) => {
                        inputRefs.current[idx] = el;
                      }}
                      type="number"
                      inputMode="numeric"
                      value={drafts[c.id] ?? ''}
                      onChange={(e) => handleChangeDraft(c.id, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (idx < combatants.length - 1) {
                            inputRefs.current[idx + 1]?.focus();
                          } else {
                            handleSubmit(true);
                          }
                        }
                      }}
                      placeholder={isCleared ? 'Vide' : 'Init...'}
                      className={`w-24 px-2.5 py-1.5 rounded-lg bg-[var(--co-deep)] border text-center font-mono text-sm font-bold outline-none transition-colors ${
                        isCleared
                          ? 'border-[#9c2a2b] text-[#ff9d9d] placeholder-[#ff9d9d]/60'
                          : 'border-[var(--co-border)] focus:border-[var(--co-accent)] text-[var(--co-accent-bright)] placeholder-[#6b5d4c]'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => handleRollRow(c)}
                      title={`Tirer 1d20 + ${c.baseInit ?? 10}`}
                      className="p-2 rounded-lg bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] hover:border-[var(--co-accent)] text-[var(--co-accent)] cursor-pointer"
                    >
                      <Dices className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleClearSingle(c.id)}
                      title="Mettre cette initiative à vide"
                      className="p-2 rounded-lg bg-[var(--co-sub)] hover:bg-[#381616] border border-[var(--co-border)] hover:border-[#9c2a2b] text-[var(--co-muted)] hover:text-[#ff9d9d] cursor-pointer"
                    >
                      <Eraser className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[var(--co-border)] bg-[var(--co-inset)] flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-[var(--co-muted)]">
            Astuce : les cases laissées vides conservent leur valeur actuelle (sauf si effacées).
          </span>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-xs font-semibold text-[var(--co-text)] cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={() => handleSubmit(false)}
              className="px-3.5 py-2 rounded-xl bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border-strong)] text-xs font-bold text-[var(--co-accent-bright)] cursor-pointer"
            >
              Appliquer sans trier
            </button>
            <button
              type="button"
              onClick={() => handleSubmit(true)}
              className="px-4 py-2 rounded-xl bg-[var(--co-accent)] hover:brightness-110 text-[var(--co-accent-fg)] font-bold text-xs flex items-center gap-1.5 shadow-md cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>Appliquer &amp; Trier l&apos;ordre</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
