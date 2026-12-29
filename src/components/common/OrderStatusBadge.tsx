import { ORDER_STATUS_LABELS, SERVICE_STATUS_LABELS, TABLE_STATE_LABELS } from '../../constants/domain';
import type { OrderStatus, ServiceRequestStatus, TableDerivedState } from '../../types/domain';

const ORDER_TONE: Record<OrderStatus, string> = {
  pending: 'text-[#B45309] bg-[#B45309]/10',
  accepted: 'text-[#2F4F3E] bg-[#2F4F3E]/10',
  preparing: 'text-[#1D4ED8] bg-[#1D4ED8]/10',
  ready: 'text-[#2F4F3E] bg-[#2F4F3E]/15',
  served: 'text-[#475569] bg-[#475569]/10',
  cancelled: 'text-[#B91C1C] bg-[#B91C1C]/10',
};

const REQUEST_TONE: Record<ServiceRequestStatus, string> = {
  new: 'text-[#B45309] bg-[#B45309]/10',
  acknowledged: 'text-[#1D4ED8] bg-[#1D4ED8]/10',
  completed: 'text-[#2F4F3E] bg-[#2F4F3E]/10',
  cancelled: 'text-[#5E5B55] bg-[#5E5B55]/10',
};

const TABLE_TONE: Record<TableDerivedState, string> = {
  available: 'text-[#2F4F3E] bg-[#2F4F3E]/10',
  occupied: 'text-[#475569] bg-[#475569]/10',
  active_order: 'text-[#1D4ED8] bg-[#1D4ED8]/10',
  bill_requested: 'text-[#B91C1C] bg-[#B91C1C]/10',
  needs_assistance: 'text-[#B45309] bg-[#B45309]/10',
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded px-2 py-0.5 text-xs font-medium ${ORDER_TONE[status]}`}>
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}

export function ServiceStatusBadge({ status }: { status: ServiceRequestStatus }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded px-2 py-0.5 text-xs font-medium ${REQUEST_TONE[status]}`}>
      {SERVICE_STATUS_LABELS[status]}
    </span>
  );
}

export function TableStateBadge({ state }: { state: TableDerivedState }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded px-2 py-0.5 text-xs font-medium ${TABLE_TONE[state]}`}>
      {TABLE_STATE_LABELS[state]}
    </span>
  );
}

export function DietaryMark({ type }: { type: 'veg' | 'non_veg' | 'vegan' | 'beverage' }) {
  if (type === 'beverage') return null;
  const color = type === 'non_veg' ? 'border-[#B91C1C]' : 'border-[#2F4F3E]';
  const dot = type === 'non_veg' ? 'bg-[#B91C1C]' : 'bg-[#2F4F3E]';
  const label = type === 'non_veg' ? 'Non-vegetarian' : type === 'vegan' ? 'Vegan' : 'Vegetarian';
  return (
    <span
      className={`inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[2px] border ${color}`}
      title={label}
      aria-label={label}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
    </span>
  );
}
