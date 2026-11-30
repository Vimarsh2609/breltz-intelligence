import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  buildAutoFieldMap,
  buildSampleImportRows,
  CANONICAL_ENTITY_SPECS,
  detectColumnProfiles,
  generateSampleXlsxBuffer,
  getCanonicalEntitySpec,
  parseCsvContent,
  parseXlsxBuffer,
  rowsToCsvString,
  validateImportDataset,
  type AnalyticsBundle,
  type CanonicalImportEntityId,
  type ConnectorId,
  type FieldMappingRule,
  type GovernanceRole,
  type ImportMode,
  type IndexedDataset,
  type ParsedImportFile,
  type SourceConnectorRecord,
  type StagingBatch,
  type StagingBatchStage,
} from '../../analytics';
import { Button } from '../ui/Button';

interface ImportIngestionStudioPanelProps {
  connectors: SourceConnectorRecord[];
  initialSourceId: ConnectorId;
  mappingRules: FieldMappingRule[];
  indexed: IndexedDataset;
  bundle: AnalyticsBundle;
  stagingBatches: StagingBatch[];
  activeRole: GovernanceRole;
  canUploadFiles: boolean;
  canApproveImports: boolean;
  onStageBatch: (params: {
    sourceName: string;
    fileName: string;
    fileFormat: 'csv' | 'xlsx';
    validation: ReturnType<typeof validateImportDataset>;
  }) => StagingBatch;
  onApproveBatch: (batchId: string, approvalNote: string) => void;
  onRejectBatch: (batchId: string, reason: string) => void;
}

