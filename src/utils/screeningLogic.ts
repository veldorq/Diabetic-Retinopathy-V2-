export interface PredictionItem {
  className: string;
  probability: number;
}

export type ClassRole = 'normal' | 'refer' | 'unset';
export type TriageLevel = 'normal' | 'refer' | 'unmapped';

export type LabelMapping = Record<string, ClassRole>;

export interface TriageResult {
  level: TriageLevel;
  topClass: string;
  topProbability: number;
  sortedPredictions: PredictionItem[];
  headline: string;
  subtext: string;
  nextSteps: string[];
}

export type ImageQualitySeverity = 'pass' | 'warning' | 'error';

export interface ImageQualityIssue {
  code: 'too_small' | 'low_resolution' | 'too_dark' | 'too_bright' | 'extreme_crop';
  severity: 'warning' | 'error';
  message: string;
}

export interface ImageQualityMetrics {
  width: number;
  height: number;
  avgBrightness: number; // 0-255 sampled over the central region
  darkPixelRatio: number; // 0-1 fraction of pixels below darkness threshold
  brightPixelRatio: number; // 0-1 fraction of pixels near blowout white
}

export interface ImageQualityReport {
  severity: ImageQualitySeverity;
  summary: string;
  issues: ImageQualityIssue[];
  metrics: ImageQualityMetrics;
}

export interface ScreeningLogEntry {
  id: string;
  timestampIso: string;
  patientId: string;
  triageLevel: TriageLevel;
  topClass: string;
  confidence: number; // 0-1
  predictions: PredictionItem[];
  imageCheck: ImageQualitySeverity;
  notes: string;
}

const NORMAL_PATTERNS = [
  /\bno[\s_-]*dr\b/i,
  /\bno[\s_-]*diabetic/i,
  /\bno[\s_-]*signs?\b/i,
  /\bnon[\s_-]*dr\b/i,
  /\bnormal\b/i,
  /\bhealthy\b/i,
  /\bnegative\b/i,
  /\bclear\b/i,
  /\bgrade[\s_-]*0\b/i,
  /\bstage[\s_-]*0\b/i,
  /\bnone\b/i,
  /\blow[\s_-]*risk\b/i,
];

const REFER_PATTERNS = [
  /\brefer\b/i,
  /\bretinopathy\b/i,
  /\bdiabetic\b/i,
  /\bnpdr\b/i,
  /\bpdr\b/i,
  /\bproliferative\b/i,
  /\bmoderate\b/i,
  /\bsevere\b/i,
  /\bmild\b/i,
  /\bpositive\b/i,
  /\babnormal\b/i,
  /\bdetected\b/i,
  /\bhigh[\s_-]*risk\b/i,
  /\bgrade[\s_-]*[1-4]\b/i,
  /\bstage[\s_-]*[1-4]\b/i,
  /\bdr\b/i,
];

export function inferClassRole(label: string): ClassRole {
  const trimmed = label.trim();
  if (!trimmed) return 'unset';

  // Check normal phrases first so "No DR" or "No Diabetic Retinopathy" is not captured by DR patterns
  for (const pattern of NORMAL_PATTERNS) {
    if (pattern.test(trimmed)) return 'normal';
  }
  for (const pattern of REFER_PATTERNS) {
    if (pattern.test(trimmed)) return 'refer';
  }
  return 'unset';
}

export function buildDefaultLabelMapping(labels: string[]): LabelMapping {
  const mapping: LabelMapping = {};
  for (const label of labels) {
    mapping[label] = inferClassRole(label);
  }
  return mapping;
}

export function mergeLabelMapping(
  labels: string[],
  saved: LabelMapping | null
): LabelMapping {
  const merged: LabelMapping = {};
  for (const label of labels) {
    const savedRole = saved?.[label];
    if (savedRole === 'normal' || savedRole === 'refer') {
      merged[label] = savedRole;
    } else {
      merged[label] = inferClassRole(label);
    }
  }
  return merged;
}

export function hasUnmappedLabels(labels: string[], mapping: LabelMapping): boolean {
  if (labels.length === 0) return false;
  return labels.some((label) => {
    const role = mapping[label];
    return role !== 'normal' && role !== 'refer';
  });
}

export function formatConfidencePercent(probability: number): string {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(probability) ? probability : 0));
  return `${(clamped * 100).toFixed(1)}%`;
}

export function computeTriageResult(
  predictions: PredictionItem[],
  mapping: LabelMapping
): TriageResult {
  const sortedPredictions = [...predictions].sort(
    (a, b) => b.probability - a.probability
  );
  const top = sortedPredictions[0] ?? { className: 'Unknown', probability: 0 };
  const role: ClassRole = mapping[top.className] ?? inferClassRole(top.className);

  if (role === 'normal') {
    return {
      level: 'normal',
      topClass: top.className,
      topProbability: top.probability,
      sortedPredictions,
      headline: 'Low Risk / No Signs Detected',
      subtext:
        'The screening model did not find clear signs of diabetic retinopathy in this photo.',
      nextSteps: [
        'Record this screening in the offline log for follow-up tracking.',
        'Remind the patient to return for regular yearly eye checks.',
        'Refer to an eye doctor immediately if the patient notices blurred vision, dark spots, or sudden vision changes.',
      ],
    };
  }

  if (role === 'refer') {
    return {
      level: 'refer',
      topClass: top.className,
      topProbability: top.probability,
      sortedPredictions,
      headline: 'High Risk — Refer to Ophthalmologist',
      subtext:
        'The screening model flagged possible signs that need a full check by a qualified eye doctor.',
      nextSteps: [
        'Save this result with an anonymous Patient ID so the referral can be followed up.',
        'Advise the patient clearly that this is a screening check, not a final diagnosis.',
        'Arrange a referral visit with an ophthalmologist or district eye clinic as soon as practical.',
      ],
    };
  }

  return {
    level: 'unmapped',
    topClass: top.className,
    topProbability: top.probability,
    sortedPredictions,
    headline: `Model Output: ${top.className}`,
    subtext:
      'Your model uses a generic class name. Assign which class means "Normal / No DR" and which means "Refer" below to display color-coded risk guidance.',
    nextSteps: [
      'Open "Match Model Labels" below and select what each model class represents.',
      'Re-check the photo quality before making any referral decision.',
      'If unsure, advise the patient to see a qualified ophthalmologist.',
    ],
  };
}

