import { CaracName, Character, Combatant } from '../types/chroniques';
import {
  GeneratedScenario,
  GenreDimensionId,
  GenreMixMap,
  MinionTypeOption,
  RawGeneratedNpcPayload,
  ScenarioMode,
  VillainArchetype,
  scenarioModeToGameSystem,
} from '../types/scenario';
import { getDatabaseForSystem, getMod } from './coDatabase';
import { getStartingPackageForProfil } from './startingGearData';
import { sanitizeCharacter } from '../utils/characterSanitizer';
import { buildCharacterPortraitDataUrl } from '../utils/fantasyPortraitGenerator';

export interface ScenarioModeMeta {
  id: ScenarioMode;
  label: string;
  shortLabel: string;
  tagline: string;
  description: string;
  rulesHint: string;
  accentHex: string;
}

export const SCENARIO_MODES: ScenarioModeMeta[] = [
  {
    id: 'cof',
    label: 'Chroniques Oubliées Fantasy',
    shortLabel: 'Fantasy',
    tagline: 'Terres d’Osgild · Donjons, royaumes et magie classique',
    description:
      'Races et profils du DRS officiel (Guerrier, Magicien, Rôdeur, Prêtre, Voleur…), monstres héroïques et quêtes médiévales-fantastiques.',
    rulesHint: 'Règles COF · Races & Voies DRS · Bourse PO/PA/PC',
    accentHex: '#d4a84a',
  },
  {
    id: 'cof_tharnea',
    label: 'Fantasy + Extension Tharnéa',
    shortLabel: 'Fantasy + Tharnéa',
    tagline: 'Codex de l’Obscure · Horreur arcanique, artéfacts & confiseries alchimiques',
    description:
      'Ajoute les 61 créatures sombres de Tharnéa, les reliques maudites, les pactes obscurs et les mystères de l’Obscure au monde Fantasy.',
    rulesHint: 'COF + Tharnéa · Bestiaire étendu · Artéfacts & secrets',
    accentHex: '#e879f9',
  },
  {
    id: 'hp',
    label: 'Monde des Sorciers',
    shortLabel: 'Sorciers',
    tagline: 'Poudlard, Ministère & Animaux Fantastiques',
    description:
      'Élèves ou sorciers diplômés (Auror, Magizoologiste, Médicomage…), Maisons de Poudlard, baguettes, sortilèges, potions et Coupe des Maisons.',
    rulesHint: 'Maisons · Points de Magie · Gallions/Mornilles/Noises',
    accentHex: '#c084fc',
  },
  {
    id: 'coc',
    label: 'Chroniques Oubliées Contemporain',
    shortLabel: 'Contemporain',
    tagline: 'Espionnage, Enquête policière, Action & Occulte moderne',
    description:
      'Opérations tactiques, filatures, piratage informatique, conspirations gouvernementales ou surnaturel urbain à notre époque.',
    rulesHint: 'Origines modernes · Armes à feu & Gadgets · Euros',
    accentHex: '#38bdf8',
  },
];

export const LEVEL_UP_TIMING_SUGGESTIONS: string[] = [
  'À la fin de la Séance 1',
  'À mi-parcours du scénario (après la révélation majeure)',
  'À la fin de la Séance 2',
  'Juste avant l’infiltration / l’assaut final',
  'Après avoir vaincu le lieutenant principal',
  'À l’issue de la conclusion (épilogue)',
];

export interface GenreDimensionMeta {
  id: GenreDimensionId;
  label: string;
  description: string;
  barColor: string;
}

