import { useState } from 'react';
import { RotateCcw, Users } from 'lucide-react';
import { toast } from 'sonner';
import { ROLE_PERMISSIONS } from '../../constants/domain';
import { restaurantApi } from '../../services/api/client';
import type { StaffRole, StaffTableOverview } from '../../types/domain';
import { formatNpr } from '../../utils/pricing';
import { TableStateBadge } from '../common/OrderStatusBadge';

interface TablesPanelProps {
  tables: StaffTableOverview[];
  token: string;
  role: StaffRole;
  currency: string;
  onRefresh: () => Promise<void>;
}

export function TablesPanel({ tables, token, role, currency, onRefresh }: TablesPanelProps) {
  const [confirmTableId, setConfirmTableId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const perms = ROLE_PERMISSIONS[role];

  const handleReset = async (table: StaffTableOverview) => {
    setBusyId(table.table_id);
    try {
      await restaurantApi.resetTable(token, table.table_id);
      toast.success(`Table ${table.table_number} session ended and reset`);
      setConfirmTableId(null);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to reset table.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-[#5E5B55]">
        Served tables stay occupied until staff explicitly end the session so diners can order extra rounds or request the bill seamlessly.
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {tables.map((table) => {
          const isOccupied = Boolean(table.current_session_id);
          const isConfirming = confirmTableId === table.table_id;

          return (
            <article
              key={table.table_id}
              className="flex flex-col justify-between rounded-xl border border-[#E4DFD5] bg-white p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-2xl font-semibold text-[#1F1F1D]">
                      Table {table.table_number}
                    </h3>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#5E5B55]">
                      <span>{table.zone}</span>
                      <span aria-hidden="true">·</span>
                      <Users className="h-3 w-3" aria-hidden="true" />
                      <span className="tabular-nums">{table.seats} seats</span>
                    </p>
                  </div>
                  <TableStateBadge state={table.state} />
                </div>

                <dl className="mt-4 space-y-1.5 border-t border-[#F0ECE4] pt-3 text-xs">
                  <div className="flex justify-between text-[#5E5B55]">
                    <dt>Open orders</dt>
                    <dd className="font-mono font-medium tabular-nums text-[#1F1F1D]">
                      {table.active_order_count}
                    </dd>
                  </div>
                  <div className="flex justify-between text-[#5E5B55]">
                    <dt>Session bill</dt>
                    <dd className="font-mono font-medium tabular-nums text-[#1F1F1D]">
                      {formatNpr(table.active_order_total, currency)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-[#5E5B55]">
                    <dt>Open requests</dt>
                    <dd className="font-mono font-medium tabular-nums text-[#1F1F1D]">
                      {table.open_request_count}
                    </dd>
                  </div>
                </dl>
              </div>

              {perms.canManageTables && isOccupied && (
                <div className="mt-4 border-t border-[#F0ECE4] pt-3">
                  {isConfirming ? (
                    <div className="space-y-2">
                      <p className="text-xs text-[#5E5B55]">End session and clear table?</p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busyId === table.table_id}
                          onClick={() => void handleReset(table)}
                          className="min-h-[34px] flex-1 rounded-lg bg-[#B91C1C] px-2 text-xs font-medium text-white hover:bg-[#991B1B] disabled:opacity-50"
                        >
                          {busyId === table.table_id ? 'Ending…' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmTableId(null)}
                          className="min-h-[34px] flex-1 rounded-lg border border-[#E4DFD5] bg-white px-2 text-xs font-medium text-[#1F1F1D]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmTableId(table.table_id)}
                      className="inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-lg border border-[#E4DFD5] bg-[#FAF8F5] text-xs font-medium text-[#1F1F1D] hover:bg-[#F2EFE9]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      End session & reset
                    </button>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
