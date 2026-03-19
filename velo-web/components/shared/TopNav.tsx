'use client';

import { Search, Bell } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const navItems = [
  { label: 'Trang chủ', path: '/' },
  { label: 'Cổ phiếu', path: '/stock/MSFT' },
  { label: 'Portfolio', path: '/portfolio' },
  { label: 'Web3', path: '/web3' },
  { label: 'Cảnh báo', path: '/alerts' },
];

const TopNav = () => {
  const pathname = usePathname();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-3 bg-background/80 backdrop-blur-xl border-b border-border">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
          <span className="text-primary-foreground font-prompt font-bold text-sm">V</span>
        </div>
        <span className="font-prompt font-bold text-lg text-foreground">Velo</span>
      </div>

      <div className="flex items-center gap-1 bg-muted rounded-lg p-1">
        {navItems.map((item) => {
          const isActive = item.path === '/' 
            ? pathname === '/' 
            : pathname.startsWith(item.path);
          return (
            <Link
              key={item.path}
              href={item.path}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
                isActive
                  ? 'bg-card text-card-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>

      <div className="flex items-center gap-3">
        <button className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
          <Search size={16} />
        </button>
        <button className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
          <Bell size={16} />
        </button>
        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary to-secondary" />
      </div>
    </nav>
  );
};

export default TopNav;
