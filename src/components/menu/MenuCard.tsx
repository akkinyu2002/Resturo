import { Plus, Flame } from 'lucide-react';
import { SPICE_LABELS } from '../../constants/domain';
import type { MenuItemRecord } from '../../types/domain';
import { formatNpr } from '../../utils/pricing';
import { DietaryMark } from '../common/OrderStatusBadge';
import { SafeImage } from '../common/SafeImage';

interface MenuCardProps {
  item: MenuItemRecord;
  currency: string;
  onSelect: (item: MenuItemRecord) => void;
  onQuickAdd: (item: MenuItemRecord) => void;
}

export function MenuCard({ item, currency, onSelect, onQuickAdd }: MenuCardProps) {
  const hasOptions = Boolean(
    (item.sizes && item.sizes.length > 0) ||
      (item.addons && item.addons.length > 0) ||
      (item.spice_level && item.spice_level !== 'none'),
  );

  return (
    <article
      className={`group flex h-full flex-col overflow-hidden rounded-xl border border-[#E4DFD5] bg-white transition-transform duration-150 ${
        item.available ? 'hover:-translate-y-0.5 hover:shadow-sm' : 'opacity-75'
      }`}
    >
      <button
        type="button"
        onClick={() => onSelect(item)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#F2EFE9] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2F4F3E]"
        aria-label={`View details for ${item.name}`}
      >
        <SafeImage
          src={item.image_url}
          alt={item.name}
          category={item.category}
          className="h-full w-full transition-transform duration-300 group-hover:scale-[1.02]"
        />
        {!item.available && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#1F1F1D]/55">
            <span className="rounded bg-white px-2.5 py-1 text-xs font-medium text-[#1F1F1D]">
              Sold out
            </span>
          </div>
        )}
      </button>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-2 text-xs text-[#5E5B55]">
          <DietaryMark type={item.dietary_type} />
          <span>{item.category}</span>
          {item.preparation_time > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{item.preparation_time} min</span>
            </>
          )}
          {item.spice_level && item.spice_level !== 'none' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-0.5 text-[#B45309]">
                <Flame className="h-3 w-3" aria-hidden="true" />
                {SPICE_LABELS[item.spice_level]}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelect(item)}
          className="mt-1.5 text-left focus:outline-none focus-visible:underline"
        >
          <h3 className="font-sans text-[16px] font-semibold leading-snug text-[#1F1F1D]">
            {item.name}
          </h3>
        </button>

        <p className="mt-1.5 line-clamp-2 flex-1 text-[13px] leading-relaxed text-[#5E5B55]">
          {item.description}
        </p>

        <div className="mt-4 flex items-center justify-between border-t border-[#F0ECE4] pt-3">
          <span className="font-mono text-[15px] font-semibold tabular-nums text-[#1F1F1D]">
            {formatNpr(item.price, currency)}
          </span>

          {item.available ? (
            <button
              type="button"
              onClick={() => (hasOptions ? onSelect(item) : onQuickAdd(item))}
              className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#2F4F3E] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#233C2E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F4F3E] focus-visible:ring-offset-2"
              aria-label={hasOptions ? `Customize and add ${item.name}` : `Add ${item.name} to cart`}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              {hasOptions ? 'Customize' : 'Add'}
            </button>
          ) : (
            <span className="text-xs font-medium text-[#5E5B55]">Unavailable</span>
          )}
        </div>
      </div>
    </article>
  );
}