export const SCENARIO_GENRE_DIMENSIONS: GenreDimensionMeta[] = [
  {
    id: 'intrigue',
    label: 'Intrigue & Complot',
    description: 'Manigances, trahisons, factions rivales et retournements de situation.',
    barColor: '#d4a84a',
  },
  {
    id: 'enquete',
    label: 'Enquête & Investigation',
    description: 'Indices à recouper, témoins à interroger et pistes à remonter.',
    barColor: '#38bdf8',
  },
  {
    id: 'action',
    label: 'Action & Combat',
    description: 'Affrontements tactiques, poursuites, embuscades et scènes d’éclat.',
    barColor: '#ef4444',
  },
  {
    id: 'enigmes',
    label: 'Énigmes & Casse-têtes',
    description: 'Mécanismes anciens, codes secrets, runes et déductions logiques.',
    barColor: '#a855f7',
  },
  {
    id: 'peur',
    label: 'Peur & Horreur',
    description: 'Tension oppressante, angoisse, menaces surnaturelles et frissons.',
    barColor: '#e879f9',
  },
  {
    id: 'social',
    label: 'Social & Diplomatie',
    description: 'Négociations, bals, alliances fragiles, persuasion et bluff.',
    barColor: '#f59e0b',
  },
  {
    id: 'exploration',
    label: 'Exploration & Aventure',
    description: 'Voyages périlleux, lieux oubliés, pièges et découvertes.',
    barColor: '#10b981',
  },
  {
    id: 'infiltration',
    label: 'Infiltration & Filature',
    description: 'Discrétion, cambriolage, couverture, espionnage et vol discret.',
    barColor: '#6366f1',
  },
  {
    id: 'emerveillement',
    label: 'Émerveillement & Féerie',
    description: 'Merveilles arcaniques, lieux enchanteurs, poésie, créatures fabuleuses et découvertes grandioses.',
    barColor: '#2dd4bf',
  },
];

export const DEFAULT_GENRE_MIX: GenreMixMap = {
  intrigue: 0,
  enquete: 0,
  action: 0,
  enigmes: 0,
  peur: 0,
  social: 0,
  exploration: 0,
  infiltration: 0,
  emerveillement: 0,
};

export const GENRE_MIX_PRESETS: { id: string; label: string; mix: GenreMixMap }[] = [
  {
    id: 'free',
    label: '100% Libre',
    mix: { ...DEFAULT_GENRE_MIX },
  },
  {
    id: 'intrigue_enquete',
    label: 'Intrigue & Enquête',
    mix: {
      intrigue: 40,
      enquete: 25,
      action: 10,
      enigmes: 10,
      peur: 0,
      social: 15,
      exploration: 0,
      infiltration: 0,
      emerveillement: 0,
    },
  },
  {
    id: 'action_aventure',
    label: 'Action & Aventure',
    mix: {
      intrigue: 15,
      enquete: 10,
      action: 40,
      enigmes: 5,
      peur: 0,
      social: 5,
      exploration: 25,
      infiltration: 0,
      emerveillement: 0,
    },
  },
  {
    id: 'feerie_merveilles',
    label: 'Émerveillement & Aventure',
    mix: {
      intrigue: 10,
      enquete: 10,
      action: 10,
      enigmes: 15,
      peur: 0,
      social: 10,
      exploration: 20,
      infiltration: 0,
      emerveillement: 25,
    },
  },
  {
    id: 'horreur_mystere',
    label: 'Frisson & Mystère',
    mix: {
      intrigue: 20,
      enquete: 25,
      action: 10,
      enigmes: 15,
      peur: 30,
      social: 0,
      exploration: 0,
      infiltration: 0,
      emerveillement: 0,
    },
  },
  {
    id: 'casse_espionnage',
    label: 'Infiltration & Complot',
    mix: {
      intrigue: 30,
      enquete: 10,
      action: 15,
      enigmes: 10,
      peur: 0,
      social: 10,
      exploration: 0,
      infiltration: 25,
      emerveillement: 0,
    },
  },
];

