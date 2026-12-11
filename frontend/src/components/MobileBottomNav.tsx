'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, FileText, Library, Wand2, Plus } from 'lucide-react';

const tabs = [
  { href: '/', icon: Home, label: 'Home' },
  { href: '/assignments', icon: FileText, label: 'Papers' },
  { href: '/library', icon: Library, label: 'Library' },
  { href: '/toolkit', icon: Wand2, label: 'Toolkit' },
];

export default function MobileBottomNav() {
  const pathname = usePathname() || '/';
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));
  const showFab = pathname === '/' || pathname.startsWith('/assignments');

  return (
    <div className="mobile-bottom-nav-wrapper no-print">
      <style dangerouslySetInnerHTML={{ __html: `
        .mb-fab {
          position: fixed; right: 20px; bottom: 104px; z-index: 51;
          width: 58px; height: 58px; border-radius: 20px; padding: 0;
        }
        .mb-nav {
          position: fixed; left: 12px; right: 12px; bottom: calc(14px + env(safe-area-inset-bottom, 0px)); z-index: 50;
          display: flex; justify-content: space-around; padding: 8px; border-radius: 26px;
          background: rgba(22, 19, 47, 0.86);
        }
        .mb-tab {
          flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px;
          padding: 8px 4px; border-radius: 18px; text-decoration: none;
          color: var(--text-3); font-size: 11px; font-weight: 700;
        }
        .mb-tab.active { color: var(--text); background: var(--glass-strong); }
      ` }} />

      {showFab && (
        <Link href="/create" className="btn-primary mb-fab" aria-label="New paper">
          <Plus size={28} strokeWidth={2.6} />
        </Link>
      )}

      <nav className="mb-nav glass">
        {tabs.map(({ href, icon: Icon, label }) => (
          <Link key={href} href={href} className={`mb-tab${isActive(href) ? ' active' : ''}`}>
            <Icon size={22} strokeWidth={isActive(href) ? 2.4 : 2} />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
