import fs from 'fs';
import path from 'path';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const router = express.Router();

let cachedMonsterSample: string | null = null;
let cachedArtifactSample: string | null = null;

function loadTharneaSamples(): { monsterSample: string; artifactSample: string } {
  if (cachedMonsterSample !== null && cachedArtifactSample !== null) {
    return { monsterSample: cachedMonsterSample, artifactSample: cachedArtifactSample };
  }
  try {
    const filePath = path.resolve(import.meta.dirname, '..', 'src', 'data', 'tharneaSupplement.ts');
    const src = fs.readFileSync(filePath, 'utf-8');

    const monstersSection = src.split('export const THARNEA_MONSTERS')[1]?.split('export const ')[0] || '';
    const mMatches = [...monstersSection.matchAll(/n:\s*'([^']+)'[\s\S]{0,160}?nc:\s*'([^']+)'/g)];
    cachedMonsterSample = mMatches
      .slice(0, 32)
      .map((m) => `${m[1]} (NC ${m[2]})`)
      .join(', ');

    const artifactsSection = src.split('export const THARNEA_ARTIFACTS')[1]?.split('export const ')[0] || '';
    const aMatches = [...artifactsSection.matchAll(/n:\s*'([^']+)'[\s\S]{0,160}?cat:\s*'([^']+)'/g)];
    cachedArtifactSample = aMatches
      .slice(0, 24)
      .map((a) => `${a[1]} [${a[2]}]`)
      .join(', ');
  } catch {
    cachedMonsterSample = cachedMonsterSample || '';
    cachedArtifactSample = cachedArtifactSample || '';
  }
  return {
    monsterSample: cachedMonsterSample || 'Rat de Cathédrale (NC 1/2), Ombre des Failles (NC 3)',
    artifactSample: cachedArtifactSample || 'Relique de l’Obscure [Artéfact]',
  };
}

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

function buildTharneaCatalogDigest(
  mode: string,
  tharneaDominancePct?: number,
  includeTharneaCatalog = true
): string {
  if (mode !== 'cof_tharnea') return '';
  const thPct = Math.max(0, Math.min(100, Math.round(Number(tharneaDominancePct ?? 50))));
  if (thPct === 0 && includeTharneaCatalog === false) return '';

  const { monsterSample, artifactSample } = loadTharneaSamples();

  return `
=== SUPPLÉMENT THARNÉA DISPONIBLE (SORTS, CATALOGUE & BESTIAIRE) ===
- Monstres & créatures de Tharnéa utilisables : ${monsterSample}, etc.
- Catalogue d’artéfacts & objets de Tharnéa utilisables : ${artifactSample}, etc.
- Sorts, rituels & règles Tharnéa utilisables : magie de l’Obscure, sorts d’ombre/corruption, Sel du Souvenir, Fer Froid, Argent Pur.${
    thPct === 0
      ? "\nIMPORTANT (0% Tharnéa narratif) : Ces monstres, sorts et objets du catalogue Tharnéa sont autorisés uniquement comme éléments techniques/rencontres/butins intégrés naturellement dans un RÉCIT 100% FANTASY CLASSIQUE D'OSGILD — ne transforme PAS l'intrigue ni le décor en histoire de Tharnéa."
      : ''
  }`;
}