export const DEFAULT_VILLAINS_BY_MODE: Record<ScenarioMode, VillainArchetype[]> = {
  cof: [
    {
      id: 'cof_v_necro',
      name: 'Malakor le Reliquaire',
      title: 'Archinécromancien déchu',
      archetype: 'Sorcier immortel & maître des morts',
      motivation: 'Rassembler trois sceaux anciens pour lever une légion sans repos.',
      threatLevel: 'Boss tactique · Magie noire & invocations',
      signatureMethod: 'Manipule des nobles corrompus à distance via des reliques murmurantes.',
    },
    {
      id: 'cof_v_warlord',
      name: 'Commandeur Vaelen',
      title: 'Seigneur de guerre renégat',
      archetype: 'Conquérant implacable & stratège',
      motivation: 'Renverser la couronne locale et instaurer une loi martiale impitoyable.',
      threatLevel: 'Boss martial · Armée mercenaire & engins de siège',
      signatureMethod: 'Prend des otages civils et frappe les routes commerciales avant d’exiger reddition.',
    },
    {
      id: 'cof_v_cult',
      name: 'Dame Séréna d’Ébène',
      title: 'Haute Prêtresse d’un culte oublié',
      archetype: 'Manipulatrice fanatique & occultiste',
      motivation: 'Réveiller une entité endormie sous la cité lors de la prochaine éclipse.',
      threatLevel: 'Boss social & arcanique · Réseau d’infiltrés',
      signatureMethod: 'Se fait passer pour une mécène bienveillante tout en dirigeant des enlèvements rituels.',
    },
  ],
  cof_tharnea: [
    {
      id: 'th_v_obscure',
      name: 'Vespera de l’Obscure',
      title: 'Tisseuse des Failles',
      archetype: 'Entité corruptrice liée au Codex de l’Obscure',
      motivation: 'Ouvrir une brèche permanente entre Tharnéa et les Terres d’Osgild.',
      threatLevel: 'Boss cauchemardesque · Altération mentale & ombres',
      signatureMethod: 'Contamine les rêves, les sources d’eau et transforme les reliques en pièges vivants.',
    },
    {
      id: 'th_v_alchemist',
      name: 'Maître Morven',
      title: 'Alchimiste des Âmes Sucrées',
      archetype: 'Savant fou & créateur de chimères',
      motivation: 'Distiller l’essence vitale d’une ville entière dans un élixir d’éternité.',
      threatLevel: 'Boss alchimique · Poisons, automates & mutations',
      signatureMethod: 'Distribue des confiseries et remèdes miracles qui asservissent peu à peu ses clients.',
    },
    {
      id: 'th_v_knight',
      name: 'Le Chevalier Cendreux',
      title: 'Héraut de la Couronne Noire',
      archetype: 'Revenant invincible lié par un serment brisé',
      motivation: 'Exterminer les descendants d’une lignée antique ayant scellé son ordre.',
      threatLevel: 'Boss brutal · Résistances surnaturelles & terreur',
      signatureMethod: 'Traque ses cibles de nuit au son d’une cloche funèbre qui glace le sang.',
    },
  ],
  hp: [
    {
      id: 'hp_v_darkwizard',
      name: 'Septimus Malfoy-Vane',
      title: 'Mage Noir héritier de reliques interdites',
      archetype: 'Duelliste impitoyable & maître des Sortilèges Impardonnables',
      motivation: 'Mettre la main sur un artéfact de l’époque des Fondateurs dissimulé à Poudlard ou au Ministère.',
      threatLevel: 'Boss sorcier · Duels, malédictions & Légilimancie',
      signatureMethod: 'Fait chanter des fonctionnaires du Ministère sous Impero et efface les mémoires.',
    },
    {
      id: 'hp_v_poacher',
      name: 'Gideon Vance',
      title: 'Trafiquant d’Animaux Fantastiques',
      archetype: 'Braconnier sans scrupules & alchimiste clandestin',
      motivation: 'Capturer une créature magique rarissime pour vendre ses organes au marché noir de l’Allée des Embrumes.',
      threatLevel: 'Boss rusé · Pièges magiques & bêtes dressées',
      signatureMethod: 'Utilise des Portoloins pirates, des philtres de confusion et des cages anti-transplanage.',
    },
    {
      id: 'hp_v_inquisitor',
      name: 'Directrice Dorothea Flint',
      title: 'Haute Inquisitrice fanatique',
      archetype: 'Autorité corrompue & manipulatrice politique',
      motivation: 'Prendre le contrôle de l’institution magique et purger toute dissidence sous couvert d’ordre.',
      threatLevel: 'Boss d’intrigue · Décrets, espions & détraqueurs',
      signatureMethod: 'Piège les héros avec des règles absurdes, des mouchards et des vérifications au Veritaserum.',
    },
  ],
  coc: [
    {
      id: 'coc_v_syndicate',
      name: 'Victor Kaelen',
      title: 'PDG d’une société militaire privée',
      archetype: 'Cerveau criminel & technocrate sans morale',
      motivation: 'Déclencher une crise géopolitique ou une cyber-panne majeure pour monnayer sa solution de sécurité.',
      threatLevel: 'Boss stratégique · Mercenaires high-tech & médias',
      signatureMethod: 'Efface toutes preuves numériques, achète des élus et frappe via des cellules jetables.',
    },
    {
      id: 'coc_v_rogue',
      name: 'Agent "Zéro" (Nadia Rostova)',
      title: 'Espionne renégate des services spéciaux',
      archetype: 'Infiltratrice caméléon & tueuse d’élite',
      motivation: 'Vendre un dossier classifié ou une arme biologique au plus offrant avant de disparaître.',
      threatLevel: 'Boss létal · Embuscades, poisons & contre-espionnage',
      signatureMethod: 'Usurpe l’identité d’alliés des PJ et retourne leurs propres agences contre eux.',
    },
    {
      id: 'coc_v_occult',
      name: 'Dr Julian Sterling',
      title: 'Milliardaire & collectionneur occulte',
      archetype: 'Érudit fanatique cherchant l’immortalité',
      motivation: 'Tester un protocole interdit mêlant neurosciences et rituel ancien sur une population isolée.',
      threatLevel: 'Boss hybride · Gardes armés & anomalies',
      signatureMethod: 'Finance des fondations caritatives comme couverture pour ses laboratoires souterrains.',
    },
  ],
};

