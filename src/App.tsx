import React, { Suspense, lazy, useEffect } from 'react';
import {
  HashRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
} from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { GovernanceProvider } from './context/GovernanceContext.tsx';
import { RealTimeNotificationProvider } from './components/common/RealTimeNotificationService.tsx';
import { HotkeyConfigModal } from './components/common/HotkeyConfigModal.tsx';
import { RiskRegressionComparisonModal } from './components/telemetry/RiskRegressionComparisonModal.tsx';
import { WebhookDispatchModal } from './components/common/WebhookDispatchModal.tsx';
import { AppShell } from './components/layout/AppShell.tsx';
import { ErrorBoundary } from './components/common/ErrorBoundary.tsx';
import { useUrlParamsSync } from './hooks/useUrlParamsSync.ts';
import { useGlobalHotkeys } from './hooks/useGlobalHotkeys.ts';
import { DashboardPage } from './pages/DashboardPage.tsx';

// Lazy-load secondary routes to prevent heavy Three.js / PDF / scanner bundles from stalling initial boot
const RiskIndicesPage = lazy(() =>
  import('./pages/RiskIndicesPage.tsx').then(m => ({ default: m.RiskIndicesPage }))
);
const ComplianceMatrixPage = lazy(() =>
  import('./pages/ComplianceMatrixPage.tsx').then(m => ({ default: m.ComplianceMatrixPage }))
);
const GovernanceStacksPage = lazy(() =>
  import('./pages/GovernanceStacksPage.tsx').then(m => ({ default: m.GovernanceStacksPage }))
);
const CryptographicIntegrityPage = lazy(() =>
  import('./pages/CryptographicIntegrityPage.tsx').then(m => ({ default: m.CryptographicIntegrityPage }))
);
const DigitalTwinPage = lazy(() =>
  import('./pages/DigitalTwinPage.tsx').then(m => ({ default: m.DigitalTwinPage }))
);
const ScenarioPlannerPage = lazy(() =>
  import('./pages/ScenarioPlannerPage.tsx').then(m => ({ default: m.ScenarioPlannerPage }))
);
const ConstitutionalPage = lazy(() =>
  import('./pages/ConstitutionalPage.tsx').then(m => ({ default: m.ConstitutionalPage }))
);
const SubmissionPackagesPage = lazy(() =>
  import('./pages/SubmissionPackagesPage.tsx').then(m => ({ default: m.SubmissionPackagesPage }))
);
const LongHorizonPage = lazy(() =>
  import('./pages/LongHorizonPage.tsx').then(m => ({ default: m.LongHorizonPage }))
);
const ComplianceScannerPage = lazy(() =>
  import('./pages/ComplianceScannerPage.tsx').then(m => ({ default: m.ComplianceScannerPage }))
);
const AuditLogsPage = lazy(() =>
  import('./pages/AuditLogsPage.tsx').then(m => ({ default: m.AuditLogsPage }))
);
const GovernanceGamePage = lazy(() =>
  import('./pages/GovernanceGamePage.tsx').then(m => ({ default: m.GovernanceGamePage }))
);

const RouteLoadingFallback: React.FC = () => (
  <div className="p-8 flex items-center justify-center min-h-[260px] text-xs font-mono text-gray-400">
    Loading supervisory module...
  </div>
);

const AppContent: React.FC = () => {
  const location = useLocation();

  // Sync URL search params (?role=...&layer=...) with GovernanceContext
  useUrlParamsSync();

  // Bind configurable global hotkeys (Ctrl+K, Ctrl+D, etc.)
  useGlobalHotkeys();

  // Trigger Firestore connectivity check after initial UI hydration settles
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void import('./firebase.ts').then(mod => mod.scheduleConnectionTest()).catch(() => {});
    }, 800);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <AppShell>
      <ErrorBoundary resetKey={location.pathname}>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/risk-indices" element={<RiskIndicesPage />} />
            <Route path="/compliance" element={<ComplianceMatrixPage />} />
            <Route path="/compliance-scanner" element={<ComplianceScannerPage />} />
            <Route path="/governance-stacks" element={<GovernanceStacksPage />} />
            <Route path="/cryptographic-integrity" element={<CryptographicIntegrityPage />} />
            <Route path="/digital-twin" element={<DigitalTwinPage />} />
            <Route path="/scenario-planner" element={<ScenarioPlannerPage />} />
            <Route path="/constitutional" element={<ConstitutionalPage />} />
            <Route path="/submission-packages" element={<SubmissionPackagesPage />} />
            <Route path="/long-horizon" element={<LongHorizonPage />} />
            <Route path="/audit-logs" element={<AuditLogsPage />} />
            <Route path="/governance-game" element={<GovernanceGamePage />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
      <HotkeyConfigModal />
      <RiskRegressionComparisonModal />
      <WebhookDispatchModal />
    </AppShell>
  );
};

export const App: React.FC = () => {
  return (
    <MotionConfig reducedMotion="user">
      <GovernanceProvider>
        <RealTimeNotificationProvider>
          <Router>
            <AppContent />
          </Router>
        </RealTimeNotificationProvider>
      </GovernanceProvider>
    </MotionConfig>
  );
};
