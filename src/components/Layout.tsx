import { GOOGLE_BUSINESS_LINK } from '../types/googleReviews';
import { NoticeBell } from './MarketplaceTrust';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Menu, X, MessageCircle, UserRound } from 'lucide-react';
import { BUSINESS_INFO } from '../data/defaults';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';
import { buildWhatsAppUrl } from '../utils/format';

export type AppRoute =
  | '/'
  | '/buy'
  | '/marketplace-guide'
  | '/sell'
  | '/wtb'
  | '/services/pc'
  | '/services/console'
  | '/tspc'
  | '/about'
  | '/contact'
  | '/terms'
  | '/warranty'
  | '/returns'
  | '/shipping'
  | '/repair-agreement'
  | '/privacy'
  | '/account'
  | '/notifications'
  | '/messages'
  | `/messages/${string}`
  | `/seller/${string}`
  | '/admin'
  | `/product/${string}`;

interface LayoutProps {
  route: string;
  onNavigate: (path: string) => void;
  children: ReactNode;
}

const TOP_NAV = [
  { label: 'Buy', path: '/buy' },
  { label: 'Sell', path: '/sell' },
  { label: 'Services', path: '/services/pc' },
  { label: 'TSPC', path: '/tspc' },
  { label: 'About', path: '/about' },
];

