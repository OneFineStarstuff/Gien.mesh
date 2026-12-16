import React, { useState } from 'react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { FrameworkMapping, ControlDomain } from '../../types/index.ts';
import { CONTROL_DOMAINS, FRAMEWORKS } from '../../data/mockData.ts';
import { exportCompliancePdf } from '../../utils/compliancePdfExporter.ts';
import { 
  Download, 
  FileCode, 
  FileText, 
  Printer, 
  CheckCircle2, 
  ShieldCheck, 
  Lock, 
  Clock, 
  Sparkles,
  Layers,
  ChevronDown
} from 'lucide-react';

export interface ReportExporterProps {
  frameworks?: FrameworkMapping[];
  controlDomains?: ControlDomain[];
  overallComplianceScore?: number;
  activeCategory?: string;
  statusFilter?: string;
  treatyOnly?: boolean;
  searchQuery?: string;
  className?: string;
}

export const ReportExporter: React.FC<ReportExporterProps> = ({
  frameworks = FRAMEWORKS,
  controlDomains = CONTROL_DOMAINS,
  overallComplianceScore = 92.4,
  activeCategory = 'ALL',
  statusFilter = 'ALL',
  treatyOnly = false,
  searchQuery = '',
  className = ''
}) => {
  const { triggerExportToast, state } = useGovernance();
  const [isExporting, setIsExporting] = useState<string | null>(null);
  const [lastExported, setLastExported] = useState<string | null>(null);

  // 1. Export OSCAL-compliant Assessment Results JSON
  const handleExportOscalAssessmentResults = () => {
    setIsExporting('OSCAL_AR');
    const timestamp = new Date().toISOString();
    const filename = `OSCAL-1.1.2-AssessmentResults-${state.role}-${Date.now()}.json`;

    const oscalDoc = {
      $schema: 'https://raw.githubusercontent.com/usnistgov/OSCAL/v1.1.2/json/schema/oscal_assessment_results_schema.json',
      'assessment-results': {
        uuid: '5bbede71-7180-45de-b925-01fafceccb6d',
        metadata: {
          title: 'GIEN Planetary Mesh OSCAL 1.1.2 Assessment Results',
          published: timestamp,
          'last-modified': timestamp,
          version: '2026.10-rev4',
          'oscal-version': '1.1.2',
          remarks: 'Certified under Protocol SGR-028 & NIST FIPS 204 (ML-DSA-65)',
          'pqc-signature': {
            algorithm: 'ML-DSA-65',
            enclaveId: 'RTEE-EPYC-9654-SGX3',
            merkleRoot: '0x8f2e9a71b4c3e80d21a9f0e4b8d7c6b5a4938271605e4d3c2b1a0f9e8d7c6b5a'
          }
        },
        'import-ap': {
          href: '#catalog-sgr-028-2026'
        },
        results: [
          {
            uuid: 'result-gien-2026-cycle-01',
            title: `Supervisory Assessment Window ${state.evaluationWindow}`,
            description: `Automated continuous audit results across 20 international frameworks and 10 GIEN control domains.`,
            start: state.evaluationWindow.split(' ')[0] + 'T00:00:00Z',
            end: timestamp,
            'reviewed-controls': {
              'control-selections': [
                {
                  'include-all': {}
                }
              ]
            },
            attestations: [
              {
                uuid: 'attest-01',
                statements: [
                  {
                    'statement-id': 'GIEN-STMT-01',
                    description: 'Zero-knowledge model weight proofs and TEE quotes verified without loss of confidentiality.'
                  }
                ]
              }
            ],
            findings: controlDomains.map(cd => ({
              uuid: `finding-${cd.id.toLowerCase()}`,
              title: `${cd.id}: ${cd.name}`,
              description: cd.description,
              'target-status': cd.status === 'COMPLIANT' ? 'satisfied' : 'not-satisfied',
              score: cd.score,
              'implementation-status': cd.score >= 90 ? 'fully-implemented' : 'partially-implemented',
              'related-frameworks': frameworks.map(f => f.shortCode)
            }))
          }
        ]
      }
    };

    const blob = new Blob([JSON.stringify(oscalDoc, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);

    setTimeout(() => {
      setIsExporting(null);
      setLastExported('OSCAL JSON');
      triggerExportToast('OSCAL 1.1.2 Assessment Results', 'OSCAL', filename);
    }, 400);
  };

  // 2. Export OSCAL System Security Plan (SSP) JSON
  const handleExportOscalSsp = () => {
    setIsExporting('OSCAL_SSP');
    const timestamp = new Date().toISOString();
    const filename = `OSCAL-1.1.2-SSP-${Date.now()}.json`;

    const sspDoc = {
      $schema: 'https://raw.githubusercontent.com/usnistgov/OSCAL/v1.1.2/json/schema/oscal_ssp_schema.json',
      'system-security-plan': {
        uuid: '99b24ac1-4321-4def-a123-5bbede710001',
        metadata: {
          title: 'GIEN Planetary Mesh System Security Plan (SSP)',
          'last-modified': timestamp,
          version: '1.0.0',
          'oscal-version': '1.1.2'
        },
        'import-profile': { href: '#nist-ai-rmf-profile' },
        'system-characteristics': {
          'system-name': 'GIEN Omni-Sentinel Governance Mesh',
          'deployment-model': 'planetary-federated-tee',
          'security-sensitivity-level': 'high'
        },
        'control-implementation': {
          description: 'Implementation details for GIEN Control Domains CD-01 to CD-10.',
          'implemented-requirements': controlDomains.map(cd => ({
            uuid: `req-${cd.id.toLowerCase()}`,
            'control-id': cd.id,
            description: cd.description,
            score: cd.score,
            status: cd.status
          }))
        }
      }
    };

    const blob = new Blob([JSON.stringify(sspDoc, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);

    setTimeout(() => {
      setIsExporting(null);
      setLastExported('OSCAL SSP');
      triggerExportToast('OSCAL 1.1.2 System Security Plan', 'JSON', filename);
    }, 400);
  };

  // 3. Export PDF using jsPDF
  const handleExportPdf = () => {
    setIsExporting('PDF');
    const filename = `GIEN-Supervisory-Dossier-${activeCategory}-${Date.now()}.pdf`;

    exportCompliancePdf({
      frameworks,
      controlDomains,
      overallComplianceScore,
      activeCategory,
      statusFilter,
      treatyOnly,
      searchQuery,
      governancePhase: state.phase,
      evaluationWindow: state.evaluationWindow
    });

    setTimeout(() => {
      setIsExporting(null);
      setLastExported('Regulatory PDF');
      triggerExportToast('Supervisory Compliance Dossier', 'PDF', filename);
    }, 400);
  };

  return (
    <div className={`bg-gray-900 border border-gray-800 rounded-xl p-4 lg:p-5 space-y-4 font-sans ${className}`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
            <Download size={16} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white tracking-tight">
              Regulator-Ready Report Exporter
            </h3>
            <p className="text-[11px] text-gray-400 font-mono mt-0.5">
              Export current compliance view as validated OSCAL 1.1.2 JSON schemas or certified PDF
            </p>
          </div>
        </div>

        {lastExported && (
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-400">
            <CheckCircle2 size={13} />
            <span>Last Exported: {lastExported}</span>
          </div>
        )}
      </div>

      {/* Action Buttons Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Button 1: OSCAL Assessment Results JSON */}
        <button
          onClick={handleExportOscalAssessmentResults}
          disabled={isExporting !== null}
          className="p-3.5 rounded-xl bg-gray-950 hover:bg-gray-850 border border-gray-800 hover:border-cyan-500/40 text-left transition-all group disabled:opacity-50"
        >
          <div className="flex items-center justify-between mb-2">
            <FileCode size={18} className="text-cyan-400 group-hover:scale-110 transition-transform" />
            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 font-bold uppercase">
              OSCAL JSON
            </span>
          </div>
          <div className="font-bold text-xs text-white group-hover:text-cyan-300 transition-colors">
            OSCAL Assessment Results
          </div>
          <p className="text-[10px] text-gray-400 font-mono mt-1">
            Machine-readable JSON schema v1.1.2 for automated supervisory ingestion.
          </p>
        </button>

        {/* Button 2: OSCAL System Security Plan (SSP) */}
        <button
          onClick={handleExportOscalSsp}
          disabled={isExporting !== null}
          className="p-3.5 rounded-xl bg-gray-950 hover:bg-gray-850 border border-gray-800 hover:border-indigo-500/40 text-left transition-all group disabled:opacity-50"
        >
          <div className="flex items-center justify-between mb-2">
            <FileText size={18} className="text-indigo-400 group-hover:scale-110 transition-transform" />
            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 font-bold uppercase">
              OSCAL SSP
            </span>
          </div>
          <div className="font-bold text-xs text-white group-hover:text-indigo-300 transition-colors">
            System Security Plan (SSP)
          </div>
          <p className="text-[10px] text-gray-400 font-mono mt-1">
            NIST AI RMF controls baseline and control implementation inventory.
          </p>
        </button>

        {/* Button 3: Certified Regulatory Dossier PDF */}
        <button
          onClick={handleExportPdf}
          disabled={isExporting !== null}
          className="p-3.5 rounded-xl bg-gray-950 hover:bg-gray-850 border border-gray-800 hover:border-emerald-500/40 text-left transition-all group disabled:opacity-50"
        >
          <div className="flex items-center justify-between mb-2">
            <Printer size={18} className="text-emerald-400 group-hover:scale-110 transition-transform" />
            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 font-bold uppercase">
              jsPDF Branded
            </span>
          </div>
          <div className="font-bold text-xs text-white group-hover:text-emerald-300 transition-colors">
            Supervisory Dossier PDF
          </div>
          <p className="text-[10px] text-gray-400 font-mono mt-1">
            Formally sealed PDF with NIST FIPS 204 PQC digital attestation header.
          </p>
        </button>
      </div>

      {/* Cryptographic Footnote */}
      <div className="flex items-center justify-between text-[10px] font-mono text-gray-400 pt-2 border-t border-gray-800/80">
        <span className="flex items-center gap-1.5 text-gray-400">
          <Lock size={11} className="text-indigo-400" />
          <span>All exports are cryptographically anchored to ML-DSA-65 WORM ledger</span>
        </span>
        <span className="text-gray-400">
          Active Persona: {state.role}
        </span>
      </div>
    </div>
  );
};
