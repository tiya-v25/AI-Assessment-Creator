'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, type LucideIcon } from 'lucide-react';
import TopBar from './TopBar';

export default function ComingSoon({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) {
  const router = useRouter();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <TopBar title={title} showBack onBack={() => router.push('/')} />
      <div className="page page-content" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="glass rise" style={{ textAlign: 'center', padding: '48px 40px', borderRadius: 28, maxWidth: 460 }}>
          <div style={{
            width: 64, height: 64, borderRadius: 20, margin: '0 auto 20px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'rgba(139,92,246,0.16)', border: '1px solid rgba(167,139,250,0.35)', color: '#C4B5FD',
          }}>
            <Icon size={28} />
          </div>
          <h1 className="display" style={{ fontSize: 24, fontWeight: 600, marginBottom: 10 }}>{title}</h1>
          <p style={{ color: 'var(--text-2)', lineHeight: 1.6, marginBottom: 28 }}>{text}</p>
          <Link href="/create" className="btn-primary">
            <Plus size={18} strokeWidth={2.6} /> New paper
          </Link>
        </div>
      </div>
    </div>
  );
}
