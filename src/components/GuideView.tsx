import { RefreshCw, ShieldCheck, Loader2 } from 'lucide-react';
import {
  MODEL_BASE_URL,
  formatFriendlyModelTimestamp,
} from '../services/modelService';
import type { ClassRole, LabelMapping } from '../utils/screeningLogic';
import { LabelMappingPanel } from './LabelMappingPanel';
import type { ModelStatus } from './ScreeningWorkspace';

interface GuideViewProps {
  modelStatus: ModelStatus;
  modelSource: 'network' | 'offline-cache' | null;
  modelTimestamp?: string;
  modelLabels: string[];
  labelMapping: LabelMapping;
  onRefreshModel: () => void;
  onUpdateRole: (label: string, role: ClassRole) => void;
}

export function GuideView({
  modelStatus,
  modelSource,
  modelTimestamp,
  modelLabels,
  labelMapping,
  onRefreshModel,
  onUpdateRole,
}: GuideViewProps) {
  const friendlyDate = formatFriendlyModelTimestamp(modelTimestamp);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <div className="border-b border-[#DCE4E7] pb-5">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F242B] sm:text-3xl">
          Health Worker Guide &amp; Model Settings
        </h1>
        <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-[#415B64]">
          Simple steps for taking usable retinal photos, protecting patient privacy, and checking the offline screening model.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Photo & Safety guidance */}
        <div className="space-y-6 lg:col-span-6">
          <section className="rounded-2xl border border-[#DCE4E7] bg-white p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-[#0F242B]">
              Tips for a Clear Fundus Photo
            </h2>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#2C444D]">
              <li>
                <strong className="text-[#0F242B]">1. Center the retina:</strong> Keep the full bright circle of the eye inside the frame without cutting off the sides.
              </li>
              <li>
                <strong className="text-[#0F242B]">2. Reduce room glare:</strong> Dim harsh overhead lights and wipe the camera lens gently before capturing.
              </li>
              <li>
                <strong className="text-[#0F242B]">3. Keep steady:</strong> Rest your hands or use a retinal camera mount to avoid motion blur.
              </li>
              <li>
                <strong className="text-[#0F242B]">4. Retake dark or tiny photos:</strong> If the app shows a brightness or size warning, capture another photo before screening.
              </li>
            </ul>
          </section>

          <section className="rounded-2xl border border-[#DCE4E7] bg-white p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-[#0F242B]">
              Understanding Triage Results
            </h2>
            <div className="mt-4 space-y-4 text-sm leading-relaxed">
              <div>
                <p className="font-bold text-[#0F7A4D]">
                  Low Risk / No Signs Detected
                </p>
                <p className="mt-0.5 text-[#415B64]">
                  No clear signs were flagged by this screening prototype. Encourage routine yearly checkups, and refer right away if the patient reports vision trouble.
                </p>
              </div>
              <div className="border-t border-[#EBF0F2] pt-4">
                <p className="font-bold text-[#B42318]">
                  High Risk — Refer to Ophthalmologist
                </p>
                <p className="mt-0.5 text-[#415B64]">
                  Possible signs were flagged. Explain calmly that this is not a diagnosis, record an anonymous Patient ID, and refer the patient to a qualified ophthalmologist.
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-[#DCE4E7] bg-white p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <ShieldCheck
                className="mt-0.5 h-5 w-5 shrink-0 text-[#0B6E72]"
                aria-hidden="true"
              />
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F242B]">
                  Privacy &amp; Offline Storage
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#415B64]">
                  Retinal images are processed directly in your browser and never leave this device. Saved screening records remain in browser storage until you export or delete them.
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* Right: Label Mapping & Model Info */}
        <div className="space-y-6 lg:col-span-6">
          <LabelMappingPanel
            labels={modelLabels}
            mapping={labelMapping}
            onUpdateRole={onUpdateRole}
          />

          <section className="rounded-2xl border border-[#DCE4E7] bg-white p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-[#0F242B]">
              Connected Model Details
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs font-semibold text-[#546E77]">Source URL</dt>
                <dd className="mt-0.5 break-all font-mono text-xs text-[#233B43]">
                  {MODEL_BASE_URL}
                </dd>
              </div>
              <div className="flex flex-wrap gap-6 border-t border-[#EBF0F2] pt-3">
                <div>
                  <dt className="text-xs font-semibold text-[#546E77]">Status</dt>
                  <dd className="mt-0.5 font-semibold text-[#0F242B]">
                    {modelStatus === 'loading'
                      ? 'Loading...'
                      : modelStatus === 'error'
                        ? 'Error loading'
                        : modelSource === 'offline-cache'
                          ? 'Loaded from offline cache'
                          : 'Ready & saved locally'}
                  </dd>
                </div>
                {friendlyDate && (
                  <div>
                    <dt className="text-xs font-semibold text-[#546E77]">
                      Model Export Date
                    </dt>
                    <dd className="mt-0.5 font-mono text-sm text-[#233B43]">
                      {friendlyDate}
                    </dd>
                  </div>
                )}
              </div>
            </dl>

            <button
              type="button"
              onClick={onRefreshModel}
              disabled={modelStatus === 'loading'}
              className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#0B6E72] bg-white px-4 py-2.5 text-sm font-semibold text-[#0B6E72] transition-colors hover:bg-[#E6F3F3] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {modelStatus === 'loading' ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Refresh Model from Server</span>
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
