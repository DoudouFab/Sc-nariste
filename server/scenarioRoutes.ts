import { Router, Request, Response } from 'express';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const router = Router();

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw Object.assign(
      new Error("La clé API Gemini (GEMINI_API_KEY) n'est pas configurée sur le serveur."),
      { status: 500 }
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function describeMode(mode: string, tharneaDominancePct?: number): string {
  switch (mode) {
    case 'cof_tharnea': {
      const thPct = Math.max(0, Math.min(100, Math.round(Number(tharneaDominancePct ?? 50))));
      const fanPct = 100 - thPct;
      let balanceGuidance =
        "Équilibre harmonieux (moitié Fantasy d'Osgild, moitié mystères obscurs de Tharnéa).";
      if (thPct === 0) {
        balanceGuidance =
          "Ambiance 100% Fantasy classique des Terres d'Osgild (aucun élément horrifique ou arcanique de Tharnéa).";
      } else if (thPct <= 30) {
        balanceGuidance =
          "Dominante Fantasy classique d'Osgild, ponctuée de touches discrètes de Tharnéa (quelques reliques, créatures ou rumeurs de l'Obscure en arrière-plan).";
      } else if (thPct >= 75) {
        balanceGuidance =
          "Forte dominante Tharnéa (Codex de l'Obscure, horreur arcanique, failles, alchimie trouble et créatures ténébreuses au cœur de l'intrigue) sur une base Fantasy.";
      }
      return `Chroniques Oubliées Fantasy + Extension Tharnéa — Équilibre souhaité : ${fanPct}% Fantasy classique (Terres d'Osgild : royaumes, guildes, peuples et magie héroïque) / ${thPct}% Tharnéa (Codex de l'Obscure : horreur arcanique, artéfacts maudits, confiseries alchimiques, failles dimensionnelles et créatures ténébreuses). ${balanceGuidance}`;
    }
    case 'hp':
      return 'Monde des Sorciers (univers inspiré de Harry Potter & Animaux Fantastiques : Poudlard, Maisons, Ministère de la Magie, Aurors, créatures magiques, sortilèges, potions, Quidditch et secrets anciens).';
    case 'coc':
      return "Chroniques Oubliées Contemporain (époque moderne : espionnage, enquête policière, contre-terrorisme, cybercriminalité, factions occultes urbaines ou action tactique).";
    case 'cof':
    default:
      return "Chroniques Oubliées Fantasy (Terres d'Osgild : donjons, royaumes, guildes, magie arcanique et divine, peuples fantasy classiques).";
  }
}

const GENRE_LABELS: Record<string, string> = {
  intrigue: 'Intrigue & Complot',
  enquete: 'Enquête & Investigation',
  action: 'Action & Combat',
  enigmes: 'Énigmes & Casse-têtes',
  peur: 'Peur & Horreur',
  social: 'Social & Diplomatie',
  exploration: 'Exploration & Aventure',
  infiltration: 'Infiltration & Filature',
};

function describeGenreMix(genreMix: Record<string, number> | undefined): string {
  if (!genreMix || typeof genreMix !== 'object') {
    return 'Direction scénaristique : 100% libre — choisis librement le meilleur équilibre narratif.';
  }
  const entries = Object.entries(GENRE_LABELS)
    .map(([key, label]) => ({
      key,
      label,
      pct: Math.max(0, Math.min(100, Math.round(Number(genreMix[key]) || 0))),
    }))
    .filter((e) => e.pct > 0)
    .sort((a, b) => b.pct - a.pct);

  if (entries.length === 0) {
    return 'Direction scénaristique : 100% libre — choisis librement le meilleur équilibre entre intrigue, enquête, action, énigmes, tension, social et exploration.';
  }

  const assigned = entries.reduce((sum, e) => sum + e.pct, 0);
  const freePct = Math.max(0, 100 - assigned);

  const lines = entries.map((e) => `  • ${e.label} : ~${e.pct}%`);
  if (freePct > 0) {
    lines.push(
      `  • Part libre à compléter selon ton inspiration (${freePct}%) : complète librement avec les ressorts narratifs les plus adaptés à l'histoire.`
    );
  }

  return `Direction scénaristique souhaitée (boussole créative souple, à utiliser comme tendance générale d'ambiance et de rythme — ne pas chercher une précision mathématique rigide) :\n${lines.join('\n')}`;
}

const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.1-flash-lite';

function isTransientError(err: any): boolean {
  const status = err?.status || err?.code;
  const msg = String(err?.message || '');
  return (
    status === 500 ||
    status === 503 ||
    status === 504 ||
    status === 429 ||
    status === 'TIMEOUT' ||
    !status ||
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('DEADLINE_EXCEEDED') ||
    msg.includes('TIMEOUT')
  );
}

function stripJsonFences(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
  }
  return trimmed;
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(Object.assign(new Error(`TIMEOUT (${label})`), { code: 'TIMEOUT', status: 504 }));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

let primaryDegradedUntil = 0;

async function callGeminiJson<T>(params: {
  systemInstruction: string;
  prompt: string;
  responseSchema: any;
  thinkingLevel?: ThinkingLevel;
  primaryTimeoutMs?: number;
  fallbackTimeoutMs?: number;
}): Promise<T> {
  const ai = getGeminiClient();
  const primaryTimeout = params.primaryTimeoutMs ?? 9000;
  const fallbackTimeout = params.fallbackTimeoutMs ?? 25000;
  const now = Date.now();
  const skipPrimary = now < primaryDegradedUntil;

  const attempts: Array<{ model: string; useThinking: boolean; delayMs: number; timeoutMs: number }> = skipPrimary
    ? [
        { model: FALLBACK_MODEL, useThinking: false, delayMs: 0, timeoutMs: fallbackTimeout },
        { model: FALLBACK_MODEL, useThinking: false, delayMs: 700, timeoutMs: fallbackTimeout },
      ]
    : [
        { model: PRIMARY_MODEL, useThinking: true, delayMs: 0, timeoutMs: primaryTimeout },
        { model: FALLBACK_MODEL, useThinking: false, delayMs: 150, timeoutMs: fallbackTimeout },
        { model: FALLBACK_MODEL, useThinking: false, delayMs: 800, timeoutMs: fallbackTimeout },
      ];

  let lastError: any;
  for (const step of attempts) {
    if (step.delayMs > 0) {
      await new Promise((r) => setTimeout(r, step.delayMs));
    }
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: step.model,
          contents: params.prompt,
          config: {
            systemInstruction: params.systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: params.responseSchema,
            ...(step.useThinking && params.thinkingLevel
              ? { thinkingConfig: { thinkingLevel: params.thinkingLevel } }
              : {}),
          },
        }),
        step.timeoutMs,
        step.model
      );

      const rawText = stripJsonFences(response.text ?? '');
      if (!rawText) {
        throw new Error('Réponse vide renvoyée par le modèle Gemini.');
      }
      return JSON.parse(rawText) as T;
    } catch (err: any) {
      lastError = err;
      if (step.model === PRIMARY_MODEL && isTransientError(err)) {
        primaryDegradedUntil = Date.now() + 180_000;
        console.info(`[Scenario Gemini Failover] ${PRIMARY_MODEL} indisponible (${err?.status || err?.code || 'err'}), bascule sur ${FALLBACK_MODEL}.`);
      } else {
        console.warn(`[Scenario Gemini Attempt Failed] model=${step.model}:`, err?.status || err?.code || err?.message);
      }
      if (!isTransientError(err)) {
        break;
      }
    }
  }
  throw lastError;
}

