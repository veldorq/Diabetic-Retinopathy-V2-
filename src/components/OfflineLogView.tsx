import { useMemo, useState } from 'react';
import { Download, Search, Trash2, FileText } from 'lucide-react';
import {
  filterLogEntries,
  formatConfidencePercent,
  formatDateTime,
  formatTriageLabel,
  generateLogCsv,
  type ScreeningLogEntry,
  type TriageLevel,
} from '../utils/screeningLogic';

interface OfflineLogViewProps {
  entries: ScreeningLogEntry[];
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
  onGoToScreen: () => void;
}

export function OfflineLogView({
  entries,
  onDeleteEntry,
  onClearAll,
  onGoToScreen,
}: OfflineLogViewProps) {
  const [riskFilter, setRiskFilter] = useState<'all' | TriageLevel>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const counts = useMemo(() => {
    let normal = 0;
    let refer = 0;
    let unmapped = 0;
    for (const e of entries) {
      if (e.triageLevel === 'normal') normal++;
      else if (e.triageLevel === 'refer') refer++;
      else unmapped++;
    }
    return { total: entries.length, normal, refer, unmapped };
  }, [entries]);

  const filtered = useMemo(
    () => filterLogEntries(entries, riskFilter, searchQuery),
    [entries, riskFilter, searchQuery]
  );

  const handleExportCsv = () => {
    const csv = generateLogCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `retinascreen-log-${dateStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const triageTextColor = (level: TriageLevel) => {
    if (level === 'normal') return 'text-[#0F7A4D]';
    if (level === 'refer') return 'text-[#B42318]';
    return 'text-[#8A5200]';
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#DCE4E7] pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F242B] sm:text-3xl">
            Offline Screening Log
          </h1>
          <p className="mt-1 text-[15px] text-[#415B64]">
            Saved strictly in this browser&apos;s local storage for rural follow-up and CSV export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#0B6E72] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#085457] disabled:cursor-not-allowed disabled:bg-[#8DA6AB]"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Export CSV</span>
          </button>

          {entries.length > 0 && !confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[#CBD6DA] bg-white px-4 py-2.5 text-sm font-semibold text-[#7A1D13] hover:bg-[#FEF3F2]"
            >
              <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Clear Log</span>
            </button>
          )}

          {confirmClear && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setConfirmClear(false);
                }}
                className="min-h-[46px] rounded-xl bg-[#B42318] px-4 py-2 text-sm font-semibold text-white hover:bg-[#8E1C13]"
              >
                Confirm Clear All
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[46px] rounded-xl border border-[#CBD6DA] bg-white px-3.5 py-2 text-sm font-semibold text-[#233B43] hover:bg-[#F4F7F8]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Quiet summary counters */}
      <div className="mt-5 grid grid-cols-2 gap-4 rounded-2xl border border-[#DCE4E7] bg-white p-5 sm:grid-cols-4">
        <div>
          <p className="text-xs font-semibold text-[#546E77]">Total Saved</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#0F242B]">
            {counts.total}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold text-[#546E77]">High Risk (Refer)</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#B42318]">
            {counts.refer}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold text-[#546E77]">Low Risk</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#0F7A4D]">
            {counts.normal}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold text-[#546E77]">Needs Label Check</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#8A5200]">
            {counts.unmapped}
          </p>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-[#DCE4E7] bg-white px-6 py-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E6F3F3] text-[#0B6E72]">
            <FileText className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-lg font-bold text-[#0F242B]">
            No Screenings Saved Yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[#415B64]">
            After you run a screening check, tap &ldquo;Save Result to Local Log&rdquo; to keep an offline record here.
          </p>
          <button
            type="button"
            onClick={onGoToScreen}
            className="mt-6 inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0B6E72] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#085457]"
          >
            Start First Screening
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {/* Interactive Filter Controls & Search */}
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div
              className="flex flex-wrap items-center gap-1 rounded-xl bg-[#E6ECEF] p-1"
              role="group"
              aria-label="Filter saved screenings by risk"
            >
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'refer', label: 'High Risk' },
                  { id: 'normal', label: 'Low Risk' },
                  { id: 'unmapped', label: 'Unmapped' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRiskFilter(tab.id)}
                  aria-pressed={riskFilter === tab.id}
                  className={`min-h-[40px] whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                    riskFilter === tab.id
                      ? 'bg-white text-[#0F242B] shadow-sm'
                      : 'text-[#415B64] hover:text-[#0F242B]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#647D86]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ID or note..."
                aria-label="Search saved screenings"
                className="min-h-[44px] w-full rounded-xl border border-[#CBD6DA] bg-white pl-9 pr-3 text-sm text-[#0F242B] placeholder:text-[#789098] focus:border-[#0B6E72]"
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-[#DCE4E7] bg-white p-8 text-center text-sm text-[#415B64]">
              No saved entries match your current filter.
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto rounded-2xl border border-[#DCE4E7] bg-white md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#DCE4E7] bg-[#F8FAFB] text-xs font-semibold text-[#415B64]">
                    <tr>
                      <th className="px-4 py-3.5">Date / Time</th>
                      <th className="px-4 py-3.5">Patient ID</th>
                      <th className="px-4 py-3.5">Result</th>
                      <th className="px-4 py-3.5">Model Class</th>
                      <th className="px-4 py-3.5 text-right">Confidence</th>
                      <th className="px-4 py-3.5">Note</th>
                      <th className="px-4 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7EDF0]">
                    {filtered.map((entry) => (
                      <tr key={entry.id} className="align-top hover:bg-[#F9FBFC]">
                        <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs tabular-nums text-[#415B64]">
                          {formatDateTime(entry.timestampIso)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 font-mono text-sm font-semibold text-[#0F242B]">
                          {entry.patientId || 'Anonymous'}
                        </td>
                        <td
                          className={`px-4 py-3.5 font-semibold ${triageTextColor(entry.triageLevel)}`}
                        >
                          {formatTriageLabel(entry.triageLevel)}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-[#233B43]">
                          {entry.topClass}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono font-semibold tabular-nums text-[#0F242B]">
                          {formatConfidencePercent(entry.confidence)}
                        </td>
                        <td className="max-w-[200px] px-4 py-3.5 text-xs text-[#415B64]">
                          {entry.notes || '—'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right">
                          {confirmDeleteId === entry.id ? (
                            <span className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteEntry(entry.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="text-xs font-bold text-[#B42318] underline"
                              >
                                Remove
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="text-xs font-medium text-[#415B64]"
                              >
                                Cancel
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(entry.id)}
                              aria-label={`Delete entry for ${entry.patientId || 'Anonymous'}`}
                              className="text-xs font-semibold text-[#546E77] hover:text-[#B42318]"
                            >
                              Delete
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="space-y-3 md:hidden">
                {filtered.map((entry) => (
                  <article
                    key={entry.id}
                    className="rounded-2xl border border-[#DCE4E7] bg-white p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-mono text-sm font-bold text-[#0F242B]">
                          {entry.patientId || 'Anonymous'}
                        </p>
                        <p className="mt-0.5 font-mono text-xs tabular-nums text-[#546E77]">
                          {formatDateTime(entry.timestampIso)}
                        </p>
                      </div>
                      <p className="shrink-0 font-mono text-base font-bold tabular-nums text-[#0F242B]">
                        {formatConfidencePercent(entry.confidence)}
                      </p>
                    </div>
                    <p
                      className={`mt-2.5 text-sm font-semibold ${triageTextColor(entry.triageLevel)}`}
                    >
                      {formatTriageLabel(entry.triageLevel)}
                    </p>
                    <p className="mt-1 text-xs text-[#4F6872]">
                      Class: <span className="font-mono">{entry.topClass}</span>
                      {' · '}
                      Photo check: {entry.imageCheck}
                    </p>
                    {entry.notes && (
                      <p className="mt-1.5 text-xs text-[#415B64]">{entry.notes}</p>
                    )}
                    <div className="mt-3 flex justify-end border-t border-[#EBF0F2] pt-2.5">
                      {confirmDeleteId === entry.id ? (
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteEntry(entry.id);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[40px] px-2 text-xs font-bold text-[#B42318] underline"
                          >
                            Confirm Remove
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[40px] px-2 text-xs font-semibold text-[#415B64]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(entry.id)}
                          aria-label={`Delete entry for ${entry.patientId || 'Anonymous'}`}
                          className="min-h-[40px] px-2 text-xs font-semibold text-[#546E77] hover:text-[#B42318]"
                        >
                          Delete Entry
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
