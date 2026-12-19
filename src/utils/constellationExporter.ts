export interface ConstellationExportMetadata {
  clusterMode: string;
  filterType: string;
  theme: 'dark' | 'light';
  nodeCount: number;
  linkCount: number;
  timestampIso?: string;
}

export function buildConstellationExportFilename(
  format: 'svg' | 'png',
  clusterMode: string,
  timestampIso = new Date().toISOString()
): string {
  const safeMode = clusterMode.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const datePart = timestampIso.slice(0, 10);
  return `GIEN-Risk-Constellation-${safeMode}-${datePart}.${format}`;
}

export function serializeConstellationSvgMarkup(
  innerSvgContent: string,
  meta: ConstellationExportMetadata,
  width = 860,
  height = 520
): string {
  const bg = meta.theme === 'light' ? '#f8fafc' : '#030712';
  const titleColor = meta.theme === 'light' ? '#0f172a' : '#f8fafc';
  const subColor = meta.theme === 'light' ? '#475569' : '#94a3b8';
  const totalHeight = height + 54;
  const stamp = (meta.timestampIso || new Date().toISOString()).replace('T', ' ').slice(0, 19) + ' UTC';

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${totalHeight}" viewBox="0 0 ${width} ${totalHeight}">`,
    `<rect x="0" y="0" width="${width}" height="${totalHeight}" fill="${bg}" />`,
    `<g font-family="JetBrains Mono, monospace">`,
    `<text x="18" y="22" font-size="13" font-weight="bold" fill="${titleColor}">GIEN Planetary Mesh — Systemic Risk Constellation (Briefing Packet)</text>`,
    `<text x="18" y="38" font-size="10" fill="${subColor}">Clustering: ${meta.clusterMode} | Filter: ${meta.filterType} | Nodes: ${meta.nodeCount} | Links: ${meta.linkCount} | ${stamp}</text>`,
    `</g>`,
    `<g transform="translate(0, 48)">`,
    innerSvgContent,
    `</g>`,
    `</svg>`,
  ].join('\n');
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportConstellationAsSvg(
  svgElement: SVGSVGElement | null,
  meta: ConstellationExportMetadata
): string {
  const filename = buildConstellationExportFilename('svg', meta.clusterMode, meta.timestampIso);
  if (!svgElement) return filename;

  const innerContent = svgElement.innerHTML || '';
  const markup = serializeConstellationSvgMarkup(innerContent, meta);
  const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
  triggerBlobDownload(blob, filename);
  return filename;
}

export function exportConstellationAsPng(
  svgElement: SVGSVGElement | null,
  meta: ConstellationExportMetadata
): Promise<string> {
  const filename = buildConstellationExportFilename('png', meta.clusterMode, meta.timestampIso);
  if (!svgElement || typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(filename);
  }

  const width = 860;
  const height = 520;
  const totalHeight = height + 54;
  const scale = 2;

  const markup = serializeConstellationSvgMarkup(svgElement.innerHTML || '', meta, width, height);
  const svgBlob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = width * scale;
        canvas.height = totalHeight * scale;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.scale(scale, scale);
          ctx.drawImage(img, 0, 0, width, totalHeight);
          if (typeof canvas.toBlob === 'function') {
            canvas.toBlob(pngBlob => {
              if (pngBlob) {
                triggerBlobDownload(pngBlob, filename);
              }
              URL.revokeObjectURL(svgUrl);
              resolve(filename);
            }, 'image/png');
            return;
          }
        }
      } catch {
        // Fallback if canvas rasterization is unsupported in headless test DOM
      }
      URL.revokeObjectURL(svgUrl);
      resolve(filename);
    };
    img.onerror = () => {
      URL.revokeObjectURL(svgUrl);
      resolve(filename);
    };
    img.src = svgUrl;
  });
}
