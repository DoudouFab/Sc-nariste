/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  UserPlus,
  Sparkles,
  Shield,
  Swords,
  Plus,
  Trash2,
  Info,
  Unlock,
  Check,
  Package,
  BookOpen,
} from 'lucide-react';
import { CaracName, Character, Combatant, InventoryItem, WeaponItem } from '../../types/chroniques';
import {
  ARMURES_CATALOG,
  CARAC_LIST,
  getMod,
} from '../../data/coDatabase';
import {
  COC_ARMURES_CATALOG,
  COC_PNJ_PRESETS,
  CocPnjPreset,
} from '../../data/cocDatabase';
import {
  HP_ARMURES_CATALOG,
  HP_PNJ_PRESETS,
  HpPnjPreset,
} from '../../data/hpDatabase';
import {
  RACIAL_ARMOR_NOTES,
  getArmorRestrictionForProfil,
  getStartingPackageForProfil,
} from '../../data/startingGearData';
import {
  PNJ_PRESETS,
  PNJ_PRESET_CATEGORIES,
  PnjPresetCategorie,
  createPnjFromPreset,
} from '../../data/pnjPresetsCatalog';
import { buildCharacterPortraitDataUrl } from '../../utils/fantasyPortraitGenerator';
import { useToast } from '../common/ToastContext';
import { PortraitPicker } from '../common/PortraitPicker';
import { DetailItem, DetailModal } from '../DetailModal';
import { resolveActionRule } from '../../data/actionRules';
import { useGameSystem } from '../../context/GameSystemContext';

interface PnjCreatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (pnjChar: Character | null, combatant: Combatant | null) => void;
}

const DEFAULT_CARACS: Record<CaracName, number> = {
  FOR: 14,
  DEX: 12,
  CON: 13,
  INT: 11,
  SAG: 11,
  CHA: 10,
};

const PNJ_STAT_PRESETS: { label: string; stats: Record<CaracName, number> }[] = [
  { label: '⚔️ Guerrier / Contact', stats: { FOR: 16, DEX: 12, CON: 14, INT: 10, SAG: 10, CHA: 10 } },
  { label: '🏹 Agile / Rôdeur', stats: { FOR: 11, DEX: 16, CON: 13, INT: 11, SAG: 12, CHA: 10 } },
  { label: '🔮 Mage / Arcanes', stats: { FOR: 9, DEX: 12, CON: 11, INT: 16, SAG: 13, CHA: 11 } },
  { label: '✨ Prêtre / Druide', stats: { FOR: 12, DEX: 11, CON: 13, INT: 10, SAG: 16, CHA: 11 } },
  { label: '🎭 Barde / Social', stats: { FOR: 10, DEX: 14, CON: 11, INT: 12, SAG: 10, CHA: 16 } },
  { label: '⚖️ Équilibré', stats: { FOR: 13, DEX: 13, CON: 13, INT: 11, SAG: 11, CHA: 11 } },
];

function parseDefBonusFromLabel(label: string): number {
  if (!label) return 0;
  const plusMatch = label.match(/\+(\d+)\s*DEF/i);
  if (plusMatch) return parseInt(plusMatch[1], 10) || 0;
  const catalogMatch = [...ARMURES_CATALOG, ...COC_ARMURES_CATALOG, ...HP_ARMURES_CATALOG].find(
    (a) => a.n.toLowerCase() === label.replace(/\s*\(.*?\)/g, '').trim().toLowerCase()
  );
  if (catalogMatch?.def) return catalogMatch.def;
  const lower = label.toLowerCase();
  if (lower.includes('plaque complète') || lower.includes('harnois')) return 8;
  if (lower.includes('demi-plaque')) return 5;
  if (lower.includes('plaque')) return 6;
  if (lower.includes('maille') || lower.includes('kevlar')) return 4;
  if (lower.includes('balistique')) return 3;
  if (lower.includes('cuir renforcé') || lower.includes('gilet pare-balles')) return 2;
  if (lower.includes('veste en cuir')) return 1;
  if (lower.includes('cuir')) return 2;
  if (lower.includes('grand bouclier') || lower.includes('écu')) return 2;
  if (lower.includes('targe') || lower.includes('rondache') || lower.includes('bouclier')) return 1;
  return 0;
}

