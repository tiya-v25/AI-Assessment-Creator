'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { assessmentApi } from '@/lib/api';
import { subscribeToJob } from '@/lib/socket';
import TopBar from '@/components/TopBar';
import { BRAND } from '@/lib/brand';
import { UploadCloud, Plus, X, ChevronDown, Mic, Sparkles, Check } from 'lucide-react';

type QuestionType = 'Multiple Choice Questions' | 'Short Questions' | 'Diagram/Graph-Based Questions' | 'Numerical Problems';

interface BlueprintRow {
  type: QuestionType;
  quantity: number;
  marks: number;
}

const ALL_TYPES: QuestionType[] = [
  'Multiple Choice Questions',
  'Short Questions',
  'Diagram/Graph-Based Questions',
  'Numerical Problems',
];

const TYPE_MAP: Record<QuestionType, 'MCQ' | 'SHORT' | 'DIAGRAM' | 'NUMERICAL'> = {
  'Multiple Choice Questions': 'MCQ',
  'Short Questions': 'SHORT',
  'Diagram/Graph-Based Questions': 'DIAGRAM',
  'Numerical Problems': 'NUMERICAL',
};

// The three stages shown while the paper is being written.
const STAGES = ['Reading your material', 'Writing the questions', 'Laying out the paper'];
const stageFor = (step: string) => {
  const s = step.toLowerCase();
  if (s.includes('format')) return 2;
  if (s.includes('generating')) return 1;
  return 0;
};