export const DEFAULT_MINIONS_BY_MODE: Record<ScenarioMode, MinionTypeOption[]> = {
  cof: [
    { id: 'm_cultists', label: 'Cultistes fanatiques', description: 'Disciples masqués prêts au sacrifice pour accomplir le rituel.' },
    { id: 'm_undead', label: 'Morts-vivants (Squelettes & Goules)', description: 'Troupes infatigables animées par la nécromancie.' },
    { id: 'm_mercs', label: 'Mercenaires & Brigands organisés', description: 'Vétérans disciplinés payés en or sonnant et trébuchant.' },
    { id: 'm_goblins', label: 'Peaux-vertes & Pillards', description: 'Hordes rusées tendant des embuscades et des pièges.' },
    { id: 'm_assassins', label: 'Guilde d’Assassins & Espions', description: 'Ombres silencieuses armées de lames empoisonnées.' },
    { id: 'm_beasts', label: 'Monstres apprivoisés', description: 'Loups sanguinaires, gargouilles ou créatures des cavernes.' },
  ],
  cof_tharnea: [
    { id: 'm_ombres', label: 'Ombres de l’Obscure', description: 'Créatures spectrales se nourrissant de peur et de lumière.' },
    { id: 'm_mutants', label: 'Chérubins & Chimères alchimiques', description: 'Expériences instables issues des laboratoires de Tharnéa.' },
    { id: 'm_corrupted', label: 'Gardes corrompus par les reliques', description: 'Soldats sous l’emprise d’artéfacts maudits.' },
    { id: 'm_cultists_th', label: 'Zélotes de la Faille', description: 'Prêtres renégats maniant des malédictions mentales.' },
  ],
  hp: [
    { id: 'm_deatheaters', label: 'Mages Noirs masqués', description: 'Sorciers adeptes des sortilèges offensifs et du Transplanage.' },
    { id: 'm_snatchers', label: 'Rafleurs & Braconniers', description: 'Chasseurs de primes brutaux traquant créatures et fugitifs.' },
    { id: 'm_dementors', label: 'Détraqueurs & Esprits sombres', description: 'Gardiens glacials drainant l’espoir et la joie.' },
    { id: 'm_infiltrators', label: 'Fonctionnaires sous Impero / Mouchards', description: 'Alliés innocents manipulés ou espions dans l’école.' },
    { id: 'm_creatures', label: 'Créatures magiques hostiles', description: 'Acromentules, Lutins de Cornouailles, Épouvantards ou Inferi.' },
  ],
  coc: [
    { id: 'm_pmc', label: 'Commandos & Gardes privés', description: 'Opérateurs armés en gilet kevlar avec liaisons radio.' },
    { id: 'm_hackers', label: 'Cellule Cyber & Drones', description: 'Piratage de caméras, brouillage et surveillance tactique.' },
    { id: 'm_mob', label: 'Hommes de main du Syndicat', description: 'Gros bras, chauffeurs et nettoyeurs urbains.' },
    { id: 'm_corrupt', label: 'Agents corrompus & Taupes', description: 'Policiers, avocats ou journalistes à la solde du méchant.' },
  ],
};