function handleApiError(res: Response, err: any) {
  console.error('[Scenario Gemini API Error]', err);
  const status = typeof err?.status === 'number' ? err.status : 500;
  const rawMessage = String(err?.message || 'Erreur inconnue lors de la génération.');

  if (status === 403 || rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED')) {
    return res.status(403).json({
      error: "Clé API Gemini invalide ou refusée. Vérifiez la clé dans le panneau Settings > Secrets.",
    });
  }
  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return res.status(429).json({
      error: "Quota de requêtes Gemini temporairement atteint. Patientez quelques instants avant de réessayer.",
    });
  }
  if (status === 503 || rawMessage.includes('UNAVAILABLE') || rawMessage.includes('high demand')) {
    return res.status(503).json({
      error: "Les serveurs Gemini connaissent actuellement un fort pic de demande. Patientez quelques secondes puis cliquez à nouveau sur Générer.",
    });
  }
  return res.status(status >= 400 && status < 600 ? status : 500).json({
    error: rawMessage,
  });
}

// 1. Générer 4 trames de fond avec enjeux & intrigues
router.post('/generate-hooks', async (req: Request, res: Response) => {
  try {
    const {
      mode = 'cof',
      tharneaDominancePct = 50,
      playerCount = 4,
      startLevel = 1,
      hasLevelUp = false,
      levelUps = [],
      sessionCount = 2,
      sessionDurationHours = 3,
      genreMix,
      customThemePrompt = '',
    } = req.body || {};

    const progressionText =
      hasLevelUp && Array.isArray(levelUps) && levelUps.length > 0
        ? `Passage(s) de niveau prévu(s) : ${levelUps.map((l: any) => `Niv.${l.targetLevel} (${l.timing})`).join(', ')}.`
        : 'Pas de passage de niveau prévu en cours de scénario.';

    const prompt = `
Univers de jeu : ${describeMode(mode, tharneaDominancePct)}
Paramètres de table :
- Nombre de PJ : ${playerCount}
- Niveau de départ : ${startLevel}
- ${progressionText}
- Format : ${sessionCount} séance(s) d'environ ${sessionDurationHours}h chacune.
${describeGenreMix(genreMix)}
${customThemePrompt ? `- Souhaits / Mots-clés du MJ : "${customThemePrompt}"` : ''}

Propose exactement 4 trames de fond originales, distinctes et jouables pour ce format, en t'inspirant de la direction scénaristique souhaitée.
Chaque trame doit contenir un enjeu fort (ce qui arrive si les PJ échouent), une intrigue cachée (le secret que le MJ révélera), un lieu central mémorable et une tonalité claire.
Réponds exclusivement en français.`;

    const data = await callGeminiJson<{ hooks: any[] }>({
      systemInstruction:
        "Tu es un auteur expert de scénarios de jeu de rôle pour Chroniques Oubliées. Tu écris en français clair, évocateur et directement exploitable autour d'une table.",
      prompt,
      thinkingLevel: ThinkingLevel.LOW,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          hooks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                title: { type: Type.STRING },
                pitch: { type: Type.STRING },
                stakes: { type: Type.STRING },
                secretPlot: { type: Type.STRING },
                keyLocation: { type: Type.STRING },
                tone: { type: Type.STRING },
              },
              required: ['id', 'title', 'pitch', 'stakes', 'secretPlot', 'keyLocation', 'tone'],
            },
          },
        },
        required: ['hooks'],
      },
    });

    res.json(data);
  } catch (err) {
    handleApiError(res, err);
  }
});

