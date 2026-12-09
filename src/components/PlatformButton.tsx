import React from 'react';
import { ExternalLink, Loader2 } from 'lucide-react';
import { MarketplaceId } from '../types/styliq';

export type PlatformId =
  | MarketplaceId
  | 'instagram'
  | 'youtube'
  | 'whatsapp'
  | 'google'
  | 'apple';

interface PlatformTheme {
  label: string;
  resting: string;
  hoverBrand: string;
  badgeBg: string;
  monogram: string;
}

const PLATFORM_THEMES: Record<PlatformId, PlatformTheme> = {
  flipkart: {
    label: 'Flipkart',
    resting: 'bg-white text-[#09090B] border-[#E2E8F0]',
    hoverBrand:
      'hover:border-[#2874F0] hover:shadow-[0_10px_24px_-8px_rgba(40,116,240,0.4)]',
    badgeBg: 'bg-[#2874F0] text-[#FFE500]',
    monogram: 'F',
  },
  amazon: {
    label: 'Amazon',
    resting: 'bg-white text-[#09090B] border-[#E2E8F0]',
    hoverBrand:
      'hover:border-[#FF9900] hover:shadow-[0_10px_24px_-8px_rgba(255,153,0,0.4)]',
    badgeBg: 'bg-[#FF9900] text-[#09090B]',
    monogram: 'a',
  },
  myntra: {
    label: 'Myntra',
    resting: 'bg-white text-[#09090B] border-[#E2E8F0]',
    hoverBrand:
      'hover:border-[#FF3F6C] hover:shadow-[0_10px_24px_-8px_rgba(255,63,108,0.38)]',
    badgeBg: 'bg-gradient-to-br from-[#FF3F6C] to-[#FD913C] text-white',
    monogram: 'M',
  },
  ajio: {
    label: 'AJIO',
    resting: 'bg-white text-[#09090B] border-[#E2E8F0]',
    hoverBrand:
      'hover:border-[#2C4152] hover:shadow-[0_10px_24px_-8px_rgba(44,65,82,0.32)]',
    badgeBg: 'bg-[#2C4152] text-white',
    monogram: 'A',
  },
  meesho: {
    label: 'Meesho',
    resting: 'bg-white text-[#09090B] border-[#E2E8F0]',
    hoverBrand:
      'hover:border-[#F43397] hover:shadow-[0_10px_24px_-8px_rgba(244,51,151,0.38)]',
    badgeBg: 'bg-[#570D48] text-[#F9A8D4]',
    monogram: 'm',
  },
  web: {
    label: 'Web Store',
    resting: 'bg-white text-[#09090B] border-[#E2E8F0]',
    hoverBrand: 'hover:border-[#2563EB] hover:shadow-[0_10px_24px_-8px_rgba(37,99,235,0.28)]',
    badgeBg: 'bg-[#2563EB] text-white',
    monogram: 'W',
  },
  instagram: {
    label: 'Instagram',
    resting: 'bg-white text-[#09090B] border-[#E2E8F0]',
    hoverBrand:
      'hover:border-[#D6249F] hover:shadow-[0_10px_24px_-8px_rgba(214,36,159,0.38)]',
    badgeBg:
      'bg-[radial-gradient(circle_at_30%_107%,#fdf497_0%,#fd5949_45%,#d6249f_75%,#285AEB_95%)] text-white',
    monogram: 'IG',
  },
  youtube: {
    label: 'YouTube',
    resting: 'bg-white text-[#09090B] border-[#E2E8F0]',
    hoverBrand:
      'hover:border-[#FF0000] hover:shadow-[0_10px_24px_-8px_rgba(255,0,0,0.35)]',
    badgeBg: 'bg-[#FF0000] text-white',
    monogram: '▶',
  },
  whatsapp: {
    label: 'WhatsApp',
    resting: 'bg-white text-[#09090B] border-[#E2E8F0]',
    hoverBrand:
      'hover:border-[#25D366] hover:shadow-[0_10px_24px_-8px_rgba(37,211,102,0.35)]',
    badgeBg: 'bg-[#25D366] text-[#09090B]',
    monogram: 'W',
  },
  google: {
    label: 'Google',
    resting: 'bg-white text-[#09090B] border-[#E2E8F0]',
    hoverBrand: 'hover:border-[#4285F4] hover:shadow-[0_10px_24px_-8px_rgba(66,133,244,0.28)]',
    badgeBg: 'bg-[#F4F6FA] text-[#4285F4] border border-[#E2E8F0]',
    monogram: 'G',
  },
  apple: {
    label: 'Apple',
    resting: 'bg-white text-[#09090B] border-[#E2E8F0]',
    hoverBrand: 'hover:border-[#09090B] hover:shadow-[0_10px_24px_-8px_rgba(9,9,11,0.2)]',
    badgeBg: 'bg-[#09090B] text-white',
    monogram: 'A',
  },
};

