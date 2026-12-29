import { useEffect, useState } from 'react';
import { Minus, Plus, X, Flame } from 'lucide-react';
import { SPICE_LABELS } from '../../constants/domain';
import type { CustomizationOption, MenuItemRecord, SpiceLevel } from '../../types/domain';
import { formatNpr, roundMoney } from '../../utils/pricing';
import { DietaryMark } from '../common/OrderStatusBadge';
import { SafeImage } from '../common/SafeImage';

interface ItemCustomizeModalProps {
  item: MenuItemRecord | null;
  currency: string;
  onClose: () => void;
  onAdd: (payload: {
    item: MenuItemRecord;
    quantity: number;
    selectedSize?: CustomizationOption;
    selectedAddons: CustomizationOption[];
    spicePreference?: SpiceLevel;
    specialInstruction: string;
  }) => void;
}

const SPICE_CHOICES: SpiceLevel[] = ['mild', 'medium', 'hot'];

export function ItemCustomizeModal({ item, currency, onClose, onAdd }: ItemCustomizeModalProps) {
  const [selectedSize, setSelectedSize] = useState<CustomizationOption | undefined>(undefined);
  const [selectedAddons, setSelectedAddons] = useState<CustomizationOption[]>([]);
  const [spice, setSpice] = useState<SpiceLevel>('none');
  const [quantity, setQuantity] = useState(1);
  const [instruction, setInstruction] = useState('');

  useEffect(() => {
    if (!item) return;
    setSelectedSize(item.sizes && item.sizes.length > 0 ? item.sizes[0] : undefined);
    setSelectedAddons([]);
    setSpice(item.spice_level && item.spice_level !== 'none' ? item.spice_level : 'none');
    setQuantity(1);
    setInstruction('');
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, onClose]);

  if (!item) return null;

  const toggleAddon = (addon: CustomizationOption) => {
    setSelectedAddons((prev) =>
      prev.some((a) => a.id === addon.id) ? prev.filter((a) => a.id !== addon.id) : [...prev, addon],
    );
  };

  const unitTotal = roundMoney(
    item.price +
      (selectedSize?.price_delta ?? 0) +
      selectedAddons.reduce((sum, a) => sum + a.price_delta, 0),
  );
  const lineTotal = roundMoney(unitTotal * quantity);

  const handleConfirm = () => {
    if (!item.available) return;
    onAdd({
      item,
      quantity,
      selectedSize,
      selectedAddons,
      spicePreference: item.spice_level && item.spice_level !== 'none' ? spice : 'none',
      specialInstruction: instruction.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1F1F1D]/45 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customize-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-[#E4DFD5] bg-[#FAF8F5] shadow-xl sm:rounded-2xl">
        <div className="relative aspect-[16/10] w-full shrink-0 bg-[#F2EFE9]">
          <SafeImage
            src={item.image_url}
            alt={item.name}
            category={item.category}
            className="h-full w-full"
            eager
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close item details"
            className="absolute right-3 top-3 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E4DFD5] bg-white/95 text-[#1F1F1D] transition-colors hover:bg-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <div className="flex items-center gap-2 text-xs text-[#5E5B55]">
            <DietaryMark type={item.dietary_type} />
            <span>{item.category}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{item.preparation_time} min prep</span>
          </div>

          <h2 id="customize-title" className="mt-1.5 font-display text-2xl font-semibold text-[#1F1F1D]">
            {item.name}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#5E5B55]">{item.description}</p>

          {item.sizes && item.sizes.length > 0 && (
            <fieldset className="mt-5 border-t border-[#E4DFD5] pt-4">
              <legend className="text-xs font-semibold text-[#1F1F1D]">Choose size</legend>
              <div className="mt-2.5 space-y-2">
                {item.sizes.map((size) => {
                  const active = selectedSize?.id === size.id;
                  return (
                    <button
                      key={size.id}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`flex min-h-[44px] w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors ${
                        active
                          ? 'border-[#2F4F3E] bg-[#2F4F3E]/5 font-medium text-[#1F1F1D]'
                          : 'border-[#E4DFD5] bg-white text-[#1F1F1D] hover:border-[#CBC4B6]'
                      }`}
                    >
                      <span>{size.label}</span>
                      <span className="font-mono text-xs tabular-nums text-[#5E5B55]">
                        {size.price_delta === 0
                          ? 'Standard'
                          : `${size.price_delta > 0 ? '+' : ''}${formatNpr(size.price_delta, currency)}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          {item.spice_level && item.spice_level !== 'none' && (
            <fieldset className="mt-5 border-t border-[#E4DFD5] pt-4">
              <legend className="flex items-center gap-1.5 text-xs font-semibold text-[#1F1F1D]">
                <Flame className="h-3.5 w-3.5 text-[#B45309]" aria-hidden="true" />
                Spice preference
              </legend>
              <div className="mt-2.5 grid grid-cols-3 gap-2">
                {SPICE_CHOICES.map((level) => {
                  const active = spice === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setSpice(level)}
                      className={`min-h-[42px] rounded-lg border px-3 text-sm transition-colors ${
                        active
                          ? 'border-[#2F4F3E] bg-[#2F4F3E] font-medium text-white'
                          : 'border-[#E4DFD5] bg-white text-[#1F1F1D] hover:border-[#CBC4B6]'
                      }`}
                    >
                      {SPICE_LABELS[level]}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          {item.addons && item.addons.length > 0 && (
            <fieldset className="mt-5 border-t border-[#E4DFD5] pt-4">
              <legend className="text-xs font-semibold text-[#1F1F1D]">Optional add-ons</legend>
              <div className="mt-2.5 space-y-2">
                {item.addons.map((addon) => {
                  const checked = selectedAddons.some((a) => a.id === addon.id);
                  return (
                    <label
                      key={addon.id}
                      className={`flex min-h-[44px] cursor-pointer items-center justify-between rounded-lg border px-3.5 py-2.5 text-sm transition-colors ${
                        checked
                          ? 'border-[#2F4F3E] bg-[#2F4F3E]/5 text-[#1F1F1D]'
                          : 'border-[#E4DFD5] bg-white text-[#1F1F1D] hover:border-[#CBC4B6]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAddon(addon)}
                          className="h-4 w-4 accent-[#2F4F3E]"
                        />
                        {addon.label}
                      </span>
                      <span className="font-mono text-xs tabular-nums text-[#5E5B55]">
                        {addon.price_delta === 0 ? 'Free' : `+${formatNpr(addon.price_delta, currency)}`}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}

          <div className="mt-5 border-t border-[#E4DFD5] pt-4">
            <label htmlFor="special-instruction" className="block text-xs font-semibold text-[#1F1F1D]">
              Special instruction (optional)
            </label>
            <textarea
              id="special-instruction"
              rows={2}
              maxLength={200}
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              placeholder="Allergies, no onion, serve dressing on the side..."
              className="mt-2 w-full rounded-lg border border-[#E4DFD5] bg-white px-3 py-2.5 text-sm text-[#1F1F1D] placeholder:text-[#8E897F] focus:border-[#2F4F3E] focus:outline-none"
            />
          </div>
        </div>

        <div className="border-t border-[#E4DFD5] bg-white p-4">
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center rounded-lg border border-[#E4DFD5] bg-[#FAF8F5]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="inline-flex h-11 w-10 items-center justify-center text-[#1F1F1D] hover:bg-[#EFECE4]"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-[2rem] text-center font-mono text-sm font-semibold tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(30, q + 1))}
                aria-label="Increase quantity"
                className="inline-flex h-11 w-10 items-center justify-center text-[#1F1F1D] hover:bg-[#EFECE4]"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!item.available}
              onClick={handleConfirm}
              className="inline-flex min-h-[44px] flex-1 items-center justify-between rounded-lg bg-[#2F4F3E] px-4 text-sm font-medium text-white transition-colors hover:bg-[#233C2E] disabled:cursor-not-allowed disabled:bg-[#8E897F]"
            >
              <span>{item.available ? 'Add to order' : 'Sold out'}</span>
              <span className="font-mono tabular-nums">{formatNpr(lineTotal, currency)}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
