'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { assessmentApi, Assessment } from '@/lib/api';
import ExamPaper from '@/components/result/ExamPaper';
import TopBar from '@/components/TopBar';
import { Download, Eye, EyeOff, RefreshCw, Sparkles } from 'lucide-react';

export default function ResultPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAnswers, setShowAnswers] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [actionError, setActionError] = useState('');

  const load = useCallback(async () => {
    try {
      const a = await assessmentApi.getById(id);
      setAssessment(a);
      return a;
    } catch (err) {
      console.error(err);
      return null;
    } finally {
      setLoading(false);
    }
  }, [id]);

  // Load once, then keep checking while the paper is still being written.
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    load().then((a) => {
      if (a && (a.status === 'pending' || a.status === 'processing')) {
        timer = setInterval(async () => {
          const next = await load();
          if (next && next.status !== 'pending' && next.status !== 'processing') clearInterval(timer);
        }, 2500);
      }
    });
    return () => clearInterval(timer);
  }, [load]);

  // Make a fresh version from the same material and question mix. The current paper is kept.
  const handleRegenerate = async () => {
    if (!assessment) return;
    setRegenerating(true);
    setActionError('');
    try {
      const { assessmentId } = await assessmentApi.create({
        material: assessment.material,
        blueprint: assessment.blueprint,
        instructions: assessment.instructions || '',
        dueDate: assessment.dueDate,
        title: assessment.title,
      });
      router.push(`/result/${assessmentId}`);
    } catch (err) {
      console.error('Regenerate failed:', err);
      setActionError('Couldn’t start a new version. Try again in a moment.');
      setRegenerating(false);
    }
  };

  const generating = assessment?.status === 'pending' || assessment?.status === 'processing';
  const result = assessment?.result;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <style dangerouslySetInnerHTML={{ __html: `
        .rs-bar { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; padding: 18px 20px 18px 26px; border-radius: 24px; margin: 16px 0 24px; }
        .rs-actions { display: flex; gap: 10px; flex-wrap: wrap; }
        .paper-sheet {
          max-width: 860px; margin: 0 auto; background: #fff; border-radius: 6px;
          box-shadow: 0 40px 80px -30px rgba(59,130,246,0.45), 0 0 0 1px rgba(255,255,255,0.4), 0 0 120px -20px rgba(139,92,246,0.5);
        }
        .doc-wrapper { padding: 8px; }
        @media (max-width: 768px) {
          .rs-bar { padding: 18px; }
          .rs-actions { width: 100%; }
          .rs-actions > * { flex: 1; white-space: nowrap; padding-left: 12px; padding-right: 12px; }
          .rs-actions > .btn-primary { flex-basis: 100%; }
          .doc-wrapper { padding: 0; }
        }
      ` }} />

      <TopBar title="Paper" showBack onBack={() => router.push('/')} />

      {loading || generating ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 28, padding: 24, textAlign: 'center' }}>
          <div className="orb-wrap">
            <div className="orb" />
            <div className="orb-core"><Sparkles size={34} color="#E9E4FF" /></div>
          </div>
          <div>
            <h2 className="display" style={{ fontSize: 24, fontWeight: 600, marginBottom: 8 }}>
              {generating ? 'Writing your paper' : 'Opening your paper'}
            </h2>
            <p style={{ color: 'var(--text-2)' }}>
              {generating ? 'This page will update by itself when it’s ready.' : 'One moment.'}
            </p>
          </div>
        </div>
      ) : !assessment || assessment.status !== 'completed' || !result ? (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <div className="glass" style={{ textAlign: 'center', maxWidth: 440, padding: '40px 32px', borderRadius: 28 }}>
            <h2 className="display" style={{ fontSize: 22, fontWeight: 600, marginBottom: 12 }}>
              {assessment?.status === 'failed' ? 'This paper didn’t generate' : 'Paper not found'}
            </h2>
            <p style={{ color: 'var(--text-2)', marginBottom: 24, lineHeight: 1.6 }}>
              {assessment?.status === 'failed'
                ? `The AI returned an error: ${assessment.error || 'unknown error'}. Try generating it again.`
                : 'It may have been deleted. Head back to see your other papers.'}
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              {assessment?.status === 'failed' && (
                <button className="btn-primary" onClick={handleRegenerate} disabled={regenerating}>
                  <RefreshCw size={16} /> {regenerating ? 'Starting…' : 'Try again'}
                </button>
              )}
              <Link href="/" className="btn-ghost">Back to papers</Link>
            </div>
          </div>
        </div>
      ) : (
        <main className="page page-content" style={{ flex: 1 }}>
          <div className="rs-bar glass no-print">
            <div style={{ minWidth: 0 }}>
              <h1 className="display" style={{ fontSize: 20, fontWeight: 600, lineHeight: 1.25 }}>{result.title}</h1>
              <p style={{ color: 'var(--text-2)', fontSize: 14, marginTop: 4 }}>
                {[result.subject, `${result.totalMarks} marks`, result.duration].filter(Boolean).join(', ')}
              </p>
            </div>
            <div className="rs-actions">
              <button id="regenerate-btn" className="btn-ghost" onClick={handleRegenerate} disabled={regenerating}>
                <RefreshCw size={15} style={{ animation: regenerating ? 'spin 1s linear infinite' : 'none' }} />
                {regenerating ? 'Starting…' : 'New version'}
              </button>
              <button id="toggle-answers-btn" className={`btn-ghost${showAnswers ? ' is-on' : ''}`} onClick={() => setShowAnswers(!showAnswers)}>
                {showAnswers ? <EyeOff size={15} /> : <Eye size={15} />}
                {showAnswers ? 'Hide answers' : 'Show answers'}
              </button>
              <button id="print-btn" className="btn-primary" onClick={() => window.print()}>
                <Download size={16} strokeWidth={2.5} /> Download PDF
              </button>
            </div>
          </div>

          {actionError && (
            <p role="alert" className="no-print" style={{ color: '#FDA4AF', fontWeight: 600, marginBottom: 16 }}>{actionError}</p>
          )}

          <div className="paper-sheet rise">
            <div className="doc-wrapper">
              <ExamPaper result={result} showAnswers={showAnswers} />
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
