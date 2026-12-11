'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { assessmentApi, Assessment } from '@/lib/api';
import TopBar from '@/components/TopBar';
import { MoreHorizontal, Search, Plus, Trash2, ExternalLink } from 'lucide-react';

const fmt = (d?: string) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

function StatusChip({ status }: { status: Assessment['status'] }) {
  if (status === 'completed') return <span className="chip chip-ready">Ready</span>;
  if (status === 'failed') return <span className="chip chip-failed">Failed</span>;
  return <span className="chip chip-busy">Generating</span>;
}

function PaperCard({ a, onDelete }: { a: Assessment; onDelete: (id: string) => void }) {
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const title = a.result?.title || a.title || 'Untitled paper';
  const ready = a.status === 'completed';
  const totalQ = a.blueprint?.reduce((s, b) => s + b.quantity, 0);

  return (
    <div
      className="paper-card glass"
      onClick={() => ready && router.push(`/result/${a._id}`)}
      style={{ cursor: ready ? 'pointer' : 'default' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <StatusChip status={a.status} />
        <div style={{ position: 'relative' }}>
          <button
            className="icon-btn"
            style={{ width: 34, height: 34 }}
            aria-label="Paper options"
            onClick={(e) => { e.stopPropagation(); setMenu(!menu); }}
          >
            <MoreHorizontal size={18} />
          </button>
          {menu && (
            <div className="card-menu glass" onClick={(e) => e.stopPropagation()}>
              {ready && (
                <Link href={`/result/${a._id}`} className="card-menu-item">
                  <ExternalLink size={15} /> Open paper
                </Link>
              )}
              <button className="card-menu-item danger" onClick={() => { setMenu(false); onDelete(a._id); }}>
                <Trash2 size={15} /> Delete
              </button>
            </div>
          )}
        </div>
      </div>

      <h3 className="paper-title">{title}</h3>
      {a.result?.subject && <p style={{ color: 'var(--text-2)', fontSize: 14, marginTop: -6 }}>{a.result.subject}</p>}

      <div className="paper-meta">
        <span>Created {fmt(a.createdAt)}</span>
        {a.dueDate && <span>Due {fmt(a.dueDate)}</span>}
        {!!totalQ && <span>{totalQ} questions</span>}
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="glass rise" style={{ borderRadius: 32, padding: '56px 32px', textAlign: 'center', marginTop: 8 }}>
      <svg width="168" height="120" viewBox="0 0 168 120" aria-hidden="true" style={{ display: 'block', margin: '0 auto 24px' }}>
        <defs>
          <linearGradient id="es" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#A78BFA" /><stop offset="1" stopColor="#3B82F6" />
          </linearGradient>
        </defs>
        <rect x="18" y="22" width="70" height="88" rx="10" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.14)" transform="rotate(-10 53 66)" />
        <rect x="82" y="20" width="70" height="88" rx="10" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.14)" transform="rotate(9 117 64)" />
        <rect x="48" y="8" width="72" height="96" rx="10" fill="url(#es)" />
        <rect x="60" y="30" width="48" height="5" rx="2.5" fill="#fff" fillOpacity="0.9" />
        <rect x="60" y="44" width="36" height="5" rx="2.5" fill="#fff" fillOpacity="0.6" />
        <rect x="60" y="58" width="42" height="5" rx="2.5" fill="#fff" fillOpacity="0.6" />
        <rect x="60" y="72" width="28" height="5" rx="2.5" fill="#fff" fillOpacity="0.6" />
      </svg>
      <h2 className="display" style={{ fontSize: 24, fontWeight: 600, marginBottom: 10 }}>No papers yet</h2>
      <p style={{ color: 'var(--text-2)', lineHeight: 1.6, maxWidth: 420, margin: '0 auto 28px' }}>
        Paste a chapter or upload your notes, pick the kind of questions you want, and get a ready-to-print paper with an answer key.
      </p>
      <Link href="/create" id="empty-create-btn" className="btn-primary" style={{ padding: '14px 26px' }}>
        <Plus size={18} strokeWidth={2.6} /> Make your first paper
      </Link>
    </div>
  );
}

