import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DisclaimerBanner } from './components/DisclaimerBanner';
import { GuideView } from './components/GuideView';
import { Header, type AppView } from './components/Header';
import { MobileTabBar } from './components/MobileTabBar';
import { OfflineLogView } from './components/OfflineLogView';
import { ScreeningWorkspace, type ModelStatus } from './components/ScreeningWorkspace';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  loadScreeningModel,
  type LoadedScreeningModel,
} from './services/modelService';
import { analyzeImageElement, loadImageFromDataUrl } from './utils/imageQuality';
import {
  computeTriageResult,
  mergeLabelMapping,
  type ClassRole,
  type ImageQualityReport,
  type LabelMapping,
  type PredictionItem,
  type ScreeningLogEntry,
} from './utils/screeningLogic';
import {
  readSavedLabelMapping,
  readScreeningLog,
  saveLabelMapping,
  saveScreeningLog,
} from './utils/storage';

export default function App() {
  const isOnline = useOnlineStatus();
  const [activeView, setActiveView] = useState<AppView>('screen');

  // Model state
  const loadedModelRef = useRef<LoadedScreeningModel | null>(null);
  const [modelStatus, setModelStatus] = useState<ModelStatus>('loading');
  const [modelError, setModelError] = useState<string | null>(null);
  const [modelSource, setModelSource] = useState<'network' | 'offline-cache' | null>(null);
  const [modelTimestamp, setModelTimestamp] = useState<string | undefined>(undefined);
  const [modelLabels, setModelLabels] = useState<string[]>([]);
  const [labelMapping, setLabelMapping] = useState<LabelMapping>(
    () => readSavedLabelMapping() ?? {}
  );

  // Active screening photo & inference state
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [imageFileName, setImageFileName] = useState<string | null>(null);
  const [imageQuality, setImageQuality] = useState<ImageQualityReport | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [rawPredictions, setRawPredictions] = useState<PredictionItem[] | null>(null);
  const [screenedAtIso, setScreenedAtIso] = useState<string | null>(null);
  const [isResultSaved, setIsResultSaved] = useState(false);

  // Offline log state
  const [logEntries, setLogEntries] = useState<ScreeningLogEntry[]>(() =>
    readScreeningLog()
  );

  const initModel = useCallback(async (forceRefresh = false) => {
    setModelStatus('loading');
    setModelError(null);
    try {
      const loaded = await loadScreeningModel({ forceRefresh });
      if (loadedModelRef.current) {
        try {
          loadedModelRef.current.model.dispose();
        } catch {
          // Ignore dispose errors cleanly
        }
      }
      loadedModelRef.current = loaded;
      setModelLabels(loaded.labels);
      setModelSource(loaded.source);
      setModelTimestamp(loaded.metadata.timeStamp);
      setLabelMapping((prev) => mergeLabelMapping(loaded.labels, prev));
      setModelStatus('ready');
    } catch (err) {
      setModelStatus('error');
      setModelError(
        err instanceof Error
          ? err.message
          : 'Unable to initialize the screening model.'
      );
    }
  }, []);

  useEffect(() => {
    void initModel(false);
    return () => {
      if (loadedModelRef.current) {
        try {
          loadedModelRef.current.model.dispose();
        } catch {
          // Ignore cleanup errors
        }
        loadedModelRef.current = null;
      }
    };
  }, [initModel]);

  const screeningResult = useMemo(() => {
    if (!rawPredictions || rawPredictions.length === 0) return null;
    return computeTriageResult(rawPredictions, labelMapping);
  }, [rawPredictions, labelMapping]);

  const handleUpdateRole = useCallback((label: string, role: ClassRole) => {
    setLabelMapping((prev) => {
      const next: LabelMapping = { ...prev, [label]: role };
      saveLabelMapping(next);
      return next;
    });
  }, []);

  const handleFileSelected = useCallback((file: File) => {
    setImageError(null);

    const reader = new FileReader();
    reader.onerror = () => {
      setImageError('Could not read the selected file. Please try again.');
    };
    reader.onload = async () => {
      const resultUrl = typeof reader.result === 'string' ? reader.result : null;
      if (!resultUrl) {
        setImageError('Could not load the selected file.');
        return;
      }
      try {
        const imgEl = await loadImageFromDataUrl(resultUrl);
        const qualityReport = analyzeImageElement(imgEl);
        setImageDataUrl(resultUrl);
        setImageFileName(file.name);
        setImageQuality(qualityReport);
        setRawPredictions(null);
        setScreenedAtIso(null);
        setIsResultSaved(false);
      } catch {
        const fileSizeKb = Math.max(1, Math.round(file.size / 1024));
        const typeLabel = file.type || 'unknown format';
        setImageDataUrl(null);
        setImageFileName(file.name);
        setImageQuality(null);
        setRawPredictions(null);
        setScreenedAtIso(null);
        setIsResultSaved(false);
        setImageError(
          `Uploaded "${file.name}" (${typeLabel}, ${fileSizeKb} KB), but this browser cannot display it as an image for screening. Please choose a browser-readable image file (such as JPG, PNG, WebP, GIF, BMP, or SVG).`
        );
      }
    };
    reader.readAsDataURL(file);
  }, []);

  const handleRunScreening = useCallback(async () => {
    const activeModel = loadedModelRef.current;
    if (!activeModel || !imageDataUrl) return;

    setImageError(null);
    setIsAnalyzing(true);
    try {
      const imgEl = await loadImageFromDataUrl(imageDataUrl);
      const predictions = await activeModel.model.predict(imgEl, false);
      setRawPredictions(
        predictions.map((p) => ({
          className: p.className,
          probability: p.probability,
        }))
      );
      setScreenedAtIso(new Date().toISOString());
      setIsResultSaved(false);
    } catch {
      setImageError(
        'Screening could not finish for this file. Please try retaking or selecting another readable image file.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  }, [imageDataUrl]);

  const handleSaveToLog = useCallback(
    (patientId: string, notes: string) => {
      if (!screeningResult || !screenedAtIso) return;
      const newEntry: ScreeningLogEntry = {
        id:
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `entry-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        timestampIso: screenedAtIso,
        patientId,
        triageLevel: screeningResult.level,
        topClass: screeningResult.topClass,
        confidence: screeningResult.topProbability,
        predictions: screeningResult.sortedPredictions,
        imageCheck: imageQuality?.severity ?? 'pass',
        notes,
      };
      setLogEntries((prev) => {
        const next = [newEntry, ...prev];
        saveScreeningLog(next);
        return next;
      });
      setIsResultSaved(true);
    },
    [screeningResult, screenedAtIso, imageQuality]
  );

  const handleDeleteLogEntry = useCallback((id: string) => {
    setLogEntries((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveScreeningLog(next);
      return next;
    });
  }, []);

  const handleClearLog = useCallback(() => {
    setLogEntries([]);
    saveScreeningLog([]);
  }, []);

  const handleReset = useCallback(() => {
    setImageDataUrl(null);
    setImageFileName(null);
    setImageQuality(null);
    setImageError(null);
    setRawPredictions(null);
    setScreenedAtIso(null);
    setIsResultSaved(false);
    setActiveView('screen');
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F7F8] text-[#0F242B]">
      <Header
        activeView={activeView}
        logCount={logEntries.length}
        isOnline={isOnline}
        onSelectView={setActiveView}
      />

      <DisclaimerBanner />

      <main className="flex-1 pb-20 md:pb-10">
        {activeView === 'screen' && (
          <ScreeningWorkspace
            modelStatus={modelStatus}
            modelError={modelError}
            modelSource={modelSource}
            modelLabels={modelLabels}
            labelMapping={labelMapping}
            onRetryLoadModel={() => void initModel(false)}
            onUpdateRole={handleUpdateRole}
            imageDataUrl={imageDataUrl}
            imageFileName={imageFileName}
            imageQuality={imageQuality}
            imageError={imageError}
            isAnalyzing={isAnalyzing}
            screeningResult={screeningResult}
            screenedAtIso={screenedAtIso}
            isResultSaved={isResultSaved}
            onFileSelected={handleFileSelected}
            onRunScreening={() => void handleRunScreening()}
            onSaveToLog={handleSaveToLog}
            onReset={handleReset}
            onOpenLog={() => setActiveView('log')}
          />
        )}

        {activeView === 'log' && (
          <OfflineLogView
            entries={logEntries}
            onDeleteEntry={handleDeleteLogEntry}
            onClearAll={handleClearLog}
            onGoToScreen={() => setActiveView('screen')}
          />
        )}

        {activeView === 'guide' && (
          <GuideView
            modelStatus={modelStatus}
            modelSource={modelSource}
            modelTimestamp={modelTimestamp}
            modelLabels={modelLabels}
            labelMapping={labelMapping}
            onRefreshModel={() => void initModel(true)}
            onUpdateRole={handleUpdateRole}
          />
        )}
      </main>

      <footer className="hidden border-t border-[#DCE4E7] bg-white px-6 py-4 text-xs text-[#546E77] md:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <p>RetinaScreen · Screening prototype for offline community use.</p>
          <p>Images stay on this device and are never transmitted.</p>
        </div>
      </footer>

      <MobileTabBar
        activeView={activeView}
        logCount={logEntries.length}
        onSelectView={setActiveView}
      />
    </div>
  );
}