// 2. Générer des suggestions de Super Méchant & Accolytes liés à la trame choisie
router.post('/generate-antagonists', async (req: Request, res: Response) => {
  try {
    const {
      mode = 'cof',
      tharneaDominancePct = 50,
      startLevel = 1,
      genreMix,
      selectedHook,
    } = req.body || {};
    if (!selectedHook?.title) {
      return res.status(400).json({ error: 'Aucune trame de fond sélectionnée.' });
    }

    const prompt = `
Univers : ${describeMode(mode, tharneaDominancePct)}
Niveau de départ des PJ : ${startLevel}
${describeGenreMix(genreMix)}
Trame sélectionnée : "${selectedHook.title}"
Accroche : ${selectedHook.pitch}
Enjeu : ${selectedHook.stakes}
Secret d'intrigue : ${selectedHook.secretPlot}
Lieu clé : ${selectedHook.keyLocation}

Propose :
- 4 archétypes de Super Méchant parfaitement intégrés à cette trame et à son dosage d'ambiance (avec nom évocateur, titre, archétype, motivation profonde, niveau de menace adapté, et méthode signature).
- 6 types d'Accolytes / Sbires variés pouvant servir ce méchant dans cette intrigue.
Réponds exclusivement en français.`;

    const data = await callGeminiJson<{ villains: any[]; minions: any[] }>({
      systemInstruction:
        'Tu es un créateur d’antagonistes mémorables pour Chroniques Oubliées. Propose des méchants nuancés et des sbires cohérents avec la trame.',
      prompt,
      thinkingLevel: ThinkingLevel.LOW,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          villains: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                name: { type: Type.STRING },
                title: { type: Type.STRING },
                archetype: { type: Type.STRING },
                motivation: { type: Type.STRING },
                threatLevel: { type: Type.STRING },
                signatureMethod: { type: Type.STRING },
              },
              required: [
                'id',
                'name',
                'title',
                'archetype',
                'motivation',
                'threatLevel',
                'signatureMethod',
              ],
            },
          },
          minions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                label: { type: Type.STRING },
                description: { type: Type.STRING },
              },
              required: ['id', 'label', 'description'],
            },
          },
        },
        required: ['villains', 'minions'],
      },
    });

    res.json(data);
  } catch (err) {
    handleApiError(res, err);
  }
});

