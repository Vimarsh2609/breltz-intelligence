import React, { useMemo, useState } from 'react';
import { BookOpen, Edit3, Lock, Plus, Save, Wrench } from 'lucide-react';
import {
  applyFieldTransformation,
  CANONICAL_ENTITY_SPECS,
  type CanonicalImportEntityId,
  type ConnectorId,
  type FieldMappingRule,
  type GovernanceRole,
  type MappingStatus,
  type SourceConnectorRecord,
  type TransformationRule,
} from '../../analytics';
import { getSyntheticDataRepository, type EntityKey } from '../../data';
import { DataDictionaryPanel } from '../data-ops/DataDictionaryPanel';
import { Button } from '../ui/Button';

interface SchemaFieldMappingPanelProps {
  mappings: FieldMappingRule[];
  connectors: SourceConnectorRecord[];
  activeRole: GovernanceRole;
  canModifyMappings: boolean;
  onUpdateMapping: (mappingId: string, patch: Partial<FieldMappingRule>) => void;
  onAddMapping: (rule: Omit<FieldMappingRule, 'mappingId'>) => void;
  onExploreCanonicalEntity: (entityKey: EntityKey) => void;
}

const TRANSFORMATION_TYPES: TransformationRule[] = [
  'identifier',
  'string',
  'date',
  'currency',
  'integer',
  'percentage',
  'boolean',
];

