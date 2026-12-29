import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  Save,
  Check,
} from 'lucide-react';
import {
  formatConfidencePercent,
  formatDateTime,
  type ClassRole,
  type LabelMapping,
  type TriageResult,
} from '../utils/screeningLogic';
import { LabelMappingPanel } from './LabelMappingPanel';

interface ResultsCardProps {
  result: TriageResult;
  modelLabels: string[];
  labelMapping: LabelMapping;
  screenedAtIso: string;
  isSaved: boolean;
  onUpdateRole: (label: string, role: ClassRole) => void;
  onSaveToLog: (patientId: string, notes: string) => void;
  onScreenNext: () => void;
  onOpenLog: () => void;
}

export function ResultsCard({
  result,
  modelLabels,
  labelMapping,
  screenedAtIso,
  isSaved,
  onUpdateRole,
  onSaveToLog,
  onScreenNext,
  onOpenLog,
}: ResultsCardProps) {
  const [patientId, setPatientId] = useState('');
  const [notes, setNotes] = useState('');

  const toneStyles =
    result.level === 'normal'
      ? {
          card: 'border-[#7AC4A1] bg-[#ECF8F2] text-[#0A4D30]',
          iconWrap: 'bg-[#0F7A4D] text-white',
          subtext: 'text-[#18593D]',
          confidence: 'text-[#0A4D30]',
          Icon: CheckCircle2,
          statusLabel: 'Low Risk Result',
        }
      : result.level === 'refer'
        ? {
            card: 'border-[#E89B91] bg-[#FEF3F2] text-[#7A1D13]',
            iconWrap: 'bg-[#B42318] text-white',
            subtext: 'text-[#8C2B20]',
            confidence: 'text-[#7A1D13]',
            Icon: AlertTriangle,
            statusLabel: 'High Risk Result',
          }
        : {
            card: 'border-[#E8C56E] bg-[#FFFBEB] text-[#5C3A05]',
            iconWrap: 'bg-[#B4690E] text-white',
            subtext: 'text-[#6E480A]',
            confidence: 'text-[#5C3A05]',
            Icon: HelpCircle,
            statusLabel: 'Verify Label Mapping',
          };

  const StatusIcon = toneStyles.Icon;

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaved) return;
    onSaveToLog(patientId.trim(), notes.trim());
  };

  return (
    <div className="space-y-5" data-testid="screening-results">
      {/* Primary Triage Card */}
      <section
        aria-live="polite"
        className={`rounded-2xl border p-5 sm:p-6 ${toneStyles.card}`}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${toneStyles.iconWrap}`}
          >
            <StatusIcon className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold tracking-wide opacity-90">
              {toneStyles.statusLabel}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold leading-tight text-balance sm:text-[26px]">
              {result.headline}
            </h2>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-baseline justify-between gap-4 border-t border-current/15 pt-4">
          <div>
            <p className="text-xs font-semibold opacity-85">Model Confidence</p>
            <p
              className={`mt-0.5 font-mono text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl ${toneStyles.confidence}`}
            >
              {formatConfidencePercent(result.topProbability)}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs font-semibold opacity-85">Top Model Class</p>
            <p className="mt-1 font-mono text-sm font-semibold">
              {result.topClass}
            </p>
          </div>
        </div>

        <p className={`mt-4 text-sm leading-relaxed sm:text-[15px] ${toneStyles.subtext}`}>
          {result.subtext}
        </p>
      </section>

      {/* Inline label mapping helper when the model uses generic names */}
      {result.level === 'unmapped' && (
        <LabelMappingPanel
          labels={modelLabels}
          mapping={labelMapping}
          onUpdateRole={onUpdateRole}
          compact
        />
      )}

      {/* Confidence bars for EVERY class returned by the model */}
      <section className="rounded-2xl border border-[#DCE4E7] bg-white p-5 sm:p-6">
        <h3 className="text-base font-bold text-[#0F242B]">
          All Class Confidence Scores
        </h3>
        <div className="mt-4 space-y-4">
          {result.sortedPredictions.map((pred) => {
            const pct = Math.max(0, Math.min(100, pred.probability * 100));
            const role = labelMapping[pred.className] ?? 'unset';
            const barColor =
              role === 'normal'
                ? 'bg-[#0F7A4D]'
                : role === 'refer'
                  ? 'bg-[#B42318]'
                  : 'bg-[#0B6E72]';
            const roleText =
              role === 'normal'
                ? 'Normal / No DR'
                : role === 'refer'
                  ? 'DR / Refer'
                  : 'Unassigned';

            return (
              <div key={pred.className}>
                <div className="mb-1.5 flex items-baseline justify-between gap-3">
                  <div className="min-w-0">
                    <span className="font-mono text-sm font-semibold text-[#0F242B]">
                      {pred.className}
                    </span>
                    <span className="ml-2 text-xs text-[#4F6872]">
                      · {roleText}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-[#0F242B]">
                    {formatConfidencePercent(pred.probability)}
                  </span>
                </div>
                <div
                  className="h-3.5 w-full overflow-hidden rounded-full bg-[#E9EFF1]"
                  role="progressbar"
                  aria-valuenow={Math.round(pct)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${pred.className} confidence ${formatConfidencePercent(pred.probability)}`}
                >
                  <div
                    className={`h-full rounded-full transition-[width] duration-300 ${barColor}`}
                    style={{ width: `${pct >= 0.5 ? Math.max(pct, 1.5) : 0}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Plain-language Next Steps */}
      <section className="rounded-2xl border border-[#DCE4E7] bg-white p-5 sm:p-6">
        <h3 className="text-base font-bold text-[#0F242B]">Recommended Next Steps</h3>
        <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#2C444D]">
          {result.nextSteps.map((step, index) => (
            <li key={step} className="flex gap-2.5">
              <span className="mt-0.5 font-mono text-xs font-semibold text-[#0B6E72]">
                {index + 1}.
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Save Result to Local Log */}
      <section className="rounded-2xl border border-[#DCE4E7] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-base font-bold text-[#0F242B]">
            Save Result to Local Log
          </h3>
          <span className="font-mono text-xs text-[#4F6872] tabular-nums">
            {formatDateTime(screenedAtIso)}
          </span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-[#4F6872]">
          Stored only on this device. Do not enter the patient&apos;s full name or phone number.
        </p>

        <form onSubmit={handleSaveSubmit} className="mt-4 space-y-3.5">
          <div>
            <label
              htmlFor="patient-id-input"
              className="block text-sm font-semibold text-[#233B43]"
            >
              Anonymous Patient ID (optional)
            </label>
            <input
              id="patient-id-input"
              type="text"
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
              disabled={isSaved}
              placeholder="e.g., PT-104 or Camp-A-12"
              maxLength={40}
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#CBD6DA] bg-white px-3.5 py-2.5 text-base text-[#0F242B] placeholder:text-[#789098] focus:border-[#0B6E72] disabled:bg-[#F4F7F8] disabled:text-[#5B727B]"
            />
          </div>

          <div>
            <label
              htmlFor="screening-notes-input"
              className="block text-sm font-semibold text-[#233B43]"
            >
              Short Note (optional)
            </label>
            <input
              id="screening-notes-input"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={isSaved}
              placeholder="e.g., Left eye photo, clinic outreach"
              maxLength={120}
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#CBD6DA] bg-white px-3.5 py-2.5 text-base text-[#0F242B] placeholder:text-[#789098] focus:border-[#0B6E72] disabled:bg-[#F4F7F8] disabled:text-[#5B727B]"
            />
          </div>

          <div className="flex flex-col gap-3 pt-1 sm:flex-row">
            {isSaved ? (
              <div className="flex min-h-[52px] flex-1 items-center justify-between gap-3 rounded-xl border border-[#7AC4A1] bg-[#ECF8F2] px-4 py-2.5 text-sm font-semibold text-[#0A4D30]">
                <span className="inline-flex items-center gap-2">
                  <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
                  Saved to Offline Log
                </span>
                <button
                  type="button"
                  onClick={onOpenLog}
                  className="whitespace-nowrap underline underline-offset-2 hover:text-[#083B25]"
                >
                  View Log
                </button>
              </div>
            ) : (
              <button
                type="submit"
                className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#0B6E72] px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-[#085457]"
              >
                <Save className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Save Result to Local Log</span>
              </button>
            )}

            <button
              type="button"
              onClick={onScreenNext}
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[#B8C7CC] bg-white px-5 py-3 text-base font-semibold text-[#0F242B] transition-colors hover:bg-[#F4F7F8]"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Screen Next Patient</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
