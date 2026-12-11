'use client';

import Link from 'next/link';
import { ArrowLeft, User } from 'lucide-react';
import LogoMark from './LogoMark';
import { BRAND } from '@/lib/brand';

interface TopBarProps {
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
}

export default function TopBar({ title = '', showBack = false, onBack }: TopBarProps) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        .tb-desktop {
          display: flex; align-items: center; justify-content: space-between;
          margin: 16px 16px 8px; padding: 10px 12px 10px 20px; border-radius: 22px;
          position: sticky; top: 16px; z-index: 15;
        }
        .tb-mobile {
          display: none; position: fixed; top: 12px; left: 12px; right: 12px; z-index: 50;
          align-items: center; justify-content: space-between;
          padding: 8px 8px 8px 14px; border-radius: 999px;
          background: rgba(22, 19, 47, 0.82);
        }
        @media (max-width: 768px) {
          .tb-desktop { display: none; }
          .tb-mobile { display: flex; }
        }
      ` }} />

      <header className="tb-desktop glass no-print">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {showBack && (
            <button className="icon-btn" onClick={onBack} aria-label="Go back">
              <ArrowLeft size={18} />
            </button>
          )}
          <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-2)' }}>{title}</span>
        </div>

        <span className="icon-btn" aria-hidden="true" title="Account" style={{ cursor: 'default' }}>
          <User size={18} />
        </span>
      </header>

      <header className="tb-mobile glass no-print">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {showBack ? (
            <button className="icon-btn" onClick={onBack} aria-label="Go back" style={{ width: 36, height: 36 }}>
              <ArrowLeft size={18} />
            </button>
          ) : (
            <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
              <LogoMark size={28} />
              <span className="display" style={{ fontWeight: 700, fontSize: 20, letterSpacing: '-0.04em' }}>{BRAND.name}</span>
            </Link>
          )}
          {showBack && <span style={{ fontWeight: 700, fontSize: 15 }}>{title}</span>}
        </div>
        <span className="icon-btn" aria-hidden="true" style={{ width: 36, height: 36, cursor: 'default' }}>
          <User size={17} />
        </span>
      </header>
    </>
  );
}
