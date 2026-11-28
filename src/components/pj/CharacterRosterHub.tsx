import React from 'react';
import {
  Shield,
  Sparkles,
  FileUp,
  FileDown,
  UserPlus,
  Play,
  Trash2,
  Copy,
  Heart,
  Zap,
  Sword,
  BookOpen,
} from 'lucide-react';
import { Character, CaracName } from '../../types/chroniques';
import { PROFILS, RACES, getMod } from '../../data/coDatabase';
import { COC_PROFILS, COC_RACES_ORIGINES } from '../../data/cocDatabase';
import { HP_HOUSES_META, HP_HOUSES_ORIGINES, HP_PROFILS } from '../../data/hpDatabase';
import { useGameSystem } from '../../context/GameSystemContext';
import { DeleteCharacterModal } from './DeleteCharacterModal';

interface CharacterRosterHubProps {
  roster: Character[];
  activePjId: string | null;
  onSelectPj: (pj: Character) => void;
  onOpenWizard: () => void;
  onImportJson: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onDeletePj: (id: string) => void;
  onExportPj: (pj: Character) => void;
  onExportAllRoster: () => void;
  onDuplicatePj: (pj: Character) => void;
}

export const CharacterRosterHub: React.FC<CharacterRosterHubProps> = ({
  roster,
  activePjId,
  onSelectPj,
  onOpenWizard,
  onImportJson,
  onDeletePj,
  onExportPj,
  onExportAllRoster,
  onDuplicatePj,
}) => {
  const [characterToDelete, setCharacterToDelete] = React.useState<Character | null>(null);
  const { isCoc, isHp } = useGameSystem();
  const allProfils = [...PROFILS, ...COC_PROFILS, ...HP_PROFILS];
  const allRaces = [...RACES, ...COC_RACES_ORIGINES, ...HP_HOUSES_ORIGINES];

  const bannerTheme = isHp
    ? 'bg-gradient-to-r from-[#23123d] via-[#171029] to-[#0e0a1a] border-[#a855f7]/45'
    : isCoc
    ? 'bg-gradient-to-r from-[#0d1f33] via-[#0a1624] to-[#070d15] border-[#38bdf8]/40'
    : 'bg-gradient-to-r from-[#291712] via-[#1a130e] to-[#120f0d] border-[#d4a84a]/40';

  const titleTheme = isHp ? 'text-[#e9d5ff]' : isCoc ? 'text-[#7dd3fc]' : 'text-[#f3d48d]';
  const primaryBtnTheme = isHp
    ? 'bg-gradient-to-r from-[#a855f7] via-[#9333ea] to-[#d4a84a] text-white shadow-[#a855f7]/25'
    : isCoc
    ? 'bg-gradient-to-r from-[#38bdf8] via-[#0ea5e9] to-[#0284c7] text-[#05121d] shadow-[#38bdf8]/20'
    : 'bg-gradient-to-r from-[#d4a84a] via-[#e5bd62] to-[#ab8230] text-[#1a1208] shadow-[#d4a84a]/20';

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fadeIn py-2 sm:py-4">
      {/* Welcome Hero Banner */}
      <div className={`relative overflow-hidden rounded-2xl border shadow-2xl p-6 sm:p-8 ${bannerTheme}`}>
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1.5 text-center md:text-left">
            <h2 className={`font-serif-co text-2xl sm:text-3xl font-bold ${titleTheme}`}>
              {roster.length === 0
                ? isHp
                  ? 'Entrer dans le Monde des Sorciers'
                  : isCoc
                  ? 'Créer votre Équipe Contemporaine'
                  : 'Commencer votre Aventure'
                : isHp
                ? 'Mes Sorciers · Poudlard & Animaux Fantastiques'
                : isCoc
                ? 'Mes Personnages · Espionnage & Contemporain'
                : 'Mes Héros'}
            </h2>
            <p className="text-xs sm:text-sm text-[#b0a08d] max-w-xl">
              {roster.length === 0
                ? isHp
                  ? 'Créez un élève de Poudlard ou un sorcier adulte (Auror, Magizoologiste, Médicomage, MACUSA...) avec baguette, Patronus et maison.'
                  : isCoc
                  ? 'Créez votre premier agent contemporain (espion, détective, hacker, soldat, occultiste...) ou importez un JSON.'
                  : "Créez votre premier personnage avec l'assistant guidé ou importez une sauvegarde JSON."
                : `${roster.length} personnage${roster.length > 1 ? 's' : ''} enregistré${roster.length > 1 ? 's' : ''}.`}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0 w-full sm:w-auto">
            <button
              onClick={onOpenWizard}
              className={`w-full sm:w-auto px-5 py-3 rounded-xl hover:brightness-110 text-sm font-bold flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer ${primaryBtnTheme}`}
            >
              <Sparkles className="w-4 h-4" />
              <span>{roster.length === 0 ? (isHp ? 'Créer mon 1er Sorcier' : 'Créer mon 1er Héros') : (isHp ? 'Créer un Nouveau Sorcier' : 'Créer un Nouveau Héros')}</span>
            </button>

            <label className="w-full sm:w-auto px-4 py-3 rounded-xl bg-black/35 hover:bg-black/50 border border-white/15 text-[#ede3d1] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all">
              <FileUp className={`w-4 h-4 ${isHp ? 'text-[#c084fc]' : isCoc ? 'text-[#38bdf8]' : 'text-[#d4a84a]'}`} />
              <span>Importer un JSON</span>
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={onImportJson}
              />
            </label>

            {roster.length > 0 && (
              <button
                onClick={onExportAllRoster}
                className="w-full sm:w-auto px-4 py-3 rounded-xl bg-black/30 hover:bg-black/45 border border-white/10 text-[#ede3d1] text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                title="Sauvegarder l'intégralité de vos héros dans un seul fichier JSON"
              >
                <FileDown className="w-4 h-4" />
                <span className="hidden lg:inline">Exporter Tout (JSON)</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* When Empty: Helpful Starter Guide */}
      {roster.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div
            onClick={onOpenWizard}
            className="p-6 rounded-2xl bg-[#18130f]/80 border-2 border-dashed border-white/20 hover:border-white/40 text-left transition-all cursor-pointer group shadow-lg"
          >
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 group-hover:scale-105 transition-transform shadow-md ${isHp ? 'bg-[#2e1a4d] text-[#c084fc]' : isCoc ? 'bg-[#0f2942] text-[#38bdf8]' : 'bg-[#3d2a17] text-[#d4a84a]'}`}>
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className={`font-serif-co text-lg font-bold mb-1 ${titleTheme}`}>
              {isHp ? 'Créer votre Sorcier' : isCoc ? 'Créer votre Agent COC' : 'Créer votre Héros'}
            </h3>
            <p className="text-xs text-[#9e907d] leading-relaxed mb-4">
              {isHp
                ? 'Choixpeau magique, Maison/École, cursus ou métier sorcier, baguette Ollivander, Patronus et bourse Gringotts.'
                : isCoc
                ? 'Assistant guidé : identité, origine, profil moderne, caractéristiques et 2 premières capacités.'
                : 'Assistant guidé : nom, race, profil, caractéristiques et 2 premières capacités.'}
            </p>
            <span className={`inline-flex items-center gap-1.5 text-xs font-bold group-hover:underline ${titleTheme}`}>
              Lancer la création →
            </span>
          </div>

          <label className="p-6 rounded-2xl bg-[var(--co-panel)] border-2 border-dashed border-[var(--co-border-strong)] hover:border-[var(--co-accent)]/70 text-left transition-all cursor-pointer group shadow-lg hover:bg-[var(--co-sub)] block">
            <div className="w-12 h-12 rounded-xl bg-[var(--co-sub)] text-[var(--co-text)] flex items-center justify-center mb-4 group-hover:scale-105 transition-transform shadow-md">
              <FileUp className="w-6 h-6 text-[var(--co-accent)]" />
            </div>
            <h3 className="font-serif-co text-lg font-bold text-[var(--co-text)] mb-1">
              Importer un fichier JSON
            </h3>
            <p className="text-xs text-[var(--co-muted)] leading-relaxed mb-4">
              Chargez un fichier <code>.json</code> exporté ou transmis par votre MJ.
            </p>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--co-text)] group-hover:underline">
              Parcourir mes fichiers JSON →
            </span>
            <input
              type="file"
              accept=".json"
              className="hidden"
              onChange={onImportJson}
            />
          </label>
        </div>
      ) : (
        /* List of Characters */
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif-co text-lg font-bold text-[var(--co-accent-bright)] flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[var(--co-accent)]" />
              <span>Vos Personnages Disponibles ({roster.length})</span>
            </h3>
            <span className="text-xs text-[var(--co-muted)]">
              Cliquez sur « Incarner » pour ouvrir la fiche de jeu
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {roster.map((pj) => {
              const pr = allProfils.find((x) => x.id === pj.profil);
              const rc = allRaces.find((x) => x.id === pj.race);
              const hpMax = pj.hpMaxManual || pj.hpMaxAuto || pj.hpBase || 10;
              const isSelected = pj.id === activePjId;

              const forMod = getMod((pj.base?.FOR || 10) + (pj.rb?.FOR || 0));
              const dexMod = getMod((pj.base?.DEX || 10) + (pj.rb?.DEX || 0));
              const conMod = getMod((pj.base?.CON || 10) + (pj.rb?.CON || 0));
              const intMod = getMod((pj.base?.INT || 10) + (pj.rb?.INT || 0));
              const sagMod = getMod((pj.base?.SAG || 10) + (pj.rb?.SAG || 0));
              const chaMod = getMod((pj.base?.CHA || 10) + (pj.rb?.CHA || 0));
              const safeLevel = pj.level || 1;
              const defVal = 10 + dexMod + (pj.bonus?.def || 0);

              return (
                <div
                  key={pj.id || pj.name}
                  className={`relative rounded-2xl p-5 border transition-all duration-200 flex flex-col justify-between gap-4 ${
                    isSelected
                      ? 'bg-gradient-to-b from-[var(--co-grad-from)] to-[var(--co-grad-to)] border-[var(--co-accent)] shadow-xl ring-1 ring-[var(--co-accent)]/50'
                      : 'bg-[var(--co-panel)] border-[var(--co-border)] hover:border-[var(--co-border-strong)] hover:bg-[var(--co-sub)]'
                  }`}
                >
                  {/* Top: Name & Badges */}
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-serif-co text-xl font-bold text-[var(--co-accent-bright)]">
                            {pj.name || 'Héros sans nom'}
                          </h4>
                          <span
                            className={`text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded border ${
                              pj.system === 'hp'
                                ? 'bg-[#261442] text-[#e9d5ff] border-[#a855f7]/60'
                                : pj.system === 'coc'
                                ? 'bg-[#0e2233] text-[#7dd3fc] border-[#0284c7]/50'
                                : 'bg-[#2a1d11] text-[#d4a84a] border-[#d4a84a]/40'
                            }`}
                          >
                            {pj.system === 'hp' ? 'Sorciers' : pj.system === 'coc' ? 'Contemporain' : 'Fantasy'}
                          </span>
                          {isSelected && (
                            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-[var(--co-accent-bg)] text-[var(--co-accent)] border border-[var(--co-accent)]/50">
                              Actif
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--co-muted)] mt-0.5">
                          {rc?.n || pj.race} · <span className="text-[var(--co-accent-bright)] font-semibold">{pr?.n || pj.profil}</span> · Niveau {pj.level}
                          {pj.wizarding?.cursusStatus && (
                            <span className="text-[#d8b4fe]"> · {pj.wizarding.cursusStatus}</span>
                          )}
                          {pj.player && <span className="text-[var(--co-dim)]"> · Joueur : {pj.player}</span>}
                        </p>
                        {pj.wizarding?.wand?.wood && (
                          <p className="text-[11px] text-[#c4b5fd] mt-0.5">
                            🪄 {HP_HOUSES_META[pj.wizarding.house]?.name || 'Sorcier'} ({HP_HOUSES_META[pj.wizarding.house]?.animal || 'Baguette'}) · {pj.wizarding.wand.wood}, {pj.wizarding.wand.core.toLowerCase()} ({pj.wizarding.wand.lengthCm} cm)
                          </p>
                        )}
                      </div>

                      <div className="w-10 h-10 rounded-xl bg-[var(--co-sub)] border border-[var(--co-border)] flex items-center justify-center shrink-0">
                        <Shield className="w-5 h-5 text-[var(--co-accent)]" />
                      </div>
                    </div>

                    {/* Quick Stats Strip */}
                    <div className="grid grid-cols-4 gap-1.5 p-2 rounded-xl bg-[var(--co-inset)] border border-[var(--co-border-subtle)] text-center my-3">
                      <div>
                        <div className="text-[9px] uppercase text-[var(--co-muted)] font-bold">PV</div>
                        <div className="text-xs font-bold text-[#ff8080] flex items-center justify-center gap-1">
                          <Heart className="w-3 h-3 text-[#ff8080]" />
                          <span>{pj.hp} / {hpMax}</span>
                        </div>
                      </div>
                      <div>
                        <div className="text-[9px] uppercase text-[var(--co-muted)] font-bold">Défense</div>
                        <div className="text-xs font-bold text-[#86efac]">
                          {defVal}
                        </div>
                      </div>
                      <div>
                        <div className="text-[9px] uppercase text-[var(--co-muted)] font-bold">Att. Contact</div>
                        <div className="text-xs font-bold text-[var(--co-text)]">
                          +{safeLevel + forMod}
                        </div>
                      </div>
                      <div>
                        <div className="text-[9px] uppercase text-[var(--co-muted)] font-bold">Att. Dist.</div>
                        <div className="text-xs font-bold text-[var(--co-text)]">
                          +{safeLevel + dexMod}
                        </div>
                      </div>
                    </div>

                    {/* Modificateurs Caractéristiques */}
                    <div className="flex items-center justify-between text-[11px] text-[var(--co-muted)] px-1 font-mono">
                      <span>FOR <b>{forMod >= 0 ? `+${forMod}` : forMod}</b></span>
                      <span>DEX <b>{dexMod >= 0 ? `+${dexMod}` : dexMod}</b></span>
                      <span>CON <b>{conMod >= 0 ? `+${conMod}` : conMod}</b></span>
                      <span>INT <b>{intMod >= 0 ? `+${intMod}` : intMod}</b></span>
                      <span>SAG <b>{sagMod >= 0 ? `+${sagMod}` : sagMod}</b></span>
                      <span>CHA <b>{chaMod >= 0 ? `+${chaMod}` : chaMod}</b></span>
                    </div>
                  </div>

                  {/* Actions Footer */}
                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--co-border-subtle)]">
                    <button
                      onClick={() => onSelectPj(pj)}
                      className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md ${
                        isSelected
                          ? 'bg-[var(--co-accent)] text-[var(--co-accent-fg)] hover:brightness-110'
                          : 'bg-[var(--co-sub)] hover:bg-[var(--co-elev)] text-[var(--co-accent-bright)] border border-[var(--co-accent)]/50'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{isSelected ? "Continuer la Partie" : "Incarner ce Héros"}</span>
                    </button>

                    <button
                      onClick={() => onExportPj(pj)}
                      className="p-2 rounded-lg bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-[var(--co-muted)] hover:text-[var(--co-text)] transition-colors cursor-pointer"
                      title="Sauvegarder ce personnage en fichier JSON"
                    >
                      <FileDown className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => onDuplicatePj(pj)}
                      className="p-2 rounded-lg bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-[var(--co-muted)] hover:text-[var(--co-text)] transition-colors cursor-pointer"
                      title="Dupliquer ce héros (copie de sécurité)"
                    >
                      <Copy className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => setCharacterToDelete(pj)}
                      className="p-2 rounded-lg bg-[#241315] hover:bg-[#38181b] border border-[#522023] text-[#ff8080] hover:text-[#ffb8b8] transition-colors cursor-pointer"
                      title="Oublier définitivement ce personnage (double validation)"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Double Validation Modal pour Oublier un Héros */}
      <DeleteCharacterModal
        isOpen={!!characterToDelete}
        onClose={() => setCharacterToDelete(null)}
        pj={characterToDelete}
        onConfirmDelete={(id) => {
          onDeletePj(id);
          setCharacterToDelete(null);
        }}
      />
    </div>
  );
};
