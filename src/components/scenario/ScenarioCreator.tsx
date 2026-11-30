import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  FileJson,
  FileUp,
  Loader2,
  Plus,
  RefreshCw,
  Skull,
  Sliders,
  Sparkles,
  Swords,
  Trash2,
  TrendingUp,
  Wand2,
} from 'lucide-react';
import { Character, Combatant } from '../../types/chroniques';
import {
  GeneratedScenario,
  GenreDimensionId,
  GenreMixMap,
  GroupPremiseOption,
  LevelUpMilestone,
  MinionTypeOption,
  PjGoalEntry,
  PjSlotConfig,
  RawGeneratedNpcPayload,
  ScenarioMode,
  StoryHookOption,
  VillainArchetype,
} from '../../types/scenario';
import {
  DEFAULT_GENRE_MIX,
  DEFAULT_MINIONS_BY_MODE,
  DEFAULT_VILLAINS_BY_MODE,
  GENRE_MIX_PRESETS,
  LEVEL_UP_TIMING_SUGGESTIONS,
  SCENARIO_GENRE_DIMENSIONS,
  SCENARIO_MODES,
  buildScenarioMarkdown,
  materializeGeneratedNpcs,
} from '../../data/scenarioPresets';
import { useGameSystem } from '../../context/GameSystemContext';
import { getMod } from '../../data/coDatabase';
import { ScenarioResultView } from './ScenarioResultView';

export interface ScenarioCreatorHandle {
  pushSnapshot: (
    label: string,
    overrideAppState?: Partial<{
      scenarioMode: ScenarioMode;
      savedScenarios: GeneratedScenario[];
      showLibrary: boolean;
    }>
  ) => void;
  undo: () => void;
}

interface WorkspaceSnapshot {
  label: string;
  scenarioMode: ScenarioMode;
  savedScenarios: GeneratedScenario[];
  showLibrary: boolean;
  step: number;
  tharneaDominancePct: number;
  includeTharneaCatalog: boolean;
  playerCount: number;
  pjSlots: PjSlotConfig[];
  startLevel: number;
  hasLevelUp: boolean;
  levelUpCount: number;
  levelUps: LevelUpMilestone[];
  sessionCount: number;
  sessionDurationHours: number;
  genreMix: GenreMixMap;
  customThemePrompt: string;
  hookOptions: StoryHookOption[];
  selectedHook: StoryHookOption | null;
  lastHooksInputSig: string;
  aiVillains: VillainArchetype[];
  aiMinions: MinionTypeOption[];
  selectedVillain: VillainArchetype | null;
  selectedMinions: MinionTypeOption[];
  customMinionNote: string;
  groupPremises: GroupPremiseOption[];
  selectedPremiseId: string;
  groupType: string;
  openingSituation: string;
  sharedGoal: string;
  pjGoals: PjGoalEntry[];
  generatedScenario: GeneratedScenario | null;
  generatedNpcs: Character[];
  generatedCombatants: Combatant[];
  showRawJson: boolean;
}

function cloneData<T>(value: T): T {
  if (value === undefined || value === null) return value;
  return JSON.parse(JSON.stringify(value)) as T;
}

interface ScenarioCreatorProps {
  scenarioMode: ScenarioMode;
  onSelectScenarioMode: (mode: ScenarioMode) => void;
  savedScenarios: GeneratedScenario[];
  onUpdateSavedScenarios: (list: GeneratedScenario[]) => void;
  showLibrary: boolean;
  onCloseLibrary: () => void;
  resetSignal: number;
  onShowToast: (msg: string) => void;
  onRestoreAppState: (restored: {
    scenarioMode: ScenarioMode;
    savedScenarios: GeneratedScenario[];
    showLibrary: boolean;
  }) => void;
  onUndoStateChange: (canUndo: boolean, undoLabel?: string) => void;
}

const STEP_LABELS = [
  { id: 1, title: 'Univers' },
  { id: 2, title: 'PJ & Séances' },
  { id: 3, title: 'Dosage & Genres' },
  { id: 4, title: 'Trame & Intrigue' },
  { id: 5, title: 'Méchant & Sbires' },
  { id: 6, title: 'Groupe & Objectifs' },
  { id: 7, title: 'Scénario MJ' },
  { id: 8, title: 'JSON des PNJ' },
];

function createDefaultPjSlots(count: number, existing: PjSlotConfig[] = []): PjSlotConfig[] {
  return Array.from({ length: count }, (_, idx) => {
    const prev = existing[idx];
    return {
      id: prev?.id || `pj_slot_${idx + 1}`,
      name: prev?.name || `Héros ${idx + 1}`,
      raceId: prev?.raceId || '',
      raceLabel: prev?.raceLabel || '',
      profilId: prev?.profilId || '',
      profilLabel: prev?.profilLabel || '',
      archetypeHint: prev?.archetypeHint || '',
    };
  });
}

function createDefaultLevelUps(
  startLevel: number,
  count: number,
  existing: LevelUpMilestone[] = []
): LevelUpMilestone[] {
  return Array.from({ length: count }, (_, idx) => {
    const prev = existing[idx];
    const targetLevel = startLevel + idx + 1;
    const defaultTiming =
      LEVEL_UP_TIMING_SUGGESTIONS[Math.min(idx, LEVEL_UP_TIMING_SUGGESTIONS.length - 1)];
    return {
      id: prev?.id || `lvlup_${idx + 1}`,
      targetLevel,
      timing: prev?.timing || defaultTiming,
    };
  });
}

const STORAGE_API_BASE_KEY = 'co_api_base_url_v1';

function unwrapGoogleRedirectUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  try {
    const parsed = new URL(trimmed);
    if (/^(www\.)?google\.[a-z.]+$/i.test(parsed.hostname) && parsed.pathname === '/url') {
      const target = parsed.searchParams.get('q') || parsed.searchParams.get('url');
      if (target && /^https?:\/\//i.test(target.trim())) {
        return target.trim().replace(/\/+$/, '');
      }
    }
  } catch {}
  return trimmed.replace(/\/+$/, '');
}

function isAiStudioProxyHost(url: string): boolean {
  const unwrapped = unwrapGoogleRedirectUrl(url);
  return /^https?:\/\/ais-(dev|pre)-[^/]+\.run\.app/i.test(unwrapped);
}

function getInitialApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    try {
      const params = new URLSearchParams(window.location.search);
      const paramApi = params.get('api');
      if (paramApi && /^https?:\/\//i.test(paramApi.trim())) {
        const cleaned = unwrapGoogleRedirectUrl(paramApi);
        if (!isAiStudioProxyHost(cleaned)) {
          localStorage.setItem(STORAGE_API_BASE_KEY, cleaned);
          return cleaned;
        }
      }
      const saved = localStorage.getItem(STORAGE_API_BASE_KEY);
      if (saved && /^https?:\/\//i.test(saved.trim())) {
        const cleaned = unwrapGoogleRedirectUrl(saved);
        if (isAiStudioProxyHost(cleaned) || /google\.com\/url/i.test(saved)) {
          localStorage.removeItem(STORAGE_API_BASE_KEY);
          return '';
        }
        return cleaned;
      }
    } catch {}
  }
  const envUrl = (import.meta as any).env?.VITE_API_BASE_URL;
  return typeof envUrl === 'string' && /^https?:\/\//i.test(envUrl.trim())
    ? unwrapGoogleRedirectUrl(envUrl)
    : '';
}

