import React, { useState, useEffect } from 'react';
import { X, Check, ArrowRight, ArrowLeft, Sparkles, Info, Shield, Dice5, RefreshCw, Coins } from 'lucide-react';
import { DetailModal, DetailItem } from '../DetailModal';
import { CARAC_LIST, getMod } from '../../data/coDatabase';
import { CaracName, Character, CurrencyBourse, HogwartsHouseId, WizardingData } from '../../types/chroniques';
import {
  RACIAL_ARMOR_NOTES,
  getArmorRestrictionForProfil,
  getStartingPackageForProfil,
} from '../../data/startingGearData';
import { generateRandomPhysicalStats, getRaceLimitsDescription } from '../../data/racePhysicalStats';
import {
  computeWizardingBonuses,
  HP_BROOMS,
  HP_CHOIXPEAU_QUESTIONS,
  HP_CURSUS_OPTIONS,
  HP_HOUSES_META,
  HP_PATRONUS_FORMS,
  HP_QUIDDITCH_ROLES,
  HP_WAND_CORES,
  HP_WAND_FLEXIBILITIES,
  HP_WAND_WOODS,
} from '../../data/hpDatabase';
import { formatWizardingBourse } from '../../utils/wizardingCurrency';
import { useToast } from '../common/ToastContext';
import { PortraitPicker } from '../common/PortraitPicker';
import { useGameSystem } from '../../context/GameSystemContext';

interface PjCreationWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onCharacterCreated: (character: Character) => void;
}

const RANDOM_NAMES_HP: Record<string, string[]> = {
  gryffondor: ['Arthur Sterling', 'Ginny Fawkes', 'Cedric Rowle', 'Clara Vance', 'Léonard Pendragon', 'Violette Prewett'],
  serpentard: ['Drago Rosier', 'Cassandre Selwyn', 'Théodore Avery', 'Nora Travers', 'Regulus Flint', 'Sybille Bulstrode'],
  serdaigle: ['Lyra Blackwood', 'Orphée Lovegood', 'Céleste Goldstein', 'Félix Corner', 'Héloïse Ollivander', 'Alistair Boot'],
  poufsouffle: ['Norbert Abbott', 'Hannah Bones', 'Ernie Macmillan', 'Mélodie Chourave', 'Justin Finch', 'Tessa Diggory'],
  beauxbatons: ['Camille Delacour', 'Bastien Moreau', 'Céleste Flamel', 'Thibault Rochefort', 'Élodie Montclair', 'Gaspard Beaulieu'],
  durmstrang: ['Viktor Karkaroff', 'Soren Vane', 'Katarina Dolohov', 'Nikolai Zeller', 'Freya Lindqvist', 'Dmitri Volkov'],
  ilvermorny: ['Tina Goldstein', 'Seraphina Picquery', 'Lucas Graves', 'Queenie Steward', 'Aiden Kowalski', 'Nora Sayre'],
  default: ['Albus Vance', 'Éléonore Merlin', 'Gabriel Potter', 'Iris Blackwood'],
};

const RANDOM_NAMES_COC: Record<string, string[]> = {
  urbain: ['Lucas Delacroix', 'Chloé Mercier', 'Karim Benali', 'Sarah Lefèvre', 'Julien Moreau', 'Nadia Kaddour'],
  rural: ['Baptiste Verne', 'Claire Montagne', 'Mathieu Laurent', 'Solène Perrin', 'Rémi Forestier'],
  elite: ['Alexandre de Valmont', 'Constance de Saint-Clair', 'Édouard Beaumont', 'Victoire Delmas', 'Henri Rostov'],
  debrouillard: ['Mehdi Mansouri', 'Léa Carpentier', 'Enzo Moretti', 'Yasmine Haddad', 'Sofiane Diallo'],
  militaire: ['Commandant Arnaud Vance', 'Damien Kovacs', 'Laura Garnier', 'Romain Chevalier', 'Marc Bréval'],
  universitaire: ['Professeur Hélène Aubert', 'Raphaël Deschamps', 'Élise Courtois', 'Samuel Vasseur', 'Inès Darrieux'],
  voyageur: ['Sébastien Navarro', 'Maya Lin', 'Nathan Lindqvist', 'Elena Rostova', 'Victor Salgado'],
  initie: ['Gabriel Valéry', 'Morgane Noctis', 'Tristan Mercier', 'Cassandre Sorel', 'Salomé Arkham'],
  default: ['Marc Delacroix', 'Nadia Kaddour', 'Thomas Vasseur', 'Éléonore Vance'],
};

const RANDOM_NAMES_COF: Record<string, string[]> = {
  humain: ['Aldric de Montmirail', 'Dame Éléonore', 'Gauthier le Hardi', 'Aelis de Valdor', 'Rowan Briselame'],
  elfe: ['Aelindor Feuille-d’Argent', 'Sylphée Brume-Étoile', 'Thalindor', 'Lyrielle Chantelune', 'Faelar'],
  nain: ['Thorin Barbe-de-Fer', 'Brynja Martel-d’Or', 'Dain Pierre-Fendre', 'Thora Roc-d’Acier', 'Kili'],
  gnome: ['Alston Bibelot', 'Nissa Pétille', 'Boddynock', 'Zanna Cliquetis', 'Fonkin'],
  halfelin: ['Milo Pied-Agile', 'Rosie Verte-Colline', 'Pippin Bon-Pain', 'Lidda', 'Cade'],
  demi_elfe: ['Kaelen Brisevent', 'Soraia d’Osgild', 'Dorian Clairval', 'Vespera', 'Talan'],
  demi_orc: ['Grommash Dent-d’Acier', 'Shautha Roc-Noir', 'Thokk', 'Baggi la Farouche', 'Dench'],
  default: ['Sire Thomas', 'Lyra d’Osgild', 'Grommash', 'Thorin'],
};

function generateRandomCharacterName(system: string, raceId: string, currentName?: string): string {
  const poolMap = system === 'hp' ? RANDOM_NAMES_HP : system === 'coc' ? RANDOM_NAMES_COC : RANDOM_NAMES_COF;
  const list = poolMap[raceId] || poolMap.default || ['Aventurier'];
  const candidates = list.filter((n) => n !== currentName);
  const pickFrom = candidates.length > 0 ? candidates : list;
  return pickFrom[Math.floor(Math.random() * pickFrom.length)];
}

function generateModernHumanStats() {
  const age = `${19 + Math.floor(Math.random() * 34)} ans`;
  const cm = 160 + Math.floor(Math.random() * 30);
  const taille = `${Math.floor(cm / 100)},${String(cm % 100).padStart(2, '0')} m`;
  const poids = `${54 + Math.floor(Math.random() * 38)} kg`;
  return { age, taille, poids };
}

function generateWizardingAge(cursusStatus: string): string {
  if (cursusStatus.startsWith('1re')) return '11 ans';
  if (cursusStatus.startsWith('2e')) return '12 ans';
  if (cursusStatus.startsWith('3e')) return '13 ans';
  if (cursusStatus.startsWith('4e')) return '14 ans';
  if (cursusStatus.startsWith('5e')) return '15 ans';
  if (cursusStatus.startsWith('6e')) return '16 ans';
  if (cursusStatus.startsWith('7e')) return '17 ans';
  return `${21 + Math.floor(Math.random() * 24)} ans`;
}

function generateHpPhysicalStats(cursusStatus: string) {
  const age = generateWizardingAge(cursusStatus);
  const isChild = parseInt(age, 10) <= 14;
  const cm = isChild ? 140 + Math.floor(Math.random() * 22) : 160 + Math.floor(Math.random() * 28);
  const taille = `${Math.floor(cm / 100)},${String(cm % 100).padStart(2, '0')} m`;
  const poids = isChild ? `${36 + Math.floor(Math.random() * 18)} kg` : `${52 + Math.floor(Math.random() * 32)} kg`;
  return { age, taille, poids };
}

