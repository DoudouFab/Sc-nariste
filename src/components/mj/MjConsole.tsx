import React, { useState } from 'react';
import {
  Swords,
  Users,
  Skull,
  Coins,
  BookOpen,
  Sparkles,
  Dices,
  RotateCcw,
  Plus,
  Trash2,
  FileDown,
  FileUp,
  Search,
  Filter,
  Check,
  ChevronDown,
  ChevronRight,
  Shield,
  Layers,
  ArrowUpDown,
  Zap,
  Info,
  ExternalLink,
  Download,
  Map,
  MapPin,
  Gift,
  ClipboardPaste,
  Calculator,
  X,
  FileText,
  Eraser,
  Copy,
  CheckCircle2,
  Lock,
  Unlock,
  Shuffle,
  Link2,
  Edit3,
  Footprints,
} from 'lucide-react';
import {
  OSGILD_GEOGRAPHY_ASCII,
  OSGILD_REGIONS,
  OSGILD_FACTIONS_ASCII,
  OSGILD_ACADEMIES,
  OSGILD_DEITIES,
} from '../../data/osgildLore';
import { DetailModal, DetailItem } from '../DetailModal';
import { StateBadgeList } from '../common/StateBadgeList';
import { PnjCreatorModal } from './PnjCreatorModal';
import { CharacterSheetModal } from './CharacterSheetModal';
import { QuickInitModal } from './QuickInitModal';
import { OsgildLoreMj } from './OsgildLoreMj';
import { MoneyCalculatorModal } from '../common/MoneyCalculatorModal';
import { FamilierCreatorModal } from '../common/FamilierCreatorModal';
import {
  getFamiliersForSystem,
  findFamilierPresetById,
  createFamilierFromPreset,
} from '../../data/familiersCatalog';
import {
  PNJ_PRESETS,
  PNJ_PRESET_CATEGORIES,
  PnjPresetCategorie,
  createPnjFromPreset,
} from '../../data/pnjPresetsCatalog';
import {
  buildCharacterPortraitDataUrl,
  buildFamilierPortraitDataUrl,
} from '../../utils/fantasyPortraitGenerator';
import { getLinkedFamiliersForMaster } from '../../utils/familierSync';
import { useToast } from '../common/ToastContext';
import { useGameSystem } from '../../context/GameSystemContext';
import {
  COC_SETTING_FRAMES,
  COC_PNJ_PRESETS,
  CocPnjPreset,
} from '../../data/cocDatabase';
import {
  HP_HOUSES_META,
  HP_HOUSE_IDS,
  DEFAULT_HOUSE_CUP_STATE,
  HP_PNJ_PRESETS,
  HpPnjPreset,
  HP_LORE_LOCATIONS,
  HP_SCHOOL_SUBJECTS,
  HP_EXAM_GRADES,
} from '../../data/hpDatabase';
import {
  bourseToNoises,
  noisesToBourse,
  addWizardingBourse,
  subtractWizardingBourse,
  formatWizardingBourse,
} from '../../utils/wizardingCurrency';
import { getMod, calcStats } from '../../data/coDatabase';
import {
  THARNEA_MONSTERS,
  THARNEA_ARTIFACTS,
  THARNEA_LORE_RULES,
} from '../../data/tharneaSupplement';
import {
  Character,
  Combatant,
  CurrencyBourse,
  Equipment,
  HogwartsHouseId,
  HouseCupLogEntry,
  HouseCupState,
  Monster,
  PrejudicialState,
  ProfilData,
  RaceData,
  RuleChapter,
  SpellItem,
} from '../../types/chroniques';
import { realtimeTable } from '../../services/realtimeSync';
import { resolveActionRule } from '../../data/actionRules';
import { getPjColor } from '../../utils/pjColors';
import { ErrorBoundary } from '../common/ErrorBoundary';
import {
  sanitizeCharacter,
  sanitizeCharacterList,
  sanitizeCombatantList,
} from '../../utils/characterSanitizer';

interface MjTableData {
  pjs: Character[];
  combatants: Combatant[];
  bestiaire: Monster[];
  equipements: Equipment[];
  regles: RuleChapter[];
  etats: PrejudicialState[];
  races: RaceData[];
  profils: ProfilData[];
  sorts: SpellItem[];
}

interface MjConsoleProps {
  tableData: MjTableData;
  onUpdateTableData: (updated: MjTableData) => void;
  currentActivePj: Character | null;
  onImportActivePj: () => void;
  isTharneaActive?: boolean;
  houseCup?: HouseCupState;
  onUpdateHouseCup?: (next: HouseCupState) => void;
}