const STAGING_STAGES_ORDER: StagingBatchStage[] = [
  'Uploaded',
  'Parsed',
  'Mapped',
  'Validated',
  'Awaiting Approval',
  'Approved',
  'Imported',
];

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function ImportIngestionStudioPanel({
  connectors,
  initialSourceId,
  mappingRules,
  indexed,
  bundle,
  stagingBatches,
  activeRole,
  canUploadFiles,
  canApproveImports,
  onStageBatch,
  onApproveBatch,
  onRejectBatch,
}: ImportIngestionStudioPanelProps) {
  const [sourceId, setSourceId] = useState<ConnectorId>(initialSourceId);
  const [entityId, setEntityId] = useState<CanonicalImportEntityId>('supportTickets');
  const [importMode, setImportMode] = useState<ImportMode>('append');
  const [parsedFile, setParsedFile] = useState<ParsedImportFile | null>(null);
  const [rawXlsxBuffer, setRawXlsxBuffer] = useState<Uint8Array | null>(null);
  const [fieldMap, setFieldMap] = useState<Record<string, string>>({});
  const [overwriteConfirmed, setOverwriteConfirmed] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [lastStagedBatchId, setLastStagedBatchId] = useState<string | null>(null);
  const [approvalNotes, setApprovalNotes] = useState<Record<string, string>>({});
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});

  const selectedSource = connectors.find((c) => c.connectorId === sourceId) ?? connectors[0];
  const entitySpec = useMemo(() => getCanonicalEntitySpec(entityId), [entityId]);

  const existingStagedPks = useMemo(() => {
    const pks = new Set<string>();
    for (const batch of stagingBatches) {
      if (batch.entityId === entityId && batch.stage !== 'Rejected') {
        for (const row of batch.validation.acceptedRows) {
          if (row.primaryKeyValue) pks.add(row.primaryKeyValue);
        }
      }
    }
    return pks;
  }, [stagingBatches, entityId]);

  const columnProfiles = useMemo(
    () => (parsedFile ? detectColumnProfiles(parsedFile.headers, parsedFile.rows) : []),
    [parsedFile]
  );

  const validation = useMemo(() => {
    if (!parsedFile) return null;
    return validateImportDataset({
      sourceId,
      entityId,
      rows: parsedFile.rows,
      fieldMap,
      importMode,
      indexed,
      bundle,
      existingStagedPrimaryKeys: existingStagedPks,
      overwriteConfirmed,
    });
  }, [parsedFile, sourceId, entityId, fieldMap, importMode, indexed, bundle, existingStagedPks, overwriteConfirmed]);

  const loadParsedData = (parsed: ParsedImportFile, nextEntityId = entityId, nextSourceId = sourceId) => {
    setParsedFile(parsed);
    setParseError(null);
    setOverwriteConfirmed(false);
    setLastStagedBatchId(null);
    setFieldMap(buildAutoFieldMap(parsed.headers, nextEntityId, nextSourceId, mappingRules));
  };

  const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB client-side prototype safeguard

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!canUploadFiles) {
      setParseError(`Role "${activeRole}" does not have permission to upload files.`);
      event.target.value = '';
      return;
    }
    const lower = file.name.toLowerCase();
    const isExcel = lower.endsWith('.xlsx') || lower.endsWith('.xls');
    const isCsv = lower.endsWith('.csv');
    if (!isExcel && !isCsv) {
      setParseError('Unsupported file type. Please upload a .csv, .xlsx, or .xls file.');
      event.target.value = '';
      return;
    }
    if (file.size === 0) {
      setParseError('Uploaded file is empty (0 bytes).');
      event.target.value = '';
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setParseError('File exceeds the 10 MB browser prototype import limit. Please split the batch and retry.');
      event.target.value = '';
      return;
    }
    try {
      if (isExcel) {
        const buf = new Uint8Array(await file.arrayBuffer());
        setRawXlsxBuffer(buf);
        const parsed = parseXlsxBuffer(buf, file.name);
        loadParsedData(parsed);
      } else {
        setRawXlsxBuffer(null);
        const text = await file.text();
        const parsed = parseCsvContent(text, file.name);
        loadParsedData(parsed);
      }
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Unable to parse uploaded file.');
    }
    event.target.value = '';
  };

  const handleLoadSampleCsv = () => {
    const sample = buildSampleImportRows(entityId, indexed);
    const csv = rowsToCsvString(sample.rows);
    setRawXlsxBuffer(null);
    const parsed = parseCsvContent(csv, sample.fileName);
    loadParsedData(parsed);
  };

  const handleLoadSampleXlsx = () => {
    const sample = buildSampleImportRows(entityId, indexed);
    const xlsxBuf = generateSampleXlsxBuffer(sample.rows, entitySpec.label.replace(/\s+/g, ''));
    setRawXlsxBuffer(xlsxBuf);
    const parsed = parseXlsxBuffer(xlsxBuf, sample.fileName.replace(/\.csv$/, '.xlsx'));
    loadParsedData(parsed);
  };

  const handleDownloadXlsxTemplate = () => {
    const sample = buildSampleImportRows(entityId, indexed);
    const xlsxBuf = generateSampleXlsxBuffer(sample.rows, entitySpec.label.replace(/\s+/g, ''));
    const blob = new Blob([xlsxBuf.slice().buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    downloadBlob(blob, `breltz_${entityId}_template.xlsx`);
  };

  const handleDownloadCsvTemplate = () => {
    const sample = buildSampleImportRows(entityId, indexed);
    const csv = rowsToCsvString(sample.rows);
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `breltz_${entityId}_template.csv`);
  };

  const handleSheetChange = (sheetName: string) => {
    if (!rawXlsxBuffer || !parsedFile) return;
    const parsed = parseXlsxBuffer(rawXlsxBuffer, parsedFile.fileName, sheetName);
    loadParsedData(parsed);
  };

  const handleConfirmStage = () => {
    if (!parsedFile || !validation || !validation.canStageForApproval || !canUploadFiles) return;
    const batch = onStageBatch({
      sourceName: selectedSource.sourceName,
      fileName: parsedFile.fileName,
      fileFormat: parsedFile.fileFormat,
      validation,
    });
    setOverwriteConfirmed(false);
    setLastStagedBatchId(batch.batchId);
  };

  const completedStepNum = !parsedFile
    ? 1
    : lastStagedBatchId
      ? 10
      : validation && validation.canStageForApproval
        ? 8
        : 6;

  return (
    <div className="space-y-6">
      {/* Staging Isolation Guardrail */}
      <div className="rounded-lg border border-[#2DD4BF]/30 bg-[#111B2E] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-[#E2E8F0]">
          <span className="font-semibold text-[#2DD4BF]">Controlled Staging Environment:</span>{' '}
          Uploaded CSV/XLSX files never mutate the v2.1.0 synthetic seed (
          <span className="font-mono text-[#5EEAD4]">BRELTZ-SYNTH-2026-V1</span>) or active{' '}
          <span className="font-mono">AnalyticsBundle</span>. Every batch must pass schema, PK, FK,
          and before/after metric-impact review before explicit approval.
        </div>
        <div className="font-mono text-[11px] text-[#8DA0BC]">
          10-Step Workflow · Progress: Step {completedStepNum}/10
        </div>
      </div>

      {/* Step 1 & Step 2: Source, Canonical Entity & File Upload */}
      <section className="rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#F1F5F9]">
              Steps 1–2. Select Source System, Canonical Entity & Upload CSV / XLSX
            </h2>
            <p className="text-xs text-[#8DA0BC]">
              Supports all 14 canonical entities with real RFC-4180 CSV and binary SheetJS XLSX
              parsing.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Download className="h-3.5 w-3.5" />}
              onClick={handleDownloadCsvTemplate}
            >
              CSV Template
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<FileSpreadsheet className="h-3.5 w-3.5" />}
              onClick={handleDownloadXlsxTemplate}
            >
              XLSX Template
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <label className="space-y-1">
            <span className="text-[11px] font-medium text-[#A8B6CC]">Step 1a. Source System</span>
            <select
              aria-label="Select source system for import"
              value={sourceId}
              onChange={(e) => {
                const next = e.target.value as ConnectorId;
                setSourceId(next);
                if (parsedFile) {
                  setFieldMap(buildAutoFieldMap(parsedFile.headers, entityId, next, mappingRules));
                }
              }}
              className="w-full h-9 rounded border border-[#94B3DB]/22 bg-[#17243A] px-2.5 text-xs text-[#F1F5F9]"
            >
              {connectors.map((c) => (
                <option key={c.connectorId} value={c.connectorId}>
                  {c.sourceName} ({c.integrationType})
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-[11px] font-medium text-[#A8B6CC]">
              Step 1b. Canonical Entity (14 Supported)
            </span>
            <select
              aria-label="Select target canonical entity"
              value={entityId}
              onChange={(e) => {
                const next = e.target.value as CanonicalImportEntityId;
                setEntityId(next);
                setParsedFile(null);
                setLastStagedBatchId(null);
                setOverwriteConfirmed(false);
              }}
              className="w-full h-9 rounded border border-[#94B3DB]/22 bg-[#17243A] px-2.5 text-xs text-[#F1F5F9]"
            >
              {CANONICAL_ENTITY_SPECS.map((spec) => (
                <option key={spec.id} value={spec.id}>
                  {spec.label} (PK: {spec.primaryKey})
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-[11px] font-medium text-[#A8B6CC]">Import Mode</span>
            <select
              aria-label="Select import mode"
              value={importMode}
              onChange={(e) => {
                setImportMode(e.target.value as ImportMode);
                setOverwriteConfirmed(false);
              }}
              className="w-full h-9 rounded border border-[#94B3DB]/22 bg-[#17243A] px-2.5 text-xs text-[#F1F5F9]"
            >
              <option value="append">Append new records (blocks duplicates)</option>
              <option value="update">Update matched records (requires confirmation)</option>
              <option value="upsert">Upsert by documented primary key</option>
              <option value="preview-only">Preview only (read-only validation)</option>
            </select>
          </label>
        </div>

        {/* Upload Bar */}
        <div className="rounded border border-dashed border-[#94B3DB]/30 bg-[#0D1627] p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="text-xs font-medium text-[#F1F5F9]">
              Step 2. Upload CSV / XLSX File or Load Realistic Mixed-Edge-Case Sample
            </div>
            <p className="text-[11px] text-[#8DA0BC]">
              Sample datasets include valid records plus realistic duplicate PKs, missing Order IDs,
              unmatched FKs, and malformed dates/currency so validation is immediately testable.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <label
              className={`inline-flex items-center gap-1.5 rounded border border-[#2DD4BF]/50 bg-[#12B8A6]/15 px-3 py-1.5 text-xs font-medium text-[#5EEAD4] hover:bg-[#12B8A6]/25 transition-colors ${
                canUploadFiles ? 'cursor-pointer' : 'opacity-50 pointer-events-none'
              }`}
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Upload CSV / XLSX</span>
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                disabled={!canUploadFiles}
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>
            <Button
              variant="secondary"
              size="sm"
              disabled={!canUploadFiles}
              onClick={handleLoadSampleCsv}
            >
              Load Sample CSV
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={!canUploadFiles}
              onClick={handleLoadSampleXlsx}
            >
              Load Sample XLSX
            </Button>
          </div>
        </div>

        {!canUploadFiles && (
          <div className="text-xs text-[#FCA5A5] flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Current simulated role “{activeRole}” does not have “Upload files” permission. Switch
              to Data Administrator, Operations, Growth & Marketing, or Customer Experience.
            </span>
          </div>
        )}

        {parseError && (
          <div role="alert" className="rounded border border-[#F87171]/40 bg-[#F87171]/10 p-3 text-xs text-[#FCA5A5]">
            {parseError}
          </div>
        )}
      </section>

      {/* Steps 3–9: Parsed File Preview, Type Detection, Mapping, Validation & Staging Confirmation */}
      {parsedFile && validation && (
        <div className="space-y-5">
          {/* Step 3 & Step 4: Raw Preview + Detected Column Profiles */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <section className="xl:col-span-7 rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] p-4 space-y-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
                    Step 3. Raw File Preview — {parsedFile.fileName}
                  </h3>
                  <div className="text-[11px] text-[#8DA0BC]">
                    Format: {parsedFile.fileFormat.toUpperCase()} · {parsedFile.rowCount} data rows ·{' '}
                    {parsedFile.headers.length} columns
                  </div>
                </div>
                {parsedFile.sheetNames.length > 1 && (
                  <label className="inline-flex items-center gap-1.5 text-xs text-[#A8B6CC]">
                    <span>Sheet:</span>
                    <select
                      aria-label="Select workbook sheet"
                      value={parsedFile.activeSheet}
                      onChange={(e) => handleSheetChange(e.target.value)}
                      className="h-7 rounded border border-[#94B3DB]/20 bg-[#17243A] px-2 text-xs text-[#F1F5F9]"
                    >
                      {parsedFile.sheetNames.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>

              <div className="overflow-x-auto rounded border border-[#94B3DB]/12">
                <table className="w-full border-collapse text-left text-[11.5px]">
                  <thead>
                    <tr className="border-b border-[#94B3DB]/14 bg-[#17243A]/70 text-[#8DA0BC]">
                      <th className="px-2.5 py-2 font-mono">#</th>
                      {parsedFile.headers.map((h) => (
                        <th key={h} className="px-2.5 py-2 font-mono whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#94B3DB]/10">
                    {parsedFile.rows.slice(0, 8).map((row, idx) => (
                      <tr key={idx} className="hover:bg-[#17243A]/40">
                        <td className="px-2.5 py-1.5 font-mono text-[#7E92AF] tabular-nums">
                          {idx + 1}
                        </td>
                        {parsedFile.headers.map((h) => (
                          <td
                            key={h}
                            className="px-2.5 py-1.5 text-[#CBD5E1] max-w-[180px] truncate"
                          >
                            {row[h] || <span className="italic text-[#7E92AF]">empty</span>}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="xl:col-span-5 rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] p-4 space-y-3 min-w-0">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
                  Step 4. Auto-Detected Columns & Data Types
                </h3>
                <div className="text-[11px] text-[#8DA0BC]">
                  Detected types, non-empty coverage, and unique counts
                </div>
              </div>
              <div className="overflow-x-auto rounded border border-[#94B3DB]/12">
                <table className="w-full border-collapse text-left text-[11.5px]">
                  <thead>
                    <tr className="border-b border-[#94B3DB]/14 bg-[#17243A]/70 text-[#8DA0BC]">
                      <th className="px-2.5 py-2">Source Column</th>
                      <th className="px-2.5 py-2">Type</th>
                      <th className="px-2.5 py-2 text-right">Missing</th>
                      <th className="px-2.5 py-2 text-right">Unique</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#94B3DB]/10">
                    {columnProfiles.map((prof) => (
                      <tr key={prof.columnName}>
                        <td className="px-2.5 py-1.5 font-mono text-[#E2E8F0]">
                          {prof.columnName}
                        </td>
                        <td className="px-2.5 py-1.5 font-mono text-[#5EEAD4]">
                          {prof.detectedType}
                        </td>
                        <td
                          className={`px-2.5 py-1.5 text-right font-mono tabular-nums ${
                            prof.missingCount > 0 ? 'text-[#F5B942]' : 'text-[#8DA0BC]'
                          }`}
                        >
                          {prof.missingCount}
                        </td>
                        <td className="px-2.5 py-1.5 text-right font-mono text-[#CBD5E1] tabular-nums">
                          {prof.uniqueCount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {/* Step 5: Map Source Columns to Canonical Fields */}
          <section className="rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] p-4 space-y-3">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
                Step 5. Map Source Columns to Canonical Entity: {entitySpec.label}
              </h3>
              <p className="text-xs text-[#8DA0BC]">
                Auto-populated from proposed mappings. Adjust any column assignment below to
                re-validate live.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {entitySpec.fields.map((field) => (
                <label
                  key={field.field}
                  className="rounded border border-[#94B3DB]/14 bg-[#17243A]/50 p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#F1F5F9]">
                      {field.label}{' '}
                      {field.required && <span className="text-[#FCA5A5]">*</span>}
                    </span>
                    <span className="font-mono text-[10.5px] text-[#5EEAD4]">
                      {field.type}
                      {field.isPrimaryKey ? ' · PK' : ''}
                      {field.foreignKeyEntity ? ` · FK` : ''}
                    </span>
                  </div>
                  <select
                    aria-label={`Map source column for ${field.label}`}
                    value={fieldMap[field.field] ?? ''}
                    onChange={(e) =>
                      setFieldMap((prev) => ({ ...prev, [field.field]: e.target.value }))
                    }
                    className="w-full h-8 rounded border border-[#94B3DB]/22 bg-[#0D1627] px-2 text-xs text-[#F1F5F9]"
                  >
                    <option value="">-- Unmapped --</option>
                    {parsedFile.headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                  <div className="text-[10.5px] text-[#8DA0BC] leading-snug">
                    {field.description}
                  </div>
                </label>
              ))}
            </div>
          </section>

          {/* Steps 6, 7 & 8: Validation Diagnostics, Accepted/Rejected Preview & Mode Safeguards */}
          <section className="rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
                  Steps 6–8. Validation Diagnostics, Accepted vs. Rejected Preview & Overwrite Guard
                </h3>
                <p className="text-xs text-[#8DA0BC]">
                  Checks required fields, calendar dates, currency, quantities, intra-file &
                  baseline duplicate PKs, missing Order IDs, and foreign-key integrity.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums">
                <span className="text-[#2DD4BF]">Accepted: {validation.acceptedRows.length}</span>
                <span aria-hidden="true" className="text-[#7E92AF]">·</span>
                <span className="text-[#FCA5A5]">Rejected: {validation.rejectedRows.length}</span>
                <span aria-hidden="true" className="text-[#7E92AF]">·</span>
                <span className="text-[#F5B942]">Warnings: {validation.warningRowCount}</span>
              </div>
            </div>

            {/* Diagnostic Counters */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6 text-xs">
              <div className="rounded border border-[#94B3DB]/14 bg-[#17243A]/60 p-2.5">
                <div className="text-[10.5px] text-[#8DA0BC]">Missing Required</div>
                <div className="font-mono text-base font-semibold text-[#F1F5F9] tabular-nums">
                  {validation.missingRequiredCount}
                </div>
              </div>
              <div className="rounded border border-[#94B3DB]/14 bg-[#17243A]/60 p-2.5">
                <div className="text-[10.5px] text-[#8DA0BC]">Duplicate PKs</div>
                <div className="font-mono text-base font-semibold text-[#F1F5F9] tabular-nums">
                  {validation.duplicateInFileCount + validation.duplicateBaselineCount}
                </div>
              </div>
              <div className="rounded border border-[#94B3DB]/14 bg-[#17243A]/60 p-2.5">
                <div className="text-[10.5px] text-[#8DA0BC]">Unmatched FKs</div>
                <div className="font-mono text-base font-semibold text-[#F1F5F9] tabular-nums">
                  {validation.unmatchedFkCount}
                </div>
              </div>
              <div className="rounded border border-[#94B3DB]/14 bg-[#17243A]/60 p-2.5">
                <div className="text-[10.5px] text-[#8DA0BC]">Missing Order IDs</div>
                <div className="font-mono text-base font-semibold text-[#F5B942] tabular-nums">
                  {validation.missingOrderIdCount}
                </div>
              </div>
              <div className="rounded border border-[#94B3DB]/14 bg-[#17243A]/60 p-2.5">
                <div className="text-[10.5px] text-[#8DA0BC]">Invalid Dates</div>
                <div className="font-mono text-base font-semibold text-[#F1F5F9] tabular-nums">
                  {validation.invalidDateCount}
                </div>
              </div>
              <div className="rounded border border-[#94B3DB]/14 bg-[#17243A]/60 p-2.5">
                <div className="text-[10.5px] text-[#8DA0BC]">Bad Currency / Qty</div>
                <div className="font-mono text-base font-semibold text-[#F1F5F9] tabular-nums">
                  {validation.invalidCurrencyCount + validation.invalidQuantityCount}
                </div>
              </div>
            </div>

            {/* Side-by-Side Accepted vs Rejected Tables */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded border border-[#2DD4BF]/25 bg-[#0D1627] p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-[#2DD4BF]">
                  <span>Accepted Rows ({validation.acceptedRows.length})</span>
                  <span className="font-mono text-[11px] font-normal text-[#8DA0BC]">
                    Mode: {importMode}
                  </span>
                </div>
                {validation.acceptedRows.length === 0 ? (
                  <p className="text-xs text-[#8DA0BC]">No rows passed validation.</p>
                ) : (
                  <ul className="space-y-1.5 max-h-56 overflow-y-auto text-[11.5px]">
                    {validation.acceptedRows.map((r) => (
                      <li
                        key={r.rowIndex}
                        className="rounded border border-[#94B3DB]/12 bg-[#111B2E] p-2 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-medium text-[#F1F5F9]">
                            Row #{r.rowIndex} · {r.primaryKeyValue}
                          </span>
                          <span className="font-mono text-[10.5px] text-[#5EEAD4] uppercase">
                            {r.operation}
                          </span>
                        </div>
                        {r.issues.map((iss, i) => (
                          <div key={i} className="text-[11px] text-[#F5B942]">
                            Warning ({iss.field}): {iss.message}
                          </div>
                        ))}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded border border-[#F87171]/25 bg-[#0D1627] p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-[#FCA5A5]">
                  <span>Rejected / Quarantined Rows ({validation.rejectedRows.length})</span>
                  <span className="font-mono text-[11px] font-normal text-[#8DA0BC]">
                    Excluded from staging promotion
                  </span>
                </div>
                {validation.rejectedRows.length === 0 ? (
                  <p className="text-xs text-[#8DA0BC]">Zero rows rejected.</p>
                ) : (
                  <ul className="space-y-1.5 max-h-56 overflow-y-auto text-[11.5px]">
                    {validation.rejectedRows.map((r) => (
                      <li
                        key={r.rowIndex}
                        className="rounded border border-[#F87171]/20 bg-[#1B1827] p-2 space-y-1"
                      >
                        <div className="font-mono font-medium text-[#FCA5A5]">
                          Row #{r.rowIndex} · {r.primaryKeyValue ?? 'Missing PK'}
                        </div>
                        {r.issues.map((iss, i) => (
                          <div key={i} className="text-[11px] text-[#E2E8F0]">
                            [{iss.code}] {iss.message}
                          </div>
                        ))}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Before / After Metric-Impact Preview */}
            <div className="rounded border border-[#94B3DB]/16 bg-[#0D1627] p-3.5 space-y-2.5">
              <div className="text-xs font-semibold text-[#F1F5F9]">
                Before / After Metric-Impact Preview (Isolated Staging Sandbox)
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {validation.metricImpactPreview.map((item) => (
                  <div
                    key={item.metricLabel}
                    className="rounded border border-[#94B3DB]/14 bg-[#111B2E] p-3 space-y-1"
                  >
                    <div className="text-[11px] font-medium text-[#A8B6CC]">{item.metricLabel}</div>
                    <div className="flex items-baseline gap-2 font-mono text-sm tabular-nums">
                      <span className="text-[#8DA0BC]">{item.beforeValue}</span>
                      <span className="text-[#7E92AF]">→</span>
                      <span className="font-semibold text-[#2DD4BF]">{item.afterPreviewValue}</span>
                      <span className="text-[11px] text-[#5EEAD4]">({item.deltaSummary})</span>
                    </div>
                    {item.beforeNumerator && item.beforeDenominator && (
                      <div className="font-mono text-[10.5px] text-[#8DA0BC] tabular-nums">
                        Before: {item.beforeNumerator} ÷ {item.beforeDenominator} · After:{' '}
                        {item.afterNumerator} ÷ {item.afterDenominator}
                      </div>
                    )}
                    {item.calculationGrain && (
                      <div className="text-[10.5px] text-[#7E92AF]">
                        Grain: {item.calculationGrain}
                        {item.dataSourceVersion ? ` · Source: ${item.dataSourceVersion}` : ''}
                      </div>
                    )}
                    {item.exclusions && (
                      <div className="text-[10.5px] text-[#7E92AF]">
                        Exclusions: {item.exclusions}
                      </div>
                    )}
                    <div className="text-[11px] text-[#7E92AF]">{item.impactNote}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Explicit Overwrite Warning & Confirmation Checkbox */}
            {validation.requiresOverwriteConfirmation && (
              <div className="rounded border border-[#F5B942]/45 bg-[#F5B942]/10 p-3.5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#F5B942]">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    Matched Record Update Warning: {validation.matchedExistingCount} existing
                    record(s) matched by primary key ({entitySpec.primaryKey}).
                  </span>
                </div>
                <label className="flex items-center gap-2 text-xs text-[#F1F5F9] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={overwriteConfirmed}
                    onChange={(e) => setOverwriteConfirmed(e.target.checked)}
                    className="h-4 w-4 accent-[#12B8A6]"
                  />
                  <span>
                    I confirm updating matched primary keys inside the isolated staging overlay (no
                    silent overwrite of baseline v2.1.0 seed).
                  </span>
                </label>
              </div>
            )}

            {/* Step 9: Confirm Staging Button */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="space-y-1">
                {validation.blockingReasons.map((reason, idx) => (
                  <div key={idx} className="text-xs text-[#FCA5A5]">
                    • {reason}
                  </div>
                ))}
                {importMode === 'preview-only' && (
                  <div className="text-xs text-[#A599FF]">
                    Preview-only mode active: switch to Append, Update, or Upsert to stage this
                    batch for approval.
                  </div>
                )}
              </div>
              <Button
                variant="primary"
                size="sm"
                disabled={!validation.canStageForApproval || !canUploadFiles}
                onClick={handleConfirmStage}
              >
                Step 9. Stage Validated Batch for Approval ({validation.acceptedRows.length} Rows)
              </Button>
            </div>

            {lastStagedBatchId && (
              <div
                role="status"
                className="rounded border border-[#2DD4BF]/35 bg-[#12B8A6]/12 p-3 text-xs text-[#5EEAD4] flex items-center gap-2"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Step 10 Summary: Staged batch <strong className="font-mono">{lastStagedBatchId}</strong>{' '}
                  entered <strong>Awaiting Approval</strong>. Review and explicitly approve below to
                  promote into the isolated Staging Sandbox Overlay.
                </span>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Controlled Staging-to-Production Approval Queue (Section 10) */}
      <section className="rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#F1F5F9]">
              Step 10. Staging-to-Production Approval Queue ({stagingBatches.length} Batches)
            </h2>
            <p className="text-xs text-[#8DA0BC]">
              Lifecycle: Uploaded → Parsed → Mapped → Validated → Awaiting Approval → Approved →
              Imported (or Rejected). Baseline v2.1.0 remains intact.
            </p>
          </div>
          {!canApproveImports && (
            <span className="inline-flex items-center gap-1.5 text-xs text-[#FCA5A5]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Role “{activeRole}” cannot approve imports</span>
            </span>
          )}
        </div>

        {stagingBatches.length === 0 ? (
          <div className="rounded border border-[#94B3DB]/14 bg-[#0D1627] p-6 text-center space-y-1.5">
            <div className="text-xs font-medium text-[#CBD5E1]">No staging batches queued yet</div>
            <p className="text-xs text-[#8DA0BC]">
              Upload a CSV/XLSX file or click “Load Sample CSV” above, review validation diagnostics,
              and confirm staging to test the full approval workflow.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {stagingBatches.map((batch) => {
              const stageIdx = STAGING_STAGES_ORDER.indexOf(batch.stage);
              return (
                <article
                  key={batch.batchId}
                  className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A]/50 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-semibold text-[#F1F5F9]">
                          {batch.batchId}
                        </span>
                        <span aria-hidden="true" className="text-[#7E92AF]">·</span>
                        <span className="font-medium text-[#CBD5E1]">{batch.sourceName}</span>
                        <span aria-hidden="true" className="text-[#7E92AF]">·</span>
                        <span className="text-[#5EEAD4]">{batch.entityLabel}</span>
                        <span aria-hidden="true" className="text-[#7E92AF]">·</span>
                        <span className="font-mono text-[#8DA0BC]">{batch.fileName}</span>
                      </div>
                      <div className="text-[11px] text-[#8DA0BC] font-mono tabular-nums">
                        Mode: {batch.importMode} · Accepted: {batch.validation.acceptedRows.length} ·
                        Rejected: {batch.validation.rejectedRows.length} · Updated: {batch.updatedAt}
                      </div>
                    </div>

                    <div
                      className={`font-mono text-xs font-semibold ${
                        batch.stage === 'Imported'
                          ? 'text-[#2DD4BF]'
                          : batch.stage === 'Rejected'
                            ? 'text-[#FCA5A5]'
                            : 'text-[#F5B942]'
                      }`}
                    >
                      Stage: {batch.stage}
                    </div>
                  </div>

                  {/* Stage Progression Strip */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-mono">
                    {STAGING_STAGES_ORDER.map((st, idx) => {
                      const reached = batch.stage !== 'Rejected' && stageIdx >= idx;
                      return (
                        <React.Fragment key={st}>
                          <span className={reached ? 'text-[#2DD4BF] font-medium' : 'text-[#64748B]'}>
                            {st}
                          </span>
                          {idx < STAGING_STAGES_ORDER.length - 1 && (
                            <span aria-hidden="true" className="text-[#475569]">
                              →
                            </span>
                          )}
                        </React.Fragment>
                      );
                    })}
                    {batch.stage === 'Rejected' && (
                      <span className="ml-2 text-[#FCA5A5] font-semibold">· REJECTED</span>
                    )}
                  </div>

                  {/* Approval Gate Controls */}
                  {batch.stage === 'Awaiting Approval' && (
                    <div className="border-t border-[#94B3DB]/14 pt-3 flex flex-col gap-2.5 lg:flex-row lg:items-end lg:justify-between">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 flex-1">
                        <label className="space-y-1">
                          <span className="text-[11px] text-[#A8B6CC]">Approval Review Note</span>
                          <input
                            type="text"
                            value={approvalNotes[batch.batchId] ?? ''}
                            onChange={(e) =>
                              setApprovalNotes((prev) => ({
                                ...prev,
                                [batch.batchId]: e.target.value,
                              }))
                            }
                            placeholder="Verified schema, PK/FK & metric-impact preview..."
                            className="w-full h-8 rounded border border-[#94B3DB]/20 bg-[#0D1627] px-2.5 text-xs text-[#F1F5F9]"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-[11px] text-[#A8B6CC]">
                            Rejection Reason (if rejecting)
                          </span>
                          <input
                            type="text"
                            value={rejectReasons[batch.batchId] ?? ''}
                            onChange={(e) =>
                              setRejectReasons((prev) => ({
                                ...prev,
                                [batch.batchId]: e.target.value,
                              }))
                            }
                            placeholder="Reason for rejecting staged batch..."
                            className="w-full h-8 rounded border border-[#94B3DB]/20 bg-[#0D1627] px-2.5 text-xs text-[#F1F5F9]"
                          />
                        </label>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={!canApproveImports}
                          leftIcon={<XCircle className="h-3.5 w-3.5" />}
                          onClick={() =>
                            onRejectBatch(
                              batch.batchId,
                              rejectReasons[batch.batchId] || 'Rejected during governance review.'
                            )
                          }
                        >
                          Reject Batch
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={!canApproveImports}
                          leftIcon={<ShieldCheck className="h-3.5 w-3.5" />}
                          onClick={() =>
                            onApproveBatch(
                              batch.batchId,
                              approvalNotes[batch.batchId] ||
                                'Approved after schema, PK/FK, and metric-impact review.'
                            )
                          }
                        >
                          Approve & Promote to Staging Overlay
                        </Button>
                      </div>
                    </div>
                  )}

                  {batch.stage === 'Imported' && (
                    <div className="text-[11.5px] text-[#5EEAD4]">
                      Approved by {batch.approvedBy} · {batch.approvalNote} (Isolated in Staging
                      Overlay; v2.1.0 baseline dataset unchanged.)
                    </div>
                  )}
                  {batch.stage === 'Rejected' && (
                    <div className="text-[11.5px] text-[#FCA5A5]">
                      Rejected: {batch.rejectionReason}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
