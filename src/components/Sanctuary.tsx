import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar as CalendarIcon, Instagram, MessageCircle, MapPin, ArrowUpRight } from 'lucide-react';
import { OptimizedImage } from './OptimizedImage';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useTranslation } from 'react-i18next';
import { bl, type BilingualField } from '../utils/bilingual';
import { getClientConfig, whatsappHref } from '../config/clientConfig';

interface DayUseSlotRates {
  sunday_rate?: number;
  monday_rate?: number;
  tuesday_rate?: number;
  wednesday_rate?: number;
  thursday_rate?: number;
  friday_rate?: number;
  saturday_rate?: number;
}

interface PricingSettings {
  sunday_rate?: number;
  monday_rate?: number;
  tuesday_rate?: number;
  wednesday_rate?: number;
  thursday_rate?: number;
  friday_rate?: number;
  saturday_rate?: number;
  day_use_rate?: number;
  weekday_rate?: number;
  event_rate?: number;
  day_use_slots?: DayUseSlotRates[];
  special_dates?: { date: string; day_use_price?: number; night_stay_price?: number; price?: number }[];
  discount?: { enabled: boolean; type: 'percent' | 'flat'; value: number; start_date: string; end_date: string };
}

const getMinPrice = (pricing: PricingSettings | undefined, fallback: number): number => {
  if (!pricing) return fallback;
  const nightRates = [
    pricing.sunday_rate, pricing.monday_rate, pricing.tuesday_rate,
    pricing.wednesday_rate, pricing.thursday_rate, pricing.friday_rate,
    pricing.saturday_rate,
    pricing.weekday_rate,
  ];
  const slotRates = (pricing.day_use_slots || []).flatMap(slot => [
    slot.sunday_rate, slot.monday_rate, slot.tuesday_rate,
    slot.wednesday_rate, slot.thursday_rate, slot.friday_rate, slot.saturday_rate,
  ]);
  const specialPrices = (pricing.special_dates || []).flatMap(s => [s.day_use_price, s.night_stay_price, s.price]);
  const allRates = [
    ...nightRates,
    pricing.day_use_rate,
    ...slotRates,
    pricing.event_rate,
    ...specialPrices,
  ].filter((r): r is number => typeof r === 'number' && r > 0);

  if (allRates.length === 0) return fallback;
  let minRate = Math.min(...allRates);
  if (pricing.discount?.enabled && pricing.discount.value > 0) {
    if (pricing.discount.type === 'percent') {
      minRate = Math.round(minRate * (1 - pricing.discount.value / 100));
    } else {
      minRate = Math.max(0, minRate - pricing.discount.value);
    }
  }
  return minRate;
};

interface FeatureItem {
  en: string;
  ar: string;
}

interface FeatureSection {
  titleEn: string;
  titleAr: string;
  items: FeatureItem[];
}

interface PropertyDetails {
  name: string | BilingualField;
  capacity: number;
  area_sqm: number;
  nightly_rate: number;
  headline: string | BilingualField;
  description: string | BilingualField;
  featureSections: FeatureSection[];
  gallery: { url: string; label: string }[];
  pricing?: PricingSettings;
  footerText?: string | BilingualField;
  whatsappNumber?: string;
  licenseNumber?: string;
}

const DEFAULTS: PropertyDetails = {
  name: 'Woody Chalete',
  capacity: 12,
  area_sqm: 850,
  nightly_rate: 120,
  headline: 'Curated Excellence',
  description:
    'Nestled in the heart of the Omani landscape, Woody Chalete offers an unparalleled blend of modern luxury and heritage-inspired architecture. Every corner of this estate has been curated to provide a seamless flow between indoor relaxation and outdoor majesty.',
  featureSections: [],
  gallery: [
    { url: 'https://picsum.photos/seed/oman-bedroom-1/800/1000', label: 'Master Suite: Serene Sands' },
    { url: 'https://picsum.photos/seed/oman-bedroom-2/800/1000', label: 'Guest Wing: Golden Hour' },
    { url: 'https://picsum.photos/seed/oman-kitchen/800/1000', label: 'Culinary Studio' },
  ],
};

