import test from 'node:test';
import assert from 'node:assert/strict';
import { CONTROL_DOMAINS, FRAMEWORKS } from '../data/mockData.ts';
import {
  filterControlDomains,
  filterFrameworks,
  getCellData,
  getCellSeverity,
  getFrameworkStandards,
} from './complianceMatrixEngine.ts';

test('filterFrameworks filters accurately by Compliance Standard tag', () => {
  const isoFrameworks = filterFrameworks(FRAMEWORKS, {
    selectedFrameworkFilter: 'ALL',
    treatyOnly: false,
    selectedCategory: 'ALL',
    searchQuery: '',
    selectedStandardFilter: 'ISO_42001',
    selectedSeverityFilter: 'ALL',
  });

  assert.ok(isoFrameworks.length > 0 && isoFrameworks.length < FRAMEWORKS.length);
  assert.ok(isoFrameworks.every(fw => getFrameworkStandards(fw).includes('ISO_42001')));
  assert.ok(isoFrameworks.some(fw => fw.id === 'ISO_42001'));

  const nistFrameworks = filterFrameworks(FRAMEWORKS, {
    selectedFrameworkFilter: 'ALL',
    treatyOnly: false,
    selectedCategory: 'ALL',
    searchQuery: '',
    selectedStandardFilter: 'NIST_800_53',
    selectedSeverityFilter: 'ALL',
  });
  assert.ok(nistFrameworks.some(fw => fw.id === 'SEC_17A_4'));
  assert.ok(nistFrameworks.every(fw => getFrameworkStandards(fw).includes('NIST_800_53')));
});

test('filterFrameworks and filterControlDomains filter accurately by Severity Level', () => {
  const criticalFrameworks = filterFrameworks(FRAMEWORKS, {
    selectedFrameworkFilter: 'ALL',
    treatyOnly: false,
    selectedCategory: 'ALL',
    searchQuery: '',
    selectedStandardFilter: 'ALL',
    selectedSeverityFilter: 'CRITICAL',
  });
  assert.ok(criticalFrameworks.length > 0 && criticalFrameworks.length <= FRAMEWORKS.length);
  assert.ok(criticalFrameworks.some(fw => fw.id === 'DORA'));
  assert.ok(criticalFrameworks.some(fw => fw.id === 'EU_AI_ACT'));

  const criticalDomains = filterControlDomains(
    CONTROL_DOMAINS,
    criticalFrameworks,
    'ALL',
    'ALL',
    'CRITICAL'
  );
  assert.ok(criticalDomains.some(d => d.id === 'CD-04'));
  assert.ok(!criticalDomains.some(d => d.id === 'CD-01'));

  const cd04 = CONTROL_DOMAINS.find(d => d.id === 'CD-04')!;
  const dora = FRAMEWORKS.find(f => f.id === 'DORA')!;
  const cd01 = CONTROL_DOMAINS.find(d => d.id === 'CD-01')!;
  assert.equal(getCellSeverity(cd04, dora, getCellData(cd04, dora).status), 'CRITICAL');
  assert.equal(getCellSeverity(cd01, dora, getCellData(cd01, dora).status), 'LOW');
});
