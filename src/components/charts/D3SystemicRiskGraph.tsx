import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import {
  buildRiskConstellationGraph,
  ConstellationClusterMode,
  ConstellationNode,
  ConstellationLink,
  getClusterCatalogForMode,
  getClusterMetaForNode,
} from '../../utils/riskConstellationGraph.ts';
import {
  exportConstellationAsPng,
  exportConstellationAsSvg,
} from '../../utils/constellationExporter.ts';
import { StatusBadge } from '../common/StatusBadge.tsx';
import { RiskConstellationWalkthroughModal } from './RiskConstellationWalkthroughModal.tsx';
import { ConstellationWalkthroughAction } from '../../utils/riskConstellationWalkthrough.ts';
import {
  Activity,
  Compass,
  Download,
  Image as ImageIcon,
  Layers,
  RotateCcw,
  Sparkles,
  Network,
  X,
  CheckCircle2,
  KeyRound,
} from 'lucide-react';

export const D3SystemicRiskGraph: React.FC = () => {
  const {
    liveRiskIndices,
    resolvedTheme,
    triggerExportToast,
    discoverGameSecret,
    gameScoreState,
  } = useGovernance();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const simulationRef = useRef<d3.Simulation<ConstellationNode, ConstellationLink> | null>(null);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>('S_sys');
  const [selectedLink, setSelectedLink] = useState<{
    source: string;
    target: string;
    weight: number;
    edgeKind: string;
    label: string;
  } | null>(null);
  const [filterType, setFilterType] = useState<'ALL' | 'INDEX' | 'DOMAIN'>('ALL');
  const [clusterMode, setClusterMode] = useState<ConstellationClusterMode>('NONE');
  const [layoutVersion, setLayoutVersion] = useState<number>(0);
  const [walkthroughOpen, setWalkthroughOpen] = useState<boolean>(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [secretBanner, setSecretBanner] = useState<string | null>(null);

  const handleApplyWalkthroughAction = (action: ConstellationWalkthroughAction) => {
    if (action.filterType) {
      setFilterType(action.filterType);
    }
    if (typeof action.clusterByDomain === 'boolean') {
      setClusterMode(action.clusterByDomain ? 'DOMAIN' : 'NONE');
    }
    if (action.selectNodeId) {
      setSelectedNodeId(action.selectNodeId);
    }
    if (action.resetLayout) {
      setLayoutVersion(v => v + 1);
    }
  };

  // Build latest graph topology from live telemetry
  const graphData = useMemo(
    () => buildRiskConstellationGraph(liveRiskIndices),
    [liveRiskIndices]
  );

  // Keep a lookup of live nodes & edges for the inspector panel
  const selectedNode = useMemo(
    () => graphData.nodes.find(n => n.id === selectedNodeId) ?? null,
    [graphData.nodes, selectedNodeId]
  );

  const connectedLinks = useMemo(() => {
    if (!selectedNodeId) return [];
    return graphData.links
      .filter(l => {
        const s = typeof l.source === 'string' ? l.source : l.source.id;
        const t = typeof l.target === 'string' ? l.target : l.target.id;
        return s === selectedNodeId || t === selectedNodeId;
      })
      .map(l => {
        const s = typeof l.source === 'string' ? l.source : l.source.id;
        const t = typeof l.target === 'string' ? l.target : l.target.id;
        return {
          peer: s === selectedNodeId ? t : s,
          weight: l.weight,
          edgeKind: l.edgeKind,
          label: l.label,
        };
      });
  }, [graphData.links, selectedNodeId]);

  const latestGraphDataRef = useRef(graphData);
  latestGraphDataRef.current = graphData;
  const selectedNodeIdRef = useRef<string | null>(selectedNodeId);
  selectedNodeIdRef.current = selectedNodeId;

  useEffect(() => {
    if (!svgRef.current) return;

    const currentGraphData = latestGraphDataRef.current;
    const width = 860;
    const height = 520;

    d3.select(svgRef.current).selectAll('*').remove();

    const allowedIds = new Set(
      currentGraphData.nodes
        .filter(n => filterType === 'ALL' || n.type === filterType)
        .map(n => n.id)
    );

    const nodes: ConstellationNode[] = currentGraphData.nodes
      .filter(n => allowedIds.has(n.id))
      .map(n => ({ ...n, contributingFactors: [...n.contributingFactors] }));

    const links: ConstellationLink[] = currentGraphData.links
      .filter(l => {
        const s = typeof l.source === 'string' ? l.source : l.source.id;
        const t = typeof l.target === 'string' ? l.target : l.target.id;
        return allowedIds.has(s) && allowedIds.has(t);
      })
      .map(l => ({ ...l }));

    const svg = d3
      .select(svgRef.current)
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('preserveAspectRatio', 'xMidYMid meet');

    const g = svg.append('g').attr('class', 'graph-container');

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.55, 2.8])
      .on('zoom', event => {
        g.attr('transform', event.transform);
      });

    svg.call(zoom);

    // Cluster halos when any dynamic clustering mode is active
    const activeClusters = getClusterCatalogForMode(clusterMode);
    if (clusterMode !== 'NONE' && activeClusters.length > 0) {
      const clusterGroup = g.append('g').attr('class', 'domain-clusters');
      activeClusters.forEach(cluster => {
        const cx = width * cluster.anchorXRatio;
        const cy = height * cluster.anchorYRatio;
        clusterGroup
          .append('circle')
          .attr('cx', cx)
          .attr('cy', cy)
          .attr('r', 124)
          .attr('fill', cluster.color)
          .attr('fill-opacity', resolvedTheme === 'light' ? 0.1 : 0.06)
          .attr('stroke', cluster.color)
          .attr('stroke-opacity', 0.5)
          .attr('stroke-width', 1.5)
          .attr('stroke-dasharray', '6 4');

        clusterGroup
          .append('text')
          .attr('x', cx)
          .attr('y', cy - 104)
          .attr('text-anchor', 'middle')
          .attr('fill', cluster.color)
          .attr('font-size', '10px')
          .attr('font-weight', 'bold')
          .attr('font-family', 'JetBrains Mono, monospace')
          .text(cluster.label);
      });
    }

    const simulation = d3
      .forceSimulation<ConstellationNode>(nodes)
      .alphaDecay(0.05)
      .force(
        'link',
        d3
          .forceLink<ConstellationNode, ConstellationLink>(links)
          .id(d => d.id)
          .distance(d => (d.edgeKind === 'CONTAGION' ? 92 : 108))
          .strength(d => (clusterMode !== 'NONE' ? 0.25 : Math.max(0.3, d.weight * 0.6)))
      )
      .force('charge', d3.forceManyBody().strength(clusterMode !== 'NONE' ? -155 : -245))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force(
        'collision',
        d3.forceCollide<ConstellationNode>().radius(d => d.value + 11)
      );

    if (clusterMode !== 'NONE') {
      simulation
        .force(
          'clusterX',
          d3
            .forceX<ConstellationNode>(d => {
              const meta = getClusterMetaForNode(d, clusterMode);
              return width * (meta?.anchorXRatio ?? 0.5);
            })
            .strength(0.65)
        )
        .force(
          'clusterY',
          d3
            .forceY<ConstellationNode>(d => {
              const meta = getClusterMetaForNode(d, clusterMode);
              return height * (meta?.anchorYRatio ?? 0.5);
            })
            .strength(0.65)
        );
    }

    simulationRef.current = simulation;

    const contagionEdgeColor = resolvedTheme === 'light' ? '#0284c7' : '#38bdf8';
    const couplingEdgeColor = resolvedTheme === 'light' ? '#94a3b8' : '#475569';
    const edgeLabelColor = resolvedTheme === 'light' ? '#0369a1' : '#7dd3fc';
    const selectedRingColor = resolvedTheme === 'light' ? '#0f172a' : '#ffffff';

    // Render edges
    const linkGroup = g.append('g').attr('class', 'links');
    const link = linkGroup
      .selectAll('line')
      .data(links)
      .enter()
      .append('line')
      .attr('stroke', d => (d.edgeKind === 'CONTAGION' ? contagionEdgeColor : couplingEdgeColor))
      .attr('stroke-opacity', d => (d.edgeKind === 'CONTAGION' ? 0.68 : 0.45))
      .attr('stroke-width', d => Math.max(1.4, d.weight * 3.4))
      .attr('stroke-dasharray', d => (d.edgeKind === 'CONTROL_COUPLING' ? '4 3' : 'none'))
      .attr('cursor', 'pointer')
      .on('mouseenter', (event: MouseEvent, d: ConstellationLink) => {
        d3.select(event.currentTarget as SVGElement)
          .attr('stroke', selectedRingColor)
          .attr('stroke-opacity', 1)
          .attr('stroke-width', 4);
        const srcId = typeof d.source === 'object' ? d.source.id : d.source;
        const tgtId = typeof d.target === 'object' ? d.target.id : d.target;
        setSelectedLink({
          source: srcId,
          target: tgtId,
          weight: d.weight,
          edgeKind: d.edgeKind,
          label: d.label,
        });
      })
      .on('mouseleave', (event: MouseEvent, d: ConstellationLink) => {
        d3.select(event.currentTarget as SVGElement)
          .attr('stroke', d.edgeKind === 'CONTAGION' ? contagionEdgeColor : couplingEdgeColor)
          .attr('stroke-opacity', d.edgeKind === 'CONTAGION' ? 0.68 : 0.45)
          .attr('stroke-width', Math.max(1.4, d.weight * 3.4));
      });

    // Edge weight badges on CONTAGION links
    const edgeLabels = g
      .append('g')
      .attr('class', 'edge-weights')
      .selectAll('text')
      .data(links.filter(l => l.edgeKind === 'CONTAGION'))
      .enter()
      .append('text')
      .text(d => `r=${d.weight.toFixed(2)}`)
      .attr('font-size', '8.5px')
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('fill', edgeLabelColor)
      .attr('text-anchor', 'middle')
      .attr('pointer-events', 'none');

    // Render node groups
    const node = g
      .append('g')
      .attr('class', 'nodes')
      .selectAll('g')
      .data(nodes)
      .enter()
      .append('g')
      .attr('data-testid', d => `constellation-node-${d.id}`)
      .attr('role', 'button')
      .attr('tabindex', 0)
      .attr('aria-label', d => `${d.name} (${d.status})`)
      .attr('cursor', 'grab')
      .call(
        d3
          .drag<SVGGElement, ConstellationNode>()
          .on('start', (event, d) => {
            if (!event.active) simulation.alphaTarget(0.35).restart();
            d.fx = d.x;
            d.fy = d.y;
          })
          .on('drag', (event, d) => {
            d.fx = event.x;
            d.fy = event.y;
          })
          .on('end', (event, d) => {
            if (!event.active) simulation.alphaTarget(0);
            d.fx = null;
            d.fy = null;
          })
      );

    // Outer ring for elevated/critical nodes
    node
      .filter(d => d.status === 'ELEVATED' || d.status === 'CRITICAL')
      .append('circle')
      .attr('class', 'status-halo-circle')
      .attr('r', d => d.value + 5)
      .attr('fill', 'none')
      .attr('stroke', d => (d.status === 'CRITICAL' ? '#ef4444' : '#f59e0b'))
      .attr('stroke-width', 1.6)
      .attr('stroke-dasharray', '3 2')
      .attr('opacity', 0.9);

    // Main node circle
    node
      .append('circle')
      .attr('class', 'main-node-circle')
      .attr('r', d => d.value)
      .attr('fill', d => {
        if (clusterMode !== 'NONE') {
          const meta = getClusterMetaForNode(d, clusterMode);
          return d.type === 'INDEX'
            ? (meta?.color ?? '#4f46e5')
            : resolvedTheme === 'light'
            ? '#1e293b'
            : '#0f172a';
        }
        if (d.type === 'INDEX') {
          if (d.status === 'CRITICAL') return '#dc2626';
          if (d.status === 'ELEVATED') return '#d97706';
          return '#4f46e5';
        }
        return d.status === 'COMPLIANT' ? '#0f766e' : '#1e293b';
      })
      .attr('stroke', d => {
        if (d.id === selectedNodeIdRef.current) return selectedRingColor;
        if (clusterMode !== 'NONE') {
          return getClusterMetaForNode(d, clusterMode)?.color ?? '#64748b';
        }
        if (d.type === 'INDEX') {
          if (d.status === 'CRITICAL') return '#fca5a5';
          if (d.status === 'ELEVATED') return '#fcd34d';
          return '#a5b4fc';
        }
        return d.status === 'COMPLIANT' ? '#2dd4bf' : '#64748b';
      })
      .attr('stroke-width', d => (d.id === selectedNodeIdRef.current ? 3 : 2));

    // Node labels
    node
      .append('text')
      .text(d => d.symbol)
      .attr('text-anchor', 'middle')
      .attr('dy', '.35em')
      .attr('fill', '#ffffff')
      .attr('font-size', d => (d.symbol.length > 6 ? '8px' : '9.5px'))
      .attr('font-weight', 'bold')
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('pointer-events', 'none');

    node.on('click', (_event, d) => {
      setSelectedNodeId(d.id);
    });

    node.on('keydown', (event: KeyboardEvent, d) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        setSelectedNodeId(d.id);
      }
    });

    node.on('mouseenter', (event: MouseEvent) => {
      d3.select(event.currentTarget as SVGGElement)
        .select('circle.main-node-circle')
        .attr('stroke', selectedRingColor)
        .attr('stroke-width', 3.5);
    });

    node.on('mouseleave', (event: MouseEvent, d: ConstellationNode) => {
      d3.select(event.currentTarget as SVGGElement)
        .select('circle.main-node-circle')
        .attr(
          'stroke',
          d.id === selectedNodeIdRef.current
            ? selectedRingColor
            : clusterMode !== 'NONE'
            ? (getClusterMetaForNode(d, clusterMode)?.color ?? '#64748b')
            : d.type === 'INDEX'
            ? d.status === 'CRITICAL'
              ? '#fca5a5'
              : d.status === 'ELEVATED'
              ? '#fcd34d'
              : '#a5b4fc'
            : d.status === 'COMPLIANT'
            ? '#2dd4bf'
            : '#64748b'
        )
        .attr('stroke-width', d.id === selectedNodeIdRef.current ? 3 : 2);
    });

    // Warm up simulation so layout stabilizes immediately and stops cleanly until dragged
    simulation.alpha(1);
    for (let i = 0; i < 160; i++) {
      simulation.tick();
    }

    const updatePositions = () => {
      link
        .attr('x1', d => (d.source as ConstellationNode).x ?? 0)
        .attr('y1', d => (d.source as ConstellationNode).y ?? 0)
        .attr('x2', d => (d.target as ConstellationNode).x ?? 0)
        .attr('y2', d => (d.target as ConstellationNode).y ?? 0);

      edgeLabels
        .attr('x', d => (((d.source as ConstellationNode).x ?? 0) + ((d.target as ConstellationNode).x ?? 0)) / 2)
        .attr('y', d => (((d.source as ConstellationNode).y ?? 0) + ((d.target as ConstellationNode).y ?? 0)) / 2 - 4);

      node.attr('transform', d => `translate(${d.x ?? 0},${d.y ?? 0})`);
    };

    updatePositions();
    simulation.stop();
    simulation.on('tick', updatePositions);

    return () => {
      simulation.stop();
    };
  }, [filterType, clusterMode, layoutVersion, resolvedTheme]);

  // Update selection ring & live status colors/correlations in-place without resetting layout
  useEffect(() => {
    if (!svgRef.current) return;
    const nodeById = new Map(graphData.nodes.map(n => [n.id, n]));
    const svg = d3.select(svgRef.current);
    const selectedRingColor = resolvedTheme === 'light' ? '#0f172a' : '#ffffff';

    svg.selectAll<SVGGElement, ConstellationNode>('g.nodes > g').each(function (d) {
      const live = nodeById.get(d.id);
      if (live) {
        d.status = live.status;
        d.liveMetricValue = live.liveMetricValue;
      }
      const isSelected = d.id === selectedNodeId;
      d3.select(this)
        .attr('aria-label', `${d.name} (${d.status})`)
        .select('circle.main-node-circle')
        .attr('fill', () => {
          if (clusterMode !== 'NONE') {
            return d.type === 'INDEX'
              ? (getClusterMetaForNode(d, clusterMode)?.color ?? '#4f46e5')
              : resolvedTheme === 'light'
              ? '#1e293b'
              : '#0f172a';
          }
          if (d.type === 'INDEX') {
            if (d.status === 'CRITICAL') return '#dc2626';
            if (d.status === 'ELEVATED') return '#d97706';
            return '#4f46e5';
          }
          return d.status === 'COMPLIANT' ? '#0f766e' : '#1e293b';
        })
        .attr('stroke', () => {
          if (isSelected) return selectedRingColor;
          if (clusterMode !== 'NONE') {
            return getClusterMetaForNode(d, clusterMode)?.color ?? '#64748b';
          }
          if (d.type === 'INDEX') {
            if (d.status === 'CRITICAL') return '#fca5a5';
            if (d.status === 'ELEVATED') return '#fcd34d';
            return '#a5b4fc';
          }
          return d.status === 'COMPLIANT' ? '#2dd4bf' : '#64748b';
        })
        .attr('stroke-width', isSelected ? 3 : 2);
    });
  }, [selectedNodeId, graphData, clusterMode, resolvedTheme]);

  const handleExportSvg = () => {
    const filename = exportConstellationAsSvg(svgRef.current, {
      clusterMode,
      filterType,
      theme: resolvedTheme,
      nodeCount: graphData.nodes.length,
      linkCount: graphData.links.length,
    });
    setExportStatus(`Exported briefing vector: ${filename}`);
    triggerExportToast('Risk Constellation SVG Briefing Graphic', 'JSON', filename);
  };

  const handleExportPng = async () => {
    const filename = await exportConstellationAsPng(svgRef.current, {
      clusterMode,
      filterType,
      theme: resolvedTheme,
      nodeCount: graphData.nodes.length,
      linkCount: graphData.links.length,
    });
    setExportStatus(`Exported 2x HiDPI PNG graphic: ${filename}`);
    triggerExportToast('Risk Constellation PNG Briefing Graphic', 'PDF', filename);
  };

  const handleSecretSigilClick = () => {
    const res = discoverGameSecret('SECRET_CONSTELLATION_CORE');
    if (res.newlyDiscovered) {
      setSecretBanner(`Eigen-Contagion Core Secret Unlocked (+${res.pointsAwarded} Game Points)!`);
    } else {
      setSecretBanner('Eigen-Contagion Core Anomaly already verified in your Game Score.');
    }
  };

  return (
    <div
      data-testid="d3-risk-constellation-container"
      className="bg-gray-950 border border-gray-800 rounded-xl p-5 space-y-4 relative overflow-hidden"
    >
      {/* Header & Controls */}
      <div className="flex flex-col 2xl:flex-row justify-between 2xl:items-center gap-3 pb-3 border-b border-gray-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
              <Network size={18} className="text-cyan-400" />
              <span>Interactive Risk Constellation (D3.js Force Graph)</span>
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
              12 INDICES + 10 DOMAINS
            </span>
          </div>
          <p className="text-xs text-gray-400 font-mono mt-0.5">
            Drag nodes to perturb equilibrium. Click any risk index or control domain to inspect contributing factors. Edge labels show live contagion correlation (r).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          {/* Node Type Filter */}
          <div className="flex items-center bg-gray-900 p-1 rounded-lg border border-gray-800">
            <button
              type="button"
              onClick={() => setFilterType('ALL')}
              className={`px-2 py-1 rounded transition-colors ${
                filterType === 'ALL' ? 'bg-indigo-600 text-white font-bold' : 'text-gray-400 hover:text-white'
              }`}
            >
              All (22)
            </button>
            <button
              type="button"
              onClick={() => setFilterType('INDEX')}
              className={`px-2 py-1 rounded transition-colors ${
                filterType === 'INDEX' ? 'bg-indigo-600 text-white font-bold' : 'text-gray-400 hover:text-white'
              }`}
            >
              Indices (12)
            </button>
            <button
              type="button"
              onClick={() => setFilterType('DOMAIN')}
              className={`px-2 py-1 rounded transition-colors ${
                filterType === 'DOMAIN' ? 'bg-teal-600 text-white font-bold' : 'text-gray-400 hover:text-white'
              }`}
            >
              Domains (10)
            </button>
          </div>

          {/* Dynamic Clustering Controls (Domain / Sector / Compliance Tier) */}
          <div className="flex flex-wrap items-center gap-1 bg-gray-900 p-1 rounded-lg border border-gray-800">
            <button
              type="button"
              data-testid="cluster-mode-NONE"
              aria-pressed={clusterMode === 'NONE'}
              onClick={() => setClusterMode('NONE')}
              className={`px-2 py-1 rounded transition-colors ${
                clusterMode === 'NONE' ? 'bg-indigo-600 text-white font-bold' : 'text-gray-400 hover:text-white'
              }`}
            >
              Free Force
            </button>
            <button
              type="button"
              data-testid="toggle-domain-clustering-btn"
              aria-pressed={clusterMode === 'DOMAIN'}
              onClick={() => setClusterMode(prev => (prev === 'DOMAIN' ? 'NONE' : 'DOMAIN'))}
              className={`flex items-center gap-1 px-2.5 py-1 rounded transition-all whitespace-nowrap ${
                clusterMode === 'DOMAIN'
                  ? 'bg-cyan-600 text-white font-bold shadow-sm'
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              <Layers size={12} />
              <span>{clusterMode === 'DOMAIN' ? 'Clustered by Domain: ON' : 'Control Domain'}</span>
            </button>
            <button
              type="button"
              data-testid="cluster-mode-SECTOR"
              aria-pressed={clusterMode === 'SECTOR'}
              onClick={() => setClusterMode(prev => (prev === 'SECTOR' ? 'NONE' : 'SECTOR'))}
              className={`px-2 py-1 rounded transition-colors whitespace-nowrap ${
                clusterMode === 'SECTOR'
                  ? 'bg-amber-600 text-white font-bold'
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              Systemic Sector
            </button>
            <button
              type="button"
              data-testid="cluster-mode-COMPLIANCE_TIER"
              aria-pressed={clusterMode === 'COMPLIANCE_TIER'}
              onClick={() =>
                setClusterMode(prev => (prev === 'COMPLIANCE_TIER' ? 'NONE' : 'COMPLIANCE_TIER'))
              }
              className={`px-2 py-1 rounded transition-colors whitespace-nowrap ${
                clusterMode === 'COMPLIANCE_TIER'
                  ? 'bg-emerald-600 text-white font-bold'
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              Compliance Tier
            </button>
          </div>

          {/* One-Click SVG / PNG Export for Regulator Briefing Packets */}
          <button
            type="button"
            data-testid="export-constellation-svg-btn"
            onClick={handleExportSvg}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-cyan-300 border border-cyan-500/35 font-bold transition-colors whitespace-nowrap"
            title="Download Risk Constellation vector graphic (SVG) for briefing packets"
          >
            <Download size={12} />
            <span>Export SVG</span>
          </button>

          <button
            type="button"
            data-testid="export-constellation-png-btn"
            onClick={() => void handleExportPng()}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-emerald-300 border border-emerald-500/35 font-bold transition-colors whitespace-nowrap"
            title="Download 2x HiDPI Risk Constellation raster image (PNG) for briefing slides"
          >
            <ImageIcon size={12} />
            <span>Export PNG</span>
          </button>

          <button
            type="button"
            data-testid="constellation-walkthrough-btn"
            onClick={() => setWalkthroughOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-200 border border-indigo-500/40 font-bold transition-colors whitespace-nowrap"
            title="Launch interactive Risk Constellation guided tour"
          >
            <Compass size={13} className="text-cyan-300" />
            <span>Guided Tour</span>
          </button>

          <button
            type="button"
            onClick={() => setLayoutVersion(v => v + 1)}
            title="Reset force simulation layout"
            className="p-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-300 border border-gray-800"
            aria-label="Reset Risk Constellation graph layout"
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      {(exportStatus || secretBanner) && (
        <div
          data-testid="constellation-export-status"
          role="status"
          className="px-3 py-2 rounded-lg bg-emerald-950/35 border border-emerald-500/40 text-emerald-200 text-xs font-mono flex items-center justify-between gap-2"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
            <span>{secretBanner || exportStatus}</span>
          </span>
          <button
            type="button"
            onClick={() => {
              setExportStatus(null);
              setSecretBanner(null);
            }}
            aria-label="Dismiss constellation status"
            className="text-gray-400 hover:text-white"
          >
            <X size={12} />
          </button>
        </div>
      )}

      {/* Main Split: Force Canvas + Contributing Factors Inspector */}
      <div className="grid grid-cols-1 2xl:grid-cols-12 gap-4 items-stretch">
        <div className="2xl:col-span-8 relative h-[460px] bg-gray-900/50 rounded-xl border border-gray-800/80 overflow-hidden">
          <svg
            ref={svgRef}
            role="img"
            aria-label="D3.js force-directed Risk Constellation graph"
            className="w-full h-full select-none"
          />

          {/* Link Weight Inspector Toast */}
          {selectedLink && (
            <div className="absolute bottom-3 right-3 bg-gray-950/95 border border-cyan-500/50 rounded-xl p-3 shadow-2xl font-mono text-xs max-w-xs space-y-1">
              <div className="flex items-center justify-between border-b border-gray-800 pb-1 gap-3">
                <span className="text-white font-bold">
                  {selectedLink.source} ↔ {selectedLink.target}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedLink(null)}
                  className="text-gray-500 hover:text-white text-xs"
                  aria-label="Close edge inspector"
                >
                  <X size={12} />
                </button>
              </div>
              <div className="text-cyan-300 text-[11px] font-sans font-medium">
                {selectedLink.label}
              </div>
              <div className="text-gray-400 flex justify-between text-[11px] pt-0.5">
                <span>{selectedLink.edgeKind === 'CONTAGION' ? 'Contagion Pearson r:' : 'Coupling Weight:'}</span>
                <span className="text-emerald-400 font-bold tabular-nums">
                  {selectedLink.weight.toFixed(2)}
                </span>
              </div>
            </div>
          )}

          {/* Legend */}
          <div className="absolute top-3 left-3 flex flex-wrap items-center gap-3 px-2.5 py-1.5 rounded-lg bg-gray-950/85 border border-gray-800 text-[10px] font-mono text-gray-300">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 border border-indigo-300" />
              Risk Index
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-700 border border-teal-400" />
              Control Domain
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-4 h-0.5 bg-sky-400 inline-block" />
              Contagion (r)
            </span>
          </div>
        </div>

        {/* Click-to-Inspect Contributing Factors Side Panel */}
        <div
          data-testid="constellation-node-inspector"
          className="2xl:col-span-4 bg-gray-900/80 border border-gray-800 rounded-xl p-4 flex flex-col justify-between space-y-4 font-mono text-xs"
        >
          {selectedNode ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-gray-800">
                <div className="min-w-0">
                  <span className="text-[10px] uppercase tracking-wider text-indigo-400 font-bold block">
                    {selectedNode.type === 'INDEX' ? 'Systemic Risk Index' : 'GIEN Control Domain'}
                  </span>
                  <h4 className="text-sm font-bold text-white font-sans truncate">
                    {selectedNode.name}
                  </h4>
                  <span className="text-[10px] text-gray-400 block mt-0.5">
                    {clusterMode === 'SECTOR'
                      ? `Sector: ${selectedNode.sectorLabel}`
                      : clusterMode === 'COMPLIANCE_TIER'
                      ? `Tier: ${selectedNode.complianceTierLabel}`
                      : `Cluster: ${selectedNode.clusterLabel}`}
                  </span>
                </div>
                <StatusBadge status={selectedNode.status} size="xs" />
              </div>

              {selectedNode.type === 'INDEX' && (
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 rounded-lg bg-gray-950 border border-gray-800">
                    <span className="text-[9px] text-gray-400 block">Live Value</span>
                    <span className="text-white font-bold tabular-nums">
                      {selectedNode.liveMetricValue}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-gray-950 border border-gray-800">
                    <span className="text-[9px] text-gray-400 block">Ceiling</span>
                    <span className="text-gray-300 font-bold tabular-nums">
                      {selectedNode.thresholdCeiling}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-gray-950 border border-gray-800">
                    <span className="text-[9px] text-gray-400 block">Headroom</span>
                    <span
                      className={`font-bold tabular-nums ${
                        (selectedNode.headroomPct ?? 0) < 15 ? 'text-amber-400' : 'text-emerald-400'
                      }`}
                    >
                      {selectedNode.headroomPct}%
                    </span>
                  </div>
                </div>
              )}

              {/* Contributing Factors List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-cyan-300 uppercase tracking-wider">
                  <span className="flex items-center gap-1.5">
                    <Sparkles size={12} />
                    Contributing Factors
                  </span>
                  <span className="text-gray-500">{selectedNode.contributingFactors.length} Drivers</span>
                </div>
                <div className="space-y-2">
                  {selectedNode.contributingFactors.map(cf => (
                    <div
                      key={cf.factor}
                      className="p-2.5 rounded-lg bg-gray-950 border border-gray-800 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-sans text-[11px] text-gray-200 leading-snug">
                          {cf.factor}
                        </span>
                        <span className="text-indigo-300 font-bold shrink-0 tabular-nums">
                          {cf.weightPct}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-gray-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            cf.signal === 'CRITICAL'
                              ? 'bg-red-500'
                              : cf.signal === 'ELEVATED'
                              ? 'bg-amber-400'
                              : 'bg-cyan-400'
                          }`}
                          style={{ width: `${cf.weightPct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-gray-400">
                        <span>Ref: {cf.controlDomainRef}</span>
                        <span
                          className={
                            cf.signal === 'ELEVATED' ? 'text-amber-400 font-bold' : 'text-emerald-400'
                          }
                        >
                          {cf.signal}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Contagion Couplings */}
              {connectedLinks.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    Contagion &amp; Control Links ({connectedLinks.length})
                  </div>
                  <div className="max-h-32 overflow-y-auto space-y-1 pr-1">
                    {connectedLinks.map(link => (
                      <button
                        key={`${link.peer}-${link.label}`}
                        type="button"
                        onClick={() => setSelectedNodeId(link.peer)}
                        className="w-full text-left px-2 py-1.5 rounded bg-gray-950 hover:bg-gray-800 border border-gray-800 flex items-center justify-between gap-2 transition-colors"
                      >
                        <span className="truncate text-gray-300">
                          <strong className="text-white">{link.peer}</strong> • {link.label}
                        </span>
                        <span className="text-sky-300 font-bold shrink-0 tabular-nums">
                          r={link.weight.toFixed(2)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center text-gray-500 space-y-2 py-12">
              <Activity size={24} className="text-indigo-400" />
              <p>Click any node in the Risk Constellation graph to inspect contributing factors.</p>
            </div>
          )}

          {/* Quick Index Selector Pills for Accessible Inspection */}
          <div className="pt-2 border-t border-gray-800 space-y-1.5">
            <span className="text-[10px] text-gray-400 uppercase tracking-wider block">
              Quick Inspect Node
            </span>
            <div className="flex flex-wrap gap-1">
              {graphData.nodes.slice(0, 12).map(n => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setSelectedNodeId(n.id)}
                  className={`px-1.5 py-0.5 rounded text-[10px] border transition-colors ${
                    selectedNodeId === n.id
                      ? 'bg-indigo-600 text-white border-indigo-400 font-bold'
                      : 'bg-gray-950 text-gray-400 border-gray-800 hover:text-white'
                  }`}
                >
                  {n.symbol}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-gray-500 pt-1">
        <span>
          Drag nodes to explore contagion force equilibrium • Click any node to inspect contributing drivers
        </span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            data-testid="constellation-secret-sigil"
            onClick={handleSecretSigilClick}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-gray-900 hover:bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 text-[10px] transition-colors"
            title="Inspect latent eigen-contagion anomaly (+200 Sentinel Game pts)"
            aria-label="Inspect hidden eigen-contagion anomaly"
          >
            <KeyRound size={11} className="text-cyan-400" />
            <span>
              {gameScoreState.discoveredSecretIds.includes('SECRET_CONSTELLATION_CORE')
                ? 'Eigen-Key Verified'
                : 'Ω-Eigen Sigil'}
            </span>
          </button>
          <span>
            {graphData.nodes.length} Nodes ({graphData.nodes.filter(n => n.type === 'INDEX').length} Indices,{' '}
            {graphData.nodes.filter(n => n.type === 'DOMAIN').length} Domains) | {graphData.links.length} Links
          </span>
        </div>
      </div>

      <RiskConstellationWalkthroughModal
        isOpen={walkthroughOpen}
        onClose={() => setWalkthroughOpen(false)}
        onApplyAction={handleApplyWalkthroughAction}
      />
    </div>
  );
};
