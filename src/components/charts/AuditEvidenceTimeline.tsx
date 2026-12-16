import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { 
  ShieldCheck, 
  Lock, 
  Cpu, 
  Binary, 
  Clock, 
  CheckCircle2, 
  Filter, 
  Download, 
  RefreshCw, 
  ExternalLink,
  Search,
  Key
} from 'lucide-react';
import { useGovernance } from '../../context/GovernanceContext.tsx';

export interface AuditAttestationEvent {
  id: string;
  timestamp: string; // ISO or label
  timestampEpoch: number;
  type: 'WORM_BLOCK' | 'TEE_QUOTE' | 'ZKML_PROOF' | 'PQC_ROTATION' | 'REGO_AUDIT';
  title: string;
  digest: string;
  signatory: string;
  status: 'VERIFIED' | 'ANCHORED' | 'VALID' | 'SCHEDULED';
  details: string;
  blockHeight?: number;
  hardwareEnclave?: string;
  pqcAlgorithm: string;
}

const DEFAULT_ATTESTATION_EVENTS: AuditAttestationEvent[] = [
  {
    id: 'EVT-101',
    timestamp: '2026-10-20 03:15:00 UTC',
    timestampEpoch: new Date('2026-10-20T03:15:00Z').getTime(),
    type: 'WORM_BLOCK',
    title: 'WORM Merkle-DAG Block #1849200 Anchor',
    digest: '0x1a8f9024bc99e123aa4567890123456789abcdef0123456789abcdef01234567',
    signatory: 'Supervisory Node Alpha-1',
    status: 'ANCHORED',
    details: '148 regulatory telemetry records sealed with NIST FIPS 204 ML-DSA-65 signature.',
    blockHeight: 1849200,
    pqcAlgorithm: 'ML-DSA-65'
  },
  {
    id: 'EVT-102',
    timestamp: '2026-10-20 04:30:12 UTC',
    timestampEpoch: new Date('2026-10-20T04:30:12Z').getTime(),
    type: 'TEE_QUOTE',
    title: 'AMD SEV-SNP Remote Attestation Quote',
    digest: '0x49c98ef0123456789abcdef0123456789abcdef0123456789abcdef01234567a',
    signatory: 'RTEE Node SGX3-SEV-01',
    status: 'VERIFIED',
    details: 'Hardware Root-of-Trust quote verified. PCR digests 0-7 match golden reference image.',
    hardwareEnclave: 'AMD SEV-SNP (EPYC 9654)',
    pqcAlgorithm: 'ML-KEM-768'
  },
  {
    id: 'EVT-103',
    timestamp: '2026-10-20 05:45:00 UTC',
    timestampEpoch: new Date('2026-10-20T05:45:00Z').getTime(),
    type: 'ZKML_PROOF',
    title: 'SnarkPack 128:1 Batch Proof Aggregation',
    digest: '0xbc1142e098a7654321fedcba0987654321fedcba0987654321fedcba09876543',
    signatory: 'zkML Prover Pod Lunar-04',
    status: 'VALID',
    details: 'Halo2-KZG model weight parity proof covering 128 financial scoring inferences verified.',
    pqcAlgorithm: 'SLH-DSA-SHA2-128s'
  },
  {
    id: 'EVT-104',
    timestamp: '2026-10-20 06:20:45 UTC',
    timestampEpoch: new Date('2026-10-20T06:20:45Z').getTime(),
    type: 'REGO_AUDIT',
    title: 'OPA-Rego Cross-Border Gate Scan',
    digest: '0x7e8890abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123',
    signatory: 'Policy Gate Engine v3.2',
    status: 'VERIFIED',
    details: 'Evaluated 10 Control Domains against EU AI Act Art 9-15 & DORA Chapter II.',
    pqcAlgorithm: 'ML-DSA-65'
  },
  {
    id: 'EVT-105',
    timestamp: '2026-10-20 07:10:00 UTC',
    timestampEpoch: new Date('2026-10-20T07:10:00Z').getTime(),
    type: 'WORM_BLOCK',
    title: 'WORM Merkle-DAG Block #1849202 Seal',
    digest: '0x3d4e5f67890123456789abcdef0123456789abcdef0123456789abcdef012345',
    signatory: 'Supervisory Agent Omega-1',
    status: 'ANCHORED',
    details: 'Intermediate 24h evaluation window snapshot. Merkle root broadcast to peer nodes.',
    blockHeight: 1849202,
    pqcAlgorithm: 'ML-DSA-65'
  },
  {
    id: 'EVT-106',
    timestamp: '2026-10-20 08:00:00 UTC',
    timestampEpoch: new Date('2026-10-20T08:00:00Z').getTime(),
    type: 'PQC_ROTATION',
    title: 'Lattice Key Pair vkFMv2 → vkFMv3 Ratification',
    digest: '0x5566778899aabbccddeeff00112233445566778899aabbccddeeff0011223344',
    signatory: 'Quorum Key Custodian College',
    status: 'VALID',
    details: 'Scheduled rotation of ML-DSA-65 signing keys. 5-of-7 multi-sig threshold reached.',
    pqcAlgorithm: 'ML-DSA-65'
  },
  {
    id: 'EVT-107',
    timestamp: '2026-10-20 08:45:30 UTC',
    timestampEpoch: new Date('2026-10-20T08:45:30Z').getTime(),
    type: 'TEE_QUOTE',
    title: 'Intel TDX Enclave Remote Attestation',
    digest: '0xaa112233445566778899aabbccddeeff00112233445566778899aabbccddeeff',
    signatory: 'RTEE Node TDX-Orbital-02',
    status: 'VERIFIED',
    details: 'Trusted Domain Extensions quote verified by independent verifier enclave.',
    hardwareEnclave: 'Intel TDX (Xeon 8490H)',
    pqcAlgorithm: 'ML-KEM-768'
  },
  {
    id: 'EVT-108',
    timestamp: '2026-10-20 09:00:00 UTC',
    timestampEpoch: new Date('2026-10-20T09:00:00Z').getTime(),
    type: 'WORM_BLOCK',
    title: 'Final 24h WORM Merkle-DAG Block #1849204',
    digest: '0x8f2e9a71b4c3e80d21a9f0e4b8d7c6b5a4938271605e4d3c2b1a0f9e8d7c6b5a',
    signatory: 'Supervisory Agent Omega-1',
    status: 'ANCHORED',
    details: 'Filing SGR-028 cycle seal. Zero branch divergences recorded over evaluation window.',
    blockHeight: 1849204,
    pqcAlgorithm: 'ML-DSA-65'
  }
];

