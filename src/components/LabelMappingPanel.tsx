import type { ClassRole, LabelMapping } from '../utils/screeningLogic';

interface LabelMappingPanelProps {
  labels: string[];
  mapping: LabelMapping;
  onUpdateRole: (label: string, role: ClassRole) => void;
  compact?: boolean;
}

export function LabelMappingPanel({
  labels,
  mapping,
  onUpdateRole,
  compact = false,
}: LabelMappingPanelProps) {
  if (labels.length === 0) return null;

  return (
    <div
      className={
        compact
          ? 'rounded-xl border border-[#DCE4E7] bg-[#F8FAFB] p-4'
          : 'rounded-2xl border border-[#DCE4E7] bg-white p-5 sm:p-6'
      }
    >
      <div className="mb-3">
        <h3 className="text-base font-bold text-[#0F242B]">Match Model Labels</h3>
        <p className="mt-1 text-sm leading-relaxed text-[#415B64]">
          Choose what each class from your Teachable Machine model means. Your choice saves on this device so triage colors match your trained model.
        </p>
      </div>

      <div className="divide-y divide-[#E4EBEE]">
        {labels.map((label) => {
          const currentRole = mapping[label] ?? 'unset';
          return (
            <div
              key={label}
              className="flex flex-col gap-2.5 py-3 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="font-mono text-sm font-semibold text-[#0F242B]">
                  {label}
                </p>
                {currentRole === 'unset' && (
                  <p className="text-xs font-medium text-[#8A5200]">
                    Not assigned yet
                  </p>
                )}
              </div>

              <div
                className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0"
                role="group"
                aria-label={`Assign meaning for ${label}`}
              >
                <button
                  type="button"
                  onClick={() => onUpdateRole(label, 'normal')}
                  aria-pressed={currentRole === 'normal'}
                  className={`min-h-[44px] whitespace-nowrap rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                    currentRole === 'normal'
                      ? 'border-[#0F7A4D] bg-[#0F7A4D] text-white'
                      : 'border-[#CBD6DA] bg-white text-[#233B43] hover:bg-[#ECF8F2] hover:border-[#86CBA9]'
                  }`}
                >
                  Normal / No DR
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateRole(label, 'refer')}
                  aria-pressed={currentRole === 'refer'}
                  className={`min-h-[44px] whitespace-nowrap rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                    currentRole === 'refer'
                      ? 'border-[#B42318] bg-[#B42318] text-white'
                      : 'border-[#CBD6DA] bg-white text-[#233B43] hover:bg-[#FEF3F2] hover:border-[#F3B0A8]'
                  }`}
                >
                  DR / Refer
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
