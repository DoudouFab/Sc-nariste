/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  X,
  Shield,
  Heart,
  Zap,
  Swords,
  Crosshair,
  Sparkles,
  Package,
  BookOpen,
  Info,
  Coins,
  Link2,
  Edit3,
  Footprints,
} from 'lucide-react';
import { Character, CaracName, ProfilData } from '../../types/chroniques';
import { calcStats, CARAC_LIST, PROFILS, RACES, VOIES_CATALOG } from '../../data/coDatabase';
import { COC_PROFILS, COC_RACES_ORIGINES, COC_VOIES_CATALOG } from '../../data/cocDatabase';
import { HP_HOUSES_ORIGINES, HP_PROFILS, HP_VOIES_CATALOG } from '../../data/hpDatabase';
import { formatWizardingBourse } from '../../utils/wizardingCurrency';
import { useGameSystem } from '../../context/GameSystemContext';
import { StateBadgeList } from '../common/StateBadgeList';
import { getLinkedFamiliersForMaster } from '../../utils/familierSync';

interface CharacterSheetModalProps {
  pj: Character | null;
  isOpen: boolean;
  onClose: () => void;
  onToggleState?: (stName: string) => void;
  allCharacters?: Character[];
  onSelectCharacter?: (char: Character) => void;
  onEditCharacter?: (char: Character) => void;
}