// 3. Générer 3 propositions de Groupe de PJ, Situation de départ, But commun & Buts individuels
router.post('/generate-group-premises', async (req: Request, res: Response) => {
  try {
    const {
      mode = 'cof',
      tharneaDominancePct = 50,
      playerCount = 4,
      pjSlots = [],
      genreMix,
      selectedHook,
      selectedVillain,
      selectedMinions = [],
    } = req.body || {};

    const pjNamesDesc = Array.isArray(pjSlots) && pjSlots.length > 0
      ? pjSlots
          .map((p: any, idx: number) => {
            const details = [p.raceLabel, p.profilLabel, p.archetypeHint].filter(Boolean).join(' · ');
            return `${idx + 1}. ${p.name || `PJ ${idx + 1}`}${details ? ` (${details})` : ''}`;
          })
          .join('\n')
      : `${playerCount} PJ`;

    const prompt = `
Univers : ${describeMode(mode, tharneaDominancePct)}
${describeGenreMix(genreMix)}
Trame : ${selectedHook?.title || 'Libre'} — ${selectedHook?.pitch || ''}
Enjeu : ${selectedHook?.stakes || ''}
Super Méchant : ${selectedVillain ? `${selectedVillain.name} (${selectedVillain.title}) — ${selectedVillain.motivation}` : 'Non défini'}
Accolytes : ${Array.isArray(selectedMinions) ? selectedMinions.map((m: any) => m.label).join(', ') : ''}

Les ${playerCount} PJ autour de la table :
${pjNamesDesc}

Propose exactement 3 concepts de groupe distincts. Pour chaque proposition :
- groupType : Quel genre de groupe forment les PJ (ex : escouade, confrérie, élèves d'une brigade, mercenaires...)
- openingSituation : Ce qu'ils font exactement là au début de la partie (scène d'ouverture concrète)
- sharedGoal : Le but commun de quête qui unit tout le groupe
- pjGoals : Un tableau contenant EXACTEMENT ${playerCount} buts personnels distincts (un par PJ, dans l'ordre, liés à l'intrigue et donnant envie d'agir).
Réponds exclusivement en français.`;

    const data = await callGeminiJson<{ premises: any[] }>({
      systemInstruction:
        'Tu es un maître du jeu expérimenté qui sait souder un groupe de joueurs dès la première minute de jeu.',
      prompt,
      thinkingLevel: ThinkingLevel.LOW,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          premises: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                groupType: { type: Type.STRING },
                openingSituation: { type: Type.STRING },
                sharedGoal: { type: Type.STRING },
                pjGoals: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ['id', 'groupType', 'openingSituation', 'sharedGoal', 'pjGoals'],
            },
          },
        },
        required: ['premises'],
      },
    });

    res.json(data);
  } catch (err) {
    handleApiError(res, err);
  }
});