export function buildScenarioMarkdown(scenario: GeneratedScenario): string {
  const lines: string[] = [];
  lines.push(`# ${scenario.title}`);
  if (scenario.subtitle) lines.push(`*${scenario.subtitle}*`);
  lines.push('');
  if (scenario.parentScenarioTitle) {
    lines.push(
      `- **Suite directe de** : ${scenario.parentScenarioTitle}${
        scenario.sequelOriginOutcome ? ` (Suite à : ${scenario.sequelOriginOutcome})` : ''
      }`
    );
  }
  lines.push(`- **Univers** : ${SCENARIO_MODES.find((m) => m.id === scenario.mode)?.label || scenario.mode}`);
  if (scenario.mode === 'cof_tharnea') {
    const thPct = Math.max(0, Math.min(100, Math.round(Number(scenario.tharneaDominancePct ?? 50))));
    const catNote =
      scenario.includeTharneaCatalog === false
        ? ' · Catalogue Tharnéa exclu'
        : ' · Sorts, catalogue & bestiaire Tharnéa autorisés';
    lines.push(`- **Dominance Tharnéa / Fantasy** : ${thPct}% Tharnéa · ${100 - thPct}% Fantasy${catNote}`);
  }
  lines.push(`- **Groupe** : ${scenario.groupConcept}`);
  lines.push(`- **But commun** : ${scenario.sharedQuestGoal}`);
  lines.push(`- **Progression** : ${scenario.levelProgressionSummary}`);
  if (scenario.genreMix) {
    const activeMix = SCENARIO_GENRE_DIMENSIONS.filter((d) => (scenario.genreMix?.[d.id] || 0) > 0);
    if (activeMix.length > 0) {
      const assigned = activeMix.reduce((acc, d) => acc + (scenario.genreMix?.[d.id] || 0), 0);
      const freePct = Math.max(0, 100 - assigned);
      const parts = activeMix.map((d) => `${d.label} ${scenario.genreMix?.[d.id]}%`);
      if (freePct > 0) parts.push(`Libre ${freePct}%`);
      lines.push(`- **Direction scénaristique** : ${parts.join(' · ')}`);
    }
  }
  lines.push('');
  lines.push('## Synopsis');
  lines.push(scenario.synopsis);
  lines.push('');
  lines.push('## Vérité secrète (MJ uniquement)');
  lines.push(scenario.secretGmTruth);
  lines.push('');
  lines.push('## Situation de départ');
  lines.push(scenario.openingHook);
  lines.push('');
  if (scenario.openingStaging) {
    lines.push('## Mise en situation & Lancement');
    if (scenario.openingStaging.readAloudIntro) {
      lines.push(`> ${scenario.openingStaging.readAloudIntro}`);
      lines.push('');
    }
    if (scenario.openingStaging.gmSetupNotes) {
      lines.push(`**Mise en place MJ :** ${scenario.openingStaging.gmSetupNotes}`);
      lines.push('');
    }
  }
  lines.push('## Objectifs individuels des PJ');
  scenario.pjGoals.forEach((g) => {
    const details = [g.raceLabel, g.profilLabel, g.archetypeHint].filter(Boolean).join(' · ');
    lines.push(`- **${g.pjName}** (${details || 'Aventurier'}) : ${g.personalGoal}`);
  });
  lines.push('');
  lines.push('## Lieux clés');
  scenario.keyLocations.forEach((loc) => {
    lines.push(`### ${loc.name}`);
    lines.push(`**Ambiance :** ${loc.atmosphere}`);
    if (loc.visualDetails) lines.push(`**Descriptif sensoriel :** ${loc.visualDetails}`);
    if (loc.tacticalAndInteractions)
      lines.push(`**Interactions & Enjeux :** ${loc.tacticalAndInteractions}`);
    lines.push(`*Secrets MJ :* ${loc.secrets}`);
    lines.push('');
  });
  lines.push('## Déroulé par Séance');
  scenario.sessions.forEach((s) => {
    lines.push(`### Séance ${s.sessionNumber} — ${s.title} (${s.estimatedHours}h)`);
    lines.push(`**Objectif de la séance :** ${s.objective}`);
    if (s.sessionBriefing) {
      lines.push(`**Fil conducteur MJ :** ${s.sessionBriefing}`);
    }
    lines.push('');
    s.scenes.forEach((sc, idx) => {
      lines.push(
        `#### Scène ${idx + 1} : ${sc.title} [${sc.sceneType} · ~${sc.durationMinutes} min]${
          sc.locationName ? ` — Lieu : ${sc.locationName}` : ''
        }`
      );
      if (sc.settingDescription) {
        lines.push(`**Descriptif du décor :** ${sc.settingDescription}`);
      }
      if (sc.readAloudText) {
        lines.push(`> ${sc.readAloudText}`);
        lines.push('');
      }
      lines.push(`**Notes MJ :** ${sc.gmGuidance}`);
      if (sc.transitionGuide) {
        lines.push(`**Transition MJ (A → B) :** ${sc.transitionGuide}`);
      }
      if (sc.challengesAndTests.length > 0) {
        lines.push('**Tests & Défis :**');
        sc.challengesAndTests.forEach((t) => lines.push(`- ${t}`));
      }
      if (sc.encounters) {
        lines.push(`**Rencontres :** ${sc.encounters}`);
      }
      if (sc.levelUpTrigger) {
        lines.push(`**Passage de niveau :** ${sc.levelUpTrigger}`);
      }
      lines.push('');
    });
    if (s.cliffhanger) {
      lines.push(`**Fin de séance / Cliffhanger :** ${s.cliffhanger}`);
      lines.push('');
    }
  });
  lines.push('## PNJ du Scénario');
  scenario.npcBriefs.forEach((n) => {
    lines.push(`- **${n.name}** (${n.role} · Niv.${n.suggestedLevel} · ${n.factionOrAllegiance}) — ${n.personality}. *Secret :* ${n.secret}. *Tactique :* ${n.combatTactics}`);
  });
  lines.push('');
  lines.push('## Dénouements & Récompenses');
  scenario.endingsAndRewards.forEach((e) => {
    lines.push(`- **${e.outcome}** : ${e.description}`);
    if (e.followUpHook) {
      lines.push(`  - *Piste de suite / Quête secondaire :* ${e.followUpHook}`);
    }
  });
  return lines.join('\n');
}

