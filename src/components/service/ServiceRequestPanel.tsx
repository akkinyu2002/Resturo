import { useState } from 'react';
import {
  BellRing,
  Droplets,
  Receipt,
  Sparkles,
  Utensils,
  Wind,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { SERVICE_REQUEST_META, SERVICE_REQUEST_TYPES } from '../../constants/domain';
import { restaurantApi } from '../../services/api/client';
import type { ServiceRequestRecord, ServiceRequestType } from '../../types/domain';
import { canCustomerCancelRequest, formatElapsedMinutes } from '../../utils/workflow';
import { ServiceStatusBadge } from '../common/OrderStatusBadge';

const REQUEST_ICONS: Record<ServiceRequestType, typeof Droplets> = {
  water: Droplets,
  waiter: BellRing,
  bill: Receipt,
  tissues: Wind,
  cleaning: Sparkles,
  cutlery: Utensils,
};

interface ServiceRequestPanelProps {
  tableToken: string;
  tableNumber: string;
  sessionId: string;
  requests: ServiceRequestRecord[];
  onRequestsChanged: () => void;
}

export function ServiceRequestPanel({
  tableToken,
  tableNumber,
  sessionId,
  requests,
  onRequestsChanged,
}: ServiceRequestPanelProps) {
  const [submittingType, setSubmittingType] = useState<ServiceRequestType | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const activeByType = new Set(
    requests
      .filter((r) => r.status === 'new' || r.status === 'acknowledged')
      .map((r) => r.request_type),
  );

  const sendRequest = async (type: ServiceRequestType) => {
    if (submittingType || activeByType.has(type)) return;
    setSubmittingType(type);
    try {
      await restaurantApi.createServiceRequest({
        table_token: tableToken,
        session_id: sessionId,
        request_type: type,
      });
      toast.success(`${SERVICE_REQUEST_META[type].shortLabel} request sent for Table ${tableNumber}`);
      onRequestsChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to send request right now.');
    } finally {
      setSubmittingType(null);
    }
  };

  const cancelRequest = async (requestId: string) => {
    setCancellingId(requestId);
    try {
      await restaurantApi.cancelServiceRequest(requestId, tableToken, sessionId);
      toast.success('Request cancelled');
      onRequestsChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not cancel request.');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <section aria-labelledby="service-heading" className="space-y-5">
      <div>
        <h2 id="service-heading" className="font-display text-2xl font-semibold text-[#1F1F1D]">
          Table assistance
        </h2>
        <p className="mt-0.5 text-sm text-[#5E5B55]">
          Tap once to alert our floor team for Table {tableNumber}. You can cancel before acknowledgement.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {SERVICE_REQUEST_TYPES.map((type) => {
          const Icon = REQUEST_ICONS[type];
          const meta = SERVICE_REQUEST_META[type];
          const isActive = activeByType.has(type);
          const isSending = submittingType === type;

          return (
            <button
              key={type}
              type="button"
              disabled={isActive || isSending || submittingType !== null}
              onClick={() => void sendRequest(type)}
              className={`flex min-h-[104px] flex-col items-start justify-between rounded-xl border p-4 text-left transition-all ${
                isActive
                  ? 'border-[#2F4F3E] bg-[#2F4F3E]/5 text-[#2F4F3E]'
                  : 'border-[#E4DFD5] bg-white text-[#1F1F1D] hover:border-[#2F4F3E]/50 hover:shadow-sm'
              } disabled:cursor-not-allowed`}
            >
              <Icon className="h-5 w-5 stroke-[1.6]" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold">{meta.shortLabel}</p>
                <p className="mt-0.5 text-xs text-[#5E5B55]">
                  {isSending ? 'Sending…' : isActive ? 'Requested' : meta.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {requests.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-[#E4DFD5] bg-white">
          <div className="border-b border-[#F0ECE4] px-4 py-3">
            <h3 className="text-sm font-semibold text-[#1F1F1D]">Your table requests</h3>
          </div>
          <ul className="divide-y divide-[#F0ECE4]">
            {requests.map((req) => (
              <li key={req.request_id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-[#1F1F1D]">
                      {SERVICE_REQUEST_META[req.request_type].label}
                    </span>
                    <ServiceStatusBadge status={req.status} />
                  </div>
                  <p className="mt-0.5 text-xs text-[#5E5B55]">
                    {formatElapsedMinutes(req.timestamp)}
                    {req.staff_note ? ` · ${req.staff_note}` : ''}
                  </p>
                </div>

                {canCustomerCancelRequest(req.status) && (
                  <button
                    type="button"
                    disabled={cancellingId === req.request_id}
                    onClick={() => void cancelRequest(req.request_id)}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#E4DFD5] px-3 text-xs font-medium text-[#5E5B55] hover:border-[#B91C1C] hover:text-[#B91C1C] disabled:opacity-60"
                  >
                    <X className="h-3.5 w-3.5" />
                    Cancel
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