interface FooterProps {
  chaletName: string;
  footerText: string;
  whatsappNumber: string;
  licenseNumber: string;
  termsLabel: string;
  aboutLabel: string;
  onTerms: () => void;
  onAbout: () => void;
}

const Footer = React.memo<FooterProps>(({ chaletName, footerText, whatsappNumber, licenseNumber, termsLabel, aboutLabel, onTerms, onAbout }) => {
  const { t } = useTranslation();
  const config = getClientConfig();
  const waHref = whatsappHref(config.social.whatsapp) || whatsappHref(whatsappNumber);
  const year = new Date().getFullYear();
  return (
    <footer className="w-full bg-bx-white border-t-2 border-bx-black">
      <div className="grid grid-cols-1 md:grid-cols-3 divide-y-2 md:divide-y-0 md:divide-x-2 divide-bx-black">
        <div className="p-8 flex flex-col gap-3">
          <div className="font-headline text-3xl uppercase text-bx-black leading-none">{chaletName}</div>
          <p className="text-[11px] font-mono text-bx-black/70 whitespace-pre-line">
            {footerText || `© ${year} ${chaletName}`}
          </p>
          {licenseNumber && (
            <div className="mt-auto inline-flex w-fit border-2 border-bx-black px-2 py-1 text-[10px] uppercase font-headline tracking-widest">
              {t('sanctuary.tourismLicense')}: {licenseNumber}
            </div>
          )}
        </div>

        <div className="p-8 flex flex-col gap-3">
          <span className="font-headline uppercase text-[10px] tracking-widest text-bx-black/60">// LINKS</span>
          <button onClick={onTerms} className="w-fit font-headline uppercase tracking-widest text-sm border-b-2 border-bx-black hover:text-bx-orange transition-colors duration-100">
            {termsLabel}
          </button>
          <button onClick={onAbout} className="w-fit font-headline uppercase tracking-widest text-sm border-b-2 border-bx-black hover:text-bx-orange transition-colors duration-100">
            {aboutLabel}
          </button>
        </div>

        <div className="p-8 flex flex-col gap-3">
          <span className="font-headline uppercase text-[10px] tracking-widest text-bx-black/60">// CONTACT</span>
          <div className="flex flex-col gap-2 font-mono text-sm">
            {waHref && (
              <a href={waHref} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-bx-orange transition-colors duration-100">
                <MessageCircle size={16} strokeWidth={2.5} /> WHATSAPP
              </a>
            )}
            <a href="https://www.instagram.com/wooody_chalete/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-bx-orange transition-colors duration-100">
              <Instagram size={16} strokeWidth={2.5} /> INSTAGRAM
            </a>
            <a href={getClientConfig().location.mapsUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-bx-orange transition-colors duration-100">
              <MapPin size={16} strokeWidth={2.5} /> LOCATION
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
});
Footer.displayName = 'Footer';

export const Sanctuary: React.FC = () => {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [data, setData] = useState<PropertyDetails>(DEFAULTS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      doc(db, 'settings', 'property_details'),
      (snap) => {
        if (snap.exists()) {
          setData({ ...DEFAULTS, ...(snap.data() as PropertyDetails) });
        }
        setLoading(false);
      },
      (error) => {
        console.error('Property details listener error:', error);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="space-y-0 pb-12 animate-pulse">
        <div className="border-b-2 border-bx-black p-6 space-y-4">
          <div className="h-4 bg-bx-black/10 w-32" />
          <div className="h-12 bg-bx-black/10 w-64" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-0 border-b-2 border-bx-black">
          {[1, 2, 3].map((i) => (
            <div key={i} className="aspect-[4/5] bg-bx-black/10 border-r-2 last:border-r-0 border-bx-black" />
          ))}
        </div>
      </div>
    );
  }

  const minPrice = getMinPrice(data.pricing, data.nightly_rate);
  const propertyName = bl(data.name, lang);

  return (
    <div className="space-y-0 pb-12">
      {/* ─── HERO BLOCK ──────────────────────────────────────────────────── */}
      <section className="border-b-2 border-bx-black">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left: identity + price */}
          <div className="lg:col-span-5 p-8 lg:p-12 border-b-2 lg:border-b-0 lg:border-r-2 border-bx-black flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <span className="inline-block border-2 border-bx-black px-2 py-1 font-headline text-[10px] uppercase tracking-widest">
                // {t('sanctuary.estatePreview')}
              </span>
              <h1 className="font-headline uppercase text-bx-black leading-[0.85] text-6xl sm:text-7xl lg:text-8xl tracking-tighter break-words">
                {propertyName}
              </h1>
              <p className="font-mono text-sm leading-relaxed text-bx-black/80 max-w-md">
                {bl(data.description, lang)}
              </p>
            </div>

            {/* Oversized price block */}
            <div className="border-t-2 border-bx-black pt-6 flex items-end justify-between">
              <div>
                <div className="font-headline text-[10px] uppercase tracking-widest text-bx-black/60">
                  {t('sanctuary.from')} / {t('common.perNight')}
                </div>
                <div className="font-headline text-7xl lg:text-8xl leading-none text-bx-black">
                  {minPrice}
                </div>
                <div className="font-headline text-2xl uppercase text-bx-orange leading-none mt-1">
                  {t('common.omr')}
                </div>
              </div>
              <button
                onClick={() => navigate('/booking')}
                className="bx-cta whitespace-nowrap"
              >
                BOOK NOW
                <ArrowUpRight size={20} strokeWidth={3} />
              </button>
            </div>
          </div>

          {/* Right: stats grid */}
          <div className="lg:col-span-7 grid grid-cols-2 grid-rows-2">
            <StatCell
              label="CAPACITY"
              value={`${data.capacity}`}
              unit="GUESTS"
              className="border-b-2 border-r-2 border-bx-black"
            />
            <StatCell
              label="AREA"
              value={`${data.area_sqm}`}
              unit="SQM"
              className="border-b-2 border-bx-black"
              accent
            />
            <StatCell
              label="HEADLINE"
              value={bl(data.headline, lang)}
              isText
              className="border-r-2 border-bx-black"
            />
            <StatCell
              label="STATUS"
              value="LIVE"
              unit="// AVAILABLE"
              accent
            />
          </div>
        </div>
      </section>

      {/* ─── PROPERTY GRID — gallery as engineered tiles ─────────────────── */}
      <section className="border-b-2 border-bx-black">
        <div className="flex items-stretch border-b-2 border-bx-black">
          <div className="px-6 py-4 border-r-2 border-bx-black bg-bx-black text-bx-white font-headline uppercase text-xs tracking-widest">
            // GALLERY
          </div>
          <div className="px-6 py-4 font-mono text-xs flex items-center text-bx-black/70">
            {data.gallery.length.toString().padStart(2, '0')} UNITS
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {data.gallery.map((img, i) => (
            <PropertyCard
              key={i}
              index={i}
              total={data.gallery.length}
              image={img.url}
              label={img.label}
              price={minPrice}
              currency={t('common.omr') as string}
              onSelect={() => navigate('/booking')}
            />
          ))}
        </div>
      </section>

      {/* ─── FEATURE SECTIONS — categorised brutalist tiles ──────────────── */}
      {data.featureSections && data.featureSections.length > 0 && (
        <section className="border-b-2 border-bx-black">
          <div className="px-6 py-4 border-b-2 border-bx-black bg-bx-black text-bx-white font-headline uppercase text-xs tracking-widest">
            // SPEC SHEET
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            {data.featureSections.map((section, i) => {
              const title = lang === 'ar' ? (section.titleAr || section.titleEn) : (section.titleEn || section.titleAr);
              return (
                <div
                  key={i}
                  dir={lang === 'ar' ? 'rtl' : 'ltr'}
                  className={
                    'p-6 bg-bx-white ' +
                    (i % 4 !== 3 ? 'lg:border-r-2 ' : '') +
                    'border-b-2 lg:border-b-0 border-bx-black'
                  }
                >
                  <div className="font-headline text-xs uppercase tracking-widest text-bx-black/60 mb-1">
                    [{(i + 1).toString().padStart(2, '0')}]
                  </div>
                  <h4 className="font-headline text-2xl uppercase text-bx-black mb-4 leading-none break-words">
                    {title}
                  </h4>
                  <ul className="space-y-2 font-mono text-sm">
                    {section.items.map((item, j) => {
                      const label = lang === 'ar' ? (item.ar || item.en) : (item.en || item.ar);
                      return (
                        <li key={j} className="flex items-start gap-2 text-bx-black/85">
                          <span className="text-bx-orange font-bold mt-0.5">›</span>
                          <span>{label}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ─── FOOTER ──────────────────────────────────────────────────────── */}
      <Footer
        chaletName={propertyName}
        footerText={data.footerText ? bl(data.footerText, lang) : ''}
        whatsappNumber={data.whatsappNumber || ''}
        licenseNumber={data.licenseNumber || ''}
        termsLabel={t('sanctuary.termsOfStay')}
        aboutLabel={t('sanctuary.aboutUs')}
        onTerms={() => navigate('/terms')}
        onAbout={() => navigate('/about')}
      />

      {/* ─── FLOATING BOOK NOW — hard-shadow, snap on click ──────────────── */}
      <button
        onClick={() => navigate('/booking')}
        className="fixed bottom-[104px] end-6 z-[60] bx-cta bx-hard-hover bx-hard"
      >
        <CalendarIcon size={20} strokeWidth={3} />
        <span>{t('sanctuary.bookNow')}</span>
      </button>
    </div>
  );
};

/* ─── PRIMITIVES ─────────────────────────────────────────────────────────── */

interface StatCellProps {
  label: string;
  value: string;
  unit?: string;
  isText?: boolean;
  accent?: boolean;
  className?: string;
}

const StatCell: React.FC<StatCellProps> = ({ label, value, unit, isText, accent, className }) => (
  <div
    className={
      'p-6 lg:p-8 flex flex-col justify-between min-h-[140px] lg:min-h-[200px] ' +
      (accent ? 'bg-bx-orange text-bx-black ' : 'bg-bx-white text-bx-black ') +
      (className || '')
    }
  >
    <div className="font-headline text-[10px] uppercase tracking-widest opacity-70">{label}</div>
    <div className={isText ? 'font-headline text-3xl uppercase leading-none break-words' : 'font-headline text-6xl lg:text-7xl leading-none'}>
      {value}
    </div>
    {unit && <div className="font-mono text-[10px] uppercase tracking-widest opacity-70">{unit}</div>}
  </div>
);

interface PropertyCardProps {
  index: number;
  total: number;
  image: string;
  label: string;
  price: number;
  currency: string;
  onSelect: () => void;
}

const PropertyCard: React.FC<PropertyCardProps> = ({ index, total, image, label, price, currency, onSelect }) => {
  // Stamp every card so the grid feels enumerated like a parts catalogue.
  const stamp = `${(index + 1).toString().padStart(2, '0')}/${total.toString().padStart(2, '0')}`;
  const lastCol = (index + 1) % 3 === 0;
  return (
    <div
      className={
        'group relative bg-bx-white border-bx-black border-b-2 ' +
        (lastCol ? '' : 'lg:border-r-2 ') +
        'sm:border-r-2 sm:[&:nth-child(2n)]:border-r-0 lg:[&:nth-child(2n)]:border-r-2 lg:[&:nth-child(3n)]:border-r-0 ' +
        'transition-transform duration-100 hover:-translate-x-[8px] hover:-translate-y-[8px] hover:bx-hard cursor-pointer'
      }
      onClick={onSelect}
    >
      <div className="aspect-[4/5] border-b-2 border-bx-black overflow-hidden bg-bx-black/5">
        <OptimizedImage src={image} alt={label || ''} className="w-full h-full object-cover" />
      </div>
      <div className="p-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="font-headline text-[10px] uppercase tracking-widest text-bx-black/60">
            UNIT [{stamp}]
          </div>
          <div className="font-headline uppercase text-lg leading-tight truncate">
            {label || 'UNTITLED'}
          </div>
        </div>
        <div className="shrink-0 text-end">
          <div className="font-headline text-2xl leading-none text-bx-black">{price}</div>
          <div className="font-headline text-[10px] uppercase tracking-widest text-bx-orange">{currency}/NT</div>
        </div>
      </div>
      {/* Index stamp — top-right ticket */}
      <div className="absolute top-0 end-0 bg-bx-black text-bx-white font-headline text-[10px] uppercase tracking-widest px-2 py-1 border-l-2 border-b-2 border-bx-black">
        ›
      </div>
    </div>
  );
};