export default function CreatePage() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState('');
  const [material, setMaterial] = useState('');
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [instructions, setInstructions] = useState('');
  const [isListening, setIsListening] = useState(false);

  const [blueprint, setBlueprint] = useState<BlueprintRow[]>([
    { type: 'Multiple Choice Questions', quantity: 4, marks: 1 },
    { type: 'Short Questions', quantity: 3, marks: 2 },
    { type: 'Diagram/Graph-Based Questions', quantity: 5, marks: 5 },
    { type: 'Numerical Problems', quantity: 5, marks: 5 },
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [processingStep, setProcessingStep] = useState('');
  const [error, setError] = useState('');

  const totalQ = blueprint.reduce((s, r) => s + r.quantity, 0);
  const totalM = blueprint.reduce((s, r) => s + r.quantity * r.marks, 0);

  const addRow = () => setBlueprint((b) => [...b, { type: 'Short Questions', quantity: 1, marks: 1 }]);
  const removeRow = (i: number) => setBlueprint((b) => b.filter((_, idx) => idx !== i));
  const updateRow = (i: number, field: keyof BlueprintRow, val: string | number) =>
    setBlueprint((b) => b.map((r, idx) => (idx === i ? { ...r, [field]: val } : r)));

  const handleFile = (file: File) => {
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      setMaterial(text || `[File: ${file.name}]`);
      if (!title) setTitle(file.name.replace(/\.[^.]+$/, ''));
    };
    if (file.type === 'text/plain') reader.readAsText(file);
    else setMaterial(`[Uploaded: ${file.name}]`);
  };

  const handleVoiceInput = () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any;
    const SpeechRecognition = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Voice input works in Chrome and Edge.');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    recognition.onstart = () => setIsListening(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInstructions((prev) => prev + (prev ? ' ' : '') + transcript);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const handleSubmit = async () => {
    if (!material.trim()) { setError('Add some study material first — paste text or upload a file.'); return; }
    setSubmitting(true);
    setError('');
    setProcessingStep('Creating assignment...');

    try {
      const { jobId, assessmentId } = await assessmentApi.create({
        material,
        blueprint: blueprint.map((r) => ({
          type: TYPE_MAP[r.type], quantity: r.quantity, marks: r.marks,
        })),
        instructions, dueDate, title: title || 'Untitled Assignment',
      });

      setProcessingStep('Queued for AI generation...');
      const unsub = subscribeToJob(
        jobId,
        (d) => setProcessingStep(d.step || 'Processing...'),
        () => { unsub(); router.push(`/result/${assessmentId}`); },
        (d) => { unsub(); setSubmitting(false); setError(d.error || 'Generation failed'); }
      );

      const poll = setInterval(async () => {
        try {
          const a = await assessmentApi.getById(assessmentId);
          if (a.status === 'completed') { clearInterval(poll); router.push(`/result/${assessmentId}`); }
          else if (a.status === 'failed') { clearInterval(poll); setSubmitting(false); setError(a.error || 'Failed'); }
        } catch {}
      }, 3000);
      setTimeout(() => clearInterval(poll), 120000);
    } catch (e) {
      const err = e as { response?: { data?: { error?: string } }; message?: string };
      setSubmitting(false);
      setError(err.response?.data?.error || err.message || 'Couldn’t create the paper. Check your connection and try again.');
    }
  };

  if (submitting) {
    const stage = stageFor(processingStep);
    return (
      <div style={{ flex: 1, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div className="rise" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 32, textAlign: 'center' }}>
          <div className="orb-wrap">
            <div className="orb" />
            <div className="orb-core"><Sparkles size={34} color="#E9E4FF" /></div>
          </div>
          <div>
            <h2 className="display" style={{ fontSize: 26, fontWeight: 600, marginBottom: 8 }}>Writing your paper</h2>
            <p style={{ color: 'var(--text-2)' }}>{totalQ} questions, {totalM} marks. Usually takes 10–20 seconds.</p>
          </div>
          <ol style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10, textAlign: 'left' }}>
            {STAGES.map((s, i) => (
              <li key={s} style={{ display: 'flex', alignItems: 'center', gap: 12, fontWeight: 600, color: i <= stage ? 'var(--text)' : 'var(--text-3)' }}>
                <span style={{
                  width: 24, height: 24, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: i < stage ? 'var(--grad)' : 'transparent',
                  border: i < stage ? 'none' : `1.5px solid ${i === stage ? '#A78BFA' : 'var(--glass-border)'}`,
                }}>
                  {i < stage ? <Check size={14} strokeWidth={3} /> : i === stage ? <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#A78BFA', animation: 'blink 1s ease-in-out infinite' }} /> : null}
                </span>
                {s}
              </li>
            ))}
          </ol>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <style dangerouslySetInnerHTML={{ __html: `
        .cr-panel { border-radius: 28px; padding: 36px; margin-bottom: 20px; }
        .cr-block { margin-bottom: 30px; }
        .cr-drop {
          display: flex; flex-direction: column; align-items: center; text-align: center; gap: 6px;
          padding: 28px 20px; border-radius: 18px; cursor: pointer;
          border: 1.5px dashed rgba(255,255,255,0.18); background: rgba(255,255,255,0.03);
          transition: border-color 0.15s ease, background 0.15s ease;
        }
        .cr-drop:hover, .cr-drop.drag { border-color: #A78BFA; background: rgba(139,92,246,0.1); }
        .cr-or { display: flex; align-items: center; gap: 12px; margin: 16px 0; color: var(--text-3); font-size: 13px; font-weight: 600; }
        .cr-or::before, .cr-or::after { content: ''; flex: 1; height: 1px; background: var(--glass-border); }
        .cr-row { display: grid; grid-template-columns: 1fr 150px 150px 40px; gap: 12px; align-items: center; margin-bottom: 12px; }
        .cr-head { font-size: 13px; font-weight: 700; color: var(--text-3); }
        .cr-step { display: flex; align-items: center; border-radius: 999px; border: 1px solid var(--glass-border); background: rgba(255,255,255,0.04); overflow: hidden; }
        .cr-step button { width: 42px; height: 46px; border: none; background: transparent; color: var(--text-2); font-size: 18px; cursor: pointer; }
        .cr-step button:hover { color: var(--text); background: var(--glass); }
        .cr-step input { flex: 1; width: 0; text-align: center; background: transparent; border: none; outline: none; color: var(--text); font: inherit; font-weight: 800; font-size: 15px; }
        .cr-mlabel { display: none; font-size: 12px; font-weight: 700; color: var(--text-3); margin-bottom: 6px; }
        .cr-totals { display: flex; justify-content: flex-end; gap: 10px; margin: 18px 0 30px; flex-wrap: wrap; }
        .cr-total { padding: 10px 16px; border-radius: 14px; background: rgba(255,255,255,0.05); border: 1px solid var(--glass-border); font-size: 14px; color: var(--text-2); font-weight: 600; }
        .cr-total strong { font-family: var(--font-display); font-size: 18px; color: var(--text); margin-left: 6px; }
        .cr-actions { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
        @media (max-width: 768px) {
          .cr-panel { padding: 22px 16px; border-radius: 22px; }
          .cr-head-row { display: none !important; }
          .cr-row { grid-template-columns: 1fr 1fr 44px; padding: 14px; border-radius: 18px; background: rgba(255,255,255,0.03); border: 1px solid var(--glass-border); }
          .cr-row > .cr-type { grid-column: 1 / 3; }
          .cr-row > .cr-remove { grid-column: 3; grid-row: 1; }
          .cr-mlabel { display: block; }
          .cr-actions { flex-direction: column-reverse; align-items: stretch; }
          .cr-actions > * { width: 100%; }
        }
      ` }} />

      <TopBar title="New paper" showBack onBack={() => router.push('/')} />

      <main className="page page-narrow page-content">
        <div style={{ margin: '24px 0 28px' }}>
          <h1 className="page-title">New paper</h1>
          <p className="page-sub">Give {BRAND.name} your study material and the mix of questions you want. You&apos;ll get a printable paper with an answer key.</p>
        </div>

        <section className="cr-panel glass">
          <div className="cr-block">
            <label className="label" htmlFor="cr-title">Title</label>
            <input id="cr-title" className="field" placeholder="e.g. Class 10 Science – Unit test 2" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>

          <div className="cr-block">
            <span className="label">Study material</span>
            <div
              className={`cr-drop${dragging ? ' drag' : ''}`}
              role="button"
              tabIndex={0}
              onClick={() => fileRef.current?.click()}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') fileRef.current?.click(); }}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); }}
            >
              <UploadCloud size={28} color="#C4B5FD" />
              <p style={{ fontWeight: 700, marginTop: 6 }}>{fileName ? `✓ ${fileName}` : 'Drop a file here or click to upload'}</p>
              <p style={{ fontSize: 13, color: 'var(--text-3)' }}>TXT, PDF, JPEG or PNG, up to 10 MB</p>
            </div>
            <input ref={fileRef} type="file" accept=".txt,.pdf,.png,.jpg,.jpeg" style={{ display: 'none' }}
              onChange={(e) => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }} />

            <div className="cr-or">or paste it</div>

            <div style={{ position: 'relative' }}>
              <textarea
                id="material-textarea"
                className="field"
                placeholder={'Chapter 5: The Human Digestive System\nThe digestive system is a group of organs working together to convert food into energy…'}
                value={material.startsWith('[') ? '' : material}
                onChange={(e) => { setMaterial(e.target.value); if (e.target.value) setFileName(''); }}
                rows={8}
                style={{ resize: 'vertical', lineHeight: 1.7 }}
              />
              {material && !material.startsWith('[') && (
                <span style={{ position: 'absolute', bottom: 12, right: 14, fontSize: 12, color: 'var(--text-3)' }}>
                  {material.length.toLocaleString()} characters
                </span>
              )}
            </div>
            <p className="hint">More detail in, better questions out.</p>
          </div>

          <div className="cr-block" style={{ maxWidth: 280 }}>
            <label className="label" htmlFor="cr-due">Due date</label>
            <input id="cr-due" type="date" className="field" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>

          <div>
            <span className="label">Question mix</span>
            <div className="cr-row cr-head-row" style={{ marginBottom: 8 }}>
              <span className="cr-head">Type</span>
              <span className="cr-head" style={{ textAlign: 'center' }}>Questions</span>
              <span className="cr-head" style={{ textAlign: 'center' }}>Marks each</span>
              <span />
            </div>

            {blueprint.map((row, i) => (
              <div key={i} className="cr-row">
                <div className="cr-type" style={{ position: 'relative' }}>
                  <select
                    className="field"
                    aria-label="Question type"
                    value={row.type}
                    onChange={(e) => updateRow(i, 'type', e.target.value)}
                    style={{ appearance: 'none', paddingRight: 40, cursor: 'pointer', borderRadius: 999 }}
                  >
                    {ALL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                  <ChevronDown size={16} color="var(--text-2)" style={{ position: 'absolute', right: 16, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                </div>

                <div>
                  <span className="cr-mlabel">Questions</span>
                  <div className="cr-step">
                    <button aria-label="Fewer questions" onClick={() => updateRow(i, 'quantity', Math.max(1, row.quantity - 1))}>−</button>
                    <input type="number" min={1} aria-label="Number of questions" value={row.quantity} onChange={(e) => updateRow(i, 'quantity', parseInt(e.target.value) || 1)} />
                    <button aria-label="More questions" onClick={() => updateRow(i, 'quantity', row.quantity + 1)}>+</button>
                  </div>
                </div>

                <div>
                  <span className="cr-mlabel">Marks each</span>
                  <div className="cr-step">
                    <button aria-label="Fewer marks" onClick={() => updateRow(i, 'marks', Math.max(1, row.marks - 1))}>−</button>
                    <input type="number" min={1} aria-label="Marks per question" value={row.marks} onChange={(e) => updateRow(i, 'marks', parseInt(e.target.value) || 1)} />
                    <button aria-label="More marks" onClick={() => updateRow(i, 'marks', row.marks + 1)}>+</button>
                  </div>
                </div>

                <button
                  className="icon-btn cr-remove"
                  aria-label="Remove this question type"
                  onClick={() => removeRow(i)}
                  disabled={blueprint.length === 1}
                  style={{ opacity: blueprint.length === 1 ? 0.3 : 1 }}
                >
                  <X size={16} />
                </button>
              </div>
            ))}

            <button className="btn-ghost" onClick={addRow} style={{ marginTop: 4 }}>
              <Plus size={16} strokeWidth={2.6} /> Add question type
            </button>

            <div className="cr-totals">
              <span className="cr-total">Questions <strong>{totalQ}</strong></span>
              <span className="cr-total">Total marks <strong>{totalM}</strong></span>
            </div>
          </div>

          <div>
            <label className="label" htmlFor="cr-notes">Anything else? <span style={{ color: 'var(--text-3)', fontWeight: 600 }}>(optional)</span></label>
            <div style={{ position: 'relative' }}>
              <textarea
                id="cr-notes"
                className="field"
                placeholder="e.g. 2-hour exam, focus on chapters 3 and 4, keep the language simple"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                rows={3}
                style={{ resize: 'vertical', paddingRight: 56 }}
              />
              <button
                type="button"
                className="icon-btn"
                onClick={handleVoiceInput}
                aria-label={isListening ? 'Listening' : 'Speak your instructions'}
                style={{
                  position: 'absolute', bottom: 12, right: 12, width: 36, height: 36,
                  ...(isListening ? { background: 'rgba(251,113,133,0.15)', borderColor: 'rgba(251,113,133,0.5)', color: 'var(--rose)' } : {}),
                }}
              >
                <Mic size={16} />
              </button>
            </div>
          </div>

          {error && (
            <div role="alert" style={{ marginTop: 20, padding: '12px 16px', borderRadius: 14, background: 'rgba(251,113,133,0.1)', border: '1px solid rgba(251,113,133,0.35)', color: '#FDA4AF', fontSize: 14, fontWeight: 600 }}>
              {error}
            </div>
          )}
        </section>

        <div className="cr-actions">
          <Link href="/" className="btn-ghost" style={{ padding: '13px 22px' }}>Cancel</Link>
          <button onClick={handleSubmit} className="btn-primary" disabled={!material.trim()} style={{ padding: '15px 30px', fontSize: 16 }}>
            <Sparkles size={18} /> Generate paper
          </button>
        </div>
      </main>
    </div>
  );
}