export function SchemaFieldMappingPanel({
  mappings,
  connectors,
  activeRole,
  canModifyMappings,
  onUpdateMapping,
  onAddMapping,
  onExploreCanonicalEntity,
}: SchemaFieldMappingPanelProps) {
  const repo = useMemo(() => getSyntheticDataRepository(), []);
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<FieldMappingRule>>({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [showDictionary, setShowDictionary] = useState(false);

  // Interactive transformation tester state
  const [testRule, setTestRule] = useState<TransformationRule>('currency');
  const [testInput, setTestInput] = useState<string>('₹4,499.50');

  // Add new mapping form state
  const [newConnectorId, setNewConnectorId] = useState<ConnectorId>('CONN-SHOPIFY');
  const [newEntityId, setNewEntityId] = useState<CanonicalImportEntityId>('orders');
  const [newSourceField, setNewSourceField] = useState('');
  const [newCanonicalField, setNewCanonicalField] = useState('');
  const [newType, setNewType] = useState<TransformationRule>('string');
  const [newRuleDesc, setNewRuleDesc] = useState('Trim & normalize text');

  const filteredMappings = useMemo(
    () =>
      mappings.filter((m) => sourceFilter === 'all' || m.connectorId === sourceFilter),
    [mappings, sourceFilter]
  );

  const testResult = useMemo(
    () => applyFieldTransformation(testInput, testRule, { allowNegative: false }),
    [testInput, testRule]
  );

  const startEdit = (rule: FieldMappingRule) => {
    setEditingId(rule.mappingId);
    setEditDraft({
      sourceField: rule.sourceField,
      canonicalField: rule.canonicalField,
      canonicalType: rule.canonicalType,
      required: rule.required,
      transformationRule: rule.transformationRule,
      validationRule: rule.validationRule,
      mappingStatus: rule.mappingStatus,
    });
  };

  const handleSaveEdit = (mappingId: string) => {
    onUpdateMapping(mappingId, {
      ...editDraft,
      mappingStatus: (editDraft.mappingStatus ?? 'Custom Edited') as MappingStatus,
    });
    setEditingId(null);
    setEditDraft({});
  };

  const handleCreateMapping = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSourceField.trim() || !newCanonicalField.trim()) return;
    const conn = connectors.find((c) => c.connectorId === newConnectorId);
    onAddMapping({
      connectorId: newConnectorId,
      sourceName: conn?.sourceName ?? 'Shopify',
      entityId: newEntityId,
      sourceField: newSourceField.trim(),
      sourceType: newType,
      canonicalField: newCanonicalField.trim(),
      canonicalType: newType,
      required: false,
      transformationRule: newRuleDesc.trim() || `Transform to ${newType}`,
      validationRule: `Valid ${newType}`,
      mappingStatus: 'Custom Edited',
      isProposedIllustrative: true,
    });
    setNewSourceField('');
    setNewCanonicalField('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-5">
      {/* Proposed Illustrative Schema Notice */}
      <div className="rounded-lg border border-[#F5B942]/30 bg-[#111B2E] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-[#E2E8F0]">
          <span className="font-semibold text-[#F5B942]">
            Proposed Illustrative Field Mappings:
          </span>{' '}
          Source field names below (Shopify, Meta Ads, Freshdesk, Unicommerce, Shiprocket, QC
          Spreadsheets) are proposed canonical mappings—not confirmed live external API contracts.
          All edits are logged to the Audit Trail.
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<BookOpen className="h-3.5 w-3.5" />}
            onClick={() => setShowDictionary((prev) => !prev)}
          >
            {showDictionary ? 'Hide Canonical Dictionary' : 'Canonical Data Dictionary (13 Tables)'}
          </Button>
        </div>
      </div>

      {/* Interactive Transformation Tester (All 7 Supported Data Types) */}
      <section className="rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#F1F5F9]">
          <Wrench className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
          <span>
            Live Field Transformation Tester (date · currency · string · integer · percentage ·
            boolean · identifier)
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12 items-end">
          <label className="md:col-span-3 space-y-1">
            <span className="text-[11px] text-[#8DA0BC]">Transformation Rule</span>
            <select
              aria-label="Transformation rule type"
              value={testRule}
              onChange={(e) => setTestRule(e.target.value as TransformationRule)}
              className="w-full h-8 rounded border border-[#94B3DB]/22 bg-[#17243A] px-2.5 text-xs text-[#F1F5F9]"
            >
              {TRANSFORMATION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label className="md:col-span-4 space-y-1">
            <span className="text-[11px] text-[#8DA0BC]">Sample Raw Input</span>
            <input
              type="text"
              value={testInput}
              onChange={(e) => setTestInput(e.target.value)}
              placeholder="e.g. ₹4,499.50 or 26/11/2026 or 18.5%"
              className="w-full h-8 rounded border border-[#94B3DB]/22 bg-[#0D1627] px-2.5 text-xs text-[#F1F5F9] font-mono"
            />
          </label>
          <div className="md:col-span-5 rounded border border-[#94B3DB]/14 bg-[#0D1627] px-3 py-1.5 text-xs">
            <span className="text-[#8DA0BC]">Output: </span>
            {testResult.valid ? (
              <span className="font-mono text-[#2DD4BF]">
                {JSON.stringify(testResult.value)} (Valid {testRule})
              </span>
            ) : (
              <span className="font-mono text-[#FCA5A5]">{testResult.errorMessage}</span>
            )}
          </div>
        </div>
      </section>

      {/* Filter & Add Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-[#A8B6CC]">
            <span>Source System</span>
            <select
              aria-label="Filter mappings by source system"
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="h-8 rounded border border-[#94B3DB]/22 bg-[#17243A] px-2.5 text-xs text-[#F1F5F9]"
            >
              <option value="all">All Sources ({mappings.length} rules)</option>
              {connectors.map((c) => (
                <option key={c.connectorId} value={c.connectorId}>
                  {c.sourceName}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-center gap-3">
          {!canModifyMappings && (
            <span className="inline-flex items-center gap-1 text-xs text-[#FCA5A5]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Role “{activeRole}” cannot edit mappings</span>
            </span>
          )}
          <Button
            variant="primary"
            size="sm"
            disabled={!canModifyMappings}
            leftIcon={<Plus className="h-3.5 w-3.5" />}
            onClick={() => setShowAddForm((prev) => !prev)}
          >
            Add Proposed Mapping
          </Button>
        </div>
      </div>

      {/* Inline Add Mapping Form */}
      {showAddForm && canModifyMappings && (
        <form
          onSubmit={handleCreateMapping}
          className="rounded-lg border border-[#2DD4BF]/30 bg-[#111B2E] p-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6 items-end"
        >
          <label className="space-y-1">
            <span className="text-[11px] text-[#A8B6CC]">Source</span>
            <select
              value={newConnectorId}
              onChange={(e) => setNewConnectorId(e.target.value as ConnectorId)}
              className="w-full h-8 rounded border border-[#94B3DB]/20 bg-[#17243A] px-2 text-xs text-[#F1F5F9]"
            >
              {connectors.map((c) => (
                <option key={c.connectorId} value={c.connectorId}>
                  {c.sourceName}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-[#A8B6CC]">Canonical Entity</span>
            <select
              value={newEntityId}
              onChange={(e) => setNewEntityId(e.target.value as CanonicalImportEntityId)}
              className="w-full h-8 rounded border border-[#94B3DB]/20 bg-[#17243A] px-2 text-xs text-[#F1F5F9]"
            >
              {CANONICAL_ENTITY_SPECS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-[#A8B6CC]">Source Field</span>
            <input
              type="text"
              required
              value={newSourceField}
              onChange={(e) => setNewSourceField(e.target.value)}
              placeholder="e.g. utm_campaign"
              className="w-full h-8 rounded border border-[#94B3DB]/20 bg-[#0D1627] px-2 text-xs text-[#F1F5F9] font-mono"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-[#A8B6CC]">Canonical Field</span>
            <input
              type="text"
              required
              value={newCanonicalField}
              onChange={(e) => setNewCanonicalField(e.target.value)}
              placeholder="e.g. campaignId"
              className="w-full h-8 rounded border border-[#94B3DB]/20 bg-[#0D1627] px-2 text-xs text-[#F1F5F9] font-mono"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-[#A8B6CC]">Transform Type</span>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as TransformationRule)}
              className="w-full h-8 rounded border border-[#94B3DB]/20 bg-[#17243A] px-2 text-xs text-[#F1F5F9]"
            >
              {TRANSFORMATION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <div className="flex gap-2">
            <Button type="submit" variant="primary" size="sm">
              Save
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={() => setShowAddForm(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {/* Mapping Table */}
      <div className="overflow-x-auto rounded-lg border border-[#94B3DB]/16 bg-[#111B2E]">
        <table className="w-full min-w-[1020px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#94B3DB]/14 bg-[#17243A]/70 text-[11px] font-medium text-[#8DA0BC]">
              <th className="px-3 py-2.5">Source & Field</th>
              <th className="px-3 py-2.5">Source Type</th>
              <th className="px-3 py-2.5">Canonical Target</th>
              <th className="px-3 py-2.5">Canonical Type</th>
              <th className="px-3 py-2.5">Req / Opt</th>
              <th className="px-3 py-2.5">Transformation & Validation Rule</th>
              <th className="px-3 py-2.5">Status</th>
              <th className="px-3 py-2.5 text-right">Edit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#94B3DB]/10">
            {filteredMappings.map((rule) => {
              const isEditing = editingId === rule.mappingId;
              return (
                <tr key={rule.mappingId} className="hover:bg-[#17243A]/50">
                  <td className="px-3 py-2.5 align-top">
                    <div className="text-[11px] text-[#8DA0BC]">{rule.sourceName}</div>
                    {isEditing ? (
                      <input
                        aria-label={`Edit source field for ${rule.mappingId}`}
                        value={editDraft.sourceField ?? ''}
                        onChange={(e) =>
                          setEditDraft((prev) => ({ ...prev, sourceField: e.target.value }))
                        }
                        className="mt-1 w-36 rounded border border-[#2DD4BF]/40 bg-[#0D1627] px-2 py-1 font-mono text-xs text-[#F1F5F9]"
                      />
                    ) : (
                      <div className="font-mono font-medium text-[#F1F5F9]">{rule.sourceField}</div>
                    )}
                  </td>
                  <td className="px-3 py-2.5 align-top font-mono text-[11px] text-[#A8B6CC]">
                    {rule.sourceType}
                  </td>
                  <td className="px-3 py-2.5 align-top">
                    <div className="text-[11px] text-[#8DA0BC]">{rule.entityId}</div>
                    {isEditing ? (
                      <input
                        aria-label={`Edit canonical field for ${rule.mappingId}`}
                        value={editDraft.canonicalField ?? ''}
                        onChange={(e) =>
                          setEditDraft((prev) => ({ ...prev, canonicalField: e.target.value }))
                        }
                        className="mt-1 w-36 rounded border border-[#2DD4BF]/40 bg-[#0D1627] px-2 py-1 font-mono text-xs text-[#5EEAD4]"
                      />
                    ) : (
                      <div className="font-mono font-medium text-[#5EEAD4]">
                        {rule.entityId}.{rule.canonicalField}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2.5 align-top font-mono text-[11px] text-[#CBD5E1]">
                    {isEditing ? (
                      <select
                        aria-label={`Edit canonical type for ${rule.mappingId}`}
                        value={editDraft.canonicalType ?? rule.canonicalType}
                        onChange={(e) =>
                          setEditDraft((prev) => ({
                            ...prev,
                            canonicalType: e.target.value as TransformationRule,
                          }))
                        }
                        className="rounded border border-[#2DD4BF]/40 bg-[#0D1627] px-1.5 py-1 text-xs text-[#F1F5F9]"
                      >
                        {TRANSFORMATION_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    ) : (
                      rule.canonicalType
                    )}
                  </td>
                  <td className="px-3 py-2.5 align-top">
                    <span className={rule.required ? 'text-[#F5B942] font-medium' : 'text-[#8DA0BC]'}>
                      {rule.required ? 'Required' : 'Optional'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 align-top max-w-[280px]">
                    {isEditing ? (
                      <input
                        aria-label={`Edit transformation rule for ${rule.mappingId}`}
                        value={editDraft.transformationRule ?? ''}
                        onChange={(e) =>
                          setEditDraft((prev) => ({
                            ...prev,
                            transformationRule: e.target.value,
                          }))
                        }
                        className="w-full rounded border border-[#2DD4BF]/40 bg-[#0D1627] px-2 py-1 text-xs text-[#F1F5F9]"
                      />
                    ) : (
                      <>
                        <div className="text-[#CBD5E1]">{rule.transformationRule}</div>
                        <div className="mt-0.5 text-[11px] text-[#7E92AF]">
                          Rule: {rule.validationRule}
                        </div>
                      </>
                    )}
                  </td>
                  <td className="px-3 py-2.5 align-top whitespace-nowrap">
                    <div
                      className={`font-mono text-[11px] font-medium ${
                        rule.mappingStatus === 'Custom Edited'
                          ? 'text-[#2DD4BF]'
                          : rule.mappingStatus === 'Needs Review'
                            ? 'text-[#F5B942]'
                            : 'text-[#A8B6CC]'
                      }`}
                    >
                      {rule.mappingStatus}
                    </div>
                    <div className="text-[10px] text-[#7E92AF]">Proposed Illustrative</div>
                  </td>
                  <td className="px-3 py-2.5 align-top text-right whitespace-nowrap">
                    {isEditing ? (
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(rule.mappingId)}
                        className="inline-flex items-center gap-1 rounded border border-[#2DD4BF]/50 bg-[#12B8A6]/15 px-2 py-1 text-[11px] font-medium text-[#5EEAD4] cursor-pointer"
                      >
                        <Save className="h-3 w-3" aria-hidden="true" />
                        <span>Save</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canModifyMappings}
                        onClick={() => startEdit(rule)}
                        aria-label={`Edit mapping ${rule.mappingId}`}
                        className="inline-flex items-center gap-1 rounded border border-[#94B3DB]/20 bg-[#17243A] px-2 py-1 text-[11px] font-medium text-[#CBD5E1] hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF] disabled:opacity-40 cursor-pointer"
                      >
                        <Edit3 className="h-3 w-3" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Optional Embedded Canonical Data Dictionary (Preserves Stage 2.1 Reference) */}
      {showDictionary && (
        <div className="border-t border-[#94B3DB]/16 pt-4">
          <DataDictionaryPanel
            dictionary={repo.getDataDictionary()}
            summaries={repo.getEntitySummaries()}
            onExploreEntity={onExploreCanonicalEntity}
          />
        </div>
      )}
    </div>
  );
}