export const PjCreationWizard: React.FC<PjCreationWizardProps> = ({
  isOpen,
  onClose,
  onCharacterCreated,
}) => {
  const { warning, success } = useToast();
  const { gameSystem, isCoc, isHp, db } = useGameSystem();
  const WIZARD_STEPS = [
    isHp ? 'Maison / École & Sang' : isCoc ? 'Origine / Milieu' : 'Race',
    isHp ? 'Cursus & Métier sorcier' : isCoc ? 'Profil & Protections autorisées' : 'Profil & Armures autorisées',
    'Caractéristiques',
    'Capacités de départ',
    isHp ? 'Baguette, Patronus & Gringotts' : isCoc ? 'Équipement & Budget (€)' : 'Équipement gratuit de départ',
    'Identité & Mensurations',
    'Confirmation',
  ];

  const [step, setStep] = useState<number>(0);
  const [detailItem, setDetailItem] = useState<DetailItem | null>(null);
  const [confirmFewCapsOpen, setConfirmFewCapsOpen] = useState<boolean>(false);

  // Form State
  const [raceId, setRaceId] = useState<string>(isHp ? 'gryffondor' : isCoc ? 'urbain' : 'humain');
  const [rcOption, setRcOption] = useState<number>(0);
  const [profilId, setProfilId] = useState<string>(isHp ? 'eleve-polyvalent' : isCoc ? 'detective' : 'barbare');
  const [baseStats, setBaseStats] = useState<Record<CaracName, number>>({
    FOR: 16,
    DEX: 13,
    CON: 13,
    INT: 11,
    SAG: 10,
    CHA: 9,
  });
  const [statMode, setStatMode] = useState<'standard' | 'heroique'>('standard');
  const [selectedCaps, setSelectedCaps] = useState<string[]>([]);

  // Starting money (Bourse / Budget de départ)
  const [bourseMode, setBourseMode] = useState<'standard' | 'dice' | 'custom'>('dice');
  const [physicalDice, setPhysicalDice] = useState<[number, number, number]>([3, 4, 3]);
  const [hpDice, setHpDice] = useState<[number, number, number]>([3, 3, 3]);
  const [startingBourse, setStartingBourse] = useState<CurrencyBourse>({
    po: isHp ? 21 : isCoc ? 650 : 10,
    pa: isHp ? 5 : 0,
    pc: isHp ? 0 : 0,
  });
  const [diceRollInfo, setDiceRollInfo] = useState<{ rolls: number[]; totalPA: number }>({
    rolls: [3, 4, 3],
    totalPA: 100,
  });

  // Wizarding-specific state (HP & Animaux Fantastiques)
  const [bloodStatus, setBloodStatus] = useState<'Sang-Pur' | 'Sang-Mêlé' | 'Né-Moldu' | 'Inconnu'>('Sang-Mêlé');
  const [cursusStatus, setCursusStatus] = useState<string>(HP_CURSUS_OPTIONS[0]);
  const [professionTitle, setProfessionTitle] = useState<string>('');
  const [wandWood, setWandWood] = useState<string>('Houx');
  const [wandCore, setWandCore] = useState<string>('Plume de Phénix');
  const [wandLengthCm, setWandLengthCm] = useState<number>(28);
  const [wandFlexibility, setWandFlexibility] = useState<string>('Souple');
  const [patronusForm, setPatronusForm] = useState<string>('Cerf');
  const [patronusMastery, setPatronusMastery] = useState<'Inconnu' | 'Brume' | 'Corporel'>('Brume');
  const [quidditchRole, setQuidditchRole] = useState<string>(HP_QUIDDITCH_ROLES[0]);
  const [quidditchBroom, setQuidditchBroom] = useState<string>(HP_BROOMS[0]);
  const [choixpeauOpen, setChoixpeauOpen] = useState<boolean>(false);
  const [choixpeauAnswers, setChoixpeauAnswers] = useState<Record<string, Exclude<HogwartsHouseId, 'exterieur'>>>({});

  // Identity asked at the end
  const [name, setName] = useState<string>('');
  const [player, setPlayer] = useState<string>('');
  const [age, setAge] = useState<string>('');
  const [taille, setTaille] = useState<string>('');
  const [poids, setPoids] = useState<string>('');
  const [portrait, setPortrait] = useState<string | undefined>(undefined);

  // Reset defaults cleanly when opening or toggling system
  useEffect(() => {
    if (!isOpen) return;
    setStep(0);
    const defaultRace = isHp ? 'gryffondor' : isCoc ? 'urbain' : 'humain';
    const defaultProfil = isHp ? 'eleve-polyvalent' : isCoc ? 'detective' : 'barbare';
    setRaceId(defaultRace);
    setRcOption(0);
    setProfilId(defaultProfil);
    setSelectedCaps([]);
    setName('');
    setPlayer('');
    setPortrait(undefined);
    if (isHp) {
      setBloodStatus('Sang-Mêlé');
      setCursusStatus(HP_CURSUS_OPTIONS[0]);
      setProfessionTitle('');
      setWandWood('Houx');
      setWandCore('Plume de Phénix');
      setWandLengthCm(28);
      setWandFlexibility('Souple');
      setPatronusForm('Cerf');
      setPatronusMastery('Brume');
      setQuidditchRole(HP_QUIDDITCH_ROLES[0]);
      setQuidditchBroom(HP_BROOMS[0]);
      setChoixpeauOpen(false);
      setChoixpeauAnswers({});
      setBourseMode('dice');
      setHpDice([3, 3, 3]);
      setStartingBourse({ po: (3 + 4) + (3 + 4) + (3 + 4), pa: 0, pc: 0 });
      const hpStats = generateHpPhysicalStats(HP_CURSUS_OPTIONS[0]);
      setAge(hpStats.age);
      setTaille(hpStats.taille);
      setPoids(hpStats.poids);
    } else if (isCoc) {
      setBourseMode('standard');
      setStartingBourse({ po: 650, pa: 0, pc: 0 });
      const hum = generateModernHumanStats();
      setAge(hum.age);
      setTaille(hum.taille);
      setPoids(hum.poids);
    } else {
      setBourseMode('dice');
      setPhysicalDice([3, 4, 3]);
      setDiceRollInfo({ rolls: [3, 4, 3], totalPA: 100 });
      setStartingBourse({ po: 10, pa: 0, pc: 0 });
      const initStats = generateRandomPhysicalStats(defaultRace);
      setAge(initStats.age);
      setTaille(initStats.taille);
      setPoids(initStats.poids);
    }
  }, [isOpen, gameSystem, isCoc, isHp]);

  if (!isOpen) return null;

  const currentRace = db.races.find((r) => r.id === raceId) || db.races[0];
  const currentProfil = db.profils.find((p) => p.id === profilId) || db.profils[0];
  const raceBonus = currentRace.b || {};
  const currentArmorRule = getArmorRestrictionForProfil(profilId, gameSystem);
  const racialArmorNote = isCoc || isHp ? undefined : RACIAL_ARMOR_NOTES[raceId];
  const startingPackage = getStartingPackageForProfil(profilId, gameSystem);

  const liveWizBonuses = isHp
    ? computeWizardingBonuses({
        wizarding: {
          house:
            raceId === 'gryffondor' || raceId === 'serpentard' || raceId === 'serdaigle' || raceId === 'poufsouffle'
              ? raceId
              : 'exterieur',
          cursusStatus,
          wand: {
            wood: wandWood,
            core: wandCore,
            lengthCm: wandLengthCm,
            flexibility: wandFlexibility,
          },
          patronus: {
            form: patronusForm,
            mastery: patronusMastery,
          },
        },
      })
    : null;

  // Compute stat rules check
  const mods = CARAC_LIST.map((c) => getMod(baseStats[c] || 10));
  const modSum = mods.reduce((a, b) => a + b, 0);
  const pairsCount = CARAC_LIST.map((c) => baseStats[c] || 10).filter((v) => v % 2 === 0).length;
  const impairsCount = 6 - pairsCount;

  const availableWays = Object.entries(db.voies).filter(
    ([, v]) =>
      v.profil === profilId ||
      (Array.isArray(v.allowedProfils) && v.allowedProfils.includes(profilId)) ||
      v.profil === 'race:' + raceId
  );

  const handlePickRace = (id: string) => {
    setRaceId(id);
    setRcOption(0);
    const randomStats = isHp
      ? generateHpPhysicalStats(cursusStatus)
      : isCoc
      ? generateModernHumanStats()
      : generateRandomPhysicalStats(id);
    setAge(randomStats.age);
    setTaille(randomStats.taille);
    setPoids(randomStats.poids);
    if (isCoc && bourseMode === 'standard') {
      setStartingBourse({ po: id === 'elite' ? 1300 : 650, pa: 0, pc: 0 });
    }
  };

  const handlePickProfil = (id: string) => {
    setProfilId(id);
    setSelectedCaps([]);
    if (isHp) {
      const prof = db.profils.find((p) => p.id === id);
      const isStudent = id.startsWith('eleve-');
      const nextCursus = isStudent ? HP_CURSUS_OPTIONS[4] : HP_CURSUS_OPTIONS[HP_CURSUS_OPTIONS.length - 1];
      setCursusStatus(nextCursus);
      setProfessionTitle(isStudent ? '' : prof?.n || '');
      const hpStats = generateHpPhysicalStats(nextCursus);
      setAge(hpStats.age);
      setTaille(hpStats.taille);
      setPoids(hpStats.poids);
    }
  };

  const handleRerollName = () => {
    const picked = generateRandomCharacterName(gameSystem, raceId, name);
    setName(picked);
    success(`🎲 Nom aléatoire généré : ${picked}`);
  };

  const handleRerollPhysical = () => {
    const pickedName = generateRandomCharacterName(gameSystem, raceId, name);
    const stats = isHp
      ? generateHpPhysicalStats(cursusStatus)
      : isCoc
      ? generateModernHumanStats()
      : generateRandomPhysicalStats(raceId);
    setName(pickedName);
    setAge(stats.age);
    setTaille(stats.taille);
    setPoids(stats.poids);
    success(`🎲 Identité aléatoire : ${pickedName} · ${stats.age}, ${stats.taille}, ${stats.poids}`);
  };

  const handleRandomOllivanderWand = () => {
    const wood = HP_WAND_WOODS[Math.floor(Math.random() * HP_WAND_WOODS.length)];
    const core = HP_WAND_CORES[Math.floor(Math.random() * HP_WAND_CORES.length)];
    const flex = HP_WAND_FLEXIBILITIES[Math.floor(Math.random() * HP_WAND_FLEXIBILITIES.length)];
    const len = 23 + Math.floor(Math.random() * 14);
    setWandWood(wood);
    setWandCore(core);
    setWandLengthCm(len);
    setWandFlexibility(flex);
    success(`🪄 Baguette choisie par Ollivander : ${wood}, cœur en ${core} (${len} cm, ${flex})`);
  };

  const handleRandomPatronus = () => {
    const form = HP_PATRONUS_FORMS[Math.floor(Math.random() * HP_PATRONUS_FORMS.length)];
    setPatronusForm(form);
    success(`✨ Votre Patronus prend la forme : ${form}`);
  };

  const handleApplyChoixpeau = () => {
    const tally: Record<Exclude<HogwartsHouseId, 'exterieur'>, number> = {
      gryffondor: 0,
      serpentard: 0,
      serdaigle: 0,
      poufsouffle: 0,
    };
    Object.values(choixpeauAnswers).forEach((h) => {
      if (h && tally[h] !== undefined) tally[h] += 1;
    });
    const best = (Object.entries(tally).sort((a, b) => b[1] - a[1])[0]?.[0] ||
      'gryffondor') as Exclude<HogwartsHouseId, 'exterieur'>;
    handlePickRace(best);
    setChoixpeauOpen(false);
    success(`🎩 Le Choixpeau a parlé : « ${HP_HOUSES_META[best].name.toUpperCase()} ! »`);
  };

  const maxStatBudget = statMode === 'heroique' ? 6 : 4;
  const maxStatBase = 18;
  const minStatBase = 3;

  // Règle 1 : Total exact des modificateurs
  const isModSumValid = modSum === maxStatBudget;
  // Règle 2 : Maximum 2 scores pairs (et 4 scores impairs) selon la règle officielle COF
  const isPairsCountValid = pairsCount <= 2;
  const canProceedStep2 = isModSumValid && isPairsCountValid;

  // Présélections 100% officielles et conformes (Total = +4, max 2 scores pairs)
  const STAT_PRESETS = [
    { label: '⚔️ Guerrier / Contact', stats: { FOR: 16, DEX: 13, CON: 13, INT: 11, SAG: 10, CHA: 9 } }, // +3 +1 +1 0 0 -1 = +4 | Pairs: 16, 10 (2 pairs)
    { label: '💥 Spécialiste Force (18)', stats: { FOR: 18, DEX: 11, CON: 11, INT: 11, SAG: 11, CHA: 11 } }, // +4 0 0 0 0 0 = +4 | Pairs: 18 (1 pair)
    { label: '🏹 Agile / Distance', stats: { FOR: 11, DEX: 16, CON: 13, INT: 11, SAG: 12, CHA: 9 } },  // 0 +3 +1 0 +1 -1 = +4 | Pairs: 16, 12 (2 pairs)
    { label: '🔮 Érudit / Magie', stats: { FOR: 9, DEX: 13, CON: 11, INT: 16, SAG: 14, CHA: 9 } },     // -1 +1 0 +3 +2 -1 = +4 | Pairs: 16, 14 (2 pairs)
    { label: '✨ Dévot / Prêtre', stats: { FOR: 13, DEX: 11, CON: 14, INT: 9, SAG: 16, CHA: 9 } },     // +1 0 +2 -1 +3 -1 = +4 | Pairs: 14, 16 (2 pairs)
    { label: '🎭 Social / Barde', stats: { FOR: 9, DEX: 14, CON: 11, INT: 13, SAG: 9, CHA: 16 } },     // -1 +2 0 +1 -1 +3 = +4 | Pairs: 14, 16 (2 pairs)
    { label: '⚖️ Polyvalent', stats: { FOR: 14, DEX: 13, CON: 12, INT: 11, SAG: 11, CHA: 11 } },       // +2 +1 +1 0 0 0 = +4 | Pairs: 14, 12 (2 pairs)
  ];

  const applyHpDiceRolls = (d1: number, d2: number, d3: number) => {
    const safe1 = Math.max(1, Math.min(6, d1));
    const safe2 = Math.max(1, Math.min(6, d2));
    const safe3 = Math.max(1, Math.min(6, d3));
    const totalG = (safe1 + 4) + (safe2 + 4) + (safe3 + 4);
    setHpDice([safe1, safe2, safe3]);
    setStartingBourse((prev) => ({ po: totalG, pa: prev.pa || 0, pc: prev.pc || 0 }));
    setBourseMode('dice');
  };

  const handleHpDieChange = (dieIndex: 0 | 1 | 2, rawVal: number) => {
    const next: [number, number, number] = [...hpDice] as [number, number, number];
    next[dieIndex] = Number.isNaN(rawVal) ? 1 : Math.max(1, Math.min(6, rawVal));
    applyHpDiceRolls(next[0], next[1], next[2]);
  };

  const rollHpVirtualDice = () => {
    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    const d3 = Math.floor(Math.random() * 6) + 1;
    applyHpDiceRolls(d1, d2, d3);
  };

  const applyDiceRolls = (d1: number, d2: number, d3: number) => {
    const safe1 = Math.max(1, Math.min(6, d1));
    const safe2 = Math.max(1, Math.min(6, d2));
    const safe3 = Math.max(1, Math.min(6, d3));
    const sum = safe1 + safe2 + safe3;
    const totalPA = sum * 10;
    const po = Math.floor(totalPA / 10);
    const pa = totalPA % 10;
    setPhysicalDice([safe1, safe2, safe3]);
    setStartingBourse({ po, pa, pc: 0 });
    setDiceRollInfo({ rolls: [safe1, safe2, safe3], totalPA });
    setBourseMode('dice');
  };

  const rollStartingDice = () => {
    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    const d3 = Math.floor(Math.random() * 6) + 1;
    applyDiceRolls(d1, d2, d3);
  };

  const handlePhysicalDieChange = (dieIndex: 0 | 1 | 2, rawVal: number) => {
    const next: [number, number, number] = [...physicalDice] as [number, number, number];
    next[dieIndex] = Number.isNaN(rawVal) ? 1 : Math.max(1, Math.min(6, rawVal));
    applyDiceRolls(next[0], next[1], next[2]);
  };

  const handlePhysicalTotalSumChange = (rawSum: number) => {
    const clampedSum = Number.isNaN(rawSum) ? 3 : Math.max(3, Math.min(18, rawSum));
    // Répartir proprement sur 3d6 (ex: 12 -> 4, 4, 4)
    const base = Math.floor(clampedSum / 3);
    const rem = clampedSum % 3;
    const d1 = base + (rem >= 1 ? 1 : 0);
    const d2 = base + (rem >= 2 ? 1 : 0);
    const d3 = base;
    applyDiceRolls(d1, d2, d3);
  };

  const handleStatChange = (c: CaracName, val: number) => {
    if (val < minStatBase) {
      warning(`Plancher officiel COF : Le score de base minimum est de ${minStatBase} (modificateur -4) avant bonus racial.`);
      return;
    }
    if (val > maxStatBase) {
      warning(`Plafond officiel niveau 1 : Le score de base maximum est de 18 (modificateur +4) avant bonus racial.`);
      return;
    }
    const currentVal = baseStats[c] || 10;
    if (val > currentVal) {
      const currentMod = getMod(currentVal);
      const newMod = getMod(val);
      const modDiff = newMod - currentMod;
      if (modDiff > 0 && modSum + modDiff > maxStatBudget) {
        warning(
          `Barrière de création : Le budget total des modificateurs (+${maxStatBudget} en mode ${
            statMode === 'heroique' ? 'Héroïque' : 'Standard'
          }) est déjà atteint ! Baissez une autre caractéristique pour augmenter celle-ci.`
        );
        return;
      }
    }
    setBaseStats((prev) => ({
      ...prev,
      [c]: val,
    }));
  };

  const toggleCap = (wayKey: string) => {
    if (selectedCaps.includes(wayKey)) {
      setSelectedCaps(selectedCaps.filter((k) => k !== wayKey));
    } else if (selectedCaps.length < 2) {
      setSelectedCaps([...selectedCaps, wayKey]);
    }
  };

  const handleNext = () => {
    // Step 2: Caractéristiques (Barrières strictes)
    if (step === 2) {
      if (!isModSumValid) {
        warning(
          `Barrière de création : la somme des modificateurs doit être exactement +${maxStatBudget} (actuellement ${
            modSum >= 0 ? '+' + modSum : modSum
          } en mode ${statMode === 'heroique' ? 'Héroïque' : 'Standard'}).`
        );
        return;
      }
      if (!isPairsCountValid) {
        warning(
          `Règle des scores pairs/impairs non respectée : ${pairsCount} caractéristiques paires (maximum 2 scores pairs et au moins 4 impairs).`
        );
        return;
      }
      for (const c of CARAC_LIST) {
        if ((baseStats[c] || 10) > maxStatBase) {
          warning(`Barrière de création : Au niveau 1, aucune caractéristique de base ne peut dépasser ${maxStatBase} avant bonus racial.`);
          return;
        }
      }
    }
    // Step 3: Capacités de départ
    if (step === 3 && selectedCaps.length < 2) {
      setConfirmFewCapsOpen(true);
      return;
    }
    // Step 5: Identité & Mensurations
    if (step === 5 && !name.trim()) {
      warning('Veuillez donner un nom à votre héros.');
      return;
    }
    // Step 6: Finalize
    if (step === 6) {
      finalizeCreation();
      return;
    }
    setStep((s) => s + 1);
  };

  const handlePrev = () => {
    setStep((s) => Math.max(0, s - 1));
  };

  const finalizeCreation = () => {
    const modCon = getMod(baseStats.CON + (raceBonus.CON || 0));
    const hpInit = currentProfil.dv + modCon;

    const pkg = getStartingPackageForProfil(profilId, gameSystem);
    const resolvedHouse: HogwartsHouseId =
      raceId === 'gryffondor' || raceId === 'serpentard' || raceId === 'serdaigle' || raceId === 'poufsouffle'
        ? raceId
        : 'exterieur';
    const wizardingPayload: WizardingData | undefined = isHp
      ? {
          house: resolvedHouse,
          bloodStatus,
          cursusStatus,
          professionTitle: professionTitle.trim() || currentProfil.n,
          wand: {
            wood: wandWood,
            core: wandCore,
            lengthCm: wandLengthCm,
            flexibility: wandFlexibility,
          },
          patronus: {
            form: patronusForm,
            mastery: patronusMastery,
          },
          quidditch: {
            role: quidditchRole,
            broom: quidditchBroom,
          },
          exams: [],
        }
      : undefined;

    const baseArmes = pkg.armes ? pkg.armes.map((a) => ({ ...a })) : [];
    if (isHp && baseArmes.length > 0 && baseArmes[0].n.toLowerCase().includes('baguette')) {
      baseArmes[0] = {
        ...baseArmes[0],
        n: `Baguette en ${wandWood} & ${wandCore} (${wandLengthCm} cm)`,
        props: `${wandFlexibility} · ${baseArmes[0].props || 'Focus magique personnel'}`,
      };
    }

    const initialPm = isHp
      ? Math.max(
          7,
          7 +
            (currentProfil.mag
              ? Math.max(0, getMod(baseStats[currentProfil.mag] + (raceBonus[currentProfil.mag] || 0))) * 2
              : 0) +
            (liveWizBonuses?.bonusPm || 0)
        )
      : currentProfil.mag
      ? Math.max(2, 2 + getMod(baseStats[currentProfil.mag] + (raceBonus[currentProfil.mag] || 0)))
      : 0;

    const initialHp = Math.max(1, hpInit + (liveWizBonuses?.bonusPv || 0));

    const newChar: Character = {
      version: '1.0',
      system: gameSystem,
      id: 'pj_' + Date.now(),
      name: name.trim() || (isHp ? 'Sorcier sans nom' : 'Aventurier sans nom'),
      player: player.trim(),
      age: age.trim() || undefined,
      taille: taille.trim() || undefined,
      poids: poids.trim() || undefined,
      race: raceId,
      rcOption,
      profil: profilId,
      level: 1,
      base: { ...baseStats },
      rb: { ...raceBonus },
      hpBase: hpInit,
      hpMaxAuto: hpInit,
      hpMaxManual: null,
      hp: initialHp,
      pmMaxManual: null,
      pm: initialPm,
      ptsCap: 0,
      caps: selectedCaps.map((k) => ({ wayKey: k, rank: 1 })),
      armes: baseArmes,
      arm: pkg.arm || '',
      bou: pkg.bou || '',
      inventaire: pkg.inventaire ? [...pkg.inventaire] : [],
      customSorts: [],
      bonus: { pv: 0, def: 0, init: 0 },
      bourse: {
        po: startingBourse.po || 0,
        pa: startingBourse.pa || 0,
        pc: startingBourse.pc || 0,
      },
      persoTraits: `${currentRace.traits} Vocation : ${currentProfil.traits}`,
      portrait: portrait || undefined,
      ...(wizardingPayload ? { wizarding: wizardingPayload } : {}),
    };

    onCharacterCreated(newChar);
    onClose();
  };

  const modalShellClass = 'bg-[var(--co-panel)] border-[var(--co-accent)] text-[var(--co-text)]';
  const modalHeaderClass = 'border-[var(--co-border)] bg-gradient-to-r from-[var(--co-grad-from)] to-[var(--co-panel)]';
  const modalTitleClass = 'text-[var(--co-accent-bright)]';
  const modalProgressClass = 'from-[var(--co-accent)] to-[var(--co-accent-bright)]';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xs p-3 animate-fadeIn">
      <div className={`${modalShellClass} border rounded-xl w-full max-w-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden`}>
        {/* Header */}
        <div className={`px-5 py-3.5 border-b flex items-center justify-between ${modalHeaderClass}`}>
          <div>
            <h3 className={`font-serif-co text-lg font-bold ${modalTitleClass}`}>
              Création de Personnage · Étape {step + 1}/7 : {WIZARD_STEPS[step]}
            </h3>
            <p className="text-xs text-[var(--co-muted)]">
              {isHp
                ? 'Monde des Sorciers · Poudlard, Ministère & Animaux Fantastiques'
                : isCoc
                ? 'Règles officielles Chroniques Oubliées Contemporain'
                : 'Règles officielles Chroniques Oubliées Fantasy'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded text-[var(--co-muted)] hover:text-[var(--co-text)] hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 bg-[var(--co-bg)]">
          <div
            className={`h-full bg-gradient-to-r ${modalProgressClass} transition-all duration-300`}
            style={{ width: `${((step + 1) / 7) * 100}%` }}
          />
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {/* STEP 0: Race / Origine / Maison */}
          {step === 0 && (
            <div className="space-y-3">
              <p className="text-xs text-[var(--co-muted)]">
                {isHp
                  ? 'Choisissez votre Maison de Poudlard ou école étrangère, ainsi que votre ascendance sorcière. Vous pouvez aussi consulter le Choixpeau Magique.'
                  : isCoc
                  ? 'Choisissez l’origine sociale et le milieu de votre personnage contemporain. Ses bonus de caractéristiques et capacités d’origine s’appliqueront dès la création.'
                  : 'Choisissez l’ascendance de votre héros. Les modificateurs raciaux s’appliqueront à vos caractéristiques et influenceront sa morphologie.'}
              </p>

              {isHp && (
                <div className="p-3.5 rounded-xl bg-[var(--co-sub)] border border-[var(--co-accent)]/50 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <b className="text-xs text-[var(--co-accent-bright)] flex items-center gap-1.5">
                        🎩 Le Choixpeau Magique &amp; Statut de Sang
                      </b>
                      <p className="text-[11px] text-[var(--co-text-soft)]">
                        Répondez à 3 questions pour être réparti ou sélectionnez librement votre maison ci-dessous.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setChoixpeauOpen((v) => !v)}
                      className="px-3 py-1.5 rounded-lg bg-[var(--co-accent)] hover:brightness-110 text-[var(--co-accent-fg)] text-xs font-bold cursor-pointer shadow-sm"
                    >
                      {choixpeauOpen ? 'Fermer le Choixpeau' : '🎩 Passer le test du Choixpeau'}
                    </button>
                  </div>

                  {choixpeauOpen && (
                    <div className="p-3 rounded-lg bg-[var(--co-inset)] border border-[var(--co-border)] space-y-3">
                      {HP_CHOIXPEAU_QUESTIONS.map((q, qIdx) => (
                        <div key={q.id} className="space-y-1.5">
                          <div className="text-xs font-semibold text-[var(--co-accent-bright)]">
                            {qIdx + 1}. {q.question}
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {q.options.map((opt) => {
                              const picked = choixpeauAnswers[q.id] === opt.house;
                              return (
                                <button
                                  key={opt.label}
                                  type="button"
                                  onClick={() =>
                                    setChoixpeauAnswers((prev) => ({ ...prev, [q.id]: opt.house }))
                                  }
                                  className={`p-2 rounded-lg border text-left text-[11px] transition-all cursor-pointer ${
                                    picked
                                      ? 'bg-[var(--co-accent-bg)] border-[var(--co-accent)] text-[var(--co-accent-bright)] font-semibold'
                                      : 'bg-[var(--co-sub)] border-[var(--co-border)] text-[var(--co-text-soft)] hover:border-[var(--co-accent)]'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={handleApplyChoixpeau}
                          className="px-4 py-1.5 rounded-lg bg-[var(--co-accent)] text-[var(--co-accent-fg)] text-xs font-bold cursor-pointer"
                        >
                          ✨ Révéler ma Maison
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[var(--co-border)]">
                    <span className="text-[11px] font-bold text-[var(--co-accent)] uppercase">Ascendance :</span>
                    {(['Sang-Pur', 'Sang-Mêlé', 'Né-Moldu', 'Inconnu'] as const).map((bs) => (
                      <button
                        key={bs}
                        type="button"
                        onClick={() => setBloodStatus(bs)}
                        className={`px-2.5 py-1 rounded text-[11px] font-bold border transition-all cursor-pointer ${
                          bloodStatus === bs
                            ? 'bg-[var(--co-accent)] border-[var(--co-accent-bright)] text-[var(--co-accent-fg)]'
                            : 'bg-[var(--co-inset)] border-[var(--co-border)] text-[var(--co-text-soft)] hover:border-[var(--co-accent)]'
                        }`}
                      >
                        {bs}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {db.races.map((race) => {
                  const isSelected = race.id === raceId;
                  return (
                    <div
                      key={race.id}
                      onClick={() => handlePickRace(race.id)}
                      className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-[var(--co-elev)] border-[var(--co-accent)] shadow-md'
                          : 'bg-[var(--co-sub)] border-[var(--co-border)] hover:border-[var(--co-border-strong)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDetailItem({ type: 'race', data: race });
                          }}
                          className="flex items-center gap-1.5 text-left group cursor-pointer"
                          title="Cliquer pour afficher la fiche officielle complète"
                        >
                          <b className="font-serif-co text-base text-[var(--co-accent-bright)] flex items-center gap-1.5 underline-offset-2 hover:underline">
                            {race.n}
                            <Info className="w-4 h-4 text-[var(--co-accent)] opacity-75 group-hover:opacity-100 shrink-0" />
                          </b>
                        </button>
                        <span className="text-[11px] font-mono font-bold text-[#6fa85b] bg-[#122410] px-2 py-0.5 rounded border border-[#274721] shrink-0">
                          {Object.entries(race.b || {}).map(([k, v]) => `${(v || 0) > 0 ? '+' : ''}${v} ${k}`).join(' · ') || 'Équilibré'}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--co-muted)] mb-2">{race.d}</p>
                      <div className="text-xs text-[var(--co-text)] space-y-1">
                        {race.cap.map((c, i) => (
                          <div key={i} className="text-[11px]">
                            <span className="text-[var(--co-accent)] font-bold">• {c.n} :</span> {c.t}
                          </div>
                        ))}
                      </div>

                      {/* Racial Options */}
                      {isSelected && race.opts && (
                        <div className="mt-3 pt-2 border-t border-[var(--co-border)] space-y-1.5">
                          <span className="text-[10px] font-bold text-[var(--co-accent-bright)] uppercase tracking-wider block">
                            Choix d&apos;héritage :
                          </span>
                          {race.opts.map((opt, oIdx) => (
                            <div
                              key={oIdx}
                              onClick={(e) => {
                                e.stopPropagation();
                                setRcOption(oIdx);
                              }}
                              className={`p-2 rounded text-xs border ${
                                rcOption === oIdx
                                  ? 'bg-[var(--co-accent-bg)] border-[var(--co-accent)] text-[var(--co-accent-bright)]'
                                  : 'bg-[var(--co-inset)] border-[var(--co-border)] text-[var(--co-muted)]'
                              }`}
                            >
                              <b>{opt.n} :</b> {opt.t}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 1: Profil & Armures autorisées */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="p-3 bg-[var(--co-sub)] border border-[var(--co-accent)]/50 rounded-xl flex items-start gap-3">
                <Shield className="w-5 h-5 text-[var(--co-accent-bright)] shrink-0 mt-0.5" />
                <div className="text-xs text-[var(--co-text-soft)]">
                  <b className="text-[var(--co-accent-bright)] block mb-0.5">
                    {isHp
                      ? 'Scolarité à Poudlard & Carrières du Monde des Sorciers :'
                      : isCoc
                      ? 'Protections et discrétion selon le profil :'
                      : 'Règle des armures selon la classe et la race :'}
                  </b>
                  {isHp
                    ? 'Choisissez un cursus d’élève à Poudlard (1re à 7e année) ou un métier adulte (Auror, Médicomage, Magizoologiste, Langue-de-Plomb, Briseur de sorts, MACUSA, etc.).'
                    : isCoc
                    ? 'En milieu contemporain, chaque profil indique les protections balistiques ou tenues adaptées pour ne pas gêner ses actions ni éveiller les soupçons.'
                    : 'Chaque profil possède un entraînement martial précis dictant les types d’armures et de boucliers qu’il peut porter sans entrave. Les armures autorisées sont récapitulées ci-dessous pour chaque profil.'}
                </div>
              </div>

              {isHp && (
                <div className="p-3 rounded-xl bg-[var(--co-sub)] border border-[var(--co-accent)]/50 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="text-[10px] font-bold uppercase text-[var(--co-accent)] block mb-1">
                      Année d’étude ou Statut
                    </label>
                    <select
                      value={cursusStatus}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCursusStatus(val);
                        setAge(generateWizardingAge(val));
                      }}
                      className="w-full px-2.5 py-1.5 bg-[var(--co-inset)] border border-[var(--co-border)] rounded-lg text-[var(--co-accent-bright)] font-semibold outline-none"
                    >
                      {HP_CURSUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-[var(--co-accent)] block mb-1">
                      Titre / Spécialité (Optionnel)
                    </label>
                    <input
                      type="text"
                      value={professionTitle}
                      onChange={(e) => setProfessionTitle(e.target.value)}
                      placeholder="Ex: Préfet, Stagiaire Auror, Chercheur MACUSA..."
                      className="w-full px-2.5 py-1.5 bg-[var(--co-inset)] border border-[var(--co-border)] rounded-lg text-[var(--co-text)] outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {db.profils.map((prof) => {
                  const isSelected = prof.id === profilId;
                  const armorRule = getArmorRestrictionForProfil(prof.id, gameSystem);
                  return (
                    <div
                      key={prof.id}
                      onClick={() => handlePickProfil(prof.id)}
                      className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-[var(--co-elev)] border-[var(--co-accent)] shadow-md'
                          : 'bg-[var(--co-sub)] border-[var(--co-border)] hover:border-[var(--co-border-strong)]'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDetailItem({ type: 'profil', data: prof });
                          }}
                          className="flex items-center gap-1.5 text-left group cursor-pointer"
                          title="Cliquer pour afficher la fiche complète (voies, caractéristiques, équipement)"
                        >
                          <b className="font-serif-co text-base text-[var(--co-accent-bright)] flex items-center gap-1.5 underline-offset-2 hover:underline">
                            {prof.n}
                            <Info className="w-4 h-4 text-[var(--co-accent)] opacity-75 group-hover:opacity-100" />
                          </b>
                        </button>
                        <span className="text-xs font-mono font-bold text-[#e06666] bg-[#291212] px-2 py-0.5 rounded border border-[#4d1f1f]">
                          d{prof.dv} PV
                        </span>
                      </div>
                      <p className="text-xs text-[var(--co-muted)] mb-2">{prof.traits}</p>

                      {/* Armor Badge Encart */}
                      <div className="p-2 rounded bg-[var(--co-inset)] border border-[var(--co-border)] text-[11px] space-y-1 mb-2">
                        <div className="flex items-center gap-1.5 text-[var(--co-accent-bright)] font-bold">
                          <Shield className="w-3.5 h-3.5 text-[var(--co-accent)]" />
                          <span>Armure autorisée :</span>
                        </div>
                        <p className="text-[var(--co-text)] font-medium pl-5">
                          {armorRule ? armorRule.allowedArmors : prof.ar}
                        </p>
                        <p className="text-[var(--co-muted)] pl-5">
                          Bouclier : <span className="text-[var(--co-text-soft)] font-semibold">{armorRule ? armorRule.allowedShields : 'Selon profil'}</span>
                        </p>
                      </div>

                      {isSelected && (
                        <div className="text-[11px] text-[#6fa85b] font-bold flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> Matériel gratuit de départ pré-chargé à l&apos;étape 5
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {racialArmorNote && (
                <div className="p-3 rounded-lg bg-[var(--co-sub)] border border-[var(--co-border-strong)] text-xs text-[var(--co-accent-bright)]">
                  ⚠️ <b>Spécificité raciale ({currentRace.n}) :</b> {racialArmorNote}
                </div>
              )}
            </div>
          )}

          {/* STEP 2: Caractéristiques */}
          {step === 2 && (
            <div className="space-y-4">
              {/* Mode Toggle & Presets */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-[var(--co-sub)] border border-[var(--co-accent)]/40 rounded-xl text-xs">
                <div>
                  <b className="text-[var(--co-accent-bright)] block font-serif-co text-sm">Mode de répartition des Caractéristiques :</b>
                  <p className="text-[var(--co-muted)] text-[11px]">
                    Mode officiel Standard (+4 max, 2 pairs) ou Héroïque (+6 max) • Échelle complète : <b>3 (-4) à 18 (+4)</b>.
                  </p>
                </div>
                <div className="flex items-center gap-1 bg-[var(--co-deep)] p-1 rounded-lg border border-[var(--co-border)] shrink-0">
                  <button
                    type="button"
                    onClick={() => setStatMode('standard')}
                    className={`px-3 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                      statMode === 'standard'
                        ? 'bg-[var(--co-accent)] text-[var(--co-accent-fg)] shadow-xs'
                        : 'text-[var(--co-muted)] hover:text-[var(--co-text)]'
                    }`}
                  >
                    Standard (+4)
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatMode('heroique')}
                    className={`px-3 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                      statMode === 'heroique'
                        ? 'bg-[var(--co-accent)] text-[var(--co-accent-fg)] shadow-xs'
                        : 'text-[var(--co-muted)] hover:text-[var(--co-text)]'
                    }`}
                  >
                    Héroïque (+6)
                  </button>
                </div>
              </div>

              {/* Quick Presets Bar */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-[var(--co-muted)] uppercase tracking-wider block">
                  ⚡ Archétypes équilibrés officiels (Conformes 100% aux 2 règles) :
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {STAT_PRESETS.map((p, pIdx) => (
                    <button
                      key={pIdx}
                      type="button"
                      onClick={() => setBaseStats({ ...p.stats })}
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] hover:border-[var(--co-accent)] text-[11px] font-semibold text-[var(--co-text)] text-left transition-colors cursor-pointer flex items-center justify-between"
                    >
                      <span>{p.label}</span>
                      <span className="text-[10px] text-[var(--co-muted)] font-mono">OK</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Strict Dual-Rule Verification Banner */}
              <div className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                canProceedStep2
                  ? 'bg-[#122410] border-[#276e43] text-[#86efac]'
                  : 'bg-[#2b1414] border-[#8a3328] text-[#ffb0a3]'
              }`}>
                <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                  <span className="flex items-center gap-1.5">
                    {canProceedStep2 ? '✅ Barrières de création respectées' : '⚠️ Barrière de création active'}
                  </span>
                  <div className="flex items-center gap-3 text-xs font-mono">
                    <span className={isModSumValid ? 'text-[#86efac]' : 'text-[#ff6b6b]'}>
                      Somme des modificateurs : <b>{modSum > 0 ? `+${modSum}` : modSum} / +{maxStatBudget}</b>
                    </span>
                    <span>•</span>
                    <span className={isPairsCountValid ? 'text-[#86efac]' : 'text-[#ff6b6b]'}>
                      Scores pairs : <b>{pairsCount} / 2 max</b> ({impairsCount} impairs)
                    </span>
                  </div>
                </div>
                {!canProceedStep2 && (
                  <p className="text-[11px] text-[#ffc5be] leading-relaxed">
                    {!isModSumValid && (
                      <span>• La somme de vos modificateurs doit être exactement de +{maxStatBudget} (actuellement {modSum > 0 ? '+' + modSum : modSum}). </span>
                    )}
                    {!isPairsCountValid && (
                      <span>• Règle officielle : vous avez {pairsCount} caractéristiques paires (maximum autorisé : 2 pairs et 4 impairs pour éviter l&apos;optimisation excessive).</span>
                    )}
                  </p>
                )}
              </div>

              {/* Stat Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {CARAC_LIST.map((c) => {
                  const val = baseStats[c] || 10;
                  const mod = getMod(val);
                  const rMod = raceBonus[c] || 0;
                  const total = val + rMod;
                  const totalMod = getMod(total);
                  const isEven = val % 2 === 0;

                  const canIncrease = val < maxStatBase && (modSum < maxStatBudget || getMod(val + 1) === mod);
                  const canDecrease = val > minStatBase;

                  return (
                    <div
                      key={c}
                      className={`p-3.5 bg-[var(--co-sub)] border rounded-xl flex flex-col items-center gap-2 transition-all ${
                        isEven ? 'border-[var(--co-border-strong)]' : 'border-[var(--co-border)]'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full px-1">
                        <span className="font-serif-co font-bold text-sm text-[var(--co-accent-bright)]">{c}</span>
                        <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono font-bold ${
                          isEven ? 'bg-[var(--co-accent-bg)] text-[var(--co-accent-bright)]' : 'bg-[var(--co-inset)] text-[var(--co-muted)]'
                        }`}>
                          {isEven ? 'Pair' : 'Impair'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={!canDecrease}
                          onClick={() => handleStatChange(c, val - 1)}
                          className={`w-7 h-7 rounded font-bold flex items-center justify-center border transition-all ${
                            canDecrease
                              ? 'bg-[var(--co-elev)] hover:brightness-110 text-[var(--co-text)] border-[var(--co-border)] cursor-pointer'
                              : 'bg-[var(--co-inset)] text-[var(--co-dim)] border-[var(--co-border-subtle)] cursor-not-allowed opacity-50'
                          }`}
                        >
                          -
                        </button>
                        <span className="font-mono text-xl font-bold text-[var(--co-text)] w-8 text-center">
                          {val}
                        </span>
                        <button
                          type="button"
                          disabled={!canIncrease}
                          onClick={() => handleStatChange(c, val + 1)}
                          className={`w-7 h-7 rounded font-bold flex items-center justify-center border transition-all ${
                            canIncrease
                              ? 'bg-[var(--co-elev)] hover:brightness-110 text-[var(--co-text)] border-[var(--co-border)] cursor-pointer'
                              : 'bg-[var(--co-inset)] text-[var(--co-dim)] border-[var(--co-border-subtle)] cursor-not-allowed opacity-50'
                          }`}
                        >
                          +
                        </button>
                      </div>
                      <div className="text-[11px] text-[var(--co-muted)] text-center">
                        Base: {mod >= 0 ? `+${mod}` : mod}
                        {rMod !== 0 && (
                          <span className="text-[#6fa85b] font-bold ml-1">
                            ({rMod > 0 ? `+${rMod}` : rMod} {isHp ? 'maison' : isCoc ? 'origine' : 'race'})
                          </span>
                        )}
                        <div className="text-xs font-bold text-[var(--co-accent-bright)] mt-0.5">
                          Total : {total} ({totalMod >= 0 ? `+${totalMod}` : totalMod})
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 3: Capacités de départ */}
          {step === 3 && (
            <div className="space-y-3">
              <p className="text-xs text-[var(--co-muted)]">
                Au niveau 1, vous choisissez <b>2 capacités de rang 1</b> parmi les 5 voies de votre profil ({currentProfil.n}) et votre voie exclusive ({currentRace.n}).
              </p>
              <div className="space-y-2">
                {availableWays.map(([key, way]) => {
                  const isChecked = selectedCaps.includes(key);
                  const isOriginWay = key.startsWith('race:');
                  const firstRank = way.r[0];
                  if (!firstRank) return null;
                  return (
                    <div
                      key={key}
                      onClick={() => toggleCap(key)}
                      className={`p-3 rounded-xl border cursor-pointer transition-all ${
                        isChecked
                          ? 'bg-[var(--co-elev)] border-[var(--co-accent)] shadow-xs'
                          : 'bg-[var(--co-sub)] border-[var(--co-border)] hover:border-[var(--co-border-strong)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {}}
                            className="w-4 h-4 accent-[var(--co-accent)] rounded cursor-pointer"
                          />
                          <b className="text-sm font-serif-co text-[var(--co-accent-bright)]">
                            {firstRank.n}
                          </b>
                          <span className="text-[10px] text-[var(--co-muted)] uppercase tracking-wider">
                            ({way.nom})
                          </span>
                          {isOriginWay && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-[var(--co-accent-bg)] border border-[var(--co-accent)]/50 text-[var(--co-accent-bright)] font-bold uppercase">
                              Exclusive {currentRace.n}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-[var(--co-accent-bg)] text-[var(--co-accent-bright)] font-bold shrink-0">
                          Rang 1
                        </span>
                      </div>
                      <p className="text-xs text-[var(--co-text-soft)] pl-6 leading-relaxed">
                        {firstRank.t}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 4: Équipement gratuit de départ */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="p-3 bg-[var(--co-sub)] border border-[var(--co-accent)]/60 rounded-xl space-y-1">
                <div className="flex items-center justify-between">
                  <h4 className="font-serif-co text-sm font-bold text-[var(--co-accent-bright)] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[var(--co-accent)]" />
                    Dotation de départ gratuite officielle pour {currentProfil.n} :
                  </h4>
                  <span className="text-[10px] uppercase font-bold text-[#6fa85b] bg-[#122410] px-2 py-0.5 rounded border border-[#274721]">
                    100% Gratuit
                  </span>
                </div>
                <p className="text-xs text-[var(--co-muted)]">
                  Conformément aux règles de Chroniques Oubliées, ce paquetage complet vous est offert dès la création pour être immédiatement opérationnel en jeu.
                </p>
              </div>

              {/* Armes gratuites */}
              <div className="p-3.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-xl space-y-2">
                <b className="text-xs font-bold uppercase tracking-wider text-[var(--co-accent-bright)] block">
                  ⚔️ Armes de départ incluses :
                </b>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {startingPackage.armes.map((w, idx) => (
                    <div key={idx} className="p-2 rounded bg-[var(--co-inset)] border border-[var(--co-border)] text-xs">
                      <div className="flex items-center justify-between font-bold text-[var(--co-text)]">
                        <span>{w.n}</span>
                        <span className="text-[#e06666] font-mono">{w.dm}</span>
                      </div>
                      <div className="text-[10px] text-[var(--co-muted)] flex items-center justify-between mt-1">
                        <span>{w.t}</span>
                        <span>Crit : {w.crit}</span>
                      </div>
                      {w.props && <div className="text-[10px] text-[var(--co-accent)] italic mt-0.5">{w.props}</div>}
                    </div>
                  ))}
                </div>
              </div>

              {/* Armure et bouclier de départ */}
              <div className="p-3.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-xl space-y-2">
                <b className="text-xs font-bold uppercase tracking-wider text-[var(--co-accent-bright)] block">
                  🛡️ Protection & Armure de départ :
                </b>
                <div className="text-xs text-[var(--co-text)] space-y-1">
                  <div>
                    <span className="text-[var(--co-muted)]">Armure :</span>{' '}
                    <b className="text-[var(--co-accent-bright)]">{startingPackage.arm || 'Aucune armure (Robe de tissu)'}</b>
                  </div>
                  <div>
                    <span className="text-[var(--co-muted)]">Bouclier :</span>{' '}
                    <b className="text-[var(--co-accent-bright)]">{startingPackage.bou || 'Aucun bouclier'}</b>
                  </div>
                </div>
              </div>

              {/* Inventaire & Sacoche de départ */}
              <div className="p-3.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-xl space-y-2">
                <b className="text-xs font-bold uppercase tracking-wider text-[var(--co-accent-bright)] block">
                  🎒 Inventaire & Vivres de départ :
                </b>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                  {startingPackage.inventaire.map((item, idx) => (
                    <div key={idx} className="p-1.5 rounded bg-[var(--co-inset)] border border-[var(--co-border)] flex items-center justify-between">
                      <span className="text-[var(--co-text-soft)]">• {item.n} {item.q > 1 ? `(x${item.q})` : ''}</span>
                      <span className="text-[10px] text-[var(--co-muted)]">{item.desc || item.note || ''}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Atelier Ollivander, Patronus & Balai (Monde des Sorciers) */}
              {isHp && (
                <div className="p-4 bg-gradient-to-r from-[var(--co-grad-from)] to-[var(--co-inset)] border-2 border-[var(--co-accent)]/60 rounded-xl space-y-4 shadow-xl">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--co-border)] pb-2.5">
                    <div>
                      <h4 className="font-serif-co text-sm font-bold text-[var(--co-accent-bright)] flex items-center gap-2">
                        🪄 Baguette sur mesure (Ollivander), Patronus &amp; Quidditch
                      </h4>
                      <p className="text-[11px] text-[var(--co-text-soft)]">
                        Chaque bois, cœur, longueur, souplesse et Patronus confère des bonus réels sur votre fiche (Att. Mag, DM, PM, DEF, Init).
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleRandomOllivanderWand}
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--co-accent)] hover:brightness-110 text-[var(--co-accent-fg)] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" /> Tirage Ollivander
                      </button>
                      <button
                        type="button"
                        onClick={handleRandomPatronus}
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--co-elev)] hover:brightness-110 text-[var(--co-accent-bright)] text-[11px] font-bold flex items-center gap-1 cursor-pointer border border-[var(--co-accent)]/50"
                      >
                        ✨ Patronus
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 text-xs">
                    <div>
                      <label className="text-[10px] font-bold uppercase text-[var(--co-accent)] block mb-1">Bois de baguette</label>
                      <select
                        value={wandWood}
                        onChange={(e) => setWandWood(e.target.value)}
                        className="w-full px-2 py-1.5 bg-[var(--co-inset)] border border-[var(--co-border)] rounded-lg text-[var(--co-text)] outline-none"
                      >
                        {HP_WAND_WOODS.map((w) => (
                          <option key={w} value={w}>{w}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-[var(--co-accent)] block mb-1">Cœur magique</label>
                      <select
                        value={wandCore}
                        onChange={(e) => setWandCore(e.target.value)}
                        className="w-full px-2 py-1.5 bg-[var(--co-inset)] border border-[var(--co-border)] rounded-lg text-[var(--co-text)] outline-none"
                      >
                        {HP_WAND_CORES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-[var(--co-accent)] block mb-1">Longueur (cm)</label>
                      <input
                        type="number"
                        min={20}
                        max={40}
                        value={wandLengthCm}
                        onChange={(e) => setWandLengthCm(Math.max(20, Math.min(40, parseInt(e.target.value, 10) || 28)))}
                        className="w-full px-2 py-1.5 bg-[var(--co-inset)] border border-[var(--co-border)] rounded-lg text-[var(--co-text)] font-mono outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-[var(--co-accent)] block mb-1">Souplesse</label>
                      <select
                        value={wandFlexibility}
                        onChange={(e) => setWandFlexibility(e.target.value)}
                        className="w-full px-2 py-1.5 bg-[var(--co-inset)] border border-[var(--co-border)] rounded-lg text-[var(--co-text)] outline-none"
                      >
                        {HP_WAND_FLEXIBILITIES.map((f) => (
                          <option key={f} value={f}>{f}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 text-xs pt-2 border-t border-[var(--co-border)]">
                    <div>
                      <label className="text-[10px] font-bold uppercase text-[#93c5fd] block mb-1">Forme du Patronus</label>
                      <select
                        value={patronusForm}
                        onChange={(e) => setPatronusForm(e.target.value)}
                        className="w-full px-2 py-1.5 bg-[var(--co-inset)] border border-[var(--co-border)] rounded-lg text-[#e0f2fe] outline-none"
                      >
                        {HP_PATRONUS_FORMS.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-[#93c5fd] block mb-1">Maîtrise Patronus</label>
                      <select
                        value={patronusMastery}
                        onChange={(e) => setPatronusMastery(e.target.value as 'Inconnu' | 'Brume' | 'Corporel')}
                        className="w-full px-2 py-1.5 bg-[var(--co-inset)] border border-[var(--co-border)] rounded-lg text-[#e0f2fe] outline-none"
                      >
                        <option value="Inconnu">Inconnu</option>
                        <option value="Brume">Brume argentée</option>
                        <option value="Corporel">Corporel complet</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-[var(--co-accent-bright)] block mb-1">Poste Quidditch</label>
                      <select
                        value={quidditchRole}
                        onChange={(e) => setQuidditchRole(e.target.value)}
                        className="w-full px-2 py-1.5 bg-[var(--co-inset)] border border-[var(--co-border)] rounded-lg text-[var(--co-text)] outline-none"
                      >
                        {HP_QUIDDITCH_ROLES.map((r) => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-[var(--co-accent-bright)] block mb-1">Balai volant</label>
                      <select
                        value={quidditchBroom}
                        onChange={(e) => setQuidditchBroom(e.target.value)}
                        className="w-full px-2 py-1.5 bg-[var(--co-inset)] border border-[var(--co-border)] rounded-lg text-[var(--co-text)] outline-none"
                      >
                        {HP_BROOMS.map((b) => (
                          <option key={b} value={b}>{b}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Live mechanical preview of Wand & Patronus bonuses */}
                  {liveWizBonuses && (
                    <div className="p-3 rounded-lg bg-[var(--co-deep)] border border-[var(--co-accent)]/50 space-y-1.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <b className="text-[11px] uppercase tracking-wider text-[var(--co-accent-bright)]">
                          ✨ Effets réels appliqués à votre fiche :
                        </b>
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-bold">
                          {liveWizBonuses.bonusAttMag > 0 && <span className="px-2 py-0.5 rounded bg-[var(--co-accent-bg)] text-[var(--co-accent-bright)]">+{liveWizBonuses.bonusAttMag} Att. Mag</span>}
                          {liveWizBonuses.bonusDmgSort > 0 && <span className="px-2 py-0.5 rounded bg-[var(--co-accent-bg)] text-[var(--co-accent-bright)]">+{liveWizBonuses.bonusDmgSort} DM Sorts</span>}
                          {liveWizBonuses.bonusPm > 0 && <span className="px-2 py-0.5 rounded bg-[#142338] text-[#8dbbff]">+{liveWizBonuses.bonusPm} PM max</span>}
                          {liveWizBonuses.bonusDef > 0 && <span className="px-2 py-0.5 rounded bg-[#122410] text-[#86efac]">+{liveWizBonuses.bonusDef} DEF</span>}
                          {liveWizBonuses.bonusPv > 0 && <span className="px-2 py-0.5 rounded bg-[#291212] text-[#fca5a5]">+{liveWizBonuses.bonusPv} PV</span>}
                          {liveWizBonuses.bonusInit > 0 && <span className="px-2 py-0.5 rounded bg-[var(--co-sub)] text-[var(--co-text)]">+{liveWizBonuses.bonusInit} Init</span>}
                          {liveWizBonuses.bonusSaveMental > 0 && <span className="px-2 py-0.5 rounded bg-[var(--co-sub)] text-[#c4b5fd]">+{liveWizBonuses.bonusSaveMental} Rés. Mentale</span>}
                          {liveWizBonuses.bonusSoins > 0 && <span className="px-2 py-0.5 rounded bg-[#122410] text-[#86efac]">+{liveWizBonuses.bonusSoins} Soins</span>}
                        </div>
                      </div>
                      <ul className="text-[11px] text-[var(--co-text-soft)] space-y-0.5 pl-3 list-disc">
                        {liveWizBonuses.traitsSummary.map((line, idx) => (
                          <li key={idx}>{line}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Bourse & Pécule initial officiel / Budget COC (€) / Gringotts HP */}
              {isHp ? (
                <div className="p-4 bg-gradient-to-r from-[var(--co-grad-from)] to-[var(--co-inset)] border-2 border-[var(--co-accent)]/70 rounded-xl space-y-3.5 shadow-xl">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--co-border)] pb-2.5">
                    <div>
                      <h4 className="font-serif-co text-sm font-bold text-[var(--co-accent-bright)] flex items-center gap-2">
                        <Coins className="w-4 h-4 text-[var(--co-accent)]" />
                        <span>Coffre Gringotts &amp; Bourse de Départ (G / M / N)</span>
                      </h4>
                      <p className="text-[11px] text-[var(--co-text-soft)]">
                        Économie simplifiée Base 10 : <b>1 Gallion (G) = 10 Mornilles (M)</b> · <b>1 Mornille = 10 Noises (N)</b> (1 G = 100 N).
                      </p>
                    </div>
                    <div className="flex items-center gap-2 bg-[var(--co-deep)] px-3 py-1.5 rounded-lg border border-[var(--co-accent)]/50 shrink-0">
                      <span className="text-[10px] text-[var(--co-muted)] uppercase font-bold">Bourse :</span>
                      <span className="text-sm font-mono font-bold text-[#fde68a]">🪙 {formatWizardingBourse(startingBourse)}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {/* Choix 1 (Par défaut) : Saisie réelle de 3 dés sur table -> 3 × (1d6 + 4) Gallions */}
                    <div
                      onClick={() => applyHpDiceRolls(hpDice[0], hpDice[1], hpDice[2])}
                      className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                        bourseMode === 'dice'
                          ? 'bg-[var(--co-elev)] border-[var(--co-accent)] shadow-md'
                          : 'bg-[var(--co-sub)] border-[var(--co-border)] hover:border-[var(--co-accent)]/60'
                      }`}
                    >
                      <div>
                        <b className="text-xs text-[var(--co-accent-bright)] flex items-center gap-1.5 mb-1">
                          <Dice5 className="w-3.5 h-3.5 text-[var(--co-accent)]" />
                          Tirage réel sur table : 3 × (1d6 + 4) Gallions
                        </b>
                        <p className="text-[11px] text-[var(--co-text-soft)] mb-2">
                          Lancez <b>3 dés réels (1d6)</b> sur la table et encodez chaque résultat ci-dessous (donne entre 15 et 30 G).
                        </p>

                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="p-2.5 bg-[var(--co-deep)] rounded-lg border border-[var(--co-border)] space-y-2"
                        >
                          <div className="grid grid-cols-3 gap-2">
                            {([0, 1, 2] as const).map((idx) => (
                              <div key={idx} className="flex flex-col items-center p-1.5 rounded bg-[var(--co-inset)] border border-[var(--co-border)]">
                                <span className="text-[9px] font-bold text-[var(--co-muted)] uppercase mb-1">Dé {idx + 1} (1–6)</span>
                                <input
                                  type="number"
                                  min={1}
                                  max={6}
                                  value={hpDice[idx]}
                                  onFocus={(e) => e.target.select()}
                                  onChange={(e) => handleHpDieChange(idx, parseInt(e.target.value, 10))}
                                  aria-label={`Dé réel Gringotts ${idx + 1}`}
                                  className="w-11 h-8 rounded bg-[var(--co-sub)] border border-[var(--co-accent)]/70 text-[#fde68a] font-bold text-sm text-center font-mono outline-none"
                                />
                                <span className="text-[10px] font-mono text-[#86efac] mt-1 font-bold">
                                  {hpDice[idx]} + 4 = {hpDice[idx] + 4} G
                                </span>
                              </div>
                            ))}
                          </div>
                          <div className="flex items-center justify-between text-[11px] pt-1 border-t border-[var(--co-border)]">
                            <span className="text-[var(--co-muted)]">Total des 3 × (1d6 + 4) :</span>
                            <b className="font-mono text-[#fde68a] text-sm">
                              {(hpDice[0] + 4) + (hpDice[1] + 4) + (hpDice[2] + 4)} Gallions
                            </b>
                          </div>
                        </div>
                      </div>

                      <div className="mt-2.5 pt-2 border-t border-[var(--co-border)] flex items-center justify-between">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            rollHpVirtualDice();
                          }}
                          className="px-2.5 py-1 rounded bg-[var(--co-accent)] text-[var(--co-accent-fg)] text-[11px] font-bold flex items-center gap-1 cursor-pointer hover:brightness-110"
                        >
                          <RefreshCw className="w-3 h-3" /> Dés virtuels (optionnel)
                        </button>
                        {bourseMode === 'dice' && (
                          <span className="text-[#86efac] text-[11px] font-bold flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> Actif
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Choix 2 : Dotation fixe */}
                    <div
                      onClick={() => {
                        setBourseMode('standard');
                        setStartingBourse({ po: 20, pa: 5, pc: 0 });
                      }}
                      className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                        bourseMode === 'standard'
                          ? 'bg-[var(--co-elev)] border-[var(--co-accent)] shadow-md'
                          : 'bg-[var(--co-sub)] border-[var(--co-border)] hover:border-[var(--co-accent)]/60'
                      }`}
                    >
                      <div>
                        <b className="text-xs text-[var(--co-accent-bright)] block mb-1">Dotation Fixe de Rentrée (20 G · 5 M)</b>
                        <p className="text-[11px] text-[var(--co-text-soft)]">
                          Alternative sans tirage de dés pour démarrer à égalité (20 Gallions et 5 Mornilles, soit 2 050 Noises).
                        </p>
                      </div>
                      <div className="mt-3 pt-2 border-t border-[var(--co-border)] flex items-center justify-between text-[11px]">
                        <span className="text-[var(--co-muted)]">Égalité de groupe</span>
                        {bourseMode === 'standard' && (
                          <span className="text-[#86efac] font-bold flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> Actif
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[var(--co-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[11px] text-[var(--co-muted)]">Ajustement manuel des pièces Gringotts (Base 10) :</span>
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1 text-[11px] font-bold text-[#fde68a]">
                        G:
                        <input
                          type="number"
                          min={0}
                          value={startingBourse.po}
                          onChange={(e) => {
                            setBourseMode('custom');
                            setStartingBourse((p) => ({ ...p, po: Math.max(0, parseInt(e.target.value, 10) || 0) }));
                          }}
                          className="w-14 px-1.5 py-0.5 bg-[var(--co-deep)] border border-[var(--co-border)] rounded text-center font-mono text-[#fde68a] outline-none"
                        />
                      </label>
                      <label className="flex items-center gap-1 text-[11px] font-bold text-[#e2e8f0]">
                        M:
                        <input
                          type="number"
                          min={0}
                          max={9}
                          value={startingBourse.pa}
                          onChange={(e) => {
                            setBourseMode('custom');
                            setStartingBourse((p) => ({ ...p, pa: Math.max(0, Math.min(9, parseInt(e.target.value, 10) || 0)) }));
                          }}
                          className="w-14 px-1.5 py-0.5 bg-[var(--co-deep)] border border-[var(--co-border)] rounded text-center font-mono text-[#e2e8f0] outline-none"
                        />
                      </label>
                      <label className="flex items-center gap-1 text-[11px] font-bold text-[#fdba74]">
                        N:
                        <input
                          type="number"
                          min={0}
                          max={9}
                          value={startingBourse.pc}
                          onChange={(e) => {
                            setBourseMode('custom');
                            setStartingBourse((p) => ({ ...p, pc: Math.max(0, Math.min(9, parseInt(e.target.value, 10) || 0)) }));
                          }}
                          className="w-14 px-1.5 py-0.5 bg-[var(--co-deep)] border border-[var(--co-border)] rounded text-center font-mono text-[#fdba74] outline-none"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              ) : isCoc ? (
                <div className="p-4 bg-gradient-to-r from-[var(--co-grad-from)] to-[var(--co-inset)] border-2 border-[var(--co-accent)]/70 rounded-xl space-y-3.5 shadow-xl">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--co-border)] pb-2.5">
                    <div>
                      <h4 className="font-serif-co text-sm font-bold text-[var(--co-accent-bright)] flex items-center gap-2">
                        <Coins className="w-4 h-4 text-[var(--co-accent)]" />
                        <span>Budget &amp; Liquidités de Départ (€)</span>
                      </h4>
                      <p className="text-[11px] text-[var(--co-text-soft)]">
                        {raceId === 'elite'
                          ? 'Origine Milieu Aisé : budget initial doublé (1 300 € standard ou tirage majoré).'
                          : 'Budget liquide disponible en espèces / compte courant dès le début de l’enquête.'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 bg-[var(--co-deep)] px-3 py-1.5 rounded-lg border border-[var(--co-border)] shrink-0">
                      <span className="text-[10px] text-[var(--co-muted)] uppercase font-bold">Budget :</span>
                      <span className="text-base font-mono font-bold text-[var(--co-accent-bright)]">💶 {startingBourse.po} €</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div
                      onClick={() => {
                        const base = raceId === 'elite' ? 1300 : 650;
                        setBourseMode('standard');
                        setStartingBourse({ po: base, pa: 0, pc: 0 });
                      }}
                      className={`p-3 rounded-xl border-2 cursor-pointer transition-all ${
                        bourseMode === 'standard'
                          ? 'bg-[var(--co-elev)] border-[var(--co-accent)] shadow-md'
                          : 'bg-[var(--co-sub)] border-[var(--co-border)] hover:border-[var(--co-accent)]/50'
                      }`}
                    >
                      <b className="text-xs text-[var(--co-accent-bright)] block mb-1">
                        Budget Standard ({raceId === 'elite' ? '1 300 €' : '650 €'})
                      </b>
                      <p className="text-[11px] text-[var(--co-text-soft)]">
                        Dotation équilibrée en liquide pour frais courants, taxis, chambres d’hôtel ou petit matériel.
                      </p>
                    </div>

                    <div
                      onClick={() => {
                        const d1 = Math.floor(Math.random() * 6) + 1;
                        const d2 = Math.floor(Math.random() * 6) + 1;
                        const d3 = Math.floor(Math.random() * 6) + 1;
                        const mult = raceId === 'elite' ? 200 : 100;
                        setPhysicalDice([d1, d2, d3]);
                        setBourseMode('dice');
                        setStartingBourse({ po: (d1 + d2 + d3) * mult, pa: 0, pc: 0 });
                      }}
                      className={`p-3 rounded-xl border-2 cursor-pointer transition-all ${
                        bourseMode === 'dice'
                          ? 'bg-[var(--co-elev)] border-[var(--co-accent)] shadow-md'
                          : 'bg-[var(--co-sub)] border-[var(--co-border)] hover:border-[var(--co-accent)]/50'
                      }`}
                    >
                      <b className="text-xs text-[var(--co-accent-bright)] flex items-center gap-1.5 mb-1">
                        <RefreshCw className="w-3.5 h-3.5 text-[var(--co-accent)]" />
                        Tirage Aléatoire (3d6 × {raceId === 'elite' ? '200 €' : '100 €'})
                      </b>
                      <p className="text-[11px] text-[var(--co-text-soft)]">
                        Cliquez pour tirer entre {raceId === 'elite' ? '600 € et 3 600 €' : '300 € et 1 800 €'}.
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[var(--co-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[11px] text-[var(--co-muted)]">
                      Montant personnalisé convenu avec le MJ :
                    </span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        step="50"
                        value={startingBourse.po}
                        onChange={(e) => {
                          setBourseMode('custom');
                          setStartingBourse({ po: Math.max(0, parseInt(e.target.value, 10) || 0), pa: 0, pc: 0 });
                        }}
                        className="w-24 px-2 py-1 bg-[var(--co-deep)] border border-[var(--co-border)] rounded text-center text-xs font-mono font-bold text-[var(--co-accent-bright)] outline-none"
                      />
                      <span className="text-xs font-bold text-[var(--co-accent-bright)]">€</span>
                    </div>
                  </div>
                </div>
              ) : (
              <div className="p-4 bg-gradient-to-r from-[var(--co-grad-from)] to-[var(--co-inset)] border-2 border-[var(--co-accent)] rounded-xl space-y-3.5 shadow-xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--co-border)] pb-2.5">
                  <div>
                    <h4 className="font-serif-co text-sm font-bold text-[var(--co-accent-bright)] flex items-center gap-2">
                      <Coins className="w-4 h-4 text-[var(--co-accent)]" />
                      <span>Bourse &amp; Pécule de Départ : Choisissez votre Méthode</span>
                    </h4>
                    <p className="text-[11px] text-[var(--co-muted)]">
                      Règle officielle COF (Livre de base p. 147) : Choisissez librement entre les 2 possibilités prévues par les règles.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 bg-[var(--co-deep)] px-3 py-1.5 rounded-lg border border-[var(--co-border)] shrink-0">
                    <span className="text-[10px] text-[var(--co-muted)] uppercase font-bold">Votre Bourse :</span>
                    <span className="text-xs font-mono font-bold text-[#f1c40f]">🟡 {startingBourse.po} PO</span>
                    <span className="text-xs font-mono font-bold text-[#cbd5e1]">⚪ {startingBourse.pa} PA</span>
                    <span className="text-xs font-mono font-bold text-[#f59e0b]">🟤 {startingBourse.pc} PC</span>
                  </div>
                </div>

                {/* Les 2 Possibilités officielles (Dés physiques / virtuels par défaut en premier) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div
                    onClick={() => {
                      if (bourseMode !== 'dice') {
                        applyDiceRolls(physicalDice[0], physicalDice[1], physicalDice[2]);
                      }
                    }}
                    className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                      bourseMode === 'dice'
                        ? 'bg-[var(--co-elev)] border-[var(--co-accent)] shadow-lg'
                        : 'bg-[var(--co-sub)] border-[var(--co-border)] hover:border-[var(--co-border-strong)] opacity-80 hover:opacity-100'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                            bourseMode === 'dice' ? 'border-[var(--co-accent)] bg-[var(--co-accent)]' : 'border-[var(--co-border-strong)]'
                          }`}>
                            {bourseMode === 'dice' && <div className="w-1.5 h-1.5 rounded-full bg-black" />}
                          </div>
                          <b className="text-xs font-bold text-[var(--co-text)] flex items-center gap-1">
                            <Dice5 className="w-3.5 h-3.5 text-[var(--co-accent)]" />
                            Dés Physiques / 3d6 × 10 PA
                          </b>
                        </div>
                        <span className="text-[10px] uppercase font-bold text-[var(--co-accent-bright)] bg-[var(--co-accent-bg)] px-2 py-0.5 rounded border border-[var(--co-border)]">
                          Par défaut
                        </span>
                      </div>

                      <div className="text-2xl font-serif-co font-bold text-[var(--co-accent-bright)] mb-1 flex items-center gap-1.5">
                        <span>{diceRollInfo.rolls.reduce((a, b) => a + b, 0)} PO</span>
                        <span className="text-xs font-mono text-[var(--co-text-soft)] font-normal">
                          ({diceRollInfo.totalPA} PA)
                        </span>
                      </div>

                      <p className="text-xs text-[var(--co-text-soft)] leading-relaxed">
                        Lancez <b>3d6 physiques sur la table</b> et saisissez vos résultats ci-dessous (ou lancez les dés virtuels) :
                      </p>

                      {/* Saisie des 3 dés physiques ou du total */}
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="mt-2.5 p-2.5 bg-[var(--co-deep)] rounded-lg border border-[var(--co-border)] space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-[10px] font-bold uppercase text-[var(--co-muted)]">
                            Vos 3 dés physiques (1 à 6) :
                          </span>
                          <div className="flex items-center gap-1.5">
                            {([0, 1, 2] as const).map((dieIdx) => (
                              <div key={dieIdx} className="flex flex-col items-center">
                                <input
                                  type="number"
                                  min={1}
                                  max={6}
                                  value={physicalDice[dieIdx]}
                                  onFocus={(e) => e.target.select()}
                                  onChange={(e) => handlePhysicalDieChange(dieIdx, parseInt(e.target.value, 10))}
                                  aria-label={`Dé physique ${dieIdx + 1}`}
                                  className="w-10 h-9 rounded-lg bg-[var(--co-elev)] border border-[var(--co-accent)]/70 focus:border-[var(--co-accent-bright)] text-[var(--co-accent-bright)] font-bold text-sm text-center font-mono outline-none shadow-xs"
                                />
                                <span className="text-[9px] text-[var(--co-muted)] mt-0.5">D{dieIdx + 1}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-1.5 border-t border-[var(--co-border-subtle)] text-xs">
                          <span className="text-[11px] text-[var(--co-muted)]">Ou total direct (3 à 18) :</span>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={3}
                              max={18}
                              value={physicalDice[0] + physicalDice[1] + physicalDice[2]}
                              onFocus={(e) => e.target.select()}
                              onChange={(e) => handlePhysicalTotalSumChange(parseInt(e.target.value, 10))}
                              aria-label="Total des 3d6"
                              className="w-12 h-7 rounded bg-[var(--co-sub)] border border-[var(--co-border-strong)] focus:border-[var(--co-accent)] text-[var(--co-text)] font-bold text-xs text-center font-mono outline-none"
                            />
                            <span className="text-[11px] text-[var(--co-accent)] font-mono font-bold">
                              × 10 = {diceRollInfo.totalPA} PA
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 pt-2 border-t border-[var(--co-border)] flex items-center justify-between">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          rollStartingDice();
                        }}
                        className="px-3 py-1 bg-[var(--co-accent)] hover:brightness-110 text-[var(--co-accent-fg)] text-xs font-bold rounded-lg flex items-center gap-1 shadow-xs cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Tirage virtuel 3d6</span>
                      </button>

                      {bourseMode === 'dice' && (
                        <span className="text-[#86efac] text-[11px] font-bold flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> Sélectionné
                        </span>
                      )}
                    </div>
                  </div>

                  {/* POSSIBILITÉ 2 : PÉCULE FIXE DE 10 PO */}
                  <div
                    onClick={() => {
                      setBourseMode('standard');
                      setStartingBourse({ po: 10, pa: 0, pc: 0 });
                    }}
                    className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                      bourseMode === 'standard'
                        ? 'bg-[var(--co-elev)] border-[var(--co-accent)] shadow-lg'
                        : 'bg-[var(--co-sub)] border-[var(--co-border)] hover:border-[var(--co-border-strong)] opacity-80 hover:opacity-100'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                            bourseMode === 'standard' ? 'border-[var(--co-accent)] bg-[var(--co-accent)]' : 'border-[var(--co-border-strong)]'
                          }`}>
                            {bourseMode === 'standard' && <div className="w-1.5 h-1.5 rounded-full bg-black" />}
                          </div>
                          <b className="text-xs font-bold text-[var(--co-text)]">
                            Option Fixe : 10 PO
                          </b>
                        </div>
                        <span className="text-[10px] uppercase font-bold text-[#7eaadb] bg-[#142338] px-2 py-0.5 rounded border border-[#2b4c7a]">
                          Équilibré
                        </span>
                      </div>

                      <div className="text-2xl font-serif-co font-bold text-[var(--co-accent-bright)] mb-1 flex items-center gap-1.5">
                        <span>10 PO</span>
                        <span className="text-xs font-mono text-[var(--co-text-soft)] font-normal">(soit 100 PA)</span>
                      </div>

                      <p className="text-xs text-[var(--co-text-soft)] leading-relaxed">
                        Alternative sans aléa : chaque héros débute avec exactement <b>10 pièces d&apos;or</b> fixes pour garantir une stricte égalité financière au sein du groupe.
                      </p>
                    </div>

                    <div className="mt-3 pt-2 border-t border-[var(--co-border)] flex items-center justify-between text-[11px]">
                      <span className="text-[var(--co-muted)]">Sécurité &amp; Équilibre</span>
                      {bourseMode === 'standard' && (
                        <span className="text-[#86efac] font-bold flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> Sélectionné
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Option alternative : Ajustement personnalisé */}
                <div className="pt-2 border-t border-[var(--co-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[11px] text-[var(--co-muted)]">
                    Accord spécial du MJ ? Ajustez librement les pièces :
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-[#f1c40f] font-bold">PO:</span>
                      <input
                        type="number"
                        min="0"
                        value={startingBourse.po}
                        onChange={(e) => {
                          setBourseMode('custom');
                          setStartingBourse((prev) => ({ ...prev, po: Math.max(0, parseInt(e.target.value) || 0) }));
                        }}
                        className="w-14 px-1.5 py-0.5 bg-[var(--co-deep)] border border-[var(--co-border)] rounded text-center text-xs font-mono font-bold text-[#f3d48d] outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-[#cbd5e1] font-bold">PA:</span>
                      <input
                        type="number"
                        min="0"
                        value={startingBourse.pa}
                        onChange={(e) => {
                          setBourseMode('custom');
                          setStartingBourse((prev) => ({ ...prev, pa: Math.max(0, parseInt(e.target.value) || 0) }));
                        }}
                        className="w-14 px-1.5 py-0.5 bg-[var(--co-deep)] border border-[var(--co-border)] rounded text-center text-xs font-mono font-bold text-[#cbd5e1] outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-[#f59e0b] font-bold">PC:</span>
                      <input
                        type="number"
                        min="0"
                        value={startingBourse.pc}
                        onChange={(e) => {
                          setBourseMode('custom');
                          setStartingBourse((prev) => ({ ...prev, pc: Math.max(0, parseInt(e.target.value) || 0) }));
                        }}
                        className="w-14 px-1.5 py-0.5 bg-[var(--co-deep)] border border-[var(--co-border)] rounded text-center text-xs font-mono font-bold text-[#f59e0b] outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
              )}
            </div>
          )}

          {/* STEP 5: Identité & Mensurations */}
          {step === 5 && (
            <div className="space-y-4 max-w-lg mx-auto">
              <div className="p-3 bg-[var(--co-sub)] border border-[var(--co-accent)]/50 rounded-xl text-xs text-[var(--co-text-soft)] leading-relaxed">
                <b className="text-[var(--co-accent-bright)] block mb-1">Dernière étape avant l&apos;aventure :</b>
                Choisissez le nom de votre personnage ou cliquez sur <b>Relancer au hasard</b> pour générer nom et mensurations d&apos;Âge, Taille et Poids ({currentRace.n}).
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-[var(--co-accent-bright)]">
                    {isHp ? 'Nom du Sorcier / Sorcière *' : isCoc ? 'Nom du Personnage *' : 'Nom du Héros *'}
                  </label>
                  <button
                    type="button"
                    onClick={handleRerollName}
                    className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-[var(--co-elev)] hover:brightness-110 text-[var(--co-accent-bright)] border border-[var(--co-border-strong)] cursor-pointer"
                  >
                    <Dice5 className="w-3 h-3" /> Nom aléatoire
                  </button>
                </div>
                <input
                  type="text"
                  placeholder={
                    isHp
                      ? 'Ex: Lyra Blackwood, Albus Vance, Céleste Moreau...'
                      : isCoc
                      ? 'Ex: Marc Delacroix, Elena Rostova...'
                      : 'Ex: Conan, Dame Éléonore, Grommash...'
                  }
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--co-sub)] border border-[var(--co-border-strong)] focus:border-[var(--co-accent)] rounded-lg text-[var(--co-text)] outline-hidden text-base font-semibold"
                  autoFocus
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-[var(--co-muted)] block mb-1">
                  Nom du Joueur (Optionnel)
                </label>
                <input
                  type="text"
                  placeholder="Ex: Julien, Sophie..."
                  value={player}
                  onChange={(e) => setPlayer(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-lg text-[var(--co-text)] focus:border-[var(--co-accent)] outline-hidden text-sm"
                />
              </div>

              {/* Physical Mensurations Box */}
              <div className="p-3.5 bg-[var(--co-sub)] border border-[var(--co-border)] rounded-xl space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--co-accent-bright)]">
                    {isHp
                      ? `Identité sorcière (${currentRace.n} · ${cursusStatus})`
                      : isCoc
                      ? `État civil & Mensurations (${currentRace.n})`
                      : `Mensurations de la race (${currentRace.n})`}
                  </span>
                  <button
                    type="button"
                    onClick={handleRerollPhysical}
                    className="flex items-center gap-1 text-[11px] px-2.5 py-1 rounded bg-[var(--co-accent)] hover:brightness-110 text-[var(--co-accent-fg)] font-bold cursor-pointer shrink-0"
                    title="Générer aléatoirement le nom, l'âge, la taille et le poids"
                  >
                    <RefreshCw className="w-3 h-3" /> Relancer au hasard
                  </button>
                </div>

                <p className="text-[11px] text-[var(--co-muted)]">
                  {isHp
                    ? `${bloodStatus} · Baguette ${wandWood} & ${wandCore} (${wandLengthCm} cm) · Patronus ${patronusForm}.`
                    : isCoc
                    ? 'Mensurations humaines standard (19–53 ans · 1,60–1,90 m · 54–92 kg).'
                    : getRaceLimitsDescription(raceId)}
                </p>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="text-[10px] font-bold uppercase text-[var(--co-muted)] block mb-1">
                      Âge
                    </label>
                    <input
                      type="text"
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="Ex: 24 ans"
                      className="w-full px-2.5 py-1.5 bg-[var(--co-deep)] border border-[var(--co-border)] focus:border-[var(--co-accent)] rounded-lg text-xs text-[var(--co-text)] font-mono outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold uppercase text-[var(--co-muted)] block mb-1">
                      Taille
                    </label>
                    <input
                      type="text"
                      value={taille}
                      onChange={(e) => setTaille(e.target.value)}
                      placeholder="Ex: 1,82 m"
                      className="w-full px-2.5 py-1.5 bg-[var(--co-deep)] border border-[var(--co-border)] focus:border-[var(--co-accent)] rounded-lg text-xs text-[var(--co-text)] font-mono outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold uppercase text-[var(--co-muted)] block mb-1">
                      Poids
                    </label>
                    <input
                      type="text"
                      value={poids}
                      onChange={(e) => setPoids(e.target.value)}
                      placeholder="Ex: 85 kg"
                      className="w-full px-2.5 py-1.5 bg-[var(--co-deep)] border border-[var(--co-border)] focus:border-[var(--co-accent)] rounded-lg text-xs text-[var(--co-text)] font-mono outline-hidden"
                    />
                  </div>
                </div>

                <p className="text-[10px] text-[var(--co-dim)] italic">
                  💡 Ces valeurs restent modifiables à tout moment directement dans l&apos;en-tête de votre fiche de personnage en cours de campagne.
                </p>
              </div>

              <PortraitPicker
                value={portrait}
                onChange={setPortrait}
                characterDraft={{
                  name: name || 'Nouveau Héros',
                  race: raceId,
                  profil: profilId,
                  age,
                  taille,
                  poids,
                }}
                label="Visuel / Portrait du Héros (Optionnel)"
              />
            </div>
          )}

          {/* STEP 6: Confirmation */}
          {step === 6 && (
            <div className="space-y-4">
              <div className="p-4 bg-gradient-to-r from-[var(--co-grad-from)] to-[var(--co-panel)] border border-[var(--co-accent)] rounded-xl text-center">
                {portrait ? (
                  <img
                    src={portrait}
                    alt={name || 'Héros'}
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 rounded-xl object-cover border-2 border-[var(--co-accent)] mx-auto mb-2 shadow-lg"
                  />
                ) : (
                  <Sparkles className="w-6 h-6 text-[var(--co-accent)] mx-auto mb-1" />
                )}
                <h3 className="font-serif-co text-2xl font-bold text-[var(--co-accent-bright)]">
                  {name || 'Héros sans nom'}
                </h3>
                <p className="text-sm text-[var(--co-muted)]">
                  {currentRace.n} • {currentProfil.n} • Niveau 1
                </p>
                <div className="flex items-center justify-center gap-3 text-xs text-[var(--co-text-soft)] mt-1 font-mono">
                  <span>Âge : {age || 'Non défini'}</span>
                  <span>•</span>
                  <span>Taille : {taille || 'Non définie'}</span>
                  <span>•</span>
                  <span>Poids : {poids || 'Non défini'}</span>
                </div>
              </div>

              <div className={`grid grid-cols-2 ${isHp ? 'sm:grid-cols-5' : 'sm:grid-cols-4'} gap-3 text-center`}>
                <div className="bg-[var(--co-sub)] p-3 rounded-lg border border-[var(--co-border)]">
                  <small className="text-[10px] text-[var(--co-muted)] uppercase font-bold block">
                    Points de Vie (PV)
                  </small>
                  <b className="font-serif-co text-xl text-[var(--co-accent-bright)]">
                    {currentProfil.dv + getMod(baseStats.CON + (raceBonus.CON || 0)) + (liveWizBonuses?.bonusPv || 0)} PV
                  </b>
                  <span className="text-[10px] text-[var(--co-muted)] block mt-0.5">
                    (d{currentProfil.dv} + CON{liveWizBonuses?.bonusPv ? ` + ${liveWizBonuses.bonusPv}` : ''})
                  </span>
                </div>

                {isHp && (
                  <div className="bg-[var(--co-sub)] p-3 rounded-lg border border-[var(--co-border)]">
                    <small className="text-[10px] text-[var(--co-muted)] uppercase font-bold block">
                      Points de Magie (PM)
                    </small>
                    <b className="font-serif-co text-xl text-[#8dbbff]">
                      {Math.max(
                        7,
                        7 +
                          (currentProfil.mag
                            ? Math.max(0, getMod(baseStats[currentProfil.mag] + (raceBonus[currentProfil.mag] || 0))) * 2
                            : 0) +
                          (liveWizBonuses?.bonusPm || 0)
                      )} PM
                    </b>
                    <span className="text-[10px] text-[var(--co-muted)] block mt-0.5">
                      (Base 7 + 2×Mod{liveWizBonuses?.bonusPm ? ` + ${liveWizBonuses.bonusPm}` : ''})
                    </span>
                  </div>
                )}

                <div className="bg-[var(--co-sub)] p-3 rounded-lg border border-[var(--co-border)]">
                  <small className="text-[10px] text-[var(--co-muted)] uppercase font-bold block">
                    Défense (DEF)
                  </small>
                  <b className="font-serif-co text-xl text-[var(--co-text)]">
                    {10 +
                      getMod(baseStats.DEX + (raceBonus.DEX || 0)) +
                      (currentRace.defb || 0) +
                      (liveWizBonuses?.bonusDef || 0)}
                  </b>
                  <span className="text-[10px] text-[var(--co-muted)] block mt-0.5">
                    (10 + DEX{currentRace.defb ? ' + origine' : ''}{liveWizBonuses?.bonusDef ? ` + ${liveWizBonuses.bonusDef} mag` : ''})
                  </span>
                </div>

                <div className="bg-[var(--co-sub)] p-3 rounded-lg border border-[var(--co-border)]">
                  <small className="text-[10px] text-[var(--co-muted)] uppercase font-bold block">
                    Initiative
                  </small>
                  <b className="font-serif-co text-xl text-[var(--co-text)]">
                    {baseStats.DEX + (raceBonus.DEX || 0) + (liveWizBonuses?.bonusInit || 0)}
                  </b>
                  <span className="text-[10px] text-[var(--co-muted)] block mt-0.5">(DEX{liveWizBonuses?.bonusInit ? ` + ${liveWizBonuses.bonusInit}` : ''})</span>
                </div>

                <div className="bg-[var(--co-sub)] p-3 rounded-lg border border-[var(--co-border)]">
                  <small className="text-[10px] text-[var(--co-muted)] uppercase font-bold block">
                    Déplacement
                  </small>
                  <b className="font-serif-co text-xl text-[var(--co-text)]">10 m</b>
                  <span className="text-[10px] text-[var(--co-muted)] block mt-0.5">Course : 20 m</span>
                </div>
              </div>

              {/* Selected capabilities recap */}
              <div className="bg-[var(--co-sub)] p-3 rounded-lg border border-[var(--co-border)]">
                <b className="text-xs text-[var(--co-accent-bright)] uppercase tracking-wider block mb-1">
                  Capacités de départ choisies :
                </b>
                <div className="text-xs text-[var(--co-text)] space-y-1">
                  {selectedCaps.map((k) => (
                    <div key={k}>
                      • <b>{db.voies[k]?.r[0]?.n}</b> ({db.voies[k]?.nom}) :{' '}
                      <span className="text-[var(--co-muted)]">{db.voies[k]?.r[0]?.t}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Starter gear recap */}
              <div className="bg-[var(--co-sub)] p-3 rounded-lg border border-[var(--co-border)] text-xs">
                <b className="text-xs text-[var(--co-accent-bright)] uppercase tracking-wider block mb-1">
                  Matériel gratuit inclus ({startingPackage.armes.length} armes, {startingPackage.inventaire.length} objets) :
                </b>
                <p className="text-[var(--co-muted)]">
                  {startingPackage.armes.map((w) => w.n).join(', ')} • {startingPackage.arm || 'Aucune armure'} • Équipement de départ
                </p>
              </div>

              {/* Starter Purse Recap */}
              <div className="bg-[var(--co-sub)] p-3 rounded-lg border border-[var(--co-accent)]/50 text-xs flex items-center justify-between">
                <div>
                  <b className="text-xs text-[var(--co-accent-bright)] uppercase tracking-wider block">
                    {isHp ? 'Bourse Gringotts de départ :' : isCoc ? 'Budget liquide de départ :' : 'Bourse de départ :'}
                  </b>
                  <span className="text-[var(--co-muted)]">
                    {isHp ? `${cursusStatus} · Baguette ${wandWood} (${wandLengthCm} cm) · Patronus ${patronusForm}` : isCoc ? 'Ressources initiales' : 'Pécule officiel attribué'}
                  </span>
                </div>
                {isHp ? (
                  <div className="font-mono font-bold text-sm bg-[var(--co-deep)] px-3 py-1.5 rounded border border-[var(--co-accent)]/40 text-[#fde68a]">
                    🪙 {formatWizardingBourse(startingBourse)}
                  </div>
                ) : isCoc ? (
                  <div className="font-mono font-bold text-sm bg-[var(--co-deep)] px-3 py-1.5 rounded border border-[var(--co-accent)]/40 text-[var(--co-accent-bright)]">
                    💶 {startingBourse.po} €
                  </div>
                ) : (
                  <div className="flex items-center gap-2 font-mono font-bold text-sm bg-[var(--co-deep)] px-3 py-1.5 rounded border border-[var(--co-border)]">
                    <span className="text-[#f1c40f]">🟡 {startingBourse.po} PO</span>
                    <span className="text-[#cbd5e1]">⚪ {startingBourse.pa} PA</span>
                    <span className="text-[#d97706]">🟤 {startingBourse.pc} PC</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="px-5 py-3 border-t border-[var(--co-border)] bg-[var(--co-deep)] flex items-center justify-between">
          {step > 0 ? (
            <button
              onClick={handlePrev}
              className="flex items-center gap-1.5 px-4 py-2 bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-[var(--co-text)] rounded-lg text-xs font-semibold cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Précédent
            </button>
          ) : (
            <button
              onClick={onClose}
              className="px-4 py-2 bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-[var(--co-text)] rounded-lg text-xs font-semibold cursor-pointer"
            >
              Annuler
            </button>
          )}

          <button
            onClick={handleNext}
            disabled={step === 2 && !canProceedStep2}
            className={`flex items-center gap-1.5 px-6 py-2 font-bold rounded-lg text-xs shadow-md transition-all ${
              step === 2 && !canProceedStep2
                ? 'bg-[var(--co-sub)] text-[var(--co-dim)] border border-[var(--co-border)] cursor-not-allowed opacity-60'
                : 'bg-[var(--co-accent)] hover:brightness-110 text-[var(--co-accent-fg)] cursor-pointer'
            }`}
          >
            {step === 6 ? (
              <>
                <Check className="w-4 h-4" /> Créer mon Héros
              </>
            ) : (
              <>
                Continuer <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Pop-up confirmation si moins de 2 capacités choisies */}
      {confirmFewCapsOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
          <div className="bg-[var(--co-panel)] border border-[var(--co-accent)] rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4">
            <h4 className="font-serif-co text-lg font-bold text-[var(--co-accent-bright)]">
              Capacités de départ incomplètes
            </h4>
            <p className="text-xs text-[var(--co-text-soft)] leading-relaxed">
              Vous n&apos;avez sélectionné que <b>{selectedCaps.length}</b> capacité(s) de rang 1 sur les <b>2 recommandées</b>. Continuer quand même ?
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--co-border)]">
              <button
                type="button"
                onClick={() => setConfirmFewCapsOpen(false)}
                className="px-4 py-2 bg-[var(--co-sub)] hover:bg-[var(--co-elev)] border border-[var(--co-border)] text-xs font-semibold text-[var(--co-text)] rounded-lg cursor-pointer"
              >
                Rester choisir
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmFewCapsOpen(false);
                  setStep((s) => s + 1);
                }}
                className="px-4 py-2 bg-[var(--co-accent)] text-[var(--co-accent-fg)] font-bold text-xs rounded-lg cursor-pointer"
              >
                Continuer quand même
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pop-up modal pour afficher les infos complètes de la race ou du profil */}
      <DetailModal
        item={detailItem}
        onClose={() => setDetailItem(null)}
        onAction={(action, payload) => {
          if (action === 'selectRace' && payload?.id) {
            handlePickRace(payload.id);
          } else if (action === 'selectProfil' && payload?.id) {
            handlePickProfil(payload.id);
          }
        }}
      />
    </div>
  );
};
