'use client';
import { useState, useEffect } from 'react';
import { reportService, ReportFilterParams } from '@/lib/reportService';
import { Sparkles, Send, FileText, AlertCircle } from 'lucide-react';

const SAMPLE_QUESTIONS = [
  'How is my business performing this month?',
  'Am I profitable?',
  'Which products generated the highest profit?',
  'Which products are tying down my capital?',
  'How much money do customers owe me?',
  'What are my biggest expenses?',
];

export function AiAssistantPanel({ params }: { params: ReportFilterParams }) {
  const [insights, setInsights] = useState<any>(null);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<any>(null);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [asking, setAsking] = useState(false);
  const [mgmtReport, setMgmtReport] = useState<any>(null);
  const [error, setError] = useState('');

  const loadInsights = async () => {
    setLoadingInsights(true);
    setError('');
    try {
      const data = await reportService.getAiInsights(params);
      setInsights(data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load AI insights');
    } finally {
      setLoadingInsights(false);
    }
  };

  useEffect(() => {
    loadInsights();
  }, [params.period, params.storeId, params.startDate, params.endDate]);

  const ask = async (qText?: string) => {
    const q = (qText ?? question).trim();
    if (!q) return;
    setAsking(true);
    setError('');
    try {
      const res = await reportService.queryAi(q, params);
      setAnswer(res);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Query failed');
    } finally {
      setAsking(false);
    }
  };

  const genMgmt = async (reportType: string) => {
    setAsking(true);
    setError('');
    try {
      const res = await reportService.getManagementReport(reportType, params);
      setMgmtReport(res);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to generate management report');
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles size={20} className="text-primary" />
            <h2 className="text-lg font-semibold">Storler AI Business Intelligence Assistant</h2>
          </div>
          {insights && (
            <span className="text-xs rounded-full bg-gray-100 px-2.5 py-1 text-gray-600">
              Engine: {insights.aiProvider} ({insights.aiModel})
            </span>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask();
          }}
          className="flex gap-2"
        >
          <input
            className="input flex-1"
            placeholder="Ask a business question (e.g. Why did my profit change this month?)"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
          <button type="submit" disabled={asking} className="btn-primary">
            <Send size={15} />
            {asking ? 'Analyzing…' : 'Ask'}
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {SAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                setQuestion(q);
                ask(q);
              }}
              className="text-xs rounded-full border border-gray-200 px-3 py-1 text-gray-600 hover:bg-gray-50"
            >
              {q}
            </button>
          ))}
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700 flex items-center gap-2">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        {answer && (
          <div className="rounded-xl bg-blue-50/70 border border-blue-200 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-blue-700">
              <span className="font-semibold">Q: {answer.question}</span>
              <span>Provider: {answer.aiProvider}</span>
            </div>
            <div className="text-sm text-gray-800 whitespace-pre-line">{answer.answer}</div>
            <div className="text-[11px] text-gray-500 pt-1 border-t border-blue-100">
              Sources: {answer.verifiedSources?.join(', ')} · {answer.disclaimers?.[0]}
            </div>
          </div>
        )}
      </div>

      {/* Executive Summary & Automated Insights */}
      <div className="card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold text-gray-900">Automated Business Observations & Recommendations</h3>
          <div className="flex gap-2">
            <button onClick={() => genMgmt('weekly')} className="btn-secondary text-xs">
              <FileText size={13} /> Weekly Brief
            </button>
            <button onClick={() => genMgmt('monthly')} className="btn-secondary text-xs">
              <FileText size={13} /> Monthly Report
            </button>
          </div>
        </div>

        {loadingInsights ? (
          <div className="h-24 animate-pulse bg-gray-100 rounded-lg" />
        ) : insights ? (
          <div className="space-y-4">
            <div className="rounded-lg bg-gray-50 p-4 text-sm text-gray-800 whitespace-pre-line">
              {insights.executiveSummary}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(insights.insights || []).map((item: any) => (
                <div key={item.id} className="rounded-lg border border-gray-200 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase text-gray-500">{item.category}</span>
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                        item.severity === 'CRITICAL' || item.severity === 'HIGH'
                          ? 'bg-red-50 text-red-700'
                          : item.severity === 'POSITIVE'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {item.severity} · {item.confidenceLevel}
                    </span>
                  </div>
                  <h4 className="font-semibold text-sm text-gray-900">{item.issueOrOpportunity}</h4>
                  <p className="text-xs text-gray-600">{item.explanation}</p>
                  <p className="text-xs text-primary font-medium">Action: {item.suggestedAction}</p>
                  <div className="text-[11px] text-gray-400">
                    Impact: {item.estimatedImpact} · Period: {item.period}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {mgmtReport && (
          <div className="rounded-lg border border-indigo-200 bg-indigo-50/40 p-4 space-y-2">
            <div className="font-semibold text-sm text-indigo-900 capitalize">
              {mgmtReport.reportType} Management Report ({mgmtReport.aiProvider})
            </div>
            <div className="text-sm text-gray-800 whitespace-pre-line">{mgmtReport.narrative}</div>
          </div>
        )}
      </div>
    </div>
  );
}
