import { seededHex } from './prng.ts';

export interface CrosswalkEntry {
  domain_id: string;
  domain_name: string;
  framework_id: string;
  framework_name: string;
  oscal_control_id: string;
  article_ref: string;
  opa_package: string;
  status: string;
}

export interface ParsedCrosswalk {
  schema: string;
  oscal_version: string;
  pqc_standard: string;
  mappings: CrosswalkEntry[];
}

export interface CrosswalkValidationReport {
  valid: boolean;
  totalMappings: number;
  coveredDomains: string[];
  missingDomains: string[];
  coveredFrameworks: string[];
  missingRequiredFrameworks: string[];
  errors: string[];
  digest: string;
}

export const REQUIRED_DOMAINS = [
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

export const REQUIRED_CORE_FRAMEWORKS = [
  'EU_AI_ACT',
  'NIST_AI_RMF',
  'BASEL_IV',
  'DORA',
  'CFE_1_0',
  'PROTOCOL_SGR_028',
];

function unquoteYamlValue(raw: string): string {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

export function parseCrosswalkYaml(yamlText: string): ParsedCrosswalk {
  const result: ParsedCrosswalk = {
    schema: '',
    oscal_version: '',
    pqc_standard: '',
    mappings: [],
  };

  let inMappings = false;
  let current: Partial<CrosswalkEntry> | null = null;

  for (const rawLine of yamlText.split(/\r?\n/)) {
    const line = rawLine.replace(/\s+#.*$/, '');
    if (!line.trim() || line.trim().startsWith('#')) continue;

    if (!inMappings) {
      if (line.trim() === 'mappings:') {
        inMappings = true;
        continue;
      }
      const colonIdx = line.indexOf(':');
      if (colonIdx !== -1) {
        const key = line.slice(0, colonIdx).trim();
        const val = unquoteYamlValue(line.slice(colonIdx + 1));
        if (key === 'schema') result.schema = val;
        if (key === 'oscal_version') result.oscal_version = val;
        if (key === 'pqc_standard') result.pqc_standard = val;
      }
      continue;
    }

    const trimmed = line.trim();
    if (trimmed.startsWith('- ')) {
      if (current && current.domain_id) {
        result.mappings.push(current as CrosswalkEntry);
      }
      current = {};
      const rest = trimmed.slice(2);
      const colonIdx = rest.indexOf(':');
      if (colonIdx !== -1) {
        const key = rest.slice(0, colonIdx).trim() as keyof CrosswalkEntry;
        current[key] = unquoteYamlValue(rest.slice(colonIdx + 1));
      }
    } else if (current) {
      const colonIdx = trimmed.indexOf(':');
      if (colonIdx !== -1) {
        const key = trimmed.slice(0, colonIdx).trim() as keyof CrosswalkEntry;
        current[key] = unquoteYamlValue(trimmed.slice(colonIdx + 1));
      }
    }
  }

  if (current && current.domain_id) {
    result.mappings.push(current as CrosswalkEntry);
  }

  return result;
}

export function validateCrosswalkCoverage(yamlText: string): CrosswalkValidationReport {
  const parsed = parseCrosswalkYaml(yamlText);
  const errors: string[] = [];

  if (!parsed.schema) errors.push('Missing top-level schema declaration.');
  if (parsed.oscal_version !== '1.1.2') {
    errors.push(`Expected oscal_version 1.1.2, got "${parsed.oscal_version || 'none'}".`);
  }

  const coveredDomainSet = new Set<string>();
  const coveredFrameworkSet = new Set<string>();

  parsed.mappings.forEach((entry, idx) => {
    if (!entry.domain_id) errors.push(`Entry #${idx + 1}: missing domain_id.`);
    if (!entry.framework_id) errors.push(`Entry #${idx + 1}: missing framework_id.`);
    if (!entry.oscal_control_id) errors.push(`Entry #${idx + 1}: missing oscal_control_id.`);
    if (!entry.opa_package) errors.push(`Entry #${idx + 1}: missing opa_package.`);
    if (entry.domain_id) coveredDomainSet.add(entry.domain_id);
    if (entry.framework_id) coveredFrameworkSet.add(entry.framework_id);
  });

  const missingDomains = REQUIRED_DOMAINS.filter(d => !coveredDomainSet.has(d));
  const missingRequiredFrameworks = REQUIRED_CORE_FRAMEWORKS.filter(
    f => !coveredFrameworkSet.has(f)
  );

  if (missingDomains.length > 0) {
    errors.push(`Uncovered GIEN Control Domains: ${missingDomains.join(', ')}`);
  }
  if (missingRequiredFrameworks.length > 0) {
    errors.push(
      `Missing mandatory core regulatory frameworks: ${missingRequiredFrameworks.join(', ')}`
    );
  }

  const digest = `sha256:${seededHex(
    32,
    `${parsed.schema}:${parsed.oscal_version}:${parsed.mappings.length}:${Array.from(coveredDomainSet).join(',')}`
  )}`;

  return {
    valid: errors.length === 0,
    totalMappings: parsed.mappings.length,
    coveredDomains: Array.from(coveredDomainSet).sort(),
    missingDomains,
    coveredFrameworks: Array.from(coveredFrameworkSet).sort(),
    missingRequiredFrameworks,
    errors,
    digest,
  };
}
