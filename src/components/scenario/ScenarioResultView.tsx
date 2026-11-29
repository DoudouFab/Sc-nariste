import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Clock,
  Compass,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileJson,
  FileText,
  Flag,
  GitBranch,
  Loader2,
  MapPin,
  RefreshCw,
  Shield,
  Sparkles,
  Swords,
  Target,
  TrendingUp,
  Users,
  Wand2,
} from 'lucide-react';
import { GeneratedScenario, ScenarioEndingOption } from '../../types/scenario';
import {
  SCENARIO_GENRE_DIMENSIONS,
  SCENARIO_MODES,
  buildScenarioMarkdown,
} from '../../data/scenarioPresets';

interface SequelRequestParams {
  outcome: string;
  description: string;
  customNote: string;
  sessionCount: number;
  sessionDurationHours: number;
}

interface ScenarioResultViewProps {
  scenario: GeneratedScenario;
  onGoToNpcJson: () => void;
  isGeneratingNpcs: boolean;
  onRegenerateScenario: () => void;
  isRegeneratingScenario: boolean;
  onGenerateSequel: (params: SequelRequestParams) => void;
  isGeneratingSequel: boolean;
  onShowToast: (msg: string) => void;
}

export const ScenarioResultView: React.FC<ScenarioResultViewProps> = ({
  scenario,
  onGoToNpcJson,
  isGeneratingNpcs,
  onRegenerateScenario,
  isRegeneratingScenario,
  onGenerateSequel,
  isGeneratingSequel,
  onShowToast,
}) => {
  const [activeSection, setActiveSection] = useState<'sessions' | 'locations' | 'npcs' | 'endings'>(
    'sessions'
  );
  const [selectedSessionIdx, setSelectedSessionIdx] = useState<number>(0);
  const [hideGmSecrets, setHideGmSecrets] = useState<boolean>(false);

  // État local pour le générateur de suite / quête secondaire
  const [selectedOutcomeIdx, setSelectedOutcomeIdx] = useState<number>(0);
  const [sequelCustomNote, setSequelCustomNote] = useState<string>('');
  const [sequelSessionCount, setSequelSessionCount] = useState<number>(1);
  const [sequelDurationHours, setSequelDurationHours] = useState<number>(3);

  const modeMeta = SCENARIO_MODES.find((m) => m.id === scenario.mode);
  const currentSession = scenario.sessions[selectedSessionIdx] || scenario.sessions[0];

  // Lorsqu'un nouveau scénario (ou une suite) est chargé, réinitialiser la séance et l'index d'issue sans scroller
  useEffect(() => {
    setSelectedSessionIdx(0);
    setActiveSection('sessions');
    const partialIdx = scenario.endingsAndRewards.findIndex(
      (e) =>
        e.needsFollowUp ||
        /partiel|inachevé|secondaire|fuite|compromis|conséquence/i.test(
          `${e.outcome} ${e.description}`
        )
    );
    setSelectedOutcomeIdx(partialIdx >= 0 ? partialIdx : 0);
    setSequelCustomNote('');
  }, [scenario.id, scenario.endingsAndRewards]);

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

  const handleExportPdf = () => {
    const prevTitle = document.title;
    const safeTitle = `${buildSafeStoryFilename(scenario.title)}_Dossier_MJ`;
    document.title = safeTitle;
    let restored = false;
    const restoreTitle = () => {
      if (restored) return;
      restored = true;
      document.title = prevTitle;
      window.removeEventListener('afterprint', restoreTitle);
    };
    window.addEventListener('afterprint', restoreTitle);
    onShowToast('Ouverture de l’aperçu PDF MJ (choisissez « Enregistrer au format PDF »).');
    setTimeout(() => {
      window.print();
      setTimeout(restoreTitle, 1500);
    }, 60);
  };

  const selectedEnding: ScenarioEndingOption | undefined =
    scenario.endingsAndRewards[selectedOutcomeIdx] || scenario.endingsAndRewards[0];

  const handleTriggerSequel = (endingOverride?: ScenarioEndingOption) => {
    const target = endingOverride || selectedEnding;
    if (!target) return;
    onGenerateSequel({
      outcome: target.outcome,
      description: [target.description, target.followUpHook].filter(Boolean).join(' — '),
      customNote: sequelCustomNote.trim(),
      sessionCount: sequelSessionCount,
      sessionDurationHours: sequelDurationHours,
    });
  };

  return (
    <div className="space-y-6">
      {/* =====================================================================
          INTERFACE INTERACTIVE À L'ÉCRAN (masquée lors de l'impression PDF)
          ===================================================================== */}
      <div className="space-y-6 print:hidden">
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
                <span className="font-mono tabular-nums">{scenario.pjGoals.length} PJ</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{scenario.npcBriefs.length} PNJ clés</span>
              </div>

              {scenario.parentScenarioTitle && (
                <div className="inline-flex flex-wrap items-center gap-1.5 rounded-md border border-[var(--co-border-strong)] bg-[var(--co-accent-bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--co-accent-bright)]">
                  <GitBranch className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Suite directe de « {scenario.parentScenarioTitle} »
                    {scenario.sequelOriginOutcome ? ` — Issue : ${scenario.sequelOriginOutcome}` : ''}
                  </span>
                </div>
              )}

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
                onClick={onRegenerateScenario}
                disabled={isRegeneratingScenario || isGeneratingSequel}
                className="px-3 py-2 rounded-lg border border-[var(--co-border-strong)] bg-[var(--co-sub)] hover:bg-[var(--co-elev)] text-xs font-bold text-[var(--co-accent-bright)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
                title="Générer une nouvelle version différente du scénario avec les mêmes paramètres"
              >
                {isRegeneratingScenario ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>{isRegeneratingScenario ? 'Nouveau tirage...' : 'Nouveau tirage'}</span>
              </button>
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
                onClick={handleExportPdf}
                className="px-3 py-2 rounded-lg border border-[var(--co-border-strong)] bg-[var(--co-sub)] hover:bg-[var(--co-elev)] text-xs font-bold text-[var(--co-text)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                title="Exporter tout le dossier MJ complet (séances, transitions, lieux, PNJ, dénouements) en PDF"
              >
                <FileText className="w-3.5 h-3.5 text-[var(--co-accent)]" />
                <span>Export PDF MJ</span>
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

              {/* Mise en situation & Lancement détaillé */}
              {(scenario.openingStaging?.readAloudIntro || scenario.openingStaging?.gmSetupNotes) && (
                <div className="rounded-lg border border-[var(--co-border-strong)] bg-[var(--co-sub)] p-4 space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--co-accent-bright)] flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5 text-[var(--co-accent)]" /> Mise en situation &amp; Lancement de partie
                  </h4>
                  {scenario.openingStaging.readAloudIntro && (
                    <p className="text-sm text-[var(--co-text)] italic leading-relaxed border-l-2 border-[var(--co-accent)] pl-3">
                      « {scenario.openingStaging.readAloudIntro} »
                    </p>
                  )}
                  {!hideGmSecrets && scenario.openingStaging.gmSetupNotes && (
                    <p className="text-xs text-[var(--co-text-soft)] leading-relaxed">
                      <span className="font-semibold text-[var(--co-text)]">Conseils de démarrage MJ : </span>
                      {scenario.openingStaging.gmSetupNotes}
                    </p>
                  )}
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

        {/* Navigation entre les 4 sous-onglets du dossier (NE SCROLL PAS EN HAUT) */}
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="inline-flex flex-wrap items-center p-1 rounded-lg bg-[var(--co-panel)] border border-[var(--co-border)] gap-1">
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
              Dénouements &amp; Suites ({scenario.endingsAndRewards.length})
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
              <div className="space-y-2 pb-3 border-b border-[var(--co-border-subtle)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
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
                {!hideGmSecrets && currentSession.sessionBriefing && (
                  <div className="rounded-lg bg-[var(--co-inset)] border border-[var(--co-border-subtle)] px-3.5 py-2.5 text-xs text-[var(--co-text-soft)] leading-relaxed">
                    <span className="font-bold text-[var(--co-accent-bright)]">
                      Fil conducteur MJ de la séance :{' '}
                    </span>
                    {currentSession.sessionBriefing}
                  </div>
                )}
              </div>

              <div className="space-y-6">
                {currentSession.scenes.map((scene, sIdx) => (
                  <article
                    key={sIdx}
                    className="pb-6 border-b border-[var(--co-border-subtle)] last:border-b-0 last:pb-0 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <h4 className="font-serif-co text-base font-bold text-[var(--co-text)]">
                          {sIdx + 1}. {scene.title}
                        </h4>
                        {scene.locationName && (
                          <div className="text-xs text-[var(--co-accent-soft)] flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[var(--co-accent)] shrink-0" />
                            <span>{scene.locationName}</span>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[var(--co-muted)] font-mono tabular-nums">
                        <span>{scene.sceneType}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {scene.durationMinutes} min
                        </span>
                      </div>
                    </div>

                    {scene.settingDescription && (
                      <div className="rounded-lg bg-[var(--co-deep)] border border-[var(--co-border-subtle)] p-3 text-xs sm:text-sm text-[var(--co-text-soft)] leading-relaxed">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--co-muted)] block mb-1">
                          Descriptif du lieu &amp; mise en place
                        </span>
                        {scene.settingDescription}
                      </div>
                    )}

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

                    {!hideGmSecrets && scene.transitionGuide && (
                      <div className="rounded-lg border border-[var(--co-border-strong)] bg-[var(--co-accent-bg)]/60 p-3.5 space-y-1">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--co-accent-bright)] flex items-center gap-1.5">
                          <ArrowRight className="w-3.5 h-3.5" />
                          <span>Transition MJ — Comment amener les PJ vers la suite (A → B)</span>
                        </div>
                        <p className="text-xs sm:text-sm text-[var(--co-text)] leading-relaxed">
                          {scene.transitionGuide}
                        </p>
                      </div>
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
                className="rounded-xl border border-[var(--co-border)] bg-[var(--co-panel)] p-5 space-y-3"
              >
                <h3 className="font-serif-co text-base font-bold text-[var(--co-accent-bright)] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[var(--co-accent)] shrink-0" />
                  <span>{loc.name}</span>
                </h3>
                <p className="text-sm text-[var(--co-text)] leading-relaxed">{loc.atmosphere}</p>
                {loc.visualDetails && (
                  <p className="text-xs text-[var(--co-text-soft)] leading-relaxed">
                    <span className="font-semibold text-[var(--co-text)]">Descriptif sensoriel : </span>
                    {loc.visualDetails}
                  </p>
                )}
                {loc.tacticalAndInteractions && (
                  <p className="text-xs text-[var(--co-text-soft)] leading-relaxed">
                    <span className="font-semibold text-[var(--co-text)]">
                      Éléments interactifs &amp; tactique :{' '}
                    </span>
                    {loc.tacticalAndInteractions}
                  </p>
                )}
                {!hideGmSecrets && (
                  <p className="text-xs text-[var(--co-muted)] pt-2 border-t border-[var(--co-border-subtle)] leading-relaxed">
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
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {scenario.endingsAndRewards.map((end, idx) => {
                const isFollowUpSuggested =
                  Boolean(end.needsFollowUp) ||
                  Boolean(end.followUpHook) ||
                  /partiel|inachevé|secondaire|fuite|compromis|conséquence/i.test(
                    `${end.outcome} ${end.description}`
                  );
                const isPicked = selectedOutcomeIdx === idx;
                return (
                  <div
                    key={idx}
                    className={`rounded-xl border p-5 space-y-3 transition-colors ${
                      isPicked
                        ? 'border-[var(--co-accent)] bg-[var(--co-panel)]'
                        : 'border-[var(--co-border)] bg-[var(--co-panel)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-serif-co text-base font-bold text-[var(--co-accent-bright)] flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-[var(--co-accent)] shrink-0" />
                        <span>{end.outcome}</span>
                      </h3>
                      {isFollowUpSuggested && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[var(--co-accent-bg)] border border-[var(--co-border-strong)] text-[var(--co-accent-bright)] shrink-0">
                          Suite / Quête secondaire
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[var(--co-text-soft)] leading-relaxed">
                      {end.description}
                    </p>
                    {end.followUpHook && (
                      <div className="rounded-lg bg-[var(--co-inset)] border border-[var(--co-border-subtle)] p-3 text-xs text-[var(--co-text)] leading-relaxed">
                        <span className="font-bold text-[var(--co-accent-bright)]">
                          Accroche de suite / quête secondaire :{' '}
                        </span>
                        {end.followUpHook}
                      </div>
                    )}
                    <div className="pt-1 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOutcomeIdx(idx);
                          handleTriggerSequel(end);
                        }}
                        disabled={isGeneratingSequel}
                        className="px-3 py-1.5 rounded-lg bg-[var(--co-accent-bg)] border border-[var(--co-border-strong)] hover:brightness-110 text-xs font-bold text-[var(--co-accent-bright)] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <GitBranch className="w-3.5 h-3.5" />
                        <span>Lancer la suite depuis cette issue</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedOutcomeIdx(idx)}
                        className="px-2.5 py-1.5 rounded-lg border border-[var(--co-border)] bg-[var(--co-sub)] text-xs text-[var(--co-text-soft)] hover:text-[var(--co-text)] cursor-pointer"
                      >
                        {isPicked ? 'Sélectionnée ci-dessous' : 'Personnaliser la suite'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Générateur de Suite / Quête Secondaire */}
            <div className="rounded-xl border border-[var(--co-border-strong)] bg-[var(--co-panel)] p-5 space-y-4">
              <div className="space-y-1">
                <h3 className="font-serif-co text-lg font-bold text-[var(--co-accent-bright)] flex items-center gap-2">
                  <GitBranch className="w-4 h-4 text-[var(--co-accent)]" />
                  <span>Générateur de suite &amp; quête secondaire</span>
                </h3>
                <p className="text-xs sm:text-sm text-[var(--co-text-soft)]">
                  Si vos joueurs obtiennent un résultat partiel, laissent un mystère ouvert ou doivent mener une quête secondaire, générez immédiatement un nouveau scénario complet qui prend la suite directe de celui-ci.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[var(--co-text)] block">
                    Issue retenue en jeu
                  </label>
                  <select
                    value={selectedOutcomeIdx}
                    onChange={(e) => setSelectedOutcomeIdx(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--co-inset)] border border-[var(--co-border)] text-xs text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
                  >
                    {scenario.endingsAndRewards.map((e, idx) => (
                      <option key={idx} value={idx}>
                        {e.outcome}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[var(--co-text)] block">
                    Nombre de séances de la suite
                  </label>
                  <select
                    value={sequelSessionCount}
                    onChange={(e) => setSequelSessionCount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--co-inset)] border border-[var(--co-border)] text-xs text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
                  >
                    <option value={1}>1 séance (Quête secondaire / Épilogue)</option>
                    <option value={2}>2 séances (Mini-arc de suite)</option>
                    <option value={3}>3 séances (Arc étendu)</option>
                    <option value={4}>4 séances (Campagne de suite)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[var(--co-text)] block">
                    Durée par séance
                  </label>
                  <select
                    value={sequelDurationHours}
                    onChange={(e) => setSequelDurationHours(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--co-inset)] border border-[var(--co-border)] text-xs text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
                  >
                    <option value={2}>~2 heures</option>
                    <option value={3}>~3 heures</option>
                    <option value={4}>~4 heures</option>
                    <option value={5}>~5 heures</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[var(--co-text)] block">
                  Ce qui s’est réellement passé à votre table / Détail pour la suite (optionnel)
                </label>
                <textarea
                  rows={2}
                  value={sequelCustomNote}
                  onChange={(e) => setSequelCustomNote(e.target.value)}
                  placeholder="Ex : Les PJ ont sauvé le témoin mais le lieutenant s’est enfui avec le grimoire ; un PJ souhaite retrouver sa famille à..."
                  className="w-full px-3.5 py-2 rounded-lg bg-[var(--co-inset)] border border-[var(--co-border)] text-xs sm:text-sm text-[var(--co-text)] outline-none focus:border-[var(--co-accent)]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-[11px] text-[var(--co-muted)]">
                  Le scénario actuel reste sauvegardé dans votre bibliothèque ; la suite sera créée comme un nouveau dossier complet.
                </span>
                <button
                  type="button"
                  onClick={() => handleTriggerSequel()}
                  disabled={isGeneratingSequel || !selectedEnding}
                  className="px-5 py-2.5 rounded-lg bg-[var(--co-accent)] hover:brightness-110 text-[var(--co-accent-fg)] text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-60"
                >
                  {isGeneratingSequel ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <GitBranch className="w-4 h-4" />
                  )}
                  <span>
                    {isGeneratingSequel
                      ? 'Rédaction de la suite en cours...'
                      : 'Générer la suite / quête secondaire'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* =====================================================================
          DOSSIER COMPLET IMPRIMABLE / EXPORT PDF MJ (visible uniquement à l'impression)
          Contient TOUTES les séances, scènes, transitions, lieux, PNJ et dénouements.
          ===================================================================== */}
      <div className="hidden print:block print-dossier space-y-5">
        <div className="border-b-2 border-neutral-800 pb-3 space-y-1">
          <div className="text-xs font-semibold uppercase tracking-wider">
            Dossier MJ — {modeMeta?.label || scenario.mode}
            {scenario.mode === 'cof_tharnea'
              ? ` (${Math.round(scenario.tharneaDominancePct ?? 50)}% Tharnéa / ${
                  100 - Math.round(scenario.tharneaDominancePct ?? 50)
                }% Fantasy)`
              : ''}
          </div>
          {scenario.parentScenarioTitle && (
            <div className="text-xs italic">
              Suite directe de « {scenario.parentScenarioTitle} »
              {scenario.sequelOriginOutcome ? ` — Issue : ${scenario.sequelOriginOutcome}` : ''}
            </div>
          )}
          <h1 className="font-serif-co text-2xl font-bold">{scenario.title}</h1>
          {scenario.subtitle && <p className="text-sm italic">{scenario.subtitle}</p>}
          <div className="text-xs pt-1">
            <strong>Groupe :</strong> {scenario.groupConcept} · <strong>But commun :</strong>{' '}
            {scenario.sharedQuestGoal} · <strong>Progression :</strong>{' '}
            {scenario.levelProgressionSummary}
          </div>
        </div>

        <div className="print-card space-y-2">
          <h2 className="font-serif-co text-base font-bold">1. Synopsis &amp; Vérité secrète MJ</h2>
          <p className="text-xs leading-relaxed">{scenario.synopsis}</p>
          <p className="text-xs leading-relaxed">
            <strong>Vérité secrète (MJ uniquement) :</strong> {scenario.secretGmTruth}
          </p>
          <p className="text-xs leading-relaxed">
            <strong>Situation de départ :</strong> {scenario.openingHook}
          </p>
        </div>

        {(scenario.openingStaging?.readAloudIntro || scenario.openingStaging?.gmSetupNotes) && (
          <div className="print-card space-y-1.5">
            <h2 className="font-serif-co text-base font-bold">2. Mise en situation &amp; Lancement</h2>
            {scenario.openingStaging.readAloudIntro && (
              <p className="text-xs italic leading-relaxed">
                <strong>À lire aux joueurs :</strong> « {scenario.openingStaging.readAloudIntro} »
              </p>
            )}
            {scenario.openingStaging.gmSetupNotes && (
              <p className="text-xs leading-relaxed">
                <strong>Mise en place MJ :</strong> {scenario.openingStaging.gmSetupNotes}
              </p>
            )}
          </div>
        )}

        <div className="print-card space-y-1.5">
          <h2 className="font-serif-co text-base font-bold">3. Objectifs individuels des PJ</h2>
          <ul className="space-y-1 text-xs list-disc pl-4">
            {scenario.pjGoals.map((g, i) => (
              <li key={g.id || i}>
                <strong>{g.pjName}</strong>
                {(g.raceLabel || g.profilLabel || g.archetypeHint) &&
                  ` (${[g.raceLabel, g.profilLabel, g.archetypeHint].filter(Boolean).join(' · ')})`}
                {' : '}
                {g.personalGoal}
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2">
          <h2 className="font-serif-co text-base font-bold border-b border-neutral-400 pb-1">
            4. Lieux clés &amp; Descriptifs
          </h2>
          {scenario.keyLocations.map((loc, idx) => (
            <div key={idx} className="print-card space-y-1">
              <div className="font-bold text-sm">{loc.name}</div>
              <p className="text-xs">
                <strong>Ambiance :</strong> {loc.atmosphere}
              </p>
              {loc.visualDetails && (
                <p className="text-xs">
                  <strong>Descriptif sensoriel :</strong> {loc.visualDetails}
                </p>
              )}
              {loc.tacticalAndInteractions && (
                <p className="text-xs">
                  <strong>Interactions &amp; Tactique :</strong> {loc.tacticalAndInteractions}
                </p>
              )}
              <p className="text-xs">
                <strong>Secrets MJ :</strong> {loc.secrets}
              </p>
            </div>
          ))}
        </div>

        <div className="space-y-3">
          <h2 className="font-serif-co text-base font-bold border-b border-neutral-400 pb-1">
            5. Déroulé complet par Séance &amp; Transitions MJ
          </h2>
          {scenario.sessions.map((sess) => (
            <div key={sess.sessionNumber} className="space-y-2">
              <div className="print-card">
                <div className="font-serif-co text-sm font-bold">
                  Séance {sess.sessionNumber} — {sess.title} (~{sess.estimatedHours}h)
                </div>
                <p className="text-xs">
                  <strong>Objectif :</strong> {sess.objective}
                </p>
                {sess.sessionBriefing && (
                  <p className="text-xs">
                    <strong>Fil conducteur MJ :</strong> {sess.sessionBriefing}
                  </p>
                )}
              </div>

              {sess.scenes.map((sc, idx) => (
                <div key={idx} className="print-card space-y-1">
                  <div className="font-bold text-xs">
                    Scène {idx + 1} : {sc.title} [{sc.sceneType} · {sc.durationMinutes} min]
                    {sc.locationName ? ` — Lieu : ${sc.locationName}` : ''}
                  </div>
                  {sc.settingDescription && (
                    <p className="text-xs">
                      <strong>Descriptif du décor :</strong> {sc.settingDescription}
                    </p>
                  )}
                  {sc.readAloudText && (
                    <p className="text-xs italic">
                      <strong>À lire :</strong> « {sc.readAloudText} »
                    </p>
                  )}
                  <p className="text-xs">
                    <strong>Notes MJ :</strong> {sc.gmGuidance}
                  </p>
                  {sc.transitionGuide && (
                    <p className="text-xs">
                      <strong>Transition MJ (A → B) :</strong> {sc.transitionGuide}
                    </p>
                  )}
                  {sc.challengesAndTests?.length > 0 && (
                    <div className="text-xs">
                      <strong>Tests &amp; Indices :</strong> {sc.challengesAndTests.join(' · ')}
                    </div>
                  )}
                  {sc.encounters && (
                    <p className="text-xs">
                      <strong>Rencontres :</strong> {sc.encounters}
                    </p>
                  )}
                  {sc.levelUpTrigger && (
                    <p className="text-xs font-bold">
                      Passage de niveau : {sc.levelUpTrigger}
                    </p>
                  )}
                </div>
              ))}

              {sess.cliffhanger && (
                <div className="print-card text-xs">
                  <strong>Fin de séance / Cliffhanger :</strong> {sess.cliffhanger}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <h2 className="font-serif-co text-base font-bold border-b border-neutral-400 pb-1">
            6. PNJ du Scénario
          </h2>
          {scenario.npcBriefs.map((npc, idx) => (
            <div key={idx} className="print-card space-y-0.5 text-xs">
              <div>
                <strong>{npc.name}</strong> ({npc.role} · Niv. {npc.suggestedLevel} ·{' '}
                {npc.factionOrAllegiance})
              </div>
              <div>
                <strong>Personnalité :</strong> {npc.personality}
              </div>
              <div>
                <strong>Secret :</strong> {npc.secret}
              </div>
              <div>
                <strong>Tactique :</strong> {npc.combatTactics}
              </div>
            </div>
          ))}

          {scenario.generatedNpcsJson && scenario.generatedNpcsJson.length > 0 && (
            <div className="print-card space-y-1 text-xs">
              <div className="font-bold">Fiches chiffrées générées :</div>
              {scenario.generatedNpcsJson.map((ch) => (
                <div key={ch.id}>
                  <strong>{ch.name}</strong> (Niv.{ch.level} · PV {ch.hpMaxManual || ch.hp} · PM{' '}
                  {ch.pmMaxManual || ch.pm || 0}) — Armes :{' '}
                  {ch.armes.map((a) => `${a.n} (${a.dm})`).join(', ') || 'Aucune'}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <h2 className="font-serif-co text-base font-bold border-b border-neutral-400 pb-1">
            7. Dénouements, Récompenses &amp; Suites possibles
          </h2>
          {scenario.endingsAndRewards.map((end, idx) => (
            <div key={idx} className="print-card space-y-0.5 text-xs">
              <div className="font-bold">{end.outcome}</div>
              <p>{end.description}</p>
              {end.followUpHook && (
                <p>
                  <strong>Piste de suite / Quête secondaire :</strong> {end.followUpHook}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