export const PnjCreatorModal: React.FC<PnjCreatorModalProps> = ({
  isOpen,
  onClose,
  onSave,
}) => {
  const { warning, info } = useToast();
  const { gameSystem, isCoc, isHp, db } = useGameSystem();
  const [portrait, setPortrait] = useState<string | undefined>(undefined);
  const [name, setName] = useState('');
  const [role, setRole] = useState<
    'Allié du groupe' | 'Mercenaire' | 'Guide' | "Garde d'Élite" | 'PNJ Notif' | 'Ennemi'
  >('Allié du groupe');
  const [race, setRace] = useState('humain');
  const [profil, setProfil] = useState('guerrier');
  const [level, setLevel] = useState(2);
  const [caracs, setCaracs] = useState<Record<CaracName, number>>({ ...DEFAULT_CARACS });
  const [hp, setHp] = useState(20);
  const [def, setDef] = useState(17);
  const [pmMax, setPmMax] = useState(0);

  // Équipement synchronisé avec le profil
  const [armes, setArmes] = useState<WeaponItem[]>([]);
  const [arm, setArm] = useState('');
  const [bou, setBou] = useState('');
  const [inventaire, setInventaire] = useState<InventoryItem[]>([]);
  const [weaponCatalogPick, setWeaponCatalogPick] = useState('');

  // Voies & Rangs du profil (0 blocage : tout rang R1..R5 sélectionnable librement)
  const [selectedCaps, setSelectedCaps] = useState<{ wayKey: string; rank: number }[]>([]);
  const [detailItem, setDetailItem] = useState<DetailItem | null>(null);

  const [pnjPresetCat, setPnjPresetCat] = useState<'all' | PnjPresetCategorie>('all');
  const [selectedPresetId, setSelectedPresetId] = useState<string>('');

  const [notes, setNotes] = useState("Allié fidèle recruté en jeu. Obéit aux directives du groupe.");
  const [addToGroup, setAddToGroup] = useState(true);
  const [addToCombat, setAddToCombat] = useState(true);

  const currentRace = useMemo(() => db.races.find((r) => r.id === race) || db.races[0], [db.races, race]);
  const currentProfil = useMemo(() => db.profils.find((p) => p.id === profil) || db.profils[0], [db.profils, profil]);
  const rb = useMemo(() => currentRace.b || {}, [currentRace]);

  const armorRule = getArmorRestrictionForProfil(profil, gameSystem);
  const racialArmorNote = isCoc || isHp ? undefined : RACIAL_ARMOR_NOTES[race];

  const profileWays = useMemo(
    () =>
      Object.entries(db.voies).filter(
        ([, v]) =>
          v.profil === profil ||
          (Array.isArray(v.allowedProfils) && v.allowedProfils.includes(profil)) ||
          v.profil === `race:${race}`
      ),
    [db.voies, profil, race]
  );

  const armorCatalogList = useMemo(
    () => db.armures.filter((a) => !a.t?.toLowerCase().includes('bouclier')),
    [db.armures]
  );
  const shieldCatalogList = useMemo(
    () => db.armures.filter((a) => a.t?.toLowerCase().includes('bouclier')),
    [db.armures]
  );

  const computeStats = (
    profId: string,
    raceId: string,
    lvl: number,
    baseStats: Record<CaracName, number>,
    armorLabel: string,
    shieldLabel: string
  ) => {
    const pr = db.profils.find((p) => p.id === profId) || db.profils[0];
    const rc = db.races.find((r) => r.id === raceId) || db.races[0];
    const raceB = rc.b || {};
    const dv = pr.dv || 8;
    const modCon = getMod((baseStats.CON || 10) + (raceB.CON || 0));
    const modDex = getMod((baseStats.DEX || 10) + (raceB.DEX || 0));
    const modSag = getMod((baseStats.SAG || 10) + (raceB.SAG || 0));

    const baseHp = Math.max(1, dv + modCon);
    const avgGain = Math.max(1, Math.floor(dv / 2) + 1 + modCon);
    const nextHp = Math.max(1, baseHp + Math.max(0, lvl - 1) * avgGain);

    const armBonus = parseDefBonusFromLabel(armorLabel);
    const bouBonus = parseDefBonusFromLabel(shieldLabel);
    const moineBonus = profId === 'moine' && !armorLabel ? Math.max(0, modSag) : 0;
    const nextDef = 10 + modDex + armBonus + bouBonus + moineBonus;

    let nextPm = 0;
    if (pr.mag) {
      const magCarac = pr.mag as CaracName;
      const modMag = getMod((baseStats[magCarac] || 10) + (raceB[magCarac] || 0));
      nextPm = isHp
        ? Math.max(6, 4 + lvl * 3 + Math.max(0, modMag) * 2)
        : Math.max(0, lvl + Math.max(0, modMag));
    }
    return { nextHp, nextDef, nextPm };
  };

  const applyProfileDefaults = (
    nextProfil: string,
    nextRace: string,
    nextLevel: number,
    nextCaracs: Record<CaracName, number>
  ) => {
    const pkg = getStartingPackageForProfil(nextProfil, gameSystem);
    const clonedArmes = pkg.armes.map((w) => ({ ...w }));
    const clonedInv = pkg.inventaire.map((it) => ({ ...it }));
    setArmes(clonedArmes);
    setArm(pkg.arm || '');
    setBou(pkg.bou || '');
    setInventaire(clonedInv);

    const { nextHp, nextDef, nextPm } = computeStats(
      nextProfil,
      nextRace,
      nextLevel,
      nextCaracs,
      pkg.arm || '',
      pkg.bou || ''
    );
    setHp(nextHp);
    setDef(nextDef);
    setPmMax(nextPm);
  };

  // Réinitialiser proprement à l'ouverture ou changement de système
  useEffect(() => {
    if (!isOpen) return;
    const initRace = isHp ? 'gryffondor' : isCoc ? 'urbain' : 'humain';
    const initProfil = isHp ? 'auror' : isCoc ? 'detective' : 'guerrier';
    setPnjPresetCat('all');
    setSelectedPresetId('');
    setPortrait(undefined);
    setName('');
    setRole('Allié du groupe');
    setRace(initRace);
    setProfil(initProfil);
    setLevel(2);
    const initCaracs = { ...DEFAULT_CARACS };
    setCaracs(initCaracs);
    setSelectedCaps([]);
    setWeaponCatalogPick('');
    setNotes(
      isHp
        ? "Sorcier allié ou membre du personnel recruté pour l'aventure."
        : isCoc
        ? "Contact fiable ou équipier contemporain recruté en mission."
        : "Allié fidèle recruté en jeu. Obéit aux directives du groupe."
    );
    setAddToGroup(true);
    setAddToCombat(true);
    applyProfileDefaults(initProfil, initRace, 2, initCaracs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, gameSystem]);

  if (!isOpen) return null;

  const handleSelectProfil = (nextProfil: string) => {
    setProfil(nextProfil);
    // Garder uniquement les capacités compatibles avec le nouveau profil (ou race)
    setSelectedCaps((prev) =>
      prev.filter((c) => {
        const w = db.voies[c.wayKey];
        return (
          w &&
          (w.profil === nextProfil ||
            (Array.isArray(w.allowedProfils) && w.allowedProfils.includes(nextProfil)) ||
            w.profil === `race:${race}`)
        );
      })
    );
    applyProfileDefaults(nextProfil, race, level, caracs);
  };

  const handleSelectRace = (nextRace: string) => {
    setRace(nextRace);
    const { nextHp, nextDef, nextPm } = computeStats(profil, nextRace, level, caracs, arm, bou);
    setHp(nextHp);
    setDef(nextDef);
    setPmMax(nextPm);
  };

  const handleLevelChange = (nextLevel: number) => {
    const safeLvl = Math.max(1, Math.min(20, nextLevel || 1));
    setLevel(safeLvl);
    const { nextHp, nextDef, nextPm } = computeStats(profil, race, safeLvl, caracs, arm, bou);
    setHp(nextHp);
    setDef(nextDef);
    setPmMax(nextPm);
  };

  const handleCaracChange = (c: CaracName, val: number) => {
    const updated = { ...caracs, [c]: Math.max(3, Math.min(24, val || 10)) };
    setCaracs(updated);
    const { nextHp, nextDef, nextPm } = computeStats(profil, race, level, updated, arm, bou);
    setHp(nextHp);
    setDef(nextDef);
    setPmMax(nextPm);
  };

  const handleApplyPreset = (presetStats: Record<CaracName, number>) => {
    const updated = { ...presetStats };
    setCaracs(updated);
    const { nextHp, nextDef, nextPm } = computeStats(profil, race, level, updated, arm, bou);
    setHp(nextHp);
    setDef(nextDef);
    setPmMax(nextPm);
  };

  const handleArmorChange = (nextArm: string) => {
    setArm(nextArm);
    const { nextHp, nextDef, nextPm } = computeStats(profil, race, level, caracs, nextArm, bou);
    setHp(nextHp);
    setDef(nextDef);
    setPmMax(nextPm);
  };

  const handleShieldChange = (nextBou: string) => {
    setBou(nextBou);
    const { nextHp, nextDef, nextPm } = computeStats(profil, race, level, caracs, arm, nextBou);
    setHp(nextHp);
    setDef(nextDef);
    setPmMax(nextPm);
  };

  const handleAutoRecalc = () => {
    const { nextHp, nextDef, nextPm } = computeStats(profil, race, level, caracs, arm, bou);
    setHp(nextHp);
    setDef(nextDef);
    setPmMax(nextPm);
    info('PV, DEF et PM recalculés selon la race, le profil et les protections équipées.');
  };

  const handleAddWeaponFromCatalog = (weaponName: string) => {
    if (!weaponName) return;
    const found = db.armes.find((a) => a.n === weaponName);
    if (!found) return;
    setArmes((prev) => [
      ...prev,
      {
        n: found.n,
        t: found.t || 'Contact',
        dm: found.dm || '1d6',
        crit: found.crit || '20',
        por: found.por || 'Contact',
        props: found.props || found.desc || '',
      },
    ]);
    setWeaponCatalogPick('');
  };

  const handleAddCustomWeapon = () => {
    setArmes((prev) => [
      ...prev,
      {
        n: 'Nouvelle arme',
        t: 'Contact',
        dm: '1d6',
        crit: '20',
        por: 'Contact',
      },
    ]);
  };

  // ZÉRO blocage sur les rangs : le MJ peut cliquer directement sur R4 sans avoir R1, R2 ou R3 !
  const toggleWayRank = (wayKey: string, rankNum: number) => {
    setSelectedCaps((prev) => {
      const exists = prev.some((c) => c.wayKey === wayKey && c.rank === rankNum);
      if (exists) {
        return prev.filter((c) => !(c.wayKey === wayKey && c.rank === rankNum));
      }
      return [...prev, { wayKey, rank: rankNum }].sort(
        (a, b) => a.wayKey.localeCompare(b.wayKey) || a.rank - b.rank
      );
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      warning('Veuillez entrer un nom pour le PNJ.');
      return;
    }

    const id = `pnj_${Date.now()}`;
    const trimmedName = name.trim();
    const validArmes = armes.filter((w) => w.n.trim().length > 0);
    const mainWeaponSummary =
      validArmes.length > 0
        ? validArmes.map((w) => `${w.n} (${w.dm})`).join(', ')
        : 'Mains nues (1d4)';

    let pnjCharacter: Character | null = null;
    let pnjCombatant: Combatant | null = null;

    if (addToGroup) {
      pnjCharacter = {
        id,
        system: gameSystem,
        name: trimmedName,
        player: `PNJ · ${role}`,
        race,
        profil,
        level,
        base: { ...caracs },
        rb: { ...rb },
        hpBase: hp,
        hpMaxAuto: hp,
        hpMaxManual: hp,
        hp,
        pmMaxManual: pmMax,
        pm: pmMax,
        ptsCap: 0,
        ptsCapCadeaux: 0,
        bourse: isHp ? { po: 15, pa: 5, pc: 0 } : isCoc ? { po: 250, pa: 0, pc: 0 } : { po: 0, pa: 10, pc: 0 },
        caps: [...selectedCaps],
        armes: validArmes,
        inventaire: inventaire.length > 0 ? [...inventaire] : [{ n: isHp ? 'Baguette de secours' : isCoc ? 'Smartphone crypté' : 'Sacoche de voyage', q: 1, desc: 'Matériel standard' }],
        customSorts: [],
        arm: arm.trim(),
        bou: bou.trim(),
        bonus: { pv: 0, def: 0, init: 0 },
        persoTraits: `${role} — ${notes}`,
        etats: [],
        isPnj: true,
        rolePnj: role,
        ...(portrait ? { portrait } : {}),
      };
    }

    if (addToCombat) {
      const totalDex = (caracs.DEX || 10) + (rb.DEX || 0);
      pnjCombatant = {
        id: `c_${id}`,
        n: `${trimmedName} (${role})`,
        isPj: addToGroup,
        isPnj: true,
        hp,
        hpMax: hp,
        def,
        baseInit: totalDex,
        init: totalDex,
        notes: `${mainWeaponSummary} • ${[arm, bou].filter(Boolean).join(' + ') || 'Sans armure'} (DEF ${def}) • ${notes}`,
        ...(addToGroup ? { pjRefId: id } : {}),
        etats: [],
      };
    }

    onSave(pnjCharacter, pnjCombatant);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-2 sm:p-4 animate-fadeIn">
      <div className="bg-[var(--co-panel)] border border-[var(--co-accent)] rounded-2xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[94vh] overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[var(--co-border)] bg-gradient-to-r from-[var(--co-grad-from)] via-[var(--co-sub)] to-[var(--co-panel)] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--co-accent-bg)] border border-[var(--co-accent)]/40 flex items-center justify-center">
              <UserPlus className="w-5 h-5 text-[var(--co-accent-bright)]" />
            </div>
            <div>
              <h3 className="font-serif-co text-lg font-bold text-[var(--co-accent-bright)]">
                Créateur de PNJ Complet (Profil, Équipement &amp; Voies Libres)
              </h3>
              <p className="text-xs text-[var(--co-muted)]">
                Équipement et armes synchronisés au profil · Rangs des voies du profil sélectionnables sans prérequis
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded text-[var(--co-muted)] hover:text-[var(--co-text)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs">
          {/* Base de Données PNJ Pré-tirés */}
          {isHp ? (
            <div className="bg-[#161026] border border-[#a855f7]/45 rounded-xl p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#d8b4fe] flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" /> PNJ Pré-tirés Monde des Sorciers ({HP_PNJ_PRESETS.length})
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-1">
                {HP_PNJ_PRESETS.map((hpPreset: HpPnjPreset) => {
                  const origLabel = db.races.find((r) => r.id === hpPreset.race)?.n || hpPreset.race;
                  const profLabel = db.profils.find((p) => p.id === hpPreset.profil)?.n || hpPreset.profil;
                  const buildHpFromPreset = (): { pnjChar: Character; combatant: Combatant } => {
                    const pid = `hp_pnj_${Date.now()}`;
                    const pnjChar: Character = {
                      id: pid,
                      system: 'hp',
                      name: hpPreset.name,
                      player: `PNJ · ${hpPreset.rolePnj}`,
                      race: hpPreset.race,
                      profil: hpPreset.profil,
                      level: hpPreset.level,
                      base: { ...hpPreset.base },
                      rb: {},
                      hpBase: hpPreset.hp,
                      hpMaxAuto: hpPreset.hp,
                      hpMaxManual: hpPreset.hp,
                      hp: hpPreset.hp,
                      pm: Math.max(8, 4 + hpPreset.level * 3 + Math.max(0, getMod(hpPreset.base.INT), getMod(hpPreset.base.SAG), getMod(hpPreset.base.CHA)) * 2),
                      pmMaxManual: Math.max(8, 4 + hpPreset.level * 3 + Math.max(0, getMod(hpPreset.base.INT), getMod(hpPreset.base.SAG), getMod(hpPreset.base.CHA)) * 2),
                      ptsCap: 0,
                      bourse: { po: 25, pa: 8, pc: 0 },
                      caps: [],
                      armes: hpPreset.armes.map((w) => ({ ...w })),
                      inventaire: getStartingPackageForProfil(hpPreset.profil, 'hp').inventaire.map((it) => ({ ...it })),
                      customSorts: [],
                      arm: 'Cape de Sorcier Enchantée',
                      bou: '',
                      bonus: { pv: 0, def: 0, init: 0 },
                      persoTraits: `${hpPreset.rolePnj} — ${hpPreset.notes}`,
                      etats: [],
                      isPnj: true,
                      rolePnj: hpPreset.categorie === 'Mages Noirs & Rivaux' ? 'Ennemi' : 'Allié du groupe',
                    };
                    const combatant: Combatant = {
                      id: `c_${pid}`,
                      n: `${hpPreset.name} (${hpPreset.rolePnj})`,
                      isPj: true,
                      isPnj: true,
                      hp: hpPreset.hp,
                      hpMax: hpPreset.hp,
                      def: hpPreset.def,
                      baseInit: hpPreset.base.DEX,
                      init: hpPreset.base.DEX,
                      notes: hpPreset.notes,
                      pjRefId: pid,
                      etats: [],
                    };
                    return { pnjChar, combatant };
                  };
                  return (
                    <div
                      key={hpPreset.id}
                      onClick={() => {
                        setSelectedPresetId(hpPreset.id);
                        setName(hpPreset.name);
                        setRole(hpPreset.categorie === 'Mages Noirs & Rivaux' ? 'Ennemi' : 'Allié du groupe');
                        setRace(hpPreset.race);
                        setProfil(hpPreset.profil);
                        setLevel(hpPreset.level);
                        setCaracs({ ...hpPreset.base });
                        setHp(hpPreset.hp);
                        setDef(hpPreset.def);
                        setPmMax(Math.max(8, 4 + hpPreset.level * 3 + Math.max(0, getMod(hpPreset.base.INT), getMod(hpPreset.base.SAG), getMod(hpPreset.base.CHA)) * 2));
                        setArmes(hpPreset.armes.map((w) => ({ ...w })));
                        setNotes(hpPreset.notes);
                      }}
                      className={`p-2.5 rounded-lg border cursor-pointer transition-all flex items-center justify-between gap-2 ${
                        selectedPresetId === hpPreset.id
                          ? 'bg-[#2a1a46] border-[#c084fc]'
                          : 'bg-[#1c1330] border-[#4c2f7a] hover:border-[#c084fc]/70'
                      }`}
                    >
                      <div className="min-w-0">
                        <b className="text-[11px] text-[#f3e8ff] block truncate">{hpPreset.name}</b>
                        <span className="text-[10px] text-[#c4b5fd] block truncate">
                          {hpPreset.rolePnj} · {origLabel} · {profLabel}
                        </span>
                        <span className="text-[9px] text-[#a78bfa]">
                          Niv {hpPreset.level} · {hpPreset.hp} PV / DEF {hpPreset.def}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          const created = buildHpFromPreset();
                          onSave(created.pnjChar, created.combatant);
                          onClose();
                        }}
                        className="px-2 py-1 rounded bg-[#581c87] hover:bg-[#7e22ce] text-[#f3e8ff] text-[10px] font-bold shrink-0 cursor-pointer"
                      >
                        + Direct
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : isCoc ? (
            <div className="bg-[#12161d] border border-[#38bdf8]/40 rounded-xl p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#7dd3fc] flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" /> PNJ Pré-tirés Contemporains ({COC_PNJ_PRESETS.length})
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {COC_PNJ_PRESETS.map((cp: CocPnjPreset) => {
                  const origLabel = db.races.find((r) => r.id === cp.origine)?.n || cp.origine;
                  const profLabel = db.profils.find((p) => p.id === cp.profil)?.n || cp.profil;
                  const buildCocFromPreset = (): { pnjChar: Character; combatant: Combatant } => {
                    const pid = `coc_pnj_${Date.now()}`;
                    const pnjChar: Character = {
                      id: pid,
                      system: 'coc',
                      name: cp.name,
                      player: `PNJ · ${cp.role}`,
                      race: cp.origine,
                      profil: cp.profil,
                      level: cp.level,
                      base: { ...cp.caracs },
                      rb: {},
                      hpBase: cp.hp,
                      hpMaxAuto: cp.hp,
                      hpMaxManual: cp.hp,
                      hp: cp.hp,
                      pm: 0,
                      ptsCap: 0,
                      bourse: { po: 300, pa: 0, pc: 0 },
                      caps: [],
                      armes: cp.armes.map((w) => ({ ...w })),
                      inventaire: getStartingPackageForProfil(cp.profil, 'coc').inventaire.map((it) => ({ ...it })),
                      customSorts: [],
                      arm: cp.def >= 16 ? 'Gilet tactique Kevlar' : 'Gilet pare-balles léger',
                      bou: '',
                      bonus: { pv: 0, def: 0, init: 0 },
                      persoTraits: `${cp.role} — ${cp.notes}`,
                      etats: [],
                      isPnj: true,
                      rolePnj: 'Allié du groupe',
                    };
                    const combatant: Combatant = {
                      id: `c_${pid}`,
                      n: `${cp.name} (${cp.role})`,
                      isPj: true,
                      isPnj: true,
                      hp: cp.hp,
                      hpMax: cp.hp,
                      def: cp.def,
                      baseInit: cp.caracs.DEX,
                      init: cp.caracs.DEX,
                      notes: cp.notes,
                      pjRefId: pid,
                      etats: [],
                    };
                    return { pnjChar, combatant };
                  };
                  return (
                    <div
                      key={cp.id}
                      onClick={() => {
                        setSelectedPresetId(cp.id);
                        setName(cp.name);
                        setRole('Allié du groupe');
                        setRace(cp.origine);
                        setProfil(cp.profil);
                        setLevel(cp.level);
                        setCaracs({ ...cp.caracs });
                        setHp(cp.hp);
                        setDef(cp.def);
                        setArmes(cp.armes.map((w) => ({ ...w })));
                        setNotes(cp.notes);
                      }}
                      className={`p-2.5 rounded-lg border cursor-pointer transition-all flex items-center justify-between gap-2 ${
                        selectedPresetId === cp.id
                          ? 'bg-[#1a293d] border-[#38bdf8]'
                          : 'bg-[#161c24] border-[#2b3b4e] hover:border-[#38bdf8]/60'
                      }`}
                    >
                      <div className="min-w-0">
                        <b className="text-[11px] text-[#e2efff] block truncate">{cp.name}</b>
                        <span className="text-[10px] text-[#9eb4cc] block truncate">{cp.role} · {origLabel} · {profLabel}</span>
                        <span className="text-[9px] text-[#7c94b0]">Niv {cp.level} · {cp.hp} PV / DEF {cp.def}</span>
                      </div>
                      <button
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          const created = buildCocFromPreset();
                          onSave(created.pnjChar, created.combatant);
                          onClose();
                        }}
                        className="px-2 py-1 rounded bg-[#163a54] hover:bg-[#1f5175] text-[#bae6fd] text-[10px] font-bold shrink-0 cursor-pointer"
                      >
                        + Direct
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
          <div className="bg-[#12161d] border border-[#364d68] rounded-xl p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#93c5fd] flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" /> Base de Données · PNJ Pré-tirés ({PNJ_PRESETS.length})
              </span>
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPnjPresetCat('all')}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                    pnjPresetCat === 'all'
                      ? 'bg-[#60a5fa] text-black'
                      : 'bg-[#1b2430] text-[#a5bedb] hover:text-white'
                  }`}
                >
                  Tous ({PNJ_PRESETS.length})
                </button>
                {PNJ_PRESET_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPnjPresetCat(cat)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                      pnjPresetCat === cat
                        ? 'bg-[#60a5fa] text-black'
                        : 'bg-[#1b2430] text-[#a5bedb] hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
              {PNJ_PRESETS.filter((p) => pnjPresetCat === 'all' || p.categorie === pnjPresetCat).map((preset) => {
                const isSelected = selectedPresetId === preset.id;
                const fullName = preset.titre ? `${preset.name}, ${preset.titre}` : preset.name;
                const raceLabel = db.races.find((r) => r.id === preset.race)?.n || preset.race;
                const profLabel = db.profils.find((pr) => pr.id === preset.profil)?.n || preset.profil;
                const thumb = buildCharacterPortraitDataUrl(
                  { name: fullName, race: preset.race, profil: preset.profil, persoTraits: preset.notes },
                  0
                );
                return (
                  <div
                    key={preset.id}
                    onClick={() => {
                      setSelectedPresetId(preset.id);
                      setName(fullName);
                      setRole(preset.role);
                      setRace(preset.race);
                      setProfil(preset.profil);
                      setLevel(preset.level);
                      setCaracs({ ...preset.base });
                      setHp(preset.hp);
                      setDef(preset.def);
                      setPmMax(preset.pmMax);
                      setArm(preset.arm);
                      setBou(preset.bou);
                      setArmes(preset.armes.map((w) => ({ ...w })));
                      setInventaire(preset.inventaire.map((it) => ({ ...it })));
                      setSelectedCaps(preset.caps.map((c) => ({ ...c })));
                      setNotes(preset.notes);
                      setAddToGroup(true);
                      setAddToCombat(
                        preset.role === 'Ennemi' ||
                          preset.role === 'Mercenaire' ||
                          preset.role === "Garde d'Élite"
                      );
                      setPortrait(thumb);
                    }}
                    className={`p-2 rounded-lg border cursor-pointer transition-all flex items-center gap-2 ${
                      isSelected
                        ? 'bg-[#1a293d] border-[#60a5fa] shadow-sm'
                        : 'bg-[#161c24] border-[#2b3b4e] hover:border-[#4d7ca8]'
                    }`}
                  >
                    <img
                      src={thumb}
                      alt={preset.name}
                      className="w-10 h-10 rounded-lg object-cover border border-[#364d68] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <b className="text-[11px] text-[#e2efff] truncate">{preset.name}</b>
                        <span className="text-[9px] font-mono text-[#93c5fd] shrink-0">
                          Niv {preset.level}
                        </span>
                      </div>
                      <div className="text-[10px] text-[#9eb4cc] truncate">{preset.titre}</div>
                      <div className="flex items-center justify-between gap-1 mt-0.5">
                        <span className="text-[9px] text-[#7c94b0] truncate">
                          {raceLabel} · {profLabel} · {preset.hp} PV / DEF {preset.def}
                        </span>
                        <button
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            const created = createPnjFromPreset(preset, {
                              addToGroup: true,
                              addToCombat:
                                preset.role === 'Ennemi' ||
                                preset.role === 'Mercenaire' ||
                                preset.role === "Garde d'Élite",
                            });
                            onSave(created.pnjChar, created.combatant);
                            onClose();
                          }}
                          className="px-1.5 py-0.5 rounded bg-[#223d5e] hover:bg-[#2d5280] text-[#cce3ff] text-[9px] font-bold shrink-0 cursor-pointer"
                          title="Créer et intégrer directement ce PNJ pré-tiré"
                        >
                          + Direct
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          )}

          {/* 1. Identité, Rôle, Race, Profil, Niveau */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold uppercase text-[var(--co-muted)] block mb-1">
                Nom du PNJ / Titre *
              </label>
              <input
                type="text"
                placeholder="Ex: Frère Aldren, Varn le Protecteur..."
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3 py-2 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-[var(--co-text)] text-xs focus:border-[var(--co-accent)] outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase text-[var(--co-muted)] block mb-1">
                Rôle dans l&apos;équipe
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as any)}
                className="w-full px-3 py-2 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-[var(--co-text)] text-xs focus:border-[var(--co-accent)] outline-none"
              >
                <option value="Allié du groupe">Allié du groupe</option>
                <option value="Mercenaire">Mercenaire (contrat)</option>
                <option value="Guide">Guide / Pisteur</option>
                <option value="Garde d'Élite">Garde d&apos;Élite</option>
                <option value="PNJ Notif">PNJ à escorter</option>
                <option value="Ennemi">Antagoniste</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase text-[var(--co-muted)] block mb-1">
                Niveau
              </label>
              <input
                type="number"
                min="1"
                max="20"
                value={level}
                onChange={(e) => handleLevelChange(parseInt(e.target.value, 10))}
                className="w-full px-3 py-2 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-[var(--co-accent-bright)] text-xs focus:border-[var(--co-accent)] outline-none text-center font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 bg-[var(--co-inset)] border border-[var(--co-border)] rounded-xl space-y-1.5">
              <label className="text-[11px] font-bold uppercase text-[var(--co-accent)] block">
                {isHp ? 'Maison / École' : isCoc ? 'Origine / Milieu' : 'Race'}
              </label>
              <select
                value={race}
                onChange={(e) => handleSelectRace(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-[var(--co-text)] text-xs focus:border-[var(--co-accent)] outline-none capitalize"
              >
                {db.races.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.n} {r.t ? `(${r.t})` : ''}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-[var(--co-muted)] leading-snug">
                <b className="text-[#8ed476]">{currentRace.t || 'Équilibré'}</b>
                {racialArmorNote ? ` · ${racialArmorNote}` : ''}
              </p>
            </div>

            <div className="p-3 bg-[var(--co-inset)] border border-[var(--co-border)] rounded-xl space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold uppercase text-[var(--co-accent)]">
                  Profil (Armes, Armures &amp; Voies liées)
                </label>
                <span className="text-[10px] font-mono text-[#9bb8ff]">
                  d{currentProfil.dv} {currentProfil.mag ? `· Magie ${currentProfil.mag}` : ''}
                </span>
              </div>
              <select
                value={profil}
                onChange={(e) => handleSelectProfil(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-[var(--co-text)] text-xs focus:border-[var(--co-accent)] outline-none capitalize"
              >
                {db.profils.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.n} (d{p.dv}{p.mag ? `, ${p.mag}` : ''})
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-[var(--co-text-soft)] leading-snug">
                🛡️ <b>Autorisé :</b> {armorRule.allowedArmors} · {armorRule.allowedShields}
              </p>
            </div>
          </div>

          {/* 2. Caractéristiques (Base + Bonus racial = Total & Modificateur) */}
          <div className="p-3.5 bg-[var(--co-deep)] border border-[var(--co-border)] rounded-xl space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase text-[var(--co-accent)]">
                Caractéristiques (Score de base + Bonus racial = Total)
              </span>
              <div className="flex flex-wrap items-center gap-1">
                {PNJ_STAT_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handleApplyPreset(preset.stats)}
                    className="px-2 py-0.5 rounded bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-[10px] text-[var(--co-accent-bright)] cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleAutoRecalc}
                  className="px-2 py-0.5 rounded bg-[var(--co-accent-bg)] hover:brightness-110 border border-[var(--co-accent)]/60 text-[10px] text-[var(--co-accent-bright)] flex items-center gap-1 font-semibold cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" /> Recalculer
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {CARAC_LIST.map((c) => {
                const baseVal = caracs[c] ?? 10;
                const racialBonus = rb[c] || 0;
                const total = baseVal + racialBonus;
                const mod = getMod(total);

                return (
                  <div
                    key={c}
                    className="p-2 bg-[var(--co-sub)] border border-[var(--co-border-subtle)] rounded-lg text-center space-y-0.5"
                  >
                    <span className="text-[10px] font-bold text-[var(--co-muted)] block">{c}</span>
                    <input
                      type="number"
                      min="3"
                      max="24"
                      value={baseVal}
                      onChange={(e) => handleCaracChange(c, parseInt(e.target.value, 10))}
                      className="w-full text-center text-sm font-bold text-[var(--co-accent-bright)] bg-[var(--co-inset)] border border-[var(--co-border-subtle)] rounded py-0.5 outline-none"
                    />
                    <div className="text-[10px] font-mono text-[var(--co-text-soft)]">
                      {racialBonus !== 0 ? (
                        <span>
                          {racialBonus > 0 ? `+${racialBonus}` : racialBonus} = <b>{total}</b>
                        </span>
                      ) : (
                        <span>Total {total}</span>
                      )}
                    </div>
                    <span className="text-[11px] font-mono font-bold text-[#6fa85b] block">
                      {mod >= 0 ? `+${mod}` : mod}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. PV, DEF, PM Max */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-2.5 bg-[#1b1212] border border-[#522424] rounded-xl text-center">
              <label className="text-[10px] font-bold uppercase text-[#ff9d9d] block mb-1">
                Points de Vie (PV)
              </label>
              <input
                type="number"
                min="1"
                value={hp}
                onChange={(e) => setHp(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-full px-2 py-1.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-[var(--co-accent-bright)] text-base font-bold text-center"
              />
            </div>

            <div className="p-2.5 bg-[#121922] border border-[#294161] rounded-xl text-center">
              <label className="text-[10px] font-bold uppercase text-[#94d5ff] block mb-1">
                Défense (DEF)
              </label>
              <input
                type="number"
                min="5"
                value={def}
                onChange={(e) => setDef(Math.max(5, parseInt(e.target.value, 10) || 10))}
                className="w-full px-2 py-1.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-[var(--co-accent-bright)] text-base font-bold text-center"
              />
            </div>

            <div className="p-2.5 bg-[#171224] border border-[#3d2963] rounded-xl text-center">
              <label className="text-[10px] font-bold uppercase text-[#c4b5fd] block mb-1">
                Points de Mana (PM)
              </label>
              <input
                type="number"
                min="0"
                value={pmMax}
                onChange={(e) => setPmMax(Math.max(0, parseInt(e.target.value, 10) || 0))}
                className="w-full px-2 py-1.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-[#9bb8ff] text-base font-bold text-center"
              />
            </div>
          </div>

          {/* 4. Armes, Armures & Équipement du Profil */}
          <div className="p-3.5 bg-[var(--co-inset)] border border-[var(--co-border)] rounded-xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-serif-co text-sm font-bold text-[var(--co-accent-bright)] flex items-center gap-1.5">
                <Swords className="w-4 h-4 text-[var(--co-accent)]" />
                <span>Armes &amp; Équipement du Profil ({currentProfil.n})</span>
              </h4>
              <button
                type="button"
                onClick={() => applyProfileDefaults(profil, race, level, caracs)}
                className="px-2.5 py-1 rounded-lg bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-accent)]/50 text-[11px] font-semibold text-[var(--co-accent-bright)] cursor-pointer"
              >
                ↺ Réappliquer le paquetage du profil
              </button>
            </div>

            {/* Armure & Bouclier */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold uppercase text-[var(--co-muted)] flex items-center gap-1 mb-1">
                  <Shield className="w-3 h-3 text-[#94d5ff]" /> Armure équipée
                </label>
                <div className="flex gap-1.5">
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value === '__NONE__') handleArmorChange('');
                      else if (e.target.value) handleArmorChange(e.target.value);
                    }}
                    className="px-2 py-1.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-[var(--co-accent-bright)] text-xs outline-none max-w-[140px]"
                  >
                    <option value="">Choisir...</option>
                    <option value="__NONE__">Aucune armure</option>
                    {armorCatalogList.map((a) => (
                      <option key={a.n} value={`${a.n} (+${a.def || 0} DEF)`}>
                        {a.n} (+{a.def || 0})
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Aucune / Cuir souple..."
                    value={arm}
                    onChange={(e) => handleArmorChange(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-[var(--co-text)] text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-[var(--co-muted)] flex items-center gap-1 mb-1">
                  <Shield className="w-3 h-3 text-[#6fa85b]" /> Bouclier équipé
                </label>
                <div className="flex gap-1.5">
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value === '__NONE__') handleShieldChange('');
                      else if (e.target.value) handleShieldChange(e.target.value);
                    }}
                    className="px-2 py-1.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-[var(--co-accent-bright)] text-xs outline-none max-w-[140px]"
                  >
                    <option value="">Choisir...</option>
                    <option value="__NONE__">Aucun bouclier</option>
                    {shieldCatalogList.map((b) => (
                      <option key={b.n} value={`${b.n} (+${b.def || 0} DEF)`}>
                        {b.n} (+{b.def || 0})
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Aucun / Bouclier..."
                    value={bou}
                    onChange={(e) => handleShieldChange(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-[var(--co-text)] text-xs"
                  />
                </div>
              </div>
            </div>

            {armorRule.note && (
              <p className="text-[11px] text-[var(--co-text-soft)] bg-[var(--co-sub)] border border-[var(--co-border-subtle)] rounded-lg px-2.5 py-1.5">
                ℹ️ <b>Règle d&apos;équipement {currentProfil.n} :</b> {armorRule.note}
              </p>
            )}

            {/* Armes */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase text-[var(--co-muted)]">
                  Armes du PNJ ({armes.length})
                </span>
                <div className="flex items-center gap-1.5">
                  <select
                    value={weaponCatalogPick}
                    onChange={(e) => handleAddWeaponFromCatalog(e.target.value)}
                    className="px-2 py-1 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-[var(--co-accent-bright)] text-[11px] outline-none"
                  >
                    <option value="">+ Ajouter arme ({isHp ? 'Sorciers' : isCoc ? 'COC' : 'DRS'})...</option>
                    {db.armes.map((w) => (
                      <option key={w.n} value={w.n}>
                        {w.n} ({w.dm} · {w.t})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddCustomWeapon}
                    className="px-2 py-1 rounded-lg bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-[11px] text-[var(--co-text)] flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Arme libre
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                {armes.map((w, wIdx) => (
                  <div
                    key={wIdx}
                    className="grid grid-cols-12 gap-1.5 items-center bg-[var(--co-sub)] border border-[var(--co-border-subtle)] rounded-lg p-1.5"
                  >
                    <input
                      type="text"
                      value={w.n}
                      onChange={(e) =>
                        setArmes((prev) =>
                          prev.map((it, i) => (i === wIdx ? { ...it, n: e.target.value } : it))
                        )
                      }
                      placeholder="Nom de l'arme"
                      className="col-span-4 px-2 py-1 bg-[var(--co-inset)] border border-[var(--co-border-subtle)] rounded text-[var(--co-text)] text-xs font-semibold"
                    />
                    <input
                      type="text"
                      value={w.dm}
                      onChange={(e) =>
                        setArmes((prev) =>
                          prev.map((it, i) => (i === wIdx ? { ...it, dm: e.target.value } : it))
                        )
                      }
                      placeholder="1d8"
                      className="col-span-2 px-2 py-1 bg-[var(--co-inset)] border border-[var(--co-border-subtle)] rounded text-[#ff9d9d] text-xs font-mono font-bold text-center"
                    />
                    <input
                      type="text"
                      value={w.t}
                      onChange={(e) =>
                        setArmes((prev) =>
                          prev.map((it, i) => (i === wIdx ? { ...it, t: e.target.value } : it))
                        )
                      }
                      placeholder="Contact / Distance"
                      className="col-span-3 px-2 py-1 bg-[var(--co-inset)] border border-[var(--co-border-subtle)] rounded text-[var(--co-text-soft)] text-[11px]"
                    />
                    <input
                      type="text"
                      value={w.por}
                      onChange={(e) =>
                        setArmes((prev) =>
                          prev.map((it, i) => (i === wIdx ? { ...it, por: e.target.value } : it))
                        )
                      }
                      placeholder="Portée"
                      className="col-span-2 px-2 py-1 bg-[var(--co-inset)] border border-[var(--co-border-subtle)] rounded text-[#93c5fd] text-[11px] text-center"
                    />
                    <button
                      type="button"
                      onClick={() => setArmes((prev) => prev.filter((_, i) => i !== wIdx))}
                      className="col-span-1 p-1 text-[var(--co-muted)] hover:text-[#ff7b7b] flex justify-center cursor-pointer"
                      title="Retirer cette arme"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Équipement du sac généré */}
            <div className="pt-1 border-t border-[var(--co-border-subtle)]">
              <span className="text-[10px] font-bold uppercase text-[var(--co-muted)] flex items-center gap-1 mb-1">
                <Package className="w-3 h-3 text-[var(--co-accent)]" />
                Équipement du profil inclus ({inventaire.length} objets) :
              </span>
              <div className="flex flex-wrap gap-1.5">
                {inventaire.map((it, idx) => (
                  <span
                    key={idx}
                    className="text-[11px] px-2 py-0.5 rounded bg-[var(--co-sub)] border border-[var(--co-border-subtle)] text-[var(--co-text)] flex items-center gap-1"
                  >
                    <span>
                      {it.q > 1 ? `${it.q}× ` : ''}
                      {it.n}
                    </span>
                    <button
                      type="button"
                      onClick={() => setInventaire((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-[var(--co-muted)] hover:text-[#ff7b7b] ml-0.5 cursor-pointer"
                      title="Retirer de l'équipement"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* 5. Arbre des Voies du Profil — Zéro blocage de rang */}
          <div className="p-3.5 bg-[var(--co-deep)] border border-[var(--co-accent)]/60 rounded-xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-serif-co text-sm font-bold text-[var(--co-accent-bright)] flex items-center gap-1.5">
                  <Unlock className="w-4 h-4 text-[#86efac]" />
                  <span>Arbre des Voies du Profil ({currentProfil.n}) — Sélection Libre Sans Blocage</span>
                </h4>
                <p className="text-[11px] text-[var(--co-text-soft)]">
                  Seules les voies de ce profil (et votre origine) sont accessibles. Vous pouvez activer directement n&apos;importe quel rang !
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-[var(--co-accent-bg)] border border-[var(--co-accent)]/50 text-[11px] font-bold text-[var(--co-accent-bright)]">
                  {selectedCaps.length} capacité(s) choisie(s)
                </span>
                {selectedCaps.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedCaps([])}
                    className="px-2 py-1 rounded bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-[10px] text-[var(--co-muted)] cursor-pointer"
                  >
                    Tout décocher
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-2.5">
              {profileWays.map(([wKey, way]) => {
                const pickedRanks = selectedCaps
                  .filter((c) => c.wayKey === wKey)
                  .map((c) => c.rank);

                return (
                  <details
                    key={wKey}
                    open={pickedRanks.length > 0}
                    className="bg-[var(--co-panel)] border border-[var(--co-border)] rounded-xl overflow-hidden"
                  >
                    <summary className="px-3.5 py-2.5 cursor-pointer hover:bg-[var(--co-sub)] flex items-center justify-between gap-2 select-none">
                      <div className="flex items-center gap-2 min-w-0">
                        <b className="font-serif-co text-sm text-[var(--co-accent-bright)] truncate">{way.nom}</b>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-[var(--co-elev)] text-[var(--co-text-soft)] border border-[var(--co-border)]">
                          {way.profil.startsWith('race:') ? (isHp ? 'Maison / École' : isCoc ? 'Voie d’origine' : 'Voie raciale') : currentProfil.n}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {[1, 2, 3, 4, 5].map((rNum) => {
                          const active = pickedRanks.includes(rNum);
                          return (
                            <span
                              key={rNum}
                              className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center border ${
                                active
                                  ? 'bg-[#6fa85b] text-black border-[#86efac]'
                                  : 'bg-[var(--co-deep)] text-[var(--co-muted)] border-[var(--co-border)]'
                              }`}
                            >
                              R{rNum}
                            </span>
                          );
                        })}
                      </div>
                    </summary>

                    <div className="p-3 pt-2 border-t border-[var(--co-border-subtle)] grid grid-cols-1 gap-2">
                      {way.r.map((rk, rIdx) => {
                        const rankNum = rIdx + 1;
                        const active = pickedRanks.includes(rankNum);
                        return (
                          <div
                            key={rankNum}
                            className={`p-2.5 rounded-lg border flex items-start justify-between gap-2.5 transition-all ${
                              active
                                ? 'bg-[#172915] border-[#6fa85b]'
                                : 'bg-[var(--co-inset)] border-[var(--co-border-subtle)] hover:border-[var(--co-accent)]/60'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => toggleWayRank(wKey, rankNum)}
                              className="flex items-start gap-2.5 text-left flex-1 cursor-pointer"
                            >
                              <span
                                className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs shrink-0 mt-0.5 border ${
                                  active
                                    ? 'bg-[#6fa85b] text-black border-[#86efac]'
                                    : 'bg-[var(--co-sub)] text-[var(--co-accent-bright)] border-[var(--co-border)]'
                                }`}
                              >
                                {active ? <Check className="w-4 h-4" /> : `R${rankNum}`}
                              </span>
                              <div className="space-y-0.5 min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <b className="text-xs sm:text-sm text-[var(--co-accent-bright)]">{rk.n}</b>
                                  {rk.S === 1 && (
                                    <span className="text-[11px] px-2 py-0.5 rounded bg-[#1e2f47] text-[#b0d7ff] font-bold">
                                      Sort ({rankNum} PM)
                                    </span>
                                  )}
                                  {(() => {
                                    const ar = resolveActionRule(rk.actionCost, rk.L === 1, rk.S === 1);
                                    return (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setDetailItem({
                                            type: 'actionRule',
                                            data: {
                                              actionCost: rk.actionCost,
                                              isLimited: rk.L === 1,
                                              isSpell: rk.S === 1,
                                              sourceTitle: rk.n,
                                            },
                                          });
                                        }}
                                        className={`text-[11px] px-2 py-0.5 rounded border font-bold cursor-pointer transition-all ${ar.badgeStyle}`}
                                        title="Cliquer pour comprendre ce type d'action"
                                      >
                                        {ar.shortLabel}
                                      </button>
                                    );
                                  })()}
                                </div>
                                <p className="text-xs text-[var(--co-text)] leading-snug">{rk.t}</p>
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setDetailItem({
                                  type: 'wayRank',
                                  data: {
                                    ...rk,
                                    wayName: way.nom,
                                    profile: way.profil,
                                    rankNum,
                                  },
                                })
                              }
                              className="p-2 rounded-lg bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-[var(--co-accent-bright)] shrink-0 cursor-pointer"
                              title="Voir les détails complets de ce rang"
                            >
                              <Info className="w-4 h-4" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </details>
                );
              })}
            </div>
          </div>

          {/* 6. Notes, Portrait & Intégration */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-bold uppercase text-[var(--co-muted)] block mb-1">
                  Notes RP &amp; Traits du PNJ
                </label>
                <textarea
                  rows={3}
                  placeholder="Personnalité, serment, tactique..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-[var(--co-text)] text-xs outline-none focus:border-[var(--co-accent)]"
                />
              </div>

              <div className="p-3 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-xl space-y-2">
                <span className="text-[11px] font-bold uppercase text-[var(--co-accent)] block">
                  Options d&apos;intégration :
                </span>
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={addToGroup}
                    onChange={(e) => setAddToGroup(e.target.checked)}
                    className="w-4 h-4 accent-[var(--co-accent)] rounded"
                  />
                  <span className="text-xs text-[var(--co-text)] font-medium">
                    Insérer dans le <b>Groupe d&apos;Aventuriers (PJ/PNJ)</b>
                  </span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={addToCombat}
                    onChange={(e) => setAddToCombat(e.target.checked)}
                    className="w-4 h-4 accent-[var(--co-accent)] rounded"
                  />
                  <span className="text-xs text-[var(--co-text)] font-medium">
                    Ajouter à la <b>Piste d&apos;Initiative (Combat)</b>
                  </span>
                </label>
              </div>
            </div>

            <PortraitPicker
              value={portrait}
              onChange={setPortrait}
              characterDraft={{
                name: name || 'PNJ',
                race,
                profil,
                persoTraits: notes,
              }}
              compact
              label="Visuel / Portrait du PNJ (Optionnel)"
            />
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--co-border-subtle)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-xs font-semibold text-[var(--co-text)] rounded-lg cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[var(--co-accent)] hover:brightness-110 text-[var(--co-accent-fg)] font-bold text-xs rounded-lg shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Créer et Intégrer le PNJ</span>
            </button>
          </div>
        </form>
      </div>

      <DetailModal item={detailItem} onClose={() => setDetailItem(null)} />
    </div>
  );
};
