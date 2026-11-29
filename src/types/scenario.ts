import { CaracName, Character, GameSystem } from './chroniques';

export type ScenarioMode = 'cof' | 'cof_tharnea' | 'hp' | 'coc';

export type GenreDimensionId =
  | 'intrigue'
  | 'enquete'
  | 'action'
  | 'enigmes'
  | 'peur'
  | 'social'
  | 'exploration'
  | 'infiltration'
  | 'emerveillement';

export type GenreMixMap = Record<GenreDimensionId, number>;

export interface LevelUpMilestone {
  id: string;
  targetLevel: number;
  timing: string;
}

export interface PjSlotConfig {
  id: string;
  name: string;
  raceId?: string;
  raceLabel?: string;
  profilId?: string;
  profilLabel?: string;
  archetypeHint: string;
}

export interface PjGoalEntry {
  id: string;
  pjName: string;
  raceLabel?: string;
  profilLabel?: string;
  archetypeHint: string;
  personalGoal: string;
}

export interface StoryHookOption {
  id: string;
  title: string;
  pitch: string;
  stakes: string;
  secretPlot: string;
  keyLocation: string;
  tone: string;
}

export interface VillainArchetype {
  id: string;
  name: string;
  title: string;
  archetype: string;
  motivation: string;
  threatLevel: string;
  signatureMethod: string;
}

export interface MinionTypeOption {
  id: string;
  label: string;
  description: string;
}

export interface GroupPremiseOption {
  id: string;
  groupType: string;
  openingSituation: string;
  sharedGoal: string;
  pjGoals: string[];
}

export interface ScenarioScene {
  title: string;
  durationMinutes: number;
  sceneType: string;
  locationName?: string;
  settingDescription?: string;
  readAloudText: string;
  gmGuidance: string;
  transitionGuide?: string;
  challengesAndTests: string[];
  encounters: string;
  levelUpTrigger?: string;
}

export interface ScenarioSession {
  sessionNumber: number;
  title: string;
  estimatedHours: number;
  objective: string;
  sessionBriefing?: string;
  scenes: ScenarioScene[];
  cliffhanger: string;
}

export interface ScenarioNpcBrief {
  name: string;
  role: string;
  factionOrAllegiance: string;
  personality: string;
  secret: string;
  combatTactics: string;
  suggestedLevel: number;
  raceId?: string;
  profilId?: string;
}

export interface ScenarioLocationDetail {
  name: string;
  atmosphere: string;
  visualDetails?: string;
  tacticalAndInteractions?: string;
  secrets: string;
}

export interface ScenarioEndingOption {
  outcome: string;
  description: string;
  needsFollowUp?: boolean;
  followUpHook?: string;
}

export interface GeneratedScenario {
  id: string;
  createdAt: number;
  mode: ScenarioMode;
  tharneaDominancePct?: number;
  includeTharneaCatalog?: boolean;
  genreMix?: GenreMixMap;
  title: string;
  subtitle: string;
  synopsis: string;
  secretGmTruth: string;
  sharedQuestGoal: string;
  groupConcept: string;
  openingHook: string;
  openingStaging?: {
    readAloudIntro: string;
    gmSetupNotes: string;
  };
  pjGoals: PjGoalEntry[];
  levelProgressionSummary: string;
  keyLocations: ScenarioLocationDetail[];
  sessions: ScenarioSession[];
  npcBriefs: ScenarioNpcBrief[];
  endingsAndRewards: ScenarioEndingOption[];
  generatedNpcsJson?: Character[];
  parentScenarioId?: string;
  parentScenarioTitle?: string;
  sequelOriginOutcome?: string;
}

export interface RawGeneratedNpcPayload {
  name: string;
  rolePnj: 'Allié du groupe' | 'Mercenaire' | 'Guide' | "Garde d'Élite" | 'PNJ Notif' | 'Ennemi';
  titre?: string;
  raceId: string;
  profilId: string;
  level: number;
  base: Record<CaracName, number>;
  persoTraits: string;
  secret?: string;
  combatTactics?: string;
  customWeaponName?: string;
  customWeaponDmg?: string;
  notes?: string;
}

export interface ScenarioWizardConfig {
  mode: ScenarioMode;
  tharneaDominancePct?: number;
  includeTharneaCatalog?: boolean;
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
  selectedHook: StoryHookOption | null;
  selectedVillain: VillainArchetype | null;
  selectedMinions: MinionTypeOption[];
  customMinionNote: string;
  groupType: string;
  openingSituation: string;
  sharedGoal: string;
  pjGoals: PjGoalEntry[];
}

export function scenarioModeToGameSystem(mode: ScenarioMode): {
  gameSystem: GameSystem;
  isTharneaActive: boolean;
} {
  switch (mode) {
    case 'cof_tharnea':
      return { gameSystem: 'cof', isTharneaActive: true };
    case 'hp':
      return { gameSystem: 'hp', isTharneaActive: false };
    case 'coc':
      return { gameSystem: 'coc', isTharneaActive: false };
    case 'cof':
    default:
      return { gameSystem: 'cof', isTharneaActive: false };
  }
}
