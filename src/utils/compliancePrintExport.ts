export interface ComplianceMatrixPrintOptions {
  activeCategory: string;
  statusFilter: string;
  frameworksCount: number;
  domainsCount: number;
}

/**
 * Prepares document metadata and print-layout state for the Compliance Matrix table,
 * invokes standard browser print-to-PDF (`window.print()`), and restores state after printing.
 */
export function triggerComplianceMatrixPrintPdf(options: ComplianceMatrixPrintOptions): string {
  const dateStamp = new Date().toISOString().slice(0, 10);
  const titleSlug = `GIEN-Compliance-Matrix-${options.activeCategory}-${options.statusFilter}-${dateStamp}`;

  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return titleSlug;
  }

  const prevTitle = document.title;
  document.title = titleSlug;
  document.documentElement.classList.add('print-compliance-matrix');

  const cleanup = () => {
    document.documentElement.classList.remove('print-compliance-matrix');
    document.title = prevTitle;
    window.removeEventListener('afterprint', cleanup);
  };

  window.addEventListener('afterprint', cleanup);

  if (typeof window.print === 'function') {
    window.print();
  }

  // Fallback cleanup in headless/non-blocking environments
  setTimeout(cleanup, 1200);
  return titleSlug;
}
