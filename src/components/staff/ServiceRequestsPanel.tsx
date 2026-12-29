import { useState } from 'react';
import { BellRing, Check, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { ROLE_PERMISSIONS, SERVICE_REQUEST_META } from '../../constants/domain';
import { restaurantApi } from '../../services/api/client';
import type { ServiceRequestRecord, ServiceRequestStatus, StaffRole } from '../../types/domain';
import { formatElapsedMinutes } from '../../utils/workflow';
import { ServiceStatusBadge } from '../common/OrderStatusBadge';

interface ServiceRequestsPanelProps {
  requests: ServiceRequestRecord[];
  token: string;
  role: StaffRole;
  onRefresh: () => Promise<void>;
}

export function ServiceRequestsPanel({ requests, token, role, onRefresh }: ServiceRequestsPanelProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const perms = ROLE_PERMISSIONS[role];

  const openRequests = requests.filter((r) => r.status === 'new' || r.status === 'acknowledged');
  const closedRequests = requests.filter((r) => r.status === 'completed' || r.status === 'cancelled');

  const updateStatus = async (requestId: string, status: ServiceRequestStatus) => {
    setBusyId(requestId);
    try {
      await restaurantApi.updateServiceRequest(token, requestId, status);
      toast.success(`Request marked ${status}`);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update request.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <section aria-labelledby="open-requests-heading" className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h3 id="open-requests-heading" className="font-display text-xl font-semibold text-[#1F1F1D]">
            Active requests ({openRequests.length})
          </h3>
        </div>

        {openRequests.length === 0 ? (
          <div className="rounded-xl border border-[#E4DFD5] bg-white px-6 py-10 text-center">
            <BellRing className="mx-auto h-8 w-8 stroke-[1.4] text-[#8E897F]" aria-hidden="true" />
            <p className="mt-2.5 text-sm font-medium text-[#1F1F1D]">All tables are taken care of</p>
            <p className="mt-0.5 text-xs text-[#5E5B55]">
              Water, waiter, bill, and cutlery requests appear here live.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {openRequests.map((req) => (
              <li
                key={req.request_id}
                className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-white p-4 ${
                  req.status === 'new' ? 'border-[#B45309]/50' : 'border-[#E4DFD5]'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-lg font-semibold text-[#1F1F1D]">
                      Table {req.table_number ?? req.table_id} — {SERVICE_REQUEST_META[req.request_type].label}
                    </span>
                    <ServiceStatusBadge status={req.status} />
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-[#5E5B55]">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    <span>{formatElapsedMinutes(req.timestamp)}</span>
                    {req.staff_note && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{req.staff_note}</span>
                      </>
                    )}
                  </p>
                </div>

                {perms.canUpdateRequests && (
                  <div className="flex items-center gap-2">
                    {req.status === 'new' && (
                      <button
                        type="button"
                        disabled={busyId === req.request_id}
                        onClick={() => void updateStatus(req.request_id, 'acknowledged')}
                        className="inline-flex min-h-[38px] items-center rounded-lg border border-[#E4DFD5] bg-white px-3.5 text-xs font-medium text-[#1F1F1D] hover:bg-[#F2EFE9] disabled:opacity-50"
                      >
                        Acknowledge
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === req.request_id}
                      onClick={() => void updateStatus(req.request_id, 'completed')}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#2F4F3E] px-3.5 text-xs font-medium text-white hover:bg-[#233C2E] disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Complete
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {closedRequests.length > 0 && (
        <section aria-labelledby="closed-requests-heading" className="space-y-3">
          <h3 id="closed-requests-heading" className="text-sm font-semibold text-[#5E5B55]">
            Completed & cancelled ({closedRequests.length})
          </h3>
          <div className="overflow-hidden rounded-xl border border-[#E4DFD5] bg-white">
            <ul className="divide-y divide-[#F0ECE4]">
              {closedRequests.slice(0, 12).map((req) => (
                <li key={req.request_id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm opacity-75">
                  <div>
                    <span className="font-medium text-[#1F1F1D]">Table {req.table_number ?? req.table_id}</span>
                    <span className="mx-1.5 text-[#CBC4B6]">·</span>
                    <span className="text-[#5E5B55]">{SERVICE_REQUEST_META[req.request_type].label}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-[#5E5B55]">{formatElapsedMinutes(req.timestamp)}</span>
                    <ServiceStatusBadge status={req.status} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