export const CharacterSheetModal: React.FC<CharacterSheetModalProps> = ({
  pj,
  isOpen,
  onClose,
  onToggleState,
  allCharacters = [],
  onSelectCharacter,
  onEditCharacter,
}) => {
  const { gameSystem } = useGameSystem();
  if (!isOpen || !pj) return null;

  const pjSys = pj.system || gameSystem;
  const isPjCoc = pjSys === 'coc';
  const isPjHp = pjSys === 'hp';
  const st = calcStats(pj, pjSys);
  const pr = ([...PROFILS, ...COC_PROFILS, ...HP_PROFILS].find((x) => x.id === pj.profil) as ProfilData | undefined) || {
    id: pj.profil,
    n: pj.profil,
    dv: 8,
    traits: '',
    mag: undefined,
  };
  const rc = [...RACES, ...COC_RACES_ORIGINES, ...HP_HOUSES_ORIGINES].find((x) => x.id === pj.race) || {
    id: pj.race,
    n: pj.race,
    d: '',
  };
  const allWays = { ...VOIES_CATALOG, ...COC_VOIES_CATALOG, ...HP_VOIES_CATALOG };

  const hpMax = pj.hpMaxManual || (st ? st.hpMax : 10);
  const hpPct = Math.max(0, Math.min(100, Math.round((100 * pj.hp) / Math.max(1, hpMax))));
  const hpColor = hpPct > 50 ? '#6fa85b' : hpPct > 25 ? '#c97d32' : '#cf5544';

  const pmMax = st ? st.pmMax : 0;
  const pmCurrent = pj.pm !== undefined && pj.pm !== null ? pj.pm : pmMax;
  const pmPct = pmMax > 0 ? Math.max(0, Math.min(100, Math.round((100 * pmCurrent) / pmMax))) : 0;

  const masterChar = pj.isFamilier
    ? allCharacters.find(
        (c) =>
          !c.isFamilier &&
          ((pj.masterId && c.id === pj.masterId) ||
            (pj.masterName && (c.name || '').trim().toLowerCase() === pj.masterName.trim().toLowerCase()))
      )
    : undefined;

  const linkedFamiliers = !pj.isFamilier
    ? allCharacters.length > 0
      ? getLinkedFamiliersForMaster(pj, allCharacters)
      : pj.familiers || []
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-3 sm:p-4 animate-fadeIn">
      <div
        className={`bg-[var(--co-panel)] border-2 rounded-xl w-full max-w-4xl shadow-2xl p-5 space-y-4 max-h-[92vh] overflow-y-auto ${
          pj.isFamilier ? 'border-[#6fa85b]' : 'border-[var(--co-accent)]'
        }`}
      >
        {/* Header avec Identité */}
        <div className="flex items-start justify-between border-b border-[var(--co-border)] pb-3 gap-3">
          <div className="flex items-start gap-3">
            {pj.portrait && (
              <img
                src={pj.portrait}
                alt={pj.name}
                referrerPolicy="no-referrer"
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover border-2 border-[var(--co-accent)]/70 shrink-0 shadow-md"
              />
            )}
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider ${
                    pj.isFamilier
                      ? 'bg-[#172b1b] text-[#86efac] border border-[#3d7a4a]'
                      : pj.isPnj
                      ? 'bg-[#18283a] text-[#7db5ff] border border-[#2b4c6f]'
                      : 'bg-[var(--co-accent-bg)] text-[var(--co-accent-bright)] border border-[var(--co-accent)]/50'
                  }`}
                >
                  {pj.isFamilier
                    ? `${pj.rolePnj === 'Compagnon' ? '🤝' : isPjHp ? '🦉' : isPjCoc ? '🛸' : '🐾'} ${pj.rolePnj || 'Familier'} · ${pj.familierEspece || 'Compagnon'}`
                    : pj.isPnj
                    ? pj.rolePnj || 'PNJ Allié'
                    : isPjHp
                    ? '🪄 Sorcier (PJ)'
                    : 'Personnage Joueur (PJ)'}
                </span>
                <h3 className="font-serif-co text-2xl font-bold text-[var(--co-accent-bright)]">
                  {pj.name}
                </h3>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-[var(--co-sub)] text-[var(--co-text)] border border-[var(--co-border)]">
                  Niveau {pj.level}
                </span>
              </div>
              {pj.isFamilier ? (
                <div className="text-xs text-[#9e907d] mt-1 flex flex-wrap items-center gap-2">
                  <span>
                    Catégorie : <b className="text-[#b8f2c2]">{pj.familierCategorie || 'Compagnon'}</b>
                  </span>
                  {pj.vitesse && (
                    <span>
                      · Vitesse : <b className="text-[#ede3d1]">{pj.vitesse}</b>
                    </span>
                  )}
                  {(pj.taille || pj.poids) && (
                    <span>
                      · {[pj.taille, pj.poids].filter(Boolean).join(' / ')}
                    </span>
                  )}
                </div>
              ) : (
                <p className="text-xs text-[#9e907d] mt-1">
                  <b>{rc.n}</b> · <b>{pr.n}</b> (Dé de Vie d{pr.dv}) {pj.player && <span>• Joueur : {pj.player}</span>}
                </p>
              )}

              {/* Bannière de lien Maître <-> Familier */}
              {pj.isFamilier && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#141f16] border border-[#3d7a4a]/60 text-xs text-[#cbb8a7]">
                    <Link2 className="w-3.5 h-3.5 text-[#86efac]" />
                    <span>Maître lié :</span>
                    <b className="text-[#f3d48d]">{masterChar?.name || pj.masterName || 'Aucun (Disponible)'}</b>
                  </span>
                  {masterChar && onSelectCharacter && (
                    <button
                      type="button"
                      onClick={() => onSelectCharacter(masterChar)}
                      className="px-2.5 py-1 rounded-lg bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-accent)]/60 text-[var(--co-accent-bright)] text-[11px] font-bold cursor-pointer"
                    >
                      Ouvrir la fiche du maître ➔
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onEditCharacter && (
              <button
                type="button"
                onClick={() => onEditCharacter(pj)}
                className="px-2.5 py-1.5 rounded-lg bg-[#1a291e] hover:bg-[#233829] border border-[#6fa85b]/60 text-[#b8f2c2] text-xs font-bold flex items-center gap-1 cursor-pointer"
                title="Modifier cette fiche"
              >
                <Edit3 className="w-3.5 h-3.5" /> Modifier
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-[var(--co-muted)] hover:text-[var(--co-text)] hover:bg-[var(--co-sub)] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Jauges Vitalité & Mana */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* PV */}
          <div className="p-3 bg-[#1e1313] border border-[#4d2828] rounded-xl space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-[#ff9999]">
              <span className="flex items-center gap-1.5">
                <Heart className="w-4 h-4 text-[#cf5544]" /> Points de Vie (PV)
              </span>
              <span className="text-[11px] text-[#9e907d]">Vitalité : {hpPct}%</span>
            </div>
            <div className="relative h-7 bg-[#0c0a08] border border-[#3d2020] rounded-lg overflow-hidden shadow-inner">
              <div
                className="h-full transition-all duration-300 rounded-l-lg"
                style={{
                  width: `${hpPct}%`,
                  background: `linear-gradient(90deg, ${hpColor}cc 0%, ${hpColor} 100%)`,
                }}
              />
              <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                {pj.hp} / {hpMax} PV
              </div>
            </div>
          </div>

          {/* PM */}
          <div className="p-3 bg-[#121929] border border-[#2b3d63] rounded-xl space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-[#99bbff]">
              <span className="flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-[#4a85cf]" /> Points de Mana (PM)
              </span>
              <span className="text-[11px] text-[#9e907d]">Réserve : {pmPct}%</span>
            </div>
            <div className="relative h-7 bg-[#0c0a08] border border-[#1b2b4d] rounded-lg overflow-hidden shadow-inner">
              <div
                className="h-full bg-gradient-to-r from-[#214878] via-[#2d61a0] to-[#5194ea] transition-all duration-300 rounded-l-lg"
                style={{ width: `${pmPct}%` }}
              />
              <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                {pmCurrent} / {pmMax} PM
              </div>
            </div>
          </div>
        </div>

        {/* Scores de Combat Clés */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs">
          <div className="p-2.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-xl">
            <span className="text-[10px] text-[var(--co-muted)] uppercase font-bold block">Défense (DEF)</span>
            <b className="font-serif-co text-xl text-[#6fa85b]">{st ? st.def : 10}</b>
            <span className="text-[10px] text-[var(--co-muted)] block mt-0.5">
              {pj.isFamilier
                ? pj.defManual !== undefined && pj.defManual !== null
                  ? 'Défense naturelle'
                  : 'Agilité'
                : `Armure: ${pj.arm || 'Aucune'}`}
            </span>
          </div>
          <div className="p-2.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-xl">
            <span className="text-[10px] text-[var(--co-muted)] uppercase font-bold block">Initiative</span>
            <b className="font-serif-co text-xl text-[var(--co-accent-bright)]">{st ? st.init : 10}</b>
            <span className="text-[10px] text-[var(--co-muted)] block mt-0.5">DEX + Bonus</span>
          </div>
          <div className="p-2.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-xl">
            <span className="text-[10px] text-[#ff9999] uppercase font-bold block flex items-center justify-center gap-1">
              <Swords className="w-3 h-3" /> Contact
            </span>
            <b className="font-serif-co text-xl text-[#ffa8a8]">
              {st && st.ct >= 0 ? `+${st.ct}` : st ? st.ct : 0}
            </b>
            <span className="text-[10px] text-[var(--co-muted)] block mt-0.5">Niveau + FOR</span>
          </div>
          <div className="p-2.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-xl">
            <span className="text-[10px] text-[#ffcc88] uppercase font-bold block flex items-center justify-center gap-1">
              <Crosshair className="w-3 h-3" /> Distance
            </span>
            <b className="font-serif-co text-xl text-[#ffd299]">
              {st && st.di >= 0 ? `+${st.di}` : st ? st.di : 0}
            </b>
            <span className="text-[10px] text-[var(--co-muted)] block mt-0.5">Niveau + DEX</span>
          </div>
          <div className="p-2.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-xl col-span-2 sm:col-span-1">
            <span className="text-[10px] text-[#cbafff] uppercase font-bold block flex items-center justify-center gap-1">
              <Sparkles className="w-3 h-3" /> Magie
            </span>
            <b className="font-serif-co text-xl text-[#e4d4ff]">
              {st && st.mg !== null ? (st.mg >= 0 ? `+${st.mg}` : st.mg) : '-'}
            </b>
            <span className="text-[10px] text-[var(--co-muted)] block mt-0.5">
              {pr.mag ? `Niveau + ${pr.mag}` : 'Non-magique'}
            </span>
          </div>
        </div>

        {/* Bloc 6 Caractéristiques (FOR, DEX, CON, INT, SAG, CHA) */}
        <div className="bg-[var(--co-sub)] border border-[var(--co-border)] rounded-xl px-3 py-2 space-y-1.5">
          <span className="text-[10px] font-bold text-[var(--co-accent)] uppercase tracking-wider block">
            Caractéristiques &amp; Modificateurs
          </span>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 text-center">
            {CARAC_LIST.map((c) => {
              const baseVal = pj.base?.[c] || 10;
              const racialMod = pj.rb?.[c] || 0;
              const totalVal = baseVal + racialMod;
              const mod = st ? st.m[c] : 0;
              return (
                <div key={c} className="px-2 py-1.5 bg-[var(--co-panel)] border border-[var(--co-border-subtle)] rounded-lg flex flex-col items-center gap-0.5">
                  <span className="text-[10px] text-[var(--co-muted)] uppercase font-bold">{c}</span>
                  <div className="flex items-baseline justify-center gap-1.5">
                    <b className="font-serif-co text-base text-[var(--co-text)]">{totalVal}</b>
                    <span
                      className={`text-xs font-bold font-mono ${
                        mod >= 0 ? 'text-[#6fa85b]' : 'text-[#cf5544]'
                      }`}
                    >
                      {mod >= 0 ? `+${mod}` : mod}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* États Préjudiciables */}
        <div className="bg-[var(--co-sub)] border border-[var(--co-border)] rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-[var(--co-accent)] uppercase tracking-wider">
              États Préjudiciables
            </span>
            <span className="text-[10px] text-[var(--co-muted)]">
              {(pj.etats || []).length} actif(s)
            </span>
          </div>
          <StateBadgeList
            activeStates={pj.etats || []}
            onToggleState={onToggleState}
            allowEdit={!!onToggleState}
          />
        </div>

        {/* Armes & Attaques */}
        <div className="bg-[var(--co-sub)] border border-[var(--co-border)] rounded-xl p-3.5 space-y-2">
          <span className="text-[10px] font-bold text-[var(--co-accent)] uppercase tracking-wider block">
            Armes Équipées &amp; Attaques
          </span>
          {pj.armes && pj.armes.length > 0 ? (
            <div className="space-y-1.5">
              {pj.armes.map((w, i) => (
                <div
                  key={i}
                  className="p-2.5 bg-[var(--co-panel)] border border-[var(--co-border-subtle)] rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <b className="text-[var(--co-accent-bright)]">{w.n}</b>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-[var(--co-elev)] text-[var(--co-text-soft)] border border-[var(--co-border)]">
                      {w.t}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 font-mono">
                    <span className="text-[#ff9999] font-bold">DM : {w.dm}</span>
                    <span className="text-[var(--co-text)]">Crit : {w.crit}</span>
                    <span className="text-[#99bbff]">Portée : {w.por}</span>
                  </div>
                  {w.props && <p className="w-full text-[11px] text-[var(--co-muted)]">{w.props}</p>}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[var(--co-muted)] italic">Aucune arme équipée.</p>
          )}
        </div>

        {/* Capacités Spéciales du Familier & Notes RP */}
        {pj.isFamilier && ((pj.capacitesSpeciales && pj.capacitesSpeciales.length > 0) || pj.persoTraits) && (
          <div className="bg-[#162118] border border-[#3d7a4a]/60 rounded-xl p-3.5 space-y-2.5">
            <span className="text-[10px] font-bold text-[#86efac] uppercase tracking-wider flex items-center gap-1.5">
              <Footprints className="w-3.5 h-3.5" /> Capacités Spéciales &amp; Tempérament du Familier
            </span>
            {pj.capacitesSpeciales && pj.capacitesSpeciales.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {pj.capacitesSpeciales.map((cap, i) => (
                  <div key={i} className="p-2.5 bg-[#111913] border border-[#2d5436] rounded-lg space-y-0.5">
                    <b className="text-xs text-[#b8f2c2] block">{cap.n}</b>
                    <p className="text-[11px] text-[#ede3d1] leading-snug">{cap.t}</p>
                  </div>
                ))}
              </div>
            )}
            {pj.persoTraits && (
              <p className="text-xs text-[#cbb8a7] italic bg-[#111913] p-2.5 rounded-lg border border-[#2b3f2f]">
                « {pj.persoTraits} »
              </p>
            )}
          </div>
        )}

        {/* Familiers liés au Maître (visible sur fiche PJ/PNJ) */}
        {!pj.isFamilier && linkedFamiliers.length > 0 && (
          <div className="bg-[#162118] border border-[#3d7a4a]/60 rounded-xl p-3.5 space-y-2">
            <span className="text-[10px] font-bold text-[#86efac] uppercase tracking-wider block">
              🐾 Familiers &amp; Compagnons Liés ({linkedFamiliers.length})
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {linkedFamiliers.map((fam) => {
                const fStats = calcStats(fam);
                const fHpMax = fam.hpMaxManual || fStats?.hpMax || 10;
                return (
                  <button
                    key={fam.id || fam.name}
                    type="button"
                    onClick={() => onSelectCharacter && onSelectCharacter(fam)}
                    className={`p-2.5 bg-[#111913] border border-[#2d5436] rounded-lg flex items-center justify-between gap-2 text-left ${
                      onSelectCharacter ? 'hover:border-[#6fa85b] cursor-pointer' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {fam.portrait && (
                        <img
                          src={fam.portrait}
                          alt={fam.name}
                          className="w-10 h-10 rounded-lg object-cover border border-[#6fa85b]/60 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <b className="text-xs text-[#b8f2c2] block truncate">{fam.name}</b>
                        <span className="text-[10px] text-[#9ec4a6] block truncate">
                          {fam.familierEspece || 'Familier'} · PV {fam.hp}/{fHpMax} · DEF {fStats?.def ?? fam.defManual ?? 14}
                        </span>
                      </div>
                    </div>
                    {onSelectCharacter && (
                      <span className="text-[10px] font-bold text-[#86efac] shrink-0">Fiche ➔</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Dossier Poudlard / Sorcier (si Monde des Sorciers) */}
        {!pj.isFamilier && pj.wizarding && (
          <div className="bg-[#181228] border border-[#a855f7]/50 rounded-xl p-3.5 space-y-2.5 text-xs">
            <span className="text-[10px] font-bold text-[#d8b4fe] uppercase tracking-wider block">
              🪄 Identité Magique, Baguette &amp; Patronus
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="p-2 bg-[#110c1c] border border-[#3b2a63] rounded-lg">
                <span className="text-[10px] text-[#a799c2] block">Cursus / Statut · Ascendance</span>
                <b className="text-[#f3e8ff]">
                  {pj.wizarding.cursusStatus} {pj.wizarding.professionTitle ? `· ${pj.wizarding.professionTitle}` : ''} · {pj.wizarding.bloodStatus}
                </b>
              </div>
              <div className="p-2 bg-[#110c1c] border border-[#3b2a63] rounded-lg">
                <span className="text-[10px] text-[#a799c2] block">Baguette Magique</span>
                <b className="text-[#f3d48d]">
                  {pj.wizarding.wand.wood} · {pj.wizarding.wand.core} ({pj.wizarding.wand.lengthCm} cm, {pj.wizarding.wand.flexibility})
                </b>
              </div>
              <div className="p-2 bg-[#110c1c] border border-[#3b2a63] rounded-lg">
                <span className="text-[10px] text-[#a799c2] block">Patronus</span>
                <b className="text-[#bae6fd]">
                  {typeof pj.wizarding.patronus === 'string'
                    ? pj.wizarding.patronus
                    : `${pj.wizarding.patronus?.form || 'Aucun'} (${pj.wizarding.patronus?.mastery || 'Inconnu'})`}
                </b>
              </div>
              {pj.wizarding.quidditch && (
                <div className="p-2 bg-[#110c1c] border border-[#3b2a63] rounded-lg">
                  <span className="text-[10px] text-[#a799c2] block">Vol &amp; Quidditch</span>
                  <b className="text-[#ede3d1]">{pj.wizarding.quidditch.role} · {pj.wizarding.quidditch.broom}</b>
                </div>
              )}
            </div>
            {st?.wizardingBonuses && (
              <div className="p-2 bg-[#110c1c] border border-[#7c3aed]/50 rounded-lg space-y-1">
                <span className="text-[10px] font-bold uppercase text-[#d8b4fe] block">
                  ✨ Bonus mécaniques actifs (Baguette + Patronus) :
                </span>
                <div className="flex flex-wrap gap-1.5 text-[10px] font-mono font-bold">
                  {st.wizardingBonuses.bonusAttMag !== 0 && (
                    <span className="px-2 py-0.5 rounded bg-[#2d1a4e] text-[#e9d5ff]">
                      {st.wizardingBonuses.bonusAttMag > 0 ? `+${st.wizardingBonuses.bonusAttMag}` : st.wizardingBonuses.bonusAttMag} Att. Magique
                    </span>
                  )}
                  {st.wizardingBonuses.bonusDmgSort !== 0 && (
                    <span className="px-2 py-0.5 rounded bg-[#3b1c2a] text-[#fecdd3]">
                      +{st.wizardingBonuses.bonusDmgSort} DM Sorts
                    </span>
                  )}
                  {st.wizardingBonuses.bonusPm !== 0 && (
                    <span className="px-2 py-0.5 rounded bg-[#142942] text-[#bae6fd]">
                      +{st.wizardingBonuses.bonusPm} PM max
                    </span>
                  )}
                  {st.wizardingBonuses.bonusPv !== 0 && (
                    <span className="px-2 py-0.5 rounded bg-[#142d21] text-[#86efac]">
                      +{st.wizardingBonuses.bonusPv} PV max
                    </span>
                  )}
                  {st.wizardingBonuses.bonusDef !== 0 && (
                    <span className="px-2 py-0.5 rounded bg-[#142d21] text-[#86efac]">
                      +{st.wizardingBonuses.bonusDef} DEF
                    </span>
                  )}
                  {st.wizardingBonuses.bonusInit !== 0 && (
                    <span className="px-2 py-0.5 rounded bg-[#2d2412] text-[#fde68a]">
                      +{st.wizardingBonuses.bonusInit} Init
                    </span>
                  )}
                  {st.wizardingBonuses.bonusSaveMental !== 0 && (
                    <span className="px-2 py-0.5 rounded bg-[#1f2937] text-[#e0f2fe]">
                      +{st.wizardingBonuses.bonusSaveMental} Rés. Mentale
                    </span>
                  )}
                  {st.wizardingBonuses.bonusSoins !== 0 && (
                    <span className="px-2 py-0.5 rounded bg-[#132a24] text-[#99f6e4]">
                      +{st.wizardingBonuses.bonusSoins} Soins
                    </span>
                  )}
                  {st.wizardingBonuses.unlockedExpectoPatronum && (
                    <span className="px-2 py-0.5 rounded bg-[#0c4a6e]/60 text-[#7dd3fc]">
                      ✨ Expecto Patronum Corporel
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Capacités raciales / d'origine (hors familier) */}
        {!pj.isFamilier && Array.isArray((rc as any).cap) && (rc as any).cap.length > 0 && (
          <div className="bg-[var(--co-sub)] border border-[var(--co-border)] rounded-xl p-3.5 space-y-2">
            <span className="text-[10px] font-bold text-[var(--co-accent)] uppercase tracking-wider block">
              {isPjHp ? `Traits de Maison / École (${(rc as any).n})` : isPjCoc ? `Capacités d’origine (${(rc as any).n})` : `Capacités raciales (${(rc as any).n})`}
            </span>
            {(rc as any).cap.map((k: any, i: number) => (
              <p key={i} className="text-[11px] text-[var(--co-text)]">
                <b>{k.n} :</b> {k.t}
              </p>
            ))}
          </div>
        )}

        {/* Voies & Capacités acquises */}
        {(!pj.isFamilier || (pj.caps && pj.caps.length > 0)) && (
        <div className="bg-[var(--co-sub)] border border-[var(--co-border)] rounded-xl p-3.5 space-y-2">
          <span className="text-[10px] font-bold text-[var(--co-accent)] uppercase tracking-wider block">
            Voies &amp; Rangs de Capacités
          </span>
          {(() => {
            const ways: Record<string, number[]> = {};
            (pj.caps || []).forEach((c) => {
              (ways[c.wayKey] = ways[c.wayKey] || []).push(c.rank);
            });
            return (
              <div className="space-y-1.5">
                <div className="text-[11px] text-[var(--co-text-soft)]">
                  Points de capacité à dépenser : <b className="text-[var(--co-accent-bright)]">{pj.ptsCap || 0}</b>
                  {pj.ptsCapCadeaux ? <span> (dont {pj.ptsCapCadeaux} cadeau(x) RP)</span> : null}
                </div>
                {Object.keys(ways).map((k) => (
                  <div
                    key={k}
                    className="flex items-center justify-between gap-2 text-[11px] bg-[var(--co-panel)] border border-[var(--co-border-subtle)] px-2.5 py-1.5 rounded-lg"
                  >
                    <span className="text-[var(--co-text)]">{allWays[k] ? allWays[k].nom : k}</span>
                    <span className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((r) => (
                        <span
                          key={r}
                          className={`w-3.5 h-3.5 rounded-full border ${
                            ways[k].includes(r) ? 'bg-[var(--co-accent)] border-[var(--co-accent-bright)]' : 'bg-transparent border-[var(--co-border)]'
                          }`}
                        />
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            );
          })()}
          {pj.caps && pj.caps.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {pj.caps.map((c, i) => {
                const way = allWays[c.wayKey];
                const rankObj = way?.r?.[c.rank - 1];
                return (
                  <div
                    key={i}
                    className="p-2.5 bg-[var(--co-panel)] border border-[var(--co-border-subtle)] rounded-lg space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <b className="text-[var(--co-accent)]">{way ? way.nom : c.wayKey}</b>
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-[var(--co-accent-bg)] text-[var(--co-accent-bright)]">
                        Rang {c.rank}
                      </span>
                    </div>
                    {rankObj && (
                      <p className="text-[11px] text-[var(--co-text)]">
                        <b>{rankObj.n} :</b> {rankObj.t}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-[var(--co-muted)] italic">Aucune capacité apprise.</p>
          )}
        </div>
        )}

        {/* Bourse / Budget */}
        {(!pj.isFamilier || ((pj.bourse?.po || 0) + (pj.bourse?.pa || 0) + (pj.bourse?.pc || 0)) > 0) && (
          isPjCoc ? (
            <div className="bg-[#131d26] border border-[#38bdf8]/40 rounded-xl p-3.5 flex items-center justify-between">
              <span className="text-[10px] font-bold text-[#7dd3fc] uppercase tracking-wider flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5" /> Budget &amp; Liquidités (€)
              </span>
              <span className="font-serif-co text-xl font-bold text-[#7dd3fc]">
                💶 {pj.bourse?.po || 0} €
              </span>
            </div>
          ) : isPjHp ? (
            <div className="bg-[#181228] border border-[#a855f7]/50 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-[#d8b4fe] uppercase tracking-wider flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5" /> Bourse Gringotts (1 G = 10 M · 1 M = 10 N)
                </span>
                <span className="text-xs font-mono font-bold text-[#f3d48d] tabular-nums">
                  {formatWizardingBourse(pj.bourse)}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs tabular-nums">
                <div className="p-2 bg-[#110c1c] border border-[#523d24] rounded-lg">
                  <span className="text-[10px] text-[#9e907d] block">🟡 Gallions (G)</span>
                  <b className="font-serif-co text-lg text-[#f3d48d]">{pj.bourse?.po || 0}</b>
                </div>
                <div className="p-2 bg-[#110c1c] border border-[#3b4759] rounded-lg">
                  <span className="text-[10px] text-[#9e907d] block">⚪ Mornilles (M)</span>
                  <b className="font-serif-co text-lg text-[#cbd5e1]">{pj.bourse?.pa || 0}</b>
                </div>
                <div className="p-2 bg-[#110c1c] border border-[#522919] rounded-lg">
                  <span className="text-[10px] text-[#9e907d] block">🟤 Noises (N)</span>
                  <b className="font-serif-co text-lg text-[#f59e0b]">{pj.bourse?.pc || 0}</b>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-[var(--co-sub)] border border-[var(--co-accent)]/50 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-[var(--co-accent)] uppercase tracking-wider flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5" /> Bourse &amp; Trésorerie de l'Aventurier
                </span>
                <span className="text-xs font-mono font-bold text-[var(--co-accent-bright)]">
                  Valeur totale : ≈ {(( ((pj.bourse?.po || 0) * 100) + ((pj.bourse?.pa || 0) * 10) + (pj.bourse?.pc || 0) ) / 100).toFixed(2)} PO
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2 bg-[var(--co-panel)] border border-[var(--co-border)] rounded-lg">
                  <span className="text-[10px] text-[var(--co-muted)] block">🟡 Or (PO)</span>
                  <b className="font-serif-co text-lg text-[#f3d48d]">{pj.bourse?.po || 0}</b>
                </div>
                <div className="p-2 bg-[var(--co-panel)] border border-[#3b4759] rounded-lg">
                  <span className="text-[10px] text-[var(--co-muted)] block">⚪ Argent (PA)</span>
                  <b className="font-serif-co text-lg text-[#cbd5e1]">{pj.bourse?.pa || 0}</b>
                </div>
                <div className="p-2 bg-[var(--co-panel)] border border-[#522919] rounded-lg">
                  <span className="text-[10px] text-[var(--co-muted)] block">🟤 Cuivre (PC)</span>
                  <b className="font-serif-co text-lg text-[#f59e0b]">{pj.bourse?.pc || 0}</b>
                </div>
              </div>
            </div>
          )
        )}

        {/* Inventaire emporté */}
        <div className="bg-[var(--co-sub)] border border-[var(--co-border)] rounded-xl p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-[var(--co-accent)] uppercase tracking-wider flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5" /> Inventaire &amp; Sacoche
            </span>
            <span className="text-[10px] text-[var(--co-muted)]">
              {(pj.inventaire || []).length} objet(s)
            </span>
          </div>
          {pj.inventaire && pj.inventaire.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {pj.inventaire.map((it, i) => (
                <div
                  key={i}
                  className="p-2 bg-[var(--co-panel)] border border-[var(--co-border-subtle)] rounded-lg flex items-center justify-between gap-2"
                >
                  <div>
                    <b className="text-[var(--co-text)] block">{it.n}</b>
                    {it.desc && <p className="text-[11px] text-[var(--co-muted)] line-clamp-1">{it.desc}</p>}
                  </div>
                  <span className="text-xs font-mono font-bold text-[var(--co-accent-bright)] px-2 py-0.5 rounded bg-[var(--co-sub)] border border-[var(--co-border)] shrink-0">
                    ×{it.q || 1}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[var(--co-muted)] italic">Sacoche vide.</p>
          )}
        </div>

        <div className="flex justify-end pt-2 border-t border-[var(--co-border-subtle)]">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-[var(--co-accent)] hover:brightness-110 text-[var(--co-accent-fg)] font-bold text-xs rounded-lg shadow-md cursor-pointer"
          >
            Fermer la Fiche
          </button>
        </div>
      </div>
    </div>
  );
};
