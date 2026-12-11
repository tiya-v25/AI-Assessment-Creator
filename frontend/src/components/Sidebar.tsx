'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Users, FileText, Wand2, Library, Settings, Plus } from 'lucide-react';
import LogoMark from './LogoMark';
import { BRAND } from '@/lib/brand';

const navItems = [
  { href: '/', icon: Home, label: 'Home' },
  { href: '/assignments', icon: FileText, label: 'My papers' },
  { href: '/groups', icon: Users, label: 'Classes' },
  { href: '/toolkit', icon: Wand2, label: 'AI toolkit' },
  { href: '/library', icon: Library, label: 'Library' },
];

export default function Sidebar() {
  const pathname = usePathname() || '/';
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <aside id="main-sidebar" className="glass">
      <style dangerouslySetInnerHTML={{ __html: `
        #main-sidebar {
          width: var(--sidebar-w); height: calc(100vh - 32px); margin: 16px 0 16px 16px;
          border-radius: 28px; display: flex; flex-direction: column;
          position: sticky; top: 16px; flex-shrink: 0; z-index: 20; padding: 24px 16px 16px;
        }
        .sb-logo { display: flex; align-items: center; gap: 10px; padding: 0 8px 28px; text-decoration: none; }
        .sb-logo span { font-family: var(--font-display); font-weight: 700; font-size: 26px; letter-spacing: -0.04em; color: var(--text); }
        .sb-new { width: 100%; padding: 14px 16px; font-size: 15px; margin-bottom: 28px; }
        .sb-link {
          position: relative; display: flex; align-items: center; gap: 14px;
          padding: 12px 14px; margin-bottom: 4px; border-radius: 14px;
          color: var(--text-2); text-decoration: none; font-weight: 600; font-size: 15px;
          transition: background 0.15s ease, color 0.15s ease;
        }
        .sb-link:hover { background: var(--glass); color: var(--text); }
        .sb-link.active { background: var(--glass-strong); color: var(--text); }
        .sb-link.active::before {
          content: ''; position: absolute; left: -16px; top: 10px; bottom: 10px; width: 4px;
          border-radius: 0 4px 4px 0; background: var(--grad);
        }
      ` }} />

      <Link href="/" className="sb-logo" aria-label={`${BRAND.name} home`}>
        <LogoMark />
        <span>{BRAND.name}</span>
      </Link>

      <Link href="/create" id="sidebar-create-btn" className="btn-primary sb-new">
        <Plus size={18} strokeWidth={2.6} /> New paper
      </Link>

      <nav style={{ flex: 1 }}>
        {navItems.map(({ href, icon: Icon, label }) => (
          <Link key={href} href={href} className={`sb-link${isActive(href) ? ' active' : ''}`}>
            <Icon size={20} strokeWidth={2} />
            <span>{label}</span>
          </Link>
        ))}
      </nav>

      <Link href="/settings" className={`sb-link${isActive('/settings') ? ' active' : ''}`}>
        <Settings size={20} strokeWidth={2} />
        <span>Settings</span>
      </Link>

    </aside>
  );
}
