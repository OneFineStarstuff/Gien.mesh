import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRiskConstellationGraph,
  DOMAIN_CLUSTERS,
  SECTOR_CLUSTERS,
  COMPLIANCE_TIER_CLUSTERS,
  getClusterCatalogForMode,
} from './riskConstellationGraph';
import { RISK_INDICES_DATA } from '../data/mockData';

test('buildRiskConstellationGraph includes all 12 risk indices, 10 control domains, contagion weights, and dynamic cluster metadata', () => {
  const graph = buildRiskConstellationGraph(RISK_INDICES_DATA);

  const indexNodes = graph.nodes.filter(n => n.type === 'INDEX');
  const domainNodes = graph.nodes.filter(n => n.type === 'DOMAIN');

  assert.equal(indexNodes.length, 12);
  assert.equal(domainNodes.length, 10);

  for (const symbol of ['S_sys', 'G-SRI', 'C-SRI', 'p(doom)', 'Δ_drift', 'Δ_OSCAL']) {
    const found = indexNodes.find(n => n.symbol === symbol);
    assert.ok(found, `Missing index node ${symbol}`);
    assert.ok(found.contributingFactors.length >= 2, `Expected contributing factors for ${symbol}`);
    assert.ok(found.clusterId in DOMAIN_CLUSTERS);
    assert.ok(found.sectorId in SECTOR_CLUSTERS);
    assert.ok(found.complianceTierId in COMPLIANCE_TIER_CLUSTERS);
  }

  assert.equal(getClusterCatalogForMode('NONE').length, 0);
  assert.equal(getClusterCatalogForMode('DOMAIN').length, 4);
  assert.equal(getClusterCatalogForMode('SECTOR').length, 4);
  assert.equal(getClusterCatalogForMode('COMPLIANCE_TIER').length, 3);

  const contagionLinks = graph.links.filter(l => l.edgeKind === 'CONTAGION');
  assert.ok(contagionLinks.length >= 8);
  for (const link of contagionLinks) {
    assert.ok(link.weight >= 0.25 && link.weight <= 0.99);
  }
});

