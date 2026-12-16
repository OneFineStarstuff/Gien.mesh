import React, { useState } from 'react';
import {
  OPA_SCANNER_TEST_CASES,
  runScannerUnitTest,
  runAllScannerUnitTests,
  ScannerUnitTestResult,
} from '../../utils/iacRegoScanner.ts';
import { FlaskConical, Play, CheckCircle2, XCircle, Copy, Check } from 'lucide-react';

export const ScannerTestRunner: React.FC = () => {
  const [suiteReport, setSuiteReport] = useState<{
    executedAtUtc: string;
    totalTests: number;
    passedTests: number;
    failedTests: number;
    results: ScannerUnitTestResult[];
  } | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);

  const handleRunAll = () => {
    setSuiteReport(runAllScannerUnitTests());
  };

  const handleRunSingle = (testId: string) => {
    const tc = OPA_SCANNER_TEST_CASES.find(t => t.id === testId);
    if (!tc) return;
    const singleResult = runScannerUnitTest(tc);
    setSuiteReport({
      executedAtUtc: new Date().toISOString(),
      totalTests: 1,
      passedTests: singleResult.passed ? 1 : 0,
      failedTests: singleResult.passed ? 0 : 1,
      results: [singleResult],
    });
  };

  const handleCopyJson = () => {
    if (!suiteReport) return;
    navigator.clipboard?.writeText(JSON.stringify(suiteReport, null, 2));
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 1500);
  };

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-5 font-sans shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-800 pb-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-400">
            <FlaskConical size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg font-bold text-white tracking-tight">
                ScannerTestRunner — Manual OPA Policy Unit Test Harness
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30 font-bold">
                ENGINEER VERIFICATION
              </span>
            </div>
            <p className="text-xs text-gray-400 font-mono mt-0.5">
              Execute deterministic manual unit test assertions against the OPA-Rego manifest policy scanner and inspect JSON output.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRunAll}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-mono font-bold shadow-lg shadow-purple-600/20 transition-all shrink-0"
        >
          <Play size={14} />
          <span>Run All Policy Tests ({OPA_SCANNER_TEST_CASES.length})</span>
        </button>
      </div>

      {/* Test Cases Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {OPA_SCANNER_TEST_CASES.map(tc => {
          const matchingRes = suiteReport?.results.find(r => r.testId === tc.id);
          return (
            <div
              key={tc.id}
              className="p-4 rounded-xl bg-gray-950 border border-gray-800 flex flex-col justify-between space-y-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="font-bold text-indigo-300">{tc.id}</span>
                  {matchingRes ? (
                    <span
                      className={`flex items-center gap-1 text-[10px] px-2 py-0.5 rounded font-bold ${
                        matchingRes.passed
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-red-500/20 text-red-300'
                      }`}
                    >
                      {matchingRes.passed ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
                      {matchingRes.passed ? 'PASS' : 'FAIL'}
                    </span>
                  ) : (
                    <span className="text-[10px] text-gray-500">READY</span>
                  )}
                </div>
                <div className="text-xs font-bold text-white">{tc.name}</div>
                <p className="text-[11px] text-gray-400 leading-relaxed">{tc.description}</p>
              </div>

              <button
                type="button"
                onClick={() => handleRunSingle(tc.id)}
                className="w-full py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-200 border border-gray-700 text-xs font-mono font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Play size={12} className="text-purple-400" />
                <span>Run {tc.id}</span>
              </button>
            </div>
          );
        })}
      </div>

      {/* JSON Formatted Test Results */}
      {suiteReport && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-gray-300 font-bold">
              JSON Test Suite Output ({suiteReport.passedTests}/{suiteReport.totalTests} Passed)
            </span>
            <button
              type="button"
              onClick={handleCopyJson}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-gray-950 border border-gray-800 text-cyan-400 hover:text-cyan-300"
            >
              {copiedJson ? <Check size={12} /> : <Copy size={12} />}
              <span>{copiedJson ? 'Copied JSON' : 'Copy JSON'}</span>
            </button>
          </div>
          <pre className="p-4 rounded-xl bg-black border border-gray-800 text-emerald-300 font-mono text-[11px] overflow-x-auto max-h-72 leading-relaxed">
            {JSON.stringify(suiteReport, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
};
