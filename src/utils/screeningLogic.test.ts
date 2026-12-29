import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDefaultLabelMapping,
  computeTriageResult,
  evaluateImageMetrics,
  filterLogEntries,
  formatConfidencePercent,
  generateLogCsv,
  hasUnmappedLabels,
  inferClassRole,
  mergeLabelMapping,
  sanitizeCsvCell,
  type ScreeningLogEntry,
} from './screeningLogic';

test('inferClassRole detects normal and DR keywords accurately', () => {
  assert.equal(inferClassRole('No DR'), 'normal');
  assert.equal(inferClassRole('No Diabetic Retinopathy'), 'normal');
  assert.equal(inferClassRole('Normal'), 'normal');
  assert.equal(inferClassRole('Healthy Retina'), 'normal');
  assert.equal(inferClassRole('Diabetic Retinopathy'), 'refer');
  assert.equal(inferClassRole('Refer'), 'refer');
  assert.equal(inferClassRole('Mild NPDR'), 'refer');
  assert.equal(inferClassRole('Moderate DR'), 'refer');
  assert.equal(inferClassRole('Severe'), 'refer');
  assert.equal(inferClassRole('Class 1'), 'unset');
  assert.equal(inferClassRole('Class 2'), 'unset');
});

test('mergeLabelMapping respects user-assigned roles for generic labels', () => {
  const labels = ['Class 1', 'Class 2'];
  const defaults = buildDefaultLabelMapping(labels);
  assert.equal(hasUnmappedLabels(labels, defaults), true);

  const merged = mergeLabelMapping(labels, {
    'Class 1': 'normal',
    'Class 2': 'refer',
  });
  assert.equal(merged['Class 1'], 'normal');
  assert.equal(merged['Class 2'], 'refer');
  assert.equal(hasUnmappedLabels(labels, merged), false);
});

test('computeTriageResult sorts predictions and builds exact triage card states', () => {
  const preds = [
    { className: 'Class 1', probability: 0.22 },
    { className: 'Class 2', probability: 0.78 },
  ];

  const unmapped = computeTriageResult(preds, { 'Class 1': 'unset', 'Class 2': 'unset' });
  assert.equal(unmapped.level, 'unmapped');
  assert.equal(unmapped.topClass, 'Class 2');
  assert.equal(unmapped.sortedPredictions[0].className, 'Class 2');

  const highRisk = computeTriageResult(preds, { 'Class 1': 'normal', 'Class 2': 'refer' });
  assert.equal(highRisk.level, 'refer');
  assert.equal(highRisk.headline, 'High Risk — Refer to Ophthalmologist');

  const lowRisk = computeTriageResult(
    [
      { className: 'No DR', probability: 0.91 },
      { className: 'DR', probability: 0.09 },
    ],
    buildDefaultLabelMapping(['No DR', 'DR'])
  );
  assert.equal(lowRisk.level, 'normal');
  assert.equal(lowRisk.headline, 'Low Risk / No Signs Detected');
});

test('evaluateImageMetrics catches tiny, dark, bright, and cropped images', () => {
  const pass = evaluateImageMetrics({
    width: 1024,
    height: 1024,
    avgBrightness: 112,
    darkPixelRatio: 0.05,
    brightPixelRatio: 0.02,
  });
  assert.equal(pass.severity, 'pass');
  assert.equal(pass.issues.length, 0);

  const tiny = evaluateImageMetrics({
    width: 160,
    height: 160,
    avgBrightness: 100,
    darkPixelRatio: 0.1,
    brightPixelRatio: 0.0,
  });
  assert.equal(tiny.severity, 'error');
  assert.equal(tiny.issues[0].code, 'too_small');

  const dark = evaluateImageMetrics({
    width: 800,
    height: 800,
    avgBrightness: 18,
    darkPixelRatio: 0.94,
    brightPixelRatio: 0.0,
  });
  assert.equal(dark.severity, 'warning');
  assert.ok(dark.issues.some((i) => i.code === 'too_dark'));

  const bright = evaluateImageMetrics({
    width: 800,
    height: 800,
    avgBrightness: 235,
    darkPixelRatio: 0.0,
    brightPixelRatio: 0.7,
  });
  assert.equal(bright.severity, 'warning');
  assert.ok(bright.issues.some((i) => i.code === 'too_bright'));

  const cropped = evaluateImageMetrics({
    width: 1000,
    height: 300,
    avgBrightness: 110,
    darkPixelRatio: 0.05,
    brightPixelRatio: 0.01,
  });
  assert.equal(cropped.severity, 'warning');
  assert.ok(cropped.issues.some((i) => i.code === 'extreme_crop'));
});

test('formatConfidencePercent clamps out-of-range values', () => {
  assert.equal(formatConfidencePercent(0.8456), '84.6%');
  assert.equal(formatConfidencePercent(-0.2), '0.0%');
  assert.equal(formatConfidencePercent(1.5), '100.0%');
  assert.equal(formatConfidencePercent(Number.NaN), '0.0%');
});

test('sanitizeCsvCell prevents formula injection and quotes commas cleanly', () => {
  assert.equal(sanitizeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(sanitizeCsvCell('+cmd'), "'+cmd");
  assert.equal(sanitizeCsvCell('Patient, "A"'), '"Patient, ""A"""');
  assert.equal(sanitizeCsvCell('PT-104'), 'PT-104');
});

test('generateLogCsv and filterLogEntries handle log entries cleanly', () => {
  const entries: ScreeningLogEntry[] = [
    {
      id: '1',
      timestampIso: '2026-12-29T05:00:00.000Z',
      patientId: 'PT-101',
      triageLevel: 'refer',
      topClass: 'Class 2',
      confidence: 0.873,
      predictions: [
        { className: 'Class 2', probability: 0.873 },
        { className: 'Class 1', probability: 0.127 },
      ],
      imageCheck: 'pass',
      notes: 'Clinic morning outreach',
    },
    {
      id: '2',
      timestampIso: '2026-12-29T06:00:00.000Z',
      patientId: '',
      triageLevel: 'normal',
      topClass: 'Class 1',
      confidence: 0.942,
      predictions: [
        { className: 'Class 1', probability: 0.942 },
        { className: 'Class 2', probability: 0.058 },
      ],
      imageCheck: 'warning',
      notes: 'Slightly dim border',
    },
  ];

  const csv = generateLogCsv(entries);
  assert.ok(csv.includes('Patient ID'));
  assert.ok(csv.includes('PT-101'));
  assert.ok(csv.includes('Anonymous'));
  assert.ok(csv.includes('87.3'));
  assert.ok(csv.includes('High Risk - Refer to Ophthalmologist'));

  assert.equal(filterLogEntries(entries, 'refer', '').length, 1);
  assert.equal(filterLogEntries(entries, 'all', 'pt-101').length, 1);
  assert.equal(filterLogEntries(entries, 'all', 'dim border').length, 1);
  assert.equal(filterLogEntries(entries, 'normal', 'pt-101').length, 0);
});