const SCENARIO_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    subtitle: { type: Type.STRING },
    synopsis: { type: Type.STRING },
    secretGmTruth: { type: Type.STRING },
    sharedQuestGoal: { type: Type.STRING },
    groupConcept: { type: Type.STRING },
    openingHook: { type: Type.STRING },
    openingStaging: {
      type: Type.OBJECT,
      properties: {
        readAloudIntro: { type: Type.STRING },
        gmSetupNotes: { type: Type.STRING },
      },
      required: ['readAloudIntro', 'gmSetupNotes'],
    },
    levelProgressionSummary: { type: Type.STRING },
    keyLocations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          atmosphere: { type: Type.STRING },
          visualDetails: { type: Type.STRING },
          tacticalAndInteractions: { type: Type.STRING },
          secrets: { type: Type.STRING },
        },
        required: ['name', 'atmosphere', 'visualDetails', 'tacticalAndInteractions', 'secrets'],
      },
    },
    sessions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          sessionNumber: { type: Type.INTEGER },
          title: { type: Type.STRING },
          estimatedHours: { type: Type.NUMBER },
          objective: { type: Type.STRING },
          sessionBriefing: { type: Type.STRING },
          cliffhanger: { type: Type.STRING },
          scenes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                durationMinutes: { type: Type.INTEGER },
                sceneType: { type: Type.STRING },
                locationName: { type: Type.STRING },
                settingDescription: { type: Type.STRING },
                readAloudText: { type: Type.STRING },
                gmGuidance: { type: Type.STRING },
                transitionGuide: { type: Type.STRING },
                challengesAndTests: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                encounters: { type: Type.STRING },
                levelUpTrigger: { type: Type.STRING },
              },
              required: [
                'title',
                'durationMinutes',
                'sceneType',
                'locationName',
                'settingDescription',
                'readAloudText',
                'gmGuidance',
                'transitionGuide',
                'challengesAndTests',
                'encounters',
              ],
            },
          },
        },
        required: [
          'sessionNumber',
          'title',
          'estimatedHours',
          'objective',
          'sessionBriefing',
          'scenes',
          'cliffhanger',
        ],
      },
    },
    npcBriefs: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          role: { type: Type.STRING },
          factionOrAllegiance: { type: Type.STRING },
          personality: { type: Type.STRING },
          secret: { type: Type.STRING },
          combatTactics: { type: Type.STRING },
          suggestedLevel: { type: Type.INTEGER },
        },
        required: [
          'name',
          'role',
          'factionOrAllegiance',
          'personality',
          'secret',
          'combatTactics',
          'suggestedLevel',
        ],
      },
    },
    endingsAndRewards: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          outcome: { type: Type.STRING },
          description: { type: Type.STRING },
          needsFollowUp: { type: Type.BOOLEAN },
          followUpHook: { type: Type.STRING },
        },
        required: ['outcome', 'description', 'needsFollowUp', 'followUpHook'],
      },
    },
  },
  required: [
    'title',
    'subtitle',
    'synopsis',
    'secretGmTruth',
    'sharedQuestGoal',
    'groupConcept',
    'openingHook',
    'openingStaging',
    'levelProgressionSummary',
    'keyLocations',
    'sessions',
    'npcBriefs',
    'endingsAndRewards',
  ],
};

