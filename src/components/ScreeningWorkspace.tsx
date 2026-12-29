import { useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  CheckCircle2,
  Eye,
  Loader2,
  RefreshCw,
  ScanEye,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import type {
  ClassRole,
  ImageQualityReport,
  LabelMapping,
  TriageResult,
} from '../utils/screeningLogic';
import { ResultsCard } from './ResultsCard';

export type ModelStatus = 'loading' | 'ready' | 'error';

interface ScreeningWorkspaceProps {
  modelStatus: ModelStatus;
  modelError: string | null;
  modelSource: 'network' | 'offline-cache' | null;
  modelLabels: string[];
  labelMapping: LabelMapping;
  onRetryLoadModel: () => void;
  onUpdateRole: (label: string, role: ClassRole) => void;
  imageDataUrl: string | null;
  imageFileName: string | null;
  imageQuality: ImageQualityReport | null;
  imageError: string | null;
  isAnalyzing: boolean;
  screeningResult: TriageResult | null;
  screenedAtIso: string | null;
  isResultSaved: boolean;
  onFileSelected: (file: File) => void;
  onRunScreening: () => void;
  onSaveToLog: (patientId: string, notes: string) => void;
  onReset: () => void;
  onOpenLog: () => void;
}

export function ScreeningWorkspace({
  modelStatus,
  modelError,
  modelSource,
  modelLabels,
  labelMapping,
  onRetryLoadModel,
  onUpdateRole,
  imageDataUrl,
  imageFileName,
  imageQuality,
  imageError,
  isAnalyzing,
  screeningResult,
  screenedAtIso,
  isResultSaved,
  onFileSelected,
  onRunScreening,
  onSaveToLog,
  onReset,
  onOpenLog,
}: ScreeningWorkspaceProps) {
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Intro Heading + Model Initialization Status */}
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-[#DCE4E7] pb-5 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F242B] text-balance sm:text-3xl">
            Retinal Fundus Screening
          </h1>
          <p className="mt-1.5 text-[15px] leading-relaxed text-[#415B64]">
            Upload or capture an eye photo to check for possible signs of diabetic retinopathy. All checks run directly on this device so photos stay private.
          </p>
        </div>

        {/* Clean unboxed model status readout */}
        <div className="shrink-0 text-sm" aria-live="polite">
          {modelStatus === 'loading' && (
            <div className="inline-flex items-center gap-2 font-medium text-[#0B6E72]">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Loading screening model...</span>
            </div>
          )}
          {modelStatus === 'ready' && (
            <div className="inline-flex items-center gap-2 font-medium text-[#0F7A4D]">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {modelSource === 'offline-cache'
                  ? 'Model ready offline'
                  : 'Model ready on device'}
              </span>
            </div>
          )}
          {modelStatus === 'error' && (
            <button
              type="button"
              onClick={onRetryLoadModel}
              className="inline-flex min-h-[40px] items-center gap-2 font-semibold text-[#B42318] underline underline-offset-2 hover:text-[#7A1D13]"
            >
              <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Retry loading model</span>
            </button>
          )}
        </div>
      </div>

      {/* Prominent Model Loading Error Callout */}
      {modelStatus === 'error' && modelError && (
        <div
          role="alert"
          className="mb-6 flex flex-col gap-4 rounded-2xl border border-[#E89B91] bg-[#FEF3F2] p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-[#B42318]"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-base font-bold text-[#7A1D13]">
                Screening Model Could Not Load
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-[#8C2B20]">
                {modelError}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetryLoadModel}
            className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#B42318] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#8E1C13]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Try Again</span>
          </button>
        </div>
      )}

      {/* Hidden file inputs */}
      <input
        ref={uploadInputRef}
        type="file"
        onChange={handleInputChange}
        className="sr-only"
        aria-label="Upload retinal fundus photo file"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleInputChange}
        className="sr-only"
        aria-label="Capture retinal fundus photo with device camera"
      />

      {/* Main 2-column responsive layout */}
      <div className={`grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8 ${screeningResult ? 'lg:items-start' : 'lg:items-stretch'}`}>
        {/* LEFT COLUMN: Input Controls, Image Preview & Quality Check */}
        <section className="flex flex-col space-y-5 lg:col-span-6">
          {!imageDataUrl ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex h-full flex-1 flex-col justify-center rounded-2xl border-2 border-dashed p-6 transition-colors sm:p-8 ${
                isDragging
                  ? 'border-[#0B6E72] bg-[#E6F3F3]'
                  : 'border-[#B9C8CD] bg-white'
              }`}
            >
              <div className="mx-auto flex w-full max-w-lg flex-col items-center text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E6F3F3] text-[#0B6E72]">
                  <ScanEye className="h-8 w-8" aria-hidden="true" />
                </div>
                <h2 className="mt-4 font-display text-xl font-bold text-[#0F242B]">
                  Add a Retinal Fundus Photo
                </h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-[#415B64]">
                  Select any image file from your device, or take a new photo using your camera attachment.
                </p>

                <div className="mt-6 grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => uploadInputRef.current?.click()}
                    className="inline-flex min-h-[56px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#0B6E72] px-4 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-[#085457]"
                  >
                    <Upload className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>Upload Fundus Photo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="inline-flex min-h-[56px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#0B6E72] bg-white px-4 py-3 text-[15px] font-semibold text-[#0B6E72] transition-colors hover:bg-[#E6F3F3]"
                  >
                    <Camera className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>Capture Photo</span>
                  </button>
                </div>

                <p className="mt-4 text-xs text-[#546E77]">
                  Any file type allowed · Files stay strictly on your device
                </p>
              </div>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-[#DCE4E7] bg-white">
              {/* High-contrast dark matte frame preserves full circular retina without glare */}
              <div className="relative flex h-[240px] w-full items-center justify-center bg-[#06090A] sm:h-[340px]">
                <img
                  src={imageDataUrl}
                  alt="Selected retinal fundus photo for screening"
                  className="max-h-full max-w-full object-contain"
                />
              </div>

              <div className="space-y-4 p-5 sm:p-6">
                {/* Quiet unboxed image metadata */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4F6872]">
                  <span className="truncate font-medium text-[#233B43]">
                    {imageFileName ?? 'Selected photo'}
                  </span>
                  {imageQuality && (
                    <span className="shrink-0 font-mono tabular-nums">
                      {imageQuality.metrics.width} × {imageQuality.metrics.height} px
                      {' · '}
                      Brightness {Math.round(imageQuality.metrics.avgBrightness)}/255
                    </span>
                  )}
                </div>

                {/* Lightweight client-side quality check */}
                {imageQuality && (
                  <div
                    role={imageQuality.severity === 'pass' ? 'status' : 'alert'}
                    data-testid="quality-check-banner"
                    className={`rounded-xl border p-3.5 text-sm ${
                      imageQuality.severity === 'pass'
                        ? 'border-[#9AD0B6] bg-[#F1FAF5] text-[#0F5132]'
                        : imageQuality.severity === 'warning'
                          ? 'border-[#E8C56E] bg-[#FFFBEB] text-[#6B3B06]'
                          : 'border-[#E89B91] bg-[#FEF3F2] text-[#7A1D13]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {imageQuality.severity === 'pass' ? (
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#0F7A4D]"
                          aria-hidden="true"
                        />
                      ) : (
                        <AlertTriangle
                          className="mt-0.5 h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold">{imageQuality.summary}</p>
                        {imageQuality.issues.length > 0 && (
                          <ul className="mt-1.5 space-y-1 text-[13px] leading-snug">
                            {imageQuality.issues.map((issue) => (
                              <li key={issue.code}>• {issue.message}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Primary Run Screening CTA + Replace buttons */}
                <div className="space-y-2.5 pt-1">
                  <button
                    type="button"
                    onClick={onRunScreening}
                    disabled={modelStatus !== 'ready' || isAnalyzing}
                    className="inline-flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#0B6E72] px-6 py-3.5 text-base font-bold text-white transition-colors hover:bg-[#085457] disabled:cursor-not-allowed disabled:bg-[#8DA6AB]"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2
                          className="h-5 w-5 animate-spin shrink-0"
                          aria-hidden="true"
                        />
                        <span>Running Screening...</span>
                      </>
                    ) : modelStatus === 'loading' ? (
                      <>
                        <Loader2
                          className="h-5 w-5 animate-spin shrink-0"
                          aria-hidden="true"
                        />
                        <span>Waiting for Model...</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-5 w-5 shrink-0" aria-hidden="true" />
                        <span>
                          {screeningResult ? 'Run Screening Again' : 'Run Screening'}
                        </span>
                      </>
                    )}
                  </button>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => uploadInputRef.current?.click()}
                      className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#CBD6DA] bg-white px-3.5 py-2 text-sm font-semibold text-[#233B43] hover:bg-[#F4F7F8]"
                    >
                      <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Change Photo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#CBD6DA] bg-white px-3.5 py-2 text-sm font-semibold text-[#233B43] hover:bg-[#F4F7F8]"
                    >
                      <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Retake</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {imageError && (
            <div
              role="alert"
              className="rounded-xl border border-[#E89B91] bg-[#FEF3F2] px-4 py-3 text-sm font-medium text-[#7A1D13]"
            >
              {imageError}
            </div>
          )}
        </section>

        {/* RIGHT COLUMN: Screening Results or Clear Step-by-Step Readiness Card */}
        <section className="lg:col-span-6">
          {screeningResult && screenedAtIso ? (
            <ResultsCard
              result={screeningResult}
              modelLabels={modelLabels}
              labelMapping={labelMapping}
              screenedAtIso={screenedAtIso}
              isSaved={isResultSaved}
              onUpdateRole={onUpdateRole}
              onSaveToLog={onSaveToLog}
              onScreenNext={onReset}
              onOpenLog={onOpenLog}
            />
          ) : (
            <div className="rounded-2xl border border-[#DCE4E7] bg-white p-6 sm:p-7">
              <h2 className="font-display text-lg font-bold text-[#0F242B]">
                {imageDataUrl ? 'Ready to Screen' : 'How This Screening Works'}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#415B64]">
                {imageDataUrl
                  ? 'Check the photo warning above, then tap "Run Screening" to get an immediate risk check on this device.'
                  : 'Three simple steps for community health workers in the field:'}
              </p>

              <ol className="mt-5 divide-y divide-[#E7EDF0] text-sm">
                <li className="flex gap-3.5 pb-4">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E6F3F3] font-mono text-xs font-semibold text-[#0B6E72]">
                    1
                  </span>
                  <div>
                    <p className="font-semibold text-[#0F242B]">
                      Upload or take a clear eye photo
                    </p>
                    <p className="mt-0.5 text-[#415B64]">
                      We check image size and center brightness right away so dark or tiny shots are caught early.
                    </p>
                  </div>
                </li>
                <li className="flex gap-3.5 py-4">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E6F3F3] font-mono text-xs font-semibold text-[#0B6E72]">
                    2
                  </span>
                  <div>
                    <p className="font-semibold text-[#0F242B]">
                      Run the on-device screening model
                    </p>
                    <p className="mt-0.5 text-[#415B64]">
                      The photo is analyzed inside your browser and is never uploaded to any server.
                    </p>
                  </div>
                </li>
                <li className="flex gap-3.5 pt-4">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E6F3F3] font-mono text-xs font-semibold text-[#0B6E72]">
                    3
                  </span>
                  <div>
                    <p className="font-semibold text-[#0F242B]">
                      Review triage card and save locally
                    </p>
                    <p className="mt-0.5 text-[#415B64]">
                      Log the result with an optional anonymous Patient ID and export your list as CSV later.
                    </p>
                  </div>
                </li>
              </ol>

              {/* First-time model loading bar inside right column for calm clarity */}
              {modelStatus === 'loading' && (
                <div className="mt-6 rounded-xl border border-[#DCE4E7] bg-[#F4F7F8] p-4">
                  <div className="flex items-center gap-2.5 text-sm font-semibold text-[#0B6E72]">
                    <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
                    <span>Preparing screening model for offline use...</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#4F6872]">
                    The first load downloads the model once to this device. Future visits open faster and work even without internet.
                  </p>
                </div>
              )}

              {/* Subtle generic-label notice before first run */}
              {modelStatus === 'ready' &&
                modelLabels.length > 0 &&
                modelLabels.every((l) => (labelMapping[l] ?? 'unset') === 'unset') && (
                  <div className="mt-6 rounded-xl border border-[#E8C56E] bg-[#FFFBEB] p-4 text-sm text-[#5C3A05]">
                    <p className="font-semibold">
                      Note: Match model class names ({modelLabels.join(', ')})
                    </p>
                    <p className="mt-1 text-[13px] leading-snug text-[#6E480A]">
                      You can assign which label means <strong>Normal / No DR</strong> and which means <strong>DR / Refer</strong> right after running a check, or in the Guide tab.
                    </p>
                  </div>
                )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
