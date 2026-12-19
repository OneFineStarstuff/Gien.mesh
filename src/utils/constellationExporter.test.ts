import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildConstellationExportFilename,
  serializeConstellationSvgMarkup,
} from './constellationExporter';

test('serializeConstellationSvgMarkup embeds XML namespace, theme background, and briefing packet metadata', () => {
  const filename = buildConstellationExportFilename('png', 'COMPLIANCE_TIER', '2026-12-15T14:00:00Z');
  assert.equal(filename, 'GIEN-Risk-Constellation-compliance-tier-2026-12-15.png');

  const svg = serializeConstellationSvgMarkup('<circle cx="50" cy="50" r="10" />', {
    clusterMode: 'SECTOR',
    filterType: 'ALL',
    theme: 'light',
    nodeCount: 22,
    linkCount: 25,
    timestampIso: '2026-12-15T14:00:00Z',
  });

  assert.ok(svg.includes('xmlns="http://www.w3.org/2000/svg"'));
  assert.ok(svg.includes('fill="#f8fafc"'));
  assert.ok(svg.includes('Clustering: SECTOR'));
  assert.ok(svg.includes('<circle cx="50" cy="50" r="10" />'));
});