// 4. Générer le scénario complet pour MJ
router.post('/generate-scenario', async (req: Request, res: Response) => {
  try {
    const config = req.body || {};
    const mode = config.mode || 'cof';
    const playerCount = Number(config.playerCount) || 4;
    const startLevel = Number(config.startLevel) || 1;
    const sessionCount = Math.max(1, Math.min(12, Number(config.sessionCount) || 2));
    const sessionDurationHours = Number(config.sessionDurationHours) || 3;
    const variationSeed = config.variationSeed ? String(config.variationSeed) : '';

    const levelProgressionPrompt =
      config.hasLevelUp && Array.isArray(config.levelUps) && config.levelUps.length > 0
        ? `Passages de niveau demandés :\n${config.levelUps
            .map((lu: any) => `- Passage au Niveau ${lu.targetLevel} : ${lu.timing}`)
            .join('\n')}`
        : `Aucun passage de niveau en cours de scénario (les PJ restent au Niveau ${startLevel} tout du long).`;

    const pjGoalsText = Array.isArray(config.pjGoals)
      ? config.pjGoals
          .map((g: any, i: number) => {
            const details = [g.raceLabel, g.profilLabel, g.archetypeHint].filter(Boolean).join(' · ');
            return `- ${g.pjName || `PJ ${i + 1}`} (${details || 'Libre'}) : ${g.personalGoal}`;
          })
          .join('\n')
      : '';

    const prompt = `
Rédige un scénario complet et directement jouable pour le Meneur de Jeu (Chroniques Oubliées).
${variationSeed ? `IMPORTANT — Nouveau tirage demandé (variation #${variationSeed}) : propose un titre neuf, des péripéties renouvelées, des scènes et rebondissements différents tout en conservant les choix ci-dessous.` : ''}

=== PARAMÈTRES ===
Univers : ${describeMode(mode, config.tharneaDominancePct)}
Nombre de PJ : ${playerCount} · Niveau de départ : ${startLevel}
${levelProgressionPrompt}
Rythme demandé : EXACTEMENT ${sessionCount} séance(s), d'une durée d'environ ${sessionDurationHours}h chacune (${Math.round(sessionDurationHours * 60)} minutes par séance).
${describeGenreMix(config.genreMix)}

=== TRAME & ANTAGONISTES ===
Titre d'inspiration : ${config.selectedHook?.title || 'Scénario original'}
Accroche : ${config.selectedHook?.pitch || ''}
Enjeu principal : ${config.selectedHook?.stakes || ''}
Secret de l'intrigue : ${config.selectedHook?.secretPlot || ''}
Lieu principal : ${config.selectedHook?.keyLocation || ''}

Super Méchant : ${config.selectedVillain?.name || 'Antagoniste principal'} (${config.selectedVillain?.title || ''})
Archétype & Motivation : ${config.selectedVillain?.archetype || ''} — ${config.selectedVillain?.motivation || ''}
Méthode signature : ${config.selectedVillain?.signatureMethod || ''}
Accolytes & Sbires : ${(config.selectedMinions || []).map((m: any) => m.label).join(', ')} ${config.customMinionNote ? `(${config.customMinionNote})` : ''}

=== GROUPE DE PJ & OBJECTIFS ===
Genre de groupe : ${config.groupType || ''}
Situation de départ ("Qu'est-ce qu'ils font là ?") : ${config.openingSituation || ''}
But commun de quête : ${config.sharedGoal || ''}
Buts individuels des PJ :
${pjGoalsText}

=== EXIGENCES STRUCTURELLES & RICHESSE MJ ===
1. "openingStaging" (MISE EN SITUATION COMPLÈTE) :
   - "readAloudIntro" : Un paragraphe immersif de 4 à 6 phrases à lire aux joueurs dès l'ouverture pour poser l'ambiance, le lieu de départ, l'urgence et la scène initiale.
   - "gmSetupNotes" : Explications concrètes pour le MJ afin de lancer la partie (comment rassembler ou impliquer chaque PJ dès les premières minutes, quoi révéler tout de suite, et les premiers choix offerts aux joueurs).
2. "keyLocations" (LIEUX DÉTAILLÉS — 3 à 6 lieux) :
   - Pour chaque lieu : "atmosphere" (ambiance sonore, olfactive, lumineuse), "visualDetails" (descriptif détaillé des pièces, architecture, points d'intérêt visibles), "tacticalAndInteractions" (éléments interactifs, obstacles, pièges, couverts ou ressources utiles), et "secrets" (passages ou indices cachés avec DD).
3. "sessions" : Produis EXACTEMENT ${sessionCount} séance(s), avec un "sessionBriefing" expliquant au MJ comment démarrer la séance et 3 à 5 scènes détaillées totalisant ~${Math.round(sessionDurationHours * 60)} min.
4. SUR CHAQUE SCÈNE :
   - "locationName" : Nom exact du lieu de la scène.
   - "settingDescription" : Descriptif sensoriel et concret du décor (ce que les PJ voient, entendent, sentent en arrivant).
   - "readAloudText" : Texte descriptif évocateur prêt à lire aux joueurs (3 à 5 phrases riches).
   - "gmGuidance" : Conseils précis au MJ (attitude des PNJ, indices à lâcher, enjeux cachés).
   - "transitionGuide" : PARAGRAPHE INTERMÉDIAIRE DE TRANSITION MJ ("Comment amener les PJ du point A au point B") — explique concrètement comment mener le groupe de cette scène vers la suivante (indices clés, scène charnière, événement déclencheur si les PJ hésitent, et Plan B si les joueurs ratent les jets).
   - "challengesAndTests" : Tests Chroniques Oubliées précis (FOR/DEX/CON/INT/SAG/CHA + DD).
   - "encounters" : Détail tactique des oppositions / dangers ou "Aucun combat (tension / social)".
   - "levelUpTrigger" : À renseigner si un palier de niveau se déclenche à cet instant.
5. "npcBriefs" : Tous les PNJ importants (Super Méchant, lieutenants, alliés, témoins/commanditaires) avec niveau suggéré cohérent.
6. "endingsAndRewards" : Inclus au moins 3 issues possibles (Succès total, **Victoire partielle / Résultat mitigé nécessitant une quête secondaire**, Échec ou Rebondissement). Pour toute issue partielle ou laissant un fil ouvert, mets "needsFollowUp": true et décris dans "followUpHook" l'amorce concrète de la quête secondaire / suite à jouer !
7. Réponds exclusivement en français, avec un style riche, concret et directement exploitable autour de la table.`;

    const data = await callGeminiJson<any>({
      systemInstruction:
        'Tu es un auteur professionnel de campagnes de jeu de rôle Chroniques Oubliées. Tu rédiges des dossiers MJ complets, très descriptifs, avec des mises en situation claires, des transitions explicites de A à B pour guider le MJ, des lieux détaillés et des pistes de suites.',
      prompt,
      thinkingLevel: ThinkingLevel.MEDIUM,
      primaryTimeoutMs: 22000,
      fallbackTimeoutMs: 45000,
      responseSchema: SCENARIO_RESPONSE_SCHEMA,
    });

    res.json(data);
  } catch (err) {
    handleApiError(res, err);
  }
});

// 4bis. Générateur de suite / quête secondaire à partir d'un dénouement (notamment partiel)
router.post('/generate-sequel', async (req: Request, res: Response) => {
  try {
    const {
      previousScenario,
      selectedOutcome = 'Victoire partielle',
      selectedOutcomeDescription = '',
      customFollowUpNote = '',
      sessionCount = 1,
      sessionDurationHours = 3,
      mode = 'cof',
      tharneaDominancePct = 50,
      genreMix,
    } = req.body || {};

    if (!previousScenario?.title) {
      return res.status(400).json({ error: 'Scénario parent manquant pour générer la suite.' });
    }

    const safeSessionCount = Math.max(1, Math.min(4, Number(sessionCount) || 1));
    const safeHours = Math.max(1, Math.min(8, Number(sessionDurationHours) || 3));

    const prevNpcsText = Array.isArray(previousScenario.npcBriefs)
      ? previousScenario.npcBriefs
          .map((n: any) => `- ${n.name} (${n.role}, Niv.${n.suggestedLevel}) : ${n.secret}`)
          .join('\n')
      : '';

    const prevGoalsText = Array.isArray(previousScenario.pjGoals)
      ? previousScenario.pjGoals
          .map(
            (g: any) =>
              `- ${g.pjName} (${[g.raceLabel, g.profilLabel].filter(Boolean).join(' · ') || 'Aventurier'}) : ${g.personalGoal}`
          )
          .join('\n')
      : '';

    const prompt = `
Rédige la SUITE DIRECTE / QUÊTE SECONDAIRE jouable d'un scénario Chroniques Oubliées suite à l'issue obtenue par les joueurs.

=== CONTEXTE DU SCÉNARIO PRÉCÉDENT ===
Univers : ${describeMode(mode, tharneaDominancePct)}
${describeGenreMix(genreMix || previousScenario.genreMix)}
Titre précédent : "${previousScenario.title}"
Synopsis précédent : ${previousScenario.synopsis}
Vérité secrète précédente : ${previousScenario.secretGmTruth}
Groupe de PJ : ${previousScenario.groupConcept}
Objectifs précédents des PJ :
${prevGoalsText}
PNJ notables déjà connus :
${prevNpcsText}

=== ISSUE QUI DÉCLENCHE CETTE SUITE / QUÊTE SECONDAIRE ===
Résultat obtenu : ${selectedOutcome}
Conséquences : ${selectedOutcomeDescription}
${customFollowUpNote ? `Précisions / Éléments libres du MJ : "${customFollowUpNote}"` : ''}

=== FORMAT DE LA SUITE DEMANDÉ ===
- Format : ${safeSessionCount} séance(s) d'environ ${safeHours}h chacune.
- Fais apparaître les conséquences directes du résultat partiel ou du dénouement précédent (ennemi en fuite, artefact incomplet, allié en danger, dette ou nouvelle menace révélée).
- Fournis tous les détails requis au MJ : mise en situation d'ouverture ("openingStaging"), descriptifs détaillés des nouveaux lieux ("keyLocations"), briefing de séance ("sessionBriefing"), décor et texte à lire sur chaque scène, transitions explicites pour amener les PJ de A à B ("transitionGuide" + Plan B), tests Chroniques Oubliées avec DD, rencontres, PNJ de la suite (incluant les survivants/récurrents utiles et les nouveaux PNJ) et nouveaux dénouements (avec pistes éventuelles pour un épisode suivant).
Réponds exclusivement en français.`;

    const data = await callGeminiJson<any>({
      systemInstruction:
        'Tu es un auteur professionnel de campagnes Chroniques Oubliées. Tu crées des suites et quêtes secondaires cohérentes avec les conséquences exactes de la partie précédente, avec mises en situation, descriptions détaillées et transitions MJ claires de A à B.',
      prompt,
      thinkingLevel: ThinkingLevel.MEDIUM,
      primaryTimeoutMs: 22000,
      fallbackTimeoutMs: 45000,
      responseSchema: SCENARIO_RESPONSE_SCHEMA,
    });

    res.json(data);
  } catch (err) {
    handleApiError(res, err);
  }
});

// 5. Générer le JSON technique des PNJ présents dans le scénario
router.post('/generate-npcs', async (req: Request, res: Response) => {
  try {
    const {
      mode = 'cof',
      tharneaDominancePct = 50,
      scenarioTitle = '',
      npcBriefs = [],
      availableRaces = [],
      availableProfils = [],
    } = req.body || {};

    if (!Array.isArray(npcBriefs) || npcBriefs.length === 0) {
      return res.status(400).json({ error: 'Aucun PNJ listé dans ce scénario.' });
    }

    const racesListStr = availableRaces.map((r: any) => `${r.id} (${r.n})`).join(', ');
    const profilsListStr = availableProfils.map((p: any) => `${p.id} (${p.n})`).join(', ');

    const prompt = `
Univers : ${describeMode(mode, tharneaDominancePct)}
Scénario : "${scenarioTitle}"

Tu dois convertir TOUS les PNJ suivants en fiches techniques Chroniques Oubliées prêtes à être exportées en JSON :
${npcBriefs
  .map(
    (n: any, i: number) =>
      `${i + 1}. ${n.name} — Rôle narratif : ${n.role} | Allégeance : ${n.factionOrAllegiance} | Niv. suggéré : ${n.suggestedLevel} | Personnalité : ${n.personality} | Secret : ${n.secret} | Tactique : ${n.combatTactics}`
  )
  .join('\n')}

CONTRAINTES TECHNIQUES STRICTES :
- "raceId" doit être STRICTEMENT choisi parmi ces identifiants exacts : [${racesListStr}]
- "profilId" doit être STRICTEMENT choisi parmi ces identifiants exacts : [${profilsListStr}]
- "rolePnj" doit être STRICTEMENT l'une de ces 6 valeurs exactes :
  "Ennemi" (pour le Super Méchant et ses acolytes hostiles),
  "Allié du groupe" (pour les alliés),
  "Mercenaire",
  "Guide",
  "Garde d'Élite",
  "PNJ Notif" (pour les commanditaires, témoins ou neutres).
- "base" doit contenir des valeurs entières réalistes entre 8 et 18 pour FOR, DEX, CON, INT, SAG, CHA adaptées au profil et au rôle du PNJ.
- "level" doit être un entier entre 1 et 20.
- Propose si pertinent une arme signature ("customWeaponName" + "customWeaponDmg" type "1d8+2").`;

    const data = await callGeminiJson<{ npcs: any[] }>({
      systemInstruction:
        'Tu es un assistant technique Chroniques Oubliées. Tu convertis des PNJ narratifs en fiches de jeu strictement valides avec les identifiants exacts demandés.',
      prompt,
      thinkingLevel: ThinkingLevel.LOW,
      primaryTimeoutMs: 18000,
      fallbackTimeoutMs: 35000,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          npcs: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                titre: { type: Type.STRING },
                rolePnj: { type: Type.STRING },
                raceId: { type: Type.STRING },
                profilId: { type: Type.STRING },
                level: { type: Type.INTEGER },
                base: {
                  type: Type.OBJECT,
                  properties: {
                    FOR: { type: Type.INTEGER },
                    DEX: { type: Type.INTEGER },
                    CON: { type: Type.INTEGER },
                    INT: { type: Type.INTEGER },
                    SAG: { type: Type.INTEGER },
                    CHA: { type: Type.INTEGER },
                  },
                  required: ['FOR', 'DEX', 'CON', 'INT', 'SAG', 'CHA'],
                },
                persoTraits: { type: Type.STRING },
                secret: { type: Type.STRING },
                combatTactics: { type: Type.STRING },
                customWeaponName: { type: Type.STRING },
                customWeaponDmg: { type: Type.STRING },
              },
              required: [
                'name',
                'titre',
                'rolePnj',
                'raceId',
                'profilId',
                'level',
                'base',
                'persoTraits',
                'secret',
                'combatTactics',
              ],
            },
          },
        },
        required: ['npcs'],
      },
    });

    res.json(data);
  } catch (err) {
    handleApiError(res, err);
  }
});

export default router;