function describeMode(
  mode: string,
  tharneaDominancePct?: number,
  includeTharneaCatalog = true
): string {
  switch (mode) {
    case 'cof_tharnea': {
      const thPct = Math.max(0, Math.min(100, Math.round(Number(tharneaDominancePct ?? 50))));
      const fanPct = 100 - thPct;
      if (thPct === 0) {
        if (includeTharneaCatalog !== false) {
          return `Chroniques Oubliées Fantasy (100% récit Fantasy classique des Terres d'Osgild / 0% Tharnéa narratif) + accès technique au supplément Tharnéa. RÈGLE STRICTE : L'histoire, l'ambiance, le décor, les enjeux et l'intrigue doivent être PUREMENT Fantasy médiévale-fantastique d'Osgild (aucun thème de Faille, de confiserie maudite ou d'horreur de Tharnéa au cœur du scénario). En revanche, les sorts, objets du catalogue et monstres de Tharnéa peuvent être librement utilisés dans les rencontres, lanceurs de sorts ou trésors.`;
        }
        return `Chroniques Oubliées Fantasy (100% Fantasy classique des Terres d'Osgild, 0% Tharnéa narratif et mécanique) : donjons, royaumes, guildes, peuples et magie héroïque classiques.`;
      }
      if (thPct <= 35) {
        return `Chroniques Oubliées Fantasy avec légère touche Tharnéa — ÉQUILIBRE STRICT : ${fanPct}% Fantasy classique d'Osgild / ${thPct}% Tharnéa. RÈGLE DE DOSAGE : L'intrigue principale, la région, les factions et les héros relèvent très majoritairement de la Fantasy médiévale classique d'Osgild ; n'introduis l'univers de Tharnéa que par touches discrètes et minoritaires (ex. un artéfact isolé, une créature de passage, un sort ou un mystère secondaire). Ne laisse PAS Tharnéa dominer le scénario.`;
      }
      if (thPct <= 64) {
        return `Chroniques Oubliées Fantasy + Extension Tharnéa — Équilibre narratif ${fanPct}% Fantasy classique d'Osgild / ${thPct}% Tharnéa : un socle Fantasy solide (royaumes, guildes, aventuriers d'Osgild) entrelacé à parts proches avec les mystères arcaniques, reliques et créatures de Tharnéa.`;
      }
      if (thPct <= 89) {
        return `Chroniques Oubliées Fantasy + Extension Tharnéa — Dominante Tharnéa (${thPct}% Tharnéa / ${fanPct}% Fantasy) : les mystères du Codex de l'Obscure, la magie trouble, les artéfacts maudits et les créatures de Tharnéa occupent le premier plan sur une base Fantasy.`;
      }
      return `Chroniques Oubliées — Quasi-totalité / 100% Tharnéa (${thPct}% Tharnéa / ${fanPct}% Fantasy) : plongée pleine dans le Codex de l'Obscure, l'horreur arcanique, les failles, les alchimies troubles et le bestiaire de Tharnéa.`;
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
  emerveillement: 'Émerveillement & Féerie',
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
    return 'Direction scénaristique : 100% libre — choisis librement le meilleur équilibre entre intrigue, enquête, action, énigmes, tension, social, exploration et émerveillement.';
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
      includeTharneaCatalog = true,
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

    const tharneaDigest = buildTharneaCatalogDigest(mode, tharneaDominancePct, includeTharneaCatalog);

    const prompt = `
Univers de jeu : ${describeMode(mode, tharneaDominancePct, includeTharneaCatalog)}
${tharneaDigest}
Paramètres de table :
- Nombre de PJ : ${playerCount}
- Niveau de départ : ${startLevel}
- ${progressionText}
- Format : ${sessionCount} séance(s) d'environ ${sessionDurationHours}h chacune.
${describeGenreMix(genreMix)}
${customThemePrompt ? `- Souhaits / Mots-clés du MJ : "${customThemePrompt}"` : ''}

Propose exactement 4 trames de fond originales, distinctes et jouables pour ce format, en t'inspirant de la direction scénaristique souhaitée et en respectant STRICTEMENT la proportion Fantasy / Tharnéa indiquée.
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
      includeTharneaCatalog = true,
      startLevel = 1,
      genreMix,
      selectedHook,
    } = req.body || {};
    if (!selectedHook?.title) {
      return res.status(400).json({ error: 'Aucune trame de fond sélectionnée.' });
    }

    const tharneaDigest = buildTharneaCatalogDigest(mode, tharneaDominancePct, includeTharneaCatalog);

    const prompt = `
Univers : ${describeMode(mode, tharneaDominancePct, includeTharneaCatalog)}
${tharneaDigest}
Niveau de départ des PJ : ${startLevel}
${describeGenreMix(genreMix)}
Trame sélectionnée : "${selectedHook.title}"
Accroche : ${selectedHook.pitch}
Enjeu : ${selectedHook.stakes}
Secret d'intrigue : ${selectedHook.secretPlot}
Lieu clé : ${selectedHook.keyLocation}

Propose :
- 4 archétypes de Super Méchant parfaitement intégrés à cette trame et à la proportion Fantasy / Tharnéa choisie (avec nom évocateur, titre, archétype, motivation profonde, niveau de menace adapté, et méthode signature).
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
      includeTharneaCatalog = true,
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
Univers : ${describeMode(mode, tharneaDominancePct, includeTharneaCatalog)}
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

    const tharneaDigest = buildTharneaCatalogDigest(
      mode,
      config.tharneaDominancePct,
      config.includeTharneaCatalog !== false
    );

    const prompt = `
Rédige un scénario complet et directement jouable pour le Meneur de Jeu (Chroniques Oubliées).
${variationSeed ? `IMPORTANT — Nouveau tirage demandé (variation #${variationSeed}) : propose un titre neuf, des péripéties renouvelées, des scènes et rebondissements différents tout en conservant les choix ci-dessous.` : ''}

=== PARAMÈTRES ===
Univers : ${describeMode(mode, config.tharneaDominancePct, config.includeTharneaCatalog !== false)}
${tharneaDigest}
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
      includeTharneaCatalog = true,
      genreMix,
    } = req.body || {};

    if (!previousScenario?.title) {
      return res.status(400).json({ error: 'Scénario parent manquant pour générer la suite.' });
    }

    const safeSessionCount = Math.max(1, Math.min(4, Number(sessionCount) || 1));
    const safeHours = Math.max(1, Math.min(8, Number(sessionDurationHours) || 3));
    const tharneaDigest = buildTharneaCatalogDigest(mode, tharneaDominancePct, includeTharneaCatalog);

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
Univers : ${describeMode(mode, tharneaDominancePct, includeTharneaCatalog)}
${tharneaDigest}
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

// 4ter. Adapter un scénario pré-fait (texte, Markdown ou JSON) au système et à la table
router.post('/adapt-scenario', async (req: Request, res: Response) => {
  try {
    const {
      rawScenarioText = '',
      sourceTitle = '',
      mode = 'cof',
      tharneaDominancePct = 50,
      includeTharneaCatalog = true,
      playerCount = 4,
      startLevel = 1,
      hasLevelUp = false,
      levelUps = [],
      sessionCount = 2,
      sessionDurationHours = 3,
      pjSlots = [],
      adaptationNotes = '',
    } = req.body || {};

    const cleanedText = String(rawScenarioText || '').trim();
    if (cleanedText.length < 20) {
      return res.status(400).json({
        error: 'Déposez ou collez un scénario pré-fait (au moins quelques phrases ou un fichier) avant de lancer l’adaptation.',
      });
    }

    const truncatedSource = cleanedText.slice(0, 28000);
    const safeSessionCount = Math.max(1, Math.min(12, Number(sessionCount) || 2));
    const safeDuration = Number(sessionDurationHours) || 3;
    const tharneaDigest = buildTharneaCatalogDigest(mode, tharneaDominancePct, includeTharneaCatalog);

    const levelProgressionPrompt =
      hasLevelUp && Array.isArray(levelUps) && levelUps.length > 0
        ? `Passages de niveau demandés :\n${levelUps
            .map((lu: any) => `- Passage au Niveau ${lu.targetLevel} : ${lu.timing}`)
            .join('\n')}`
        : `Niveau cible : Niveau ${startLevel}.`;

    const pjListText =
      Array.isArray(pjSlots) && pjSlots.length > 0
        ? pjSlots
            .map((s: any, idx: number) => {
              const details = [s.raceLabel, s.profilLabel, s.archetypeHint].filter(Boolean).join(' · ');
              return `- ${s.name || `Héros ${idx + 1}`} (${details || 'Libre'})`;
            })
            .join('\n')
        : `${playerCount} PJ de niveau ${startLevel}`;

    const prompt = `
Tu dois ADAPTER ET CONVERTIR un scénario pré-fait fourni par l'utilisateur vers le système et l'univers cibles Chroniques Oubliées.

=== UNIVERS & SYSTÈME CIBLES ===
Univers cible : ${describeMode(mode, tharneaDominancePct, includeTharneaCatalog)}
${tharneaDigest}
Table : ${playerCount} PJ · ${levelProgressionPrompt}
Rythme cible : EXACTEMENT ${safeSessionCount} séance(s) d'environ ${safeDuration}h chacune (~${Math.round(safeDuration * 60)} min par séance).
Personnages de la table :
${pjListText}
${adaptationNotes ? `Consigne spécifique du MJ : "${adaptationNotes}"` : ''}

=== SCÉNARIO PRÉ-FAIT À ADAPTER ===
${sourceTitle ? `Titre source : ${sourceTitle}\n` : ''}${truncatedSource}

=== RÈGLES D'ADAPTATION STRICTES ===
1. Préserve l'intrigue centrale, les rebondissements, l'identité des PNJ clés et les lieux marquants du scénario source (en transposant les noms/éléments uniquement si le changement d'univers l'exige, par exemple vers Sorciers ou Contemporain).
2. Convertis TOUTES les mécaniques de jeu vers Chroniques Oubliées pour l'univers cible :
   - Remplace tous les jets, compétences et difficultés d'origine par des tests Chroniques Oubliées précis (FOR/DEX/CON/INT/SAG/CHA + DD adapté au niveau ${startLevel}).
   - Convertis les monstres, adversaires, sortilèges, objets magiques, équipements et récompenses vers des équivalents exacts du système cible (et du catalogue/bestiaire/sorts Tharnéa si autorisé).
3. Structure le tout en un Dossier MJ complet :
   - "openingStaging" (mise en situation à lire + conseils de démarrage MJ),
   - "keyLocations" détaillés (ambiance, descriptif visuel/sensoriel, éléments tactiques & interactifs, secrets),
   - "sessions" (${safeSessionCount} séance(s) avec "sessionBriefing", scènes complètes avec "locationName", "settingDescription", "readAloudText", "gmGuidance", "transitionGuide" explicite de A à B + Plan B, tests CO et rencontres converties),
   - "npcBriefs" (tous les PNJ importants avec niveau suggéré adapté au niveau ${startLevel}),
   - "endingsAndRewards" (issues et récompenses converties, avec "needsFollowUp" / "followUpHook" pour d'éventuelles suites),
   - "adaptedPjGoals" : un tableau contenant EXACTEMENT ${playerCount} objectifs individuels courts (1 par PJ dans l'ordre) reliant chaque personnage de la table à ce scénario adapté.
Réponds exclusivement en français.`;

    const adaptSchema = {
      ...SCENARIO_RESPONSE_SCHEMA,
      properties: {
        ...SCENARIO_RESPONSE_SCHEMA.properties,
        adaptedPjGoals: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
      required: [...SCENARIO_RESPONSE_SCHEMA.required, 'adaptedPjGoals'],
    };

    const data = await callGeminiJson<any>({
      systemInstruction:
        'Tu es un expert en conversion de scénarios de jeu de rôle vers Chroniques Oubliées (Fantasy, Tharnéa, Monde des Sorciers et Contemporain). Tu respectes fidèlement le récit source tout en traduisant intégralement règles, DD, créatures, sorts et objets dans le système cible.',
      prompt,
      thinkingLevel: ThinkingLevel.MEDIUM,
      primaryTimeoutMs: 22000,
      fallbackTimeoutMs: 45000,
      responseSchema: adaptSchema,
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
      includeTharneaCatalog = true,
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
Univers : ${describeMode(mode, tharneaDominancePct, includeTharneaCatalog)}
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