export const AuditEvidenceTimeline: React.FC = () => {
  const { triggerExportToast } = useGovernance();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [events] = useState<AuditAttestationEvent[]>(DEFAULT_ATTESTATION_EVENTS);
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [activeEvent, setActiveEvent] = useState<AuditAttestationEvent | null>(DEFAULT_ATTESTATION_EVENTS[DEFAULT_ATTESTATION_EVENTS.length - 1]);
  const [searchQuery, setSearchQuery] = useState('');

  // Filter events
  const filteredEvents = events.filter(evt => {
    if (selectedType !== 'ALL' && evt.type !== selectedType) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        evt.title.toLowerCase().includes(q) ||
        evt.digest.toLowerCase().includes(q) ||
        evt.signatory.toLowerCase().includes(q) ||
        evt.details.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleExportCsv = () => {
    const headers = ['Event ID', 'Timestamp (UTC)', 'Event Type', 'Title', 'Status', 'Digest / Root Hash', 'Signatory', 'Hardware Enclave', 'PQC Algorithm', 'Details'];
    const rows = filteredEvents.map(e => [
      e.id,
      e.timestamp,
      e.type,
      `"${e.title.replace(/"/g, '""')}"`,
      e.status,
      e.digest,
      `"${e.signatory.replace(/"/g, '""')}"`,
      `"${(e.hardwareEnclave || 'N/A').replace(/"/g, '""')}"`,
      e.pqcAlgorithm,
      `"${e.details.replace(/"/g, '""')}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const filename = `GIEN-AuditEvidence-Timeline-${Date.now()}.csv`;
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    triggerExportToast('Audit Evidence Ledger Timeline', 'CSV', filename);
  };

  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = containerRef.current.clientWidth || 800;
    const height = 180;
    const margin = { top: 35, right: 40, bottom: 45, left: 40 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    svg.attr('viewBox', `0 0 ${width} ${height}`);

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    // Min & Max epoch
    const minEpoch = d3.min(events, d => d.timestampEpoch) || Date.now() - 6 * 3600 * 1000;
    const maxEpoch = d3.max(events, d => d.timestampEpoch) || Date.now();

    // Time scale
    const xScale = d3.scaleLinear()
      .domain([minEpoch - 30 * 60 * 1000, maxEpoch + 30 * 60 * 1000])
      .range([0, innerWidth]);

    // Format time axis
    const xAxis = d3.axisBottom(xScale)
      .ticks(Math.max(4, Math.floor(innerWidth / 120)))
      .tickFormat((d) => {
        const date = new Date(d as number);
        return `${date.getUTCHours().toString().padStart(2, '0')}:${date.getUTCMinutes().toString().padStart(2, '0')} UTC`;
      });

    // Draw main timeline track
    g.append('line')
      .attr('x1', 0)
      .attr('y1', innerHeight / 2)
      .attr('x2', innerWidth)
      .attr('y2', innerHeight / 2)
      .attr('stroke', '#374151')
      .attr('stroke-width', 3)
      .attr('stroke-linecap', 'round');

    // Draw glowing gradient line over track
    g.append('line')
      .attr('x1', 0)
      .attr('y1', innerHeight / 2)
      .attr('x2', innerWidth)
      .attr('y2', innerHeight / 2)
      .attr('stroke', '#6366f1')
      .attr('stroke-width', 2)
      .attr('stroke-opacity', 0.6)
      .attr('stroke-dasharray', '4 4');

    // Draw Axis
    g.append('g')
      .attr('transform', `translate(0, ${innerHeight + 10})`)
      .call(xAxis)
      .attr('color', '#6b7280')
      .call(gAxis => gAxis.select('.domain').attr('stroke', '#374151'))
      .call(gAxis => gAxis.selectAll('text').attr('fill', '#9ca3af').attr('font-size', '10px').attr('font-family', 'JetBrains Mono, monospace'));

    // Event color helper
    const getColor = (type: AuditAttestationEvent['type']) => {
      switch (type) {
        case 'WORM_BLOCK': return '#10b981'; // emerald
        case 'TEE_QUOTE': return '#06b6d4'; // cyan
        case 'ZKML_PROOF': return '#8b5cf6'; // purple
        case 'PQC_ROTATION': return '#f59e0b'; // amber
        case 'REGO_AUDIT': return '#ec4899'; // pink
        default: return '#6366f1';
      }
    };

    // Render nodes
    filteredEvents.forEach((evt, idx) => {
      const cx = xScale(evt.timestampEpoch);
      const cy = innerHeight / 2;
      const color = getColor(evt.type);
      const isSelected = activeEvent?.id === evt.id;

      const nodeGroup = g.append('g')
        .attr('class', 'timeline-node cursor-pointer')
        .on('click', () => {
          setActiveEvent(evt);
        });

      // Connecting stem
      const isAbove = idx % 2 === 0;
      const stemY = isAbove ? cy - 26 : cy + 26;

      nodeGroup.append('line')
        .attr('x1', cx)
        .attr('y1', cy)
        .attr('x2', cx)
        .attr('y2', stemY)
        .attr('stroke', color)
        .attr('stroke-width', 1.5)
        .attr('stroke-dasharray', isSelected ? 'none' : '2 2')
        .attr('opacity', isSelected ? 1 : 0.6);

      // Node Halo for selected
      if (isSelected) {
        nodeGroup.append('circle')
          .attr('cx', cx)
          .attr('cy', cy)
          .attr('r', 14)
          .attr('fill', color)
          .attr('fill-opacity', 0.25)
          .attr('stroke', color)
          .attr('stroke-width', 2);
      }

      // Main center dot
      nodeGroup.append('circle')
        .attr('cx', cx)
        .attr('cy', cy)
        .attr('r', isSelected ? 7 : 5)
        .attr('fill', color)
        .attr('stroke', '#030712')
        .attr('stroke-width', 2);

      // Label badge
      const labelText = evt.type === 'WORM_BLOCK' 
        ? `#${evt.blockHeight}`
        : evt.type.split('_')[0];

      const textY = isAbove ? stemY - 6 : stemY + 12;

      nodeGroup.append('text')
        .attr('x', cx)
        .attr('y', textY)
        .attr('text-anchor', 'middle')
        .attr('fill', isSelected ? '#ffffff' : color)
        .attr('font-size', '9px')
        .attr('font-weight', isSelected ? 'bold' : 'normal')
        .attr('font-family', 'JetBrains Mono, monospace')
        .text(labelText);
    });

  }, [filteredEvents, activeEvent]);

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
      {/* Title & Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Lock size={16} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white font-mono flex items-center gap-2">
              <span>Cryptographic Audit Evidence Timeline</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                D3 ENGINE
              </span>
            </h3>
            <p className="text-xs text-gray-400 font-mono">
              Chronological ledger blocks, remote TEE hardware quotes, and zkML mathematical proofs
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-950 hover:bg-gray-800 text-gray-300 border border-gray-700 text-xs font-mono font-semibold transition-colors"
            title="Export chronological audit ledger to CSV"
          >
            <Download size={13} className="text-indigo-400" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <div className="flex flex-wrap items-center gap-1 bg-gray-950 p-1 rounded-lg border border-gray-800">
          {[
            { id: 'ALL', label: 'All Evidence' },
            { id: 'WORM_BLOCK', label: 'WORM Seals', color: 'text-emerald-400' },
            { id: 'TEE_QUOTE', label: 'TEE Quotes', color: 'text-cyan-400' },
            { id: 'ZKML_PROOF', label: 'zkML Proofs', color: 'text-purple-400' },
            { id: 'PQC_ROTATION', label: 'PQC Rotations', color: 'text-amber-400' },
            { id: 'REGO_AUDIT', label: 'Rego Gates', color: 'text-pink-400' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setSelectedType(tab.id)}
              className={`px-2.5 py-1 rounded transition-colors ${
                selectedType === tab.id
                  ? 'bg-indigo-600 text-white font-bold'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <span className={tab.color}>{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="relative">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            placeholder="Search digests, signatories..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-gray-950 border border-gray-800 rounded-lg pl-8 pr-3 py-1 text-xs text-gray-200 placeholder-gray-500 font-mono focus:outline-none focus:border-indigo-500 w-52"
          />
        </div>
      </div>

      {/* Interactive D3 Canvas */}
      <div 
        ref={containerRef} 
        className="w-full bg-black/60 rounded-xl border border-gray-800 p-2 overflow-hidden relative"
      >
        <svg ref={svgRef} className="w-full h-44" />
      </div>

      {/* Selected Attestation Detail Inspector */}
      {activeEvent && (
        <div className="bg-gray-950 border border-indigo-500/30 rounded-xl p-4 font-mono text-xs space-y-3 animate-in fade-in duration-150">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-800 pb-2">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-bold text-[10px] uppercase border border-indigo-500/30">
                {activeEvent.type.replace('_', ' ')}
              </span>
              <h4 className="text-sm font-bold text-white font-sans">
                {activeEvent.title}
              </h4>
            </div>
            <div className="flex items-center gap-2 text-gray-400 text-[11px]">
              <Clock size={12} className="text-indigo-400" />
              <span>{activeEvent.timestamp}</span>
              <span className="text-emerald-400 font-bold px-1.5 py-0.2 rounded bg-emerald-500/10 border border-emerald-500/30">
                {activeEvent.status}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-[11px]">
            <div>
              <span className="text-gray-500 block">Signatory Node:</span>
              <span className="text-white font-semibold truncate block">{activeEvent.signatory}</span>
            </div>
            <div>
              <span className="text-gray-500 block">PQC Lattice Primitive:</span>
              <span className="text-indigo-400 font-bold truncate block">{activeEvent.pqcAlgorithm}</span>
            </div>
            <div>
              <span className="text-gray-500 block">Hardware / Enclave:</span>
              <span className="text-cyan-400 font-semibold truncate block">{activeEvent.hardwareEnclave || 'vTPM / Pure Lattice'}</span>
            </div>
            <div>
              <span className="text-gray-500 block">Block Height:</span>
              <span className="text-gray-300 font-semibold">{activeEvent.blockHeight ? `#${activeEvent.blockHeight}` : 'L2 Ephemeral'}</span>
            </div>
          </div>

          <div>
            <span className="text-gray-500 text-[10px] block mb-0.5">Cryptographic Digest / Merkle Leaf Hash:</span>
            <div className="bg-black p-2 rounded border border-gray-800 text-emerald-400 break-all select-all text-[11px]">
              {activeEvent.digest}
            </div>
          </div>

          <p className="text-gray-300 text-xs font-sans leading-relaxed pt-1">
            {activeEvent.details}
          </p>
        </div>
      )}
    </div>
  );
};
