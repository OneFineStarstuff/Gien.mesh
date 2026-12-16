import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMasterBlueprintMarkdown } from './masterBlueprintMarkdown.ts';
import { DASHBOARD_WIDGET_UX_SPECS } from '../data/sentinelMasterBlueprintData.ts';

test('buildMasterBlueprintMarkdown emits valid <title>, <abstract>, and <content> tags with all 5 sections', () => {
  const md = buildMasterBlueprintMarkdown('2026-12-12T09:00:00.000Z');

  assert.ok(md.includes('<title>'));
  assert.ok(md.includes('</title>'));
  assert.ok(md.includes('<abstract>'));
  assert.ok(md.includes('</abstract>'));
  assert.ok(md.includes('<content>'));
  assert.ok(md.includes('</content>'));

  // Verify 5 major pillars
  assert.ok(md.includes('## 1. Global AI Governance and Safety'));
  assert.ok(md.includes('## 2. Enterprise AI Agent Interoperability Protocol (EAIP)'));
  assert.ok(md.includes('## 3. Sentinel AI Governance Platform v2.4'));
  assert.ok(md.includes('## 4. 2026–2035 Governance Roadmaps, Dashboards & Policy Simulators'));
  assert.ok(md.includes('## 5. Development Tasks & Engineering Components'));

  // Verify key named constructs and deliverables
  assert.ok(md.includes('Executive Cognitive Orchestrator'));
  assert.ok(md.includes('PromptArchitect'));
  assert.ok(md.includes('pqc_worm_logger'));
  assert.ok(md.includes('verify_tpm_pcr_quote'));
  assert.ok(md.includes('CompliancePDFExporter'));
  assert.ok(md.includes('GovernancePolicySimulator'));

  // Verify all 15 named dashboard/simulator widget specs appear
  assert.equal(DASHBOARD_WIDGET_UX_SPECS.length, 15);
  for (const spec of DASHBOARD_WIDGET_UX_SPECS) {
    assert.ok(md.includes(spec.widgetName), `Missing widget spec ${spec.widgetName}`);
  }
});
