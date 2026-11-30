import test from 'node:test';
import assert from 'node:assert/strict';
import { MODULE_BLUEPRINTS } from '../config/navigation';
import { resolveModuleFromPath, searchWorkspace } from './navigation';

test('resolveModuleFromPath maps root and all nine module routes cleanly', () => {
  assert.equal(MODULE_BLUEPRINTS.length, 9);
  assert.equal(resolveModuleFromPath('/').id, 'executive-overview');
  assert.equal(resolveModuleFromPath('/unknown-route').id, 'executive-overview');

  for (const mod of MODULE_BLUEPRINTS) {
    assert.equal(resolveModuleFromPath(mod.path).id, mod.id);
    assert.equal(resolveModuleFromPath(`${mod.path}/`).id, mod.id);
  }
});

test('searchWorkspace returns all nine modules when query is blank', () => {
  const all = searchWorkspace('');
  assert.equal(all.length, 9);
  assert.equal(all[0].targetModuleId, 'executive-overview');
});

test('searchWorkspace matches modules, planned metrics, and stakeholders', () => {
  const logistics = searchWorkspace('Logistics');
  assert.ok(logistics.length > 0);
  assert.equal(logistics[0].targetModuleId, 'operations-reverse-logistics');

  const sneha = searchWorkspace('Sneha');
  assert.ok(sneha.some((item) => item.kind === 'stakeholder' && item.stakeholderId === 'sneha-kulkarni'));

  const roas = searchWorkspace('ROAS');
  assert.ok(roas.some((item) => item.targetModuleId === 'marketing-profitability'));
});