export default function HomePage() {
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const load = () => assessmentApi.list().then(setAssessments).catch(() => {}).finally(() => setLoaded(true));
    load();
    const interval = setInterval(load, 5000);
    return () => clearInterval(interval);
  }, []);

  const filtered = assessments.filter((a) =>
    `${a.result?.title || ''} ${a.title || ''} ${a.result?.subject || ''}`.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this paper? This can’t be undone.')) return;
    try {
      await assessmentApi.delete(id);
      setAssessments((prev) => prev.filter((a) => a._id !== id));
    } catch (err) {
      console.error('Failed to delete', err);
    }
  };

  const count = assessments.length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <style dangerouslySetInnerHTML={{ __html: `
        .home-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; margin: 24px 0 32px; flex-wrap: wrap; }
        .home-tools { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
        .home-search { display: flex; align-items: center; gap: 10px; width: 300px; max-width: 100%; padding: 0 16px; border-radius: 999px; }
        .home-search input { flex: 1; min-width: 0; background: transparent; border: none; outline: none; color: var(--text); font: inherit; font-size: 15px; padding: 12px 0; }
        .home-search input::placeholder { color: var(--text-3); }
        .home-search:focus-within { border-color: rgba(167,139,250,0.6); }
        .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 18px; }
        .paper-card { position: relative; display: flex; flex-direction: column; gap: 14px; padding: 20px 22px 22px; border-radius: 24px; min-height: 190px; transition: background 0.15s ease, border-color 0.15s ease; }
        .paper-card:hover { background: var(--glass-strong); border-color: rgba(255,255,255,0.2); }
        .paper-title { font-size: 19px; font-weight: 800; line-height: 1.3; letter-spacing: -0.01em; margin-top: 6px; }
        .paper-meta { margin-top: auto; display: flex; flex-wrap: wrap; gap: 8px; }
        .paper-meta span { font-size: 12px; font-weight: 600; color: var(--text-2); padding: 5px 10px; border-radius: 999px; background: rgba(255,255,255,0.05); }
        .card-menu { position: absolute; right: 0; top: 42px; z-index: 30; min-width: 170px; padding: 6px; border-radius: 16px; background: rgba(22,19,47,0.92); }
        .card-menu-item { display: flex; align-items: center; gap: 10px; width: 100%; padding: 10px 12px; border-radius: 10px; background: none; border: none; color: var(--text); font: inherit; font-size: 14px; font-weight: 600; text-decoration: none; cursor: pointer; text-align: left; }
        .card-menu-item:hover { background: var(--glass-strong); }
        .card-menu-item.danger { color: var(--rose); }
        @media (max-width: 768px) {
          .home-head { margin-top: 8px; }
          .home-tools { width: 100%; }
          .home-search { width: 100%; }
          .cards { grid-template-columns: 1fr; }
        }
      ` }} />

      <TopBar title="Home" />

      <main className="page page-content">
        <div className="home-head">
          <div>
            <h1 className="page-title">Your papers</h1>
            <p className="page-sub">
              {count > 0
                ? `${count} ${count === 1 ? 'paper' : 'papers'}. Open one to print it or check the answer key.`
                : 'Everything you generate shows up here.'}
            </p>
          </div>
          {count > 0 && (
            <div className="home-tools">
              <label className="home-search glass">
                <Search size={17} color="var(--text-3)" />
                <input placeholder="Search papers" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search papers" />
              </label>
              <Link href="/create" className="btn-primary desktop-only">
                <Plus size={18} strokeWidth={2.6} /> New paper
              </Link>
            </div>
          )}
        </div>

        {!loaded ? null : count === 0 ? (
          <EmptyState />
        ) : filtered.length === 0 ? (
          <p style={{ color: 'var(--text-2)', padding: '40px 0', textAlign: 'center' }}>No papers match “{search}”.</p>
        ) : (
          <div className="cards">
            {filtered.map((a) => <PaperCard key={a._id} a={a} onDelete={handleDelete} />)}
          </div>
        )}
      </main>
    </div>
  );
}