export function Layout({ route, onNavigate, children }: LayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { settings } = useSite();
  const { user, isAdmin } = useAuth();
  const contentRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const content = contentRef.current;
    if (!content || route === '/admin' || typeof IntersectionObserver === 'undefined') return;
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionPreference.matches) return;
    const observed = new WeakSet<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        if (!motionPreference.matches) entry.target.classList.add('motion-section-entered');
        observer.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -4% 0px', threshold: 0.01 });
    const observeSections = () => {
      content.querySelectorAll('[data-scroll-reveal]').forEach((section) => {
        if (observed.has(section)) return;
        observed.add(section);
        observer.observe(section);
      });
    };
    observeSections();
    const mutations = new MutationObserver(observeSections);
    mutations.observe(content, { childList: true, subtree: true });
    return () => { observer.disconnect(); mutations.disconnect(); };
  }, [route]);

  const navigate = (path: string) => {
    setMenuOpen(false);
    onNavigate(path);
  };

  const whatsappHref = buildWhatsAppUrl(
    settings.whatsappPrimary || BUSINESS_INFO.whatsappPrimaryRaw,
    'Hi THEOS PC Enterprises, I have a hardware or service enquiry.'
  );

  const isAdminRoute = route === '/admin';

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6FA] text-[#18151F]">
      {/* Strict 3-zone top bar */}
      <header className="sticky top-0 z-40 bg-[#0D0D12] text-white border-b border-slate-800/80 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-1.5 sm:gap-3 lg:gap-6">
          {/* Zone 1: Single text element wordmark */}
          <button
            onClick={() => navigate('/')}
            aria-label="THEOS PC home"
            className="theos-brand-wordmark inline-flex items-center gap-2 font-display text-lg font-bold text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-brand-400 focus-visible:outline-offset-4"
          >
            <img src="/brand/theos-pc-mark.webp" alt="" width={36} height={36} className="w-9 h-9 rounded-md object-contain" />
            <span>THEOS <span>PC</span></span>
          </button>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav className="hidden lg:flex items-center gap-5 text-sm font-medium text-slate-300" aria-label="Primary">
            {TOP_NAV.map((item) => {
              const active =
                route === item.path ||
                (item.path === '/services/pc' && route.startsWith('/services')) ||
                (item.path === '/buy' && route.startsWith('/product/'));
              return (
                <button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'text-white border-brand-500'
                      : 'text-slate-300 border-transparent hover:text-white hover:border-slate-500'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action + mobile drawer trigger */}
          <div className="flex items-center gap-1 sm:gap-3 shrink-0">
            {isAdmin && <button onClick={() => navigate('/admin')} className="hidden xl:block text-xs text-slate-300 hover:text-white cursor-pointer">Admin</button>}
            {user?.emailVerified && <NoticeBell key={user.uid} uid={user.uid} onNavigate={navigate}/>}
            {user && <button onClick={() => navigate('/messages')} aria-label="Messages" title="Messages" className="w-9 h-9 rounded-lg hover:bg-slate-800 inline-flex items-center justify-center cursor-pointer"><MessageCircle size={20}/></button>}
            <button onClick={() => navigate('/account')} className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"><UserRound size={16}/><span className="hidden sm:inline">{user ? 'My account' : 'Sign in'}</span><span className="sr-only sm:hidden">{user ? 'My account' : 'Sign in'}</span></button>
            <button
              onClick={() => setMenuOpen((prev) => !prev)}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {menuOpen && (
          <div className="lg:hidden bg-[#18151F] border-t border-slate-800 px-4 py-4 space-y-1">
            {[
              { label: 'Home', path: '/' },
              { label: 'Buy Hardware', path: '/buy' },
              { label: 'Want to Buy (Request)', path: '/wtb' },
              { label: 'Sell Your Hardware (WTS)', path: '/sell' },
              { label: 'PC Services', path: '/services/pc' },
              { label: 'Console Services', path: '/services/console' },
              { label: 'TSPC Certification & Verify', path: '/tspc' },
              { label: 'About THEOS PC', path: '/about' },
              { label: 'Contact', path: '/contact' },
              { label: 'My account', path: '/account' },
              { label: 'Messages', path: '/messages' },
              ...(isAdmin ? [{ label: 'Admin Portal', path: '/admin' }] : []),
            ].map((link) => (
              <button
                key={link.path}
                onClick={() => navigate(link.path)}
                className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  route === link.path
                    ? 'bg-brand-600/20 text-brand-300'
                    : 'text-slate-200 hover:bg-slate-800'
                }`}
              >
                {link.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main ref={contentRef} className="flex-1">{children}</main>

      {/* Footer */}
      {!isAdminRoute && (
        <footer className="bg-[#0D0D12] text-slate-300 border-t border-slate-800 mt-16 no-print">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-slate-800">
              <div>
                <p className="font-display text-lg font-bold text-white">{BUSINESS_INFO.legalName}</p>
                <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                  Independent PC hardware marketplace, refurbished components, and weekend-first servicing based in Chennai, Tamil Nadu.
                </p>
                <p className="text-xs text-slate-400 mt-3">{BUSINESS_INFO.msmeNote}</p>
              </div>

              <div>
                <p className="text-xs font-semibold text-white mb-3">Marketplace & Services</p>
                <ul className="space-y-2 text-sm text-slate-400">
                  <li><button onClick={() => navigate('/buy')} className="hover:text-white cursor-pointer">Buy Hardware</button></li>
                  <li><button onClick={() => navigate('/wtb')} className="hover:text-white cursor-pointer">Want to Buy (WTB)</button></li>
                  <li><button onClick={() => navigate('/sell')} className="hover:text-white cursor-pointer">Sell Hardware (WTS)</button></li>
                  <li><button onClick={() => navigate('/services/pc')} className="hover:text-white cursor-pointer">PC Services</button></li>
                  <li><button onClick={() => navigate('/services/console')} className="hover:text-white cursor-pointer">Console Services</button></li>
                  <li><button onClick={() => navigate('/tspc')} className="hover:text-white cursor-pointer">TSPC Certification</button></li>
                </ul>
              </div>

              <div>
                <p className="text-xs font-semibold text-white mb-3">Policies & Legal</p>
                <ul className="space-y-2 text-sm text-slate-400">
                  <li><button onClick={() => navigate('/marketplace-guide')} className="hover:text-white cursor-pointer">Buying & Selling Guide</button></li>
                  <li><button onClick={() => navigate('/terms')} className="hover:text-white cursor-pointer">Terms & Conditions</button></li>
                  <li><button onClick={() => navigate('/warranty')} className="hover:text-white cursor-pointer">Warranty Policy</button></li>
                  <li><button onClick={() => navigate('/returns')} className="hover:text-white cursor-pointer">Returns & Refunds</button></li>
                  <li><button onClick={() => navigate('/shipping')} className="hover:text-white cursor-pointer">Shipping Policy</button></li>
                  <li><button onClick={() => navigate('/repair-agreement')} className="hover:text-white cursor-pointer">Repair Agreement</button></li>
                  <li><button onClick={() => navigate('/privacy')} className="hover:text-white cursor-pointer">Privacy Policy</button></li>
                </ul>
              </div>

              <div>
                <p className="text-xs font-semibold text-white mb-3">Contact & Community</p>
                <ul className="space-y-2 text-sm text-slate-400">
                  <li className="font-mono text-xs text-slate-300 tabular-nums">{settings.whatsappPrimary}</li>
                  <li className="font-mono text-xs text-slate-300 tabular-nums">{settings.whatsappSecondary}</li>
                  <li>
                    <a href={`mailto:${settings.email}`} className="hover:text-white">
                      {settings.email}
                    </a>
                  </li>
                  <li>{settings.location}</li>
                  <li><a href={GOOGLE_BUSINESS_LINK} target="_blank" rel="noopener noreferrer" className="text-brand-400 hover:text-brand-300">Google Business reviews ↗</a></li>
                  <li><button onClick={() => navigate('/contact')} className="text-brand-400 hover:text-brand-300 cursor-pointer">Contact & Enquiry Hub</button></li>
                </ul>
              </div>
            </div>

            <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
              <p>© {new Date().getFullYear()} THEOS PC Enterprises · Founded 3 August 2025 · Independent Business</p>
              <button onClick={() => navigate('/admin')} className="hover:text-white cursor-pointer">
                Authorized Admin Sign-In
              </button>
            </div>
          </div>
        </footer>
      )}

      {/* Compact Floating WhatsApp Contact Button */}
      {!isAdminRoute && (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Contact THEOS PC on WhatsApp"
          className="fixed bottom-4 right-4 z-30 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium shadow-md transition-colors no-print whitespace-nowrap"
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">WhatsApp</span>
        </a>
      )}
    </div>
  );
}
