import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Clock,
  Copy,
  Download,
  FileJson,
  Eye,
  EyeOff,
  Flag,
  MapPin,
  Printer,
  Shield,
  Sparkles,
  Swords,
  Target,
  TrendingUp,
  Users,
  Wand2,
} from 'lucide-react';
import { GeneratedScenario } from '../../types/scenario';
import {
  SCENARIO_GENRE_DIMENSIONS,
  SCENARIO_MODES,
  buildScenarioMarkdown,
} from '../../data/scenarioPresets';

interface ScenarioResultViewProps {
  scenario: GeneratedScenario;
  onGoToNpcJson: () => void;
  isGeneratingNpcs: boolean;
  onShowToast: (msg: string) => void;
}

export const ScenarioResultView: React.FC<ScenarioResultViewProps> = ({
  scenario,
  onGoToNpcJson,
  isGeneratingNpcs,
  onShowToast,
}) => {
  const [activeSection, setActiveSection] = useState<'sessions' | 'locations' | 'npcs' | 'endings'>(
    'sessions'
  );
  const [selectedSessionIdx, setSelectedSessionIdx] = useState<number>(0);
  const [hideGmSecrets, setHideGmSecrets] = useState<boolean>(false);

  const modeMeta = SCENARIO_MODES.find((m) => m.id === scenario.mode);
  const currentSession = scenario.sessions[selectedSessionIdx] || scenario.sessions[0];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeSection, selectedSessionIdx]);

  const buildSafeStoryFilename = (title: string) => {
    const cleaned = (title || 'scenario')
      .trim()
      .replace(/[\\/:*?"<>|]+/g, ' ')
      .replace(/\s+/g, '_')
      .replace(/^_+|_+$/g, '');
    return cleaned || 'scenario';
  };

  const handleCopyMarkdown = () => {
    const md = buildScenarioMarkdown(scenario);
    navigator.clipboard
      ?.writeText(md)
      .then(() => onShowToast('Scénario copié au format Markdown.'))
      .catch(() => onShowToast('Impossible de copier automatiquement.'));
  };

  const handleDownloadMarkdown = () => {
    const md = buildScenarioMarkdown(scenario);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${buildSafeStoryFilename(scenario.title)}.md`;
    a.click();
    URL.revokeObjectURL(url);
    onShowToast('Fichier Markdown téléchargé.');
  };

  const handleDownloadScenarioJson = () => {
    const jsonContent = JSON.stringify(scenario, null, 2);
    const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${buildSafeStoryFilename(scenario.title)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onShowToast(`Scénario sauvegardé : ${buildSafeStoryFilename(scenario.title)}.json`);
  };

  return (
    <div className="space-y-6">
      {/* En-tête éditorial du scénario */}
      <div className="rounded-xl border border-[var(--co-border)] bg-[var(--co-panel)] p-5 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--co-muted)]">
              <span className="font-semibold text-[var(--co-accent-bright)]">
                {modeMeta?.shortLabel || scenario.mode}
              </span>
              {scenario.mode === 'cof_tharnea' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-[var(--co-accent-soft)]">
                    {Math.round(scenario.tharneaDominancePct ?? 50)}% Tharnéa /{' '}
                    {100 - Math.round(scenario.tharneaDominancePct ?? 50)}% Fantasy
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {scenario.sessions.length} séance{scenario.sessions.length > 1 ? 's' : ''}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {scenario.pjGoals.length} PJ
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {scenario.npcBriefs.length} PNJ clés
              </span>
            </div>
            <h2 className="font-serif-co text-2xl sm:text-3xl font-bold text-[var(--co-accent-bright)] [text-wrap:balance]">
              {scenario.title}
            </h2>
            {scenario.subtitle && (
              <p className="text-sm text-[var(--co-text-soft)]">{scenario.subtitle}</p>
            )}
          </div>

          {/* Actions rapides */}
          <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
            <button
              type="button"
              onClick={() => setHideGmSecrets((v) => !v)}
              className="px-3 py-2 rounded-lg border border-[var(--co-border)] bg-[var(--co-sub)] hover:bg-[var(--co-elev)] text-xs font-semibold text-[var(--co-text)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              title="Masquer ou afficher les secrets réservés au MJ"
            >
              {hideGmSecrets ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{hideGmSecrets ? 'Afficher secrets MJ' : 'Masquer secrets MJ'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="px-3 py-2 rounded-lg border border-[var(--co-border)] bg-[var(--co-sub)] hover:bg-[var(--co-elev)] text-xs font-semibold text-[var(--co-text)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copier</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadScenarioJson}
              className="px-3 py-2 rounded-lg border border-[var(--co-border-strong)] bg-[var(--co-accent-bg)] hover:brightness-110 text-xs font-bold text-[var(--co-accent-bright)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              title="Sauvegarder le scénario complet en fichier JSON"
            >
              <FileJson className="w-3.5 h-3.5" />
              <span>Sauver .json</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="px-3 py-2 rounded-lg border border-[var(--co-border)] bg-[var(--co-sub)] hover:bg-[var(--co-elev)] text-xs font-semibold text-[var(--co-text)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export .md</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-2 rounded-lg border border-[var(--co-border)] bg-[var(--co-sub)] hover:bg-[var(--co-elev)] text-xs font-semibold text-[var(--co-text)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimer</span>
            </button>
            <button
              type="button"
              onClick={onGoToNpcJson}
              disabled={isGeneratingNpcs}
              className="px-4 py-2 rounded-lg bg-[var(--co-accent)] hover:brightness-110 text-[var(--co-accent-fg)] text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>
                {scenario.generatedNpcsJson?.length
                  ? `Voir JSON des PNJ (${scenario.generatedNpcsJson.length})`
                  : isGeneratingNpcs
                  ? 'Génération PNJ...'
                  : 'Générer JSON des PNJ'}
              </span>
            </button>
          </div>
        </div>

        <hr className="border-[var(--co-border-subtle)]" />

        {/* Synthèse narrative & progression */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-4">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--co-muted)] mb-1.5">
                Synopsis général
              </h3>
              <p className="text-sm text-[var(--co-text)] leading-relaxed">{scenario.synopsis}</p>
              {scenario.genreMix &&
                SCENARIO_GENRE_DIMENSIONS.some((d) => (scenario.genreMix?.[d.id] || 0) > 0) && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--co-muted)]">
                    <span className="font-semibold text-[var(--co-text-soft)]">Dosage :</span>
                    {SCENARIO_GENRE_DIMENSIONS.filter(
                      (d) => (scenario.genreMix?.[d.id] || 0) > 0
                    ).map((d) => (
                      <span
                        key={d.id}
                        className="px-2 py-0.5 rounded bg-[var(--co-inset)] border border-[var(--co-border-subtle)] text-[var(--co-text-soft)] font-mono tabular-nums"
                      >
                        {d.label.split(' ')[0]} {scenario.genreMix?.[d.id]}%
                      </span>
                    ))}
                  </div>
                )}
            </div>

            {!hideGmSecrets && (
              <div className="rounded-lg border border-[var(--co-border)] bg-[var(--co-inset)] p-4 space-y-1.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--co-accent-bright)]">
                  Vérité secrète (MJ uniquement)
                </h4>
                <p className="text-sm text-[var(--co-text-soft)] leading-relaxed">
                  {scenario.secretGmTruth}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--co-muted)] mb-1 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[var(--co-accent)]" /> Groupe &amp; Situation initiale
                </h4>
                <p className="text-xs font-semibold text-[var(--co-accent-bright)] mb-1">
                  {scenario.groupConcept}
                </p>
                <p className="text-xs text-[var(--co-text-soft)] leading-relaxed">
                  {scenario.openingHook}
                </p>
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--co-muted)] mb-1 flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5 text-[var(--co-accent)]" /> But commun &amp; Progression
                </h4>
                <p className="text-xs text-[var(--co-text)] leading-relaxed mb-2">
                  {scenario.sharedQuestGoal}
                </p>
                <p className="text-xs text-[var(--co-muted)] flex items-start gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-[var(--co-accent)] shrink-0 mt-0.5" />
                  <span>{scenario.levelProgressionSummary}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Buts individuels par PJ */}
          <div className="rounded-lg border border-[var(--co-border)] bg-[var(--co-deep)] p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--co-accent-bright)] flex items-center gap-1.5">
              <Flag className="w-3.5 h-3.5" /> Objectifs individuels des PJ
            </h3>
            <div className="divide-y divide-[var(--co-border-subtle)]">
              {scenario.pjGoals.map((g, idx) => (
                <div key={g.id || idx} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[var(--co-text)]">{g.pjName}</span>
                    {(g.raceLabel || g.profilLabel || g.archetypeHint) && (
                      <span className="text-[11px] text-[var(--co-muted)] text-right">
                        {[g.raceLabel, g.profilLabel, g.archetypeHint].filter(Boolean).join(' · ')}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--co-text-soft)] mt-1 leading-relaxed">
                    {g.personalGoal}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation entre sections du dossier */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="inline-flex items-center p-1 rounded-lg bg-[var(--co-panel)] border border-[var(--co-border)]">
          <button
            type="button"
            onClick={() => setActiveSection('sessions')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              activeSection === 'sessions'
                ? 'bg-[var(--co-accent)] text-[var(--co-accent-fg)]'
                : 'text-[var(--co-muted)] hover:text-[var(--co-text)]'
            }`}
          >
            Séances &amp; Scènes ({scenario.sessions.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('locations')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              activeSection === 'locations'
                ? 'bg-[var(--co-accent)] text-[var(--co-accent-fg)]'
                : 'text-[var(--co-muted)] hover:text-[var(--co-text)]'
            }`}
          >
            Lieux clés ({scenario.keyLocations.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('npcs')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              activeSection === 'npcs'
                ? 'bg-[var(--co-accent)] text-[var(--co-accent-fg)]'
                : 'text-[var(--co-muted)] hover:text-[var(--co-text)]'
            }`}
          >
            PNJ narratifs ({scenario.npcBriefs.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('endings')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              activeSection === 'endings'
                ? 'bg-[var(--co-accent)] text-[var(--co-accent-fg)]'
                : 'text-[var(--co-muted)] hover:text-[var(--co-text)]'
            }`}
          >
            Dénouements ({scenario.endingsAndRewards.length})
          </button>
        </div>
      </div>

      {/* Contenu de la section active */}
      {activeSection === 'sessions' && currentSession && (
        <div className="space-y-4">
          {scenario.sessions.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 no-print">
              {scenario.sessions.map((s, idx) => (
                <button
                  key={s.sessionNumber}
                  type="button"
                  onClick={() => setSelectedSessionIdx(idx)}
                  className={`px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    selectedSessionIdx === idx
                      ? 'border-[var(--co-accent)] bg-[var(--co-accent-bg)] text-[var(--co-accent-bright)]'
                      : 'border-[var(--co-border)] bg-[var(--co-panel)] text-[var(--co-muted)] hover:text-[var(--co-text)]'
                  }`}
                >
                  Séance {s.sessionNumber} · {s.title} ({s.estimatedHours}h)
                </button>
              ))}
            </div>
          )}

          <div className="rounded-xl border border-[var(--co-border)] bg-[var(--co-panel)] p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--co-border-subtle)]">
              <div>
                <div className="text-xs text-[var(--co-muted)] font-mono tabular-nums">
                  Séance {currentSession.sessionNumber} sur {scenario.sessions.length} · ~
                  {currentSession.estimatedHours}h
                </div>
                <h3 className="font-serif-co text-xl font-bold text-[var(--co-accent-bright)]">
                  {currentSession.title}
                </h3>
              </div>
              <div className="text-xs text-[var(--co-text-soft)] max-w-md">
                <span className="font-semibold text-[var(--co-text)]">Objectif : </span>
                {currentSession.objective}
              </div>
            </div>

            <div className="space-y-6">
              {currentSession.scenes.map((scene, sIdx) => (
                <article
                  key={sIdx}
                  className="pb-6 border-b border-[var(--co-border-subtle)] last:border-b-0 last:pb-0 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-serif-co text-base font-bold text-[var(--co-text)]">
                      {sIdx + 1}. {scene.title}
                    </h4>
                    <div className="flex items-center gap-2 text-xs text-[var(--co-muted)] font-mono tabular-nums">
                      <span>{scene.sceneType}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {scene.durationMinutes} min
                      </span>
                    </div>
                  </div>

                  {scene.readAloudText && (
                    <div className="rounded-lg bg-[var(--co-sub)] border border-[var(--co-border)] p-3.5 text-sm text-[var(--co-text)] italic leading-relaxed">
                      <span className="not-italic text-[11px] font-bold uppercase tracking-wider text-[var(--co-accent)] block mb-1">
                        À lire aux joueurs
                      </span>
                      « {scene.readAloudText} »
                    </div>
                  )}

                  {!hideGmSecrets && (
                    <p className="text-sm text-[var(--co-text-soft)] leading-relaxed">
                      <span className="font-semibold text-[var(--co-text)]">Notes MJ : </span>
                      {scene.gmGuidance}
                    </p>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                    {scene.challengesAndTests?.length > 0 && (
                      <div className="rounded-lg bg-[var(--co-inset)] border border-[var(--co-border-subtle)] p-3 space-y-1.5">
                        <div className="text-xs font-bold text-[var(--co-accent-bright)] flex items-center gap-1.5">
                          <Shield className="w-3.5 h-3.5" /> Tests &amp; Indices
                        </div>
                        <ul className="space-y-1 text-xs text-[var(--co-text-soft)] list-disc pl-4">
                          {scene.challengesAndTests.map((t, ti) => (
                            <li key={ti}>{t}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {scene.encounters && (
                      <div className="rounded-lg bg-[var(--co-inset)] border border-[var(--co-border-subtle)] p-3 space-y-1.5">
                        <div className="text-xs font-bold text-[var(--co-accent-bright)] flex items-center gap-1.5">
                          <Swords className="w-3.5 h-3.5" /> Rencontres &amp; Enjeux tactiques
                        </div>
                        <p className="text-xs text-[var(--co-text-soft)] leading-relaxed">
                          {scene.encounters}
                        </p>
                      </div>
                    )}
                  </div>

                  {scene.levelUpTrigger && (
                    <div className="rounded-lg border border-[var(--co-accent)]/50 bg-[var(--co-accent-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--co-accent-bright)] flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 shrink-0" />
                      <span>Passage de niveau déclenché : {scene.levelUpTrigger}</span>
                    </div>
                  )}
                </article>
              ))}
            </div>

            {currentSession.cliffhanger && (
              <div className="rounded-lg border border-[var(--co-border)] bg-[var(--co-deep)] p-3.5 text-xs text-[var(--co-text-soft)]">
                <span className="font-bold text-[var(--co-accent-bright)]">
                  Clôture de séance / Cliffhanger :{' '}
                </span>
                {currentSession.cliffhanger}
              </div>
            )}
          </div>
        </div>
      )}

      {activeSection === 'locations' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {scenario.keyLocations.map((loc, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-[var(--co-border)] bg-[var(--co-panel)] p-5 space-y-2.5"
            >
              <h3 className="font-serif-co text-base font-bold text-[var(--co-accent-bright)] flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[var(--co-accent)] shrink-0" />
                <span>{loc.name}</span>
              </h3>
              <p className="text-sm text-[var(--co-text-soft)] leading-relaxed">{loc.atmosphere}</p>
              {!hideGmSecrets && (
                <p className="text-xs text-[var(--co-muted)] pt-2 border-t border-[var(--co-border-subtle)]">
                  <span className="font-semibold text-[var(--co-text)]">Secrets MJ : </span>
                  {loc.secrets}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {activeSection === 'npcs' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--co-border)] bg-[var(--co-panel)] p-4">
            <div className="text-xs text-[var(--co-text-soft)]">
              <span className="font-semibold text-[var(--co-text)]">
                {scenario.npcBriefs.length} PNJ clés identifiés dans le scénario.
              </span>{' '}
              Passez à l’étape 8 pour générer leurs fiches chiffrées Chroniques Oubliées et le fichier JSON.
            </div>
            <button
              type="button"
              onClick={onGoToNpcJson}
              disabled={isGeneratingNpcs}
              className="px-4 py-2 rounded-lg bg-[var(--co-accent)] hover:brightness-110 text-[var(--co-accent-fg)] text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Générer le JSON des PNJ</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {scenario.npcBriefs.map((npc, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[var(--co-border)] bg-[var(--co-panel)] p-5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-serif-co text-base font-bold text-[var(--co-accent-bright)]">
                      {npc.name}
                    </h3>
                    <div className="text-xs text-[var(--co-muted)]">
                      {npc.role} · {npc.factionOrAllegiance}
                    </div>
                  </div>
                  <span className="text-xs font-mono tabular-nums font-bold text-[var(--co-text)]">
                    Niv. {npc.suggestedLevel}
                  </span>
                </div>
                <p className="text-xs text-[var(--co-text-soft)] leading-relaxed">
                  <span className="font-semibold text-[var(--co-text)]">Personnalité : </span>
                  {npc.personality}
                </p>
                {!hideGmSecrets && (
                  <p className="text-xs text-[var(--co-muted)] leading-relaxed">
                    <span className="font-semibold text-[var(--co-text)]">Secret : </span>
                    {npc.secret}
                  </p>
                )}
                <p className="text-xs text-[var(--co-muted)] leading-relaxed">
                  <span className="font-semibold text-[var(--co-text)]">Tactique : </span>
                  {npc.combatTactics}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeSection === 'endings' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {scenario.endingsAndRewards.map((end, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-[var(--co-border)] bg-[var(--co-panel)] p-5 space-y-2"
            >
              <h3 className="font-serif-co text-base font-bold text-[var(--co-accent-bright)] flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[var(--co-accent)] shrink-0" />
                <span>{end.outcome}</span>
              </h3>
              <p className="text-sm text-[var(--co-text-soft)] leading-relaxed">
                {end.description}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
