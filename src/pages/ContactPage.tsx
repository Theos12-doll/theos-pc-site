import { Mail, MapPin, MessageCircle, Clock, ArrowRight } from 'lucide-react';
import { BUSINESS_INFO } from '../data/defaults';
import { useSite } from '../context/SiteContext';
import { buildWhatsAppUrl, formatIndianPhone } from '../utils/format';

interface ContactPageProps {
  onNavigate: (path: string) => void;
}

export function ContactPage({ onNavigate }: ContactPageProps) {
  const { settings } = useSite();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">Contact THEOS PC</h1>
        <p className="text-sm sm:text-base text-slate-600 mt-2 max-w-2xl">
          Reach out for availability confirmation, WTB sourcing, WTS appraisals, service bookings, or dealer network enquiries.
        </p>
      </div>

      <div data-scroll-reveal className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-start gap-3">
            <MessageCircle className="w-5 h-5 text-brand-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-slate-500">Primary Phone / WhatsApp</p>
              <p className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                {formatIndianPhone(settings.whatsappPrimary)}
              </p>
              <a
                href={buildWhatsAppUrl(settings.whatsappPrimary, 'Hi THEOS PC Enterprises, I have an enquiry.')}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-brand-700 hover:underline"
              >
                Open WhatsApp Chat
              </a>
            </div>
          </div>

          <div className="flex items-start gap-3 pt-4 border-t border-slate-100">
            <MessageCircle className="w-5 h-5 text-brand-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-slate-500">Secondary Phone / WhatsApp</p>
              <p className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                {formatIndianPhone(settings.whatsappSecondary)}
              </p>
              <a
                href={buildWhatsAppUrl(settings.whatsappSecondary, 'Hi THEOS PC Enterprises, I have an enquiry.')}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-brand-700 hover:underline"
              >
                Open WhatsApp Chat
              </a>
            </div>
          </div>

          <div className="flex items-start gap-3 pt-4 border-t border-slate-100">
            <Mail className="w-5 h-5 text-brand-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-slate-500">Business Email</p>
              <a href={`mailto:${settings.email}`} className="text-sm font-semibold text-slate-900 hover:text-brand-700">
                {settings.email}
              </a>
            </div>
          </div>

          <div className="flex items-start gap-3 pt-4 border-t border-slate-100">
            <MapPin className="w-5 h-5 text-brand-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-slate-500">Base Location</p>
              <p className="text-sm font-medium text-slate-900">{settings.location}</p>
              <p className="text-xs text-slate-500 mt-1">{BUSINESS_INFO.msmeNote}</p>
            </div>
          </div>

          <div className="flex items-start gap-3 pt-4 border-t border-slate-100">
            <Clock className="w-5 h-5 text-brand-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-slate-500">Service Schedule</p>
              <p className="text-sm text-slate-700 leading-relaxed">{settings.weekendServiceNote}</p>
            </div>
          </div>
        </div>

        <div className="bg-[#0D0D12] text-white rounded-xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div>
            <h2 className="text-xl font-semibold">Structured Enquiry Forms</h2>
            <p className="text-sm text-slate-300 mt-2">
              Use a form below so we record your exact specs, budget, or device details with a unique reference number before continuing on WhatsApp.
            </p>
          </div>
          <div className="space-y-2.5">
            {[
              { label: 'Want to Buy (Request Hardware)', path: '/wtb' },
              { label: 'Want to Sell (Appraise Hardware)', path: '/sell' },
              { label: 'Book a PC or Console Service', path: '/services/pc' },
              { label: 'Verify a TSPC Certificate', path: '/tspc' },
            ].map((item) => (
              <button
                key={item.path}
                onClick={() => onNavigate(item.path)}
                className="w-full flex items-center justify-between px-4 py-3 rounded-lg bg-[#191621] hover:bg-slate-800 border border-slate-700 text-sm font-medium transition-colors cursor-pointer"
              >
                <span>{item.label}</span>
                <ArrowRight className="w-4 h-4 text-brand-400" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