interface PlatformButtonBaseProps {
  platform: PlatformId;
  variant?: 'tinted' | 'solid' | 'dark';
  loading?: boolean;
  external?: boolean;
  subtitle?: string;
  badgeRight?: string;
  className?: string;
  children?: React.ReactNode;
}

type PlatformAsLink = PlatformButtonBaseProps &
  React.AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
  };

type PlatformAsButton = PlatformButtonBaseProps &
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined;
  };

export type PlatformButtonProps = PlatformAsLink | PlatformAsButton;

/**
 * Luminous Gallery PlatformButton:
 * Crisp white surface with Liquid Silver (#E2E8F0) border, authentic brand logo badge,
 * and vibrant brand-colored hover glow.
 */
export const PlatformButton: React.FC<PlatformButtonProps> = (props) => {
  const {
    platform,
    variant: _variant,
    loading = false,
    external = false,
    subtitle,
    badgeRight,
    className = '',
    children,
    ...rest
  } = props;

  const theme = PLATFORM_THEMES[platform];

  const sharedClasses = [
    'group inline-flex items-center justify-between gap-2.5 px-4 py-3 rounded-xl border',
    'text-xs sm:text-sm font-medium transition-all duration-300 ease-out cursor-pointer',
    'hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]',
    theme.resting,
    theme.hoverBrand,
    className,
  ].join(' ');

  const content = (
    <>
      <div className="flex items-center gap-2.5 min-w-0">
        <span
          className={`w-7 h-7 rounded-lg shrink-0 inline-flex items-center justify-center text-[11px] font-bold tracking-tight ${theme.badgeBg}`}
          aria-hidden="true"
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : theme.monogram}
        </span>
        <div className="min-w-0 text-left">
          <p className="font-semibold text-[#09090B] leading-tight truncate">
            {children ?? theme.label}
          </p>
          {subtitle && (
            <p className="text-[11px] text-[#525866] leading-tight truncate mt-0.5">{subtitle}</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {badgeRight && (
          <span className="text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-md bg-[#F4F6FA] text-[#525866]">
            {badgeRight}
          </span>
        )}
        {external && !loading && (
          <ExternalLink className="w-3.5 h-3.5 text-[#525866] group-hover:text-[#09090B] transition-colors" />
        )}
      </div>
    </>
  );

  if (typeof props.href === 'string') {
    const { href, ...anchorProps } = rest as React.AnchorHTMLAttributes<HTMLAnchorElement> & {
      href: string;
    };
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={sharedClasses}
        {...anchorProps}
      >
        {content}
      </a>
    );
  }

  const buttonProps = rest as React.ButtonHTMLAttributes<HTMLButtonElement>;
  const isDisabled = buttonProps.disabled || loading;

  return (
    <button
      type="button"
      disabled={isDisabled}
      aria-busy={loading}
      className={`${sharedClasses} disabled:opacity-50 disabled:pointer-events-none disabled:hover:translate-y-0`}
      {...buttonProps}
    >
      {content}
    </button>
  );
};
