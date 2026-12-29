import { useState } from 'react';
import { Coffee, Cookie, Flame, Pizza, Sandwich, Soup, UtensilsCrossed } from 'lucide-react';
import { isSafeUrl } from '../../utils/workflow';

interface SafeImageProps {
  src?: string;
  alt: string;
  category?: string;
  className?: string;
  eager?: boolean;
}

function getCategoryVisual(category = '') {
  const key = category.toLowerCase();
  if (key.includes('coffee')) return { Icon: Coffee, bg: 'bg-[#EDEAE2]' };
  if (key.includes('drink') || key.includes('tea')) return { Icon: Coffee, bg: 'bg-[#EAECE6]' };
  if (key.includes('pizza')) return { Icon: Pizza, bg: 'bg-[#F0EAE2]' };
  if (key.includes('momo')) return { Icon: Soup, bg: 'bg-[#EFECE4]' };
  if (key.includes('burger')) return { Icon: Sandwich, bg: 'bg-[#EFE9E1]' };
  if (key.includes('dessert')) return { Icon: Cookie, bg: 'bg-[#F2ECE6]' };
  if (key.includes('snack')) return { Icon: Flame, bg: 'bg-[#ECEAE3]' };
  return { Icon: UtensilsCrossed, bg: 'bg-[#EEECE6]' };
}

export function SafeImage({ src, alt, category = '', className = '', eager = false }: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  const valid = isSafeUrl(src) && !failed;
  const { Icon, bg } = getCategoryVisual(category);

  if (!valid) {
    return (
      <div
        className={`flex flex-col items-center justify-center ${bg} text-[#5E5B55] select-none ${className}`}
        aria-label={alt}
      >
        <Icon className="h-7 w-7 opacity-45 stroke-[1.5]" aria-hidden="true" />
        <span className="mt-2 px-3 text-center text-[11px] font-medium tracking-wide text-[#5E5B55]/80">
          {category || 'House Kitchen'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
