import fs from 'node:fs';
import path from 'node:path';

const CROSSWALK_PATH = path.resolve(process.cwd(), 'compliance/crosswalk.yaml');
const REQUIRED_DOMAINS = [
  'CD-01',
  'CD-02',
  'CD-03',
  'CD-04',
  'CD-05',
  'CD-06',
  'CD-07',
  'CD-08',
  'CD-09',
  'CD-10',
];
const REQUIRED_CORE_FRAMEWORKS = [
  'EU_AI_ACT',
  'NIST_AI_RMF',
  'BASEL_IV',
  'DORA',
  'CFE_1_0',
  'PROTOCOL_SGR_028',
];

if (!fs.existsSync(CROSSWALK_PATH)) {
  console.error(`FAIL [validate-crosswalk]: Missing file at ${CROSSWALK_PATH}`);
  process.exit(1);
}

const yamlText = fs.readFileSync(CROSSWALK_PATH, 'utf8');
const domainsFound = new Set();
const frameworksFound = new Set();
let oscalVersion = '';
let mappingCount = 0;

for (const line of yamlText.split(/\r?\n/)) {
  const trimmed = line.trim();
  if (trimmed.startsWith('oscal_version:')) {
    oscalVersion = trimmed.split(':')[1]?.trim().replace(/['"]/g, '') || '';
  }
  const domMatch = trimmed.match(/^-?\s*domain_id:\s*['"]?([A-Z0-9-]+)['"]?/);
  if (domMatch) {
    domainsFound.add(domMatch[1]);
    mappingCount += 1;
  }
  const fwMatch = trimmed.match(/^framework_id:\s*['"]?([A-Z0-9_]+)['"]?/);
  if (fwMatch) {
    frameworksFound.add(fwMatch[1]);
  }
}

const missingDomains = REQUIRED_DOMAINS.filter(d => !domainsFound.has(d));
const missingFrameworks = REQUIRED_CORE_FRAMEWORKS.filter(f => !frameworksFound.has(f));

if (oscalVersion !== '1.1.2' || missingDomains.length > 0 || missingFrameworks.length > 0) {
  console.error('FAIL [validate-crosswalk]: Crosswalk validation failed:');
  if (oscalVersion !== '1.1.2') {
    console.error(`  - Expected oscal_version 1.1.2, got "${oscalVersion}"`);
  }
  if (missingDomains.length > 0) {
    console.error(`  - Missing control domains: ${missingDomains.join(', ')}`);
  }
  if (missingFrameworks.length > 0) {
    console.error(`  - Missing core frameworks: ${missingFrameworks.join(', ')}`);
  }
  process.exit(1);
}

console.log(
  `PASS [validate-crosswalk]: Verified ${mappingCount} crosswalk entries spanning ${domainsFound.size}/10 domains and ${frameworksFound.size} frameworks (OSCAL ${oscalVersion}).`
);
