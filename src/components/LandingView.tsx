import React, { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { EDITORIAL_IMAGES } from '../data/catalog';
import { AppView, OccasionId, WaitlistEntry } from '../types/styliq';
import { EditorialImage } from './EditorialImage';

interface LandingViewProps {
  onNavigate: (view: AppView) => void;
  onQuickOccasion: (occasion: OccasionId) => void;
  waitlist: WaitlistEntry[];
  onJoinWaitlist: (entry: WaitlistEntry) => void;
}

const FEATURED_LOOKS: Array<{
  title: string;
  occasion: OccasionId;
  meta: string;
  image: string;
  alt: string;
  summary: string;
}> = [
  {
    title: 'Tailored Linen Clarity',
    occasion: 'tech_interview',
    meta: 'Interview · Warm Weather',
    image: EDITORIAL_IMAGES.menSmart,
    alt: 'Breathable white linen shirt paired with charcoal pleated trousers and espresso loafers',
    summary: 'Airy linen and crisp pleats built for warm commutes and composed rooms.',
  },
  {
    title: 'Indigo Architectural Tailoring',
    occasion: 'campus_presentation',
    meta: 'Presentation · Smart Casual',
    image: EDITORIAL_IMAGES.womenSmart,
    alt: 'Unstructured deep indigo cotton blazer over ivory knit top with stone wide-leg trousers',
    summary: 'Relaxed indigo tailoring over wide-leg stone trousers for all-day ease.',
  },
  {
    title: 'Modern Handloom Edit',
    occasion: 'festive_sangeet',
    meta: 'Festive & Sangeet · Indo-Western',
    image: EDITORIAL_IMAGES.indoWestern,
    alt: 'Indigo handloom kurta, sand linen Nehru vest, ivory trousers, and minimal leather loafers flat-lay',
    summary: 'Breathable handloom indigo paired with reusable ivory separates.',
  },
];

const PRINCIPLES: Array<{ number: string; title: string; body: string }> = [
  {
    number: '01.',
    title: 'Your closet first, strict budgets always',
    body: 'Reuses pieces you already own and never pushes anything over your spend limit.',
  },
  {
    number: '02.',
    title: 'Outfits paired with grooming',
    body: 'Coordinates hair, accessories, scent direction, and quick daily care in one place.',
  },
  {
    number: '03.',
    title: 'Supportive, never judgmental',
    body: 'Zero attractiveness ratings, zero body labels, and zero mandatory photos.',
  },
];

export const LandingView: React.FC<LandingViewProps> = ({
  onNavigate,
  onQuickOccasion,
  waitlist,
  onJoinWaitlist,
}) => {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Student (18–24)');
  const [city, setCity] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleWaitlist = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (waitlist.some((w) => w.email === cleanEmail)) {
      setError('This email is already on the waitlist.');
      return;
    }
    setError('');
    onJoinWaitlist({
      email: cleanEmail,
      role,
      city: city.trim() || 'Not specified',
      joinedAt: new Date().toISOString(),
    });
    setEmail('');
    setCity('');
    setSubmitted(true);
  };

  return (
    <div>
      {/* 1. Split Editorial Hero */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-10 pb-14 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2 lg:py-6">
            <div>
              <p className="text-xs text-[#52524E] tracking-wide mb-5">
                Personal style & grooming · Adults 18+
              </p>
              <h1
                className="font-display font-medium text-[#141413] leading-[1.06] tracking-[-0.015em]"
                style={{ fontSize: 'clamp(2.5rem, 4.4vw, 4rem)' }}
              >
                Your style. Your identity. Your confidence.
              </h1>
              <p className="mt-5 text-base text-[#52524E] leading-relaxed max-w-[46ch]">
                Complete outfits, everyday grooming, and smart wardrobe reuse—tailored to your
                weather and budget.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onNavigate('style')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-[#1B3A4B] text-white rounded-sm hover:bg-[#132A36] transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
                >
                  <span>Try your first look</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('discover')}
                  className="inline-flex items-center px-5 py-3 text-sm font-medium text-[#141413] border border-[#C9C9C0] bg-[#FFFFFF] rounded-sm hover:border-[#141413] transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
                >
                  Build profile
                </button>
              </div>
              <p className="mt-4 text-xs text-[#6E6E68]">
                No photos needed · Works from your existing closet
              </p>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="aspect-[4/3] lg:aspect-auto lg:h-full min-h-[340px] bg-[#EFEFEB] overflow-hidden rounded-sm border border-[#E2E2DC]">
              <EditorialImage
                src={EDITORIAL_IMAGES.hero}
                alt="Two young Indian adults in minimalist tailored indigo and linen smart-casual outfits in a sunlit architectural courtyard"
                className="w-full h-full object-cover object-center"
                fallbackTitle="STYLIQ Lookbook"
                fallbackSubtitle="Modern minimal tailoring for warm climates"
                loading="eager"
              />
            </div>
          </div>
        </div>

        {/* Clean 4-column summary strip */}
        <div className="mt-12 pt-8 border-t border-[#E2E2DC] grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="font-mono text-lg font-medium text-[#141413] tabular-nums">3 looks</p>
            <p className="text-xs text-[#52524E] mt-1">Ready for every occasion</p>
          </div>
          <div>
            <p className="font-mono text-lg font-medium text-[#141413] tabular-nums">100%</p>
            <p className="text-xs text-[#52524E] mt-1">Strictly within your budget</p>
          </div>
          <div>
            <p className="font-mono text-lg font-medium text-[#141413] tabular-nums">Zero</p>
            <p className="text-xs text-[#52524E] mt-1">Face or body scores</p>
          </div>
          <div>
            <p className="font-mono text-lg font-medium text-[#141413] tabular-nums">10 moments</p>
            <p className="text-xs text-[#52524E] mt-1">Interviews to Sangeet & rain</p>
          </div>
        </div>
      </section>

      {/* 2. Featured Occasions */}
      <section className="bg-[#FFFFFF] border-y border-[#E2E2DC] py-14 lg:py-18">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
            <div>
              <p className="text-xs text-[#52524E] mb-1.5">Occasions</p>
              <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#141413]">
                Start from an everyday moment
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('style')}
              className="text-sm font-medium text-[#1B3A4B] hover:underline underline-offset-4 whitespace-nowrap self-start sm:self-auto cursor-pointer"
            >
              Explore Style Me
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {FEATURED_LOOKS.map((look) => (
              <article
                key={look.title}
                className="group flex flex-col bg-[#F7F7F5] border border-[#E2E2DC] rounded-sm overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="aspect-[3/4] overflow-hidden bg-[#EFEFEB]">
                  <EditorialImage
                    src={look.image}
                    alt={look.alt}
                    className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]"
                    fallbackTitle={look.title}
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs text-[#6E6E68]">{look.meta}</p>
                    <h3 className="mt-1 text-base font-semibold text-[#141413]">{look.title}</h3>
                    <p className="mt-1.5 text-sm text-[#52524E] leading-relaxed">{look.summary}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onQuickOccasion(look.occasion)}
                    className="mt-5 pt-4 border-t border-[#E2E2DC] w-full flex items-center justify-between text-xs font-semibold text-[#1B3A4B] hover:text-[#141413] transition-colors cursor-pointer"
                  >
                    <span>Style this occasion</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Principles & Beta Waitlist */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 lg:py-22">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-5">
            <p className="text-xs text-[#52524E] mb-1.5">Why STYLIQ</p>
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#141413] leading-tight">
              Built for real weather, real closets, real budgets
            </h2>
            <div className="mt-6 aspect-[4/3] rounded-sm overflow-hidden border border-[#E2E2DC] bg-[#EFEFEB]">
              <EditorialImage
                src={EDITORIAL_IMAGES.grooming}
                alt="Minimalist grooming essentials flat-lay: smoked glass fragrance bottle, walnut wood comb, brushed steel watch, matte sunscreen, and white cotton handkerchief"
                className="w-full h-full object-cover"
                fallbackTitle="Groom Me Essentials"
              />
            </div>
          </div>

          <div className="lg:col-span-7 divide-y divide-[#E2E2DC] border-y border-[#E2E2DC]">
            {PRINCIPLES.map((item) => (
              <div key={item.number} className="py-7 flex flex-col sm:flex-row gap-2 sm:gap-8">
                <span className="font-mono text-sm text-[#6E6E68] tabular-nums shrink-0 w-10">
                  {item.number}
                </span>
                <div>
                  <h3 className="text-base font-semibold text-[#141413]">{item.title}</h3>
                  <p className="mt-1.5 text-sm text-[#52524E] leading-relaxed max-w-[50ch]">
                    {item.body}
                  </p>
                </div>
              </div>
            ))}

            <form onSubmit={handleWaitlist} className="py-7 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                <h3 className="text-base font-semibold text-[#141413]">Join the early beta</h3>
                <p className="text-xs text-[#6E6E68]">
                  Adults 18–30 · Saved locally{waitlist.length > 0 ? ` · ${waitlist.length} joined` : ''}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-5">
                  <label htmlFor="waitlist-email" className="sr-only">
                    Email address
                  </label>
                  <input
                    id="waitlist-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setSubmitted(false);
                    }}
                    placeholder="you@example.com"
                    className="w-full h-11 px-3 text-sm bg-[#FFFFFF] border border-[#C9C9C0] rounded-sm text-[#141413] placeholder:text-[#6E6E68]"
                    required
                  />
                </div>
                <div className="sm:col-span-4">
                  <label htmlFor="waitlist-role" className="sr-only">
                    Group
                  </label>
                  <select
                    id="waitlist-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full h-11 px-3 text-sm bg-[#FFFFFF] border border-[#C9C9C0] rounded-sm text-[#141413]"
                  >
                    <option>Student (18–24)</option>
                    <option>Early-Career (22–30)</option>
                    <option>Campus Ambassador</option>
                    <option>International</option>
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    className="w-full h-11 px-4 text-sm font-semibold bg-[#1B3A4B] text-white rounded-sm hover:bg-[#132A36] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Join waitlist
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City (optional)"
                  className="w-full sm:max-w-[220px] h-9 px-3 text-xs bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm text-[#141413] placeholder:text-[#6E6E68]"
                />
                {error && <p className="text-xs text-[#8B2635]">{error}</p>}
                {submitted && (
                  <p className="inline-flex items-center gap-1.5 text-xs text-[#1E5631] font-medium">
                    <Check className="w-3.5 h-3.5" />
                    You’re on the local preview waitlist.
                  </p>
                )}
              </div>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
};