export function evaluateImageMetrics(metrics: ImageQualityMetrics): ImageQualityReport {
  const issues: ImageQualityIssue[] = [];
  const minDim = Math.min(metrics.width, metrics.height);
  const maxDim = Math.max(metrics.width, metrics.height);
  const aspectRatio = minDim > 0 ? maxDim / minDim : 0;

  if (minDim < 224) {
    issues.push({
      code: 'too_small',
      severity: 'error',
      message: `Image is very small (${metrics.width}×${metrics.height} px). Photos smaller than 224×224 px may lose important eye details.`,
    });
  } else if (minDim < 360) {
    issues.push({
      code: 'low_resolution',
      severity: 'warning',
      message: `Image resolution is modest (${metrics.width}×${metrics.height} px). A clearer photo helps produce a more reliable check.`,
    });
  }

  if (metrics.avgBrightness < 32 || metrics.darkPixelRatio > 0.88) {
    issues.push({
      code: 'too_dark',
      severity: 'warning',
      message:
        'Center of the photo looks very dark. Check lens alignment, move out of shadow, or retry with proper illumination.',
    });
  } else if (metrics.avgBrightness > 218 || metrics.brightPixelRatio > 0.55) {
    issues.push({
      code: 'too_bright',
      severity: 'warning',
      message:
        'Center of the photo looks too bright or washed out. Reduce glare or flash reflection and retake if possible.',
    });
  }

  if (aspectRatio > 2.4) {
    issues.push({
      code: 'extreme_crop',
      severity: 'warning',
      message:
        'Image shape is very narrow or stretched. Capture the full circular view of the back of the eye.',
    });
  }

  const hasError = issues.some((issue) => issue.severity === 'error');
  const hasWarning = issues.some((issue) => issue.severity === 'warning');

  if (hasError) {
    return {
      severity: 'error',
      summary: 'Photo may be unreadable — consider retaking before screening.',
      issues,
      metrics,
    };
  }
  if (hasWarning) {
    return {
      severity: 'warning',
      summary: 'Photo quality warning — review details below before relying on result.',
      issues,
      metrics,
    };
  }

  return {
    severity: 'pass',
    summary: 'Basic photo check passed (size and brightness look readable).',
    issues: [],
    metrics,
  };
}

export function sanitizeCsvCell(value: string): string {
  const str = String(value ?? '');
  const trimmedStart = str.replace(/^[\t\r\n ]+/, '');
  const needsFormulaGuard = /^[=+\-@\t\r]/.test(trimmedStart);
  const safe = needsFormulaGuard ? `'${str}` : str;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function formatTriageLabel(level: TriageLevel): string {
  if (level === 'normal') return 'Low Risk / No Signs Detected';
  if (level === 'refer') return 'High Risk - Refer to Ophthalmologist';
  return 'Unmapped Label - Verify';
}

export function generateLogCsv(entries: ScreeningLogEntry[]): string {
  const headers = [
    'Timestamp (ISO)',
    'Date / Time (Local)',
    'Patient ID',
    'Triage Status',
    'Top Model Class',
    'Confidence (%)',
    'All Class Scores',
    'Photo Check',
    'Notes',
  ];

  const rows = entries.map((entry) => {
    const localDate = formatDateTime(entry.timestampIso);
    const allScores = entry.predictions
      .map((p) => `${p.className}: ${formatConfidencePercent(p.probability)}`)
      .join(' | ');
    const confidenceValue = `${(Math.max(0, Math.min(1, entry.confidence)) * 100).toFixed(1)}`;
    const patientDisplay = entry.patientId.trim() || 'Anonymous';
    return [
      entry.timestampIso,
      localDate,
      patientDisplay,
      formatTriageLabel(entry.triageLevel),
      entry.topClass,
      confidenceValue,
      allScores,
      entry.imageCheck,
      entry.notes,
    ]
      .map(sanitizeCsvCell)
      .join(',');
  });

  return [headers.map(sanitizeCsvCell).join(','), ...rows].join('\r\n');
}

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function filterLogEntries(
  entries: ScreeningLogEntry[],
  riskFilter: 'all' | TriageLevel,
  searchQuery: string
): ScreeningLogEntry[] {
  const query = searchQuery.trim().toLowerCase();
  return entries.filter((entry) => {
    if (riskFilter !== 'all' && entry.triageLevel !== riskFilter) {
      return false;
    }
    if (!query) return true;
    const haystack = [
      entry.patientId || 'anonymous',
      entry.topClass,
      entry.notes,
      formatTriageLabel(entry.triageLevel),
      formatDateTime(entry.timestampIso),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(query);
  });
}