export const MjConsole: React.FC<MjConsoleProps> = ({
  tableData,
  onUpdateTableData,
  currentActivePj,
  onImportActivePj,
  isTharneaActive = true,
  houseCup = DEFAULT_HOUSE_CUP_STATE,
  onUpdateHouseCup,
}) => {
  const { gameSystem, isCoc, isHp, db } = useGameSystem();
  const tharneaEnabled = !isCoc && !isHp && isTharneaActive;
  const activeFamiliersPresets = React.useMemo(
    () => getFamiliersForSystem(gameSystem),
    [gameSystem]
  );

  const [activeTab, setActiveTab] = useState<
    | 'combat'
    | 'groupe'
    | 'bestiaire'
    | 'osgild'
    | 'tharnea'
    | 'loot'
    | 'equipements'
    | 'regles'
    | 'races'
    | 'profils'
    | 'voies'
    | 'grimoire'
  >('combat');

  // Mémoire du dernier sous-onglet visité par catégorie
  const [lastCatalogTab, setLastCatalogTab] = useState<'bestiaire' | 'equipements' | 'loot' | 'grimoire' | 'tharnea'>('bestiaire');
  const [lastReglesTab, setLastReglesTab] = useState<'regles' | 'osgild' | 'races' | 'profils' | 'voies'>('regles');

  const selectMjTab = (tab: typeof activeTab) => {
    setActiveTab(tab);
    if (tab === 'bestiaire' || tab === 'equipements' || tab === 'loot' || tab === 'grimoire' || tab === 'tharnea') {
      setLastCatalogTab(tab);
    } else if (tab === 'regles' || tab === 'osgild' || tab === 'races' || tab === 'profils' || tab === 'voies') {
      setLastReglesTab(tab);
    }
  };

  // Tharnea Codex Tab states
  const [tharneaSubTab, setTharneaSubTab] = useState<'monstres' | 'artefacts' | 'bonbons' | 'lore'>('monstres');
  const [tharneaSearch, setTharneaSearch] = useState('');

  React.useEffect(() => {
    if (!tharneaEnabled && activeTab === 'tharnea') {
      setActiveTab('bestiaire');
      setLastCatalogTab('bestiaire');
    }
  }, [tharneaEnabled, activeTab]);

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [activeTab, tharneaSubTab]);

  const [isImportCodeModalOpen, setIsImportCodeModalOpen] = useState(false);
  const [transferCodeInput, setTransferCodeInput] = useState('');

  // Search & Filter states
  const [combatSearch, setCombatSearch] = useState('');
  const [combatFilter, setCombatFilter] = useState<'all' | 'pj' | 'monstre' | 'alive' | 'ko'>('all');

  const [pjSearch, setPjSearch] = useState('');
  const [pjProfFilter, setPjProfFilter] = useState('');
  const [pjRaceFilter, setPjRaceFilter] = useState('');
  const [pjTypeFilter, setPjTypeFilter] = useState<'all' | 'pj' | 'pnj' | 'familier'>('all');

  const [bestSearch, setBestSearch] = useState('');
  const [bestNcFilter, setBestNcFilter] = useState('');
  const [bestFamFilter, setBestFamFilter] = useState('');
  const [bestSourceFilter, setBestSourceFilter] = useState<'all' | 'drs' | 'tharnea' | 'custom'>('all');
  const [isPnjCreatorOpen, setIsPnjCreatorOpen] = useState(false);
  const [isFamilierCreatorOpen, setIsFamilierCreatorOpen] = useState(false);
  const [editingFamilier, setEditingFamilier] = useState<Character | null>(null);
  const [familierDefaultMaster, setFamilierDefaultMaster] = useState<{ id?: string; name: string } | null>(null);
  const [showPresetFamiliersBar, setShowPresetFamiliersBar] = useState(false);
  const [presetShelfFilter, setPresetShelfFilter] = useState<
    | 'all'
    | 'familiers'
    | 'rodeur'
    | 'felin'
    | 'canide'
    | 'rapace'
    | 'montures'
    | 'k9'
    | 'drone'
    | 'occulte'
    | 'allie'
    | 'vehicule'
    | 'hp_chouette'
    | 'hp_poudlard'
    | 'hp_creature'
    | 'hp_allie'
  >('all');
  React.useEffect(() => {
    setPresetShelfFilter('all');
  }, [gameSystem]);
  const [showPresetPnjsBar, setShowPresetPnjsBar] = useState(false);
  const [pnjShelfCatFilter, setPnjShelfCatFilter] = useState<'all' | PnjPresetCategorie>('all');
  const [hpPnjShelfCatFilter, setHpPnjShelfCatFilter] = useState<'all' | HpPnjPreset['categorie']>('all');
  const [cupReason, setCupReason] = useState<string>('');

  // Random Loot Table states
  const [lootSearch, setLootSearch] = useState('');
  const [lootCategoryFilter, setLootCategoryFilter] = useState<'all' | 'armes' | 'armures' | 'biens' | 'tharnea' | 'bonbons'>('all');
  const [lootOrderIndices, setLootOrderIndices] = useState<number[] | null>(null);
  const [rolledLoot, setRolledLoot] = useState<{ item: Equipment; rollNumber: number; date: string } | null>(null);
  const [lootHistory, setLootHistory] = useState<{ item: Equipment; rollNumber: number; date: string }[]>([]);
  const [targetPjIdsForLoot, setTargetPjIdsForLoot] = useState<string[]>([]);
  const [revealCandyBoxOnGrant, setRevealCandyBoxOnGrant] = useState<boolean>(false);
  const [pendingGiftItem, setPendingGiftItem] = useState<Equipment | null>(null);
  const [modalRecipientIds, setModalRecipientIds] = useState<string[]>([]);

  const [eqSearch, setEqSearch] = useState('');
  const [eqCatFilter, setEqCatFilter] = useState('');
  const [eqSourceFilter, setEqSourceFilter] = useState<'all' | 'drs' | 'tharnea'>('all');

  const [regSearch, setRegSearch] = useState('');
  const [regCatFilter, setRegCatFilter] = useState('');

  const [raceSearch, setRaceSearch] = useState('');
  const [profSearch, setProfSearch] = useState('');
  const [voieSearch, setVoieSearch] = useState('');
  const [voiesProfilFilter, setVoiesProfilFilter] = useState<string>('all');
  const [grimSearch, setGrimSearch] = useState('');
  const [grimKindFilter, setGrimKindFilter] = useState<'all' | 'sortilege' | 'potion'>('all');
  const { showToast, success, warning, error, info } = useToast();
  const [detailItem, setDetailItem] = useState<DetailItem | null>(null);
  const [selectedCharacterModal, setSelectedCharacterModal] = useState<Character | null>(null);
  const [moneyCalcTarget, setMoneyCalcTarget] = useState<{ type: 'group' } | { type: 'pj'; pjIndex: number } | null>(null);
  const [isQuickInitOpen, setIsQuickInitOpen] = useState(false);
  const [combatRound, setCombatRound] = useState<number>(1);
  const [bestiaireQuantities, setBestiaireQuantities] = useState<Record<string, number>>({});
  const [confirmClearCombatOpen, setConfirmClearCombatOpen] = useState(false);
  const [confirmClearCreaturesOpen, setConfirmClearCreaturesOpen] = useState(false);
  const [confirmDuplicatePj, setConfirmDuplicatePj] = useState<Character | null>(null);

  React.useEffect(() => {
    if (!tharneaEnabled && bestSourceFilter === 'tharnea') {
      setBestSourceFilter('all');
    }
    if (!tharneaEnabled && eqSourceFilter === 'tharnea') {
      setEqSourceFilter('all');
    }
    if (!tharneaEnabled && (lootCategoryFilter === 'tharnea' || lootCategoryFilter === 'bonbons')) {
      setLootCategoryFilter('all');
    }
  }, [tharneaEnabled, bestSourceFilter, eqSourceFilter, lootCategoryFilter]);

  React.useEffect(() => {
    setBestFamFilter('');
    setBestNcFilter('');
    setEqCatFilter('');
    setRegCatFilter('');
    setVoiesProfilFilter('all');
    setPjProfFilter('');
    setPjRaceFilter('');
    setLootOrderIndices(null);
    setRolledLoot(null);
    setGrimKindFilter('all');
  }, [gameSystem]);

  const createPnjFromCocPreset = (
    preset: CocPnjPreset,
    opts: { addToGroup: boolean; addToCombat: boolean }
  ): { pnjChar?: Character; combatant?: Combatant } => {
    const pnjId = 'pnj_coc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    const pnjChar: Character | undefined = opts.addToGroup
      ? {
          version: '1.0',
          system: 'coc',
          id: pnjId,
          name: preset.name,
          player: `PNJ (${preset.role})`,
          race: preset.origine,
          rcOption: 0,
          profil: preset.profil,
          level: preset.level,
          base: { ...preset.caracs },
          rb: {},
          hpBase: preset.hp,
          hpMaxAuto: preset.hp,
          hpMaxManual: preset.hp,
          hp: preset.hp,
          defManual: preset.def,
          pmMaxManual: null,
          pm: 0,
          ptsCap: 0,
          caps: [],
          armes: preset.armes.map((a) => ({ ...a })),
          inventaire: [],
          customSorts: [],
          arm: '',
          bou: '',
          bonus: { pv: 0, def: 0, init: 0 },
          bourse: { po: 250, pa: 0, pc: 0 },
          persoTraits: preset.notes,
          isPnj: true,
          rolePnj: preset.role,
          portrait: buildCharacterPortraitDataUrl(
            { name: preset.name, race: preset.origine, profil: preset.profil, persoTraits: preset.notes },
            0
          ),
        }
      : undefined;

    const combatant: Combatant | undefined = opts.addToCombat
      ? {
          id: 'cmb_' + pnjId,
          pjRefId: pnjId,
          n: preset.name,
          isPj: true,
          isPnj: true,
          hp: preset.hp,
          hpMax: preset.hp,
          def: preset.def,
          baseInit: preset.caracs.DEX,
          init: null,
          notes: `${preset.role} · ${preset.armes.map((a) => `${a.n} (${a.dm})`).join(', ')}`,
          etats: [],
        }
      : undefined;

    return { pnjChar, combatant };
  };

  const createPnjFromHpPreset = (
    preset: HpPnjPreset,
    opts: { addToGroup: boolean; addToCombat: boolean }
  ): { pnjChar?: Character; combatant?: Combatant } => {
    const pnjId = 'pnj_hp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    const houseVal: HogwartsHouseId =
      preset.race === 'gryffondor' ||
      preset.race === 'serpentard' ||
      preset.race === 'serdaigle' ||
      preset.race === 'poufsouffle'
        ? preset.race
        : 'exterieur';
    const chaModHp = Math.max(0, getMod(preset.base?.CHA ?? 10));
    const pmCalc = Math.max(6, 4 + preset.level * 3 + chaModHp * 2);
    const pnjChar: Character | undefined = opts.addToGroup
      ? {
          version: '1.0',
          system: 'hp',
          id: pnjId,
          name: preset.name,
          player: `PNJ (${preset.rolePnj})`,
          race: preset.race,
          rcOption: 0,
          profil: preset.profil,
          level: preset.level,
          base: { ...preset.base },
          rb: {},
          hpBase: preset.hp,
          hpMaxAuto: preset.hp,
          hpMaxManual: preset.hp,
          hp: preset.hp,
          defManual: preset.def,
          pmMaxManual: pmCalc,
          pm: pmCalc,
          ptsCap: 0,
          caps: [],
          armes: preset.armes.map((a) => ({ ...a })),
          inventaire: [],
          customSorts: [],
          arm: '',
          bou: '',
          bonus: { pv: 0, def: 0, init: 0 },
          bourse: { po: 25, pa: 10, pc: 15 },
          persoTraits: preset.notes,
          isPnj: true,
          rolePnj: preset.rolePnj,
          wizarding: {
            house: houseVal,
            bloodStatus: 'Sang-Mêlé',
            cursusStatus:
              preset.level >= 7
                ? 'Diplômé · Carrière Adulte'
                : `${Math.min(7, preset.level)}e Année (Poudlard)`,
            professionTitle: preset.rolePnj,
            wand: {
              wood: 'Chêne anglais',
              core: 'Ventricule de Dragon',
              lengthCm: 28,
              flexibility: 'Ferme',
            },
            patronus: {
              form: preset.level >= 7 ? 'Phénix / Cerf' : 'Brume argentée',
              mastery: preset.level >= 7 ? 'Corporel' : 'Brume',
            },
          },
          portrait: buildCharacterPortraitDataUrl(
            {
              system: 'hp',
              name: preset.name,
              race: preset.race,
              profil: preset.profil,
              persoTraits: preset.notes,
            },
            0
          ),
        }
      : undefined;

    const combatant: Combatant | undefined = opts.addToCombat
      ? {
          id: 'cmb_' + pnjId,
          pjRefId: pnjId,
          n: preset.name,
          isPj: true,
          isPnj: true,
          hp: preset.hp,
          hpMax: preset.hp,
          def: preset.def,
          baseInit: preset.base.DEX,
          init: null,
          notes: `${preset.rolePnj} · ${preset.armes.map((a) => `${a.n} (${a.dm})`).join(', ')}`,
          etats: [],
        }
      : undefined;

    return { pnjChar, combatant };
  };

  const handleAdjustHouseCup = (
    houseId: Exclude<HogwartsHouseId, 'exterieur'>,
    delta: number
  ) => {
    if (!onUpdateHouseCup) return;
    const prevScore = houseCup?.scores?.[houseId] || 0;
    const nextScore = Math.max(0, prevScore + delta);
    const reasonText =
      cupReason.trim() ||
      (delta > 0 ? 'Mérite & points attribués par le MJ' : 'Pénalité / Retenue MJ');
    const logEntry: HouseCupLogEntry = {
      id: 'hc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      timestamp: Date.now(),
      house: houseId,
      delta,
      reason: reasonText,
    };
    const nextState: HouseCupState = {
      scores: {
        ...DEFAULT_HOUSE_CUP_STATE.scores,
        ...(houseCup?.scores || {}),
        [houseId]: nextScore,
      },
      history: [logEntry, ...(houseCup?.history || [])].slice(0, 60),
    };
    onUpdateHouseCup(nextState);
    setCupReason('');
    const hName = HP_HOUSES_META[houseId]?.name || houseId;
    if (delta >= 0) {
      success(`🏆 +${delta} points pour ${hName} (${reasonText}) !`);
    } else {
      info(`⚖️ ${delta} points pour ${hName} (${reasonText}).`);
    }
  };

  const handleResetHouseCup = () => {
    if (!onUpdateHouseCup) return;
    onUpdateHouseCup(DEFAULT_HOUSE_CUP_STATE);
    info('Coupe des Maisons réinitialisée aux scores de départ.');
  };

  const allMonstersCatalog = React.useMemo<Monster[]>(
    () => [...db.bestiaire, ...(tharneaEnabled ? THARNEA_MONSTERS : []), ...(tableData.bestiaire || [])],
    [db.bestiaire, tharneaEnabled, tableData.bestiaire]
  );

  const resolvePjForCombatant = (c: Combatant): Character | undefined => {
    if (!c.isPj) return undefined;
    const combatantName = (c.n || '').trim().toLowerCase();
    return tableData.pjs.find(
      (p) =>
        (c.pjRefId && p.id === c.pjRefId) ||
        p.id === c.id ||
        (p.name && combatantName === p.name.trim().toLowerCase()) ||
        (p.name && combatantName.startsWith(p.name.toLowerCase()))
    );
  };

  const resolveMonsterForCombatant = (c: Combatant): Monster => {
    const baseName = (c.monsterRefName || (c.n || '').replace(/\s+#\d+$/, '')).trim().toLowerCase();
    const found = allMonstersCatalog.find((m) => (m.n || '').trim().toLowerCase() === baseName);
    if (found) return found;
    return {
      n: c.n,
      nc: c.isPj ? 'PJ' : '?',
      pv: c.hpMax,
      def: c.def,
      init: c.baseInit ?? 10,
      fam: c.isPnj ? 'PNJ / Allié' : 'Créature personnalisée',
      att: c.notes || 'Attaque standard',
      traits: c.notes || 'Combattant engagé sur la piste de combat.',
    };
  };

  // Finances cumulées du groupe des PJ uniquement (les PNJ et familiers sont comptés à part)
  const groupPjsOnly = React.useMemo(
    () => tableData.pjs.filter((p) => !p.isPnj && !p.isFamilier),
    [tableData.pjs]
  );
  const groupFinances: CurrencyBourse = groupPjsOnly.reduce(
    (acc, p) => {
      const b = p.bourse || { po: 0, pa: 0, pc: 0 };
      acc.po += b.po || 0;
      acc.pa += b.pa || 0;
      acc.pc += b.pc || 0;
      return acc;
    },
    { po: 0, pa: 0, pc: 0 }
  );
  const groupTotalCopper = (groupFinances.po || 0) * 100 + (groupFinances.pa || 0) * 10 + (groupFinances.pc || 0);
  const groupTotalGold = (groupTotalCopper / 100).toFixed(2);
  const avgGoldPerPj = groupPjsOnly.length > 0 ? (groupTotalCopper / (groupPjsOnly.length * 100)).toFixed(2) : '0.00';

  const groupTotalNoises = groupPjsOnly.reduce(
    (sum, p) => sum + bourseToNoises(p.bourse),
    0
  );
  const groupNormWizarding = noisesToBourse(groupTotalNoises);
  const avgWizardingPerPj =
    groupPjsOnly.length > 0
      ? noisesToBourse(Math.round(groupTotalNoises / groupPjsOnly.length))
      : { po: 0, pa: 0, pc: 0 };

  const handleUpdatePjBourse = (idx: number, newBourse: CurrencyBourse) => {
    const list = [...tableData.pjs];
    list[idx] = { ...list[idx], bourse: newBourse };
    onUpdateTableData({ ...tableData, pjs: list });
  };

  const handleDistributeLootToAll = (share: CurrencyBourse, recipientIds?: string[]) => {
    if (tableData.pjs.length === 0) {
      warning("Aucun aventurier dans le groupe.");
      return;
    }
    if (recipientIds && recipientIds.length === 0) {
      warning("Sélectionnez au moins un PJ ou PNJ destinataire.");
      return;
    }
    let distributedCount = 0;
    const updatedPjs = tableData.pjs.map((p) => {
      const key = p.id || p.name;
      const shouldReceive = recipientIds ? recipientIds.includes(key) : !p.isPnj;
      if (!shouldReceive) return p;
      distributedCount += 1;
      const cur = p.bourse || { po: 0, pa: 0, pc: 0 };
      if (isHp || p.system === 'hp') {
        return {
          ...p,
          bourse: addWizardingBourse(cur, share),
        };
      }
      return {
        ...p,
        bourse: {
          po: Math.max(0, (cur.po || 0) + (share.po || 0)),
          pa: Math.max(0, (cur.pa || 0) + (share.pa || 0)),
          pc: Math.max(0, (cur.pc || 0) + (share.pc || 0)),
        },
      };
    });
    if (distributedCount === 0) {
      warning("Aucun destinataire correspondant sélectionné.");
      return;
    }
    onUpdateTableData({ ...tableData, pjs: updatedPjs });
    success(
      isHp
        ? `Butin Gringotts distribué à ${distributedCount} destinataire(s) : +${formatWizardingBourse(share)} chacun !`
        : isCoc
        ? `Butin distribué à ${distributedCount} destinataire(s) : +${share.po} € chacun !`
        : `Butin distribué à ${distributedCount} destinataire(s) : +${share.po} PO, ${share.pa} PA, ${share.pc} PC chacun !`
    );
  };

  // Add custom combatant state
  const [isAddCombatantOpen, setIsAddCombatantOpen] = useState(false);
  const [newCombatantName, setNewCombatantName] = useState('');
  const [newCombatantHp, setNewCombatantHp] = useState(15);
  const [newCombatantDef, setNewCombatantDef] = useState(12);
  const [newCombatantInit, setNewCombatantInit] = useState(10);
  const [newCombatantIsPj, setNewCombatantIsPj] = useState(false);
  const [newCombatantNotes, setNewCombatantNotes] = useState('');

  // ==================== SYNCHRO TEMPS RÉEL FIREBASE (PJ) ====================
  // Joueurs actuellement en ligne (dernier instantané reçu) + compteur de diagnostic
  const [onlineHeroes, setOnlineHeroes] = useState<Character[]>(() => realtimeTable.getLastHeroes());
  const [rtStats, setRtStats] = useState<{ events: number; last: string }>({ events: 0, last: '' });
  // Ajout automatique des nouveaux joueurs à la table (activé par défaut, mémorisé)
  const [autoAddPlayers, setAutoAddPlayers] = useState<boolean>(() => {
    try {
      return localStorage.getItem('co_mj_auto_add_players') !== '0';
    } catch {
      return true;
    }
  });
  const lastOnlineJsonRef = React.useRef<string>('');

  React.useEffect(() => {
    let disposed = false;
    const syncInitial = realtimeTable.getLastHeroes();
    if (syncInitial.length > 0) {
      lastOnlineJsonRef.current = JSON.stringify(syncInitial);
      setOnlineHeroes(syncInitial);
    }

    const unsub = realtimeTable.subscribe({
      onHeroesChanged: (heroesMap: any) => {
        if (disposed) return;
        const hm: any = heroesMap;
        const values: any[] = !hm
          ? []
          : hm instanceof globalThis.Map
          ? Array.from((hm as Map<any, any>).values())
          : Array.isArray(hm)
          ? hm
          : Object.values(hm);
        const incoming = values.filter((h) => h && typeof h === 'object' && h.name) as Character[];
        const json = JSON.stringify(incoming);
        if (json === lastOnlineJsonRef.current) return;
        lastOnlineJsonRef.current = json;

        setRtStats((s) => ({ events: s.events + 1, last: new Date().toLocaleTimeString('fr-FR') }));
        setOnlineHeroes(incoming);
      },
    });
    return () => {
      disposed = true;
      unsub();
    };
  }, []);

  const isHeroInTable = (h: Character) =>
    tableData.pjs.some(
      (p) => (!!h.id && p.id === h.id) || (p.name || '').toLowerCase() === (h.name || '').toLowerCase()
    );

  const addOnlineHeroes = (heroes: Character[]) => {
    const toAdd = heroes.filter((h) => !isHeroInTable(h));
    if (!toAdd.length) return;
    onUpdateTableData({ ...tableData, pjs: [...tableData.pjs, ...toAdd] });
  };



  // Master Loot Items Catalog (DRS / Contemporain + Codex Tharnéa si actif)
  const masterLootCatalog: (Equipment & { lootIndex: number; lootCategoryGroup: 'armes' | 'armures' | 'biens' | 'tharnea' | 'bonbons' })[] = React.useMemo(() => {
    const list: (Equipment & { lootIndex: number; lootCategoryGroup: 'armes' | 'armures' | 'biens' | 'tharnea' | 'bonbons' })[] = [];
    let idx = 1;

    // 1. Armes
    db.equipements.filter((e) => e.cat && e.cat.includes('Arme')).forEach((item) => {
      list.push({ ...item, lootIndex: idx++, lootCategoryGroup: 'armes' });
    });

    // 2. Armures & Protections
    db.equipements
      .filter((e) => e.cat && (e.cat.includes('Armure') || e.cat.includes('Bouclier') || e.cat.includes('Protection')))
      .forEach((item) => {
        list.push({ ...item, lootIndex: idx++, lootCategoryGroup: 'armures' });
      });

    // 3. Matériel d'aventure, High-Tech, Véhicules & Biens
    db.equipements
      .filter((e) => !e.cat || (!e.cat.includes('Arme') && !e.cat.includes('Armure') && !e.cat.includes('Bouclier') && !e.cat.includes('Protection')))
      .forEach((item) => {
        list.push({ ...item, lootIndex: idx++, lootCategoryGroup: 'biens' });
      });

    if (tharneaEnabled) {
      // 4. Artéfacts de Tharnéa (Reliques hors bonbons)
      THARNEA_ARTIFACTS.filter((e) => !e.cat?.includes('Bonbon')).forEach((item) => {
        list.push({ ...item, lootIndex: idx++, lootCategoryGroup: 'tharnea' });
      });

      // 5. Bonbons Alchimiques & Boîte à Bonbons de Tharnéa
      THARNEA_ARTIFACTS.filter((e) => e.cat?.includes('Bonbon') || e.n.includes('Bonbon')).forEach((item) => {
        list.push({ ...item, lootIndex: idx++, lootCategoryGroup: 'bonbons' });
      });
    }

    return list;
  }, [db.equipements, tharneaEnabled]);

  const orderedLootCatalog = React.useMemo(() => {
    if (!lootOrderIndices) return masterLootCatalog;
    const byIdx = new globalThis.Map(masterLootCatalog.map((it) => [it.lootIndex, it]));
    const ordered = lootOrderIndices
      .map((idx) => byIdx.get(idx))
      .filter((it): it is (typeof masterLootCatalog)[number] => Boolean(it));
    // Sécurité si le catalogue venait à changer
    if (ordered.length !== masterLootCatalog.length) {
      const seen = new Set(ordered.map((it) => it.lootIndex));
      masterLootCatalog.forEach((it) => {
        if (!seen.has(it.lootIndex)) ordered.push(it);
      });
    }
    return ordered;
  }, [masterLootCatalog, lootOrderIndices]);

  const handleShuffleLootList = () => {
    const indices = masterLootCatalog.map((it) => it.lootIndex);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    setLootOrderIndices(indices);
    info('🔀 Liste de butin mélangée aléatoirement ! Les numéros de position (1, 2, 3...) ont été recalculés.');
  };

  const handleResetLootOrder = () => {
    setLootOrderIndices(null);
    info('↺ Ordre initial du catalogue restauré.');
  };

  // Catalogue des 12 bonbons & file d'attente de validation MJ (anti-triche 1er bonbon par couleur)
  const candiesCatalog12 = React.useMemo(
    () => THARNEA_ARTIFACTS.filter((a) => a.cat === 'Bonbon Alchimique'),
    []
  );

  const pendingCandyRequests = React.useMemo(() => {
    return tableData.pjs
      .map((pj, pjIdx) => {
        const pending = pj.candyBox?.pendingTaste;
        if (!pending || !pending.candyName) return null;
        const candyObj =
          candiesCatalog12.find((c) => c.n === pending.candyName) ||
          THARNEA_ARTIFACTS.find((a) => a.n === pending.candyName) ||
          null;
        return {
          pj,
          pjIdx,
          candyName: pending.candyName,
          requestedAt: pending.requestedAt || 0,
          candyObj,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => a.requestedAt - b.requestedAt);
  }, [tableData.pjs, candiesCatalog12]);

  const handleResolveCandyRequest = (pjIdx: number, candyName: string, approve: boolean) => {
    if (pjIdx < 0 || pjIdx >= tableData.pjs.length) return;
    const target = tableData.pjs[pjIdx];
    const cb = target.candyBox;
    if (!cb) return;

    const defaultCounts: Record<string, number> = {};
    candiesCatalog12.forEach((c) => {
      defaultCounts[c.n] = 4;
    });

    const currentCounts = { ...defaultCounts, ...(cb.counts || {}) };
    const currentTasted = Array.isArray(cb.tasted) ? cb.tasted : [];

    let nextBox;
    if (approve) {
      const prevCount = currentCounts[candyName] ?? 4;
      const nextCount = Math.max(0, prevCount - 1);
      const nextTasted = currentTasted.includes(candyName)
        ? currentTasted
        : [...currentTasted, candyName];
      nextBox = {
        ...cb,
        unlocked: true,
        counts: { ...currentCounts, [candyName]: nextCount },
        tasted: nextTasted,
        pendingTaste: null,
        rejectedTaste: null,
      };
      success(
        `✅ Dégustation validée pour ${target.name} : « ${candyName} » révélé (${nextCount}/4 restants).`
      );
    } else {
      nextBox = {
        ...cb,
        pendingTaste: null,
        rejectedTaste: { candyName, rejectedAt: Date.now() },
      };
      info(
        `🔒 Dégustation refusée pour ${target.name} : « ${candyName} » reste bloqué et secret.`
      );
    }

    const list = [...tableData.pjs];
    list[pjIdx] = {
      ...target,
      candyBox: nextBox,
      dmPatchAt: Date.now(),
    };
    onUpdateTableData({ ...tableData, pjs: list });
  };

  // File d'attente des demandes d'accès Compagnon / Familier envoyées par les PJ
  const pendingFamilierRequests = React.useMemo(() => {
    return tableData.pjs
      .map((pj, pjIdx) => {
        if (pj.isFamilier) return null;
        const req = pj.familierAccess?.pendingRequest;
        if (!req || !req.requestedAt) return null;
        const presetObj = req.presetId
          ? findFamilierPresetById(req.presetId) || null
          : null;
        return {
          pj,
          pjIdx,
          requestedAt: req.requestedAt,
          presetObj,
          presetName: req.presetName || presetObj?.name || null,
          note: req.note || '',
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => a.requestedAt - b.requestedAt);
  }, [tableData.pjs]);

  const handleResolveFamilierRequest = (
    pjIdx: number,
    approve: boolean,
    autoLinkPreset: boolean = false
  ) => {
    if (pjIdx < 0 || pjIdx >= tableData.pjs.length) return;
    const target = tableData.pjs[pjIdx];
    const req = target.familierAccess?.pendingRequest;
    const now = Date.now();

    let nextPjs = [...tableData.pjs];

    if (approve) {
      let createdFam: Character | null = null;
      if (autoLinkPreset && req?.presetId) {
        const preset = findFamilierPresetById(req.presetId);
        if (preset) {
          createdFam = createFamilierFromPreset(
            preset,
            {
              id: target.id,
              name: target.name,
            },
            gameSystem
          );
        }
      }

      nextPjs[pjIdx] = {
        ...target,
        ...(createdFam ? { familiers: [...(target.familiers || []), createdFam] } : {}),
        familierAccess: {
          unlocked: true,
          pendingRequest: null,
          rejectedAt: null,
        },
        dmPatchAt: now,
      };
      if (createdFam) {
        nextPjs.push(createdFam);
      }

      success(
        createdFam
          ? `🔓 Accès Compagnon / Familier accordé à ${target.name} et « ${createdFam.name} » lié à sa fiche !`
          : `🔓 Onglet Compagnon / Familier déverrouillé pour ${target.name} !`
      );
    } else {
      nextPjs[pjIdx] = {
        ...target,
        familierAccess: {
          unlocked: Boolean(target.familierAccess?.unlocked),
          pendingRequest: null,
          rejectedAt: now,
        },
        dmPatchAt: now,
      };
      info(`🔒 Demande de Compagnon / Familier refusée pour ${target.name}.`);
    }

    onUpdateTableData({ ...tableData, pjs: nextPjs });
  };

  const handleTogglePjFamilierLock = (pjIdx: number) => {
    if (pjIdx < 0 || pjIdx >= tableData.pjs.length) return;
    const target = tableData.pjs[pjIdx];
    const currentlyUnlocked = Boolean(target.familierAccess?.unlocked);
    const nextUnlocked = !currentlyUnlocked;
    const list = [...tableData.pjs];
    list[pjIdx] = {
      ...target,
      familierAccess: {
        unlocked: nextUnlocked,
        pendingRequest: null,
        rejectedAt: null,
      },
      dmPatchAt: Date.now(),
    };
    onUpdateTableData({ ...tableData, pjs: list });
    info(
      nextUnlocked
        ? `🔓 Accès Compagnon / Familier ouvert pour ${target.name}.`
        : `🔒 Fiche Compagnon / Familier recadenassée pour ${target.name}.`
    );
  };

  const handleRollRandomLoot = () => {
    const pool = orderedLootCatalog.filter((it) => {
      if (lootCategoryFilter !== 'all' && it.lootCategoryGroup !== lootCategoryFilter) return false;
      if (lootSearch && !(it.n + (it.desc || '') + (it.props || '') + (it.cat || '')).toLowerCase().includes(lootSearch.toLowerCase())) return false;
      return true;
    });

    if (pool.length === 0) {
      warning('Aucun butin ne correspond aux critères de filtre.');
      return;
    }

    const randomIndex = Math.floor(Math.random() * pool.length);
    const selectedItem = pool[randomIndex];
    const rollEntry = {
      item: selectedItem,
      rollNumber: randomIndex + 1,
      date: new Date().toLocaleTimeString(),
    };

    setRolledLoot(rollEntry);
    setLootHistory((prev) => [rollEntry, ...prev.slice(0, 8)]);
  };

  const getRecipientKey = (p: Character) => p.id || p.name;

  const selectedLootRecipients = React.useMemo(
    () => tableData.pjs.filter((p) => targetPjIdsForLoot.includes(getRecipientKey(p))),
    [tableData.pjs, targetPjIdsForLoot]
  );

  const toggleTargetPjId = (pid: string) => {
    setTargetPjIdsForLoot((prev) =>
      prev.includes(pid) ? prev.filter((id) => id !== pid) : [...prev, pid]
    );
  };

  const selectAllTargetPjs = () => {
    setTargetPjIdsForLoot(tableData.pjs.map(getRecipientKey));
  };

  const clearTargetPjs = () => {
    setTargetPjIdsForLoot([]);
  };

  const getGiftButtonLabel = (compact = false) => {
    if (selectedLootRecipients.length === 0) {
      return compact ? '+ Choisir PJ/PNJ' : '+ Choisir PJ/PNJ & Donner';
    }
    if (selectedLootRecipients.length === 1) {
      return compact
        ? `+ ${selectedLootRecipients[0].name}`
        : `+ Donner à ${selectedLootRecipients[0].name}`;
    }
    return compact
      ? `+ ${selectedLootRecipients.length} PJ/PNJ`
      : `+ Donner à ${selectedLootRecipients.length} PJ/PNJ`;
  };

  const renderRecipientMultiSelector = (title = 'Destinataires (PJ & PNJ)') => (
    <div className="bg-[var(--co-inset)] border border-[var(--co-border)] rounded-xl p-2.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-[var(--co-accent-bright)]">
          {title} — {selectedLootRecipients.length}/{tableData.pjs.length} sélectionné(s) :
        </span>
        {tableData.pjs.length > 0 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={selectAllTargetPjs}
              className="px-2 py-0.5 rounded bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-[10px] font-bold text-[var(--co-accent-bright)] cursor-pointer"
            >
              Tout sélectionner
            </button>
            <button
              type="button"
              onClick={clearTargetPjs}
              className="px-2 py-0.5 rounded bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-[10px] font-semibold text-[var(--co-muted)] cursor-pointer"
            >
              Tout désélectionner
            </button>
          </div>
        )}
      </div>

      {tableData.pjs.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {tableData.pjs.map((p) => {
            const pid = getRecipientKey(p);
            const checked = targetPjIdsForLoot.includes(pid);
            return (
              <label
                key={pid}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs cursor-pointer transition-colors ${
                  checked
                    ? 'bg-[#1c2e16] border-[#6fa85b] text-[var(--co-text)]'
                    : 'bg-[var(--co-inset)] border-[var(--co-border-subtle)] text-[var(--co-text-soft)] hover:border-[var(--co-border-strong)]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleTargetPjId(pid)}
                  className="w-3.5 h-3.5 accent-[#6fa85b] cursor-pointer"
                />
                <span className="font-semibold">{p.name}</span>
                <span
                  className={`text-[9px] px-1 rounded font-bold ${
                    p.isPnj
                      ? 'bg-[#1e3a5f] text-[#93c5fd]'
                      : 'bg-[var(--co-accent-bg)] text-[var(--co-accent-bright)]'
                  }`}
                >
                  {p.isPnj ? 'PNJ' : 'PJ'}
                </span>
              </label>
            );
          })}
        </div>
      ) : (
        <p className="text-[11px] text-[var(--co-muted)] italic">Aucun PJ ou PNJ dans le groupe.</p>
      )}
    </div>
  );

  const handleGiveLootToPj = (item: Equipment, pjIds?: string[]) => {
    const targetIds = pjIds && pjIds.length > 0 ? pjIds : targetPjIdsForLoot;
    if (targetIds.length === 0) {
      if (tableData.pjs.length === 0) {
        warning('Aucun PJ ou PNJ dans le groupe pour recevoir cet objet.');
        return;
      }
      setModalRecipientIds([]);
      setPendingGiftItem(item);
      return;
    }

    const grantedNames: string[] = [];
    const updatedPjs = tableData.pjs.map((targetPj) => {
      const pid = getRecipientKey(targetPj);
      if (!targetIds.includes(pid)) return targetPj;
      grantedNames.push(targetPj.name);

      const inv = [...(targetPj.inventaire || [])];

      if (item.isPack || item.n.includes('Pack')) {
        const packElements = [
          { n: 'Sac à dos renforcé', q: 1, desc: 'Toile imperméabilisée', note: 'Rangement principal' },
          { n: 'Corde (15 m) & grappin', q: 1, desc: "Chanvre solide avec crochet d'acier", note: 'Attachée sous le sac' },
          { n: 'Paillasse portable & couverture', q: 1, desc: 'Couchage rembourré et couverture chaude', note: 'Roulée' },
          { n: 'Torches de résine', q: 5, desc: "1h d'éclairage à 10 m", isConsumable: true, note: "Plein d'amadou" },
          { n: 'Briquet à silex et amadou', q: 1, desc: 'Allume un feu rapidement', note: 'Poche étanche' },
          { n: 'Rations de voyage (1 sem.)', q: 7, desc: 'Vivres de longue conservation', isConsumable: true, note: '1 portion/jour' },
          { n: "Gourde d'eau en cuir (1L)", q: 1, desc: "Pleine d'eau fraîche", isConsumable: true, note: 'Ceinture' },
          { n: 'Potion de soins légers', q: 1, desc: 'Rend immédiatement 1d8 PV', isConsumable: true, note: 'Urgence' },
        ];
        packElements.forEach((pItem) => {
          const existIdx = inv.findIndex((x) => x.n === pItem.n);
          if (existIdx !== -1) {
            inv[existIdx] = { ...inv[existIdx], q: (inv[existIdx].q || 1) + pItem.q };
          } else {
            inv.push({ ...pItem });
          }
        });
        return { ...targetPj, inventaire: inv };
      }

      const existIdx = inv.findIndex((x) => x.n === item.n);
      const richDesc = [
        item.dm ? `DM ${item.dm}${item.crit ? ` (Crit ${item.crit})` : ''}` : '',
        item.def !== undefined ? `+${item.def} DEF` : '',
        item.desc || item.props || '',
      ]
        .filter(Boolean)
        .join(' • ');

      if (existIdx !== -1) {
        inv[existIdx] = { ...inv[existIdx], q: (inv[existIdx].q || 1) + (item.q || 1) };
      } else {
        inv.push({
          n: item.n,
          desc: richDesc,
          q: item.q || 1,
          isConsumable: !!item.isConsumable || !!item.effetSecondaire,
          note: item.effetSecondaire
            ? `Effet : ${item.effetSecondaire}`
            : item.source === 'tharnea'
            ? 'Codex Tharnéa'
            : item.cat || '',
        });
      }

      let updatedArmes = targetPj.armes || [];
      if (item.dm) {
        const alreadyArmed = updatedArmes.some(
          (w) => w.n.trim().toLowerCase() === item.n.trim().toLowerCase()
        );
        if (!alreadyArmed) {
          updatedArmes = [
            ...updatedArmes,
            {
              n: item.n,
              t: item.cat?.includes('Distance')
                ? 'Distance'
                : item.cat?.includes('Poudre')
                ? 'Poudre'
                : 'Contact',
              dm: item.dm,
              crit: item.crit || '20',
              por: item.por || (item.cat?.includes('Distance') ? '30 m' : 'Contact'),
              props: item.props || item.desc || '',
              note: item.source === 'tharnea' ? 'Codex Tharnéa' : '',
            },
          ];
        }
      }

      // Auto-équipement complet pour les PNJ (le MJ garde le contrôle rationnel ensuite)
      let nextArm = targetPj.arm;
      let nextBou = targetPj.bou;
      if (targetPj.isPnj) {
        const catLower = (item.cat || '').toLowerCase();
        const nameLower = (item.n || '').toLowerCase();
        if (catLower.includes('bouclier') || nameLower.includes('bouclier')) {
          nextBou = item.n;
        } else if (item.def !== undefined || catLower.includes('armure')) {
          nextArm = item.n;
        }
      }

      // Gestion dédiée de la Boîte à Bonbons de l'Obscure (4x12 = 48 bonbons)
      let nextCandyBox = targetPj.candyBox;
      const isCandyBox =
        item.n.includes('Boîte à Bonbons') || item.n.includes('Boite a Bonbons');
      if (isCandyBox) {
        const allCandies = THARNEA_ARTIFACTS.filter((a) => a.cat === 'Bonbon Alchimique').map(
          (c) => c.n
        );
        const counts: Record<string, number> = {};
        allCandies.forEach((cn) => {
          counts[cn] = 4;
        });
        nextCandyBox = {
          unlocked: revealCandyBoxOnGrant,
          counts,
          tasted: revealCandyBoxOnGrant ? allCandies : [],
        };
      } else if (item.cat === 'Bonbon Alchimique' && nextCandyBox) {
        if (!nextCandyBox.tasted.includes(item.n)) {
          nextCandyBox = {
            ...nextCandyBox,
            tasted: [...nextCandyBox.tasted, item.n],
          };
        }
      }

      return {
        ...targetPj,
        arm: nextArm,
        bou: nextBou,
        inventaire: inv,
        armes: updatedArmes,
        ...(nextCandyBox ? { candyBox: nextCandyBox } : {}),
      };
    });

    if (grantedNames.length === 0) {
      warning('Personnage(s) destinataire(s) introuvable(s).');
      return;
    }

    onUpdateTableData({ ...tableData, pjs: updatedPjs });
    const summaryNames =
      grantedNames.length <= 3
        ? grantedNames.join(', ')
        : `${grantedNames.length} personnages (${grantedNames.slice(0, 2).join(', ')}...)`;
    const isCandyBoxItem =
      item.n.includes('Boîte à Bonbons') || item.n.includes('Boite a Bonbons');
    if (isCandyBoxItem) {
      success(
        `🎁 "${item.n}" (48 bonbons) octroyée à ${summaryNames} (${
          revealCandyBoxOnGrant ? 'ouverte & 12 effets révélés' : 'coffret scellé, effets masqués'
        }) !`
      );
    } else {
      success(`🎁 "${item.n}" octroyé à ${summaryNames} !`);
    }
  };

  const requestGiveEquipmentToPj = (item: Equipment) => {
    if (tableData.pjs.length === 0) {
      warning('Aucun PJ ou PNJ dans le groupe pour recevoir cet objet.');
      return;
    }
    if (targetPjIdsForLoot.length > 0) {
      handleGiveLootToPj(item, targetPjIdsForLoot);
    } else {
      setModalRecipientIds([]);
      setPendingGiftItem(item);
    }
  };

  // ==================== COMBAT ACTIONS ====================
  const sortByInitDesc = (a: Combatant, b: Combatant) => {
    const av = a.init === null || a.init === undefined ? -9999 : a.init;
    const bv = b.init === null || b.init === undefined ? -9999 : b.init;
    return bv - av;
  };

  // Groupe de combattants à jouer ensemble (tous les non-joués partageant la plus haute initiative courante)
  const activeTurnGroup = React.useMemo(() => {
    const firstUnacted = tableData.combatants.find((c) => !c.actedInRound);
    if (!firstUnacted) return [] as Combatant[];
    if (firstUnacted.init !== null && firstUnacted.init !== undefined) {
      return tableData.combatants.filter(
        (c) => !c.actedInRound && c.init === firstUnacted.init
      );
    }
    return [firstUnacted];
  }, [tableData.combatants]);

  const activeTurnIds = React.useMemo(
    () => new Set(activeTurnGroup.map((c) => c.id)),
    [activeTurnGroup]
  );

  const rollOneInit = (index: number) => {
    const list = [...tableData.combatants];
    const c = list[index];
    const d20 = Math.floor(Math.random() * 20) + 1;
    list[index] = {
      ...c,
      lastRoll: d20,
      init: d20 + (c.baseInit || 10),
    };
    onUpdateTableData({ ...tableData, combatants: list });
  };

  const rollAllInit = () => {
    const list = tableData.combatants.map((c) => {
      const d20 = Math.floor(Math.random() * 20) + 1;
      return {
        ...c,
        lastRoll: d20,
        init: d20 + (c.baseInit || 10),
        actedInRound: false,
      };
    });
    list.sort(sortByInitDesc);
    setCombatRound(1);
    onUpdateTableData({ ...tableData, combatants: list });
    info('Toutes les initiatives ont été lancées et triées (Round 1).');
  };

  const rollMonstersInit = () => {
    const list = tableData.combatants.map((c) => {
      if (!c.isPj) {
        const d20 = Math.floor(Math.random() * 20) + 1;
        return {
          ...c,
          lastRoll: d20,
          init: d20 + (c.baseInit || 10),
          actedInRound: false,
        };
      }
      return c;
    });
    list.sort(sortByInitDesc);
    onUpdateTableData({ ...tableData, combatants: list });
    info('Initiatives des monstres lancées et triées.');
  };

  const sortCombatantsByInit = () => {
    const list = [...tableData.combatants].sort(sortByInitDesc);
    onUpdateTableData({ ...tableData, combatants: list });
  };

  const handleClearPjInit = () => {
    const list = tableData.combatants.map((c) =>
      c.isPj ? { ...c, init: null, lastRoll: undefined, actedInRound: false } : { ...c, actedInRound: false }
    );
    list.sort(sortByInitDesc);
    setCombatRound(1);
    onUpdateTableData({ ...tableData, combatants: list });
    info('Initiatives des PJ remises à vide.');
  };

  const handleApplyQuickInit = (
    updates: Record<string, { init: number | null; lastRoll?: number }>,
    sortAfter: boolean
  ) => {
    let list = tableData.combatants.map((c) => {
      const upd = updates[c.id];
      if (!upd) return { ...c, actedInRound: false };
      return {
        ...c,
        init: upd.init,
        lastRoll: upd.lastRoll !== undefined ? upd.lastRoll : upd.init === null ? undefined : c.lastRoll,
        actedInRound: false,
      };
    });
    if (sortAfter) {
      list = [...list].sort(sortByInitDesc);
    }
    setCombatRound(1);
    onUpdateTableData({ ...tableData, combatants: list });
    success(sortAfter ? 'Initiatives enregistrées et piste triée !' : 'Initiatives enregistrées.');
  };

  const handleFinishTurn = (clickedCombatant?: Combatant) => {
    if (tableData.combatants.length === 0) return;

    const target = clickedCombatant || activeTurnGroup[0];
    if (!target) return;

    // Si plusieurs combattants ont le même chiffre d'initiative (non nul), ils jouent et sont traités ensemble
    const groupIds = new Set<string>();
    if (target.init !== null && target.init !== undefined) {
      tableData.combatants.forEach((c) => {
        if (!c.actedInRound && c.init === target.init) {
          groupIds.add(c.id);
        }
      });
    }
    if (groupIds.size === 0) {
      groupIds.add(target.id);
    }

    const remaining: Combatant[] = [];
    const finishedGroup: Combatant[] = [];
    tableData.combatants.forEach((c) => {
      if (groupIds.has(c.id)) {
        finishedGroup.push({ ...c, actedInRound: true });
      } else {
        remaining.push(c);
      }
    });

    const combined = [...remaining, ...finishedGroup];
    const allDone = combined.every((c) => c.actedInRound);

    if (allDone) {
      const nextRound = combatRound + 1;
      const resetForNewRound = combined
        .map((c) => ({ ...c, actedInRound: false }))
        .sort(sortByInitDesc);
      setCombatRound(nextRound);
      onUpdateTableData({ ...tableData, combatants: resetForNewRound });
      info(`🔔 Round ${nextRound} commencé ! Ordre d'initiative prêt.`);
    } else {
      onUpdateTableData({ ...tableData, combatants: combined });
    }
  };

  const handleResetRound = () => {
    const resetList = tableData.combatants
      .map((c) => ({ ...c, actedInRound: false }))
      .sort(sortByInitDesc);
    setCombatRound(1);
    onUpdateTableData({ ...tableData, combatants: resetList });
    info('Compteur remis au Round 1.');
  };

  const handleRemoveKoMonsters = () => {
    const koCount = tableData.combatants.filter((c) => !c.isPj && c.hp <= 0).length;
    if (koCount === 0) {
      info('Aucun adversaire KO (0 PV) à retirer.');
      return;
    }
    const kept = tableData.combatants.filter((c) => c.isPj || c.hp > 0);
    onUpdateTableData({ ...tableData, combatants: kept });
    success(`🧹 ${koCount} adversaire${koCount > 1 ? 's' : ''} KO retiré${koCount > 1 ? 's' : ''} de la piste.`);
  };

  const handleDuplicateMonsterCombatant = (c: Combatant) => {
    const baseName = (c.monsterRefName || c.n.replace(/\s+#\d+$/, '')).trim();
    const sameBase = tableData.combatants.filter(
      (item) => (item.monsterRefName || item.n.replace(/\s+#\d+$/, '')).trim().toLowerCase() === baseName.toLowerCase()
    );
    const nextNum = sameBase.length + 1;
    const copy: Combatant = {
      ...c,
      id: 'm_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      n: `${baseName} #${nextNum}`,
      hp: c.hpMax,
      actedInRound: false,
      monsterRefName: baseName,
    };
    const idx = tableData.combatants.indexOf(c);
    const list = [...tableData.combatants];
    list.splice(idx + 1, 0, copy);
    onUpdateTableData({ ...tableData, combatants: list });
    success(`« ${copy.n} » ajouté au combat !`);
  };

  const clearCombat = () => {
    setConfirmClearCombatOpen(true);
  };

  const clearCreaturesOnly = () => {
    const creaturesCount = tableData.combatants.filter((c) => !c.isPj).length;
    if (creaturesCount === 0) {
      info('Aucune créature à retirer de la piste.');
      return;
    }
    setConfirmClearCreaturesOpen(true);
  };

  const executeClearCreaturesOnly = () => {
    const creaturesCount = tableData.combatants.filter((c) => !c.isPj).length;
    const keptPjs = tableData.combatants
      .filter((c) => c.isPj)
      .map((c) => ({ ...c, actedInRound: false }));
    setConfirmClearCreaturesOpen(false);
    setConfirmClearCombatOpen(false);
    setCombatRound(1);
    onUpdateTableData({ ...tableData, combatants: keptPjs });
    success(
      `🧹 ${creaturesCount} créature${creaturesCount > 1 ? 's' : ''} retirée${creaturesCount > 1 ? 's' : ''} — ${keptPjs.length} PJ conservé${keptPjs.length > 1 ? 's' : ''} sur la piste.`
    );
  };

  const alterCombatHp = (index: number, delta: number) => {
    const list = [...tableData.combatants];
    const c = list[index];
    c.hp = Math.max(0, Math.min(c.hpMax, c.hp + delta));

    // S'il est lié à un PJ/PNJ du groupe, synchroniser également le groupe
    const nextPjs = tableData.pjs.map((p) => {
      if (
        (c.pjRefId && p.id === c.pjRefId) ||
        p.id === c.id ||
        (p.name && c.n && p.name.trim().toLowerCase() === c.n.trim().toLowerCase())
      ) {
        return { ...p, hp: c.hp };
      }
      return p;
    });

    onUpdateTableData({ ...tableData, combatants: list, pjs: nextPjs });
  };

  const setCombatHp = (index: number, val: number) => {
    const list = [...tableData.combatants];
    const c = list[index];
    c.hp = Math.max(0, Math.min(c.hpMax, val));

    // S'il est lié à un PJ/PNJ du groupe, synchroniser également le groupe
    const nextPjs = tableData.pjs.map((p) => {
      if (
        (c.pjRefId && p.id === c.pjRefId) ||
        p.id === c.id ||
        (p.name && c.n && p.name.trim().toLowerCase() === c.n.trim().toLowerCase())
      ) {
        return { ...p, hp: c.hp };
      }
      return p;
    });

    onUpdateTableData({ ...tableData, combatants: list, pjs: nextPjs });
  };

  const removeCombatant = (index: number) => {
    const list = [...tableData.combatants];
    list.splice(index, 1);
    onUpdateTableData({ ...tableData, combatants: list });
  };

  const toggleCombatantState = (index: number, stateName: string) => {
    const list = [...tableData.combatants];
    const c = list[index];
    const current = c.etats || [];
    const exists = current.includes(stateName);
    const nextStates = exists ? current.filter((s) => s !== stateName) : [...current, stateName];
    c.etats = nextStates;

    // S'il est lié à un PJ/PNJ du groupe, synchroniser également le groupe
    const nextPjs = tableData.pjs.map((p) => {
      if (
        (c.pjRefId && p.id === c.pjRefId) ||
        p.id === c.id ||
        (p.name && c.n && p.name.trim().toLowerCase() === c.n.trim().toLowerCase())
      ) {
        return { ...p, etats: nextStates };
      }
      return p;
    });
    onUpdateTableData({ ...tableData, combatants: list, pjs: nextPjs });
  };

  const handleSavePnj = (pnjChar: Character | null, combatant: Combatant | null) => {
    const nextPjs = pnjChar ? [...tableData.pjs, pnjChar] : tableData.pjs;
    const nextCombatants = combatant ? [...tableData.combatants, combatant] : tableData.combatants;
    onUpdateTableData({ ...tableData, pjs: nextPjs, combatants: nextCombatants });
    const createdName = pnjChar?.name || combatant?.n || 'PNJ';
    success(`🤝 PNJ « ${createdName} » créé et intégré !`);
  };

  const handleSaveFamilier = (famChar: Character, combatant: Combatant | null, isEdit: boolean) => {
    const existingIdx = tableData.pjs.findIndex((p) => p.id === famChar.id);
    const now = Date.now();
    const nextPjs = [...tableData.pjs].map((p) => {
      if (
        !p.isFamilier &&
        ((famChar.masterId && p.id === famChar.masterId) ||
          (famChar.masterName &&
            (p.name || '').trim().toLowerCase() === famChar.masterName.trim().toLowerCase()))
      ) {
        return { ...p, dmPatchAt: now };
      }
      return p;
    });
    if (existingIdx >= 0) {
      nextPjs[existingIdx] = famChar;
    } else {
      nextPjs.push(famChar);
    }

    let nextCombatants = [...tableData.combatants];
    const existingCmbIdx = nextCombatants.findIndex(
      (c) => c.pjRefId === famChar.id || c.id === famChar.id
    );
    const st = calcStats(famChar, famChar.system || gameSystem);
    const computedHpMax = famChar.hpMaxManual || famChar.hpMaxAuto || famChar.hpBase || 8;
    const computedDef = st ? st.def : famChar.defManual ?? 12;

    if (existingCmbIdx >= 0) {
      nextCombatants[existingCmbIdx] = {
        ...nextCombatants[existingCmbIdx],
        n: famChar.name,
        hp: famChar.hp,
        hpMax: computedHpMax,
        def: computedDef,
        baseInit: (famChar.base?.DEX || 10) + (famChar.rb?.DEX || 0),
        etats: famChar.etats || [],
        isPnj: true,
        isFamilier: true,
        masterName: famChar.masterName,
        notes: `${famChar.familierEspece || 'Compagnon'} Niv. ${famChar.level}${
          famChar.masterName ? ` • Maître : ${famChar.masterName}` : ''
        }`,
      };
    } else if (combatant) {
      nextCombatants = [...nextCombatants, combatant];
    }

    onUpdateTableData({ ...tableData, pjs: nextPjs, combatants: nextCombatants });
    setEditingFamilier(null);
    setFamilierDefaultMaster(null);
    success(
      isEdit
        ? `🐾 « ${famChar.name} » mis à jour !`
        : `🐾 « ${famChar.name} » créé${famChar.masterName ? ` et lié à ${famChar.masterName}` : ''} !`
    );
  };

  const handleChangeFamilierMaster = (famId: string, masterKey: string) => {
    const master = masterKey
      ? tableData.pjs.find((m) => !m.isFamilier && (m.id === masterKey || m.name === masterKey))
      : undefined;
    const fam = tableData.pjs.find((p) => p.id === famId || p.name === famId);
    const now = Date.now();

    const nextPjs = tableData.pjs.map((p) => {
      if (p.id === famId || p.name === famId) {
        const roleLabel = p.rolePnj === 'Compagnon' ? 'Compagnon' : 'Familier';
        return {
          ...p,
          masterId: master ? master.id : undefined,
          masterName: master ? master.name : undefined,
          player: master ? `${roleLabel} de ${master.name}` : `${roleLabel} (Disponible)`,
        };
      }
      if (
        !p.isFamilier &&
        ((master && (p.id === master.id || p.name === master.name)) ||
          (fam && ((fam.masterId && p.id === fam.masterId) || (fam.masterName && p.name === fam.masterName))))
      ) {
        return { ...p, dmPatchAt: now };
      }
      return p;
    });

    const nextCombatants = tableData.combatants.map((c) => {
      if (c.pjRefId !== famId && c.id !== famId) return c;
      return {
        ...c,
        masterName: master ? master.name : undefined,
      };
    });

    onUpdateTableData({ ...tableData, pjs: nextPjs, combatants: nextCombatants });
    if (fam) {
      info(
        master
          ? `🔗 « ${fam.name} » est désormais lié à ${master.name}.`
          : `🔓 « ${fam.name} » est désormais libre (sans maître lié).`
      );
    }
  };

  const handleQuickSpawnPresetFamilier = (
    presetIndex: number,
    master?: { id?: string; name?: string } | null
  ) => {
    const preset = activeFamiliersPresets[presetIndex];
    if (!preset) return;
    const newFam = createFamilierFromPreset(preset, master || null, gameSystem);
    const now = Date.now();
    const nextPjs = tableData.pjs.map((p) => {
      if (
        master &&
        !p.isFamilier &&
        ((master.id && p.id === master.id) || (master.name && p.name === master.name))
      ) {
        return { ...p, dmPatchAt: now };
      }
      return p;
    });
    onUpdateTableData({ ...tableData, pjs: [...nextPjs, newFam] });
    success(
      `🐾 « ${newFam.name} » ajouté au groupe${master?.name ? ` et lié à ${master.name}` : ''} !`
    );
  };

  const handleAddCustomCombatant = () => {
    if (!newCombatantName.trim()) {
      warning('Veuillez spécifier un nom pour le combattant.');
      return;
    }
    const newC: Combatant = {
      id: 'c_' + Date.now(),
      n: newCombatantName.trim(),
      isPj: newCombatantIsPj,
      hp: newCombatantHp,
      hpMax: newCombatantHp,
      def: newCombatantDef,
      baseInit: newCombatantInit,
      init: newCombatantInit,
      notes: newCombatantNotes.trim(),
    };
    onUpdateTableData({
      ...tableData,
      combatants: [...tableData.combatants, newC],
    });
    setIsAddCombatantOpen(false);
    setNewCombatantName('');
    setNewCombatantNotes('');
    success(`« ${newC.n} » ajouté à la piste de combat.`);
  };

  // Add monster(s) to combat (avec sélecteur de quantité)
  const addMonsterToCombat = (m: Monster, quantity: number = 1) => {
    const count = Math.max(1, Math.min(20, Math.floor(quantity || 1)));
    const existingSame = tableData.combatants.filter(
      (c) => (c.monsterRefName || c.n.replace(/\s+#\d+$/, '')).trim().toLowerCase() === m.n.trim().toLowerCase()
    ).length;

    const newEntries: Combatant[] = [];
    for (let i = 0; i < count; i++) {
      const idxNum = existingSame + i + 1;
      const shouldNumber = count > 1 || existingSame > 0;
      newEntries.push({
        id: 'm_' + Date.now() + '_' + i + '_' + Math.random().toString(36).substring(2, 6),
        n: shouldNumber ? `${m.n} #${idxNum}` : m.n,
        isPj: false,
        hp: m.pv,
        hpMax: m.pv,
        def: m.def,
        baseInit: m.init,
        init: m.init,
        notes: `${m.att} | ${m.traits}`,
        monsterRefName: m.n,
      });
    }

    onUpdateTableData({
      ...tableData,
      combatants: [...tableData.combatants, ...newEntries],
    });
    success(
      count > 1
        ? `⚔️ ${count} × « ${m.n} » ajoutés à la piste de combat !`
        : `⚔️ « ${m.n} » ajouté à la piste de combat !`
    );
  };

  const pushPjCombatant = (pj: Character) => {
    const hpMax = pj.hpMaxManual || pj.hpMaxAuto || pj.hpBase || 10;
    const st = calcStats(pj, pj.system || gameSystem);
    const defVal = st ? st.def : 10 + getMod((pj.base?.DEX || 10) + (pj.rb?.DEX || 0));
    const newC: Combatant = {
      id: 'pj_cmb_' + Date.now() + '_' + Math.random().toString(36).substring(2, 5),
      n: pj.name || 'Héros',
      isPj: true,
      isPnj: Boolean(pj.isPnj),
      isFamilier: Boolean(pj.isFamilier),
      masterName: pj.masterName,
      hp: pj.hp ?? hpMax,
      hpMax: hpMax,
      def: defVal,
      baseInit: (pj.base?.DEX || 10) + (pj.rb?.DEX || 0),
      init: null,
      notes: pj.isFamilier
        ? `${pj.familierEspece || 'Familier'} Niv. ${pj.level || 1}${pj.masterName ? ` • Maître : ${pj.masterName}` : ''}`
        : `${pj.profil || (isHp ? 'eleve-polyvalent' : isCoc ? 'detective' : 'guerrier')} Niv. ${pj.level || 1} (${pj.race || (isHp ? 'gryffondor' : isCoc ? 'urbain' : 'humain')})`,
      pjRefId: pj.id,
      etats: pj.etats || [],
    };
    onUpdateTableData({
      ...tableData,
      combatants: [...tableData.combatants, newC],
    });
    success(`"${pj.name || 'Héros'}" envoyé au combat !`);
  };

  // Send PJ to combat
  const sendPjToCombat = (pj: Character) => {
    const existing = tableData.combatants.find((c) => c.pjRefId === pj.id || c.n === pj.name);
    if (existing) {
      setConfirmDuplicatePj(pj);
      return;
    }
    pushPjCombatant(pj);
  };

  const addAllPjToCombat = () => {
    if (!tableData.pjs.length) {
      warning("Aucun personnage n'est présent dans le groupe.");
      return;
    }
    const combatantsToAdd: Combatant[] = tableData.pjs.map((p, idx) => {
      const hpMax = p.hpMaxManual || p.hpMaxAuto || p.hpBase || 10;
      const st = calcStats(p, p.system || gameSystem);
      const defVal = st ? st.def : 10 + getMod((p.base?.DEX || 10) + (p.rb?.DEX || 0));
      return {
        id: 'pj_cmb_' + (p.id || idx) + '_' + Date.now() + '_' + idx,
        n: p.name || `Héros ${idx + 1}`,
        isPj: true,
        isPnj: Boolean(p.isPnj),
        isFamilier: Boolean(p.isFamilier),
        masterName: p.masterName,
        hp: p.hp ?? hpMax,
        hpMax: hpMax,
        def: defVal,
        baseInit: (p.base?.DEX || 10) + (p.rb?.DEX || 0),
        init: null,
        notes: p.isFamilier
          ? `${p.familierEspece || 'Familier'} Niv. ${p.level || 1}${p.masterName ? ` • Maître : ${p.masterName}` : ''}`
          : `${p.profil || (isHp ? 'eleve-polyvalent' : isCoc ? 'detective' : 'guerrier')} Niv. ${p.level || 1} (${p.race || (isHp ? 'gryffondor' : isCoc ? 'urbain' : 'humain')})`,
        pjRefId: p.id,
        etats: p.etats || [],
      };
    });
    onUpdateTableData({
      ...tableData,
      combatants: [...tableData.combatants, ...combatantsToAdd],
    });
    setActiveTab('combat');
    success(`${combatantsToAdd.length} personnages envoyés au combat (initiatives prêtes à saisir) !`);
  };

  // Master Save & Load
  const handleSaveMaster = () => {
    const a = document.createElement('a');
    a.href =
      'data:application/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify(tableData, null, 2));
    a.download = 'Campagne_CO_Master.json';
    a.click();
  };

  const handleLoadMaster = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target?.result as string);
        if (parsed && typeof parsed === 'object') {
          onUpdateTableData({
            ...tableData,
            pjs: parsed.pjs ? sanitizeCharacterList(parsed.pjs) : tableData.pjs,
            combatants: parsed.combatants ? sanitizeCombatantList(parsed.combatants) : tableData.combatants,
            bestiaire: Array.isArray(parsed.bestiaire) ? parsed.bestiaire : tableData.bestiaire,
            equipements: Array.isArray(parsed.equipements) ? parsed.equipements : tableData.equipements,
            regles: Array.isArray(parsed.regles) ? parsed.regles : tableData.regles,
            etats: Array.isArray(parsed.etats) ? parsed.etats : tableData.etats,
            races: Array.isArray(parsed.races) ? parsed.races : tableData.races,
            profils: Array.isArray(parsed.profils) ? parsed.profils : tableData.profils,
            sorts: Array.isArray(parsed.sorts) ? parsed.sorts : tableData.sorts,
          });
          success('Campagne Master restaurée avec succès !');
        }
      } catch (err: any) {
        error('Erreur lors du chargement : ' + err.message);
      }
    };
    reader.readAsText(file);
  };

  // Import multi PJ files
  const handleImportPjFiles = (files: FileList | null) => {
    if (!files || !files.length) return;
    const pjs = [...tableData.pjs];
    let count = 0;
    const fileList = Array.from(files);
    let pending = fileList.length;

    fileList.forEach((f) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const data = JSON.parse(ev.target?.result as string);
          if (data?.name && (data.base || data.profil || data.race)) {
            const parsedSafe = sanitizeCharacter(data);
            const safeHero: Character = {
              ...parsedSafe,
              system: parsedSafe.system || (db.profils.some((pr) => pr.id === parsedSafe.profil) ? gameSystem : undefined),
            };
            const idx = pjs.findIndex((p) => (p.name || '').toLowerCase() === safeHero.name.toLowerCase());
            if (idx >= 0) pjs[idx] = safeHero;
            else pjs.push(safeHero);
            count++;
          }
        } catch (e) {
          console.error(e);
        }
        pending--;
        if (pending === 0) {
          onUpdateTableData({ ...tableData, pjs });
          success(`${count} fiche${count > 1 ? 's' : ''} de PJ importée${count > 1 ? 's' : ''} avec succès !`);
        }
      };
      reader.readAsText(f);
    });
  };

  // Download Offline Standalone MJ HTML App (100% pre-chargé avec toutes les données)
  const handleDownloadOfflineMjHtml = async () => {
    try {
      const res = await fetch('/assets/aistudio/ai_studio_code_a33982d1.html');
      const htmlText = await res.text();
      const fullExportPayload = {
        pjs: tableData.pjs || [],
        combatants: tableData.combatants || [],
        bestiaire: tharneaEnabled ? [...db.bestiaire, ...THARNEA_MONSTERS] : db.bestiaire,
        equipements: tharneaEnabled ? [...db.equipements, ...THARNEA_ARTIFACTS] : db.equipements,
        regles: db.regles,
        etats: db.etats,
        races: db.races,
        profils: db.profils,
        voies: Object.values(db.voies),
        sorts: db.sorts,
      };

      // Remplacement propre du bloc d'initialisation de tableData pour qu'il contienne l'intégralité des données préchargées
      let injectedHtml = htmlText.replace(
        /let tableData = LS\.get\("co_mj_table",\s*\{[\s\S]*?\}\);/,
        `let tableData = ${JSON.stringify(fullExportPayload)};`
      );
      if (injectedHtml === htmlText) {
        injectedHtml = htmlText.replace(
          'let tableData = LS.get("co_mj_table", {',
          `let tableData = ${JSON.stringify(fullExportPayload)}; // pre-injected\nlet _dummy = ({`
        );
      }

      const blob = new Blob([injectedHtml], { type: 'text/html;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `Console_MJ_Chroniques_Oubliees_Complete_Offline.html`;
      a.click();
      success('📥 Console MJ autonome (.html) téléchargée avec tout le Bestiaire et Tharnéa !');
    } catch (err: any) {
      error('Erreur lors du téléchargement : ' + err.message);
    }
  };

  return (
    <div className="max-w-[1400px] mx-auto space-y-2.5">
      {/* MJ Controls Bar (Compact) */}
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        <button
          onClick={handleDownloadOfflineMjHtml}
          className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-[#8b2628] to-[#691c1d] hover:brightness-110 text-[11px] font-bold text-white flex items-center gap-1 shadow-xs cursor-pointer"
          title="Télécharger l'application HTML autonome du MJ pour jouer hors-ligne"
        >
          <Download className="w-3 h-3" /> MJ Offline (.html)
        </button>
        <button
          onClick={handleSaveMaster}
          className="px-2.5 py-1 rounded-lg bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] hover:border-[var(--co-accent)] text-[11px] font-semibold text-[var(--co-accent-bright)] flex items-center gap-1 shadow-xs cursor-pointer"
        >
          <FileDown className="w-3 h-3 text-[var(--co-accent)]" /> Sauvegarder (JSON)
        </button>
        <label className="px-2.5 py-1 rounded-lg bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] hover:border-[var(--co-accent)] text-[11px] font-semibold text-[var(--co-text)] flex items-center gap-1 cursor-pointer shadow-xs">
          <FileUp className="w-3 h-3 text-[var(--co-accent)]" /> Charger Campagne
          <input
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleLoadMaster}
          />
        </label>
      </div>

      {/* Navigation Hiérarchique MJ : 4 Catégories Principales + Sous-catégories contextuelles */}
      {(() => {
        const isCatalogCategory = ['bestiaire', 'equipements', 'loot', 'grimoire', 'tharnea'].includes(activeTab);
        const isReglesCategory = ['regles', 'osgild', 'races', 'profils', 'voies'].includes(activeTab);

        const catalogSubTabs = [
          {
            key: 'bestiaire' as const,
            label: isHp ? 'Créatures & Bestiaire' : 'Bestiaire',
            icon: Skull,
            badge: tharneaEnabled ? db.bestiaire.length + THARNEA_MONSTERS.length : db.bestiaire.length,
          },
          { key: 'equipements' as const, label: isHp ? 'Boutiques & Baguettes' : 'Équipements', icon: Coins, badge: db.equipements.length },
          { key: 'loot' as const, label: 'Table de Butin', icon: Dices, badge: masterLootCatalog.length },
          {
            key: 'grimoire' as const,
            label: isHp ? 'Sortilèges & Potions' : isCoc ? 'Pouvoirs & Rituels' : 'Grimoire DRS',
            icon: Zap,
            badge: db.sorts.length + (db.potions?.length || 0),
          },
          ...(tharneaEnabled
            ? [
                {
                  key: 'tharnea' as const,
                  label: 'Codex Tharnéa',
                  icon: Sparkles,
                  badge: THARNEA_MONSTERS.length + THARNEA_ARTIFACTS.length,
                  isTharnea: true,
                },
              ]
            : []),
        ];

        const reglesSubTabs = [
          { key: 'regles' as const, label: 'Règles & États', icon: BookOpen, badge: db.regles.length + db.etats.length },
          {
            key: 'osgild' as const,
            label: isHp ? 'Monde des Sorciers' : isCoc ? 'Cadres COC' : "Terres d'Osgild",
            icon: Map,
            badge: isHp ? HP_LORE_LOCATIONS.length : isCoc ? COC_SETTING_FRAMES.length : 4,
          },
          {
            key: 'races' as const,
            label: isHp ? 'Maisons & Écoles' : isCoc ? 'Origines' : 'Races',
            icon: Shield,
            badge: db.races.length,
          },
          { key: 'profils' as const, label: isHp ? 'Cursus & Métiers' : 'Profils', icon: Layers, badge: db.profils.length },
          { key: 'voies' as const, label: 'Voies & Rangs', icon: Sparkles, badge: Object.keys(db.voies).length },
        ];

        const navShellClass = 'bg-[var(--co-panel)] border-[var(--co-border)]';

        const activePrimaryBtnClass = isHp
          ? 'bg-gradient-to-r from-[#6b21a8] to-[#4c1d95] text-[#f5d0fe] border border-[#a855f7]/60 shadow-sm'
          : isCoc
          ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white border border-[#38bdf8]/50 shadow-sm'
          : 'bg-gradient-to-r from-[#9c2a2b] to-[#751c1d] text-white shadow-sm';

        return (
          <div className="space-y-1.5">
            {/* Niveau 1 : 4 Catégories Principales */}
            <div className={`grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 rounded-xl border ${navShellClass}`}>
              <button
                type="button"
                onClick={() => selectMjTab('combat')}
                className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'combat'
                    ? activePrimaryBtnClass
                    : 'text-[var(--co-text-soft)] hover:text-white hover:bg-[var(--co-sub)]'
                }`}
              >
                <Swords className="w-4 h-4 shrink-0" />
                <span>Combat &amp; Init</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${activeTab === 'combat' ? 'bg-black/40 text-[var(--co-accent-bright)]' : 'bg-[var(--co-sub)] text-[var(--co-muted)]'}`}>
                  {tableData.combatants.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => selectMjTab('groupe')}
                className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'groupe'
                    ? activePrimaryBtnClass
                    : 'text-[var(--co-text-soft)] hover:text-white hover:bg-[var(--co-sub)]'
                }`}
              >
                <Users className="w-4 h-4 shrink-0" />
                <span>Groupe &amp; PNJ</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${activeTab === 'groupe' ? 'bg-black/40 text-[var(--co-accent-bright)]' : 'bg-[var(--co-sub)] text-[var(--co-muted)]'}`}>
                  {tableData.pjs.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => selectMjTab(isCatalogCategory ? activeTab : lastCatalogTab)}
                className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  isCatalogCategory
                    ? 'bg-gradient-to-r from-[var(--co-accent-bg)] to-[var(--co-sub)] text-[var(--co-accent-bright)] border border-[var(--co-accent)]/60 shadow-sm'
                    : 'text-[var(--co-text-soft)] hover:text-white hover:bg-[var(--co-sub)]'
                }`}
              >
                <Skull className="w-4 h-4 shrink-0" />
                <span>Catalogues</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${isCatalogCategory ? 'bg-black/40 text-[var(--co-accent-bright)]' : 'bg-[var(--co-sub)] text-[var(--co-muted)]'}`}>
                  {catalogSubTabs.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => selectMjTab(isReglesCategory ? activeTab : lastReglesTab)}
                className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  isReglesCategory
                    ? 'bg-gradient-to-r from-[#3a2954] to-[#261a38] text-[#ece1ff] border border-[#7c5cb0]/70 shadow-sm'
                    : 'text-[var(--co-text-soft)] hover:text-white hover:bg-[var(--co-sub)]'
                }`}
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>Règles</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${isReglesCategory ? 'bg-black/40 text-[#dccbff]' : 'bg-[var(--co-sub)] text-[var(--co-muted)]'}`}>
                  {reglesSubTabs.length}
                </span>
              </button>
            </div>

            {/* Niveau 2 : Sous-onglets contextuels pour Catalogues ou Règles */}
            {(isCatalogCategory || isReglesCategory) && (
              <div className="flex flex-wrap items-center gap-1 bg-[var(--co-inset)] px-2 py-1.5 rounded-xl border border-[var(--co-border-subtle)]">
                <span className="text-[10px] uppercase tracking-wider font-bold text-[var(--co-muted)] px-1.5 mr-1">
                  {isCatalogCategory ? 'Catalogues ›' : 'Règles ›'}
                </span>
                {(isCatalogCategory ? catalogSubTabs : reglesSubTabs).map((sub) => {
                  const Icon = sub.icon;
                  const isSubActive = activeTab === sub.key;
                  const isTharnea = 'isTharnea' in sub && sub.isTharnea;
                  return (
                    <button
                      key={sub.key}
                      type="button"
                      onClick={() => selectMjTab(sub.key)}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        isSubActive
                          ? isTharnea
                            ? 'bg-[#581c87] text-[#f5d0fe] border border-[#a855f7] shadow-xs'
                            : isCatalogCategory
                            ? 'bg-[var(--co-accent)] text-[var(--co-accent-fg)] shadow-xs'
                            : 'bg-[#654a93] text-white shadow-xs'
                          : isTharnea
                          ? 'text-[#cbafff] bg-[#22152f]/60 hover:bg-[#2d1a40] border border-[#6b21a8]/40'
                          : 'text-[var(--co-muted)] hover:text-[var(--co-text)] hover:bg-[var(--co-sub)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{sub.label}</span>
                      {sub.badge !== undefined && (
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                            isSubActive ? 'bg-black/30 text-current' : 'bg-[var(--co-sub)] text-[var(--co-muted)]'
                          }`}
                        >
                          {sub.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* ==================== CONTENU DES ONGLETS MJ (PROTÉGÉ) ==================== */}
      <ErrorBoundary
        resetKey={activeTab}
        fallbackTitle={`Erreur d'affichage sur l'onglet « ${activeTab} »`}
        fallbackMessage="Un problème est survenu lors du rendu de cette section. Vous pouvez réessayer ou revenir à Combat & Init sans perdre votre table."
        resetLabel="Réessayer cet onglet"
        onSecondaryAction={() => setActiveTab('combat')}
        secondaryLabel="Revenir à Combat & Init"
      >
      {/* ==================== 1. COMBAT & INITIATIVE ==================== */}
      {activeTab === 'combat' && (
        <div className="space-y-4">
          <div className="bg-[var(--co-panel)] border border-[var(--co-border)] rounded-xl p-4 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h3 className="font-serif-co text-lg font-bold text-[var(--co-accent-bright)]">
                    Piste de Combat &amp; Ordre d&apos;Initiative
                  </h3>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[var(--co-sub)] border border-[var(--co-accent)]/50 text-xs font-bold text-[var(--co-accent-bright)]">
                    Round {combatRound}
                    <button
                      type="button"
                      onClick={handleResetRound}
                      title="Réinitialiser au Round 1"
                      className="text-[var(--co-muted)] hover:text-white cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  </span>
                </div>
                <span className="text-xs text-[var(--co-muted)]">
                  Total engagés : <b className="text-[var(--co-text)]">{tableData.combatants.length}</b>
                  {tableData.combatants.some((c) => !c.isPj && c.hp <= 0) && (
                    <span className="ml-2 text-[#fca5a5]">
                      • {tableData.combatants.filter((c) => !c.isPj && c.hp <= 0).length} adversaire(s) KO
                    </span>
                  )}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsQuickInitOpen(true)}
                  disabled={tableData.combatants.length === 0}
                  className="px-3 py-1.5 bg-gradient-to-r from-[var(--co-accent)] to-[var(--co-accent)] hover:brightness-110 disabled:opacity-40 text-[var(--co-accent-fg)] text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer"
                  title="Ouvrir la fenêtre de saisie rapide des initiatives"
                >
                  <Zap className="w-3.5 h-3.5" /> Saisir Initiatives
                </button>
                <button
                  type="button"
                  onClick={handleClearPjInit}
                  disabled={!tableData.combatants.some((c) => c.isPj)}
                  className="px-2.5 py-1.5 bg-[var(--co-sub)] hover:bg-[var(--co-elev)] disabled:opacity-40 border border-[var(--co-border-strong)] text-[var(--co-accent-bright)] text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
                  title="Remettre toutes les initiatives des PJ à vide"
                >
                  <Eraser className="w-3.5 h-3.5 text-[var(--co-accent)]" /> Init PJ à vide
                </button>
                <button
                  type="button"
                  onClick={rollAllInit}
                  className="px-2.5 py-1.5 bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-accent)]/60 text-[var(--co-accent-bright)] text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer"
                >
                  <Dices className="w-3.5 h-3.5 text-[var(--co-accent)]" /> Lancer TOUT
                </button>
                <button
                  type="button"
                  onClick={rollMonstersInit}
                  className="px-2.5 py-1.5 bg-[#3a2954] hover:bg-[#4d3670] border border-[#654a93] text-[#dccbff] text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer"
                >
                  <Dices className="w-3.5 h-3.5" /> Monstres
                </button>
                <button
                  type="button"
                  onClick={sortCombatantsByInit}
                  className="px-2.5 py-1.5 bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-xs font-semibold text-[var(--co-text)] rounded-lg flex items-center gap-1 cursor-pointer"
                >
                  <ArrowUpDown className="w-3.5 h-3.5" /> Trier
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddCombatantOpen(true)}
                  className="px-2.5 py-1.5 bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-xs font-semibold text-[var(--co-accent-bright)] rounded-lg flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Combattant
                </button>
                {tableData.combatants.some((c) => !c.isPj && c.hp <= 0) && (
                  <button
                    type="button"
                    onClick={handleRemoveKoMonsters}
                    className="px-2.5 py-1.5 bg-[#2a1a12] hover:bg-[#3a2317] border border-[#7c4d2b] text-[#fdba74] text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
                    title="Retirer tous les adversaires tombés à 0 PV"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Retirer KO
                  </button>
                )}
                <button
                  type="button"
                  onClick={clearCreaturesOnly}
                  disabled={!tableData.combatants.some((c) => !c.isPj)}
                  className="px-2.5 py-1.5 bg-[#2e1c14] hover:bg-[#42271b] disabled:opacity-40 border border-[#8a4f2b] text-[#ffd4a8] text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
                  title="Retirer toutes les créatures / ennemis tout en gardant les PJ sur la piste"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Vider créatures
                </button>
                <button
                  type="button"
                  onClick={clearCombat}
                  className="px-2.5 py-1.5 bg-[#381616] hover:bg-[#4d1f1f] border border-[#6d2525] text-[#ff9d9d] text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
                  title="Vider toute la piste de combat (PJ et créatures)"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Vider tout
                </button>
              </div>
            </div>

            {/* Active Turn Banner (gère automatiquement les égalités d'initiative ensemble) */}
            {activeTurnGroup.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl bg-gradient-to-r from-[var(--co-grad-from)] via-[var(--co-inset)] to-[var(--co-inset)] border border-[var(--co-accent)]/60 shadow-sm">
                <div className="flex items-center gap-2.5 flex-wrap text-xs">
                  <span className="px-2 py-0.5 rounded bg-[var(--co-accent)] text-[var(--co-accent-fg)] font-bold uppercase text-[10px] tracking-wider">
                    {activeTurnGroup.length > 1
                      ? `⚡ Jouent ensemble (Init ${activeTurnGroup[0].init})`
                      : `🎯 Tour en cours${
                          activeTurnGroup[0].init !== null && activeTurnGroup[0].init !== undefined
                            ? ` · Init ${activeTurnGroup[0].init}`
                            : ''
                        }`}
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap font-semibold text-[var(--co-accent-bright)]">
                    {activeTurnGroup.map((ag, aIdx) => {
                      const agPj = resolvePjForCombatant(ag);
                      const agCol = ag.isPj ? getPjColor(agPj || { id: ag.pjRefId, name: ag.n }, tableData.pjs) : null;
                      return (
                        <React.Fragment key={ag.id}>
                          {aIdx > 0 && <span className="text-[var(--co-muted)]">+</span>}
                          <span
                            className="inline-flex items-center gap-1"
                            style={{ color: agCol ? agCol.hex : '#fca5a5' }}
                          >
                            {agCol && (
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: agCol.hex }}
                              />
                            )}
                            {ag.n}
                          </span>
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleFinishTurn()}
                  className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-[#2e6f40] to-[#1f4f2d] hover:brightness-110 border border-[#56b870] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm shrink-0 cursor-pointer self-end sm:self-auto"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#86efac]" />
                  <span>
                    {activeTurnGroup.length > 1
                      ? `Tour réalisé (${activeTurnGroup.length} ensemble)`
                      : 'Tour réalisé'}
                  </span>
                </button>
              </div>
            )}

            {/* Filter Bar */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--co-border-subtle)]">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-[var(--co-muted)] absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Filtrer par nom ou notes..."
                  value={combatSearch}
                  onChange={(e) => setCombatSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-xs text-[var(--co-text)] outline-none"
                />
              </div>

              <select
                value={combatFilter}
                onChange={(e) => setCombatFilter(e.target.value as any)}
                className="px-3 py-1.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-xs text-[var(--co-text)] outline-none"
              >
                <option value="all">Tous les combattants</option>
                <option value="pj">PJ uniquement</option>
                <option value="monstre">Monstres uniquement</option>
                <option value="alive">En vie (&gt; 0 PV)</option>
                <option value="ko">Inconscients / Morts (0 PV)</option>
              </select>

              {(combatSearch || combatFilter !== 'all') && (
                <button
                  onClick={() => {
                    setCombatSearch('');
                    setCombatFilter('all');
                  }}
                  className="px-2.5 py-1 text-xs text-[var(--co-muted)] hover:text-[var(--co-text)]"
                >
                  Effacer
                </button>
              )}
            </div>
          </div>

          {/* Combatants List */}
          <div className="space-y-2.5">
            {tableData.combatants
              .filter((c) => {
                const matchQ = ((c.n || '') + (c.notes || '')).toLowerCase().includes(combatSearch.toLowerCase());
                let matchF = true;
                if (combatFilter === 'pj') matchF = !!c.isPj;
                else if (combatFilter === 'monstre') matchF = !c.isPj;
                else if (combatFilter === 'alive') matchF = c.hp > 0;
                else if (combatFilter === 'ko') matchF = c.hp <= 0;
                return matchQ && matchF;
              })
              .map((c, idx) => {
                const globalIdx = tableData.combatants.indexOf(c);
                const pct = Math.max(0, Math.min(100, Math.round((100 * c.hp) / Math.max(1, c.hpMax))));
                const barCol = pct > 50 ? '#6fa85b' : pct > 25 ? '#c97d32' : '#cf5544';
                const matchedPj = resolvePjForCombatant(c);
                const isCombatantFamilier = Boolean(c.isFamilier || matchedPj?.isFamilier);
                const isCombatantPnj = Boolean(c.isPnj || matchedPj?.isPnj) && !isCombatantFamilier;
                const combatantMasterName = c.masterName || matchedPj?.masterName;
                const pjCol =
                  c.isPj && !isCombatantFamilier && !isCombatantPnj
                    ? getPjColor(matchedPj || { id: c.pjRefId, name: c.n }, tableData.pjs)
                    : null;
                const isActiveTurn = activeTurnIds.has(c.id);
                const isTiedGroup = isActiveTurn && activeTurnGroup.length > 1;

                const pjStats = matchedPj ? calcStats(matchedPj, matchedPj.system || gameSystem) : null;
                const pmMax = matchedPj
                  ? matchedPj.pmMaxManual !== null && matchedPj.pmMaxManual !== undefined
                    ? matchedPj.pmMaxManual
                    : pjStats?.pmMax || 0
                  : 0;
                const pmCurrent = matchedPj
                  ? matchedPj.pm !== undefined && matchedPj.pm !== null
                    ? matchedPj.pm
                    : pmMax
                  : 0;
                const pmPct = pmMax > 0 ? Math.max(0, Math.min(100, Math.round((100 * pmCurrent) / pmMax))) : 0;

                return (
                  <div
                    key={c.id || idx}
                    style={
                      pjCol
                        ? {
                            borderColor: isActiveTurn ? 'var(--co-accent)' : pjCol.borderHex,
                            borderLeftColor: pjCol.hex,
                            backgroundImage: `linear-gradient(${pjCol.softBg}, ${pjCol.softBg})`,
                          }
                        : isActiveTurn
                        ? { borderColor: '#d4a84a' }
                        : undefined
                    }
                    className={`p-3.5 bg-[var(--co-panel)] border-l-4 rounded-xl border border-[var(--co-border)] space-y-2.5 shadow-sm transition-opacity ${
                      isCombatantFamilier
                        ? 'border-l-[#4a8556]'
                        : isCombatantPnj
                        ? 'border-l-[#4d7ca8]'
                        : c.isPj
                        ? 'border-l-[var(--co-accent)]'
                        : 'border-l-[#9c2a2b]'
                    } ${isActiveTurn ? 'ring-1 ring-[var(--co-accent)]/60 shadow-lg' : ''} ${
                      c.actedInRound ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {matchedPj?.portrait && (
                          <img
                            src={matchedPj.portrait}
                            alt={c.n}
                            referrerPolicy="no-referrer"
                            className="w-8 h-8 rounded-lg object-cover border border-[var(--co-accent)]/60 shrink-0 shadow-xs"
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
                          className={`text-xs px-2 py-0.5 rounded font-bold uppercase tracking-wider border ${
                            isCombatantFamilier
                              ? 'bg-[#152d1c] text-[#9ff0b2] border-[#4a8556]'
                              : isCombatantPnj
                              ? 'bg-[#18283a] text-[#7db5ff] border-[#2b4c6f]'
                              : c.isPj
                              ? 'bg-[var(--co-accent-bg)] text-[var(--co-accent-bright)] border-[var(--co-accent)]/40'
                              : 'bg-[#381616] text-[#ff9d9d] border-[#6d2525]'
                          }`}
                        >
                          {isCombatantFamilier
                            ? '🐾 Familier'
                            : isCombatantPnj
                            ? 'PNJ'
                            : c.isPj
                            ? 'PJ'
                            : 'Monstre'}
                        </span>
                        <b
                          className="font-serif-co text-base flex items-center gap-1.5"
                          style={{
                            color: pjCol
                              ? pjCol.hex
                              : isCombatantFamilier
                              ? '#b7f7c7'
                              : isCombatantPnj
                              ? '#cce3ff'
                              : '#ede3d1',
                          }}
                        >
                          {pjCol && (
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: pjCol.hex }}
                              aria-hidden="true"
                            />
                          )}
                          <span>{c.n}</span>
                        </b>
                        {isCombatantFamilier && combatantMasterName && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#102116] text-[#9ff0b2] border border-[#2d5e37] flex items-center gap-1">
                            <Link2 className="w-3 h-3" /> {combatantMasterName}
                          </span>
                        )}

                        {isActiveTurn && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--co-accent)] text-[var(--co-accent-fg)] uppercase tracking-wider">
                            {isTiedGroup ? '⚡ Jouent ensemble' : '🎯 À jouer'}
                          </span>
                        )}
                        {c.actedInRound && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#1a2b1d] text-[#86efac] border border-[#2d5e37]">
                            ✓ Joué (R{combatRound})
                          </span>
                        )}

                        {/* DÉFENSE / CA */}
                        <div
                          className="flex items-center gap-1.5 bg-[#121c2a] px-2.5 py-1 rounded-lg border border-[#2b4c6f]"
                          title="Classe d'Armure / Défense (10 + DEX + Armure + Bouclier). Modifiable directement."
                        >
                          <Shield className="w-3.5 h-3.5 text-[#7db5ff]" />
                          <span className="text-[11px] font-bold text-[#9ec4ff] uppercase">DEF / CA :</span>
                          <input
                            type="number"
                            value={c.def}
                            onChange={(e) => {
                              const list = [...tableData.combatants];
                              list[globalIdx] = { ...list[globalIdx], def: parseInt(e.target.value) || 10 };
                              onUpdateTableData({ ...tableData, combatants: list });
                            }}
                            className="w-10 text-center font-bold text-sm text-[#ffffff] bg-[#0c131c] rounded border border-[#2b4c6f]/60 py-0.5 outline-none"
                          />
                        </div>
                      </div>

                      {/* Initiative input, Fiche complète & Tour réalisé */}
                      <div className="flex flex-wrap items-center gap-1.5 self-end sm:self-auto">
                        <div className="flex items-center gap-1.5 bg-[var(--co-inset)] px-2.5 py-1 rounded-lg border border-[var(--co-border)]">
                          <span className="text-[11px] text-[var(--co-muted)] font-bold uppercase">Init :</span>
                          <input
                            type="number"
                            value={c.init === null || c.init === undefined ? '' : c.init}
                            placeholder="—"
                            onChange={(e) => {
                              const list = [...tableData.combatants];
                              const raw = e.target.value.trim();
                              list[globalIdx] = {
                                ...list[globalIdx],
                                init: raw === '' ? null : parseInt(raw, 10) || 0,
                              };
                              onUpdateTableData({ ...tableData, combatants: list });
                            }}
                            className="w-12 text-center font-bold text-base text-[var(--co-accent-bright)] bg-transparent outline-none placeholder-[var(--co-dim)]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => rollOneInit(globalIdx)}
                          className="px-2 py-1 bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] hover:border-[var(--co-accent)] text-xs font-semibold rounded text-[var(--co-text)] flex items-center gap-1 cursor-pointer"
                          title="Lancer 1d20 + base"
                        >
                          <Dices className="w-3.5 h-3.5 text-[var(--co-accent)]" /> Jet
                        </button>
                        {c.lastRoll !== undefined && (
                          <span className="text-[10px] text-[var(--co-muted)] font-mono">
                            (d20: {c.lastRoll})
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            if (matchedPj) {
                              setSelectedCharacterModal(matchedPj);
                            } else {
                              setDetailItem({ type: 'monster', data: resolveMonsterForCombatant(c) });
                            }
                          }}
                          className="px-2.5 py-1 bg-[var(--co-elev)] hover:bg-[var(--co-elev)] border border-[var(--co-accent)]/50 text-[var(--co-accent-bright)] text-xs font-bold rounded flex items-center gap-1 cursor-pointer"
                          title="Ouvrir la fiche complète en pop-up"
                        >
                          <FileText className="w-3.5 h-3.5 text-[var(--co-accent)]" />
                          <span>Fiche complète</span>
                        </button>

                        {!c.isPj && (
                          <button
                            type="button"
                            onClick={() => handleDuplicateMonsterCombatant(c)}
                            className="px-2 py-1 bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-[var(--co-text-soft)] text-xs font-semibold rounded flex items-center gap-1 cursor-pointer"
                            title="Ajouter une copie numérotée de cet adversaire"
                          >
                            <Copy className="w-3 h-3 text-[var(--co-accent)]" /> +1
                          </button>
                        )}

                        {!c.actedInRound && (
                          <button
                            type="button"
                            onClick={() => handleFinishTurn(c)}
                            className={`px-2.5 py-1 rounded text-xs font-bold flex items-center gap-1 cursor-pointer border ${
                              isActiveTurn
                                ? 'bg-[#1f4f2d] hover:bg-[#276339] border-[#56b870] text-white shadow-xs'
                                : 'bg-[#1a251c] hover:bg-[#233627] border-[#355e3d] text-[#a7f3d0]'
                            }`}
                            title={
                              isTiedGroup
                                ? 'Valider le tour de tout le groupe à cette initiative et passer en bas de piste'
                                : 'Marquer le tour réalisé et placer en bas de la piste'
                            }
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#86efac]" />
                            <span>{isTiedGroup ? 'Tour réalisé (groupe)' : 'Tour réalisé'}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* ÉTATS PRÉJUDICIABLES DU COMBATTANT */}
                    <div className="flex items-center gap-2 flex-wrap border-t border-[var(--co-border-subtle)] pt-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--co-muted)] shrink-0">
                        États :
                      </span>
                      <StateBadgeList
                        activeStates={c.etats || []}
                        onToggleState={(st) => toggleCombatantState(globalIdx, st)}
                        onSelectDetail={(state) => setDetailItem({ type: 'etat', data: state })}
                        allowEdit={true}
                        compact={true}
                      />
                    </div>

                    {/* HP management */}
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <div>
                          Points de Vie : <b className="text-[var(--co-accent-bright)]">{c.hp}</b> / {c.hpMax}
                          {c.hp <= 0 && (
                            <span className="ml-2 font-bold text-[#cf5544]">
                              💀 Inconscient / Hors de combat
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => alterCombatHp(globalIdx, -5)}
                            className="w-6 h-6 bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] rounded text-xs font-bold text-[var(--co-text)] cursor-pointer"
                          >
                            -5
                          </button>
                          <button
                            type="button"
                            onClick={() => alterCombatHp(globalIdx, -1)}
                            className="w-6 h-6 bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] rounded text-xs font-bold text-[var(--co-text)] cursor-pointer"
                          >
                            -1
                          </button>
                          <input
                            type="number"
                            value={c.hp}
                            onChange={(e) => setCombatHp(globalIdx, parseInt(e.target.value) || 0)}
                            className="w-12 text-center text-xs font-bold text-[var(--co-text)] bg-[var(--co-inset)] border border-[var(--co-border)] rounded py-0.5"
                          />
                          <button
                            type="button"
                            onClick={() => alterCombatHp(globalIdx, 1)}
                            className="w-6 h-6 bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] rounded text-xs font-bold text-[var(--co-text)] cursor-pointer"
                          >
                            +1
                          </button>
                          <button
                            type="button"
                            onClick={() => alterCombatHp(globalIdx, 5)}
                            className="w-6 h-6 bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] rounded text-xs font-bold text-[var(--co-text)] cursor-pointer"
                          >
                            +5
                          </button>
                          <button
                            type="button"
                            onClick={() => removeCombatant(globalIdx)}
                            className="p-1 rounded text-[var(--co-muted)] hover:text-[#cf5544] ml-2 cursor-pointer"
                            title="Retirer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="bg-[var(--co-deep)] border border-[var(--co-border)] rounded-md h-2 overflow-hidden">
                        <div
                          className="h-full transition-all duration-200"
                          style={{ width: `${pct}%`, backgroundColor: barCol }}
                        />
                      </div>
                    </div>

                    {/* Jauge visuelle de Mana (PM) si le PJ/PNJ en possède */}
                    {matchedPj && (pmMax > 0 || pmCurrent > 0) && (
                      <div className="bg-[#0f1722] border border-[#1e3450] rounded-lg px-2.5 py-2 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-1.5 text-[#8dbbff]">
                            <Sparkles className="w-3.5 h-3.5 shrink-0" />
                            <span>Points de Mana :</span>
                            <b className={pmCurrent <= 0 ? 'text-[#ff7b7b]' : 'text-[#cce3ff]'}>
                              {pmCurrent}
                            </b>
                            <span className="text-[#688eb8]">/ {pmMax}</span>
                            {pmMax > 0 && (
                              <span className="text-[10px] font-mono text-[#7eaadb]">({pmPct}%)</span>
                            )}
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                const list = tableData.pjs.map((p) => {
                                  if (p.id === matchedPj.id || p.name === matchedPj.name) {
                                    const cur = p.pm !== undefined && p.pm !== null ? p.pm : pmMax;
                                    return { ...p, pm: Math.max(0, (cur ?? pmMax) - 1) };
                                  }
                                  return p;
                                });
                                onUpdateTableData({ ...tableData, pjs: list });
                              }}
                              className="w-6 h-5 rounded bg-[#162538] hover:bg-[#203652] border border-[#2e5077] text-[#8dbbff] font-bold text-xs cursor-pointer"
                              title="-1 PM"
                            >
                              -1
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const list = tableData.pjs.map((p) => {
                                  if (p.id === matchedPj.id || p.name === matchedPj.name) {
                                    const cur = p.pm !== undefined && p.pm !== null ? p.pm : pmMax;
                                    const nextPm = pmMax > 0 ? Math.min(pmMax, (cur ?? pmMax) + 1) : (cur ?? 0) + 1;
                                    return { ...p, pm: nextPm };
                                  }
                                  return p;
                                });
                                onUpdateTableData({ ...tableData, pjs: list });
                              }}
                              className="w-6 h-5 rounded bg-[#162538] hover:bg-[#203652] border border-[#2e5077] text-[#8dbbff] font-bold text-xs cursor-pointer"
                              title="+1 PM"
                            >
                              +1
                            </button>
                          </div>
                        </div>
                        <div className="bg-[#090e15] border border-[#203652] rounded-md h-1.5 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-[#3a69a1] to-[#8dbbff] transition-all duration-200"
                            style={{ width: `${pmPct}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Rappel express des armes équipées pour les PJ */}
                    {matchedPj && matchedPj.armes && matchedPj.armes.length > 0 && pjStats && (
                      <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--co-border-subtle)] pt-2 text-[11px]">
                        <span className="text-[var(--co-muted)] font-bold uppercase text-[10px] mr-1">
                          Armes :
                        </span>
                        {matchedPj.armes.slice(0, 4).map((w, wIdx) => {
                          const wType = (w.t || '').toLowerCase();
                          const isDist = wType.includes('dist') || wType.includes('arc') || wType.includes('arbal');
                          const isMag = wType.includes('mag') || wType.includes('sort');
                          const attBonus = isMag && pjStats.mg !== null ? pjStats.mg : isDist ? pjStats.di : pjStats.ct;
                          return (
                            <span
                              key={wIdx}
                              className="px-2 py-0.5 rounded bg-[var(--co-elev)] border border-[var(--co-border)] text-[var(--co-text)]"
                            >
                              <b className="text-[var(--co-accent-bright)]">{w.n}</b>{' '}
                              <span className="text-[#86efac] font-mono">
                                ({attBonus >= 0 ? `+${attBonus}` : attBonus} · {w.dm || '1d6'})
                              </span>
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {c.notes && (
                      <p className="text-xs text-[var(--co-muted)] border-t border-[var(--co-border-subtle)] pt-2">
                        {c.notes}
                      </p>
                    )}
                  </div>
                );
              })}

            {tableData.combatants.length === 0 && (
              <div className="p-8 bg-[var(--co-panel)] border border-[var(--co-border)] rounded-xl text-center space-y-3">
                <Swords className="w-10 h-10 text-[var(--co-muted)] mx-auto opacity-50" />
                <h4 className="font-serif-co text-base font-bold text-[var(--co-text)]">
                  Piste de Combat Vide
                </h4>
                <p className="text-xs text-[var(--co-muted)] max-w-sm mx-auto">
                  Ajoutez des héros depuis l&apos;onglet « Groupe &amp; PNJ » ou des créatures depuis le « Bestiaire DRS » pour démarrer un affrontement.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== 2. GROUPE PJ ==================== */}
      {activeTab === 'groupe' && (
        <div className="space-y-4">
          {/* Bloc compact unique : Groupe d'Aventuriers */}
          <div className="bg-[var(--co-panel)] border border-[var(--co-border)] rounded-xl p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-serif-co text-lg font-bold text-[var(--co-accent-bright)]">
                    Groupe d'Aventuriers
                  </h3>
                  <span className="text-xs px-2 py-0.5 rounded bg-[var(--co-sub)] border border-[var(--co-border)] text-[var(--co-text)] font-semibold">
                    {tableData.pjs.length} héros
                  </span>
                  {onlineHeroes.length > 0 && (
                    <span
                      className="text-[11px] px-2 py-0.5 rounded-full font-medium flex items-center gap-1 bg-[#18301c] text-[#7fb069] border border-[#2b5431]"
                      title={`${onlineHeroes.length} joueur(s) connecté(s) en direct à la table`}
                    >
                      <span className="w-2 h-2 rounded-full bg-[#7fb069] animate-pulse" />
                      {onlineHeroes.length} en ligne
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPnjCreatorOpen(true)}
                  className="px-2.5 py-1.5 bg-gradient-to-r from-[#2c4058] to-[#1a293b] hover:brightness-110 border border-[#4d7ca8] text-[#cce3ff] text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-sm cursor-pointer"
                  title="Créer un nouveau PNJ ou allié officiel et l'intégrer au groupe d'aventuriers"
                >
                  <Plus className="w-3.5 h-3.5 text-[#7db5ff]" /> PNJ / Allié
                </button>

                <button
                  type="button"
                  onClick={() => setShowPresetPnjsBar((v) => !v)}
                  className={`px-2.5 py-1.5 border text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors ${
                    showPresetPnjsBar
                      ? 'bg-[#1c2d42] border-[#60a5fa] text-[#dbeafe]'
                      : 'bg-[#141c27] hover:bg-[#1a2636] border-[#364d68] text-[#93c5fd]'
                  }`}
                  title="Afficher la base pré-établie des PNJ pré-tirés (écuyer, mercenaires, guides, érudits, brigands...)"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#60a5fa]" /> Base PNJ Pré-tirés ({isHp ? HP_PNJ_PRESETS.length : isCoc ? COC_PNJ_PRESETS.length : PNJ_PRESETS.length})
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditingFamilier(null);
                    setFamilierDefaultMaster(null);
                    setIsFamilierCreatorOpen(true);
                  }}
                  className="px-2.5 py-1.5 bg-gradient-to-r from-[#1d3f27] to-[#122618] hover:brightness-110 border border-[#4a8556] text-[#b7f7c7] text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-sm cursor-pointer"
                  title={
                    isHp
                      ? 'Ouvrir le Créateur de Familier Poudlard ou Créature Fantastique et lier à un sorcier'
                      : isCoc
                      ? 'Ouvrir le Créateur de Compagnon, Drone, K9 ou Véhicule et lier à un PJ ou PNJ'
                      : 'Ouvrir le Créateur de Familier & Compagnon et lier à un PJ ou PNJ'
                  }
                >
                  <span>{isHp ? '🦉' : isCoc ? '🛸' : '🐾'}</span>{' '}
                  {isHp ? '+ Familier / Créature' : isCoc ? '+ Compagnon / Drone / Véhicule' : '+ Familier / Compagnon'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowPresetFamiliersBar((v) => !v)}
                  className={`px-2.5 py-1.5 border text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors ${
                    showPresetFamiliersBar
                      ? 'bg-[#1f3b26] border-[#6fa85b] text-[#d5fce0]'
                      : 'bg-[#17211a] hover:bg-[#1e2d22] border-[#35543c] text-[#9ff0b2]'
                  }`}
                  title={
                    isHp
                      ? 'Afficher la base des chouettes, animaux de Poudlard et créatures des Animaux Fantastiques'
                      : isCoc
                      ? 'Afficher la base pré-établie des chiens K9, drones, contacts, entités occultes et véhicules'
                      : 'Afficher la base pré-établie des familiers courants, compagnons Rôdeur et montures'
                  }
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#6fa85b]" />{' '}
                  {isHp
                    ? `Base Chouettes & Créatures (${activeFamiliersPresets.length})`
                    : isCoc
                    ? `Base K9, Drones & Véhicules (${activeFamiliersPresets.length})`
                    : `Base Familiers & Compagnons (${activeFamiliersPresets.length})`}
                </button>

                {currentActivePj && (
                  <button
                    onClick={onImportActivePj}
                    className="px-2.5 py-1.5 bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-accent)] text-[var(--co-accent-bright)] text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5 text-[var(--co-accent)]" /> Importer PJ Actif ({(currentActivePj.name || 'Héros').split(' ')[0]})
                  </button>
                )}

                <label className="px-2.5 py-1.5 bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-[var(--co-text)] text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer">
                  <FileUp className="w-3.5 h-3.5 text-[var(--co-accent)]" /> Importer (JSON)
                  <input
                    type="file"
                    multiple
                    accept=".json"
                    className="hidden"
                    onChange={(e) => handleImportPjFiles(e.target.files)}
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setIsImportCodeModalOpen(true)}
                  className="px-2.5 py-1.5 bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[#7db5ff]/60 text-[#b5d6ff] text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer"
                  title="Coller un code de fiche envoyé par un joueur depuis son téléphone"
                >
                  <ClipboardPaste className="w-3.5 h-3.5 text-[#7db5ff]" /> Coller Fiche
                </button>

                <button
                  onClick={addAllPjToCombat}
                  className="px-2.5 py-1.5 bg-[var(--co-accent)] hover:bg-[var(--co-accent-bright)] text-[var(--co-accent-fg)] text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Swords className="w-3.5 h-3.5" /> Envoyer TOUT en Combat
                </button>
              </div>
            </div>

            {/* Coupe des Maisons (Arbitrage MJ live en mode Sorciers) */}
            {isHp && (() => {
              const maxScore = Math.max(
                1,
                ...HP_HOUSE_IDS.map((hid) => houseCup?.scores?.[hid] || 0)
              );
              return (
                <div className="p-3.5 bg-gradient-to-br from-[#19102b] via-[#130c22] to-[#0d0818] border border-[#9333ea]/60 rounded-xl space-y-3 shadow-inner">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-serif-co text-sm font-bold text-[#e9d5ff] flex items-center gap-2">
                        <span>🏆</span> Coupe des Maisons de Poudlard (Arbitrage MJ en direct)
                      </h4>
                      <p className="text-[11px] text-[#c4b5fd]">
                        Synchronisée en temps réel avec toutes les fiches PJ sorciers connectées.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <input
                        type="text"
                        value={cupReason}
                        onChange={(e) => setCupReason(e.target.value)}
                        placeholder="Motif optionnel (ex: Réponse brillante en Potions)..."
                        className="px-2.5 py-1 rounded-lg bg-[#0d0818] border border-[#5b348c] text-xs text-[#f3e8ff] placeholder-[#7e6a99] outline-none min-w-[220px]"
                      />
                      <button
                        type="button"
                        onClick={handleResetHouseCup}
                        className="px-2.5 py-1 rounded-lg bg-[#23163b] hover:bg-[#311f52] border border-[#6b21a8] text-[11px] font-bold text-[#d8b4fe] flex items-center gap-1 cursor-pointer"
                        title="Réinitialiser les points aux valeurs initiales"
                      >
                        <RotateCcw className="w-3 h-3" /> Réinit.
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {HP_HOUSE_IDS.map((hid) => {
                      const meta = HP_HOUSES_META[hid];
                      const score = houseCup?.scores?.[hid] || 0;
                      const isLeader = score === maxScore && score > 0;
                      return (
                        <div
                          key={hid}
                          style={{
                            backgroundColor: meta.bgHex,
                            borderColor: isLeader ? '#facc15' : meta.borderHex,
                          }}
                          className="p-2.5 rounded-xl border space-y-2 shadow-sm"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-serif-co text-sm font-bold text-white flex items-center gap-1">
                              {isLeader && <span>👑</span>}
                              {meta.name}
                            </span>
                            <span
                              style={{ color: meta.accentHex }}
                              className="font-mono text-lg font-black"
                            >
                              {score} pts
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-black/50 overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${Math.min(100, Math.round((score / maxScore) * 100))}%`,
                                backgroundColor: meta.accentHex,
                              }}
                            />
                          </div>
                          <div className="grid grid-cols-6 gap-1 text-[10px] font-bold">
                            {[-10, -5, 5, 10, 20, 50].map((d) => (
                              <button
                                key={d}
                                type="button"
                                onClick={() => handleAdjustHouseCup(hid, d)}
                                className={`py-1 rounded border cursor-pointer transition-colors ${
                                  d < 0
                                    ? 'bg-[#361414] hover:bg-[#4f1b1b] border-[#7f1d1d] text-[#fecaca]'
                                    : 'bg-black/40 hover:bg-black/65 border-white/20 text-[#fef08a]'
                                }`}
                              >
                                {d > 0 ? `+${d}` : d}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {houseCup?.history && houseCup.history.length > 0 && (
                    <div className="pt-2 border-t border-[#4c2f7a]/50 flex flex-wrap gap-1.5 text-[10px]">
                      {houseCup.history.slice(0, 6).map((h) => {
                        const hm = HP_HOUSES_META[h.house];
                        return (
                          <span
                            key={h.id}
                            className="px-2 py-0.5 rounded bg-[#0d0818] border border-[#3d2563] text-[#ddd6fe]"
                          >
                            <b style={{ color: hm?.accentHex || '#e9d5ff' }}>{hm?.name || h.house}</b>{' '}
                            <span className={h.delta >= 0 ? 'text-[#86efac]' : 'text-[#fca5a5]'}>
                              ({h.delta >= 0 ? `+${h.delta}` : h.delta})
                            </span>{' '}
                            · {h.reason}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Case Finance du Groupe (Trésorerie Cumulée en temps réel) */}
            <div className={`p-3 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-inner border ${
              isHp
                ? 'bg-gradient-to-r from-[#1a112b] via-[#130d21] to-[#0c0815] border-[#a855f7]/60'
                : 'bg-gradient-to-r from-[var(--co-elev)] via-[var(--co-inset)] to-[var(--co-inset)] border-[var(--co-accent)]/60'
            }`}>
              <div className="flex items-center gap-2.5">
                <div className={`p-2 rounded-lg border shadow-xs shrink-0 ${
                  isHp
                    ? 'bg-[#a855f7]/20 border-[#a855f7]/40 text-[#e9d5ff]'
                    : 'bg-[var(--co-accent)]/20 border-[var(--co-accent)]/40 text-[var(--co-accent-bright)]'
                }`}>
                  <Coins className={`w-5 h-5 ${isHp ? 'text-[#e9d5ff]' : 'text-[var(--co-accent-bright)]'}`} />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`font-serif-co text-sm font-bold ${isHp ? 'text-[#e9d5ff]' : 'text-[var(--co-accent-bright)]'}`}>
                      {isHp ? 'Coffres Gringotts du Groupe (Cumul)' : 'Finances du Groupe (Cumul en direct)'}
                    </span>
                    <span className="text-[10px] bg-[var(--co-inset)] border border-[var(--co-border)] px-2 py-0.5 rounded text-[#cbd5e1] font-mono">
                      {groupPjsOnly.length} PJ à la table
                      {tableData.pjs.length > groupPjsOnly.length
                        ? ` (+${tableData.pjs.length - groupPjsOnly.length} PNJ / familiers exclus)`
                        : ''}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--co-muted)]">
                    {isHp
                      ? `Moyenne : ~${formatWizardingBourse(avgWizardingPerPj)} / sorcier (1 G = 10 M = 100 N)`
                      : isCoc
                      ? `Moyenne : ~${groupPjsOnly.length > 0 ? Math.round(groupFinances.po / groupPjsOnly.length).toLocaleString('fr-FR') : 0} € / PJ`
                      : `Moyenne : ~${avgGoldPerPj} PO / PJ`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                {isHp ? (
                  <>
                    <div className="flex items-center gap-1.5 bg-[#0c0816] p-1.5 rounded-lg border border-[#4c2f7a] text-xs font-mono font-bold">
                      <span className="text-[#fde047] bg-[#241b0c] px-2 py-0.5 rounded border border-[#785c1b]">
                        🪙 {groupNormWizarding.po} G
                      </span>
                      <span className="text-[#e2e8f0] bg-[#1b2029] px-2 py-0.5 rounded border border-[#364254]">
                        🥈 {groupNormWizarding.pa} M
                      </span>
                      <span className="text-[#fdba74] bg-[#2b1810] px-2 py-0.5 rounded border border-[#542d1a]">
                        🥉 {groupNormWizarding.pc} N
                      </span>
                    </div>
                    <div className="text-xs font-mono font-bold text-[#e9d5ff] bg-[#140e22] px-2.5 py-1.5 rounded-lg border border-[#4c2f7a]">
                      Total : {groupTotalNoises} Noises
                    </div>
                  </>
                ) : isCoc ? (
                  <div className="flex items-center gap-2 bg-[var(--co-deep)] px-3 py-1.5 rounded-lg border border-[var(--co-border)] text-xs font-mono font-bold">
                    <span className="text-[#86efac]">
                      💶 {groupFinances.po.toLocaleString('fr-FR')} €
                    </span>
                  </div>
                ) : (
                  <>
                    {/* Badges monnaies cumulées */}
                    <div className="flex items-center gap-1.5 bg-[var(--co-deep)] p-1.5 rounded-lg border border-[var(--co-border)] text-xs font-mono font-bold">
                      <span className="text-[#f1c40f] bg-[var(--co-elev)] px-2 py-0.5 rounded border border-[var(--co-border-strong)]">
                        🟡 {groupFinances.po} PO
                      </span>
                      <span className="text-[#cbd5e1] bg-[#1b2029] px-2 py-0.5 rounded border border-[#364254]">
                        ⚪ {groupFinances.pa} PA
                      </span>
                      <span className="text-[#f59e0b] bg-[#2b1810] px-2 py-0.5 rounded border border-[#542d1a]">
                        🟤 {groupFinances.pc} PC
                      </span>
                    </div>

                    <div className="text-xs font-mono font-bold text-[var(--co-accent-bright)] bg-[var(--co-inset)] px-2.5 py-1.5 rounded-lg border border-[var(--co-border)]">
                      ≈ {groupTotalGold} PO <span className="text-[10px] text-[var(--co-muted)]">({groupTotalCopper} PC)</span>
                    </div>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setMoneyCalcTarget({ type: 'group' })}
                  className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[var(--co-accent)] to-[var(--co-accent)] hover:brightness-110 text-[var(--co-accent-fg)] text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer transition-all shrink-0"
                  title={
                    isHp
                      ? 'Convertisseur & partage Gringotts (Gallions / Mornilles / Noises)'
                      : isCoc
                      ? "Distribuer ou ajuster l'argent du groupe (€)"
                      : 'Ouvrir la Calculatrice Ancienne pour le groupe (partage de butin équitable, calculs et conversion)'
                  }
                >
                  <Calculator className="w-3.5 h-3.5 text-[var(--co-accent-fg)]" />
                  <span>{isHp ? 'Partager Gringotts (G/M/N)' : isCoc ? 'Partager Budget (€)' : 'Partager Butin / Abaque'}</span>
                </button>
              </div>
            </div>

            {/* Barre compacte direct : option d'ajout automatique & héros en attente */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--co-border-subtle)] text-xs">
              <label className="flex items-center gap-1.5 text-[11px] text-[var(--co-text-soft)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoAddPlayers}
                  onChange={(e) => {
                    setAutoAddPlayers(e.target.checked);
                    try {
                      localStorage.setItem('co_mj_auto_add_players', e.target.checked ? '1' : '0');
                    } catch {}
                  }}
                  className="w-3.5 h-3.5 accent-[var(--co-accent)]"
                />
                <span>Ajouter automatiquement à la table les joueurs qui se connectent</span>
              </label>

              {onlineHeroes.some((h) => !isHeroInTable(h)) && (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] text-[var(--co-accent-bright)] font-semibold">En attente d'ajout :</span>
                  {onlineHeroes
                    .filter((h) => !isHeroInTable(h))
                    .map((h, i) => (
                      <button
                        key={(h.id || h.name) + i}
                        type="button"
                        onClick={() => addOnlineHeroes([h])}
                        className="px-2 py-0.5 rounded bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-accent)] text-[10px] font-bold text-[var(--co-accent-bright)] flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" /> {h.name}
                      </button>
                    ))}
                  <button
                    type="button"
                    onClick={() => addOnlineHeroes(onlineHeroes)}
                    className="px-2 py-0.5 rounded bg-gradient-to-r from-[var(--co-accent)] to-[var(--co-accent)] hover:brightness-110 text-[var(--co-accent-fg)] text-[10px] font-bold flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Tout ajouter
                  </button>
                </div>
              )}
            </div>

            {/* Étagère rapide : Base pré-établie PNJ Pré-tirés */}
            {showPresetPnjsBar && (
              <div className={`p-3 border rounded-xl space-y-2.5 ${isHp ? 'bg-[#130d20] border-[#7e22ce]/70' : 'bg-[#10161e] border-[#4d7ca8]/70'}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className={`font-serif-co text-sm font-bold flex items-center gap-1.5 ${isHp ? 'text-[#e9d5ff]' : 'text-[#bfdbfe]'}`}>
                      <BookOpen className={`w-4 h-4 ${isHp ? 'text-[#c084fc]' : 'text-[#60a5fa]'}`} /> Base PNJ Pré-tirés ({isHp ? 'Monde des Sorciers & Animaux Fantastiques' : isCoc ? 'Contemporain' : 'Fantasy'})
                    </h4>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {isHp && (
                      <>
                        <button
                          type="button"
                          onClick={() => setHpPnjShelfCatFilter('all')}
                          className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                            hpPnjShelfCatFilter === 'all'
                              ? 'bg-[#a855f7] text-white'
                              : 'bg-[#1d1333] text-[#d8b4fe] hover:text-white'
                          }`}
                        >
                          Tous ({HP_PNJ_PRESETS.length})
                        </button>
                        {(['Professeurs Poudlard', 'Ordre & Ministère', 'Mages Noirs & Rivaux', 'Alliés & Créatures'] as const).map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setHpPnjShelfCatFilter(cat)}
                            className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                              hpPnjShelfCatFilter === cat
                                ? 'bg-[#a855f7] text-white'
                                : 'bg-[#1d1333] text-[#d8b4fe] hover:text-white'
                            }`}
                          >
                            {cat}
                          </button>
                        ))}
                      </>
                    )}
                    {!isCoc && !isHp && (
                      <>
                        <button
                          type="button"
                          onClick={() => setPnjShelfCatFilter('all')}
                          className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                            pnjShelfCatFilter === 'all'
                              ? 'bg-[#60a5fa] text-black'
                              : 'bg-[#172230] text-[#a5bedb] hover:text-white'
                          }`}
                        >
                          Tous ({PNJ_PRESETS.length})
                        </button>
                        {PNJ_PRESET_CATEGORIES.map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setPnjShelfCatFilter(cat)}
                            className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                              pnjShelfCatFilter === cat
                                ? 'bg-[#60a5fa] text-black'
                                : 'bg-[#172230] text-[#a5bedb] hover:text-white'
                            }`}
                          >
                            {cat}
                          </button>
                        ))}
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowPresetPnjsBar(false)}
                      className="p-1 rounded text-[#93adc9] hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 max-h-72 overflow-y-auto pr-1">
                  {isHp
                    ? HP_PNJ_PRESETS.filter(
                        (preset) => hpPnjShelfCatFilter === 'all' || preset.categorie === hpPnjShelfCatFilter
                      ).map((preset) => {
                        const raceLabel = db.races.find((r) => r.id === preset.race)?.n || preset.race;
                        const profLabel = db.profils.find((pr) => pr.id === preset.profil)?.n || preset.profil;
                        const thumb = buildCharacterPortraitDataUrl(
                          { name: preset.name, race: preset.race, profil: preset.profil, persoTraits: preset.notes },
                          0
                        );
                        return (
                          <div
                            key={preset.id}
                            className="p-2.5 bg-[#1b122b] border border-[#5b348c] rounded-lg flex flex-col justify-between gap-2"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-1">
                                <span
                                  className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded border ${
                                    preset.categorie === 'Mages Noirs & Rivaux'
                                      ? 'bg-[#2a1215] text-[#fca5a5] border-[#7f1d1d]'
                                      : 'bg-[#150d24] text-[#d8b4fe] border-[#6b21a8]'
                                  }`}
                                >
                                  {preset.rolePnj} · Niv {preset.level}
                                </span>
                                <span className="text-[10px] font-mono text-[#c4b5fd]">
                                  {preset.hp} PV · DEF {preset.def}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <img
                                  src={thumb}
                                  alt={preset.name}
                                  className="w-9 h-9 rounded-lg object-cover border border-[#6b21a8] shrink-0"
                                />
                                <div className="min-w-0">
                                  <b className="font-serif-co text-xs text-[#f3e8ff] block truncate">
                                    {preset.name}
                                  </b>
                                  <span className="text-[10px] text-[#c4b5fd] block truncate">
                                    {raceLabel} · {profLabel}
                                  </span>
                                </div>
                              </div>
                              <p className="text-[10px] text-[#b5a3d4] line-clamp-2">{preset.notes}</p>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  const { pnjChar, combatant } = createPnjFromHpPreset(preset, {
                                    addToGroup: true,
                                    addToCombat: false,
                                  });
                                  handleSavePnj(pnjChar || null, combatant || null);
                                }}
                                className="py-1 px-1.5 rounded bg-[#2d1a4a] hover:bg-[#3c2363] border border-[#6b21a8] text-[#f3e8ff] text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                                title="Ajouter ce PNJ sorcier au groupe"
                              >
                                <Plus className="w-3 h-3" /> Groupe
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const { pnjChar, combatant } = createPnjFromHpPreset(preset, {
                                    addToGroup: true,
                                    addToCombat: true,
                                  });
                                  handleSavePnj(pnjChar || null, combatant || null);
                                }}
                                className="py-1 px-1.5 rounded bg-[#581c87] hover:bg-[#6b21a8] border border-[#a855f7]/60 text-white text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                                title="Ajouter ce PNJ sorcier au groupe et à la piste d'initiative"
                              >
                                <Swords className="w-3 h-3" /> + Combat
                              </button>
                            </div>
                          </div>
                        );
                      })
                    : isCoc
                    ? COC_PNJ_PRESETS.map((preset) => {
                        const raceLabel = db.races.find((r) => r.id === preset.origine)?.n || preset.origine;
                        const profLabel = db.profils.find((pr) => pr.id === preset.profil)?.n || preset.profil;
                        const thumb = buildCharacterPortraitDataUrl(
                          { name: preset.name, race: preset.origine, profil: preset.profil, persoTraits: preset.notes },
                          0
                        );
                        return (
                          <div
                            key={preset.id}
                            className="p-2.5 bg-[#151e29] border border-[#2c435e] rounded-lg flex flex-col justify-between gap-2"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded border bg-[#0f1924] text-[#93c5fd] border-[#2c4b6e]">
                                  {preset.role} · Niv {preset.level}
                                </span>
                                <span className="text-[10px] font-mono text-[#a3b8cc]">
                                  {preset.hp} PV · DEF {preset.def}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <img
                                  src={thumb}
                                  alt={preset.name}
                                  className="w-9 h-9 rounded-lg object-cover border border-[#364d68] shrink-0"
                                />
                                <div className="min-w-0">
                                  <b className="font-serif-co text-xs text-[#e2efff] block truncate">
                                    {preset.name}
                                  </b>
                                  <span className="text-[10px] text-[#93c5fd] block truncate">
                                    {raceLabel} · {profLabel}
                                  </span>
                                </div>
                              </div>
                              <p className="text-[10px] text-[#9fb3c8] line-clamp-2">{preset.notes}</p>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  const { pnjChar, combatant } = createPnjFromCocPreset(preset, {
                                    addToGroup: true,
                                    addToCombat: false,
                                  });
                                  handleSavePnj(pnjChar || null, combatant || null);
                                }}
                                className="py-1 px-1.5 rounded bg-[#1d344e] hover:bg-[#274669] border border-[#3f6894] text-[#dbeafe] text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                                title="Ajouter ce PNJ au groupe"
                              >
                                <Plus className="w-3 h-3" /> Groupe
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const { pnjChar, combatant } = createPnjFromCocPreset(preset, {
                                    addToGroup: true,
                                    addToCombat: true,
                                  });
                                  handleSavePnj(pnjChar || null, combatant || null);
                                }}
                                className="py-1 px-1.5 rounded bg-[#2c4058] hover:bg-[#385270] border border-[#60a5fa]/60 text-[#f0f7ff] text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                                title="Ajouter ce PNJ au groupe et à la piste d'initiative"
                              >
                                <Swords className="w-3 h-3" /> + Combat
                              </button>
                            </div>
                          </div>
                        );
                      })
                    : PNJ_PRESETS.filter(
                        (preset) => pnjShelfCatFilter === 'all' || preset.categorie === pnjShelfCatFilter
                      ).map((preset) => {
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
                            className="p-2.5 bg-[#151e29] border border-[#2c435e] rounded-lg flex flex-col justify-between gap-2"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-1">
                                <span
                                  className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded border ${
                                    preset.role === 'Ennemi'
                                      ? 'bg-[#2a1215] text-[#fca5a5] border-[#7f1d1d]'
                                      : 'bg-[#0f1924] text-[#93c5fd] border-[#2c4b6e]'
                                  }`}
                                >
                                  {preset.role} · Niv {preset.level}
                                </span>
                                <span className="text-[10px] font-mono text-[#a3b8cc]">
                                  {preset.hp} PV · DEF {preset.def}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <img
                                  src={thumb}
                                  alt={preset.name}
                                  className="w-9 h-9 rounded-lg object-cover border border-[#364d68] shrink-0"
                                />
                                <div className="min-w-0">
                                  <b className="font-serif-co text-xs text-[#e2efff] block truncate">
                                    {preset.name}
                                  </b>
                                  <span className="text-[10px] text-[#93c5fd] block truncate">
                                    {preset.titre} ({raceLabel} · {profLabel})
                                  </span>
                                </div>
                              </div>
                              <p className="text-[10px] text-[#9fb3c8] line-clamp-2">{preset.notes}</p>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  const { pnjChar, combatant } = createPnjFromPreset(preset, {
                                    addToGroup: true,
                                    addToCombat: false,
                                  });
                                  handleSavePnj(pnjChar, combatant);
                                }}
                                className="py-1 px-1.5 rounded bg-[#1d344e] hover:bg-[#274669] border border-[#3f6894] text-[#dbeafe] text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                                title="Ajouter ce PNJ au groupe"
                              >
                                <Plus className="w-3 h-3" /> Groupe
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const { pnjChar, combatant } = createPnjFromPreset(preset, {
                                    addToGroup: true,
                                    addToCombat: true,
                                  });
                                  handleSavePnj(pnjChar, combatant);
                                }}
                                className="py-1 px-1.5 rounded bg-[#2c4058] hover:bg-[#385270] border border-[#60a5fa]/60 text-[#f0f7ff] text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                                title="Ajouter ce PNJ au groupe et à la piste d'initiative"
                              >
                                <Swords className="w-3 h-3" /> + Combat
                              </button>
                            </div>
                          </div>
                        );
                      })}
                </div>
              </div>
            )}

            {/* Étagère rapide : Base pré-établie Familiers courants & Compagnons courants */}
            {showPresetFamiliersBar && (
              <div className="p-3 bg-[#101c13] border border-[#4a8556]/70 rounded-xl space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-serif-co text-sm font-bold text-[#9ff0b2] flex items-center gap-1.5">
                      <span>{isHp ? '🦉' : isCoc ? '🛸' : '🐾'}</span>{' '}
                      {isHp
                        ? 'Base Chouettes, Animaux de Poudlard & Animaux Fantastiques'
                        : isCoc
                        ? 'Base K9, Drones, Contacts & Véhicules (COC)'
                        : 'Base Familiers, Compagnons & Montures'}
                    </h4>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(isHp
                      ? [
                          { key: 'all', label: `Tous (${activeFamiliersPresets.length})` },
                          { key: 'hp_chouette', label: '🦉 Chouettes & Volants' },
                          { key: 'hp_poudlard', label: '🐈 Animaux de Poudlard' },
                          { key: 'hp_creature', label: '✨ Créatures Fantastiques' },
                          { key: 'hp_allie', label: '🧝 Alliés Sorciers' },
                        ]
                      : isCoc
                      ? [
                          { key: 'all', label: `Tous (${activeFamiliersPresets.length})` },
                          { key: 'k9', label: '🐕 K9 & Animaux' },
                          { key: 'drone', label: '🛸 Drones & Tech' },
                          { key: 'occulte', label: '🔮 Occulte' },
                          { key: 'allie', label: '🤝 Contacts & Alliés' },
                          { key: 'vehicule', label: '🚙 Véhicules' },
                        ]
                      : [
                          { key: 'all', label: `Tous (${activeFamiliersPresets.length})` },
                          { key: 'familiers', label: '🐾 Familiers' },
                          { key: 'rodeur', label: '🏹 Compagnons Rôdeur' },
                          { key: 'felin', label: '🐆 Félins' },
                          { key: 'canide', label: '🐺 Canidés' },
                          { key: 'rapace', label: '🦅 Rapaces' },
                          { key: 'montures', label: '🐎 Montures' },
                        ]
                    ).map((tab) => (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setPresetShelfFilter(tab.key as any)}
                        className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                          presetShelfFilter === tab.key
                            ? 'bg-[#6fa85b] text-black'
                            : 'bg-[#16291c] text-[#a3c2aa] hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setShowPresetFamiliersBar(false)}
                      className="p-1 rounded text-[#8db898] hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 max-h-72 overflow-y-auto pr-1">
                  {activeFamiliersPresets
                    .map((preset, pIdx) => ({ preset, pIdx }))
                    .filter(({ preset }) => {
                      if (isHp) {
                        if (presetShelfFilter === 'hp_chouette') return preset.categorie === 'Chouette & Volant';
                        if (presetShelfFilter === 'hp_poudlard') return preset.categorie === 'Animal de Poudlard';
                        if (presetShelfFilter === 'hp_creature') return preset.categorie === 'Créature Fantastique';
                        if (presetShelfFilter === 'hp_allie') return preset.categorie === 'Allié Sorcier';
                        return true;
                      }
                      if (isCoc) {
                        if (presetShelfFilter === 'k9') return preset.categorie === 'K9 & Animal';
                        if (presetShelfFilter === 'drone') return preset.categorie === 'Drone & Tech';
                        if (presetShelfFilter === 'occulte') return preset.categorie === 'Occulte';
                        if (presetShelfFilter === 'allie') return preset.categorie === 'Contact & Allié';
                        if (presetShelfFilter === 'vehicule') return preset.categorie === 'Véhicule';
                        return true;
                      }
                      if (presetShelfFilter === 'rodeur') {
                        return preset.categorie === 'Compagnon Rôdeur';
                      }
                      if (presetShelfFilter === 'felin') {
                        return preset.sousFamille === 'Félin';
                      }
                      if (presetShelfFilter === 'canide') {
                        return preset.sousFamille === 'Canidé';
                      }
                      if (presetShelfFilter === 'rapace') {
                        return preset.sousFamille === 'Rapace';
                      }
                      if (presetShelfFilter === 'montures') {
                        return preset.categorie === 'Monture';
                      }
                      if (presetShelfFilter === 'familiers') {
                        return (
                          preset.categorie !== 'Monture' &&
                          preset.categorie !== 'Compagnon Rôdeur'
                        );
                      }
                      return true;
                    })
                    .map(({ preset, pIdx }) => {
                      const thumb = buildFamilierPortraitDataUrl(preset.espece, preset.name, 0);
                      return (
                        <div
                          key={preset.id}
                          className="p-2.5 bg-[#152419] border border-[#2d5236] rounded-lg flex flex-col justify-between gap-2"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-[#0e1911] text-[#86efac] border border-[#2d5e37] truncate">
                                {preset.typeCompagnon === 'Compagnon' ? '🤝' : '🐾'} {preset.categorie}
                                {preset.sousFamille ? ` · ${preset.sousFamille}` : ''}
                              </span>
                              <span className="text-[10px] font-mono text-[#a3b8a8] shrink-0">
                                {preset.hp} PV · DEF {preset.def}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <img
                                src={thumb}
                                alt={preset.name}
                                className="w-9 h-9 rounded-lg object-cover border border-[#3a6b45] shrink-0"
                              />
                              <b className="font-serif-co text-xs text-[#e6ffec] block truncate">
                                {preset.name}
                              </b>
                            </div>
                            <p className="text-[10px] text-[#9eb5a3] line-clamp-2">{preset.persoTraits}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleQuickSpawnPresetFamilier(pIdx, null)}
                            className="w-full py-1 px-2 rounded bg-[#234d2d] hover:bg-[#2d633a] border border-[#4a8556] text-[#d5fce0] text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" /> Ajouter au groupe
                          </button>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Bannière demandes d'accès Compagnon / Familier en attente */}
            {pendingFamilierRequests.length > 0 && (
              <div className="p-3 bg-gradient-to-r from-[#2e200a] via-[#211708] to-[#171108] border border-[#f59e0b]/80 rounded-xl space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#fde047] flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#f59e0b] animate-ping" />
                    <span>📩 {pendingFamilierRequests.length} demande(s) d&apos;accès Compagnon / Familier en attente</span>
                  </span>
                </div>
                <div className="space-y-1.5">
                  {pendingFamilierRequests.map((req) => (
                    <div
                      key={req.pj.id || req.pj.name}
                      className="p-2.5 rounded-lg bg-[#140e06] border border-[#614417] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div>
                          <b className="text-[var(--co-accent-bright)]">{req.pj.name}</b>{' '}
                          <span className="text-[var(--co-text-soft)]">
                            demande l&apos;accès à son onglet <b>Mon Compagnon / Familier</b>.
                          </span>
                        </div>
                        {req.note && (
                          <div className="text-[11px] text-[#fde68a] bg-[#1e1508] border border-[#4f3915] rounded px-2 py-1">
                            💬 <b>Message du joueur :</b> « {req.note} »
                          </div>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            handleResolveFamilierRequest(req.pjIdx, true, false);
                            setEditingFamilier(null);
                            setFamilierDefaultMaster({ id: req.pj.id, name: req.pj.name });
                            setIsFamilierCreatorOpen(true);
                          }}
                          className="px-2.5 py-1 rounded bg-[#6fa85b] hover:bg-[#82c06c] text-black font-bold text-[11px] cursor-pointer"
                        >
                          🛠️ Déverrouiller &amp; Créer / Choisir
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResolveFamilierRequest(req.pjIdx, true, false)}
                          className="px-2.5 py-1 rounded bg-[#234d2d] hover:bg-[#2d633a] border border-[#4a8556] text-[#d5fce0] font-bold text-[11px] cursor-pointer"
                        >
                          🔓 Déverrouiller seul
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResolveFamilierRequest(req.pjIdx, false)}
                          className="px-2.5 py-1 rounded bg-[#4a1818] hover:bg-[#612020] border border-[#a33939] text-[#ffd4d4] font-bold text-[11px] cursor-pointer"
                        >
                          🚫 Refuser
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Filter Bar */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--co-border-subtle)]">
              {/* Filtre type PJ / PNJ / Familiers */}
              <div className="flex flex-wrap items-center gap-1 bg-[var(--co-inset)] p-1 rounded-lg border border-[var(--co-border-subtle)]">
                {([
                  { key: 'all', label: `Tous (${tableData.pjs.length})` },
                  {
                    key: 'pj',
                    label: `PJ (${tableData.pjs.filter((p) => !p.isPnj && !p.isFamilier).length})`,
                  },
                  {
                    key: 'pnj',
                    label: `PNJ (${tableData.pjs.filter((p) => p.isPnj && !p.isFamilier).length})`,
                  },
                  {
                    key: 'familier',
                    label: `🐾 Familiers & Comp. (${tableData.pjs.filter((p) => p.isFamilier).length})`,
                  },
                ] as const).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setPjTypeFilter(tab.key)}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                      pjTypeFilter === tab.key
                        ? tab.key === 'familier'
                          ? 'bg-[#234d2d] text-[#d5fce0] border border-[#4a8556]'
                          : 'bg-[var(--co-accent)] text-[var(--co-accent-fg)]'
                        : 'text-[var(--co-text-soft)] hover:bg-[var(--co-sub)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative flex-1 min-w-[180px]">
                <Search className="w-3.5 h-3.5 text-[var(--co-muted)] absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Rechercher par nom, espèce, maître, joueur..."
                  value={pjSearch}
                  onChange={(e) => setPjSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-xs text-[var(--co-text)] outline-none"
                />
              </div>

              <select
                value={pjProfFilter}
                onChange={(e) => setPjProfFilter(e.target.value)}
                className="px-3 py-1.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-xs text-[var(--co-text)] outline-none"
              >
                <option value="">Tous les profils</option>
                {[...new Set(tableData.pjs.map((p) => p.profil).filter(Boolean))].map((pr) => (
                  <option key={pr} value={pr}>
                    {pr}
                  </option>
                ))}
              </select>

              <select
                value={pjRaceFilter}
                onChange={(e) => setPjRaceFilter(e.target.value)}
                className="px-3 py-1.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-xs text-[var(--co-text)] outline-none"
              >
                <option value="">{isHp ? 'Toutes les maisons / écoles' : isCoc ? 'Toutes les origines' : 'Toutes les races'}</option>
                {[...new Set(tableData.pjs.map((p) => p.race).filter(Boolean))].map((rc) => (
                  <option key={rc} value={rc}>
                    {rc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Grid of PJ / PNJ / Familier cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {tableData.pjs
              .filter((p) => {
                const str = (
                  (p.name || '') +
                  (p.player || '') +
                  (p.persoTraits || '') +
                  (p.familierEspece || '') +
                  (p.masterName || '') +
                  (p.familierCategorie || '')
                ).toLowerCase();
                const matchQ = str.includes(pjSearch.toLowerCase());
                const matchProf = !pjProfFilter || p.profil === pjProfFilter;
                const matchRace = !pjRaceFilter || p.race === pjRaceFilter;
                const matchType =
                  pjTypeFilter === 'all'
                    ? true
                    : pjTypeFilter === 'familier'
                    ? Boolean(p.isFamilier)
                    : pjTypeFilter === 'pnj'
                    ? Boolean(p.isPnj && !p.isFamilier)
                    : !p.isPnj && !p.isFamilier;
                return matchQ && matchProf && matchRace && matchType;
              })
              .map((p, idx) => {
                const pjIdx = tableData.pjs.indexOf(p);
                const st = calcStats(p, p.system || gameSystem);
                const hpMax = p.hpMaxManual || p.hpMaxAuto || p.hpBase || (st ? st.hpMax : 10);
                const defVal = (p as any).def || (st ? st.def : p.defManual ?? 12);
                const pmMax = p.pmMaxManual !== null && p.pmMaxManual !== undefined ? p.pmMaxManual : (st ? st.pmMax : 0);
                const pmCurrent = p.pm !== undefined && p.pm !== null ? p.pm : pmMax;
                const isFam = Boolean(p.isFamilier);
                const eligibleMasters = tableData.pjs.filter((m) => !m.isFamilier);
                const linkedMaster = isFam
                  ? eligibleMasters.find(
                      (m) =>
                        (p.masterId && m.id === p.masterId) ||
                        (p.masterName && (m.name || '').trim().toLowerCase() === p.masterName.trim().toLowerCase())
                    )
                  : undefined;
                const ownedFamiliers = !isFam ? getLinkedFamiliersForMaster(p, tableData.pjs) : [];

                const handleTogglePjState = (stName: string) => {
                  if (pjIdx < 0) return;
                  const list = [...tableData.pjs];
                  const current = list[pjIdx].etats || [];
                  const exists = current.includes(stName);
                  const newStates = exists
                    ? current.filter((s) => s !== stName)
                    : [...current, stName];
                  list[pjIdx] = { ...list[pjIdx], etats: newStates };

                  // Sync also combatant if present in tableData.combatants
                  const updatedCombatants = tableData.combatants.map((c) => {
                    if (c.pjRefId === p.id || (p.name && (c.n || '').startsWith(p.name))) {
                      return { ...c, etats: newStates };
                    }
                    return c;
                  });

                  onUpdateTableData({ ...tableData, pjs: list, combatants: updatedCombatants });
                };

                const isOnline = !isFam && onlineHeroes.some(
                  (h) => (!!h.id && h.id === p.id) || (h.name || '').toLowerCase() === (p.name || '').toLowerCase()
                );
                const pjCol = !p.isPnj && !isFam ? getPjColor(p, tableData.pjs) : null;

                return (
                  <div
                    key={p.id || idx}
                    style={
                      pjCol
                        ? {
                            borderColor: pjCol.borderHex,
                            backgroundImage: `linear-gradient(${pjCol.softBg}, ${pjCol.softBg})`,
                          }
                        : undefined
                    }
                    className={`p-4 bg-[var(--co-panel)] border rounded-xl flex flex-col justify-between space-y-3 ${
                      isFam
                        ? 'border-[#4a8556] bg-gradient-to-b from-[#131e16] to-[var(--co-panel)]'
                        : p.isPnj
                        ? 'border-[#3b597a]'
                        : 'border-[var(--co-border)]'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between mb-1 gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          {p.portrait && (
                            <button
                              type="button"
                              onClick={() => setSelectedCharacterModal(p)}
                              className={`w-11 h-11 rounded-lg overflow-hidden border shrink-0 shadow-sm cursor-pointer ${
                                isFam
                                  ? 'border-[#4a8556] hover:border-[#9ff0b2]'
                                  : 'border-[var(--co-accent)]/60 hover:border-[#f3d48d]'
                              }`}
                              title="Ouvrir la fiche complète"
                            >
                              <img
                                src={p.portrait}
                                alt={p.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            </button>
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
                            className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase border ${
                              isFam
                                ? 'bg-[#152d1c] text-[#9ff0b2] border-[#4a8556]'
                                : p.isPnj
                                ? 'bg-[#18283a] text-[#7db5ff] border-[#2b4c6f]'
                                : 'bg-[var(--co-sub)] text-[var(--co-accent-bright)] border-[var(--co-accent)]/40'
                            }`}
                          >
                            {isFam
                              ? `${p.rolePnj === 'Compagnon' ? '🤝 Compagnon' : '🐾 Familier'}${p.familierEspece ? ` · ${p.familierEspece}` : ''}`
                              : p.isPnj
                              ? p.rolePnj || 'PNJ Allié'
                              : 'PJ'}
                          </span>
                          {isOnline && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#18301c] text-[#7fb069] border border-[#2b5431] font-bold flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#7fb069] animate-pulse" />
                              En ligne
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedCharacterModal(p)}
                            style={pjCol ? { color: pjCol.hex } : undefined}
                            className={`font-serif-co text-base hover:text-[#fff] hover:underline cursor-pointer flex items-center gap-1.5 font-bold ${
                              isFam ? 'text-[#b7f7c7]' : 'text-[var(--co-accent-bright)]'
                            }`}
                            title="Cliquer pour afficher la fiche complète"
                          >
                            {pjCol && (
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: pjCol.hex }}
                                aria-hidden="true"
                              />
                            )}
                            <span>{p.name}</span>
                            <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                          </button>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {isFam && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingFamilier(p);
                                setFamilierDefaultMaster(
                                  p.masterName ? { id: p.masterId, name: p.masterName } : null
                                );
                                setIsFamilierCreatorOpen(true);
                              }}
                              className="p-1 rounded text-[#9ff0b2] hover:text-white hover:bg-[#1e3a24] cursor-pointer"
                              title="Modifier la fiche du familier"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => {
                              if (pjIdx < 0) return;
                              const removed = tableData.pjs[pjIdx];
                              const list = tableData.pjs
                                .filter((_, i) => i !== pjIdx)
                                .map((c) => {
                                  if (
                                    !removed.isFamilier &&
                                    c.isFamilier &&
                                    ((removed.id && c.masterId === removed.id) ||
                                      (removed.name &&
                                        c.masterName &&
                                        c.masterName.trim().toLowerCase() === removed.name.trim().toLowerCase()))
                                  ) {
                                    return {
                                      ...c,
                                      masterId: undefined,
                                      masterName: undefined,
                                      player: 'Familier (Disponible)',
                                    };
                                  }
                                  return c;
                                });
                              onUpdateTableData({ ...tableData, pjs: list });
                            }}
                            className="p-1 rounded text-[var(--co-muted)] hover:text-[#cf5544] cursor-pointer"
                            title="Supprimer du groupe"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="text-xs text-[var(--co-muted)]">
                        {isFam ? (
                          <span>
                            {p.familierCategorie || 'Familier'} • Niv. {p.level}
                            {p.vitesse ? ` • ${p.vitesse}` : ''}
                          </span>
                        ) : (
                          <>
                            {!p.isPnj && (
                              <span>
                                Joueur : <b className="text-[var(--co-text)]">{p.player || 'Anonyme'}</b> •{' '}
                              </span>
                            )}
                            {p.race} • {p.profil} Niv. {p.level}
                          </>
                        )}
                      </div>

                      {/* Sélecteur rapide du maître lié pour les familiers */}
                      {isFam && (
                        <div className="mt-2 p-2 rounded-lg bg-[#102116] border border-[#2d5e37] flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-1.5 min-w-0 flex-1">
                            <Link2 className="w-3.5 h-3.5 text-[#86efac] shrink-0" />
                            <select
                              value={
                                linkedMaster
                                  ? linkedMaster.id || linkedMaster.name
                                  : ''
                              }
                              onChange={(e) => handleChangeFamilierMaster(p.id || p.name, e.target.value)}
                              className="w-full bg-[#0b160f] border border-[#2d5236] rounded px-2 py-1 text-[11px] font-semibold text-[#d5fce0] outline-none cursor-pointer"
                              title="Lier ce familier à un PJ ou PNJ du groupe"
                            >
                              <option value="">— Libre (aucun maître lié) —</option>
                              {eligibleMasters.map((m) => (
                                <option key={m.id || m.name} value={m.id || m.name}>
                                  Maître : {m.name} ({m.isPnj ? 'PNJ' : 'PJ'})
                                </option>
                              ))}
                            </select>
                          </div>
                          {linkedMaster && (
                            <button
                              type="button"
                              onClick={() => setSelectedCharacterModal(linkedMaster)}
                              className="px-2 py-1 rounded bg-[#183320] hover:bg-[#234d2d] border border-[#4a8556] text-[10px] font-bold text-[#9ff0b2] shrink-0 cursor-pointer"
                              title={`Ouvrir la fiche de ${linkedMaster.name}`}
                            >
                              Voir maître
                            </button>
                          )}
                        </div>
                      )}

                      {/* PV et DÉFENSE / CA avec ajustement direct par le MJ */}
                      <div className="mt-2.5 pt-2 border-t border-[var(--co-border-subtle)] flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              if (pjIdx < 0) return;
                              const list = [...tableData.pjs];
                              const newHp = Math.max(0, p.hp - 1);
                              list[pjIdx] = { ...list[pjIdx], hp: newHp };
                              const updatedCombatants = tableData.combatants.map((c) => {
                                if (
                                  (c.pjRefId && c.pjRefId === p.id) ||
                                  c.id === p.id ||
                                  (c.n && p.name && (c.n.trim().toLowerCase() === p.name.trim().toLowerCase() || c.n.startsWith(p.name)))
                                ) {
                                  return { ...c, hp: newHp };
                                }
                                return c;
                              });
                              onUpdateTableData({ ...tableData, pjs: list, combatants: updatedCombatants });
                            }}
                            className="w-5 h-5 rounded bg-[#2b1416] hover:bg-[#3d1a1e] text-[#ff8080] font-bold flex items-center justify-center cursor-pointer border border-[#6d252b]"
                            title="-1 PV"
                          >
                            -
                          </button>
                          <span>PV :</span>
                          <b className={p.hp <= 0 ? 'text-[#ff5555]' : 'text-[#6fa85b]'}>{p.hp}</b> / {hpMax}
                          <button
                            type="button"
                            onClick={() => {
                              if (pjIdx < 0) return;
                              const list = [...tableData.pjs];
                              const newHp = Math.min(hpMax, p.hp + 1);
                              list[pjIdx] = { ...list[pjIdx], hp: newHp };
                              const updatedCombatants = tableData.combatants.map((c) => {
                                if (
                                  (c.pjRefId && c.pjRefId === p.id) ||
                                  c.id === p.id ||
                                  (c.n && p.name && (c.n.trim().toLowerCase() === p.name.trim().toLowerCase() || c.n.startsWith(p.name)))
                                ) {
                                  return { ...c, hp: newHp };
                                }
                                return c;
                              });
                              onUpdateTableData({ ...tableData, pjs: list, combatants: updatedCombatants });
                            }}
                            className="w-5 h-5 rounded bg-[#172b1a] hover:bg-[#203d24] text-[#86efac] font-bold flex items-center justify-center cursor-pointer border border-[#276e43]"
                            title="+1 PV"
                          >
                            +
                          </button>
                        </div>
                        <div className="flex items-center gap-1 font-bold text-[#7db5ff]">
                          <Shield className="w-3.5 h-3.5" />
                          <span>DEF :</span>
                          <span className="text-white">{defVal}</span>
                        </div>
                      </div>

                      {/* POINTS DE MANA (PM) avec ajustement direct par le MJ */}
                      <div className="mt-1.5 pt-1.5 border-t border-[#1e3450]/60 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              if (pjIdx < 0) return;
                              const list = [...tableData.pjs];
                              const cur = list[pjIdx].pm !== undefined && list[pjIdx].pm !== null ? list[pjIdx].pm : pmMax;
                              const newPm = Math.max(0, (cur ?? pmMax) - 1);
                              list[pjIdx] = { ...list[pjIdx], pm: newPm };
                              onUpdateTableData({ ...tableData, pjs: list });
                            }}
                            className="w-5 h-5 rounded bg-[#162538] hover:bg-[#203652] text-[#8dbbff] font-bold flex items-center justify-center cursor-pointer border border-[#2e5077]"
                            title="-1 PM"
                          >
                            -
                          </button>
                          <span className="flex items-center gap-1 text-[#8dbbff] font-semibold">
                            <Sparkles className="w-3.5 h-3.5 text-[#8dbbff]" />
                            <span>PM :</span>
                          </span>
                          <b className={pmCurrent <= 0 && pmMax > 0 ? 'text-[#ff5555]' : 'text-[#8dbbff]'}>
                            {pmCurrent}
                          </b>
                          <span className="text-[#688eb8]">/ {pmMax}</span>
                          <button
                            type="button"
                            onClick={() => {
                              if (pjIdx < 0) return;
                              const list = [...tableData.pjs];
                              const cur = list[pjIdx].pm !== undefined && list[pjIdx].pm !== null ? list[pjIdx].pm : pmMax;
                              const newPm = pmMax > 0 ? Math.min(pmMax, (cur ?? pmMax) + 1) : (cur ?? pmMax) + 1;
                              list[pjIdx] = { ...list[pjIdx], pm: newPm };
                              onUpdateTableData({ ...tableData, pjs: list });
                            }}
                            className="w-5 h-5 rounded bg-[#162538] hover:bg-[#203652] text-[#8dbbff] font-bold flex items-center justify-center cursor-pointer border border-[#2e5077]"
                            title="+1 PM"
                          >
                            +
                          </button>
                        </div>
                        {pmMax > 0 ? (
                          <div className="flex items-center gap-1.5">
                            <div className="w-14 h-2 bg-[#090e15] rounded-full overflow-hidden border border-[#203652]">
                              <div
                                className="h-full bg-gradient-to-r from-[#3a69a1] to-[#8dbbff] rounded-full transition-all"
                                style={{
                                  width: `${Math.max(0, Math.min(100, Math.round((100 * pmCurrent) / pmMax)))}%`,
                                }}
                              />
                            </div>
                            <span className="text-[10px] text-[#7eaadb] font-mono">
                              {Math.round((100 * pmCurrent) / pmMax)}%
                            </span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-[#556e8c] italic">Sans réserve</span>
                        )}
                      </div>

                      {/* Points de capacité & Cadeau RP (masqué pour les familiers) */}
                      {!isFam && (
                        <>
                          <div className="mt-2 pt-2 border-t border-[var(--co-border-subtle)] flex items-center justify-between text-xs">
                            <span className="text-[var(--co-muted)]">
                              Pts Capacité : <b className="text-[var(--co-accent-bright)]">{p.ptsCap || 0}</b>
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                if (pjIdx < 0) return;
                                const list = [...tableData.pjs];
                                const currentPts = list[pjIdx].ptsCap || 0;
                                const gifts = (list[pjIdx].ptsCapCadeaux || 0) + 1;
                                list[pjIdx] = { ...list[pjIdx], ptsCap: currentPts + 1, ptsCapCadeaux: gifts };
                                onUpdateTableData({ ...tableData, pjs: list });
                                success(`🎁 +1 Point de Capacité Cadeau offert à ${p.name} (Total : ${currentPts + 1}) !`);
                              }}
                              className="px-2 py-0.5 rounded bg-gradient-to-r from-[#855325] to-[#593313] hover:brightness-110 text-[#f7e0b5] border border-[#a8743d] font-bold text-[10px] flex items-center gap-1 cursor-pointer shadow-xs"
                              title="Offrir à distance +1 point de capacité pour récompenser un excellent RP"
                            >
                              <Gift className="w-3 h-3 text-[var(--co-accent-bright)]" />
                              <span>+1 Pt Cadeau RP</span>
                            </button>
                          </div>

                          {/* Bourse / Budget individuel du héros visible et modifiable en direct par le MJ */}
                          {(isHp || p.system === 'hp') ? (
                          <div className="mt-2 pt-2 border-t border-[#4c2f7a]/70 text-xs space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-[#e9d5ff] flex items-center gap-1 text-[11px]">
                                <span>🏦</span> Gringotts :
                              </span>
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] text-[#fde047] font-mono font-bold">
                                  {formatWizardingBourse(p.bourse)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => pjIdx >= 0 && setMoneyCalcTarget({ type: 'pj', pjIndex: pjIdx })}
                                  className="p-1 rounded bg-[#1d1233] hover:bg-[#2c1c4d] text-[#e9d5ff] border border-[#6b21a8] cursor-pointer"
                                  title={`Ouvrir le Convertisseur Gringotts pour ${p.name}`}
                                >
                                  <Calculator className="w-3 h-3" />
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-3 gap-1.5 text-center">
                              {/* Gallions */}
                              <div className="bg-[#21160d] border border-[#785c1b] rounded p-1 flex items-center justify-between">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (pjIdx < 0) return;
                                    const res = subtractWizardingBourse(p.bourse || { po: 0, pa: 0, pc: 0 }, { po: 1 });
                                    handleUpdatePjBourse(pjIdx, res.next);
                                  }}
                                  className="w-4 h-4 rounded bg-[#120b06] hover:bg-[#2b170c] text-[var(--co-text)] font-bold text-[10px] flex items-center justify-center cursor-pointer border border-[#3d2716]"
                                  title="-1 Gallion"
                                >
                                  -
                                </button>
                                <span className="text-[11px] font-mono font-bold text-[#fde047]">
                                  {p.bourse?.po || 0} <span className="text-[9px] text-[#ca8a04]">G</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (pjIdx < 0) return;
                                    handleUpdatePjBourse(
                                      pjIdx,
                                      addWizardingBourse(p.bourse || { po: 0, pa: 0, pc: 0 }, { po: 1 })
                                    );
                                  }}
                                  className="w-4 h-4 rounded bg-[#120b06] hover:bg-[#2b170c] text-[#fde047] font-bold text-[10px] flex items-center justify-center cursor-pointer border border-[#3d2716]"
                                  title="+1 Gallion"
                                >
                                  +
                                </button>
                              </div>

                              {/* Mornilles */}
                              <div className="bg-[#171b22] border border-[#364254] rounded p-1 flex items-center justify-between">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (pjIdx < 0) return;
                                    const res = subtractWizardingBourse(p.bourse || { po: 0, pa: 0, pc: 0 }, { pa: 1 });
                                    handleUpdatePjBourse(pjIdx, res.next);
                                  }}
                                  className="w-4 h-4 rounded bg-[#0e1117] hover:bg-[#1d2633] text-[var(--co-text)] font-bold text-[10px] flex items-center justify-center cursor-pointer border border-[#2a374a]"
                                  title="-1 Mornille"
                                >
                                  -
                                </button>
                                <span className="text-[11px] font-mono font-bold text-[#e2e8f0]">
                                  {p.bourse?.pa || 0} <span className="text-[9px] text-[#7d8c9e]">M</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (pjIdx < 0) return;
                                    handleUpdatePjBourse(
                                      pjIdx,
                                      addWizardingBourse(p.bourse || { po: 0, pa: 0, pc: 0 }, { pa: 1 })
                                    );
                                  }}
                                  className="w-4 h-4 rounded bg-[#0e1117] hover:bg-[#1d2633] text-[#e2e8f0] font-bold text-[10px] flex items-center justify-center cursor-pointer border border-[#2a374a]"
                                  title="+1 Mornille"
                                >
                                  +
                                </button>
                              </div>

                              {/* Noises */}
                              <div className="bg-[#21140e] border border-[#522918] rounded p-1 flex items-center justify-between">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (pjIdx < 0) return;
                                    const res = subtractWizardingBourse(p.bourse || { po: 0, pa: 0, pc: 0 }, { pc: 1 });
                                    handleUpdatePjBourse(pjIdx, res.next);
                                  }}
                                  className="w-4 h-4 rounded bg-[#120a06] hover:bg-[#2e1509] text-[var(--co-text)] font-bold text-[10px] flex items-center justify-center cursor-pointer border border-[#3d1c0e]"
                                  title="-1 Noise"
                                >
                                  -
                                </button>
                                <span className="text-[11px] font-mono font-bold text-[#fdba74]">
                                  {p.bourse?.pc || 0} <span className="text-[9px] text-[#9e6d42]">N</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (pjIdx < 0) return;
                                    handleUpdatePjBourse(
                                      pjIdx,
                                      addWizardingBourse(p.bourse || { po: 0, pa: 0, pc: 0 }, { pc: 1 })
                                    );
                                  }}
                                  className="w-4 h-4 rounded bg-[#120a06] hover:bg-[#2e1509] text-[#fdba74] font-bold text-[10px] flex items-center justify-center cursor-pointer border border-[#3d1c0e]"
                                  title="+1 Noise"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          </div>
                          ) : (isCoc || p.system === 'coc') ? (
                            <div className="mt-2 pt-2 border-t border-[#274c30]/70 text-xs space-y-1.5">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-[#86efac] flex items-center gap-1 text-[11px]">
                                  <span>💶</span> Budget :
                                </span>
                                <span className="text-[11px] text-[#bbf7d0] font-mono font-bold">
                                  {(p.bourse?.po || 0).toLocaleString('fr-FR')} €
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-1 bg-[#101c14] border border-[#2d5236] rounded p-1">
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (pjIdx < 0) return;
                                      const cur = p.bourse?.po || 0;
                                      handleUpdatePjBourse(pjIdx, { po: Math.max(0, cur - 50), pa: 0, pc: 0 });
                                    }}
                                    className="px-1.5 py-0.5 rounded bg-[#1b0f0f] hover:bg-[#2d1616] text-[#fca5a5] font-bold text-[10px] cursor-pointer border border-[#542424]"
                                    title="-50 €"
                                  >
                                    -50
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (pjIdx < 0) return;
                                      const cur = p.bourse?.po || 0;
                                      handleUpdatePjBourse(pjIdx, { po: Math.max(0, cur - 10), pa: 0, pc: 0 });
                                    }}
                                    className="px-1.5 py-0.5 rounded bg-[#1b0f0f] hover:bg-[#2d1616] text-[#fca5a5] font-bold text-[10px] cursor-pointer border border-[#542424]"
                                    title="-10 €"
                                  >
                                    -10
                                  </button>
                                </div>
                                <span className="text-[11px] font-mono font-bold text-[#86efac]">
                                  {p.bourse?.po || 0} €
                                </span>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (pjIdx < 0) return;
                                      const cur = p.bourse?.po || 0;
                                      handleUpdatePjBourse(pjIdx, { po: cur + 10, pa: 0, pc: 0 });
                                    }}
                                    className="px-1.5 py-0.5 rounded bg-[#112416] hover:bg-[#193621] text-[#86efac] font-bold text-[10px] cursor-pointer border border-[#2d5e37]"
                                    title="+10 €"
                                  >
                                    +10
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (pjIdx < 0) return;
                                      const cur = p.bourse?.po || 0;
                                      handleUpdatePjBourse(pjIdx, { po: cur + 50, pa: 0, pc: 0 });
                                    }}
                                    className="px-1.5 py-0.5 rounded bg-[#112416] hover:bg-[#193621] text-[#86efac] font-bold text-[10px] cursor-pointer border border-[#2d5e37]"
                                    title="+50 €"
                                  >
                                    +50
                                  </button>
                                </div>
                              </div>
                            </div>
                          ) : (
                          <div className="mt-2 pt-2 border-t border-[var(--co-border-subtle)]/70 text-xs space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-[var(--co-accent-bright)] flex items-center gap-1 text-[11px]">
                                <Coins className="w-3.5 h-3.5 text-[var(--co-accent)]" /> Bourse :
                              </span>
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] text-[var(--co-text)] font-mono font-bold">
                                  ≈ {((((p.bourse?.po || 0) * 100) + ((p.bourse?.pa || 0) * 10) + (p.bourse?.pc || 0)) / 100).toFixed(2)} PO
                                </span>
                                <button
                                  type="button"
                                  onClick={() => pjIdx >= 0 && setMoneyCalcTarget({ type: 'pj', pjIndex: pjIdx })}
                                  className="p-1 rounded bg-[var(--co-elev)] hover:bg-[var(--co-elev)] text-[var(--co-accent-bright)] border border-[var(--co-border-strong)] cursor-pointer"
                                  title={`Ouvrir la Calculatrice Ancienne pour ${p.name}`}
                                >
                                  <Calculator className="w-3 h-3" />
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-3 gap-1.5 text-center">
                              {/* PO */}
                              <div className="bg-[#21160d] border border-[var(--co-border-strong)] rounded p-1 flex items-center justify-between">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (pjIdx < 0) return;
                                    const cur = p.bourse || { po: 0, pa: 0, pc: 0 };
                                    handleUpdatePjBourse(pjIdx, { ...cur, po: Math.max(0, (cur.po || 0) - 1) });
                                  }}
                                  className="w-4 h-4 rounded bg-[#120b06] hover:bg-[#2b170c] text-[var(--co-text)] font-bold text-[10px] flex items-center justify-center cursor-pointer border border-[#3d2716]"
                                  title="-1 PO"
                                >
                                  -
                                </button>
                                <span className="text-[11px] font-mono font-bold text-[var(--co-accent-bright)]">
                                  {p.bourse?.po || 0} <span className="text-[9px] text-[var(--co-muted)]">PO</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (pjIdx < 0) return;
                                    const cur = p.bourse || { po: 0, pa: 0, pc: 0 };
                                    handleUpdatePjBourse(pjIdx, { ...cur, po: (cur.po || 0) + 1 });
                                  }}
                                  className="w-4 h-4 rounded bg-[#120b06] hover:bg-[#2b170c] text-[var(--co-accent-bright)] font-bold text-[10px] flex items-center justify-center cursor-pointer border border-[#3d2716]"
                                  title="+1 PO"
                                >
                                  +
                                </button>
                              </div>

                              {/* PA */}
                              <div className="bg-[#171b22] border border-[#364254] rounded p-1 flex items-center justify-between">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (pjIdx < 0) return;
                                    const cur = p.bourse || { po: 0, pa: 0, pc: 0 };
                                    handleUpdatePjBourse(pjIdx, { ...cur, pa: Math.max(0, (cur.pa || 0) - 1) });
                                  }}
                                  className="w-4 h-4 rounded bg-[#0e1117] hover:bg-[#1d2633] text-[var(--co-text)] font-bold text-[10px] flex items-center justify-center cursor-pointer border border-[#2a374a]"
                                  title="-1 PA"
                                >
                                  -
                                </button>
                                <span className="text-[11px] font-mono font-bold text-[#cbd5e1]">
                                  {p.bourse?.pa || 0} <span className="text-[9px] text-[#7d8c9e]">PA</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (pjIdx < 0) return;
                                    const cur = p.bourse || { po: 0, pa: 0, pc: 0 };
                                    handleUpdatePjBourse(pjIdx, { ...cur, pa: (cur.pa || 0) + 1 });
                                  }}
                                  className="w-4 h-4 rounded bg-[#0e1117] hover:bg-[#1d2633] text-[#cbd5e1] font-bold text-[10px] flex items-center justify-center cursor-pointer border border-[#2a374a]"
                                  title="+1 PA"
                                >
                                  +
                                </button>
                              </div>

                              {/* PC */}
                              <div className="bg-[#21140e] border border-[#522918] rounded p-1 flex items-center justify-between">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (pjIdx < 0) return;
                                    const cur = p.bourse || { po: 0, pa: 0, pc: 0 };
                                    handleUpdatePjBourse(pjIdx, { ...cur, pc: Math.max(0, (cur.pc || 0) - 1) });
                                  }}
                                  className="w-4 h-4 rounded bg-[#120a06] hover:bg-[#2e1509] text-[var(--co-text)] font-bold text-[10px] flex items-center justify-center cursor-pointer border border-[#3d1c0e]"
                                  title="-1 PC"
                                >
                                  -
                                </button>
                                <span className="text-[11px] font-mono font-bold text-[#f59e0b]">
                                  {p.bourse?.pc || 0} <span className="text-[9px] text-[#9e6d42]">PC</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (pjIdx < 0) return;
                                    const cur = p.bourse || { po: 0, pa: 0, pc: 0 };
                                    handleUpdatePjBourse(pjIdx, { ...cur, pc: (cur.pc || 0) + 1 });
                                  }}
                                  className="w-4 h-4 rounded bg-[#120a06] hover:bg-[#2e1509] text-[#f59e0b] font-bold text-[10px] flex items-center justify-center cursor-pointer border border-[#3d1c0e]"
                                  title="+1 PC"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          </div>
                          )}
                        </>
                      )}

                      {/* Aperçu Attaques & Capacités spéciales pour les Familiers */}
                      {isFam && (
                        <div className="mt-2 p-2 rounded-lg bg-[#0d1811] border border-[#274c30] space-y-1.5 text-[11px]">
                          {p.armes && p.armes.length > 0 && (
                            <div className="text-[var(--co-text)]">
                              <b className="text-[#86efac]">⚔️ Attaque :</b>{' '}
                              {p.armes.map((w) => `${w.n} (${w.dm})`).join(' · ')}
                            </div>
                          )}
                          {p.capacitesSpeciales && p.capacitesSpeciales.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {p.capacitesSpeciales.map((cap, ci) => (
                                <span
                                  key={ci}
                                  title={cap.t}
                                  className="px-1.5 py-0.5 rounded bg-[#152d1c] border border-[#356b43] text-[10px] text-[#b7f7c7] font-semibold"
                                >
                                  ✦ {cap.n}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Compagnons & Familiers liés sur les fiches PJ / PNJ + Cadenas MJ */}
                      {!isFam && (
                        <div className="mt-2 p-2 rounded-lg bg-[#0f1912] border border-[#274c30]/80 space-y-1.5">
                          <div className="flex items-center justify-between gap-1.5 flex-wrap">
                            <span className="text-[10px] uppercase font-bold text-[#9ff0b2] flex items-center gap-1">
                              <span>🐾</span> Compagnons &amp; Familiers ({ownedFamiliers.length})
                            </span>
                            <div className="flex items-center gap-1">
                              {!p.isPnj && pjIdx >= 0 && (
                                <button
                                  type="button"
                                  onClick={() => handleTogglePjFamilierLock(pjIdx)}
                                  className={`px-2 py-0.5 rounded border text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                                    p.familierAccess?.unlocked
                                      ? 'bg-[#173620] hover:bg-[#1f472b] border-[#4a8556] text-[#86efac]'
                                      : 'bg-[#2b1d10] hover:bg-[#3d2916] border-[#a8743d] text-[#fde047]'
                                  }`}
                                  title={
                                    p.familierAccess?.unlocked
                                      ? 'Cliquer pour recadenasser l’onglet Compagnon / Familier du joueur'
                                      : 'Cliquer pour déverrouiller l’onglet Compagnon / Familier pour ce joueur'
                                  }
                                >
                                  {p.familierAccess?.unlocked ? (
                                    <>
                                      <Unlock className="w-2.5 h-2.5" /> Ouvert
                                    </>
                                  ) : (
                                    <>
                                      <Lock className="w-2.5 h-2.5" /> Cadenassé
                                    </>
                                  )}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingFamilier(null);
                                  setFamilierDefaultMaster({ id: p.id, name: p.name });
                                  setIsFamilierCreatorOpen(true);
                                }}
                                className="px-2 py-0.5 rounded bg-[#1a3822] hover:bg-[#234d2d] border border-[#4a8556] text-[10px] font-bold text-[#d5fce0] flex items-center gap-1 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" /> Lier
                              </button>
                            </div>
                          </div>
                          {ownedFamiliers.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {ownedFamiliers.map((fam) => {
                                const famHpMax = fam.hpMaxManual || fam.hpMaxAuto || fam.hpBase || 8;
                                return (
                                  <button
                                    key={fam.id || fam.name}
                                    type="button"
                                    onClick={() => setSelectedCharacterModal(fam)}
                                    className="px-2 py-1 rounded-md bg-[#16291c] hover:bg-[#1e3a27] border border-[#3a7048] text-[11px] text-[#d5fce0] flex items-center gap-1.5 cursor-pointer"
                                    title="Ouvrir la fiche du familier"
                                  >
                                    {fam.portrait && (
                                      <img
                                        src={fam.portrait}
                                        alt={fam.name}
                                        className="w-4 h-4 rounded object-cover"
                                      />
                                    )}
                                    <span className="font-bold">{fam.name}</span>
                                    <span className="text-[10px] text-[#86efac] font-mono">
                                      {fam.hp}/{famHpMax} PV
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-[10px] text-[#6d8c75] italic">
                              Aucun familier lié à {(p.name || 'ce héros').split(' ')[0]}.
                            </p>
                          )}
                        </div>
                      )}

                      {/* ÉTATS PRÉJUDICIABLES */}
                      <div className="mt-2.5 pt-2 border-t border-[var(--co-border-subtle)]">
                        <div className="flex items-center gap-1.5 mb-1.5 text-[11px] text-[var(--co-muted)] font-bold uppercase">
                          <span>États :</span>
                        </div>
                        <StateBadgeList
                          activeStates={p.etats || []}
                          onToggleState={handleTogglePjState}
                          onSelectDetail={(state) => setDetailItem({ type: 'etat', data: state })}
                          allowEdit={true}
                          compact={true}
                        />
                      </div>

                      {/* CONTRÔLE MJ : BOÎTE À BONBONS DE L'OBSCURE */}
                      {p.candyBox && (() => {
                        const candyTotalLeft = Object.values(p.candyBox.counts || {}).reduce(
                          (acc, val) => acc + (Number(val) || 0),
                          0
                        );
                        const tastedList = Array.isArray(p.candyBox.tasted) ? p.candyBox.tasted : [];
                        const candyTastedCount = tastedList.length;
                        const pendingReq = p.candyBox.pendingTaste;
                        return (
                          <div className="mt-2 bg-[#1c0c29] border border-[#7e22ce]/70 rounded-lg p-2.5 text-xs space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-[#f5d0fe] text-[11px] flex items-center gap-1">
                                <span>🍬</span> Boîte à Bonbons ({candyTotalLeft}/48)
                              </span>
                              <span className="text-[10px] font-mono text-[#d8b4fe]">
                                {candyTastedCount}/12 goûtés &amp; validés
                              </span>
                            </div>

                            {/* Suivi visuel anti-triche des 12 couleurs */}
                            <div className="flex flex-wrap items-center gap-1">
                              {candiesCatalog12.map((candy) => {
                                const isTasted = tastedList.includes(candy.n);
                                const isPendingHere = pendingReq?.candyName === candy.n;
                                const left = p.candyBox?.counts?.[candy.n] ?? 4;
                                return (
                                  <span
                                    key={candy.n}
                                    title={`${candy.n} : ${isTasted ? `Goûté (${left}/4 restants)` : isPendingHere ? 'Validation demandée' : `Non goûté (${left}/4)`}`}
                                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                                      isPendingHere
                                        ? 'bg-[#3b2809] border-[#fde047] text-[#fde047] animate-pulse'
                                        : isTasted
                                        ? 'bg-[#2a1542] border-[#a855f7] text-[#f5d0fe]'
                                        : 'bg-[#12081c] border-[#3d2159] text-[#836c99]'
                                    }`}
                                  >
                                    <span
                                      className={`w-2 h-2 rounded-full border border-white/40 ${!isTasted && !isPendingHere ? 'opacity-45' : ''}`}
                                      style={{ backgroundColor: candy.couleur || '#a855f7' }}
                                    />
                                    <span>{isTasted ? `${left}/4` : isPendingHere ? '⏳' : '🔒'}</span>
                                  </span>
                                );
                              })}
                            </div>

                            {pendingReq && (
                              <div className="p-2 rounded-lg bg-[#3b2809] border border-[var(--co-accent)] text-xs text-[#fde047] flex flex-wrap items-center justify-between gap-2">
                                <span>
                                  ⏳ Veut goûter : <b>{pendingReq.candyName}</b>
                                </span>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleResolveCandyRequest(pjIdx, pendingReq.candyName, true)}
                                    className="px-2.5 py-1 rounded-md bg-[#6fa85b] hover:bg-[#7ebd67] text-black text-xs font-bold cursor-pointer"
                                  >
                                    ✓ Valider
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleResolveCandyRequest(pjIdx, pendingReq.candyName, false)}
                                    className="px-2.5 py-1 rounded-md bg-[#7a2222] hover:bg-[#9c2a2b] text-white text-xs font-bold cursor-pointer"
                                  >
                                    ✕ Refuser
                                  </button>
                                </div>
                              </div>
                            )}

                            <div className="flex flex-wrap items-center gap-1.5">
                              {!p.candyBox.unlocked ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (pjIdx < 0) return;
                                    const list = [...tableData.pjs];
                                    const cb = list[pjIdx].candyBox;
                                    if (!cb) return;
                                    list[pjIdx] = {
                                      ...list[pjIdx],
                                      candyBox: { ...cb, unlocked: true },
                                      dmPatchAt: Date.now(),
                                    };
                                    onUpdateTableData({ ...tableData, pjs: list });
                                    success(`🔓 Boîte à Bonbons débloquée pour ${p.name} !`);
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-[#6fa85b] hover:bg-[#7ebd67] text-black font-bold text-xs flex items-center gap-1 cursor-pointer"
                                >
                                  <Unlock className="w-3.5 h-3.5" /> Débloquer ouverture
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (pjIdx < 0) return;
                                    const list = [...tableData.pjs];
                                    const cb = list[pjIdx].candyBox;
                                    if (!cb) return;
                                    list[pjIdx] = {
                                      ...list[pjIdx],
                                      candyBox: { ...cb, unlocked: false },
                                      dmPatchAt: Date.now(),
                                    };
                                    onUpdateTableData({ ...tableData, pjs: list });
                                    info(`🔒 Boîte à Bonbons reverrouillée pour ${p.name}.`);
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-[#2a153d] hover:bg-[#3a1d54] text-[#d8b4fe] border border-[#7e22ce]/60 font-semibold text-xs flex items-center gap-1 cursor-pointer"
                                  title="Reverrouiller le coffret"
                                >
                                  <Lock className="w-3.5 h-3.5" /> Ouverte (Verrouiller)
                                </button>
                              )}

                              {candyTastedCount < 12 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (pjIdx < 0) return;
                                    const list = [...tableData.pjs];
                                    const cb = list[pjIdx].candyBox;
                                    if (!cb) return;
                                    const all12 = candiesCatalog12.map((c) => c.n);
                                    list[pjIdx] = {
                                      ...list[pjIdx],
                                      candyBox: { ...cb, unlocked: true, tasted: all12, pendingTaste: null },
                                      dmPatchAt: Date.now(),
                                    };
                                    onUpdateTableData({ ...tableData, pjs: list });
                                    success(`✨ Tous les 12 effets de la Boîte révélés à ${p.name} !`);
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-[var(--co-accent)] hover:brightness-110 text-[var(--co-accent-fg)] font-bold text-xs flex items-center gap-1 cursor-pointer"
                                >
                                  <Sparkles className="w-3.5 h-3.5" /> Tout révéler (12/12)
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })()}

                      {p.persoTraits && (
                        <p className="text-[11px] text-[var(--co-muted)] mt-2 italic line-clamp-2">
                          « {p.persoTraits} »
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setSelectedCharacterModal(p)}
                        className="flex-1 py-1.5 bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-accent)]/60 text-[var(--co-accent-bright)] text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all shadow-xs"
                        title="Ouvrir la fiche complète détaillée du personnage en pop-up"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-[var(--co-accent)]" /> Fiche Complète
                      </button>
                      <button
                        type="button"
                        onClick={() => sendPjToCombat(p)}
                        className="flex-1 py-1.5 bg-gradient-to-r from-[#8b2628] to-[#59191a] hover:brightness-110 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all shadow-xs"
                      >
                        <Swords className="w-3.5 h-3.5" /> Combat
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* ==================== 3. BESTIAIRE (DRS/COC + THARNÉA + PERSO) ==================== */}
      {activeTab === 'bestiaire' && (() => {
        const knownNames = new Set(
          [...db.bestiaire, ...(tharneaEnabled ? THARNEA_MONSTERS : [])].map((m) => (m.n || '').trim().toLowerCase())
        );
        const customMonsters = (tableData.bestiaire || []).filter(
          (m) => m.n && !knownNames.has(m.n.trim().toLowerCase())
        );
        const fullBestiaire = tharneaEnabled
          ? [...customMonsters, ...THARNEA_MONSTERS, ...db.bestiaire]
          : [...customMonsters, ...db.bestiaire];
        const availableFamilies = Array.from(new Set(fullBestiaire.map((m) => m.fam).filter(Boolean) as string[])).sort((a, b) =>
          a.localeCompare(b, 'fr')
        );

        return (
          <div className="space-y-3">
            {/* Sous-catégories des Bestiaires */}
            <div className="flex flex-wrap items-center gap-1.5 bg-[var(--co-panel)] p-2 rounded-xl border border-[var(--co-border)]">
              <span className="text-[10px] uppercase tracking-wider font-bold text-[var(--co-muted)] px-1.5">
                Bestiaires :
              </span>
              <button
                type="button"
                onClick={() => setBestSourceFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  bestSourceFilter === 'all'
                    ? 'bg-[var(--co-accent)] text-[var(--co-accent-fg)] shadow-xs'
                    : 'bg-[var(--co-sub)] text-[var(--co-muted)] hover:text-[var(--co-text)]'
                }`}
              >
                Tous ({fullBestiaire.length})
              </button>
              <button
                type="button"
                onClick={() => setBestSourceFilter('drs')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  bestSourceFilter === 'drs'
                    ? 'bg-[var(--co-accent)] text-[var(--co-accent-fg)] shadow-xs'
                    : 'bg-[var(--co-sub)] text-[var(--co-muted)] hover:text-[var(--co-text)]'
                }`}
              >
                {isHp
                  ? `Bestiaire Sorcier & Animaux Fantastiques (${db.bestiaire.length})`
                  : isCoc
                  ? `Bestiaire COC (${db.bestiaire.length})`
                  : `Bestiaire DRS Officiel (${db.bestiaire.length})`}
              </button>
              {tharneaEnabled && (
                <button
                  type="button"
                  onClick={() => setBestSourceFilter('tharnea')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                    bestSourceFilter === 'tharnea'
                      ? 'bg-[#6b21a8] text-[#f5d0fe] border border-[#a855f7] shadow-xs'
                      : 'bg-[#22152f]/70 text-[#cca3c7] hover:text-white border border-[#6b21a8]/40'
                  }`}
                >
                  <Sparkles className="w-3 h-3 text-[#ff8fed]" />
                  <span>Codex de l&apos;Obscure ({THARNEA_MONSTERS.length})</span>
                </button>
              )}
              {customMonsters.length > 0 && (
                <button
                  type="button"
                  onClick={() => setBestSourceFilter('custom')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    bestSourceFilter === 'custom'
                      ? 'bg-[#2e5c36] text-[#d5fce0] border border-[#6fa85b] shadow-xs'
                      : 'bg-[var(--co-sub)] text-[var(--co-muted)] hover:text-[var(--co-text)]'
                  }`}
                >
                  Créatures ajoutées ({customMonsters.length})
                </button>
              )}
            </div>

            <div className="bg-[var(--co-panel)] border border-[var(--co-border)] rounded-xl p-3.5 space-y-2.5">
              {/* Filters */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-[var(--co-muted)] absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Rechercher nom, attaque, capacité, milieu..."
                    value={bestSearch}
                    onChange={(e) => setBestSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-xs text-[var(--co-text)] outline-none"
                  />
                </div>

                <select
                  value={bestNcFilter}
                  onChange={(e) => setBestNcFilter(e.target.value)}
                  className="px-3 py-1.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-xs text-[var(--co-text)] outline-none"
                >
                  <option value="">Tous les NC</option>
                  <option value="0">NC 0</option>
                  <option value="1/2">NC 1/2</option>
                  <option value="1">NC 1</option>
                  <option value="2">NC 2</option>
                  <option value="3">NC 3</option>
                  <option value="4">NC 4</option>
                  <option value="5">NC 5</option>
                  <option value="6">NC 6</option>
                  <option value="7">NC 7</option>
                  <option value="8">NC 8</option>
                  <option value="9">NC 9</option>
                  <option value="10">NC 10+</option>
                </select>

                <select
                  value={bestFamFilter}
                  onChange={(e) => setBestFamFilter(e.target.value)}
                  className="px-3 py-1.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-xs text-[var(--co-text)] outline-none"
                >
                  <option value="">Toutes Familles / Milieux</option>
                  {availableFamilies.map((fam) => (
                    <option key={fam} value={fam}>
                      {fam}
                    </option>
                  ))}
                </select>

                {(bestSearch || bestNcFilter || bestFamFilter || bestSourceFilter !== 'all') && (
                  <button
                    onClick={() => {
                      setBestSearch('');
                      setBestNcFilter('');
                      setBestFamFilter('');
                      setBestSourceFilter('all');
                    }}
                    className="px-2.5 py-1 text-xs text-[var(--co-muted)] hover:text-[var(--co-text)]"
                  >
                    Effacer
                  </button>
                )}
              </div>
            </div>

            {/* List of Monsters */}
            <div className="space-y-2.5">
              {fullBestiaire
                .filter((m) => {
                  const isTharneaMob = m.source === 'tharnea' || !!m.source?.toLowerCase().includes('tharnea');
                  const isCustomMob = !isTharneaMob && !db.bestiaire.some((b) => (b.n || '').trim().toLowerCase() === (m.n || '').trim().toLowerCase());
                  if (bestSourceFilter === 'drs') return !isTharneaMob && !isCustomMob;
                  if (bestSourceFilter === 'tharnea') return isTharneaMob;
                  if (bestSourceFilter === 'custom') return isCustomMob;
                  return true;
                })
                .filter((m) => {
                  const str = ((m.n || '') + (m.att || '') + (m.traits || '') + (m.fam || '') + (m.milieu || '')).toLowerCase();
                  const matchQ = str.includes(bestSearch.toLowerCase());
                  const matchNc =
                    !bestNcFilter ||
                    (bestNcFilter === '10' ? parseInt(String(m.nc || '0'), 10) >= 10 : String(m.nc) === bestNcFilter);
                  const matchFam = !bestFamFilter || m.fam === bestFamFilter;
                  return matchQ && matchNc && matchFam;
                })
                .map((m, idx) => {
                  const isTharnea = m.source === 'tharnea' || !!m.source?.toLowerCase().includes('tharnea');
                  const qtyKey = `drs_${m.num || m.n}`;
                  const qty = bestiaireQuantities[qtyKey] || 1;
                  const setQty = (val: number) =>
                    setBestiaireQuantities((prev) => ({
                      ...prev,
                      [qtyKey]: Math.max(1, Math.min(20, val)),
                    }));

                  return (
                    <details
                      key={idx}
                      className={`border rounded-xl overflow-hidden transition-all ${
                        isTharnea
                          ? 'bg-[#1b1019] border-[#5e194f]'
                          : 'bg-[var(--co-panel)] border-[var(--co-border)]'
                      }`}
                    >
                      <summary className="px-4 py-3 cursor-pointer hover:bg-[var(--co-sub)] flex flex-wrap items-center justify-between gap-2 select-none">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          {isTharnea && (
                            <span className="text-[10px] bg-[#5e194f] text-[#ffddfa] px-1.5 py-0.5 rounded font-mono font-bold border border-[#b8389e]/40">
                              #{m.num || idx + 1}
                            </span>
                          )}
                          <b className="font-serif-co text-base text-[var(--co-accent-bright)]">{m.n}</b>
                          <span className="text-[10px] bg-[var(--co-sub)] text-[var(--co-accent-bright)] px-2 py-0.5 rounded font-bold border border-[var(--co-border-strong)]">
                            NC {m.nc}
                          </span>
                          {isTharnea && (
                            <span className="text-[10px] bg-[#3a1435] text-[#ffbdf4] px-1.5 py-0.2 rounded font-bold border border-[#78286a]">
                              Codex Obscure
                            </span>
                          )}
                          <span className="text-xs text-[var(--co-muted)] hidden sm:inline">
                            {m.fam || m.milieu || ''} • PV : {m.pv} • DEF : {m.def} • Init : {m.init}
                          </span>
                        </div>

                  <div className="flex items-center gap-1.5 ml-auto" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDetailItem({ type: 'monster', data: m });
                      }}
                      className="px-2.5 py-1 rounded bg-[var(--co-sub)] hover:bg-[var(--co-elev)] text-[var(--co-accent)] hover:text-[#fff] border border-[var(--co-border)] flex items-center gap-1 text-xs font-semibold cursor-pointer"
                      title="Ouvrir la fiche complète en Pop-up"
                    >
                      <FileText className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Fiche</span>
                    </button>

                    {/* Sélecteur de quantité + bouton Envoyer au combat */}
                    <div className="flex items-center bg-[var(--co-inset)] border border-[var(--co-border)] rounded overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setQty(qty - 1)}
                        className="px-1.5 py-1 text-xs font-bold text-[var(--co-text-soft)] hover:bg-[var(--co-sub)] cursor-pointer"
                        title="Diminuer la quantité"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={qty}
                        onChange={(e) => setQty(parseInt(e.target.value, 10) || 1)}
                        aria-label={`Nombre de ${m.n} à envoyer au combat`}
                        className="w-8 text-center text-xs font-bold text-[var(--co-accent-bright)] bg-transparent outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setQty(qty + 1)}
                        className="px-1.5 py-1 text-xs font-bold text-[var(--co-text-soft)] hover:bg-[var(--co-sub)] cursor-pointer"
                        title="Augmenter la quantité"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        addMonsterToCombat(m, qty);
                      }}
                      className="px-3 py-1 bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-accent)]/60 hover:border-[var(--co-accent)] text-xs font-bold text-[var(--co-accent-bright)] rounded flex items-center gap-1 cursor-pointer"
                    >
                      <Swords className="w-3.5 h-3.5" /> Combat
                    </button>
                  </div>
                </summary>

                <div className="p-4 pt-2 border-t border-[var(--co-border-subtle)] space-y-2 text-xs">
                  {(m.taille || m.poids || m.milieu) && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] bg-[var(--co-inset)] px-2.5 py-1.5 rounded border border-[var(--co-border-subtle)] text-[var(--co-text-soft)]">
                      {m.taille && (
                        <span>
                          <b className="text-[var(--co-accent)]">Taille :</b> {m.taille}
                        </span>
                      )}
                      {m.poids && (
                        <span>
                          <b className="text-[var(--co-accent)]">Poids :</b> {m.poids}
                        </span>
                      )}
                      {m.milieu && (
                        <span>
                          <b className="text-[var(--co-accent)]">Milieu :</b> {m.milieu}
                        </span>
                      )}
                    </div>
                  )}
                  {m.descPhysique && (
                    <div className="italic text-[var(--co-text)] bg-[var(--co-inset)] px-2.5 py-1.5 rounded border border-[var(--co-border-subtle)]">
                      <b className="not-italic text-[var(--co-accent-bright)]">Aspect :</b> {m.descPhysique}
                    </div>
                  )}
                  <div>
                    <b className="text-[var(--co-accent-bright)]">Attaques :</b>{' '}
                    <span className="text-[var(--co-text)]">{m.att}</span>
                  </div>
                  <div>
                    <b className="text-[var(--co-accent-bright)]">Capacités &amp; Traits :</b>{' '}
                    <span className="text-[var(--co-text)]">{m.traits}</span>
                  </div>
                  <div className="pt-1 text-[11px] text-[var(--co-muted)]">
                    Famille : {m.fam || 'Non classé'} • PV : {m.pv} • Défense : {m.def} • Initiative : {m.init}
                  </div>
                </div>
              </details>
            );
          })}
        </div>
      </div>
    );
  })()}

      {/* ==================== 3.4 CADRES DE JEU (OSGILD / CADRES COC / MONDE DES SORCIERS) ==================== */}
      {activeTab === 'osgild' &&
        (isHp ? (
          <div className="space-y-4">
            <div className="bg-gradient-to-r from-[#24133d] via-[#180d2b] to-[#110921] border border-[#9333ea]/60 rounded-xl p-4 space-y-1.5 shadow-lg">
              <h3 className="font-serif-co text-xl font-bold text-[#e9d5ff] flex items-center gap-2">
                <span>🪄</span> Atlas du Monde des Sorciers &amp; Animaux Fantastiques
              </h3>
              <p className="text-xs text-[#c4b5fd]">
                Poudlard, Chemin de Traverse, Pré-au-Lard, New York (MACUSA), Paris Magique et Réserves Magizoologiques.
              </p>
            </div>

            {/* Coupe des Maisons (Arbitrage MJ) */}
            {(() => {
              const maxScore = Math.max(
                1,
                ...HP_HOUSE_IDS.map((hid) => houseCup?.scores?.[hid] || 0)
              );
              return (
                <div className="p-4 bg-[#140e22] border border-[#6b21a8]/70 rounded-xl space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-serif-co text-base font-bold text-[#f3e8ff] flex items-center gap-2">
                      <span>🏆</span> Tableau de la Coupe des Maisons
                    </h4>
                    <div className="flex items-center gap-2 flex-wrap">
                      <input
                        type="text"
                        value={cupReason}
                        onChange={(e) => setCupReason(e.target.value)}
                        placeholder="Motif des points..."
                        className="px-2.5 py-1 rounded-lg bg-[#0d0818] border border-[#5b348c] text-xs text-[#f3e8ff] placeholder-[#7e6a99] outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleResetHouseCup}
                        className="px-2.5 py-1 rounded-lg bg-[#23163b] hover:bg-[#311f52] border border-[#6b21a8] text-xs font-bold text-[#d8b4fe] cursor-pointer"
                      >
                        Réinitialiser
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {HP_HOUSE_IDS.map((hid) => {
                      const meta = HP_HOUSES_META[hid];
                      const score = houseCup?.scores?.[hid] || 0;
                      const isLeader = score === maxScore && score > 0;
                      return (
                        <div
                          key={hid}
                          style={{
                            backgroundColor: meta.bgHex,
                            borderColor: isLeader ? '#facc15' : meta.borderHex,
                          }}
                          className="p-3 rounded-xl border space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <b className="font-serif-co text-sm text-white">
                              {isLeader ? '👑 ' : ''}{meta.name}
                            </b>
                            <span style={{ color: meta.accentHex }} className="font-mono font-black text-lg">
                              {score}
                            </span>
                          </div>
                          <p className="text-[10px] text-white/75">{meta.commonRoom}</p>
                          <div className="grid grid-cols-6 gap-1 text-[10px] font-bold">
                            {[-10, -5, 5, 10, 20, 50].map((d) => (
                              <button
                                key={d}
                                type="button"
                                onClick={() => handleAdjustHouseCup(hid, d)}
                                className={`py-1 rounded border cursor-pointer ${
                                  d < 0
                                    ? 'bg-[#361414] hover:bg-[#4f1b1b] border-[#7f1d1d] text-[#fecaca]'
                                    : 'bg-black/40 hover:bg-black/65 border-white/20 text-[#fef08a]'
                                }`}
                              >
                                {d > 0 ? `+${d}` : d}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Lieux Emblématiques */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {HP_LORE_LOCATIONS.map((loc) => (
                <div
                  key={loc.id}
                  className="bg-[#140e22] border border-[#4c2f7a] hover:border-[#a855f7] rounded-xl p-4 space-y-2.5 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-serif-co text-base font-bold text-[#e9d5ff]">{loc.name}</h4>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#2a1746] text-[#d8b4fe] border border-[#6b21a8]">
                      {loc.category}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--co-text)] leading-relaxed">{loc.summary}</p>
                  <div className="flex flex-wrap gap-1">
                    {loc.keyPlaces.map((kp, i) => (
                      <span
                        key={i}
                        className="text-[10px] px-2 py-0.5 rounded bg-[#0c0816] border border-[#3d2563] text-[#c4b5fd]"
                      >
                        📍 {kp}
                      </span>
                    ))}
                  </div>
                  <div className="p-2 bg-[#0c0816] border border-[#3d2563] rounded-lg text-[11px] text-[#ddd6fe]">
                    <b className="text-[#fde047]">Accroches MJ :</b> {loc.hooks}
                  </div>
                </div>
              ))}
            </div>

            {/* Références Scolarité & Économie Gringotts */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="bg-[#140e22] border border-[#4c2f7a] rounded-xl p-4 space-y-2.5">
                <h4 className="font-serif-co text-sm font-bold text-[#fde047]">
                  🎓 Matières de Poudlard &amp; Barème BUSES / ASPIC
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {HP_SCHOOL_SUBJECTS.map((sub) => (
                    <span
                      key={sub}
                      className="text-[11px] px-2 py-0.5 rounded bg-[#1d1333] border border-[#5b348c] text-[#e9d5ff]"
                    >
                      {sub}
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-1">
                  {HP_EXAM_GRADES.map((g) => (
                    <div
                      key={g.code}
                      className={`p-1.5 rounded border text-[11px] ${
                        g.passing
                          ? 'bg-[#112418] border-[#2d5e37] text-[#bbf7d0]'
                          : 'bg-[#2a1215] border-[#7f1d1d] text-[#fecaca]'
                      }`}
                    >
                      <b>{g.code}</b> — {g.label}
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-[#140e22] border border-[#4c2f7a] rounded-xl p-4 space-y-2">
                <h4 className="font-serif-co text-sm font-bold text-[#fde047]">
                  🏦 Banque Gringotts &amp; Change Sorcier
                </h4>
                <ul className="text-xs text-[#e9d5ff] space-y-1.5 list-disc pl-4">
                  <li><b>1 Gallion d&apos;Or (G)</b> = <b>10 Mornilles d&apos;Argent (M)</b></li>
                  <li><b>1 Mornille d&apos;Argent (M)</b> = <b>10 Noises de Bronze (N)</b></li>
                  <li><b>1 Gallion d&apos;Or (G)</b> = <b>100 Noises de Bronze (N)</b></li>
                  <li className="text-[#c4b5fd]">
                    Repères : Baguette Ollivander ~7 G · Balai scolaire ~35 G · Éclair de Feu ~250 G · Bièraubeurre ~2 M.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        ) : isCoc ? (
          <div className="space-y-4">
            <div className="bg-[var(--co-panel)] border border-[var(--co-border)] rounded-xl p-4 space-y-1">
              <h3 className="font-serif-co text-xl font-bold text-[var(--co-accent-bright)] flex items-center gap-2">
                <span>🕶️</span> Cadres de Campagne Contemporains (COC)
              </h3>
              <p className="text-xs text-[var(--co-muted)]">
                4 ambiances clés en main pour situer vos scénarios modernes, policiers, occultes ou d&apos;espionnage.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {COC_SETTING_FRAMES.map((frame) => (
                <div
                  key={frame.id}
                  className="bg-[var(--co-panel)] border border-[var(--co-border)] hover:border-[#60a5fa]/70 rounded-xl p-4 space-y-3 transition-colors"
                >
                  <div>
                    <h4 className="font-serif-co text-base font-bold text-[#93c5fd]">{frame.titre}</h4>
                    <p className="text-xs text-[var(--co-text)] mt-1 leading-relaxed">{frame.ambiance}</p>
                  </div>
                  <div className="p-2.5 bg-[var(--co-inset)] border border-[var(--co-border-subtle)] rounded-lg space-y-1 text-xs">
                    <b className="text-[11px] uppercase tracking-wider text-[var(--co-accent-bright)] block">
                      Règles &amp; Mécaniques clés
                    </b>
                    <ul className="list-disc pl-4 space-y-0.5 text-[var(--co-text-soft)]">
                      {frame.reglesCles.map((r, ri) => (
                        <li key={ri}>{r}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-2.5 bg-[#101822] border border-[#243952] rounded-lg space-y-1 text-xs">
                    <b className="text-[11px] uppercase tracking-wider text-[#7db5ff] block">
                      Idées d&apos;accroches MJ
                    </b>
                    <ul className="list-disc pl-4 space-y-0.5 text-[#dbeafe]">
                      {frame.accroches.map((a, ai) => (
                        <li key={ai}>{a}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <OsgildLoreMj />
        ))}

      {/* ==================== 3.5 CODEX THARNÉA (EXTENSION INÉDITE) ==================== */}
      {activeTab === 'tharnea' && (() => {
        const candies = THARNEA_ARTIFACTS.filter((a) => a.cat === 'Bonbon Alchimique');
        const artifactsOnly = THARNEA_ARTIFACTS.filter((a) => a.cat !== 'Bonbon Alchimique');

        return (
          <div className="space-y-4">
            {/* Header Banner */}
            <div className="bg-gradient-to-r from-[#291338] via-[#1f102b] to-[#120a1c] border border-[#a855f7]/60 rounded-xl p-4 shadow-xl space-y-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xl">🔮</span>
                <h3 className="font-serif-co text-xl font-bold text-[#f3e8ff]">
                  Codex de l'Obscure – Extension Tharnéa
                </h3>
              </div>

              {/* Sub navigation inside Tharnea tab */}
              <div className="flex items-center gap-1.5 pt-2 border-t border-[#4c1d6f]/50 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => { setTharneaSubTab('monstres'); setTharneaSearch(''); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
                    tharneaSubTab === 'monstres'
                      ? 'bg-[#9333ea] text-white shadow-md'
                      : 'text-[#d8b4fe] bg-[#1a0c28] hover:bg-[#2c1445] border border-[#581c87]'
                  }`}
                >
                  <Skull className="w-3.5 h-3.5" />
                  <span>Bestiaire de l'Obscure ({THARNEA_MONSTERS.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setTharneaSubTab('artefacts'); setTharneaSearch(''); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
                    tharneaSubTab === 'artefacts'
                      ? 'bg-[#9333ea] text-white shadow-md'
                      : 'text-[#d8b4fe] bg-[#1a0c28] hover:bg-[#2c1445] border border-[#581c87]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Artéfacts &amp; Reliques ({artifactsOnly.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setTharneaSubTab('bonbons'); setTharneaSearch(''); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
                    tharneaSubTab === 'bonbons'
                      ? 'bg-[#9333ea] text-white shadow-md'
                      : 'text-[#d8b4fe] bg-[#1a0c28] hover:bg-[#2c1445] border border-[#581c87]'
                  }`}
                >
                  <span>🍬</span>
                  <span>Boîte à Bonbons ({candies.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setTharneaSubTab('lore'); setTharneaSearch(''); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
                    tharneaSubTab === 'lore'
                      ? 'bg-[#9333ea] text-white shadow-md'
                      : 'text-[#d8b4fe] bg-[#1a0c28] hover:bg-[#2c1445] border border-[#581c87]'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Armée &amp; Dossiers Boss</span>
                </button>
              </div>
            </div>

            {/* SUB-TAB 1 : 61 MONSTRES DE THARNÉA */}
            {tharneaSubTab === 'monstres' && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 bg-[var(--co-panel)] p-3 rounded-xl border border-[var(--co-border)]">
                  <Search className="w-3.5 h-3.5 text-[var(--co-muted)]" />
                  <input
                    type="text"
                    placeholder="Filtrer par nom (#1 Rat, #2 Gobelin, #41 Bogart, #53 Malin...), milieu, pouvoir..."
                    value={tharneaSearch}
                    onChange={(e) => setTharneaSearch(e.target.value)}
                    className="w-full bg-transparent text-xs text-[var(--co-text)] outline-none"
                  />
                  {tharneaSearch && (
                    <button
                      onClick={() => setTharneaSearch('')}
                      className="text-xs text-[var(--co-muted)] hover:text-[var(--co-text)]"
                    >
                      Effacer
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  {THARNEA_MONSTERS
                    .filter((m) => {
                      const query = tharneaSearch.toLowerCase();
                      const numStr = m.num ? `#${m.num}` : '';
                      const fullStr = `${numStr} ${m.n || ''} ${m.fam || ''} ${m.milieu || ''} ${m.att || ''} ${m.traits || ''} ${m.tactique || ''}`.toLowerCase();
                      return fullStr.includes(query);
                    })
                    .map((m) => {
                      const thQtyKey = `thar_${m.num || m.n}`;
                      const thQty = bestiaireQuantities[thQtyKey] || 1;
                      const setThQty = (val: number) =>
                        setBestiaireQuantities((prev) => ({
                          ...prev,
                          [thQtyKey]: Math.max(1, Math.min(20, val)),
                        }));
                      return (
                        <div
                          key={m.num || m.n}
                          onClick={() => setDetailItem({ type: 'monster', data: m })}
                          className="cursor-pointer bg-[var(--co-panel)] hover:bg-[#20152b] border border-[#581c87]/60 hover:border-[#a855f7] rounded-xl p-3.5 transition-all shadow-sm space-y-2.5"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              {m.num && (
                                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#3b1259] text-[#e9d5ff] border border-[#7e22ce]/60">
                                  #{m.num}
                                </span>
                              )}
                              <h4 className="font-serif-co text-base font-bold text-[#f3e8ff] hover:underline flex items-center gap-1.5">
                                <span>{m.n}</span>
                                <ExternalLink className="w-3.5 h-3.5 text-[#a855f7]" />
                              </h4>
                              <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#9c2a2b] text-white">
                                NC {m.nc}
                              </span>
                              <span className="text-xs px-2 py-0.5 rounded bg-[#1e1329] text-[#c084fc] border border-[#4c1d6f]">
                                {m.fam || 'Abomination'}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0" onClick={(e) => e.stopPropagation()}>
                              <div className="flex items-center bg-[#120a1c] border border-[#6b21a8] rounded-lg overflow-hidden">
                                <button
                                  type="button"
                                  onClick={() => setThQty(thQty - 1)}
                                  className="px-1.5 py-1 text-xs font-bold text-[#e9d5ff] hover:bg-[#2c1445] cursor-pointer"
                                >
                                  -
                                </button>
                                <input
                                  type="number"
                                  min={1}
                                  max={20}
                                  value={thQty}
                                  onChange={(e) => setThQty(parseInt(e.target.value, 10) || 1)}
                                  aria-label={`Nombre de ${m.n} à envoyer au combat`}
                                  className="w-8 text-center text-xs font-bold text-[#f3e8ff] bg-transparent outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => setThQty(thQty + 1)}
                                  className="px-1.5 py-1 text-xs font-bold text-[#e9d5ff] hover:bg-[#2c1445] cursor-pointer"
                                >
                                  +
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => addMonsterToCombat(m, thQty)}
                                className="px-3 py-1 bg-gradient-to-r from-[#9333ea] to-[#7e22ce] hover:brightness-110 text-white text-xs font-bold rounded-lg flex items-center gap-1 shadow-xs cursor-pointer"
                                title="Ajouter cette créature au tracker de combat"
                              >
                                <Swords className="w-3.5 h-3.5" /> Combat
                              </button>
                            </div>
                          </div>

                          {/* Ligne résumé statistiques compacte */}
                          <div className="flex items-center gap-4 text-xs text-[#d8b4fe] flex-wrap bg-[#120a1c] p-2 rounded-lg border border-[#3b1259]/60">
                            <span>Points de Vie : <b className="text-[#6fa85b]">{m.pv} PV</b></span>
                            <span>Défense/CA : <b className="text-[#7db5ff]">{m.def}</b></span>
                            <span>Initiative : <b className="text-[var(--co-accent-bright)]">{m.init}</b></span>
                            <span className="truncate">Attaque : <b className="text-white">{m.att}</b></span>
                            {m.taille && <span className="text-[#e9d5ff]">📏 {m.taille}</span>}
                            {m.poids && <span className="text-[#e9d5ff]">⚖️ {m.poids}</span>}
                            {m.milieu && <span className="text-[#a78bfa] italic ml-auto">📍 {m.milieu}</span>}
                          </div>

                          {/* Aspect physique & Aperçu rapide */}
                          {m.descPhysique && (
                            <p className="text-xs italic text-[#e9d5ff]/90 bg-[#140b20] px-2.5 py-1.5 rounded-lg border border-[#4c1d95]/50 line-clamp-2">
                              <b className="not-italic text-[var(--co-accent-bright)]">Aspect :</b> {m.descPhysique}
                            </p>
                          )}
                          <p className="text-xs line-clamp-1 italic text-[#a78bfa]">
                            {m.traits || (m.tactique ? `Tactique MJ : ${m.tactique}` : 'Créature du Codex')}
                          </p>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* SUB-TAB 2 : ARTÉFACTS & RELIQUES */}
            {tharneaSubTab === 'artefacts' && (
              <div className="space-y-3">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 bg-[var(--co-panel)] p-3 rounded-xl border border-[var(--co-border)]">
                    <Search className="w-3.5 h-3.5 text-[var(--co-muted)]" />
                    <input
                      type="text"
                      placeholder="Rechercher une relique (Lame, Anneau, Bâton, Masque, Pendentif...)..."
                      value={tharneaSearch}
                      onChange={(e) => setTharneaSearch(e.target.value)}
                      className="w-full bg-transparent text-xs text-[var(--co-text)] outline-none"
                    />
                  </div>
                  {renderRecipientMultiSelector('Octroyer les reliques à')}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {artifactsOnly
                    .filter((a) => {
                      const str = `${a.n || ''} ${a.cat || ''} ${a.desc || ''} ${a.props || ''}`.toLowerCase();
                      return str.includes(tharneaSearch.toLowerCase());
                    })
                    .map((a, idx) => {
                      return (
                        <div
                          key={a.n || idx}
                          onClick={() => setDetailItem({ type: 'equipement', data: a })}
                          className="cursor-pointer bg-[var(--co-panel)] hover:bg-[#20152b] border border-[#581c87]/60 hover:border-[#a855f7] rounded-xl p-4 transition-all shadow-sm space-y-2 flex flex-col justify-between"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <b className="font-serif-co text-base text-[#f5d0fe]">{a.n}</b>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#4c1d6f] text-[#f5d0fe] border border-[#7e22ce]/60 shrink-0">
                                {a.cat || 'Artéfact'}
                              </span>
                            </div>

                            <div className="flex items-center gap-3 text-xs text-[var(--co-muted)]">
                              {a.prix && <span>💰 Prix estimé : <b className="text-[var(--co-accent-bright)]">{a.prix}</b></span>}
                              {a.dm && <span>⚔️ Dégâts : <b className="text-white">{a.dm}</b></span>}
                              {a.def && <span>🛡️ Défense : <b className="text-white">{a.def}</b></span>}
                            </div>

                            <p className="text-xs text-[#d8b4fe] line-clamp-3">
                              {a.desc || a.props}
                            </p>

                            {a.effetSecondaire && (
                              <p className="text-[11px] text-[#fca5a5] bg-[#2a1315] p-1.5 rounded border border-[#7f1d1d]">
                                ⚠️ <b>Contrecoup :</b> {a.effetSecondaire}
                              </p>
                            )}
                          </div>

                          <div className="pt-2 border-t border-[#3b1259] flex items-center justify-between gap-2 text-[11px] text-[#c084fc]">
                            <span className="flex items-center gap-1">
                              Détails <ExternalLink className="w-3 h-3" />
                            </span>
                            {tableData.pjs.length > 0 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  requestGiveEquipmentToPj(a);
                                }}
                                  className="px-2.5 py-1 rounded bg-[#6fa85b] hover:bg-[#7ebd67] text-black font-bold text-[10px] cursor-pointer"
                                >
                                  {getGiftButtonLabel()}
                                </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* SUB-TAB 3 : BOÎTE À BONBONS */}
            {tharneaSubTab === 'bonbons' && (
              <div className="space-y-3">
                {renderRecipientMultiSelector('Destinataires pour la boîte ou les bonbons')}

                {/* Carte Vedette : Boîte à Bonbons de l'Obscure */}
                {(() => {
                  const boite = THARNEA_ARTIFACTS.find((a) => a.n.includes('Boîte à Bonbons') || a.n.includes('Boite a Bonbons'));
                  if (!boite) return null;
                  return (
                    <div
                      onClick={() => setDetailItem({ type: 'equipement', data: boite })}
                      className="cursor-pointer bg-gradient-to-r from-[#3b1259] via-[#280c3d] to-[#160624] border-2 border-[var(--co-accent)] rounded-xl p-4 shadow-xl hover:brightness-110 transition-all space-y-2.5"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#7e22ce]/50 pb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl">🎁</span>
                          <div>
                            <h4 className="font-serif-co text-lg font-bold text-[#fde047] flex items-center gap-2">
                              <span>{boite.n}</span>
                              <ExternalLink className="w-3.5 h-3.5 text-[#fde047]" />
                            </h4>
                            <span className="text-[10px] uppercase font-bold tracking-widest text-[#d8b4fe]">
                              Coffret d&apos;Ébène Inédit • 48 Bonbons (4x chacun des 12 types : 1 dégustation + 3 jeu)
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-mono font-bold px-2.5 py-1 rounded bg-[#200730] text-[#fde047] border border-[var(--co-accent)]/50">
                            Prix : {boite.prix || '500 pa'}
                          </span>
                          {tableData.pjs.length > 0 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                requestGiveEquipmentToPj(boite);
                              }}
                              className="px-3 py-1 bg-[#6fa85b] hover:bg-[#7ebd67] text-black font-bold text-xs rounded-lg shadow-sm cursor-pointer"
                            >
                              {getGiftButtonLabel()}
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-[#f5d0fe] leading-relaxed">
                        {boite.desc}
                      </p>
                      <div className="text-[11px] text-[#fde047] italic bg-[#1e072c] p-2 rounded-lg border border-[#7e22ce]/40">
                        ✨ <b>12 couleurs (4 de chaque) :</b> Bleu, Orange, Vert, Blanc, Pourpre, Noir, Vert-Pomme, Turquoise, Jaune, Rouge, Marron, Rose (1 dégustation + 3 jeu).
                      </div>
                      <label
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center gap-2 text-xs text-[#f5d0fe] bg-[#1e072c] p-2 rounded-lg border border-[#a855f7]/50 cursor-pointer select-none"
                      >
                        <input
                          type="checkbox"
                          checked={revealCandyBoxOnGrant}
                          onChange={(e) => setRevealCandyBoxOnGrant(e.target.checked)}
                          className="w-4 h-4 accent-[var(--co-accent)] cursor-pointer"
                        />
                        <span>
                          <b>Tout révéler directement à l&apos;attribution</b> (sinon le coffret arrive scellé et le PJ ne voit les effets d&apos;une couleur qu&apos;après l&apos;avoir goûtée)
                        </span>
                      </label>
                    </div>
                  );
                })()}

                <h4 className="font-serif-co text-sm font-bold text-[#f5d0fe] flex items-center gap-2 pt-1">
                  <span>🍬</span> Les 12 Bonbons Alchimiques Individuels
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {candies.map((c, idx) => {
                    return (
                      <div
                        key={c.n || idx}
                        onClick={() => setDetailItem({ type: 'equipement', data: c })}
                        className="cursor-pointer bg-[var(--co-panel)] hover:bg-[#251533] border border-[#a855f7]/40 hover:border-[#c084fc] rounded-xl p-4 transition-all shadow-sm space-y-2 flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <b className="font-serif-co text-sm text-[#f5d0fe]">{c.n}</b>
                            <span className="text-xs">🍬</span>
                          </div>
                          <span className="text-[10px] text-[#c084fc] block mb-2 font-mono">
                            {c.prix || 'Rare confiserie'}
                          </span>
                          <p className="text-xs text-[var(--co-text)] line-clamp-3">
                            {c.desc}
                          </p>
                        </div>
                        <div className="pt-2 border-t border-[#3b1259] flex items-center justify-between gap-2 text-[10px] text-[#c084fc]">
                          <span className="flex items-center gap-1">
                            Détails <ExternalLink className="w-3 h-3" />
                          </span>
                          {tableData.pjs.length > 0 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                requestGiveEquipmentToPj(c);
                              }}
                              className="px-2 py-0.5 rounded bg-[#6fa85b] hover:bg-[#7ebd67] text-black font-bold text-[10px] cursor-pointer"
                            >
                              {getGiftButtonLabel(true)}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SUB-TAB 4 : LORE, ARMÉE & DOSSIERS BOSS */}
            {tharneaSubTab === 'lore' && (
              <div className="space-y-4">
                <div className="bg-[var(--co-panel)] border border-[var(--co-border)] rounded-xl p-4 space-y-3">
                  <h4 className="font-serif-co text-base font-bold text-[var(--co-accent-bright)] flex items-center gap-2">
                    <span>👑</span> Hiérarchie Militaire de l'Armée du Roi (Norvhal)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                    <div className="bg-[var(--co-sub)] p-2.5 rounded-lg border border-[var(--co-border)]">
                      <b className="text-[var(--co-accent-bright)] block mb-1">Commandement Suprême</b>
                      <p className="text-[11px] text-[var(--co-muted)]">
                        Le Roi et ses Généraux de Haute-Cour. Décident des grandes purges.
                      </p>
                    </div>
                    <div className="bg-[var(--co-sub)] p-2.5 rounded-lg border border-[var(--co-border)]">
                      <b className="text-[#7db5ff] block mb-1">Garde d'Élite &amp; Ours Vert</b>
                      <p className="text-[11px] text-[var(--co-muted)]">
                        Colosses armurés (NC 4) affectés à la protection des reliques et des hauts dignitaires.
                      </p>
                    </div>
                    <div className="bg-[var(--co-sub)] p-2.5 rounded-lg border border-[var(--co-border)]">
                      <b className="text-[var(--co-text)] block mb-1">Infanterie Royale &amp; Soldats</b>
                      <p className="text-[11px] text-[var(--co-muted)]">
                        Ligne de front (NC 2) maniant l'épée longue et le grand pavois.
                      </p>
                    </div>
                    <div className="bg-[var(--co-sub)] p-2.5 rounded-lg border border-[var(--co-border)]">
                      <b className="text-[#cf5544] block mb-1">Bandits &amp; Maître des Pillards</b>
                      <p className="text-[11px] text-[var(--co-muted)]">
                        Mercenaires sans foi ni loi opérant dans les forêts de Tharnéa.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-[var(--co-panel)] border border-[#581c87]/60 rounded-xl p-4 space-y-3">
                  <h4 className="font-serif-co text-base font-bold text-[#f5d0fe] flex items-center gap-2">
                    <span>📜</span> Dossiers Majeurs &amp; Antagonistes
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="bg-[#1c0f29] p-3 rounded-lg border border-[#4c1d6f] space-y-1">
                      <b className="text-[var(--co-accent-bright)] text-sm">Varn le Protecteur (Allié Majeur)</b>
                      <p className="text-[#d8b4fe]">
                        Guerrier vétéran dévoué au sauvetage des rescapés. PV: 45, DEF: 18, Épée bâtarde de vérité 2d6+4.
                      </p>
                    </div>
                    <div className="bg-[#1c0f29] p-3 rounded-lg border border-[#4c1d6f] space-y-1">
                      <b className="text-[#ff9d9d] text-sm">Le Malin (Boss Ultime de l'Obscure)</b>
                      <p className="text-[#d8b4fe]">
                        Entité tentatrice et corrompue (NC 12). PV: 110, DEF: 21, Attaque三重 de ténèbres et aura d'angoisse.
                      </p>
                    </div>
                    <div className="bg-[#1c0f29] p-3 rounded-lg border border-[#4c1d6f] space-y-1">
                      <b className="text-[#ff9d9d] text-sm">Tom Vador Ombrage (Antagoniste)</b>
                      <p className="text-[#d8b4fe]">
                        Seigneur de guerre renégat manipulé par l'Ombre. PV: 75, DEF: 19, Sabre noir 2d8+5.
                      </p>
                    </div>
                    <div className="bg-[#1c0f29] p-3 rounded-lg border border-[#4c1d6f] space-y-1">
                      <b className="text-[#a7f3d0] text-sm">Téo le Veilleur (Guide Mystique)</b>
                      <p className="text-[#d8b4fe]">
                        Érudit silencieux et éclaireur de l'Ombre. Connaît les passages secrets de Tharnéa et les rituels.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* ==================== TABLE DE BUTIN ALÉATOIRE (D100) ==================== */}
      {activeTab === 'loot' && (() => {
        const filteredLoot = orderedLootCatalog.filter((it) => {
          if (lootCategoryFilter !== 'all' && it.lootCategoryGroup !== lootCategoryFilter) return false;
          if (lootSearch && !((it.n || '') + (it.desc || '') + (it.props || '') + (it.cat || '')).toLowerCase().includes(lootSearch.toLowerCase())) return false;
          return true;
        });

        const bonbonsCount = masterLootCatalog.filter((x) => x.lootCategoryGroup === 'bonbons').length;

        return (
          <div className="space-y-3">
            {/* Header & Roll Action */}
            <div className="bg-gradient-to-r from-[var(--co-grad-from)] via-[var(--co-panel)] to-[var(--co-inset)] border border-[var(--co-accent)]/60 rounded-xl p-3.5 sm:p-4 shadow-xl space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-2xl">🎲</span>
                  <h3 className="font-serif-co text-xl font-bold text-[var(--co-accent-bright)]">
                    Table de Butin Aléatoire (d100)
                  </h3>
                  {lootOrderIndices && (
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full border bg-[#1a3320] text-[#86efac] border-[#3b7a4a]">
                      🔀 Liste mélangée
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleShuffleLootList}
                    className="px-4 py-2.5 bg-[var(--co-elev)] hover:bg-[var(--co-elev)] border border-[var(--co-accent)]/70 text-[var(--co-accent-bright)] font-bold text-xs sm:text-sm rounded-xl shadow flex items-center gap-2 cursor-pointer transition-all"
                    title="Réorganiser toute la table dans un ordre aléatoire"
                  >
                    <Shuffle className="w-4 h-4 text-[var(--co-accent)]" />
                    <span>{lootOrderIndices ? 'Remélanger aléatoirement' : 'Mélanger aléatoirement'}</span>
                  </button>
                  {lootOrderIndices && (
                    <button
                      type="button"
                      onClick={handleResetLootOrder}
                      className="px-3.5 py-2.5 bg-[var(--co-inset)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-[var(--co-text-soft)] font-semibold text-xs sm:text-sm rounded-xl flex items-center gap-1.5 cursor-pointer"
                      title="Revenir à l'ordre initial"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Ordre initial</span>
                    </button>
                  )}
                  <button
                    onClick={handleRollRandomLoot}
                    className="px-5 py-2.5 bg-gradient-to-r from-[var(--co-accent)] via-[#f3d48d] to-[var(--co-accent)] hover:brightness-110 text-[var(--co-accent-fg)] font-extrabold text-sm rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
                  >
                    <Dices className="w-5 h-5 text-black" />
                    🎲 Tirer un Butin Aléatoire ({filteredLoot.length} objets)
                  </button>
                </div>
              </div>

              {/* Résultat du tirage en cours */}
              {rolledLoot && (
                <div className="bg-[var(--co-panel)] border-2 border-[var(--co-accent)] rounded-xl p-4.5 shadow-2xl space-y-3 animate-fadeIn">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--co-border-subtle)] pb-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="px-2.5 py-1 bg-[var(--co-accent)] text-[var(--co-accent-fg)] font-mono font-black text-sm rounded-lg shadow-sm">
                        Pos. #{rolledLoot.rollNumber}
                      </span>
                      <b className="font-serif-co text-lg text-[var(--co-accent-bright)]">
                        {rolledLoot.item.n}
                      </b>
                      <span className="text-xs px-2 py-0.5 rounded font-bold bg-[var(--co-sub)] text-[var(--co-accent-bright)] border border-[var(--co-border-strong)]">
                        {rolledLoot.item.cat || 'Équipement'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-[var(--co-muted)]">
                        Tiré à {rolledLoot.date}
                      </span>
                      <span className="text-xs bg-[var(--co-elev)] text-[var(--co-accent-bright)] border border-[var(--co-accent)]/50 px-2.5 py-1 rounded-lg font-bold">
                        Prix indicatif MJ : {rolledLoot.item.prix || 'Rare / Inestimable'}
                      </span>
                    </div>
                  </div>

                  {/* Détails stats de l'objet tiré */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                    {rolledLoot.item.dm && (
                      <div className="p-2 bg-[#231714] border border-[#4a261f] rounded-lg">
                        <span className="text-[10px] text-[#ff9999] block font-bold">Dégâts (DM)</span>
                        <b className="text-[#ffe0e0] font-mono">{rolledLoot.item.dm} {rolledLoot.item.crit && `(Crit ${rolledLoot.item.crit})`}</b>
                      </div>
                    )}
                    {rolledLoot.item.def !== undefined && (
                      <div className="p-2 bg-[#172418] border border-[#2b4d2c] rounded-lg">
                        <span className="text-[10px] text-[#8ce08e] block font-bold">Protection</span>
                        <b className="text-[#e2ffe0] font-mono">+{rolledLoot.item.def} DEF</b>
                      </div>
                    )}
                    {rolledLoot.item.por && (
                      <div className="p-2 bg-[#171d29] border border-[#263754] rounded-lg">
                        <span className="text-[10px] text-[#93bbff] block font-bold">Portée</span>
                        <b className="text-[#e0edff]">{rolledLoot.item.por}</b>
                      </div>
                    )}
                  </div>

                  <p className="text-xs sm:text-sm text-[var(--co-text)] leading-snug">
                    {rolledLoot.item.desc || rolledLoot.item.props}
                  </p>

                  {rolledLoot.item.effetSecondaire && (
                    <div className="p-2.5 bg-[#2b172b] border border-[#6b256b] rounded-lg text-xs text-[#f5b8f5]">
                      ⚠️ <b>Effet Bizarre :</b> {rolledLoot.item.effetSecondaire}
                    </div>
                  )}

                  {/* Actions de distribution */}
                  <div className="space-y-2.5 pt-2 border-t border-[var(--co-border-subtle)]">
                    {renderRecipientMultiSelector('Donner ce butin à')}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        onClick={() => setDetailItem({ type: 'equipment', data: rolledLoot.item })}
                        className="px-3 py-1.5 bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-xs font-semibold text-[var(--co-accent-bright)] rounded-lg flex items-center gap-1.5 cursor-pointer"
                      >
                        <Info className="w-3.5 h-3.5" /> Fiche Détaillée
                      </button>
                      <button
                        type="button"
                        onClick={() => requestGiveEquipmentToPj(rolledLoot.item)}
                        className="px-4 py-1.5 bg-[#6fa85b] hover:bg-[#7ebd67] text-black font-bold text-xs rounded-lg shadow-sm cursor-pointer"
                      >
                        {getGiftButtonLabel()}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Historique des tirages récents */}
              {lootHistory.length > 0 && (
                <div className="pt-2 border-t border-[var(--co-border-subtle)] space-y-1.5">
                  <span className="text-[10px] font-bold text-[var(--co-muted)] uppercase tracking-wider block">
                    Historique des tirages de la session :
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {lootHistory.map((h, i) => (
                      <button
                        key={i}
                        onClick={() => setRolledLoot(h)}
                        className="text-[11px] px-2.5 py-1 bg-[var(--co-inset)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-[var(--co-text)] rounded-md flex items-center gap-1.5 font-mono"
                      >
                        <span className="text-[var(--co-accent)] font-bold">#{h.rollNumber}</span>
                        <span className="text-left truncate max-w-[140px]">{h.item.n}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Barre de Filtres et Recherche de la Table */}
            <div className="bg-[var(--co-panel)] border border-[var(--co-border)] rounded-xl p-3 sm:p-3.5 space-y-2.5">
              <div className="flex flex-col sm:flex-row items-center gap-2.5">
                <div className="relative flex-1 w-full">
                  <Search className="w-4 h-4 text-[var(--co-muted)] absolute left-3 top-3" />
                  <input
                    type="text"
                    placeholder="Filtrer la table par nom, catégorie, effet..."
                    value={lootSearch}
                    onChange={(e) => setLootSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-xs text-[var(--co-text)] focus:border-[var(--co-accent)] outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
                  {[
                    { id: 'all', label: `Tous (${masterLootCatalog.length})` },
                    { id: 'armes', label: 'Armes' },
                    { id: 'armures', label: 'Protections' },
                    { id: 'biens', label: 'Biens & Matériel' },
                    ...(tharneaEnabled
                      ? [
                          { id: 'tharnea', label: 'Artéfacts Tharnéa' },
                          { id: 'bonbons', label: `🍬 Bonbons & Boîte (${bonbonsCount})` },
                        ]
                      : []),
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setLootCategoryFilter(cat.id as any)}
                      className={`px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        lootCategoryFilter === cat.id
                          ? 'bg-[var(--co-accent)] text-[var(--co-accent-fg)] shadow-sm'
                          : 'bg-[var(--co-sub)] text-[var(--co-muted)] hover:text-[var(--co-text)] border border-[var(--co-border-subtle)]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sélecteur multiple de destinataires pour les boutons d'octroi du tableau */}
              {renderRecipientMultiSelector("Destinataires pré-cochés pour l'octroi rapide")}

              {/* Table numérotée exhaustive */}
              <div className="overflow-x-auto border border-[var(--co-border-subtle)] rounded-lg">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[var(--co-sub)] text-[var(--co-accent)] border-b border-[var(--co-border-subtle)]">
                      <th className="p-2.5 font-bold font-mono text-center w-14 text-[#86efac]">Pos.</th>
                      <th className="p-2.5 font-bold font-mono text-center w-14">ID</th>
                      <th className="p-2.5 font-bold">Objet &amp; Description</th>
                      <th className="p-2.5 font-bold">Catégorie</th>
                      <th className="p-2.5 font-bold">Dégâts / DEF / Effet</th>
                      <th className="p-2.5 font-bold text-center">Prix MJ</th>
                      <th className="p-2.5 font-bold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--co-border-subtle)]">
                    {filteredLoot.map((it, rowIdx) => (
                      <tr
                        key={it.lootIndex}
                        className="hover:bg-[var(--co-sub)]/70 transition-colors group"
                      >
                        <td className="p-2.5 text-center font-mono font-extrabold text-[#86efac] bg-[#141a14]/50">
                          {rowIdx + 1}
                        </td>
                        <td className="p-2.5 text-center font-mono text-[var(--co-accent)]/80">
                          #{it.lootIndex}
                        </td>
                        <td className="p-2.5">
                          <b className="text-[var(--co-text)] group-hover:text-[var(--co-accent-bright)] transition-colors block">
                            {it.n}
                          </b>
                          <p className="text-[11px] text-[var(--co-muted)] line-clamp-1">
                            {it.desc || it.props}
                          </p>
                        </td>
                        <td className="p-2.5">
                          <span className={`text-[10px] px-2 py-0.5 rounded font-bold border ${
                            it.source === 'tharnea'
                              ? 'bg-[#3b174a] text-[#f0abfc] border-[#6b21a8]'
                              : 'bg-[var(--co-sub)] text-[var(--co-accent-bright)] border-[var(--co-border)]'
                          }`}>
                            {it.cat || 'Équipement'}
                          </span>
                        </td>
                        <td className="p-2.5 text-[11px]">
                          {it.dm && <span className="text-[#ff9999] font-mono font-bold">DM : {it.dm} </span>}
                          {it.def !== undefined && <span className="text-[#72d472] font-mono font-bold">+{it.def} DEF </span>}
                          {it.por && <span className="text-[#99bbff] font-mono">Portée : {it.por} </span>}
                          {it.isPack && <span className="text-[var(--co-accent-bright)] font-bold">🎒 Pack Complet</span>}
                        </td>
                        <td className="p-2.5 text-center font-mono text-xs font-bold text-[var(--co-accent-bright)]">
                          {it.prix || 'Sur mesure'}
                        </td>
                        <td className="p-2 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            onClick={() => setDetailItem({ type: 'equipment', data: it })}
                            className="p-2 rounded-lg bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-[var(--co-accent-bright)] inline-flex items-center cursor-pointer"
                            title="Voir la fiche détaillée"
                          >
                            <Info className="w-4 h-4" />
                          </button>
                          {tableData.pjs.length > 0 && (
                            <button
                              type="button"
                              onClick={() => requestGiveEquipmentToPj(it)}
                              className="px-3 py-1.5 rounded-lg bg-[#6fa85b] hover:bg-[#7ebd67] text-black text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                              title={
                                selectedLootRecipients.length > 0
                                  ? `Octroyer aux ${selectedLootRecipients.length} sélectionné(s)`
                                  : 'Choisir les PJ/PNJ destinataires avant de donner'
                              }
                            >
                              {getGiftButtonLabel(true)}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ==================== 4. ÉQUIPEMENTS (DRS/COC + THARNÉA) ==================== */}
      {activeTab === 'equipements' && (() => {
        const fullEquipements = tharneaEnabled ? [...THARNEA_ARTIFACTS, ...db.equipements] : db.equipements;
        const availableEqCategories = Array.from(
          new Set(db.equipements.map((e) => e.cat).filter(Boolean) as string[])
        ).sort((a, b) => a.localeCompare(b, 'fr'));

        return (
          <div className="space-y-4">
            <div className="bg-[var(--co-panel)] border border-[var(--co-border)] rounded-xl p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif-co text-lg font-bold text-[var(--co-accent-bright)]">
                    {isHp
                      ? 'Boutiques du Chemin de Traverse, Baguettes & Balais (G / M / N)'
                      : isCoc
                      ? 'Catalogue Équipement Contemporain (€)'
                      : `Catalogue des Biens, Équipements ${tharneaEnabled ? '& Artéfacts' : ''}`}
                  </h3>
                  <span className="text-xs text-[var(--co-muted)]">
                    Objets répertoriés : <b className="text-[var(--co-text)]">{fullEquipements.length}</b> ({isHp ? 'Monde des Sorciers' : isCoc ? 'COC' : 'DRS'}: {db.equipements.length}
                    {tharneaEnabled ? ` · Tharnéa: ${THARNEA_ARTIFACTS.length}` : ''})
                  </span>
                </div>

                {tharneaEnabled && (
                  <div className="flex items-center gap-1 bg-[var(--co-inset)] p-1 rounded-lg border border-[var(--co-border)]">
                    <button
                      type="button"
                      onClick={() => setEqSourceFilter('all')}
                      className={`px-3 py-1 rounded text-xs font-bold transition-all ${
                        eqSourceFilter === 'all'
                          ? 'bg-[var(--co-accent)] text-[var(--co-accent-fg)] shadow-xs'
                          : 'text-[var(--co-muted)] hover:text-[var(--co-text)]'
                      }`}
                    >
                      Tous ({fullEquipements.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setEqSourceFilter('drs')}
                      className={`px-3 py-1 rounded text-xs font-bold transition-all ${
                        eqSourceFilter === 'drs'
                          ? 'bg-[var(--co-accent)] text-[var(--co-accent-fg)] shadow-xs'
                          : 'text-[var(--co-muted)] hover:text-[var(--co-text)]'
                      }`}
                    >
                      DRS Officiel ({db.equipements.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setEqSourceFilter('tharnea')}
                      className={`px-3 py-1 rounded text-xs font-bold transition-all flex items-center gap-1.5 ${
                        eqSourceFilter === 'tharnea'
                          ? 'bg-[#8a2d75] text-white shadow-xs'
                          : 'text-[#cca3c7] hover:text-white'
                      }`}
                    >
                      <Sparkles className="w-3 h-3 text-[#ff8fed]" />
                      <span>Tharnéa ({THARNEA_ARTIFACTS.length})</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--co-border-subtle)]">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-[var(--co-muted)] absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder={
                      isHp
                        ? 'Rechercher baguette, Éclair de Feu, chaudron, Felix Felicis, Cape...'
                        : isCoc
                        ? 'Rechercher pistolet, kevlar, smartphone, véhicule...'
                        : 'Rechercher arme, armure, tente, artéfact, bonbon...'
                    }
                    value={eqSearch}
                    onChange={(e) => setEqSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-xs text-[var(--co-text)] outline-none"
                  />
                </div>

                <select
                  value={eqCatFilter}
                  onChange={(e) => setEqCatFilter(e.target.value)}
                  className="px-3 py-1.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-xs text-[var(--co-text)] outline-none"
                >
                  <option value="">Toutes les catégories</option>
                  {tharneaEnabled && (
                    <>
                      <option value="Boîte à Bonbons">🎁 Boîte à Bonbons de l&apos;Obscure (48 bonbons)</option>
                      <option value="Bonbon Alchimique">🍬 Bonbons Alchimiques</option>
                      <option value="Artéfact Majeur">🔮 Artéfacts Majeurs</option>
                      <option value="Talisman & Relique">Talismans &amp; Reliques</option>
                      <option disabled>──────────</option>
                    </>
                  )}
                  {availableEqCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                {(eqSearch || eqCatFilter || eqSourceFilter !== 'all') && (
                  <button
                    onClick={() => {
                      setEqSearch('');
                      setEqCatFilter('');
                      setEqSourceFilter('all');
                    }}
                    className="px-2.5 py-1 text-xs text-[var(--co-muted)] hover:text-[var(--co-text)]"
                  >
                    Effacer
                  </button>
                )}
              </div>

              {/* Sélecteur multiple de destinataires pour l'octroi d'équipements */}
              <div className="pt-2 border-t border-[var(--co-border-subtle)]">
                {renderRecipientMultiSelector("Destinataires pré-cochés pour l'octroi d'équipement")}
              </div>
            </div>

            <div className="bg-[var(--co-panel)] border border-[var(--co-border)] rounded-xl overflow-x-auto shadow-sm">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[var(--co-border)] bg-[var(--co-inset)] text-[var(--co-accent-bright)]">
                    <th className="p-3">Nom</th>
                    <th className="p-3">Catégorie</th>
                    <th className="p-3">Prix</th>
                    <th className="p-3">DM / DEF / Propriétés &amp; Effets</th>
                    <th className="p-3 text-right">Octroi MJ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--co-border-subtle)]">
                  {fullEquipements
                    .filter((it) => {
                      const isTharneaItem = it.source === 'tharnea' || !!it.source?.toLowerCase().includes('tharnea');
                      if (eqSourceFilter === 'drs') return !isTharneaItem;
                      if (eqSourceFilter === 'tharnea') return isTharneaItem;
                      return true;
                    })
                    .filter((it) => {
                      const matchQ = (
                        (it.n || '') +
                        (it.cat || '') +
                        (it.desc || '') +
                        (it.prix || '') +
                        (it.effetSecondaire || '')
                      )
                        .toLowerCase()
                        .includes(eqSearch.toLowerCase());
                      const matchCat =
                        !eqCatFilter ||
                        (eqCatFilter === 'Boîte à Bonbons'
                          ? (it.n || '').toLowerCase().includes('bonbon') && ((it.n || '').toLowerCase().includes('boîte') || (it.n || '').toLowerCase().includes('boite'))
                          : it.cat?.includes(eqCatFilter));
                      return matchQ && matchCat;
                    })
                    .map((it, idx) => {
                      const isTharnea = it.source === 'tharnea' || !!it.source?.toLowerCase().includes('tharnea');

                      return (
                        <tr
                          key={idx}
                          onClick={() =>
                            setDetailItem({
                              type: 'equipment',
                              data: it,
                            })
                          }
                          className={`transition-colors cursor-pointer group ${
                            isTharnea ? 'hover:bg-[#281324] bg-[#180e16]/40' : 'hover:bg-[var(--co-elev)]'
                          }`}
                          title="Cliquez pour ouvrir la fiche détaillée en Pop-up"
                        >
                          <td className="p-3 font-semibold text-[var(--co-text)] group-hover:text-[var(--co-accent-bright)]">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {it.couleur && (
                                <span
                                  className="w-3 h-3 rounded-full border border-white/50 shrink-0"
                                  style={{ backgroundColor: it.couleur }}
                                />
                              )}
                              <span>{it.n}</span>
                              {isTharnea && (
                                <span className="text-[9px] bg-[#5e194f] text-[#ffddfa] px-1 rounded font-bold">
                                  Tharnéa
                                </span>
                              )}
                              <Info className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-[var(--co-accent)] transition-opacity" />
                            </div>
                          </td>
                          <td className="p-3">
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                                isTharnea
                                  ? 'bg-[#3b1235] text-[#ffbdf4] border border-[#78286a]'
                                  : 'bg-[#1e2f47] text-[#b0d7ff]'
                              }`}
                            >
                              {it.cat || '-'}
                            </span>
                          </td>
                          <td className="p-3 font-mono font-bold text-[var(--co-accent-bright)]">
                            {it.prix || '-'}
                          </td>
                          <td className="p-3 text-[var(--co-muted)]">
                            {it.dm && <b className="text-[var(--co-text)]">DM: {it.dm} • </b>}
                            {it.def && <b className="text-[#6fa85b]">+{it.def} DEF • </b>}
                            <span>{it.desc}</span>
                            {it.effetSecondaire && (
                              <span className="block text-[11px] text-[#ff9fc8] italic mt-0.5">
                                ⚠️ {it.effetSecondaire}
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-right whitespace-nowrap">
                            {tableData.pjs.length > 0 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  requestGiveEquipmentToPj(it);
                                }}
                                className="px-2.5 py-1 rounded bg-[#6fa85b] hover:bg-[#7ebd67] text-black text-[10px] font-bold cursor-pointer"
                              >
                                {getGiftButtonLabel(true)}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* ==================== 5. RÈGLES & ÉTATS ==================== */}
      {activeTab === 'regles' && (() => {
        const availableRuleCategories = Array.from(
          new Set(db.regles.map((r) => r.cat).filter(Boolean) as string[])
        );
        return (
          <div className="space-y-4">
            <div className="bg-[var(--co-panel)] border border-[var(--co-border)] rounded-xl p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif-co text-lg font-bold text-[var(--co-accent-bright)]">
                    {isHp
                      ? 'Règles du Monde des Sorciers & États Magiques'
                      : isCoc
                      ? 'Règles COC & États Préjudiciables'
                      : 'Règles du DRS & États Préjudiciables'}
                  </h3>
                  <span className="text-xs text-[var(--co-muted)]">
                    {db.etats.length} États &amp; {db.regles.length} Chapitres de règles complets
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--co-border-subtle)]">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-[var(--co-muted)] absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder={
                      isHp
                        ? 'Rechercher baguette, Coupe des Maisons, BUSES, Quidditch, Gringotts...'
                        : isCoc
                        ? 'Rechercher couverture, rafale, folie, trauma, piratage...'
                        : 'Rechercher dans les règles, agonie, couvert, saut, poison...'
                    }
                    value={regSearch}
                    onChange={(e) => setRegSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-xs text-[var(--co-text)] outline-none"
                  />
                </div>

                <select
                  value={regCatFilter}
                  onChange={(e) => setRegCatFilter(e.target.value)}
                  className="px-3 py-1.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-xs text-[var(--co-text)] outline-none"
                >
                  <option value="">Toutes les sections</option>
                  <option value="etats">États préjudiciables uniquement</option>
                  {availableRuleCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                {(regSearch || regCatFilter) && (
                  <button
                    onClick={() => {
                      setRegSearch('');
                      setRegCatFilter('');
                    }}
                    className="px-2.5 py-1 text-xs text-[var(--co-muted)] hover:text-[var(--co-text)]"
                  >
                    Effacer
                  </button>
                )}
              </div>
            </div>

            {/* États Section */}
            {(!regCatFilter || regCatFilter === 'etats') && (
              <div className="bg-[var(--co-panel)] border border-[var(--co-border)] rounded-xl p-4 space-y-4">
                <div className="border-b border-[var(--co-border-subtle)] pb-2">
                  <h4 className="font-serif-co text-lg font-bold text-[var(--co-accent-bright)] flex items-center gap-2">
                    <span>⚠️</span> Les {db.etats.length} États Préjudiciables
                  </h4>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {db.etats.filter((e) =>
                    ((e.n || '') + (e.t || '') + (e.quand || '') + (e.comment || '')).toLowerCase().includes(regSearch.toLowerCase())
                  ).map((e, idx) => (
                    <div
                      key={idx}
                      className="p-4 bg-[var(--co-sub)] border border-[var(--co-border)] hover:border-[var(--co-accent)] rounded-xl text-xs space-y-3 transition-colors shadow-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="text-2xl select-none">{e.icon || '⚠️'}</span>
                          <div>
                            <b className="text-[var(--co-accent-bright)] text-base font-serif-co">
                              {e.n}
                            </b>
                            {e.impactCourt && (
                              <span className="ml-2 text-[10px] bg-[#3a1d1d] text-[#ffb8b8] px-2 py-0.5 rounded font-bold border border-[#592626]">
                                ⚡ {e.impactCourt}
                              </span>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setDetailItem({ type: 'state', data: e })}
                          className="px-2.5 py-1 bg-[var(--co-panel)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-[var(--co-accent-bright)] rounded text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Info className="w-3.5 h-3.5" /> Fiche Pop-up
                        </button>
                      </div>

                      <p className="text-[var(--co-text)] text-xs leading-relaxed bg-[var(--co-panel)] p-2.5 rounded-lg border border-[var(--co-border-subtle)]">
                        <b>Énoncé Officiel :</b> {e.t}
                      </p>

                      {/* Les 4 Piliers Détaillés */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                        <div className="p-2.5 bg-[var(--co-inset)] border border-[var(--co-border-subtle)] rounded-lg space-y-0.5">
                          <b className="text-[var(--co-accent-bright)] block font-bold">🕒 Quand s&apos;applique-t-il ?</b>
                          <p className="text-[var(--co-text)]">{e.quand}</p>
                        </div>

                        <div className="p-2.5 bg-[var(--co-inset)] border border-[var(--co-border-subtle)] rounded-lg space-y-0.5">
                          <b className="text-[#9bb8ff] block font-bold">🎲 Comment s&apos;applique-t-il ? (Mécanique)</b>
                          <p className="text-[var(--co-text)]">{e.comment}</p>
                        </div>

                        <div className="p-2.5 bg-[var(--co-inset)] border border-[var(--co-border-subtle)] rounded-lg space-y-0.5">
                          <b className="text-[#f0a6f0] block font-bold">🧬 Pourquoi ? (Justification en jeu)</b>
                          <p className="text-[var(--co-text)]">{e.pourquoi}</p>
                        </div>

                        <div className="p-2.5 bg-[var(--co-inset)] border border-[var(--co-border-subtle)] rounded-lg space-y-0.5">
                          <b className="text-[#8be391] block font-bold">🌿 Comment en guérir / s&apos;en libérer ?</b>
                          <p className="text-[var(--co-text)]">{e.guerison}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Règles Section */}
            {regCatFilter !== 'etats' && (
              <div className="space-y-2.5">
                {db.regles.filter((r) => {
                  const matchQ = ((r.t || '') + (r.c || '') + (r.cat || '')).toLowerCase().includes(regSearch.toLowerCase());
                  const matchCat = !regCatFilter || r.cat === regCatFilter;
                  return matchQ && matchCat;
                }).map((r, idx) => (
                  <details
                    key={idx}
                    open
                    className="bg-[var(--co-panel)] border border-[var(--co-border)] rounded-xl overflow-hidden"
                  >
                    <summary className="px-4 py-3 cursor-pointer hover:bg-[var(--co-sub)] flex items-center justify-between select-none">
                      <div className="flex items-center gap-2">
                        <b className="font-serif-co text-sm text-[var(--co-accent-bright)]">{r.t}</b>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDetailItem({ type: 'rule', data: r });
                          }}
                          className="p-1 rounded text-[var(--co-muted)] hover:text-[var(--co-accent)]"
                          title="Ouvrir la règle en Pop-up"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-[var(--co-accent)]" />
                        </button>
                      </div>
                      <span className="text-[10px] bg-[var(--co-sub)] text-[var(--co-accent-bright)] px-2 py-0.5 rounded font-bold border border-[var(--co-border-strong)]">
                        {r.cat}
                      </span>
                    </summary>
                    <div className="p-4 pt-1 border-t border-[var(--co-border-subtle)] text-xs text-[var(--co-text)] leading-relaxed">
                      {r.c}
                    </div>
                  </details>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* ==================== 6. RACES / ORIGINES ==================== */}
      {activeTab === 'races' && (
        <div className="space-y-3">
          <div className="bg-[var(--co-panel)] border border-[var(--co-border)] rounded-xl px-4 py-3">
            <h3 className="font-serif-co text-lg font-bold text-[var(--co-accent-bright)]">
              {isHp
                ? `Maisons de Poudlard & Écoles Étrangères (${db.races.length})`
                : isCoc
                ? `Origines & Vécus Contemporains (${db.races.length})`
                : `Races Jouables du DRS (${db.races.length})`}
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {db.races.map((r) => (
              <div
                key={r.id}
                onClick={() => setDetailItem({ type: 'race', data: r })}
                className="cursor-pointer p-4 bg-[var(--co-panel)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] hover:border-[var(--co-accent)] rounded-xl space-y-1.5 transition-all shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <b className="font-serif-co text-base text-[var(--co-accent-bright)] hover:underline flex items-center gap-1.5">
                    <span>{r.n}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[var(--co-accent)]" />
                  </b>
                  <span className="text-xs font-mono font-bold text-[#6fa85b] bg-[#122410] px-2 py-0.5 rounded border border-[#274721]">
                    {r.t}
                  </span>
                </div>
                <p className="text-xs text-[var(--co-text)] line-clamp-2">{r.d}</p>
                <div className="text-[11px] text-[var(--co-muted)] italic">
                  Tempérament : {r.traits}
                </div>
                <div className="text-[11px] text-[#cbafff]">
                  ✨ {r.cap.length}{' '}
                  {isHp
                    ? 'trait(s) de Maison / École'
                    : isCoc
                    ? 'trait(s) d’origine'
                    : `capacité${r.cap.length > 1 ? 's' : ''} raciale${r.cap.length > 1 ? 's' : ''} officielles`}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== 7. PROFILS (CLASSES / MÉTIERS) ==================== */}
      {activeTab === 'profils' && (
        <div className="space-y-3">
          <div className="bg-[var(--co-panel)] border border-[var(--co-border)] rounded-xl px-4 py-3">
            <h3 className="font-serif-co text-lg font-bold text-[var(--co-accent-bright)]">
              {isHp
                ? `${db.profils.length} Cursus Poudlard & Carrières du Monde des Sorciers`
                : isCoc
                ? `${db.profils.length} Profils & Vocations Contemporaines`
                : `${db.profils.length} Profils & Vocations Martiales`}
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {db.profils.map((p) => (
              <div
                key={p.id}
                onClick={() => setDetailItem({ type: 'profil', data: p })}
                className="cursor-pointer p-4 bg-[var(--co-panel)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] hover:border-[var(--co-accent)] rounded-xl space-y-1.5 transition-all shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <b className="font-serif-co text-base text-[var(--co-accent-bright)] hover:underline flex items-center gap-1.5">
                    <span>{p.n}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[var(--co-accent)]" />
                  </b>
                  <span className="text-xs font-mono font-bold text-[#cbafff] bg-[#291b3b] px-2 py-0.5 rounded border border-[#492d6e]">
                    Dé de vie : d{p.dv} {p.mag ? `• ${isCoc ? 'Psychisme / Occulte' : 'Magie'} ${p.mag}` : ''}
                  </span>
                </div>
                <p className="text-xs text-[var(--co-text)] italic line-clamp-2">« {p.traits} »</p>
                <div className="text-xs text-[var(--co-muted)] space-y-0.5">
                  <div className="truncate">
                    <b className="text-[var(--co-text)]">Armes autorisées :</b> {p.ar}
                  </div>
                  <div className="truncate">
                    <b className="text-[var(--co-text)]">Équipement de départ :</b> {p.eq}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== 8. VOIES & CAPACITÉS ==================== */}
      {activeTab === 'voies' && (() => {
        const totalWays = Object.keys(db.voies).length;
        const totalRanks = Object.values(db.voies).reduce((acc, w) => acc + (w.r?.length || 0), 0);
        return (
          <div className="space-y-4">
            <div className="bg-[var(--co-panel)] border border-[var(--co-border)] rounded-xl p-4 space-y-3">
              <h3 className="font-serif-co text-lg font-bold text-[var(--co-accent-bright)]">
                Encyclopédie des {totalWays} Voies ({totalRanks} Rangs)
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--co-border-subtle)]">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[var(--co-muted)] absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Rechercher une voie ou une capacité..."
                    value={voieSearch}
                    onChange={(e) => setVoieSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-xs text-[var(--co-text)] outline-none"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-xs text-[var(--co-muted)] whitespace-nowrap">Profil :</label>
                  <select
                    value={voiesProfilFilter}
                    onChange={(e) => setVoiesProfilFilter(e.target.value)}
                    className="flex-1 px-3 py-1.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-xs text-[var(--co-text)] outline-none cursor-pointer"
                  >
                    <option value="all">Tous les profils ({totalWays} voies)</option>
                    {db.profils.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.n}
                      </option>
                    ))}
                    <option value="race">
                      {isHp ? 'Voies de Maisons & Écoles' : isCoc ? 'Voies d’Origines' : 'Voies Raciales'}
                    </option>
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              {Object.entries(db.voies)
                .filter(([, v]) => {
                  if (voiesProfilFilter !== 'all') {
                    if (voiesProfilFilter === 'race') return (v.profil || '').startsWith('race:');
                    return (
                      (v.profil || '').toLowerCase() === voiesProfilFilter.toLowerCase() ||
                      (v.allowedProfils || []).some(
                        (p) => p.toLowerCase() === voiesProfilFilter.toLowerCase()
                      )
                    );
                  }
                  return true;
                })
                .filter(([k, v]) =>
                  ((v.nom || '') + (v.profil || '') + (v.r || []).map((r) => (r.n || '') + (r.t || '')).join(' ')).toLowerCase().includes(voieSearch.toLowerCase())
                )
                .map(([wKey, way]) => (
                  <details
                    key={wKey}
                    className="bg-[var(--co-panel)] border border-[var(--co-border)] rounded-xl overflow-hidden"
                  >
                    <summary className="px-4 py-3 cursor-pointer hover:bg-[var(--co-sub)] flex items-center justify-between select-none font-serif-co font-bold text-[var(--co-accent-bright)]">
                      <span>
                        {way.nom}{' '}
                        <span className="text-xs font-sans text-[var(--co-muted)] font-normal">
                          ({way.profil})
                        </span>
                      </span>
                      <span className="text-xs text-[var(--co-muted)] font-sans font-normal">
                        {way.r.length} rangs
                      </span>
                    </summary>

                    <div className="p-3 pt-1 border-t border-[var(--co-border-subtle)] space-y-2">
                      {way.r.map((rk, idx) => {
                        const ar = resolveActionRule(rk.actionCost, rk.L === 1, rk.S === 1);
                        return (
                        <div
                          key={idx}
                          onClick={() =>
                            setDetailItem({
                              type: 'wayRank',
                              data: {
                                ...rk,
                                wayName: way.nom,
                                className: way.profil,
                                profile: way.profil,
                                rankNum: idx + 1,
                                rank: {
                                  rang: idx + 1,
                                  nom: rk.n,
                                  description: rk.t,
                                  isLimited: rk.L,
                                  isSpell: rk.S,
                                },
                              },
                            })
                          }
                          className="p-3 bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] hover:border-[var(--co-accent)] rounded-lg text-xs cursor-pointer transition-colors group"
                          title="Cliquez pour ouvrir la fiche détaillée du rang"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                            <b className="text-[var(--co-accent-bright)] group-hover:text-[var(--co-accent-bright)] flex items-center gap-1.5 text-xs sm:text-sm">
                              Rang {idx + 1} : {rk.n}{' '}
                              <Info className="w-4 h-4 opacity-60 group-hover:opacity-100 text-[var(--co-accent)]" />
                            </b>
                            <div className="flex flex-wrap items-center gap-1.5">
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
                                className={`text-[11px] px-2.5 py-0.5 rounded-md border font-bold cursor-pointer transition-all ${ar.badgeStyle}`}
                                title="Cliquer pour comprendre ce type d'action"
                              >
                                {ar.shortLabel}
                              </button>
                              {rk.S ? (
                                <span className="text-[11px] bg-[#1e2f47] text-[#b0d7ff] px-2 py-0.5 rounded-md font-bold border border-[#2d4973]">
                                  {isCoc ? 'Rituel / Pouvoir' : 'Sort'} ({idx + 1} PM)
                                </span>
                              ) : null}
                            </div>
                          </div>
                          <p className="text-[var(--co-text)] leading-snug">{rk.t}</p>
                        </div>
                        );
                      })}
                    </div>
                  </details>
                ))}
            </div>
          </div>
        );
      })()}

      {/* ==================== 9. GRIMOIRE / POUVOIRS OCCULTES ==================== */}
      {activeTab === 'grimoire' && (() => {
        const grimoireEntries: SpellItem[] = [...(db.sorts || []), ...(db.potions || [])];
        const isPotionEntry = (s: SpellItem) =>
          s.kind === 'potion' || (s.voie || '').toLowerCase().includes('potion');
        const sortilegesCount = grimoireEntries.filter((s) => !isPotionEntry(s)).length;
        const potionsCount = grimoireEntries.filter(isPotionEntry).length;
        const hasPotions = isHp || potionsCount > 0;
        const filteredGrimoire = grimoireEntries.filter((s) => {
          const isPot = isPotionEntry(s);
          if (hasPotions && grimKindFilter === 'sortilege' && isPot) return false;
          if (hasPotions && grimKindFilter === 'potion' && !isPot) return false;
          return ((s.n || '') + (s.t || '') + (s.voie || ''))
            .toLowerCase()
            .includes(grimSearch.toLowerCase());
        });

        return (
        <div className="space-y-3">
          <div className="bg-[var(--co-panel)] border border-[var(--co-border)] rounded-xl p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif-co text-lg font-bold text-[#cbafff]">
                {isHp
                  ? 'Grimoire de Poudlard : Sortilèges & Potions'
                  : isCoc
                  ? 'Pouvoirs & Rituels Occultes COC'
                  : 'Grimoire Global du DRS'}
              </h3>
              {hasPotions && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setGrimKindFilter('all')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                      grimKindFilter === 'all'
                        ? 'bg-[var(--co-accent)] text-[var(--co-accent-fg)]'
                        : 'bg-[var(--co-sub)] text-[var(--co-muted)] hover:text-[var(--co-text)] border border-[var(--co-border)]'
                    }`}
                  >
                    Tous ({grimoireEntries.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setGrimKindFilter('sortilege')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                      grimKindFilter === 'sortilege'
                        ? 'bg-[#3a69a1] text-white border border-[#60a5fa]'
                        : 'bg-[var(--co-sub)] text-[#93c5fd] hover:text-white border border-[var(--co-border)]'
                    }`}
                  >
                    🪄 Sortilèges ({sortilegesCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setGrimKindFilter('potion')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                      grimKindFilter === 'potion'
                        ? 'bg-[#2e6f40] text-white border border-[#56b870]'
                        : 'bg-[var(--co-sub)] text-[#86efac] hover:text-white border border-[var(--co-border)]'
                    }`}
                  >
                    🧪 Potions &amp; Élixirs ({potionsCount})
                  </button>
                </div>
              )}
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--co-muted)] absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder={
                  isHp
                    ? 'Rechercher Expelliarmus, Stupéfix, Patronus, Transplanage, Felix Felicis...'
                    : isCoc
                    ? 'Rechercher rituel, télékinésie, prémonition, occulte...'
                    : 'Rechercher sortilège, dégâts, rayon, projectile...'
                }
                value={grimSearch}
                onChange={(e) => setGrimSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-[var(--co-sub)] border border-[var(--co-border)] focus:border-[var(--co-accent)] rounded-lg text-xs text-[var(--co-text)] outline-none"
              />
            </div>
          </div>

          <div className="space-y-2">
            {filteredGrimoire.map((s, idx) => {
              const isPot = isPotionEntry(s);
              const ar = resolveActionRule(s.actionCost, s.L === 1, !isPot);
              return (
              <div
                key={`${s.n}_${idx}`}
                onClick={() => setDetailItem({ type: 'spell', data: s })}
                className={`p-3 bg-[var(--co-panel)] hover:bg-[var(--co-sub)] border-l-4 border border-[var(--co-border)] rounded-lg space-y-1 cursor-pointer transition-colors group ${
                  isPot
                    ? 'border-l-[#4a8556] hover:border-[#86efac]'
                    : 'border-l-[#3a69a1] hover:border-[#cbafff]'
                }`}
                title="Cliquez pour ouvrir la fiche en Pop-up"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <b className={`text-sm flex items-center gap-1.5 ${
                    isPot ? 'text-[#86efac] group-hover:text-[#bbf7d0]' : 'text-[#cbafff] group-hover:text-[#e4d4ff]'
                  }`}>
                    <span>{isPot ? '🧪' : '🪄'}</span>
                    <span>{s.n}</span>
                    <Info className={`w-4 h-4 opacity-60 group-hover:opacity-100 ${isPot ? 'text-[#86efac]' : 'text-[#cbafff]'}`} />
                  </b>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {hasPotions && (
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded font-bold border ${
                          isPot
                            ? 'bg-[#152d1c] text-[#86efac] border-[#2d5e37]'
                            : 'bg-[#18283a] text-[#93c5fd] border-[#2b4c6f]'
                        }`}
                      >
                        {isPot ? '🧪 Potion' : '🪄 Sortilège'}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDetailItem({
                          type: 'actionRule',
                          data: {
                            actionCost: s.actionCost,
                            isLimited: s.L === 1,
                            isSpell: !isPot,
                            sourceTitle: s.n,
                          },
                        });
                      }}
                      className={`text-[11px] px-2.5 py-0.5 rounded-md border font-bold cursor-pointer transition-all ${ar.badgeStyle}`}
                      title="Cliquer pour comprendre ce type d'action"
                    >
                      {ar.shortLabel}
                    </button>
                    <span className={`text-[11px] px-2.5 py-0.5 rounded-md font-bold border ${
                      isPot
                        ? 'bg-[#13291b] text-[#bbf7d0] border-[#2d5e37]'
                        : 'bg-[#291b3b] text-[#dccbff] border-[#492d6e]'
                    }`}>
                      {isPot
                        ? `Rang ${s.rang} • ${s.portee || 'Consommable'}`
                        : `Rang ${s.rang} (${s.rang} PM) • ${s.portee}`}
                    </span>
                  </div>
                </div>
                <div className="text-xs text-[var(--co-muted)]">
                  Voie : {s.voie || (isPot ? 'Potions & Élixirs' : isHp ? 'Sortilèges' : isCoc ? 'Occulte' : 'Magie')} • Durée : {s.duree || 'Instantané'}
                </div>
                <p className="text-xs text-[var(--co-text)] leading-snug">{s.t}</p>
              </div>
              );
            })}
          </div>
        </div>
        );
      })()}
      </ErrorBoundary>

      {/* ==================== MODAL COMBATTANT SUR MESURE ==================== */}
      {isAddCombatantOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-[var(--co-panel)] border border-[var(--co-accent)] rounded-xl w-full max-w-md shadow-2xl p-5 space-y-3">
            <h3 className="font-serif-co text-lg font-bold text-[var(--co-accent-bright)]">
              Ajouter un Combattant à la Piste
            </h3>

            <div>
              <label className="text-xs font-bold uppercase text-[var(--co-muted)] block mb-1">
                Nom du combattant *
              </label>
              <input
                type="text"
                placeholder="Ex: Chef Bandit, Renfort Garde..."
                value={newCombatantName}
                onChange={(e) => setNewCombatantName(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-xs text-[var(--co-text)] outline-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-xs font-bold uppercase text-[var(--co-muted)] block mb-1">
                  PV Max
                </label>
                <input
                  type="number"
                  min="1"
                  value={newCombatantHp}
                  onChange={(e) => setNewCombatantHp(parseInt(e.target.value) || 1)}
                  className="w-full px-2 py-1.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-xs text-[var(--co-text)] text-center font-bold"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-[var(--co-muted)] block mb-1">
                  Défense
                </label>
                <input
                  type="number"
                  min="5"
                  value={newCombatantDef}
                  onChange={(e) => setNewCombatantDef(parseInt(e.target.value) || 10)}
                  className="w-full px-2 py-1.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-xs text-[var(--co-text)] text-center font-bold"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-[var(--co-muted)] block mb-1">
                  Base Init
                </label>
                <input
                  type="number"
                  value={newCombatantInit}
                  onChange={(e) => setNewCombatantInit(parseInt(e.target.value) || 10)}
                  className="w-full px-2 py-1.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-xs text-[var(--co-text)] text-center font-bold"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase text-[var(--co-muted)] block mb-1">
                Type
              </label>
              <select
                value={newCombatantIsPj ? '1' : '0'}
                onChange={(e) => setNewCombatantIsPj(e.target.value === '1')}
                className="w-full px-3 py-2 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-xs text-[var(--co-text)] outline-none"
              >
                <option value="0">Monstre / Adversaire / PNJ</option>
                <option value="1">Personnage Joueur (PJ)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold uppercase text-[var(--co-muted)] block mb-1">
                Attaques &amp; Notes
              </label>
              <textarea
                rows={2}
                placeholder="Ex: Épée +4 (1d8+2) • Rage de berserk..."
                value={newCombatantNotes}
                onChange={(e) => setNewCombatantNotes(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-xs text-[var(--co-text)] outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setIsAddCombatantOpen(false)}
                className="px-4 py-2 bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-xs font-semibold text-[var(--co-text)] rounded-lg"
              >
                Annuler
              </button>
              <button
                onClick={handleAddCustomCombatant}
                className="px-5 py-2 bg-[var(--co-accent)] hover:bg-[var(--co-accent-bright)] text-[var(--co-accent-fg)] font-bold text-xs rounded-lg shadow-md"
              >
                Ajouter au Combat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== PNJ CREATOR MODAL (MJ) ==================== */}
      <PnjCreatorModal
        isOpen={isPnjCreatorOpen}
        onClose={() => setIsPnjCreatorOpen(false)}
        onSave={handleSavePnj}
      />

      {/* ==================== FAMILIER CREATOR / EDITOR MODAL (MJ) ==================== */}
      <FamilierCreatorModal
        isOpen={isFamilierCreatorOpen}
        onClose={() => {
          setIsFamilierCreatorOpen(false);
          setEditingFamilier(null);
          setFamilierDefaultMaster(null);
        }}
        onSave={handleSaveFamilier}
        mastersList={tableData.pjs}
        defaultMaster={familierDefaultMaster}
        editingFamilier={editingFamilier}
        isMj={true}
      />

      {/* ==================== CHARACTER SHEET MODAL (POP-UP) ==================== */}
      <CharacterSheetModal
        pj={selectedCharacterModal}
        isOpen={!!selectedCharacterModal}
        onClose={() => setSelectedCharacterModal(null)}
        allCharacters={tableData.pjs}
        onSelectCharacter={(char) => setSelectedCharacterModal(char)}
        onEditCharacter={(char) => {
          if (char.isFamilier) {
            setSelectedCharacterModal(null);
            setEditingFamilier(char);
            setFamilierDefaultMaster(
              char.masterName ? { id: char.masterId, name: char.masterName } : null
            );
            setIsFamilierCreatorOpen(true);
          }
        }}
        onToggleState={(stName) => {
          if (!selectedCharacterModal) return;
          const list = tableData.pjs.map((p) => {
            if (p.id === selectedCharacterModal.id || p.name === selectedCharacterModal.name) {
              const cur = p.etats || [];
              const updated = cur.includes(stName) ? cur.filter((s) => s !== stName) : [...cur, stName];
              const nextPj = { ...p, etats: updated };
              setSelectedCharacterModal(nextPj);
              return nextPj;
            }
            return p;
          });
          onUpdateTableData({ ...tableData, pjs: list });
        }}
      />

      {/* ==================== UNIVERSAL POP-UP DETAIL MODAL ==================== */}
      <DetailModal
        item={detailItem}
        onClose={() => setDetailItem(null)}
        pjRecipients={tableData.pjs}
        selectedPjIds={targetPjIdsForLoot}
        onChangeSelectedPjIds={setTargetPjIdsForLoot}
        onAction={(action, data) => {
          if (action === 'send_to_combat') {
            addMonsterToCombat(data);
          } else if (action === 'give_to_pj' && data?.item) {
            const ids = data.pjIds || (data.pjId ? [data.pjId] : []);
            handleGiveLootToPj(data.item, ids);
          }
        }}
      />

      {/* ==================== MODAL COLLER CODE FICHE JOUEUR (TÉLÉPHONE -> PC) ==================== */}
      {isImportCodeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-[var(--co-panel)] border-2 border-[#7db5ff] rounded-2xl w-full max-w-lg shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--co-border-subtle)] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-[#7db5ff]/20 text-[#7db5ff] border border-[#7db5ff]/40">
                  <ClipboardPaste className="w-5 h-5 text-[#7db5ff]" />
                </div>
                <div>
                  <h3 className="font-serif-co text-lg font-bold text-[#b5d6ff]">
                    Coller une Fiche Joueur (Transfert Téléphone)
                  </h3>
                  <p className="text-xs text-[var(--co-muted)]">
                    Importez instantanément un personnage envoyé par un joueur
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsImportCodeModalOpen(false)}
                className="p-1.5 rounded-lg text-[var(--co-muted)] hover:text-[var(--co-text)] hover:bg-[var(--co-sub)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-[var(--co-text-soft)]">
              <p>
                Collez ici le code de transfert copié par le joueur depuis son téléphone :
              </p>
              <textarea
                rows={5}
                value={transferCodeInput}
                onChange={(e) => setTransferCodeInput(e.target.value)}
                placeholder="Collez le code de transfert ici..."
                className="w-full p-3 bg-[var(--co-deep)] border border-[var(--co-border)] focus:border-[#7db5ff] rounded-xl font-mono text-xs text-[#7db5ff] outline-hidden"
                autoFocus
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--co-border-subtle)]">
              <button
                onClick={() => setIsImportCodeModalOpen(false)}
                className="px-4 py-2 bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-xs font-semibold text-[var(--co-text)] rounded-xl cursor-pointer"
              >
                Annuler
              </button>
              <button
                onClick={() => {
                  try {
                    const raw = transferCodeInput.trim();
                    if (!raw) return;
                    let decodedStr = raw;
                    if (!raw.startsWith('{')) {
                      decodedStr = decodeURIComponent(escape(atob(raw)));
                    }
                    const parsed = JSON.parse(decodedStr);
                    const rawHero = parsed.hero || parsed;
                    if (!rawHero?.name || !rawHero?.profil) {
                      error('Code invalide ou personnage incomplet.');
                      return;
                    }
                    const parsedHero = sanitizeCharacter(rawHero);
                    const hero: Character = {
                      ...parsedHero,
                      system: parsedHero.system || (db.profils.some((pr) => pr.id === parsedHero.profil) ? gameSystem : undefined),
                    };
                    const list = [...tableData.pjs];
                    const existingIdx = list.findIndex(
                      (p) => (p.id && p.id === hero.id) || (p.name || '').toLowerCase() === (hero.name || '').toLowerCase()
                    );
                    if (existingIdx >= 0) {
                      list[existingIdx] = hero;
                    } else {
                      list.push(hero);
                    }
                    onUpdateTableData({ ...tableData, pjs: list });
                    setIsImportCodeModalOpen(false);
                    setTransferCodeInput('');
                    success(`✅ Héros "${hero.name}" (${hero.race} ${hero.profil}) intégré avec succès à votre table !`);
                  } catch (err: any) {
                    error('Erreur lors du décodage : ' + err.message);
                  }
                }}
                className="px-5 py-2 bg-gradient-to-r from-[#3a6fa8] to-[#254b73] hover:brightness-110 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer"
              >
                Intégrer le Héros à la Table
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modale Calculatrice & Partage de Butin */}
      {moneyCalcTarget && (
        <MoneyCalculatorModal
          isOpen={true}
          onClose={() => setMoneyCalcTarget(null)}
          currentBourse={
            moneyCalcTarget.type === 'group'
              ? groupFinances
              : tableData.pjs[moneyCalcTarget.pjIndex]?.bourse || { po: 0, pa: 0, pc: 0 }
          }
          onUpdateBourse={(newBourse) => {
            if (moneyCalcTarget.type === 'pj') {
              handleUpdatePjBourse(moneyCalcTarget.pjIndex, newBourse);
            }
          }}
          characterName={
            moneyCalcTarget.type === 'group'
              ? 'Caisse Commune du Groupe'
              : tableData.pjs[moneyCalcTarget.pjIndex]?.name
          }
          partyCount={groupPjsOnly.length || 1}
          isMj={true}
          recipients={tableData.pjs.map((p) => ({
            id: getRecipientKey(p),
            name: p.name,
            isPnj: p.isPnj,
          }))}
          onDistributeToAllPjs={handleDistributeLootToAll}
        />
      )}

      {/* Modale Saisie Rapide des Initiatives */}
      <QuickInitModal
        isOpen={isQuickInitOpen}
        onClose={() => setIsQuickInitOpen(false)}
        combatants={tableData.combatants}
        pjs={tableData.pjs}
        onApply={handleApplyQuickInit}
      />

      {/* Confirmation intégrée : Vider la piste de combat */}
      {confirmClearCombatOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
          <div className="bg-[var(--co-panel)] border-2 border-[#9c2a2b] rounded-2xl w-full max-w-md shadow-2xl p-5 space-y-4">
            <h3 className="font-serif-co text-lg font-bold text-[#ffb8b8]">
              Vider la piste de combat ?
            </h3>
            <p className="text-xs text-[var(--co-text-soft)] leading-relaxed">
              Tous les combattants ({tableData.combatants.length}) seront retirés de la piste et le compteur reviendra au Round 1.
              {tableData.combatants.some((c) => c.isPj) && tableData.combatants.some((c) => !c.isPj) && (
                <> Vous pouvez aussi choisir de retirer uniquement les créatures pour garder vos PJ.</>
              )}
            </p>
            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmClearCombatOpen(false)}
                className="px-4 py-2 rounded-xl bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-xs font-semibold text-[var(--co-text)] cursor-pointer"
              >
                Annuler
              </button>
              {tableData.combatants.some((c) => c.isPj) && tableData.combatants.some((c) => !c.isPj) && (
                <button
                  type="button"
                  onClick={executeClearCreaturesOnly}
                  className="px-4 py-2 rounded-xl bg-[#6e3a1c] hover:bg-[#874723] border border-[#a85d32] text-[#ffe1c4] font-bold text-xs cursor-pointer"
                >
                  Garder les PJ (créatures seules)
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setConfirmClearCombatOpen(false);
                  setCombatRound(1);
                  onUpdateTableData({ ...tableData, combatants: [] });
                  info('Piste de combat vidée.');
                }}
                className="px-4 py-2 rounded-xl bg-[#9c2a2b] hover:bg-[#b83233] text-white font-bold text-xs cursor-pointer"
              >
                Oui, tout vider
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation intégrée : Vider uniquement les créatures (conserver les PJ) */}
      {confirmClearCreaturesOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
          <div className="bg-[var(--co-panel)] border-2 border-[#a85d32] rounded-2xl w-full max-w-sm shadow-2xl p-5 space-y-4">
            <h3 className="font-serif-co text-lg font-bold text-[#ffd4a8]">
              Vider toutes les créatures ?
            </h3>
            <p className="text-xs text-[var(--co-text-soft)] leading-relaxed">
              Les <b>{tableData.combatants.filter((c) => !c.isPj).length} créature(s)</b> seront retirées de la piste de combat, tandis que vos <b>{tableData.combatants.filter((c) => c.isPj).length} PJ</b> resteront en place (compteur remis au Round 1).
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmClearCreaturesOpen(false)}
                className="px-4 py-2 rounded-xl bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-xs font-semibold text-[var(--co-text)] cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={executeClearCreaturesOnly}
                className="px-4 py-2 rounded-xl bg-[#9a4d1e] hover:bg-[#b85d24] text-white font-bold text-xs cursor-pointer"
              >
                Oui, vider les créatures
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation intégrée : Ajouter une autre occurrence d'un PJ déjà en combat */}
      {confirmDuplicatePj && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
          <div className="bg-[var(--co-panel)] border-2 border-[var(--co-accent)] rounded-2xl w-full max-w-sm shadow-2xl p-5 space-y-4">
            <h3 className="font-serif-co text-lg font-bold text-[var(--co-accent-bright)]">
              {confirmDuplicatePj.name} déjà en combat
            </h3>
            <p className="text-xs text-[var(--co-text-soft)] leading-relaxed">
              Ce personnage est déjà présent sur la piste de combat. Souhaitez-vous tout de même en ajouter une autre occurrence ?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDuplicatePj(null)}
                className="px-4 py-2 rounded-xl bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-xs font-semibold text-[var(--co-text)] cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = confirmDuplicatePj;
                  setConfirmDuplicatePj(null);
                  pushPjCombatant(target);
                }}
                className="px-4 py-2 rounded-xl bg-[var(--co-accent)] hover:bg-[var(--co-accent-bright)] text-[var(--co-accent-fg)] font-bold text-xs cursor-pointer"
              >
                Ajouter quand même
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL CHOIX MULTIPLE DES DESTINATAIRES (PJ & PNJ) AVANT OCTROI ==================== */}
      {pendingGiftItem && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
          <div className="bg-[var(--co-panel)] border-2 border-[var(--co-accent)] rounded-2xl w-full max-w-md shadow-2xl p-5 space-y-4">
            <div className="flex items-start justify-between border-b border-[var(--co-border-subtle)] pb-3 gap-2">
              <div>
                <h3 className="font-serif-co text-lg font-bold text-[var(--co-accent-bright)]">
                  À qui octroyer cet objet ?
                </h3>
                <p className="text-xs text-[var(--co-text-soft)] mt-0.5">
                  Objet sélectionné : <b className="text-white">« {pendingGiftItem.n} »</b>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPendingGiftItem(null)}
                className="p-1.5 rounded-lg text-[var(--co-muted)] hover:text-[var(--co-text)] hover:bg-[var(--co-sub)] cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--co-inset)] border border-[var(--co-border-subtle)] rounded-lg px-3 py-2">
              <span className="text-[11px] font-bold text-[var(--co-accent-bright)]">
                {modalRecipientIds.length}/{tableData.pjs.length} sélectionné(s)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setModalRecipientIds(tableData.pjs.map(getRecipientKey))}
                  className="px-2.5 py-1 rounded bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-[10px] font-bold text-[var(--co-accent-bright)] cursor-pointer"
                >
                  Tout sélectionner
                </button>
                <button
                  type="button"
                  onClick={() => setModalRecipientIds([])}
                  className="px-2.5 py-1 rounded bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-[10px] font-semibold text-[var(--co-muted)] cursor-pointer"
                >
                  Tout désélectionner
                </button>
              </div>
            </div>

            <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
              {tableData.pjs.map((p) => {
                const pid = getRecipientKey(p);
                const checked = modalRecipientIds.includes(pid);
                return (
                  <label
                    key={pid}
                    className={`w-full p-2.5 rounded-xl border flex items-center justify-between gap-3 text-left transition-all cursor-pointer ${
                      checked
                        ? 'bg-[#1c2e16] border-[#6fa85b]'
                        : 'bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border-[var(--co-border)]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setModalRecipientIds((prev) =>
                            prev.includes(pid) ? prev.filter((id) => id !== pid) : [...prev, pid]
                          )
                        }
                        className="w-4 h-4 accent-[#6fa85b] cursor-pointer shrink-0"
                      />
                      {p.portrait && (
                        <img
                          src={p.portrait}
                          alt={p.name}
                          referrerPolicy="no-referrer"
                          className="w-9 h-9 rounded-lg object-cover border border-[var(--co-accent)]/60 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <b className="text-sm text-[var(--co-accent-bright)] block truncate">{p.name}</b>
                        <span className="text-[11px] text-[var(--co-muted)] block truncate">
                          {p.race} · {p.profil} · Niveau {p.level}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded font-bold text-[10px] shrink-0 ${
                        p.isFamilier
                          ? 'bg-[#152d1c] text-[#9ff0b2]'
                          : p.isPnj
                          ? 'bg-[#1e3a5f] text-[#93c5fd]'
                          : 'bg-[var(--co-accent-bg)] text-[var(--co-accent-bright)]'
                      }`}
                    >
                      {p.isFamilier ? '🐾 Familier' : p.isPnj ? 'PNJ' : 'PJ'}
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--co-border-subtle)]">
              <button
                type="button"
                onClick={() => setPendingGiftItem(null)}
                className="px-4 py-2 rounded-xl bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-xs font-semibold text-[var(--co-text)] cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={modalRecipientIds.length === 0}
                onClick={() => {
                  const item = pendingGiftItem;
                  const ids = [...modalRecipientIds];
                  setTargetPjIdsForLoot(ids);
                  setPendingGiftItem(null);
                  handleGiveLootToPj(item, ids);
                }}
                className={`px-4 py-2 rounded-xl font-bold text-xs cursor-pointer transition-all ${
                  modalRecipientIds.length > 0
                    ? 'bg-[#6fa85b] hover:bg-[#7ebd67] text-black shadow-md'
                    : 'bg-[var(--co-elev)] text-[var(--co-dim)] border border-[var(--co-border)] cursor-not-allowed'
                }`}
              >
                {modalRecipientIds.length > 0
                  ? `Octroyer aux ${modalRecipientIds.length} sélectionné(s)`
                  : 'Cochez au moins 1 nom'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POP-UP VALIDATION MJ : 1ER BONBON DE CHAQUE COULEUR (BOÎTE À BONBONS ANTI-TRICHE) */}
      {pendingCandyRequests.length > 0 && (() => {
        const req = pendingCandyRequests[0];
        const candyObj = req.candyObj;
        const currentCount = req.pj.candyBox?.counts?.[req.candyName] ?? 4;
        return (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 backdrop-blur-xs p-3 sm:p-5 animate-fadeIn">
            <div className="bg-[var(--co-panel)] border-2 border-[var(--co-accent)] rounded-2xl w-full max-w-lg shadow-2xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-[var(--co-border)] pb-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">🍬</span>
                    <h4 className="font-serif-co text-lg font-bold text-[#fde047]">
                      Validation MJ · Dégustation de Bonbon
                    </h4>
                  </div>
                  <p className="text-xs text-[var(--co-text-soft)]">
                    Le joueur <b className="text-[var(--co-accent-bright)]">{req.pj.name}</b> souhaite goûter le <b>1er bonbon</b> de cette couleur pour découvrir son effet :
                  </p>
                </div>
                {pendingCandyRequests.length > 1 && (
                  <span className="px-2 py-0.5 rounded bg-[#3b2809] border border-[var(--co-accent)] text-[10px] font-bold text-[#fde047] shrink-0">
                    1 / {pendingCandyRequests.length}
                  </span>
                )}
              </div>

              {/* Détail complet du bonbon (visible uniquement chez le MJ dans cette pop-up) */}
              <div className="p-4 rounded-xl bg-gradient-to-br from-[#280c3d] via-[#1c092b] to-[#14071f] border border-[#a855f7]/70 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-8 h-8 rounded-full border-2 border-white/70 shadow-md shrink-0"
                      style={{ backgroundColor: candyObj?.couleur || '#a855f7' }}
                    />
                    <div className="min-w-0">
                      <b className="font-serif-co text-base text-[#f5d0fe] block truncate">
                        {req.candyName}
                      </b>
                      <span className="text-[11px] text-[#d8b4fe]">
                        Stock actuel chez {req.pj.name} : <b>{currentCount}/4</b> {candyObj?.prix ? `· Prix : ${candyObj.prix}` : ''}
                      </span>
                    </div>
                  </div>
                </div>

                {candyObj?.desc && (
                  <div className="p-3 rounded-lg bg-[#14071f]/90 border border-[#581c87]/70 space-y-1">
                    <b className="text-[11px] uppercase tracking-wider text-[#fde047] block">
                      Effet Principal :
                    </b>
                    <p className="text-xs sm:text-sm text-[var(--co-text)] leading-snug">
                      {candyObj.desc}
                    </p>
                  </div>
                )}

                {candyObj?.effetSecondaire && (
                  <div className="p-2.5 rounded-lg bg-[#2d1f11] border border-[#734b1a] space-y-1">
                    <b className="text-[11px] text-[var(--co-accent-bright)] block">
                      ⚠️ Effet Secondaire Imprévisible :
                    </b>
                    <p className="text-xs text-[var(--co-text)] leading-snug">
                      {candyObj.effetSecondaire}
                    </p>
                  </div>
                )}

                {candyObj?.limite && (
                  <div className="p-2.5 rounded-lg bg-[#241313] border border-[#522424] text-xs text-[#ffb0b0]">
                    <b>Contraintes :</b> {candyObj.limite}
                  </div>
                )}
              </div>

              <div className="text-[11px] text-[var(--co-muted)] bg-[var(--co-inset)] border border-[var(--co-border-subtle)] rounded-lg p-2.5 leading-snug">
                🔒 Tant que vous ne validez pas, le bonbon reste <b>verrouillé et secret</b> sur la fiche du joueur. Si vous validez, le 1er bonbon est consommé ({Math.max(0, currentCount - 1)}/4 restants) et l&apos;effet lui est révélé.
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-2 border-t border-[var(--co-border-subtle)]">
                <button
                  type="button"
                  onClick={() => handleResolveCandyRequest(req.pjIdx, req.candyName, false)}
                  className="px-4 py-2.5 rounded-xl bg-[#4a1818] hover:bg-[#612020] border border-[#a33939] text-xs font-bold text-[#ffd4d4] cursor-pointer"
                >
                  🚫 Refuser &amp; Maintenir le blocage
                </button>
                <button
                  type="button"
                  onClick={() => handleResolveCandyRequest(req.pjIdx, req.candyName, true)}
                  className="px-4 py-2.5 rounded-xl bg-[#6fa85b] hover:bg-[#7ebd67] text-black text-xs font-extrabold shadow-md cursor-pointer"
                >
                  ✅ Valider la dégustation (Révéler)
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* POP-UP VALIDATION MJ : DEMANDE D'ACCÈS COMPAGNON / FAMILIER D'UN PJ */}
      {pendingCandyRequests.length === 0 && pendingFamilierRequests.length > 0 && (() => {
        const req = pendingFamilierRequests[0];
        return (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 backdrop-blur-xs p-3 sm:p-5 animate-fadeIn">
            <div className="bg-[var(--co-panel)] border-2 border-[#6fa85b] rounded-2xl w-full max-w-lg shadow-2xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-[var(--co-border)] pb-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">🐾</span>
                    <h4 className="font-serif-co text-lg font-bold text-[#b8f2c2]">
                      Demande d&apos;Accès · Compagnon / Familier
                    </h4>
                  </div>
                  <p className="text-xs text-[var(--co-text-soft)]">
                    Le joueur <b className="text-[var(--co-accent-bright)]">{req.pj.name}</b> demande à déverrouiller son onglet cadenassé <b>Mon Compagnon / Familier</b> :
                  </p>
                </div>
                {pendingFamilierRequests.length > 1 && (
                  <span className="px-2 py-0.5 rounded bg-[#15331d] border border-[#6fa85b] text-[10px] font-bold text-[#86efac] shrink-0">
                    1 / {pendingFamilierRequests.length}
                  </span>
                )}
              </div>

              <div className="p-4 rounded-xl bg-[#111b14] border border-[#3a6b45] space-y-2.5 text-xs">
                {req.note ? (
                  <div className="p-3 rounded-lg bg-[var(--co-inset)] border border-[var(--co-accent)]/60 text-[var(--co-text)] space-y-1">
                    <b className="text-[var(--co-accent-bright)] text-[11px] uppercase tracking-wider block">
                      💬 Message RP du joueur :
                    </b>
                    <p className="text-xs sm:text-sm italic text-[#fde68a]">« {req.note} »</p>
                  </div>
                ) : (
                  <p className="text-[11px] text-[#9eb5a3] italic">
                    Aucun message RP joint par le joueur.
                  </p>
                )}

                <p className="text-[11px] text-[#8db898]">
                  Vous pouvez déverrouiller sa fiche et choisir ou créer son compagnon / familier depuis votre base pré-établie MJ.
                </p>
              </div>

              <div className="flex flex-col gap-2 pt-2 border-t border-[var(--co-border-subtle)]">
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => handleResolveFamilierRequest(req.pjIdx, false)}
                    className="px-3.5 py-2 rounded-xl bg-[#4a1818] hover:bg-[#612020] border border-[#a33939] text-xs font-bold text-[#ffd4d4] cursor-pointer"
                  >
                    🚫 Refuser (Garder cadenassé)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResolveFamilierRequest(req.pjIdx, true, false)}
                    className="px-3.5 py-2 rounded-xl bg-[#1f3b26] hover:bg-[#2a4f34] border border-[#4a8556] text-xs font-bold text-[#d5fce0] cursor-pointer"
                  >
                    🔓 Déverrouiller seul
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleResolveFamilierRequest(req.pjIdx, true, false);
                      setEditingFamilier(null);
                      setFamilierDefaultMaster({ id: req.pj.id, name: req.pj.name });
                      setIsFamilierCreatorOpen(true);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#6fa85b] hover:bg-[#7ebd67] text-black text-xs font-extrabold shadow-md cursor-pointer"
                  >
                    🛠️ Déverrouiller &amp; Attribuer (Base / Créateur MJ)
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