export const ScenarioCreator = forwardRef<ScenarioCreatorHandle, ScenarioCreatorProps>(
  (
    {
      scenarioMode,
      onSelectScenarioMode,
      savedScenarios,
      onUpdateSavedScenarios,
      showLibrary,
      onCloseLibrary,
      resetSignal,
      onShowToast,
      onRestoreAppState,
      onUndoStateChange,
    },
    ref
  ) => {
  const { db } = useGameSystem();

  const [step, setStep] = useState<number>(1);
  const mode = scenarioMode;
  const [tharneaDominancePct, setTharneaDominancePct] = useState<number>(50);
  const [includeTharneaCatalog, setIncludeTharneaCatalog] = useState<boolean>(true);

  // Adaptation d'un scénario pré-fait
  const [showAdaptPanel, setShowAdaptPanel] = useState<boolean>(false);
  const [adaptTitle, setAdaptTitle] = useState<string>('');
  const [adaptRawText, setAdaptRawText] = useState<string>('');
  const [adaptNotes, setAdaptNotes] = useState<string>('');
  const [isAdaptingScenario, setIsAdaptingScenario] = useState<boolean>(false);

  // Étape 2 : PJ & Rythme
  const [playerCount, setPlayerCount] = useState<number>(4);
  const [pjSlots, setPjSlots] = useState<PjSlotConfig[]>(() => createDefaultPjSlots(4));
  const [startLevel, setStartLevel] = useState<number>(1);
  const [hasLevelUp, setHasLevelUp] = useState<boolean>(true);
  const [levelUpCount, setLevelUpCount] = useState<number>(1);
  const [levelUps, setLevelUps] = useState<LevelUpMilestone[]>(() =>
    createDefaultLevelUps(1, 1)
  );
  const [sessionCount, setSessionCount] = useState<number>(2);
  const [sessionDurationHours, setSessionDurationHours] = useState<number>(3);

  // Étape 3 : Dosage des genres / ambiances (%)
  const [genreMix, setGenreMix] = useState<GenreMixMap>(() => ({ ...DEFAULT_GENRE_MIX }));

  // Étape 4 : Trames de fond
  const [customThemePrompt, setCustomThemePrompt] = useState<string>('');
  const [hookOptions, setHookOptions] = useState<StoryHookOption[]>([]);
  const [selectedHook, setSelectedHook] = useState<StoryHookOption | null>(null);
  const [lastHooksInputSig, setLastHooksInputSig] = useState<string>('');
  const [isLoadingHooks, setIsLoadingHooks] = useState<boolean>(false);

  // Étape 5 : Super Méchant & Accolytes
  const [aiVillains, setAiVillains] = useState<VillainArchetype[]>([]);
  const [aiMinions, setAiMinions] = useState<MinionTypeOption[]>([]);
  const [selectedVillain, setSelectedVillain] = useState<VillainArchetype | null>(
    DEFAULT_VILLAINS_BY_MODE[mode][0]
  );
  const [selectedMinions, setSelectedMinions] = useState<MinionTypeOption[]>([
    DEFAULT_MINIONS_BY_MODE[mode][0],
  ]);
  const [customMinionNote, setCustomMinionNote] = useState<string>('');
  const [customMinionInput, setCustomMinionInput] = useState<string>('');
  const [customMinions, setCustomMinions] = useState<MinionTypeOption[]>([]);
  const [isLoadingAntagonists, setIsLoadingAntagonists] = useState<boolean>(false);

  // Étape 6 : Groupe, Situation & Objectifs
  const [groupPremises, setGroupPremises] = useState<GroupPremiseOption[]>([]);
  const [selectedPremiseId, setSelectedPremiseId] = useState<string>('');
  const [groupType, setGroupType] = useState<string>('');
  const [openingSituation, setOpeningSituation] = useState<string>('');
  const [sharedGoal, setSharedGoal] = useState<string>('');
  const [pjGoals, setPjGoals] = useState<PjGoalEntry[]>([]);
  const [isLoadingPremises, setIsLoadingPremises] = useState<boolean>(false);

  // Étape 7 : Scénario généré
  const [generatedScenario, setGeneratedScenario] = useState<GeneratedScenario | null>(null);
  const [isGeneratingScenario, setIsGeneratingScenario] = useState<boolean>(false);
  const [isGeneratingSequel, setIsGeneratingSequel] = useState<boolean>(false);

  // Étape 8 : JSON des PNJ présents
  const [generatedNpcs, setGeneratedNpcs] = useState<Character[]>([]);
  const [generatedCombatants, setGeneratedCombatants] = useState<Combatant[]>([]);
  const [isGeneratingNpcs, setIsGeneratingNpcs] = useState<boolean>(false);
  const [showRawJson, setShowRawJson] = useState<boolean>(true);

  const [apiError, setApiError] = useState<string | null>(null);
  const [apiBaseUrl, setApiBaseUrl] = useState<string>(() => getInitialApiBaseUrl());
  const [apiUrlDraft, setApiUrlDraft] = useState<string>(() => getInitialApiBaseUrl());
  const [showApiConfig, setShowApiConfig] = useState<boolean>(false);
  const isStaticGithubHost =
    typeof window !== 'undefined' &&
    window.location.hostname.toLowerCase().endsWith('github.io');

  const undoStackRef = useRef<WorkspaceSnapshot[]>([]);
  const lastDebounceRef = useRef<{ key: string; ts: number }>({ key: '', ts: 0 });
  const skipModeResetRef = useRef<boolean>(false);
  const skipPlayerCountSyncRef = useRef<boolean>(false);
  const skipLevelUpSyncRef = useRef<boolean>(false);

  const syncUndoMeta = () => {
    const stack = undoStackRef.current;
    onUndoStateChange(stack.length > 0, stack[stack.length - 1]?.label);
  };

  const buildCurrentSnapshot = (
    label: string,
    overrideAppState?: Partial<{
      scenarioMode: ScenarioMode;
      savedScenarios: GeneratedScenario[];
      showLibrary: boolean;
    }>
  ): WorkspaceSnapshot => ({
    label,
    scenarioMode: overrideAppState?.scenarioMode ?? scenarioMode,
    savedScenarios: cloneData(overrideAppState?.savedScenarios ?? savedScenarios),
    showLibrary: overrideAppState?.showLibrary ?? showLibrary,
    step,
    tharneaDominancePct,
    includeTharneaCatalog,
    playerCount,
    pjSlots: cloneData(pjSlots),
    startLevel,
    hasLevelUp,
    levelUpCount,
    levelUps: cloneData(levelUps),
    sessionCount,
    sessionDurationHours,
    genreMix: cloneData(genreMix),
    customThemePrompt,
    hookOptions: cloneData(hookOptions),
    selectedHook: cloneData(selectedHook),
    lastHooksInputSig,
    aiVillains: cloneData(aiVillains),
    aiMinions: cloneData(aiMinions),
    selectedVillain: cloneData(selectedVillain),
    selectedMinions: cloneData(selectedMinions),
    customMinionNote,
    groupPremises: cloneData(groupPremises),
    selectedPremiseId,
    groupType,
    openingSituation,
    sharedGoal,
    pjGoals: cloneData(pjGoals),
    generatedScenario: cloneData(generatedScenario),
    generatedNpcs: cloneData(generatedNpcs),
    generatedCombatants: cloneData(generatedCombatants),
    showRawJson,
  });

  const pushSnapshot = (
    label: string,
    options?: {
      debounceKey?: string;
      overrideAppState?: Partial<{
        scenarioMode: ScenarioMode;
        savedScenarios: GeneratedScenario[];
        showLibrary: boolean;
      }>;
    }
  ) => {
    const now = Date.now();
    if (options?.debounceKey) {
      if (
        lastDebounceRef.current.key === options.debounceKey &&
        now - lastDebounceRef.current.ts < 1200 &&
        undoStackRef.current.length > 0
      ) {
        lastDebounceRef.current.ts = now;
        return;
      }
      lastDebounceRef.current = { key: options.debounceKey, ts: now };
    } else {
      lastDebounceRef.current = { key: '', ts: 0 };
    }

    const snap = buildCurrentSnapshot(label, options?.overrideAppState);
    undoStackRef.current = [...undoStackRef.current.slice(-29), snap];
    syncUndoMeta();
  };

  const restoreSnapshot = (snap: WorkspaceSnapshot) => {
    if (snap.scenarioMode !== scenarioMode) {
      skipModeResetRef.current = true;
    }
    if (snap.playerCount !== playerCount) {
      skipPlayerCountSyncRef.current = true;
    }
    if (snap.startLevel !== startLevel || snap.levelUpCount !== levelUpCount) {
      skipLevelUpSyncRef.current = true;
    }

    onRestoreAppState({
      scenarioMode: snap.scenarioMode,
      savedScenarios: snap.savedScenarios,
      showLibrary: snap.showLibrary,
    });
    setStep(snap.step);
    setTharneaDominancePct(snap.tharneaDominancePct);
    setIncludeTharneaCatalog(
      typeof snap.includeTharneaCatalog === 'boolean' ? snap.includeTharneaCatalog : true
    );
    setPlayerCount(snap.playerCount);
    setPjSlots(snap.pjSlots);
    setStartLevel(snap.startLevel);
    setHasLevelUp(snap.hasLevelUp);
    setLevelUpCount(snap.levelUpCount);
    setLevelUps(snap.levelUps);
    setSessionCount(snap.sessionCount);
    setSessionDurationHours(snap.sessionDurationHours);
    setGenreMix(snap.genreMix);
    setCustomThemePrompt(snap.customThemePrompt);
    setHookOptions(snap.hookOptions);
    setSelectedHook(snap.selectedHook);
    setLastHooksInputSig(snap.lastHooksInputSig);
    setAiVillains(snap.aiVillains);
    setAiMinions(snap.aiMinions);
    setSelectedVillain(snap.selectedVillain);
    setSelectedMinions(snap.selectedMinions);
    setCustomMinionNote(snap.customMinionNote);
    setGroupPremises(snap.groupPremises);
    setSelectedPremiseId(snap.selectedPremiseId);
    setGroupType(snap.groupType);
    setOpeningSituation(snap.openingSituation);
    setSharedGoal(snap.sharedGoal);
    setPjGoals(snap.pjGoals);
    setGeneratedScenario(snap.generatedScenario);
    setGeneratedNpcs(snap.generatedNpcs);
    setGeneratedCombatants(snap.generatedCombatants);
    setShowRawJson(snap.showRawJson);
    setApiError(null);
  };

  useImperativeHandle(ref, () => ({
    pushSnapshot: (label, overrideAppState) => {
      pushSnapshot(label, { overrideAppState });
    },
    undo: () => {
      const stack = undoStackRef.current;
      if (stack.length === 0) return;
      const last = stack[stack.length - 1];
      undoStackRef.current = stack.slice(0, -1);
      syncUndoMeta();
      restoreSnapshot(last);
      onShowToast(`État restauré (${last.label}).`);
    },
  }));

  // Toujours revenir en haut de page au changement d'onglet / étape
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step, showLibrary]);

  // Réinitialisation complète quand l'utilisateur clique sur "Nouveau" dans l'en-tête
  useEffect(() => {
    if (resetSignal === 0) return;
    setStep(1);
    setTharneaDominancePct(50);
    setIncludeTharneaCatalog(true);
    setShowAdaptPanel(false);
    setAdaptTitle('');
    setAdaptRawText('');
    setAdaptNotes('');
    setGenreMix({ ...DEFAULT_GENRE_MIX });
    setCustomThemePrompt('');
    setHookOptions([]);
    setSelectedHook(null);
    setLastHooksInputSig('');
    setAiVillains([]);
    setAiMinions([]);
    setCustomMinions([]);
    setCustomMinionInput('');
    setSelectedVillain(DEFAULT_VILLAINS_BY_MODE[mode][0]);
    setSelectedMinions([DEFAULT_MINIONS_BY_MODE[mode][0]]);
    setCustomMinionNote('');
    setGroupPremises([]);
    setSelectedPremiseId('');
    setGroupType('');
    setOpeningSituation('');
    setSharedGoal('');
    setGeneratedScenario(null);
    setGeneratedNpcs([]);
    setGeneratedCombatants([]);
    setApiError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetSignal]);

  const prevModeRef = useRef<ScenarioMode>(mode);

  // Synchronise les propositions par défaut UNIQUEMENT lorsque le mode change réellement
  useEffect(() => {
    if (prevModeRef.current === mode) {
      return;
    }
    prevModeRef.current = mode;

    if (skipModeResetRef.current) {
      skipModeResetRef.current = false;
      return;
    }
    setSelectedVillain(DEFAULT_VILLAINS_BY_MODE[mode][0]);
    setSelectedMinions([DEFAULT_MINIONS_BY_MODE[mode][0]]);
    setAiVillains([]);
    setAiMinions([]);
    setCustomMinions([]);
    setHookOptions([]);
    setSelectedHook(null);
    setLastHooksInputSig('');
    setGroupPremises([]);
    setApiError(null);
    // Nettoie les sélections de race/profil qui n'existent pas dans le nouvel univers
    setPjSlots((prev) =>
      prev.map((slot) => {
        const validRace = slot.raceId ? db.races.find((r) => r.id === slot.raceId) : undefined;
        const validProfil = slot.profilId ? db.profils.find((p) => p.id === slot.profilId) : undefined;
        return {
          ...slot,
          raceId: validRace ? validRace.id : '',
          raceLabel: validRace ? validRace.n : '',
          profilId: validProfil ? validProfil.id : '',
          profilLabel: validProfil ? validProfil.n : '',
        };
      })
    );
  }, [mode, db]);

  // Synchronise les slots PJ quand playerCount change
  useEffect(() => {
    if (skipPlayerCountSyncRef.current) {
      skipPlayerCountSyncRef.current = false;
      return;
    }
    setPjSlots((prev) => createDefaultPjSlots(playerCount, prev));
  }, [playerCount]);

  // Synchronise les paliers de niveau quand startLevel ou levelUpCount changent
  useEffect(() => {
    if (skipLevelUpSyncRef.current) {
      skipLevelUpSyncRef.current = false;
      return;
    }
    setLevelUps((prev) => createDefaultLevelUps(startLevel, levelUpCount, prev));
  }, [startLevel, levelUpCount]);

  // Synchronise la liste des objectifs individuels avec pjSlots
  useEffect(() => {
    setPjGoals((prev) =>
      pjSlots.map((slot, idx) => ({
        id: slot.id,
        pjName: slot.name || `Héros ${idx + 1}`,
        raceLabel: slot.raceLabel || '',
        profilLabel: slot.profilLabel || '',
        archetypeHint: slot.archetypeHint || '',
        personalGoal: prev[idx]?.personalGoal || '',
      }))
    );
  }, [pjSlots]);

  const handleChooseMode = (nextMode: ScenarioMode) => {
    onSelectScenarioMode(nextMode);
  };

  const handleImportPjFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || ''));
        let list: Character[] = [];
        if (Array.isArray(parsed)) list = parsed;
        else if (parsed?.pjs && Array.isArray(parsed.pjs)) list = parsed.pjs;
        else if (parsed?.name) list = [parsed];

        const heroes = list.filter((c) => c?.name && !c.isFamilier && !c.isPnj).slice(0, 8);
        if (heroes.length === 0) {
          onShowToast('Aucun PJ valide trouvé dans ce fichier JSON.');
          return;
        }
        pushSnapshot('Import de PJ (.json)');
        setPlayerCount(heroes.length);
        setPjSlots(
          heroes.map((h, i) => {
            const matchedRace = db.races.find((r) => r.id === h.race || r.n === h.race);
            const matchedProfil = db.profils.find((p) => p.id === h.profil || p.n === h.profil);
            return {
              id: h.id || `pj_file_${i}`,
              name: h.name,
              raceId: matchedRace?.id || '',
              raceLabel: matchedRace?.n || h.race || '',
              profilId: matchedProfil?.id || '',
              profilLabel: matchedProfil?.n || h.profil || '',
              archetypeHint: '',
            };
          })
        );
        if (heroes[0]?.level) {
          setStartLevel(Math.max(1, Math.min(20, Number(heroes[0].level) || 1)));
        }
        onShowToast(`${heroes.length} PJ chargés depuis le fichier JSON.`);
      } catch {
        onShowToast('Fichier JSON invalide.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const postJson = async <T,>(url: string, body: any, timeoutMs = 45000): Promise<T> => {
    setApiError(null);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const targetUrl = apiBaseUrl ? `${apiBaseUrl}${url}` : url;
    try {
      const resp = await fetch(targetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        if (resp.status === 405 || (isStaticGithubHost && !apiBaseUrl && resp.status === 404)) {
          setShowApiConfig(true);
          throw new Error(
            "Hébergement statique détecté (erreur 405) : GitHub Pages n'exécute pas le serveur Node/IA. Ouvrez l'application depuis l'URL hébergée avec serveur pour la génération IA, ou renseignez l'URL d'un serveur API ci-dessous."
          );
        }
        throw new Error(data?.error || `Erreur serveur (${resp.status})`);
      }
      return data as T;
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        throw new Error(
          'La requête a expiré (serveur IA trop long à répondre). Cliquez à nouveau sur Générer.'
        );
      }
      const msg = String(err?.message || '');
      if (err?.name === 'TypeError' || /failed to fetch|networkerror|load failed/i.test(msg)) {
        setShowApiConfig(true);
        throw new Error(
          apiBaseUrl
            ? `Impossible de joindre le serveur API (${apiBaseUrl}) : vérifiez que ce serveur Node autorise le CORS et n’est pas protégé par une authentification Google (les URL AI Studio doivent être ouvertes directement dans un onglet, pas comme serveur API externe).`
            : 'Connexion au serveur impossible (erreur réseau). Vérifiez votre connexion ou rechargez la page.'
        );
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  };

  const totalGenrePct = useMemo(
    () => SCENARIO_GENRE_DIMENSIONS.reduce((sum, d) => sum + (genreMix[d.id] || 0), 0),
    [genreMix]
  );
  const remainingFreePct = Math.max(0, 100 - totalGenrePct);

  const currentHooksInputSig = useMemo(
    () =>
      JSON.stringify({
        mode,
        tharneaDominancePct,
        includeTharneaCatalog,
        playerCount,
        startLevel,
        hasLevelUp,
        levelUps: hasLevelUp ? levelUps : [],
        sessionCount,
        sessionDurationHours,
        genreMix,
        customThemePrompt: customThemePrompt.trim(),
      }),
    [
      mode,
      tharneaDominancePct,
      includeTharneaCatalog,
      playerCount,
      startLevel,
      hasLevelUp,
      levelUps,
      sessionCount,
      sessionDurationHours,
      genreMix,
      customThemePrompt,
    ]
  );

  const updateTharneaDominance = (rawPct: number, withDebounce = false) => {
    pushSnapshot('Dominance Tharnéa', withDebounce ? { debounceKey: 'tharnea' } : undefined);
    const nextPct = Math.max(0, Math.min(100, Math.round(Number.isFinite(rawPct) ? rawPct : 0)));
    setTharneaDominancePct(nextPct);
    if (mode === 'cof_tharnea') {
      const thDefaultV = DEFAULT_VILLAINS_BY_MODE.cof_tharnea[0];
      const cofDefaultV = DEFAULT_VILLAINS_BY_MODE.cof[0];
      if (nextPct <= 35 && selectedVillain?.id === thDefaultV.id) {
        setSelectedVillain(cofDefaultV);
      } else if (nextPct > 35 && selectedVillain?.id === cofDefaultV.id) {
        setSelectedVillain(thDefaultV);
      }
      const thDefaultM = DEFAULT_MINIONS_BY_MODE.cof_tharnea[0];
      const cofDefaultM = DEFAULT_MINIONS_BY_MODE.cof[0];
      if (
        nextPct <= 35 &&
        selectedMinions.length === 1 &&
        selectedMinions[0].id === thDefaultM.id
      ) {
        setSelectedMinions([cofDefaultM]);
      } else if (
        nextPct > 35 &&
        selectedMinions.length === 1 &&
        selectedMinions[0].id === cofDefaultM.id
      ) {
        setSelectedMinions([thDefaultM]);
      }
    }
  };

  const goToStep = (nextStep: number, reason?: string) => {
    if (nextStep !== step) {
      pushSnapshot(reason || `Passage à l’étape ${nextStep}`);
    }
    setApiError(null);
    setStep(nextStep);
  };

  const handleUpdateGenrePct = (id: GenreDimensionId, rawValue: number) => {
    pushSnapshot('Modification dosage des genres', { debounceKey: 'dosage' });
    const cleanVal = Math.max(0, Math.min(100, Math.round(Number.isFinite(rawValue) ? rawValue : 0)));
    setGenreMix((prev) => {
      const otherSum = SCENARIO_GENRE_DIMENSIONS.reduce(
        (sum, d) => (d.id === id ? sum : sum + (prev[d.id] || 0)),
        0
      );
      const maxAllowed = Math.max(0, 100 - otherSum);
      return {
        ...prev,
        [id]: Math.min(cleanVal, maxAllowed),
      };
    });
  };

  const buildSafeStoryFilename = (title: string) => {
    const cleaned = (title || 'scenario')
      .trim()
      .replace(/[\\/:*?"<>|]+/g, ' ')
      .replace(/\s+/g, '_')
      .replace(/^_+|_+$/g, '');
    return cleaned || 'scenario';
  };

  const handleDownloadSavedScenarioJson = (scen: GeneratedScenario) => {
    const jsonContent = JSON.stringify(scen, null, 2);
    const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${buildSafeStoryFilename(scen.title)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onShowToast(`Scénario sauvegardé : ${buildSafeStoryFilename(scen.title)}.json`);
  };

  const handleImportScenarioFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || ''));
        if (!parsed || typeof parsed !== 'object' || !parsed.title || !Array.isArray(parsed.sessions)) {
          onShowToast('Ce fichier JSON ne correspond pas à un scénario valide.');
          return;
        }
        const imported: GeneratedScenario = {
          ...parsed,
          id: parsed.id || `scen_${Date.now()}`,
          createdAt: parsed.createdAt || Date.now(),
          mode:
            parsed.mode === 'cof' ||
            parsed.mode === 'cof_tharnea' ||
            parsed.mode === 'hp' ||
            parsed.mode === 'coc'
              ? parsed.mode
              : mode,
          pjGoals: Array.isArray(parsed.pjGoals) ? parsed.pjGoals : [],
          keyLocations: Array.isArray(parsed.keyLocations) ? parsed.keyLocations : [],
          npcBriefs: Array.isArray(parsed.npcBriefs) ? parsed.npcBriefs : [],
          endingsAndRewards: Array.isArray(parsed.endingsAndRewards) ? parsed.endingsAndRewards : [],
        };
        const updatedList = [imported, ...savedScenarios.filter((s) => s.id !== imported.id)];
        onUpdateSavedScenarios(updatedList);
        handleLoadSavedScenario(imported);
        onShowToast(`Scénario "${imported.title}" importé.`);
      } catch {
        onShowToast('Fichier JSON invalide.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAdaptFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = String(ev.target?.result || '').trim();
      if (!content) {
        onShowToast('Le fichier déposé est vide.');
        return;
      }
      if (file.name.toLowerCase().endsWith('.json')) {
        try {
          const parsed = JSON.parse(content);
          if (parsed && typeof parsed === 'object' && parsed.title && Array.isArray(parsed.sessions)) {
            setAdaptTitle(parsed.title);
            setAdaptRawText(buildScenarioMarkdown(parsed as GeneratedScenario));
            onShowToast(`Scénario « ${parsed.title} » chargé pour adaptation.`);
            return;
          }
        } catch {
          // Si ce n'est pas un JSON structuré de scénario, utiliser le texte brut
        }
      }
      if (!adaptTitle.trim()) {
        setAdaptTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
      }
      setAdaptRawText(content);
      onShowToast(`Fichier « ${file.name} » chargé pour adaptation.`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAdaptScenario = async () => {
    if (adaptRawText.trim().length < 20) {
      setApiError(
        'Déposez un fichier (.txt, .md, .json) ou collez le texte de votre scénario pré-fait avant de lancer l’adaptation.'
      );
      return;
    }
    pushSnapshot('Adaptation d’un scénario pré-fait');
    setIsAdaptingScenario(true);
    setStep(7);
    window.scrollTo(0, 0);
    try {
      const payload = await postJson<
        Omit<GeneratedScenario, 'id' | 'createdAt' | 'mode' | 'pjGoals'> & {
          adaptedPjGoals?: string[];
        }
      >(
        '/api/scenario/adapt-scenario',
        {
          rawScenarioText: adaptRawText.trim(),
          sourceTitle: adaptTitle.trim(),
          mode,
          tharneaDominancePct,
          includeTharneaCatalog,
          playerCount,
          startLevel,
          hasLevelUp,
          levelUps: hasLevelUp ? levelUps : [],
          sessionCount,
          sessionDurationHours,
          pjSlots,
          adaptationNotes: adaptNotes.trim(),
        },
        75000
      );

      const { adaptedPjGoals, ...restPayload } = payload;
      const computedPjGoals: PjGoalEntry[] = pjSlots.map((slot, idx) => ({
        id: slot.id,
        pjName: slot.name || `Héros ${idx + 1}`,
        raceLabel: slot.raceLabel || '',
        profilLabel: slot.profilLabel || '',
        archetypeHint: slot.archetypeHint || '',
        personalGoal:
          adaptedPjGoals?.[idx] ||
          `S’impliquer personnellement dans ${restPayload.title || 'cette aventure'}.`,
      }));

      const adaptedScenario: GeneratedScenario = {
        ...restPayload,
        id: `scen_${Date.now()}`,
        createdAt: Date.now(),
        mode,
        ...(mode === 'cof_tharnea' ? { tharneaDominancePct, includeTharneaCatalog } : {}),
        genreMix: { ...genreMix },
        pjGoals: computedPjGoals,
      };

      setPjGoals(computedPjGoals);
      setGeneratedScenario(adaptedScenario);
      setGeneratedNpcs([]);
      setGeneratedCombatants([]);
      onUpdateSavedScenarios([adaptedScenario, ...savedScenarios]);
      setShowAdaptPanel(false);
      onShowToast(`Scénario « ${adaptedScenario.title} » adapté vers ${activeModeMeta.shortLabel}.`);
    } catch (err: any) {
      setApiError(err.message || 'Impossible d’adapter le scénario pré-fait.');
      setStep(1);
    } finally {
      setIsAdaptingScenario(false);
    }
  };

  // Étape 4 : Générer les trames de fond
  const handleGenerateHooks = async (skipSnapshot = false) => {
    if (!skipSnapshot && hookOptions.length > 0) {
      pushSnapshot('Regénération des trames de fond');
    }
    const sigAtStart = currentHooksInputSig;
    setIsLoadingHooks(true);
    try {
      const data = await postJson<{ hooks: StoryHookOption[] }>('/api/scenario/generate-hooks', {
        mode,
        tharneaDominancePct,
        includeTharneaCatalog,
        playerCount,
        startLevel,
        hasLevelUp,
        levelUps: hasLevelUp ? levelUps : [],
        sessionCount,
        sessionDurationHours,
        genreMix,
        customThemePrompt: customThemePrompt.trim(),
      });
      const batchTs = Date.now();
      const hooks = (Array.isArray(data.hooks) ? data.hooks : []).map((h, idx) => ({
        ...h,
        id: `hook_${batchTs}_${idx}_${String(h?.id || 'h').replace(/[^a-zA-Z0-9_-]/g, '')}`,
      }));
      setHookOptions(hooks);
      setLastHooksInputSig(sigAtStart);
      if (hooks.length > 0) {
        setSelectedHook(hooks[0]);
      }
      onShowToast(`${hooks.length} trames de fond générées.`);
    } catch (err: any) {
      setApiError(err.message || 'Impossible de générer les trames de fond.');
    } finally {
      setIsLoadingHooks(false);
    }
  };

  // Étape 5 : Générer des suggestions de Super Méchant & Accolytes liées à la trame
  const handleGenerateAntagonists = async () => {
    if (!selectedHook) {
      setApiError('Sélectionnez ou rédigez d’abord une trame de fond à l’étape 4.');
      return;
    }
    if (aiVillains.length > 0 || aiMinions.length > 0) {
      pushSnapshot('Regénération des antagonistes');
    }
    setIsLoadingAntagonists(true);
    try {
      const data = await postJson<{
        villains: VillainArchetype[];
        minions: MinionTypeOption[];
      }>('/api/scenario/generate-antagonists', {
        mode,
        tharneaDominancePct,
        includeTharneaCatalog,
        startLevel,
        genreMix,
        selectedHook,
      });
      const batchTs = Date.now();
      const villains = (Array.isArray(data.villains) ? data.villains : []).map((v, idx) => ({
        ...v,
        id: `ai_v_${batchTs}_${idx}_${String(v.id || 'v').replace(/[^a-zA-Z0-9_-]/g, '')}`,
      }));
      const minions = (Array.isArray(data.minions) ? data.minions : []).map((m, idx) => ({
        ...m,
        id: `ai_m_${batchTs}_${idx}_${String(m.id || 'm').replace(/[^a-zA-Z0-9_-]/g, '')}`,
      }));
      setAiVillains(villains);
      setAiMinions(minions);
      if (villains.length > 0) setSelectedVillain(villains[0]);
      if (minions.length > 0) setSelectedMinions([minions[0]]);
      onShowToast('Suggestions d’antagonistes et d’accolytes générées.');
    } catch (err: any) {
      setApiError(err.message || 'Impossible de générer les antagonistes.');
    } finally {
      setIsLoadingAntagonists(false);
    }
  };

  // Étape 6 : Générer les propositions de groupe, situation, but commun & buts individuels
  const handleGenerateGroupPremises = async (skipSnapshot = false) => {
    if (!skipSnapshot && groupPremises.length > 0) {
      pushSnapshot('Regénération des concepts de groupe');
    }
    setIsLoadingPremises(true);
    try {
      const data = await postJson<{ premises: GroupPremiseOption[] }>(
        '/api/scenario/generate-group-premises',
        {
          mode,
          tharneaDominancePct,
          includeTharneaCatalog,
          playerCount,
          pjSlots,
          genreMix,
          selectedHook,
          selectedVillain,
          selectedMinions,
        }
      );
      const batchTs = Date.now();
      const premises = (Array.isArray(data.premises) ? data.premises : []).map((p, idx) => ({
        ...p,
        id: `prem_${batchTs}_${idx}_${String(p?.id || 'p').replace(/[^a-zA-Z0-9_-]/g, '')}`,
      }));
      setGroupPremises(premises);
      if (premises.length > 0) {
        applyGroupPremise(premises[0]);
      }
      onShowToast(`${premises.length} propositions de groupe et d’objectifs générées.`);
    } catch (err: any) {
      setApiError(err.message || 'Impossible de générer les concepts de groupe.');
    } finally {
      setIsLoadingPremises(false);
    }
  };

  const applyGroupPremise = (premise: GroupPremiseOption) => {
    setSelectedPremiseId(premise.id);
    setGroupType(premise.groupType);
    setOpeningSituation(premise.openingSituation);
    setSharedGoal(premise.sharedGoal);
    setPjGoals(
      pjSlots.map((slot, idx) => ({
        id: slot.id,
        pjName: slot.name || `Héros ${idx + 1}`,
        raceLabel: slot.raceLabel || '',
        profilLabel: slot.profilLabel || '',
        archetypeHint: slot.archetypeHint || '',
        personalGoal:
          premise.pjGoals?.[idx] ||
          `Découvrir un secret personnel lié à ${selectedHook?.title || 'l’intrigue'}.`,
      }))
    );
  };

  // Étape 7 : Génération complète du scénario MJ (ou nouveau tirage)
  const runGenerateScenario = async (variationSeed?: string) => {
    pushSnapshot(variationSeed ? 'Nouveau tirage du scénario MJ' : 'Génération du scénario MJ');
    setIsGeneratingScenario(true);
    try {
      const payload = await postJson<Omit<GeneratedScenario, 'id' | 'createdAt' | 'mode' | 'pjGoals'>>(
        '/api/scenario/generate-scenario',
        {
          mode,
          tharneaDominancePct,
          includeTharneaCatalog,
          playerCount,
          startLevel,
          hasLevelUp,
          levelUps: hasLevelUp ? levelUps : [],
          sessionCount,
          sessionDurationHours,
          genreMix,
          selectedHook,
          selectedVillain,
          selectedMinions,
          customMinionNote,
          groupType,
          openingSituation,
          sharedGoal,
          pjGoals,
          ...(variationSeed ? { variationSeed } : {}),
        },
        75000
      );

      const fullScenario: GeneratedScenario = {
        ...payload,
        id: `scen_${Date.now()}`,
        createdAt: Date.now(),
        mode,
        ...(mode === 'cof_tharnea' ? { tharneaDominancePct, includeTharneaCatalog } : {}),
        genreMix: { ...genreMix },
        pjGoals: [...pjGoals],
      };

      setGeneratedScenario(fullScenario);
      setGeneratedNpcs([]);
      setGeneratedCombatants([]);
      const updatedList = [fullScenario, ...savedScenarios.filter((s) => s.id !== fullScenario.id)];
      onUpdateSavedScenarios(updatedList);
      setStep(7);
      onShowToast(
        variationSeed
          ? 'Nouveau tirage du scénario généré et sauvegardé.'
          : 'Scénario MJ complet généré et sauvegardé.'
      );
    } catch (err: any) {
      setApiError(err.message || 'Impossible de générer le scénario.');
    } finally {
      setIsGeneratingScenario(false);
    }
  };

  const handleGenerateFullScenario = () => runGenerateScenario();
  const handleRegenerateScenario = () => runGenerateScenario(`reroll_${Date.now()}`);

  // Génération d'une suite ou quête secondaire depuis un dénouement
  const handleGenerateSequel = async (params: {
    outcome: string;
    description: string;
    customNote: string;
    sessionCount: number;
    sessionDurationHours: number;
  }) => {
    if (!generatedScenario) return;
    pushSnapshot(`Suite de « ${generatedScenario.title} »`);
    setIsGeneratingSequel(true);
    window.scrollTo(0, 0);
    try {
      const payload = await postJson<
        Omit<GeneratedScenario, 'id' | 'createdAt' | 'mode' | 'pjGoals'>
      >(
        '/api/scenario/generate-sequel',
        {
          previousScenario: generatedScenario,
          selectedOutcome: params.outcome,
          selectedOutcomeDescription: params.description,
          customFollowUpNote: params.customNote,
          sessionCount: params.sessionCount,
          sessionDurationHours: params.sessionDurationHours,
          mode: generatedScenario.mode,
          tharneaDominancePct: generatedScenario.tharneaDominancePct ?? tharneaDominancePct,
          includeTharneaCatalog:
            generatedScenario.includeTharneaCatalog ?? includeTharneaCatalog,
          genreMix: generatedScenario.genreMix || genreMix,
        },
        75000
      );

      const sequelScenario: GeneratedScenario = {
        ...payload,
        id: `scen_${Date.now()}`,
        createdAt: Date.now(),
        mode: generatedScenario.mode,
        ...(generatedScenario.mode === 'cof_tharnea'
          ? {
              tharneaDominancePct: generatedScenario.tharneaDominancePct ?? tharneaDominancePct,
              includeTharneaCatalog:
                generatedScenario.includeTharneaCatalog ?? includeTharneaCatalog,
            }
          : {}),
        genreMix: generatedScenario.genreMix
          ? { ...generatedScenario.genreMix }
          : { ...genreMix },
        pjGoals: [...generatedScenario.pjGoals],
        parentScenarioId: generatedScenario.id,
        parentScenarioTitle: generatedScenario.title,
        sequelOriginOutcome: params.outcome,
      };

      setGeneratedScenario(sequelScenario);
      setGeneratedNpcs([]);
      setGeneratedCombatants([]);
      const updatedList = [sequelScenario, ...savedScenarios];
      onUpdateSavedScenarios(updatedList);
      setStep(7);
      onShowToast(`Suite « ${sequelScenario.title} » générée et sauvegardée.`);
    } catch (err: any) {
      setApiError(err.message || 'Impossible de générer la suite du scénario.');
    } finally {
      setIsGeneratingSequel(false);
    }
  };

  // Étape 8 : Génération du JSON technique des PNJ présents
  const handleGenerateNpcsJson = async () => {
    if (!generatedScenario) return;
    setIsGeneratingNpcs(true);
    setStep(8);
    try {
      if (generatedScenario.mode !== mode) {
        onSelectScenarioMode(generatedScenario.mode);
      }

      const data = await postJson<{ npcs: RawGeneratedNpcPayload[] }>(
        '/api/scenario/generate-npcs',
        {
          mode: generatedScenario.mode,
          tharneaDominancePct: generatedScenario.tharneaDominancePct ?? tharneaDominancePct,
          includeTharneaCatalog:
            generatedScenario.includeTharneaCatalog ?? includeTharneaCatalog,
          scenarioTitle: generatedScenario.title,
          npcBriefs: generatedScenario.npcBriefs,
          availableRaces: db.races.map((r) => ({ id: r.id, n: r.n })),
          availableProfils: db.profils.map((p) => ({ id: p.id, n: p.n })),
        }
      );

      const rawNpcs = Array.isArray(data.npcs) ? data.npcs : [];
      const { characters, combatants } = materializeGeneratedNpcs(
        rawNpcs,
        generatedScenario.mode
      );

      setGeneratedNpcs(characters);
      setGeneratedCombatants(combatants);

      const updatedScenario: GeneratedScenario = {
        ...generatedScenario,
        generatedNpcsJson: characters,
      };
      setGeneratedScenario(updatedScenario);
      onUpdateSavedScenarios(
        savedScenarios.map((s) => (s.id === updatedScenario.id ? updatedScenario : s))
      );

      onShowToast(`${characters.length} PNJ convertis en fiches JSON Chroniques Oubliées.`);
    } catch (err: any) {
      setApiError(err.message || 'Impossible de générer le JSON des PNJ.');
    } finally {
      setIsGeneratingNpcs(false);
    }
  };

  const handleLoadSavedScenario = (scen: GeneratedScenario) => {
    pushSnapshot(`Ouverture de "${scen.title}"`);
    if (scen.mode !== mode) {
      skipModeResetRef.current = true;
    }
    onSelectScenarioMode(scen.mode);
    setGeneratedScenario(scen);
    if (typeof scen.tharneaDominancePct === 'number') {
      setTharneaDominancePct(scen.tharneaDominancePct);
    }
    if (typeof scen.includeTharneaCatalog === 'boolean') {
      setIncludeTharneaCatalog(scen.includeTharneaCatalog);
    }
    if (scen.genreMix) {
      setGenreMix({ ...DEFAULT_GENRE_MIX, ...scen.genreMix });
    }
    if (scen.generatedNpcsJson?.length) {
      setGeneratedNpcs(scen.generatedNpcsJson);
      setGeneratedCombatants(
        scen.generatedNpcsJson.map((c) => ({
          id: `c_${c.id}`,
          n: c.name,
          isPj: c.rolePnj !== 'Ennemi',
          isPnj: true,
          hp: c.hp,
          hpMax: c.hpMaxManual || c.hp,
          def: 12 + getMod((c.base?.DEX || 10) + (c.rb?.DEX || 0)),
          baseInit: (c.base?.DEX || 10) + (c.rb?.DEX || 0),
          init: (c.base?.DEX || 10) + (c.rb?.DEX || 0),
          notes: c.persoTraits || '',
          pjRefId: c.id,
          etats: [],
        }))
      );
    } else {
      setGeneratedNpcs([]);
      setGeneratedCombatants([]);
    }
    onCloseLibrary();
    setStep(7);
    onShowToast(`Scénario "${scen.title}" chargé.`);
  };

  const handleDeleteSavedScenario = (id: string) => {
    pushSnapshot('Suppression de scénario');
    const next = savedScenarios.filter((s) => s.id !== id);
    onUpdateSavedScenarios(next);
    if (generatedScenario?.id === id) {
      setGeneratedScenario(null);
    }
    onShowToast('Scénario supprimé de la bibliothèque.');
  };

  const availableVillainsList = useMemo(() => {
    const modeDefaults = DEFAULT_VILLAINS_BY_MODE[mode] || [];
    const cofDefaults = DEFAULT_VILLAINS_BY_MODE.cof || [];
    const defaults =
      mode === 'cof_tharnea'
        ? tharneaDominancePct <= 35
          ? [...cofDefaults, ...(tharneaDominancePct > 0 || includeTharneaCatalog ? modeDefaults : [])]
          : [...modeDefaults, ...cofDefaults]
        : modeDefaults;
    const merged = [...aiVillains, ...defaults];
    const seen = new Set<string>();
    return merged.filter((v) => {
      const key = `${v.id}::${v.name.trim().toLowerCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [aiVillains, mode, tharneaDominancePct, includeTharneaCatalog]);

  const availableMinionsList = useMemo(() => {
    const modeDefaults = DEFAULT_MINIONS_BY_MODE[mode] || [];
    const cofDefaults = DEFAULT_MINIONS_BY_MODE.cof || [];
    const defaults =
      mode === 'cof_tharnea'
        ? tharneaDominancePct <= 35
          ? [...cofDefaults, ...(tharneaDominancePct > 0 || includeTharneaCatalog ? modeDefaults : [])]
          : [...modeDefaults, ...cofDefaults]
        : modeDefaults;
    const merged = [...customMinions, ...aiMinions, ...defaults];
    const seenIds = new Set<string>();
    const seenLabels = new Set<string>();
    return merged.filter((m) => {
      const idKey = m.id.trim().toLowerCase();
      const labelKey = m.label.trim().toLowerCase();
      if (seenIds.has(idKey) || seenLabels.has(labelKey)) return false;
      seenIds.add(idKey);
      seenLabels.add(labelKey);
      return true;
    });
  }, [customMinions, aiMinions, mode]);

  const isMinionSelected = (minion: MinionTypeOption) => {
    const targetLabel = minion.label.trim().toLowerCase();
    return selectedMinions.some(
      (m) => m.id === minion.id || m.label.trim().toLowerCase() === targetLabel
    );
  };

  const toggleMinion = (minion: MinionTypeOption) => {
    const targetLabel = minion.label.trim().toLowerCase();
    setSelectedMinions((prev) => {
      const exists = prev.some(
        (m) => m.id === minion.id || m.label.trim().toLowerCase() === targetLabel
      );
      if (exists) {
        return prev.filter(
          (m) => m.id !== minion.id && m.label.trim().toLowerCase() !== targetLabel
        );
      }
      return [...prev, minion];
    });
  };

  const handleAddCustomMinion = () => {
    const label = customMinionInput.trim();
    if (!label) return;
    pushSnapshot('Ajout d’un type d’accolyte personnalisé');
    const existing = availableMinionsList.find(
      (m) => m.label.trim().toLowerCase() === label.toLowerCase()
    );
    if (existing) {
      if (!isMinionSelected(existing)) {
        setSelectedMinions((prev) => [...prev, existing]);
      }
      setCustomMinionInput('');
      return;
    }
    const newMinion: MinionTypeOption = {
      id: `custom_m_${Date.now()}`,
      label,
      description: 'Type d’accolyte personnalisé ajouté par le MJ.',
    };
    setCustomMinions((prev) => [newMinion, ...prev]);
    setSelectedMinions((prev) => [...prev, newMinion]);
    setCustomMinionInput('');
    onShowToast(`Accolyte « ${label} » ajouté et coché.`);
  };

  const npcsJsonString = useMemo(
    () => JSON.stringify(generatedNpcs, null, 2),
    [generatedNpcs]
  );

  const handleCopyNpcsJson = () => {
    navigator.clipboard
      ?.writeText(npcsJsonString)
      .then(() => onShowToast('JSON des PNJ copié dans le presse-papiers.'))
      .catch(() => onShowToast('Échec de la copie automatique.'));
  };

  const handleDownloadNpcsJson = () => {
    const blob = new Blob([npcsJsonString], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const baseName = (generatedScenario?.title || 'PNJ_Scenario').replace(/[^a-zA-Z0-9_-]+/g, '_');
    a.download = `${baseName}_PNJ.json`;
    a.click();
    URL.revokeObjectURL(url);
    onShowToast('Fichier JSON des PNJ téléchargé.');
  };

  const activeModeMeta = SCENARIO_MODES.find((m) => m.id === mode) || SCENARIO_MODES[0];

  return (
    <div className="max-w-6xl mx-auto py-3 sm:py-5 space-y-5">
      {/* Bibliothèque de scénarios sauvegardés */}
      {showLibrary && savedScenarios.length > 0 && (
        <div className="rounded-xl border border-[var(--co-border)] bg-[var(--co-panel)] p-4 sm:p-5 space-y-3 no-print">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-serif-co text-base font-bold text-[var(--co-accent-bright)]">
              Scénarios enregistrés ({savedScenarios.length})
            </h3>
            <div className="flex items-center gap-3">
              <label className="px-2.5 py-1 rounded-md border border-[var(--co-border)] bg-[var(--co-sub)] hover:bg-[var(--co-elev)] text-xs font-semibold text-[var(--co-text)] flex items-center gap-1.5 cursor-pointer">
                <FileUp className="w-3.5 h-3.5" />
                <span>Importer .json</span>
                <input
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={handleImportScenarioFile}
                />
              </label>
              <button
                type="button"
                onClick={onCloseLibrary}
                className="text-xs text-[var(--co-muted)] hover:text-[var(--co-text)] cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {savedScenarios.map((sc) => {
              const mLabel = SCENARIO_MODES.find((m) => m.id === sc.mode)?.shortLabel || sc.mode;
              return (
                <div
                  key={sc.id}
                  className="rounded-lg border border-[var(--co-border-subtle)] bg-[var(--co-inset)] p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="text-xs text-[var(--co-muted)]">
                      {mLabel} · {sc.sessions.length} séance(s) · {sc.npcBriefs.length} PNJ
                      {sc.generatedNpcsJson?.length ? ` · JSON PNJ prêt` : ''}
                    </div>
                    <div className="font-serif-co text-sm font-bold text-[var(--co-text)] truncate">
                      {sc.title}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleLoadSavedScenario(sc)}
                      className="px-3 py-1.5 rounded-md bg-[var(--co-accent)] text-[var(--co-accent-fg)] text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      Ouvrir
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadSavedScenarioJson(sc)}
                      className="p-1.5 rounded-md border border-[var(--co-border)] text-[var(--co-muted)] hover:text-[var(--co-accent-bright)] cursor-pointer"
                      title="Sauvegarder ce scénario en JSON"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSavedScenario(sc.id)}
                      className="p-1.5 rounded-md border border-[var(--co-border)] text-[var(--co-muted)] hover:text-red-400 cursor-pointer"
                      title="Supprimer ce scénario"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Résumé rapide du contexte actif + Barre de progression des 8 étapes */}
      <div className="space-y-3 no-print">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[var(--co-muted)]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[var(--co-accent-bright)]">
              {activeModeMeta.label}
              {mode === 'cof_tharnea'
                ? ` (${tharneaDominancePct}% Tharnéa / ${100 - tharneaDominancePct}% Fantasy)`
                : ''}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{playerCount} PJ</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">Départ Niv. {startLevel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {sessionCount} séance{sessionCount > 1 ? 's' : ''} de {sessionDurationHours}h
            </span>
            {totalGenrePct > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Dosage {totalGenrePct}%{remainingFreePct > 0 ? ` (+${remainingFreePct}% libre)` : ''}
                </span>
              </>
            )}
          </div>
        </div>

        <nav
          aria-label="Étapes de création de scénario"
          className="rounded-xl border border-[var(--co-border)] bg-[var(--co-panel)] p-2 overflow-x-auto"
        >
          <ol className="flex items-center gap-1 min-w-max">
            {STEP_LABELS.map((item) => {
              const isActive = step === item.id;
              const isDisabled =
                (item.id === 7 && !generatedScenario) ||
                (item.id === 8 && !generatedScenario);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    disabled={isDisabled}
                    onClick={() => {
                      goToStep(item.id);
                      if (item.id === 4 && hookOptions.length === 0 && !isLoadingHooks) {
                        handleGenerateHooks(true);
                      }
                    }}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      isActive
                        ? 'bg-[var(--co-accent)] text-[var(--co-accent-fg)]'
                        : 'text-[var(--co-muted)] hover:text-[var(--co-text)] hover:bg-[var(--co-sub)]'
                    }`}
                  >
                    <span className="font-mono tabular-nums font-bold">0{item.id}.</span>
                    <span>{item.title}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>

      {/* Bandeau info hébergement statique (GitHub Pages) / configuration serveur API */}
      {(isStaticGithubHost || showApiConfig || !!apiBaseUrl) && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-3.5 text-xs text-amber-100 space-y-2.5 no-print">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <p className="font-bold text-amber-200">
                {apiBaseUrl
                  ? `Serveur API externe connecté : ${apiBaseUrl}`
                  : 'Mode consultation locale (GitHub Pages sans serveur IA)'}
              </p>
              <p className="text-[11px] text-amber-200/85">
                {apiBaseUrl
                  ? 'Les requêtes IA sont envoyées vers ce serveur Node externe.'
                  : 'L’interface, vos scénarios enregistrés et l’export PDF fonctionnent ici. Pour générer avec l’IA, ouvrez directement votre URL AI Studio partagée dans le navigateur, ou connectez un serveur Node public (Render, Railway, Cloud Run…) :'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {apiBaseUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setApiBaseUrl('');
                    setApiUrlDraft('');
                    try {
                      localStorage.removeItem(STORAGE_API_BASE_KEY);
                    } catch {}
                    setApiError(null);
                    onShowToast('Serveur API externe déconnecté.');
                  }}
                  className="px-2.5 py-1 rounded-md border border-red-400/40 bg-red-950/40 hover:bg-red-900/50 text-[11px] font-semibold text-red-200 cursor-pointer"
                >
                  Effacer
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowApiConfig((v) => !v)}
                className="px-2.5 py-1 rounded-md border border-amber-400/50 bg-amber-900/40 hover:bg-amber-900/70 text-[11px] font-semibold cursor-pointer shrink-0"
              >
                {showApiConfig ? 'Masquer' : apiBaseUrl ? 'Modifier' : 'Configurer un serveur API'}
              </button>
            </div>
          </div>
          {showApiConfig && (
            <div className="space-y-2 pt-1">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="url"
                  value={apiUrlDraft}
                  onChange={(e) => setApiUrlDraft(e.target.value)}
                  placeholder="https://mon-serveur-scenarios.onrender.com"
                  className="flex-1 px-3 py-1.5 rounded-lg bg-[var(--co-inset)] border border-[var(--co-border)] text-xs text-[var(--co-text)]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const cleaned = unwrapGoogleRedirectUrl(apiUrlDraft);
                    if (cleaned && !/^https?:\/\//i.test(cleaned)) {
                      onShowToast('L’URL du serveur doit commencer par http:// ou https://');
                      return;
                    }
                    if (cleaned && isAiStudioProxyHost(cleaned)) {
                      setApiUrlDraft(cleaned);
                      setApiError(
                        'Cette adresse AI Studio (ais-dev / ais-pre) est protégée par votre compte Google : elle ne peut pas servir d’API depuis GitHub Pages (cela déclenche « Failed to fetch »). Ouvrez plutôt cette adresse directement dans un nouvel onglet pour utiliser l’application complète.'
                      );
                      return;
                    }
                    setApiBaseUrl(cleaned);
                    try {
                      if (cleaned) localStorage.setItem(STORAGE_API_BASE_KEY, cleaned);
                      else localStorage.removeItem(STORAGE_API_BASE_KEY);
                    } catch {}
                    setApiError(null);
                    onShowToast(cleaned ? 'Serveur API enregistré.' : 'URL serveur réinitialisée.');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#1a1208] text-xs font-bold cursor-pointer shrink-0"
                >
                  Enregistrer
                </button>
              </div>
              {apiUrlDraft.trim() && isAiStudioProxyHost(apiUrlDraft) && (
                <p className="text-[11px] text-amber-200">
                  Astuce : ouvrez directement{' '}
                  <a
                    href={unwrapGoogleRedirectUrl(apiUrlDraft)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline font-bold text-white"
                  >
                    {unwrapGoogleRedirectUrl(apiUrlDraft)}
                  </a>{' '}
                  dans un onglet (et installez l’appli depuis là-bas) au lieu de la coller ici.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Affichage des erreurs API */}
      {apiError && (
        <div className="rounded-xl border border-red-500/50 bg-red-950/40 p-4 flex items-start justify-between gap-3 text-xs text-red-200 no-print">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-red-100">Erreur lors de la génération</p>
              <p className="mt-0.5 text-red-200/90">{apiError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setApiError(null)}
            className="text-red-300 hover:text-white text-xs font-semibold cursor-pointer shrink-0"
          >
            Fermer
          </button>
        </div>
      )}

      {/* ÉTAPE 1 : CHOIX DU MODE / UNIVERS */}
      {step === 1 && (
        <section className="rounded-xl border border-[var(--co-border)] bg-[var(--co-panel)] p-5 sm:p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="font-serif-co text-xl font-bold text-[var(--co-accent-bright)]">
              01. Choisissez le mode et l’univers du scénario
            </h2>
            <p className="text-xs sm:text-sm text-[var(--co-text-soft)]">
              La sélection ajuste automatiquement le thème visuel, les règles, les races/origines, les profils et les PNJ générés.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SCENARIO_MODES.map((m) => {
              const selected = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleChooseMode(m.id)}
                  className={`text-left rounded-xl border p-5 transition-all cursor-pointer space-y-2.5 ${
                    selected
                      ? 'border-[var(--co-accent)] bg-[var(--co-accent-bg)]'
                      : 'border-[var(--co-border)] bg-[var(--co-inset)] hover:border-[var(--co-border-strong)] hover:bg-[var(--co-sub)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-serif-co text-base font-bold text-[var(--co-accent-bright)]">
                      {m.label}
                    </h3>
                    {selected && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--co-accent-bright)]">
                        <Check className="w-4 h-4" /> Actif
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-[var(--co-text)]">{m.tagline}</p>
                  <p className="text-xs text-[var(--co-text-soft)] leading-relaxed">
                    {m.description}
                  </p>
                  <div className="text-[11px] text-[var(--co-muted)] pt-1">{m.rulesHint}</div>
                </button>
              );
            })}
          </div>

          {mode === 'cof_tharnea' && (
            <div className="rounded-xl border border-[#b8389e] bg-[#261123]/70 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-serif-co text-sm sm:text-base font-bold text-[#f5c2ef]">
                    Dominance narrative : Fantasy vs Tharnéa
                  </h3>
                  <p className="text-xs text-[#c9b99b]">
                    {tharneaDominancePct === 0
                      ? 'À 0% Tharnéa : le récit et l’intrigue sont 100% Fantasy classique des Terres d’Osgild.'
                      : tharneaDominancePct <= 35
                      ? `Récit très majoritairement Fantasy (${100 - tharneaDominancePct}%), avec de discrètes touches Tharnéa (${tharneaDominancePct}%).`
                      : tharneaDominancePct <= 64
                      ? `Équilibre narratif entre Fantasy d’Osgild (${100 - tharneaDominancePct}%) et mystères de Tharnéa (${tharneaDominancePct}%).`
                      : `Dominante Tharnéa (${tharneaDominancePct}%) : horreur arcanique et Codex de l’Obscure au premier plan.`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { label: '0% (100% Fantasy)', val: 0 },
                    { label: '20% Tharnéa', val: 20 },
                    { label: '50% / 50%', val: 50 },
                    { label: '75% Tharnéa', val: 75 },
                    { label: '100% Tharnéa', val: 100 },
                  ].map((preset) => (
                    <button
                      key={preset.val}
                      type="button"
                      onClick={() => updateTharneaDominance(preset.val)}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer border transition-colors ${
                        tharneaDominancePct === preset.val
                          ? 'bg-[#b8389e] border-[#f5c2ef] text-white'
                          : 'bg-[#181410] border-[#782966] text-[#f5c2ef] hover:bg-[#361631]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                <div className="md:col-span-3 flex items-center justify-between md:justify-start gap-2">
                  <span className="text-xs font-bold text-[#f3d48d]">Fantasy</span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={100 - tharneaDominancePct}
                      onChange={(e) => {
                        const fanVal = Math.max(0, Math.min(100, parseInt(e.target.value, 10) || 0));
                        updateTharneaDominance(100 - fanVal, true);
                      }}
                      aria-label="Pourcentage de dominance Fantasy"
                      className="w-14 px-2 py-1 rounded bg-[#181410] border border-[#782966] text-right text-xs font-mono tabular-nums font-bold text-[#f3d48d] outline-none"
                    />
                    <span className="text-xs font-mono text-[#c9b99b]">%</span>
                  </div>
                </div>

                <div className="md:col-span-6 space-y-1.5">
                  <div className="h-2.5 w-full rounded-full overflow-hidden flex border border-[#782966] bg-[#181410]">
                    <div
                      style={{ width: `${100 - tharneaDominancePct}%` }}
                      className="h-full bg-[#d4a84a] transition-all duration-150"
                    />
                    <div
                      style={{ width: `${tharneaDominancePct}%` }}
                      className="h-full bg-[#e879f9] transition-all duration-150"
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={tharneaDominancePct}
                    onChange={(e) => updateTharneaDominance(parseInt(e.target.value, 10) || 0, true)}
                    aria-label="Curseur d'équilibre entre Fantasy et Tharnéa"
                    className="slider-ctrl"
                  />
                </div>

                <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-2">
                  <span className="text-xs font-bold text-[#f5c2ef]">Tharnéa</span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={tharneaDominancePct}
                      onChange={(e) => updateTharneaDominance(parseInt(e.target.value, 10) || 0, true)}
                      aria-label="Pourcentage de dominance Tharnéa"
                      className="w-14 px-2 py-1 rounded bg-[#181410] border border-[#782966] text-right text-xs font-mono tabular-nums font-bold text-[#f5c2ef] outline-none"
                    />
                    <span className="text-xs font-mono text-[#c9b99b]">%</span>
                  </div>
                </div>
              </div>

              <label className="flex items-start gap-2.5 pt-2 border-t border-[#782966]/60 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeTharneaCatalog}
                  onChange={(e) => {
                    pushSnapshot('Accès catalogue & bestiaire Tharnéa');
                    setIncludeTharneaCatalog(e.target.checked);
                  }}
                  className="mt-0.5 accent-[#e879f9] cursor-pointer"
                />
                <span className="text-xs text-[#ede3d1] leading-snug">
                  <strong className="text-[#f5c2ef]">
                    Prendre en compte les sorts, le catalogue d’artéfacts/objets et les monstres de Tharnéa
                  </strong>{' '}
                  <span className="text-[#c9b99b]">
                    (même si l’intrigue est à 0% Tharnéa : le récit reste 100% Fantasy d’Osgild tout en autorisant sorts, trésors et créatures du supplément).
                  </span>
                </span>
              </label>
            </div>
          )}

          {/* Déposer & Adapter un scénario pré-fait */}
          <div className="rounded-xl border border-[var(--co-border)] bg-[var(--co-inset)] p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h3 className="font-serif-co text-sm sm:text-base font-bold text-[var(--co-accent-bright)]">
                  Vous avez déjà un scénario pré-fait ?
                </h3>
                <p className="text-xs text-[var(--co-text-soft)]">
                  Déposez un fichier ou collez votre scénario : l’outil le convertit directement vers l’univers « {activeModeMeta.shortLabel} » (tests, monstres, sorts, transitions MJ et fiches PNJ).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAdaptPanel((v) => !v)}
                className="px-3.5 py-2 rounded-lg border border-[var(--co-border-strong)] bg-[var(--co-sub)] hover:bg-[var(--co-elev)] text-xs font-bold text-[var(--co-accent-bright)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileUp className="w-3.5 h-3.5" />
                <span>{showAdaptPanel ? 'Masquer l’adaptateur' : 'Déposer & adapter un scénario'}</span>
              </button>
            </div>

            {showAdaptPanel && (
              <div className="pt-3 border-t border-[var(--co-border-subtle)] space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[var(--co-text)] block mb-1">
                      Titre du scénario source (optionnel)
                    </label>
                    <input
                      type="text"
                      value={adaptTitle}
                      onChange={(e) => setAdaptTitle(e.target.value)}
                      placeholder="Ex : La Crypte des Murmures (D&D / PDF / Notes persos)"
                      className="w-full px-3 py-2 rounded-lg bg-[var(--co-sub)] border border-[var(--co-border)] text-xs text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
                    />
                  </div>
                  <div className="flex items-end">
                    <label className="w-full px-3.5 py-2 rounded-lg border border-dashed border-[var(--co-border-strong)] bg-[var(--co-sub)] hover:bg-[var(--co-elev)] text-xs font-semibold text-[var(--co-accent-bright)] flex items-center justify-center gap-2 cursor-pointer">
                      <FileUp className="w-4 h-4 shrink-0" />
                      <span>Importer un fichier (.txt, .md, .json)</span>
                      <input
                        type="file"
                        accept=".txt,.md,.markdown,.json"
                        className="hidden"
                        onChange={handleAdaptFileUpload}
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[var(--co-text)] block mb-1">
                    Contenu ou trame du scénario pré-fait à adapter vers {activeModeMeta.shortLabel}
                  </label>
                  <textarea
                    rows={6}
                    value={adaptRawText}
                    onChange={(e) => setAdaptRawText(e.target.value)}
                    placeholder="Collez ici votre scénario complet, vos notes de module ou votre synopsis (lieux, PNJ, scènes, monstres, objets)..."
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--co-sub)] border border-[var(--co-border)] text-xs text-[var(--co-text)] outline-none focus:border-[var(--co-accent)] leading-relaxed"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-[var(--co-muted)] block mb-1">
                      Nombre de PJ
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      value={playerCount}
                      onChange={(e) =>
                        setPlayerCount(Math.max(1, Math.min(8, parseInt(e.target.value, 10) || 4)))
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-[var(--co-sub)] border border-[var(--co-border)] text-xs font-mono tabular-nums text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-[var(--co-muted)] block mb-1">
                      Niveau cible
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={startLevel}
                      onChange={(e) =>
                        setStartLevel(Math.max(1, Math.min(20, parseInt(e.target.value, 10) || 1)))
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-[var(--co-sub)] border border-[var(--co-border)] text-xs font-mono tabular-nums text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-[var(--co-muted)] block mb-1">
                      Séances prévues
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      value={sessionCount}
                      onChange={(e) =>
                        setSessionCount(Math.max(1, Math.min(8, parseInt(e.target.value, 10) || 2)))
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-[var(--co-sub)] border border-[var(--co-border)] text-xs font-mono tabular-nums text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-[var(--co-muted)] block mb-1">
                      Durée / séance (h)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      value={sessionDurationHours}
                      onChange={(e) =>
                        setSessionDurationHours(
                          Math.max(1, Math.min(8, parseInt(e.target.value, 10) || 3))
                        )
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-[var(--co-sub)] border border-[var(--co-border)] text-xs font-mono tabular-nums text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[var(--co-text)] block mb-1">
                    Consigne d’adaptation (optionnel)
                  </label>
                  <input
                    type="text"
                    value={adaptNotes}
                    onChange={(e) => setAdaptNotes(e.target.value)}
                    placeholder="Ex : Conserver exactement la même histoire, convertir uniquement les monstres, sorts et DD ; ou transposer dans un manoir..."
                    className="w-full px-3.5 py-2 rounded-lg bg-[var(--co-sub)] border border-[var(--co-border)] text-xs text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-[11px] text-[var(--co-muted)]">
                    Génère directement le dossier MJ complet adapté à « {activeModeMeta.label} »
                    {mode === 'cof_tharnea' ? ` (${100 - tharneaDominancePct}% Fantasy / ${tharneaDominancePct}% Tharnéa)` : ''}.
                  </span>
                  <button
                    type="button"
                    onClick={handleAdaptScenario}
                    disabled={isAdaptingScenario || adaptRawText.trim().length < 20}
                    className="px-4 py-2.5 rounded-lg bg-[var(--co-accent)] hover:brightness-110 text-[var(--co-accent-fg)] text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-50"
                  >
                    {isAdaptingScenario ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Wand2 className="w-4 h-4" />
                    )}
                    <span>
                      {isAdaptingScenario
                        ? 'Adaptation en cours...'
                        : `Adapter vers ${activeModeMeta.shortLabel}`}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <label className="px-3.5 py-2 rounded-lg border border-[var(--co-border)] bg-[var(--co-sub)] hover:bg-[var(--co-elev)] text-xs font-semibold text-[var(--co-text-soft)] hover:text-[var(--co-text)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
              <FileUp className="w-3.5 h-3.5" />
              <span>Charger un scénario sauvegardé (.json)</span>
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={handleImportScenarioFile}
              />
            </label>
            <button
              type="button"
              onClick={() => goToStep(2)}
              className="px-5 py-2.5 rounded-lg bg-[var(--co-accent)] hover:brightness-110 text-[var(--co-accent-fg)] text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <span>Continuer vers PJ &amp; Séances</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* ÉTAPE 2 : NOMBRE DE PJ, NIVEAUX, PASSAGES DE NIVEAUX, SÉANCES & DURÉE */}
      {step === 2 && (
        <section className="rounded-xl border border-[var(--co-border)] bg-[var(--co-panel)] p-5 sm:p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-serif-co text-xl font-bold text-[var(--co-accent-bright)]">
                02. Groupe de PJ, progression &amp; format des séances
              </h2>
              <p className="text-xs sm:text-sm text-[var(--co-text-soft)]">
                Définissez le nombre de joueurs, leur niveau initial, les paliers de montée de niveau et le temps de jeu.
              </p>
            </div>
            <label className="px-3.5 py-2 rounded-lg border border-[var(--co-border)] bg-[var(--co-sub)] hover:bg-[var(--co-elev)] text-xs font-semibold text-[var(--co-accent-bright)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0">
              <FileUp className="w-3.5 h-3.5" />
              <span>Charger mes PJ (.json)</span>
              <input type="file" accept=".json" className="hidden" onChange={handleImportPjFile} />
            </label>
          </div>

          {/* Paramètres principaux en grille claire */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-lg border border-[var(--co-border)] bg-[var(--co-inset)] p-4 space-y-2.5">
              <label className="text-xs font-bold text-[var(--co-text)] block">
                Nombre de PJ
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[2, 3, 4, 5, 6].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      pushSnapshot('Nombre de PJ');
                      setPlayerCount(n);
                    }}
                    className={`px-3 py-1.5 rounded-md text-xs font-mono tabular-nums font-bold cursor-pointer ${
                      playerCount === n
                        ? 'bg-[var(--co-accent)] text-[var(--co-accent-fg)]'
                        : 'bg-[var(--co-sub)] text-[var(--co-text-soft)] hover:text-[var(--co-text)]'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={1}
                max={8}
                value={playerCount}
                onChange={(e) => {
                  pushSnapshot('Nombre de PJ', { debounceKey: 'pjcount' });
                  setPlayerCount(Math.max(1, Math.min(8, parseInt(e.target.value, 10) || 1)));
                }}
                className="w-full px-3 py-2 rounded-lg bg-[var(--co-sub)] border border-[var(--co-border)] text-xs font-mono tabular-nums text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
              />
            </div>

            <div className="rounded-lg border border-[var(--co-border)] bg-[var(--co-inset)] p-4 space-y-2.5">
              <label className="text-xs font-bold text-[var(--co-text)] block">
                Niveau de départ
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[1, 3, 5, 8, 10].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      pushSnapshot('Niveau de départ');
                      setStartLevel(lvl);
                    }}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-mono tabular-nums font-bold cursor-pointer ${
                      startLevel === lvl
                        ? 'bg-[var(--co-accent)] text-[var(--co-accent-fg)]'
                        : 'bg-[var(--co-sub)] text-[var(--co-text-soft)] hover:text-[var(--co-text)]'
                    }`}
                  >
                    Niv.{lvl}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={1}
                max={20}
                value={startLevel}
                onChange={(e) => {
                  pushSnapshot('Niveau de départ', { debounceKey: 'startlvl' });
                  setStartLevel(Math.max(1, Math.min(20, parseInt(e.target.value, 10) || 1)));
                }}
                className="w-full px-3 py-2 rounded-lg bg-[var(--co-sub)] border border-[var(--co-border)] text-xs font-mono tabular-nums text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
              />
            </div>

            <div className="rounded-lg border border-[var(--co-border)] bg-[var(--co-inset)] p-4 space-y-2.5">
              <label className="text-xs font-bold text-[var(--co-text)] block">
                Nombre de séances
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[1, 2, 3, 4, 6].map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => {
                      pushSnapshot('Nombre de séances');
                      setSessionCount(sc);
                    }}
                    className={`px-3 py-1.5 rounded-md text-xs font-mono tabular-nums font-bold cursor-pointer ${
                      sessionCount === sc
                        ? 'bg-[var(--co-accent)] text-[var(--co-accent-fg)]'
                        : 'bg-[var(--co-sub)] text-[var(--co-text-soft)] hover:text-[var(--co-text)]'
                    }`}
                  >
                    {sc}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={1}
                max={12}
                value={sessionCount}
                onChange={(e) => {
                  pushSnapshot('Nombre de séances', { debounceKey: 'sessions' });
                  setSessionCount(Math.max(1, Math.min(12, parseInt(e.target.value, 10) || 1)));
                }}
                className="w-full px-3 py-2 rounded-lg bg-[var(--co-sub)] border border-[var(--co-border)] text-xs font-mono tabular-nums text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
              />
            </div>

            <div className="rounded-lg border border-[var(--co-border)] bg-[var(--co-inset)] p-4 space-y-2.5">
              <label className="text-xs font-bold text-[var(--co-text)] block">
                Durée par séance (heures)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[2, 3, 4, 5].map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => {
                      pushSnapshot('Durée de séance');
                      setSessionDurationHours(h);
                    }}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-mono tabular-nums font-bold cursor-pointer ${
                      sessionDurationHours === h
                        ? 'bg-[var(--co-accent)] text-[var(--co-accent-fg)]'
                        : 'bg-[var(--co-sub)] text-[var(--co-text-soft)] hover:text-[var(--co-text)]'
                    }`}
                  >
                    {h}h
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={1}
                max={10}
                step={0.5}
                value={sessionDurationHours}
                onChange={(e) => {
                  pushSnapshot('Durée de séance', { debounceKey: 'duration' });
                  setSessionDurationHours(
                    Math.max(1, Math.min(10, parseFloat(e.target.value) || 3))
                  );
                }}
                className="w-full px-3 py-2 rounded-lg bg-[var(--co-sub)] border border-[var(--co-border)] text-xs font-mono tabular-nums text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
              />
            </div>
          </div>

          {/* Passages de niveau */}
          <div className="rounded-lg border border-[var(--co-border)] bg-[var(--co-inset)] p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[var(--co-text)] flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[var(--co-accent)]" />
                  <span>Passage de niveaux en cours de scénario</span>
                </h3>
                <p className="text-xs text-[var(--co-muted)] mt-0.5">
                  Indiquez si les PJ montent de niveau, combien de fois et à quel moment précis pour chaque palier.
                </p>
              </div>
              <div className="inline-flex items-center p-1 rounded-lg bg-[var(--co-panel)] border border-[var(--co-border)]">
                <button
                  type="button"
                  onClick={() => {
                    pushSnapshot('Passages de niveau');
                    setHasLevelUp(false);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    !hasLevelUp
                      ? 'bg-[var(--co-accent)] text-[var(--co-accent-fg)]'
                      : 'text-[var(--co-muted)] hover:text-[var(--co-text)]'
                  }`}
                >
                  Non (Niveau fixe)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    pushSnapshot('Passages de niveau');
                    setHasLevelUp(true);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    hasLevelUp
                      ? 'bg-[var(--co-accent)] text-[var(--co-accent-fg)]'
                      : 'text-[var(--co-muted)] hover:text-[var(--co-text)]'
                  }`}
                >
                  Oui (Passages de niveaux)
                </button>
              </div>
            </div>

            {hasLevelUp && (
              <div className="space-y-3 pt-2 border-t border-[var(--co-border-subtle)]">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="text-xs font-semibold text-[var(--co-text-soft)]">
                    Nombre de passages de niveaux prévus :
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => {
                          pushSnapshot('Nombre de passages de niveau');
                          setLevelUpCount(cnt);
                        }}
                        className={`px-2.5 py-1 rounded-md text-xs font-mono tabular-nums font-bold cursor-pointer ${
                          levelUpCount === cnt
                            ? 'bg-[var(--co-accent)] text-[var(--co-accent-fg)]'
                            : 'bg-[var(--co-sub)] text-[var(--co-text-soft)]'
                        }`}
                      >
                        +{cnt}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs text-[var(--co-muted)] font-mono tabular-nums">
                    Niveau final : {startLevel + levelUpCount}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {levelUps.map((lu, idx) => (
                    <div
                      key={lu.id}
                      className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center rounded-lg bg-[var(--co-sub)] border border-[var(--co-border-subtle)] p-3"
                    >
                      <div className="md:col-span-3 text-xs font-mono tabular-nums font-bold text-[var(--co-accent-bright)]">
                        Passage {idx + 1} : Niv. {lu.targetLevel - 1} → {lu.targetLevel}
                      </div>
                      <div className="md:col-span-4">
                        <select
                          value={
                            LEVEL_UP_TIMING_SUGGESTIONS.includes(lu.timing) ? lu.timing : '__custom'
                          }
                          onChange={(e) => {
                            if (e.target.value === '__custom') return;
                            const val = e.target.value;
                            setLevelUps((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, timing: val } : item))
                            );
                          }}
                          className="w-full px-2.5 py-1.5 rounded-md bg-[var(--co-inset)] border border-[var(--co-border)] text-xs text-[var(--co-text)] outline-none"
                        >
                          {LEVEL_UP_TIMING_SUGGESTIONS.map((sug) => (
                            <option key={sug} value={sug}>
                              {sug}
                            </option>
                          ))}
                          {!LEVEL_UP_TIMING_SUGGESTIONS.includes(lu.timing) && (
                            <option value="__custom">Moment personnalisé</option>
                          )}
                        </select>
                      </div>
                      <div className="md:col-span-5">
                        <input
                          type="text"
                          value={lu.timing}
                          onChange={(e) => {
                            const val = e.target.value;
                            setLevelUps((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, timing: val } : item))
                            );
                          }}
                          placeholder="Précisez le moment exact du passage de niveau..."
                          className="w-full px-3 py-1.5 rounded-md bg-[var(--co-inset)] border border-[var(--co-border)] text-xs text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Personnalisation des PJ : Nom, Race/Origine et Profil selon le mode actif */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--co-muted)]">
              Personnages du groupe (optionnel — adapte les épreuves et les buts individuels à chaque PJ)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {pjSlots.map((slot, idx) => {
                const raceFieldLabel =
                  mode === 'hp' ? 'Maison / Origine' : mode === 'coc' ? 'Origine' : 'Race';
                const profilFieldLabel = mode === 'hp' ? 'Profil / Cursus' : 'Profil';
                return (
                  <div
                    key={slot.id}
                    className="rounded-lg border border-[var(--co-border-subtle)] bg-[var(--co-inset)] p-3 space-y-2"
                  >
                    <div className="text-[11px] font-mono tabular-nums font-bold text-[var(--co-accent-bright)]">
                      PJ {idx + 1}
                    </div>
                    <input
                      type="text"
                      value={slot.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPjSlots((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, name: val } : s))
                        );
                      }}
                      placeholder={`Nom du PJ ${idx + 1}`}
                      className="w-full px-2.5 py-1.5 rounded-md bg-[var(--co-sub)] border border-[var(--co-border)] text-xs font-semibold text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
                    />

                    <div>
                      <label className="text-[10px] font-semibold text-[var(--co-muted)] block mb-0.5">
                        {raceFieldLabel}
                      </label>
                      <select
                        value={slot.raceId || ''}
                        onChange={(e) => {
                          const selectedId = e.target.value;
                          const raceObj = db.races.find((r) => r.id === selectedId);
                          setPjSlots((prev) =>
                            prev.map((s, i) =>
                              i === idx
                                ? {
                                    ...s,
                                    raceId: selectedId,
                                    raceLabel: raceObj?.n || '',
                                  }
                                : s
                            )
                          );
                        }}
                        aria-label={`${raceFieldLabel} pour PJ ${idx + 1}`}
                        className="w-full px-2 py-1.5 rounded-md bg-[var(--co-sub)] border border-[var(--co-border)] text-xs text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
                      >
                        <option value="">— Au choix / Libre —</option>
                        {db.races.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.n}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-semibold text-[var(--co-muted)] block mb-0.5">
                        {profilFieldLabel}
                      </label>
                      <select
                        value={slot.profilId || ''}
                        onChange={(e) => {
                          const selectedId = e.target.value;
                          const profilObj = db.profils.find((p) => p.id === selectedId);
                          setPjSlots((prev) =>
                            prev.map((s, i) =>
                              i === idx
                                ? {
                                    ...s,
                                    profilId: selectedId,
                                    profilLabel: profilObj?.n || '',
                                  }
                                : s
                            )
                          );
                        }}
                        aria-label={`${profilFieldLabel} pour PJ ${idx + 1}`}
                        className="w-full px-2 py-1.5 rounded-md bg-[var(--co-sub)] border border-[var(--co-border)] text-xs text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
                      >
                        <option value="">— Au choix / Libre —</option>
                        {db.profils.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.n}
                          </option>
                        ))}
                      </select>
                    </div>

                    <input
                      type="text"
                      value={slot.archetypeHint}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPjSlots((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, archetypeHint: val } : s))
                        );
                      }}
                      placeholder="Précision libre (optionnel)"
                      className="w-full px-2.5 py-1.5 rounded-md bg-[var(--co-sub)] border border-[var(--co-border)] text-[11px] text-[var(--co-text-soft)] outline-none focus:border-[var(--co-accent)]"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => goToStep(1)}
              className="px-4 py-2 rounded-lg border border-[var(--co-border)] bg-[var(--co-sub)] text-xs font-semibold text-[var(--co-text)] flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Retour</span>
            </button>
            <button
              type="button"
              onClick={() => goToStep(3)}
              className="px-5 py-2.5 rounded-lg bg-[var(--co-accent)] hover:brightness-110 text-[var(--co-accent-fg)] text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <span>Choisir le dosage &amp; les genres</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* ÉTAPE 3 : SÉLECTEUR DE POURCENTAGES PAR TYPE / AMBIANCE */}
      {step === 3 && (
        <section className="rounded-xl border border-[var(--co-border)] bg-[var(--co-panel)] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-serif-co text-xl font-bold text-[var(--co-accent-bright)] flex items-center gap-2">
                <Sliders className="w-5 h-5 text-[var(--co-accent)]" />
                <span>03. Dosage des genres &amp; direction scénaristique</span>
              </h2>
              <p className="text-xs sm:text-sm text-[var(--co-text-soft)]">
                Indiquez les proportions souhaitées pour orienter le scénario (boussole narrative souple, pas une contrainte rigide). Si le total est inférieur à 100%, le reste est laissé au libre choix du scénario.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {GENRE_MIX_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    pushSnapshot(`Préréglage "${preset.label}"`);
                    setGenreMix({ ...preset.mix });
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-[var(--co-border)] bg-[var(--co-sub)] hover:bg-[var(--co-elev)] text-xs font-semibold text-[var(--co-text-soft)] hover:text-[var(--co-text)] cursor-pointer whitespace-nowrap"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Barre récapitulative des pourcentages + part libre */}
          <div className="rounded-xl border border-[var(--co-border)] bg-[var(--co-inset)] p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-3">
                <span className="font-bold text-[var(--co-text)]">
                  Total orienté :{' '}
                  <span className="font-mono tabular-nums text-[var(--co-accent-bright)]">
                    {totalGenrePct}%
                  </span>
                </span>
                <span className="text-[var(--co-muted)]">
                  Libre pour le scénario :{' '}
                  <span className="font-mono tabular-nums font-semibold text-[var(--co-text-soft)]">
                    {remainingFreePct}%
                  </span>
                </span>
              </div>
              {totalGenrePct > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    pushSnapshot('Remise à 0% du dosage');
                    setGenreMix({ ...DEFAULT_GENRE_MIX });
                  }}
                  className="text-xs text-[var(--co-muted)] hover:text-[var(--co-accent-bright)] underline cursor-pointer"
                >
                  Tout remettre à 0% (100% libre)
                </button>
              )}
            </div>

            <div className="h-3 w-full rounded-full bg-[var(--co-deep)] border border-[var(--co-border-subtle)] overflow-hidden flex">
              {SCENARIO_GENRE_DIMENSIONS.map((dim) => {
                const pct = genreMix[dim.id] || 0;
                if (pct <= 0) return null;
                return (
                  <div
                    key={dim.id}
                    style={{ width: `${pct}%`, backgroundColor: dim.barColor }}
                    title={`${dim.label} : ${pct}%`}
                    className="h-full transition-all duration-200"
                  />
                );
              })}
              {remainingFreePct > 0 && (
                <div
                  style={{ width: `${remainingFreePct}%` }}
                  title={`Libre pour le scénario : ${remainingFreePct}%`}
                  className="h-full bg-white/5"
                />
              )}
            </div>
          </div>

          {mode === 'cof_tharnea' && (
            <div className="rounded-xl border border-[#b8389e] bg-[#261123]/60 p-4 space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-[#f5c2ef]">
                    Dominance narrative Fantasy / Tharnéa :{' '}
                    <span className="font-mono tabular-nums text-[#f3d48d]">
                      {100 - tharneaDominancePct}% Fantasy
                    </span>{' '}
                    /{' '}
                    <span className="font-mono tabular-nums text-[#f5c2ef]">
                      {tharneaDominancePct}% Tharnéa
                    </span>
                  </div>
                  <p className="text-[11px] text-[#c9b99b]">
                    {tharneaDominancePct === 0
                      ? 'Récit 100% Fantasy d’Osgild (sans thème Tharnéa dans l’histoire).'
                      : 'Ajustez la part de Fantasy classique par rapport aux mystères de Tharnéa.'}
                  </p>
                </div>
                <div className="flex items-center gap-3 w-full md:w-80 shrink-0">
                  <span className="text-[11px] font-bold text-[#f3d48d] shrink-0">Fantasy</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={tharneaDominancePct}
                    onChange={(e) => updateTharneaDominance(parseInt(e.target.value, 10) || 0, true)}
                    aria-label="Équilibre Fantasy Tharnéa"
                    className="slider-ctrl"
                  />
                  <span className="text-[11px] font-bold text-[#f5c2ef] shrink-0">Tharnéa</span>
                </div>
              </div>
              <label className="flex items-center gap-2 text-[11px] text-[#ede3d1] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeTharneaCatalog}
                  onChange={(e) => {
                    pushSnapshot('Accès catalogue & bestiaire Tharnéa');
                    setIncludeTharneaCatalog(e.target.checked);
                  }}
                  className="accent-[#e879f9] cursor-pointer"
                />
                <span>
                  Inclure sorts, catalogue d’objets/artéfacts et monstres de Tharnéa dans les possibilités mécaniques
                </span>
              </label>
            </div>
          )}

          {/* Grille de sélection des pourcentages */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {SCENARIO_GENRE_DIMENSIONS.map((dim) => {
              const val = genreMix[dim.id] || 0;
              const maxAllowed = val + remainingFreePct;
              const isActive = val > 0;
              return (
                <div
                  key={dim.id}
                  className={`rounded-xl border p-4 space-y-3 transition-colors ${
                    isActive
                      ? 'border-[var(--co-accent)] bg-[var(--co-accent-bg)]'
                      : 'border-[var(--co-border)] bg-[var(--co-inset)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-serif-co text-sm font-bold text-[var(--co-accent-bright)]">
                        {dim.label}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <input
                        type="number"
                        min={0}
                        max={maxAllowed}
                        value={val}
                        onChange={(e) =>
                          handleUpdateGenrePct(dim.id, parseInt(e.target.value, 10))
                        }
                        aria-label={`Pourcentage pour ${dim.label}`}
                        className="w-14 px-2 py-1 rounded-md bg-[var(--co-sub)] border border-[var(--co-border)] text-right text-xs font-mono tabular-nums font-bold text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
                      />
                      <span className="text-xs font-mono font-bold text-[var(--co-muted)]">%</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-[var(--co-text-soft)] leading-snug min-h-[2.2rem]">
                    {dim.description}
                  </p>

                  <div className="space-y-1.5">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={val}
                      onChange={(e) => handleUpdateGenrePct(dim.id, parseInt(e.target.value, 10))}
                      className="slider-ctrl"
                      aria-label={`Curseur ${dim.label}`}
                    />
                    <div className="flex items-center justify-between gap-1 text-[10px] font-mono tabular-nums text-[var(--co-muted)]">
                      {[0, 10, 25, 50].map((quick) => (
                        <button
                          key={quick}
                          type="button"
                          onClick={() => handleUpdateGenrePct(dim.id, quick)}
                          className={`px-1.5 py-0.5 rounded cursor-pointer transition-colors ${
                            val === quick
                              ? 'bg-[var(--co-accent)] text-[var(--co-accent-fg)] font-bold'
                              : 'bg-[var(--co-sub)] hover:text-[var(--co-text)]'
                          }`}
                        >
                          {quick}%
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => goToStep(2)}
              className="px-4 py-2 rounded-lg border border-[var(--co-border)] bg-[var(--co-sub)] text-xs font-semibold text-[var(--co-text)] flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Retour</span>
            </button>
            <button
              type="button"
              onClick={() => {
                goToStep(4);
                if (hookOptions.length === 0 || lastHooksInputSig !== currentHooksInputSig) {
                  handleGenerateHooks(true);
                }
              }}
              className="px-5 py-2.5 rounded-lg bg-[var(--co-accent)] hover:brightness-110 text-[var(--co-accent-fg)] text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <span>Proposer des trames de fond</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* ÉTAPE 4 : TRAMES DE FOND, ENJEUX & INTRIGUES */}
      {step === 4 && (
        <section className="rounded-xl border border-[var(--co-border)] bg-[var(--co-panel)] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-serif-co text-xl font-bold text-[var(--co-accent-bright)]">
                04. Trame de fond, enjeux &amp; intrigue
              </h2>
              <p className="text-xs sm:text-sm text-[var(--co-text-soft)]">
                Générez des pistes scénaristiques adaptées à votre format, choisissez-en une ou personnalisez-la.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleGenerateHooks()}
              disabled={isLoadingHooks}
              className="px-4 py-2.5 rounded-lg bg-[var(--co-accent)] hover:brightness-110 text-[var(--co-accent-fg)] text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {isLoadingHooks ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              <span>
                {hookOptions.length > 0 ? 'Générer d’autres trames' : 'Générer des trames de fond'}
              </span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={customThemePrompt}
              onChange={(e) => setCustomThemePrompt(e.target.value)}
              placeholder="Thème ou mots-clés souhaités (optionnel : ex. train bloqué dans la neige, relique volée, complot politique...)"
              className="flex-1 px-3.5 py-2.5 rounded-lg bg-[var(--co-inset)] border border-[var(--co-border)] text-xs sm:text-sm text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
            />
          </div>

          {isLoadingHooks ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="rounded-xl border border-[var(--co-border-subtle)] bg-[var(--co-inset)] p-5 h-44 animate-pulse space-y-3"
                >
                  <div className="h-4 w-2/3 bg-[var(--co-sub)] rounded" />
                  <div className="h-3 w-full bg-[var(--co-sub)] rounded" />
                  <div className="h-3 w-5/6 bg-[var(--co-sub)] rounded" />
                  <div className="h-3 w-1/2 bg-[var(--co-sub)] rounded" />
                </div>
              ))}
            </div>
          ) : hookOptions.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {hookOptions.map((hook) => {
                const isSelected = selectedHook?.id === hook.id;
                return (
                  <button
                    key={hook.id}
                    type="button"
                    onClick={() => {
                      pushSnapshot('Choix de la trame');
                      setSelectedHook(hook);
                    }}
                    className={`text-left rounded-xl border p-5 transition-all cursor-pointer space-y-2.5 ${
                      isSelected
                        ? 'border-[var(--co-accent)] bg-[var(--co-accent-bg)]'
                        : 'border-[var(--co-border)] bg-[var(--co-inset)] hover:border-[var(--co-border-strong)] hover:bg-[var(--co-sub)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] text-[var(--co-muted)]">
                          {hook.tone} · {hook.keyLocation}
                        </div>
                        <h3 className="font-serif-co text-base font-bold text-[var(--co-accent-bright)] mt-0.5">
                          {hook.title}
                        </h3>
                      </div>
                      {isSelected && (
                        <Check className="w-4 h-4 text-[var(--co-accent-bright)] shrink-0 mt-1" />
                      )}
                    </div>
                    <p className="text-xs text-[var(--co-text)] leading-relaxed">{hook.pitch}</p>
                    <div className="text-xs text-[var(--co-text-soft)] pt-1 border-t border-[var(--co-border-subtle)] space-y-1">
                      <p>
                        <span className="font-semibold text-[var(--co-text)]">Enjeu : </span>
                        {hook.stakes}
                      </p>
                      <p className="text-[var(--co-muted)]">
                        <span className="font-semibold text-[var(--co-text-soft)]">
                          Intrigue cachée :{' '}
                        </span>
                        {hook.secretPlot}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--co-border-subtle)] bg-[var(--co-inset)] p-8 text-center space-y-3">
              {apiError && (
                <p className="text-xs text-red-300 font-semibold max-w-lg mx-auto">
                  {apiError}
                </p>
              )}
              <p className="text-sm text-[var(--co-text-soft)]">
                Cliquez sur « Générer des trames de fond » pour obtenir 4 propositions d’intrigues et d’enjeux sur mesure.
              </p>
              <button
                type="button"
                onClick={() => handleGenerateHooks()}
                className="px-4 py-2 rounded-lg bg-[var(--co-accent)] text-[var(--co-accent-fg)] text-xs font-bold cursor-pointer"
              >
                {apiError ? 'Réessayer la génération' : 'Générer des trames de fond'}
              </button>
            </div>
          )}

          {/* Personnalisation de la trame choisie */}
          {selectedHook && (
            <div className="rounded-xl border border-[var(--co-border)] bg-[var(--co-deep)] p-4 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--co-accent-bright)]">
                Affiner la trame retenue (modifiable librement)
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-[var(--co-muted)] block mb-1">
                    Titre de la trame
                  </label>
                  <input
                    type="text"
                    value={selectedHook.title}
                    onChange={(e) =>
                      setSelectedHook({ ...selectedHook, title: e.target.value })
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-[var(--co-sub)] border border-[var(--co-border)] text-xs text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[var(--co-muted)] block mb-1">
                    Lieu clé principal
                  </label>
                  <input
                    type="text"
                    value={selectedHook.keyLocation}
                    onChange={(e) =>
                      setSelectedHook({ ...selectedHook, keyLocation: e.target.value })
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-[var(--co-sub)] border border-[var(--co-border)] text-xs text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-[var(--co-muted)] block mb-1">
                    Enjeu principal
                  </label>
                  <textarea
                    rows={2}
                    value={selectedHook.stakes}
                    onChange={(e) =>
                      setSelectedHook({ ...selectedHook, stakes: e.target.value })
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-[var(--co-sub)] border border-[var(--co-border)] text-xs text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[var(--co-muted)] block mb-1">
                    Secret / Intrigue cachée
                  </label>
                  <textarea
                    rows={2}
                    value={selectedHook.secretPlot}
                    onChange={(e) =>
                      setSelectedHook({ ...selectedHook, secretPlot: e.target.value })
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-[var(--co-sub)] border border-[var(--co-border)] text-xs text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => goToStep(3)}
              className="px-4 py-2 rounded-lg border border-[var(--co-border)] bg-[var(--co-sub)] text-xs font-semibold text-[var(--co-text)] flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Retour</span>
            </button>
            <button
              type="button"
              onClick={() => goToStep(5)}
              disabled={!selectedHook}
              className="px-5 py-2.5 rounded-lg bg-[var(--co-accent)] hover:brightness-110 text-[var(--co-accent-fg)] text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              <span>Choisir le Super Méchant &amp; ses Accolytes</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* ÉTAPE 5 : SUPER MÉCHANT & ACCOLYTES */}
      {step === 5 && (
        <section className="rounded-xl border border-[var(--co-border)] bg-[var(--co-panel)] p-5 sm:p-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-serif-co text-xl font-bold text-[var(--co-accent-bright)]">
                05. Super Méchant &amp; type de ses Accolytes
              </h2>
              <p className="text-xs sm:text-sm text-[var(--co-text-soft)]">
                Sélectionnez l’antagoniste principal et les forces qui le servent, ou demandez des propositions sur mesure liées à votre trame.
              </p>
            </div>
            <button
              type="button"
              onClick={handleGenerateAntagonists}
              disabled={isLoadingAntagonists || !selectedHook}
              className="px-4 py-2.5 rounded-lg bg-[var(--co-accent)] hover:brightness-110 text-[var(--co-accent-fg)] text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {isLoadingAntagonists ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>Proposer méchants &amp; sbires liés à la trame</span>
            </button>
          </div>

          {/* Super Méchant */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--co-muted)] flex items-center gap-1.5">
              <Skull className="w-3.5 h-3.5 text-[var(--co-accent)]" /> Type de Super Méchant
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {availableVillainsList.map((v) => {
                const isSelected = selectedVillain?.id === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      pushSnapshot('Choix du Super Méchant');
                      setSelectedVillain(v);
                    }}
                    className={`text-left rounded-xl border p-4 transition-all cursor-pointer space-y-2 ${
                      isSelected
                        ? 'border-[var(--co-accent)] bg-[var(--co-accent-bg)]'
                        : 'border-[var(--co-border)] bg-[var(--co-inset)] hover:border-[var(--co-border-strong)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-serif-co text-sm font-bold text-[var(--co-accent-bright)]">
                          {v.name}
                        </div>
                        <div className="text-[11px] font-semibold text-[var(--co-text)]">
                          {v.title}
                        </div>
                      </div>
                      {isSelected && (
                        <Check className="w-4 h-4 text-[var(--co-accent-bright)] shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-[var(--co-text-soft)] leading-relaxed">
                      {v.motivation}
                    </p>
                    <div className="text-[11px] text-[var(--co-muted)] pt-1 border-t border-[var(--co-border-subtle)]">
                      {v.threatLevel}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Édition libre du Super Méchant sélectionné */}
            {selectedVillain && (
              <div className="rounded-xl border border-[var(--co-border)] bg-[var(--co-deep)] p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-[var(--co-muted)] block mb-1">
                    Nom &amp; Titre du Super Méchant
                  </label>
                  <input
                    type="text"
                    value={selectedVillain.name}
                    onChange={(e) =>
                      setSelectedVillain({ ...selectedVillain, name: e.target.value })
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-[var(--co-sub)] border border-[var(--co-border)] text-xs text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[var(--co-muted)] block mb-1">
                    Archétype / Fonction
                  </label>
                  <input
                    type="text"
                    value={selectedVillain.title}
                    onChange={(e) =>
                      setSelectedVillain({ ...selectedVillain, title: e.target.value })
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-[var(--co-sub)] border border-[var(--co-border)] text-xs text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="text-[11px] font-semibold text-[var(--co-muted)] block mb-1">
                    Motivation &amp; Méthode
                  </label>
                  <input
                    type="text"
                    value={selectedVillain.motivation}
                    onChange={(e) =>
                      setSelectedVillain({ ...selectedVillain, motivation: e.target.value })
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-[var(--co-sub)] border border-[var(--co-border)] text-xs text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Accolytes & Sbires */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--co-muted)] flex items-center gap-1.5">
                <Swords className="w-3.5 h-3.5 text-[var(--co-accent)]" /> Types d’Accolytes &amp; Sbires ({selectedMinions.length} coché{selectedMinions.length > 1 ? 's' : ''})
              </h3>
              {selectedMinions.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    pushSnapshot('Désélection des accolytes');
                    setSelectedMinions([]);
                  }}
                  className="px-2.5 py-1 rounded-md border border-[var(--co-border)] bg-[var(--co-sub)] hover:bg-[var(--co-elev)] text-[11px] font-semibold text-[var(--co-text-soft)] cursor-pointer"
                >
                  Tout décocher
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {availableMinionsList.map((m) => {
                const isSelected = isMinionSelected(m);
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="checkbox"
                    aria-checked={isSelected}
                    onClick={() => {
                      pushSnapshot('Choix des accolytes');
                      toggleMinion(m);
                    }}
                    className={`text-left rounded-lg border p-3.5 transition-all cursor-pointer space-y-1.5 ${
                      isSelected
                        ? 'border-[var(--co-accent)] bg-[var(--co-accent-bg)]'
                        : 'border-[var(--co-border)] bg-[var(--co-inset)] hover:border-[var(--co-border-strong)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--co-text)]">{m.label}</span>
                      <span
                        aria-hidden="true"
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                          isSelected
                            ? 'border-[var(--co-accent)] bg-[var(--co-accent)] text-[var(--co-accent-fg)]'
                            : 'border-[var(--co-border-strong)] bg-[var(--co-sub)]'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--co-text-soft)] leading-snug">
                      {m.description}
                    </p>
                  </button>
                );
              })}
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={customMinionInput}
                onChange={(e) => setCustomMinionInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomMinion();
                  }
                }}
                placeholder="Ajouter un type d’accolyte personnalisé (ex : Mercenaires gobelins, Agents dormants)..."
                className="flex-1 px-3.5 py-2 rounded-lg bg-[var(--co-inset)] border border-[var(--co-border)] text-xs text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
              />
              <button
                type="button"
                onClick={handleAddCustomMinion}
                disabled={!customMinionInput.trim()}
                className="px-3.5 py-2 rounded-lg border border-[var(--co-border-strong)] bg-[var(--co-sub)] hover:bg-[var(--co-elev)] text-xs font-bold text-[var(--co-accent-bright)] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Ajouter ce type</span>
              </button>
            </div>
            <input
              type="text"
              value={customMinionNote}
              onChange={(e) => setCustomMinionNote(e.target.value)}
              placeholder="Consigne complémentaire sur les sbires (nombre, tactique, lien avec les PJ)..."
              className="w-full px-3.5 py-2 rounded-lg bg-[var(--co-inset)] border border-[var(--co-border)] text-xs text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => goToStep(4)}
              className="px-4 py-2 rounded-lg border border-[var(--co-border)] bg-[var(--co-sub)] text-xs font-semibold text-[var(--co-text)] flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Retour</span>
            </button>
            <button
              type="button"
              onClick={() => {
                goToStep(6);
                if (groupPremises.length === 0) {
                  handleGenerateGroupPremises(true);
                }
              }}
              className="px-5 py-2.5 rounded-lg bg-[var(--co-accent)] hover:brightness-110 text-[var(--co-accent-fg)] text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <span>Définir le groupe &amp; les buts</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* ÉTAPE 6 : GENRE DE GROUPE, SITUATION DE DÉPART, BUTS INDIVIDUELS & BUT COMMUN */}
      {step === 6 && (
        <section className="rounded-xl border border-[var(--co-border)] bg-[var(--co-panel)] p-5 sm:p-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-serif-co text-xl font-bold text-[var(--co-accent-bright)]">
                06. Genre de groupe, situation initiale &amp; objectifs
              </h2>
              <p className="text-xs sm:text-sm text-[var(--co-text-soft)]">
                Définissez qui sont les PJ ensemble, ce qu’ils font là au départ, le but commun de quête et le but individuel de chacun.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleGenerateGroupPremises()}
              disabled={isLoadingPremises}
              className="px-4 py-2.5 rounded-lg bg-[var(--co-accent)] hover:brightness-110 text-[var(--co-accent-fg)] text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {isLoadingPremises ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              <span>
                {groupPremises.length > 0
                  ? 'Proposer d’autres concepts de groupe'
                  : 'Proposer concepts de groupe & buts'}
              </span>
            </button>
          </div>

          {isLoadingPremises ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="rounded-xl border border-[var(--co-border-subtle)] bg-[var(--co-inset)] p-4 h-36 animate-pulse space-y-2.5"
                >
                  <div className="h-4 w-2/3 bg-[var(--co-sub)] rounded" />
                  <div className="h-3 w-full bg-[var(--co-sub)] rounded" />
                  <div className="h-3 w-4/5 bg-[var(--co-sub)] rounded" />
                </div>
              ))}
            </div>
          ) : (
            groupPremises.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {groupPremises.map((prem) => {
                  const isSelected = selectedPremiseId === prem.id;
                  return (
                    <button
                      key={prem.id}
                      type="button"
                      onClick={() => applyGroupPremise(prem)}
                      className={`text-left rounded-xl border p-4 transition-all cursor-pointer space-y-2 ${
                        isSelected
                          ? 'border-[var(--co-accent)] bg-[var(--co-accent-bg)]'
                          : 'border-[var(--co-border)] bg-[var(--co-inset)] hover:border-[var(--co-border-strong)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-serif-co text-sm font-bold text-[var(--co-accent-bright)]">
                          {prem.groupType}
                        </h3>
                        {isSelected && (
                          <Check className="w-4 h-4 text-[var(--co-accent-bright)] shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-[var(--co-text-soft)] leading-relaxed">
                        {prem.openingSituation}
                      </p>
                      <p className="text-xs text-[var(--co-text)] pt-1 border-t border-[var(--co-border-subtle)]">
                        <span className="font-semibold">But commun : </span>
                        {prem.sharedGoal}
                      </p>
                    </button>
                  );
                })}
              </div>
            )
          )}

          {/* Champs éditables du groupe et des buts */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[var(--co-text)] block">
                Genre de groupe formé par les PJ
              </label>
              <input
                type="text"
                value={groupType}
                onChange={(e) => setGroupType(e.target.value)}
                placeholder="Ex : Compagnie d’enquêteurs mandatée, Brigade d’élèves de 5e année, Cellule clandestine..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--co-inset)] border border-[var(--co-border)] text-xs sm:text-sm text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[var(--co-text)] block">
                But commun de quête
              </label>
              <input
                type="text"
                value={sharedGoal}
                onChange={(e) => setSharedGoal(e.target.value)}
                placeholder="Ex : Retrouver la relique avant l’éclipse et démasquer le traître..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--co-inset)] border border-[var(--co-border)] text-xs sm:text-sm text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
              />
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label className="text-xs font-bold text-[var(--co-text)] block">
                Qu’est-ce qu’ils font là au début ? (Situation d’ouverture)
              </label>
              <textarea
                rows={2}
                value={openingSituation}
                onChange={(e) => setOpeningSituation(e.target.value)}
                placeholder="Décrivez où se trouvent les PJ et pourquoi ils se retrouvent impliqués dès la première scène..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--co-inset)] border border-[var(--co-border)] text-xs sm:text-sm text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
              />
            </div>
          </div>

          {/* But individuel pour chacun des PJ */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--co-muted)]">
              But individuel pour chacun des {pjGoals.length} PJ
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {pjGoals.map((goal, idx) => (
                <div
                  key={goal.id}
                  className="rounded-lg border border-[var(--co-border-subtle)] bg-[var(--co-inset)] p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[var(--co-accent-bright)]">
                      {goal.pjName}
                    </span>
                    {(goal.raceLabel || goal.profilLabel || goal.archetypeHint) && (
                      <span className="text-[11px] text-[var(--co-muted)] text-right">
                        {[goal.raceLabel, goal.profilLabel, goal.archetypeHint]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    )}
                  </div>
                  <textarea
                    rows={2}
                    value={goal.personalGoal}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPjGoals((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, personalGoal: val } : item
                        )
                      );
                    }}
                    placeholder={`Objectif personnel / secret de ${goal.pjName}...`}
                    className="w-full px-3 py-1.5 rounded-md bg-[var(--co-sub)] border border-[var(--co-border)] text-xs text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => goToStep(5)}
              className="px-4 py-2 rounded-lg border border-[var(--co-border)] bg-[var(--co-sub)] text-xs font-semibold text-[var(--co-text)] flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Retour</span>
            </button>
            <button
              type="button"
              onClick={handleGenerateFullScenario}
              disabled={isGeneratingScenario}
              className="px-5 py-2.5 rounded-lg bg-[var(--co-accent)] hover:brightness-110 text-[var(--co-accent-fg)] text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              {isGeneratingScenario ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Wand2 className="w-4 h-4" />
              )}
              <span>
                {isGeneratingScenario
                  ? 'Rédaction du scénario MJ en cours...'
                  : 'Générer le scénario complet pour MJ'}
              </span>
            </button>
          </div>
        </section>
      )}

      {/* ÉTAPE 7 : SCÉNARIO COMPLET POUR MJ */}
      {step === 7 && (
        <section className="space-y-5">
          {isGeneratingScenario || isGeneratingSequel || isAdaptingScenario ? (
            <div className="rounded-xl border border-[var(--co-border)] bg-[var(--co-panel)] p-10 text-center space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-[var(--co-accent)] mx-auto" />
              <h2 className="font-serif-co text-lg font-bold text-[var(--co-accent-bright)]">
                {isAdaptingScenario
                  ? `Adaptation de votre scénario vers ${activeModeMeta.shortLabel} en cours…`
                  : isGeneratingSequel
                  ? 'Rédaction de la suite / quête secondaire en cours…'
                  : 'Rédaction du dossier MJ en cours…'}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--co-text-soft)] max-w-md mx-auto">
                {isAdaptingScenario
                  ? 'Conversion des tests, créatures, sorts, objets et découpage en scènes Chroniques Oubliées avec transitions MJ.'
                  : isGeneratingSequel
                  ? 'Reprise des conséquences, des PNJ survivants, des transitions MJ et des nouveaux lieux.'
                  : `Structuration des ${sessionCount} séance(s) de ${sessionDurationHours}h, mise en situation, transitions MJ et secrets des PNJ.`}
              </p>
            </div>
          ) : generatedScenario ? (
            <ScenarioResultView
              scenario={generatedScenario}
              onGoToNpcJson={handleGenerateNpcsJson}
              isGeneratingNpcs={isGeneratingNpcs}
              onRegenerateScenario={handleRegenerateScenario}
              isRegeneratingScenario={isGeneratingScenario}
              onGenerateSequel={handleGenerateSequel}
              isGeneratingSequel={isGeneratingSequel}
              onShowToast={onShowToast}
            />
          ) : (
            <div className="rounded-xl border border-[var(--co-border)] bg-[var(--co-panel)] p-8 text-center space-y-3">
              <p className="text-sm text-[var(--co-text-soft)]">
                Aucun scénario généré pour le moment.
              </p>
              <button
                type="button"
                onClick={() => goToStep(6)}
                className="px-4 py-2 rounded-lg bg-[var(--co-accent)] text-[var(--co-accent-fg)] text-xs font-bold cursor-pointer"
              >
                Revenir à l’étape 6
              </button>
            </div>
          )}
        </section>
      )}

      {/* ÉTAPE 8 : GÉNÉRATEUR JSON DES PNJ PRÉSENTS */}
      {step === 8 && (
        <section className="space-y-5">
          <div className="rounded-xl border border-[var(--co-border)] bg-[var(--co-panel)] p-5 sm:p-6 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs text-[var(--co-muted)]">
                  {generatedScenario?.title || 'Scénario'} · Compatible import JSON Mon-Compagnon (Console MJ &amp; Roster)
                </div>
                <h2 className="font-serif-co text-xl font-bold text-[var(--co-accent-bright)] flex items-center gap-2">
                  <FileJson className="w-5 h-5 text-[var(--co-accent)]" />
                  <span>Générateur JSON des PNJ présents</span>
                </h2>
                <p className="text-xs sm:text-sm text-[var(--co-text-soft)]">
                  Fiches techniques chiffrées (caractéristiques, PV, DEF, PM, armes, équipements et secrets) prêtes à être importées dans votre Console MJ.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleGenerateNpcsJson}
                  disabled={isGeneratingNpcs || !generatedScenario}
                  className="px-3.5 py-2 rounded-lg border border-[var(--co-border)] bg-[var(--co-sub)] hover:bg-[var(--co-elev)] text-xs font-semibold text-[var(--co-text)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  {isGeneratingNpcs ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" />
                  )}
                  <span>Regénérer les PNJ</span>
                </button>
                {generatedNpcs.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={handleCopyNpcsJson}
                      className="px-3.5 py-2 rounded-lg border border-[var(--co-border)] bg-[var(--co-sub)] hover:bg-[var(--co-elev)] text-xs font-semibold text-[var(--co-text)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copier le JSON</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadNpcsJson}
                      className="px-4 py-2 rounded-lg bg-[var(--co-accent)] hover:brightness-110 text-[var(--co-accent-fg)] text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Télécharger PNJ (.json)</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {isGeneratingNpcs ? (
            <div className="rounded-xl border border-[var(--co-border)] bg-[var(--co-panel)] p-10 text-center space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-[var(--co-accent)] mx-auto" />
              <h3 className="font-serif-co text-base font-bold text-[var(--co-accent-bright)]">
                Calcul des fiches PNJ Chroniques Oubliées…
              </h3>
              <p className="text-xs text-[var(--co-text-soft)]">
                Attribution des races/origines, profils, caractéristiques, PV, DEF et armement pour chaque PNJ du scénario.
              </p>
            </div>
          ) : generatedNpcs.length > 0 ? (
            <>
              {/* Aperçu structuré des PNJ générés */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {generatedNpcs.map((npc, idx) => {
                  const raceLabel = db.races.find((r) => r.id === npc.race)?.n || npc.race;
                  const profLabel = db.profils.find((p) => p.id === npc.profil)?.n || npc.profil;
                  const combatEntry = generatedCombatants[idx];
                  const isEnemy = npc.rolePnj === 'Ennemi';
                  return (
                    <div
                      key={npc.id || idx}
                      className="rounded-xl border border-[var(--co-border)] bg-[var(--co-panel)] p-4 flex gap-3.5"
                    >
                      {npc.portrait && (
                        <img
                          src={npc.portrait}
                          alt={npc.name}
                          referrerPolicy="no-referrer"
                          className="w-16 h-16 rounded-lg object-cover border border-[var(--co-border)] shrink-0"
                        />
                      )}
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-serif-co text-sm font-bold text-[var(--co-accent-bright)]">
                              {npc.name}
                            </h3>
                            <div className="text-xs text-[var(--co-muted)]">
                              <span
                                className={
                                  isEnemy
                                    ? 'text-red-300 font-semibold'
                                    : 'text-[var(--co-text-soft)] font-semibold'
                                }
                              >
                                {npc.rolePnj}
                              </span>{' '}
                              · {raceLabel} · {profLabel}
                            </div>
                          </div>
                          <div className="text-right font-mono tabular-nums text-xs shrink-0">
                            <div className="font-bold text-[var(--co-text)]">Niv. {npc.level}</div>
                            <div className="text-[11px] text-[var(--co-muted)]">
                              PV {npc.hp} · DEF {combatEntry?.def || 12}
                              {npc.pm ? ` · PM ${npc.pm}` : ''}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-6 gap-1 text-center font-mono tabular-nums text-[11px] bg-[var(--co-inset)] rounded-md p-1.5 border border-[var(--co-border-subtle)]">
                          {(['FOR', 'DEX', 'CON', 'INT', 'SAG', 'CHA'] as const).map((car) => {
                            const val = (npc.base?.[car] || 10) + (npc.rb?.[car] || 0);
                            const mod = getMod(val);
                            return (
                              <div key={car}>
                                <div className="text-[9px] text-[var(--co-muted)]">{car}</div>
                                <div className="font-bold text-[var(--co-text)]">
                                  {val}{' '}
                                  <span className="text-[10px] text-[var(--co-accent)]">
                                    ({mod >= 0 ? `+${mod}` : mod})
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {npc.armes?.length > 0 && (
                          <div className="text-[11px] text-[var(--co-text-soft)]">
                            <span className="font-semibold text-[var(--co-text)]">Armes : </span>
                            {npc.armes.map((a) => `${a.n} (${a.dm})`).join(' · ')}
                          </div>
                        )}
                        {npc.persoTraits && (
                          <p className="text-[11px] text-[var(--co-muted)] leading-snug">
                            {npc.persoTraits}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Aperçu JSON brut */}
              <div className="rounded-xl border border-[var(--co-border)] bg-[var(--co-deep)] overflow-hidden">
                <div className="px-4 py-2.5 border-b border-[var(--co-border)] flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-[var(--co-accent-bright)]">
                    PNJ_Scenario.json ({generatedNpcs.length} fiches)
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowRawJson((v) => !v)}
                    className="text-xs text-[var(--co-muted)] hover:text-[var(--co-text)] cursor-pointer"
                  >
                    {showRawJson ? 'Masquer le code JSON' : 'Afficher le code JSON'}
                  </button>
                </div>
                {showRawJson && (
                  <pre className="p-4 text-[11px] font-mono text-[var(--co-text-soft)] overflow-x-auto max-h-96 leading-relaxed">
                    {npcsJsonString}
                  </pre>
                )}
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-[var(--co-border)] bg-[var(--co-panel)] p-8 text-center space-y-3">
              <p className="text-sm text-[var(--co-text-soft)]">
                Cliquez sur le bouton ci-dessous pour générer les fiches JSON complètes de tous les PNJ du scénario.
              </p>
              <button
                type="button"
                onClick={handleGenerateNpcsJson}
                disabled={!generatedScenario}
                className="px-4 py-2 rounded-lg bg-[var(--co-accent)] text-[var(--co-accent-fg)] text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                Générer le JSON des PNJ présents
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
});

ScenarioCreator.displayName = 'ScenarioCreator';
