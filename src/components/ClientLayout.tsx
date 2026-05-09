import React from 'react';
import { Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import { Home, Calendar as CalendarIcon, LogIn, LogOut, ShieldCheck, Star } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from 'react-i18next';
import { LanguageToggle } from './LanguageToggle';
import { Footer } from './Footer';
import { PropertyToggle } from './PropertyToggle';

export const ClientLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAdmin, logout } = useAuth();
  const { t } = useTranslation();

  const navItems = [
    { path: '/', labelKey: 'nav.home', icon: Home },
    { path: '/booking', labelKey: 'nav.bookings', icon: CalendarIcon },
    { path: '/testimonials', labelKey: 'nav.reviews', icon: Star },
  ];

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-bx-white flex flex-col">
      {/* ─── BRUTALIST HEADER ─────────────────────────────────────────────── */}
      <header className="fixed top-0 inset-x-0 z-50 bg-bx-white border-b-2 border-bx-black">
        <div className="flex items-stretch h-16">
          {/* Wordmark — heavy, locked-up, square */}
          <Link
            to="/"
            className="flex items-center px-5 border-r-2 border-bx-black font-headline text-xl uppercase tracking-tight text-bx-black hover:bg-bx-black hover:text-bx-orange transition-colors duration-100"
          >
            {t('common.alMalak')}
          </Link>

          {/* Multi-Property Toggle — industrial switch */}
          <div className="hidden md:flex items-center px-4 border-r-2 border-bx-black">
            <PropertyToggle />
          </div>

          {/* Spacer */}
          <div className="flex-1" />

          {/* Action cluster — every control is a hard-bordered cell */}
          <div className="flex items-stretch">
            <div className="flex items-center px-3 border-l-2 border-bx-black">
              <LanguageToggle />
            </div>

            {isAdmin && (
              <button
                onClick={() => navigate('/admin')}
                className="flex items-center px-4 border-l-2 border-bx-black text-bx-black hover:bg-bx-black hover:text-bx-orange transition-colors duration-100"
                title={t('nav.adminPortal')}
              >
                <ShieldCheck size={20} strokeWidth={2.5} />
              </button>
            )}

            {user ? (
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-5 border-l-2 border-bx-black text-bx-black hover:bg-bx-black hover:text-bx-orange transition-colors duration-100 font-headline uppercase text-xs tracking-widest"
                title={t('nav.logout')}
              >
                <LogOut size={18} strokeWidth={2.5} />
                <span className="hidden sm:inline">{t('nav.logout')}</span>
              </button>
            ) : (
              <button
                onClick={() => navigate('/login')}
                className="flex items-center gap-2 px-5 border-l-2 border-bx-black bg-bx-black text-bx-white hover:bg-bx-orange hover:text-bx-black transition-colors duration-100 font-headline uppercase text-xs tracking-widest"
              >
                <LogIn size={18} strokeWidth={2.5} />
                <span className="hidden sm:inline">{t('nav.login')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile-only toggle row */}
        <div className="md:hidden flex items-center justify-center border-t-2 border-bx-black px-4 py-2 bg-bx-white">
          <PropertyToggle />
        </div>
      </header>

      {/* Main Content — pad for header (taller on mobile due to toggle row) */}
      <main className="flex-1 pt-16 md:pt-16 pb-32 flex flex-col">
        <div className="pt-12 md:pt-0 flex-1">
          <Outlet />
        </div>
        <Footer />
      </main>

      {/* ─── BRUTALIST BOTTOM NAV ─────────────────────────────────────────── */}
      <nav className="fixed bottom-0 inset-x-0 z-50 grid grid-cols-3 h-20 pb-safe bg-bx-white border-t-2 border-bx-black">
        {navItems.map((item, idx) => {
          const active = isActive(item.path);
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={cn(
                'flex flex-col items-center justify-center duration-100 transition-colors font-headline uppercase tracking-widest text-[10px]',
                idx > 0 && 'border-l-2 border-bx-black',
                active
                  ? 'bg-bx-orange text-bx-black'
                  : 'bg-bx-white text-bx-black hover:bg-bx-black hover:text-bx-white',
              )}
            >
              <item.icon size={22} strokeWidth={2.5} />
              <span className="mt-1">{t(item.labelKey)}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