/**
 * Transforme les PNJ générés par l'IA en fiches `Character` 100% conformes à Chroniques Oubliées
 * (races/origines réelles, profils réels, PV/DEF/PM calculés, équipement de départ, portraits SVG).
 */
export function materializeGeneratedNpcs(
  rawList: RawGeneratedNpcPayload[],
  mode: ScenarioMode
): { characters: Character[]; combatants: Combatant[] } {
  const { gameSystem } = scenarioModeToGameSystem(mode);
  const db = getDatabaseForSystem(gameSystem);
  const now = Date.now();

  const characters: Character[] = [];
  const combatants: Combatant[] = [];

  rawList.forEach((raw, idx) => {
    const matchedRace =
      db.races.find((r) => r.id.toLowerCase() === (raw.raceId || '').toLowerCase()) ||
      db.races.find((r) => r.n.toLowerCase() === (raw.raceId || '').toLowerCase()) ||
      db.races[0];

    const matchedProfil =
      db.profils.find((p) => p.id.toLowerCase() === (raw.profilId || '').toLowerCase()) ||
      db.profils.find((p) => p.n.toLowerCase() === (raw.profilId || '').toLowerCase()) ||
      db.profils[0];

    const safeLevel = Math.max(1, Math.min(20, Math.round(Number(raw.level) || 1)));
    const safeBase: Record<CaracName, number> = {
      FOR: Math.max(4, Math.min(22, Number(raw.base?.FOR) || 11)),
      DEX: Math.max(4, Math.min(22, Number(raw.base?.DEX) || 11)),
      CON: Math.max(4, Math.min(22, Number(raw.base?.CON) || 11)),
      INT: Math.max(4, Math.min(22, Number(raw.base?.INT) || 11)),
      SAG: Math.max(4, Math.min(22, Number(raw.base?.SAG) || 11)),
      CHA: Math.max(4, Math.min(22, Number(raw.base?.CHA) || 11)),
    };

    const rb = matchedRace?.b || {};
    const dv = matchedProfil?.dv || 8;
    const modCon = getMod(safeBase.CON + (rb.CON || 0));
    const modDex = getMod(safeBase.DEX + (rb.DEX || 0));

    const baseHp = Math.max(2, dv + modCon);
    const avgGain = Math.max(1, Math.floor(dv / 2) + 1 + modCon);
    const computedHp = Math.max(4, baseHp + Math.max(0, safeLevel - 1) * avgGain);

    let computedPm = 0;
    if (matchedProfil?.mag) {
      const magCarac = matchedProfil.mag as CaracName;
      const modMag = getMod(safeBase[magCarac] + (rb[magCarac] || 0));
      computedPm =
        gameSystem === 'hp'
          ? Math.max(6, 4 + safeLevel * 3 + Math.max(0, modMag) * 2)
          : Math.max(1, safeLevel + Math.max(0, modMag));
    }

    const pkg = getStartingPackageForProfil(matchedProfil.id, gameSystem);
    const armes = [...pkg.armes.map((w) => ({ ...w }))];
    if (raw.customWeaponName && raw.customWeaponName.trim()) {
      const alreadyExists = armes.some(
        (a) => a.n.toLowerCase() === raw.customWeaponName!.trim().toLowerCase()
      );
      if (!alreadyExists) {
        armes.unshift({
          n: raw.customWeaponName.trim(),
          t: gameSystem === 'hp' ? 'Magique' : gameSystem === 'coc' ? 'Feu / Tactique' : 'Spéciale',
          dm: raw.customWeaponDmg?.trim() || '1d8',
          crit: '20',
          por: gameSystem === 'hp' ? '30 m' : 'Contact',
          props: 'Arme signature du PNJ',
        });
      }
    }

    const rolePnj = raw.rolePnj || 'Allié du groupe';
    const isEnemy = rolePnj === 'Ennemi';
    const traitsSummary = [
      raw.titre ? `${raw.titre}` : '',
      raw.persoTraits || '',
      raw.secret ? `Secret : ${raw.secret}` : '',
      raw.combatTactics ? `Tactique : ${raw.combatTactics}` : '',
      raw.notes || '',
    ]
      .filter(Boolean)
      .join(' · ');

    const charId = `sc_pnj_${now}_${idx}_${Math.random().toString(36).slice(2, 6)}`;
    const draftChar: Character = {
      id: charId,
      system: gameSystem,
      name: raw.name?.trim() || `PNJ ${idx + 1}`,
      player: `PNJ · ${rolePnj}`,
      race: matchedRace.id,
      profil: matchedProfil.id,
      level: safeLevel,
      base: safeBase,
      rb: { ...rb },
      hpBase: computedHp,
      hpMaxAuto: computedHp,
      hpMaxManual: computedHp,
      hp: computedHp,
      pmMaxManual: computedPm,
      pm: computedPm,
      ptsCap: 0,
      ptsCapCadeaux: 0,
      bourse:
        gameSystem === 'hp'
          ? { po: isEnemy ? 25 : 12, pa: 5, pc: 0 }
          : gameSystem === 'coc'
          ? { po: isEnemy ? 450 : 180, pa: 0, pc: 0 }
          : { po: isEnemy ? 15 : 3, pa: 10, pc: 0 },
      caps: [],
      armes,
      inventaire: pkg.inventaire.map((it) => ({ ...it })),
      customSorts: [],
      arm: pkg.arm || '',
      bou: pkg.bou || '',
      bonus: { pv: 0, def: 0, init: 0 },
      persoTraits: traitsSummary,
      etats: [],
      isPnj: true,
      rolePnj,
    };

    const portrait = buildCharacterPortraitDataUrl(
      {
        name: draftChar.name,
        race: draftChar.race,
        profil: draftChar.profil,
        persoTraits: draftChar.persoTraits,
      },
      idx
    );

    const sanitized = sanitizeCharacter({
      ...draftChar,
      portrait,
    });

    characters.push(sanitized);

    const armorDefBonus = (pkg.arm || '').match(/\+(\d+)\s*DEF/i)?.[1]
      ? parseInt((pkg.arm || '').match(/\+(\d+)\s*DEF/i)![1], 10)
      : gameSystem === 'hp'
      ? 2
      : 0;
    const shieldDefBonus = (pkg.bou || '').match(/\+(\d+)\s*DEF/i)?.[1]
      ? parseInt((pkg.bou || '').match(/\+(\d+)\s*DEF/i)![1], 10)
      : 0;
    const computedDef = Math.max(10, 10 + modDex + armorDefBonus + shieldDefBonus + (matchedRace.defb || 0));
    const totalDex = safeBase.DEX + (rb.DEX || 0);
    const weaponSummary = armes
      .slice(0, 2)
      .map((a) => `${a.n} (${a.dm})`)
      .join(', ');

    combatants.push({
      id: `c_${charId}`,
      n: raw.titre ? `${sanitized.name} (${raw.titre})` : `${sanitized.name} (${rolePnj})`,
      isPj: !isEnemy,
      isPnj: true,
      hp: sanitized.hp,
      hpMax: sanitized.hpMaxManual || sanitized.hp,
      def: computedDef,
      baseInit: totalDex,
      init: totalDex,
      notes: `${weaponSummary || 'Mains nues'} · ${raw.combatTactics || traitsSummary}`,
      pjRefId: sanitized.id,
      etats: [],
    });
  });

  return { characters, combatants };
}
