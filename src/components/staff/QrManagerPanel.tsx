import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Printer, RefreshCw, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { restaurantApi } from '../../services/api/client';
import type { StaffTableOverview } from '../../types/domain';

interface QrManagerPanelProps {
  tables: StaffTableOverview[];
  token: string;
  restaurantName: string;
  onRefresh: () => Promise<void>;
}

export function QrManagerPanel({ tables, token, restaurantName, onRefresh }: QrManagerPanelProps) {
  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
  const [confirmRegenId, setConfirmRegenId] = useState<string | null>(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  useEffect(() => {
    let active = true;
    const buildAll = async () => {
      const next: Record<string, string> = {};
      for (const table of tables) {
        const url = `${origin}/t/${table.unique_token}`;
        try {
          next[table.table_id] = await QRCode.toDataURL(url, {
            width: 360,
            margin: 2,
            color: { dark: '#1F1F1D', light: '#FFFFFF' },
          });
        } catch {
          // Leave blank on error
        }
      }
      if (active) setQrMap(next);
    };
    void buildAll();
    return () => {
      active = false;
    };
  }, [tables, origin]);

  const downloadQr = (table: StaffTableOverview) => {
    const dataUrl = qrMap[table.table_id];
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `table-${table.table_number}-qr.png`;
    a.click();
    toast.success(`Downloaded QR code for Table ${table.table_number}`);
  };

  const regenerateToken = async (table: StaffTableOverview) => {
    setRegeneratingId(table.table_id);
    try {
      await restaurantApi.regenerateTableToken(token, table.table_id);
      toast.success(`Regenerated QR for Table ${table.table_number}. Old code deactivated.`);
      setConfirmRegenId(null);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to regenerate QR token.');
    } finally {
      setRegeneratingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="print-hide flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-[#5E5B55]">
          Each QR encodes only an unpredictable table token — never credentials. Regenerating immediately deactivates the previous printed card.
        </p>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#2F4F3E] px-4 text-xs font-medium text-white hover:bg-[#233C2E]"
        >
          <Printer className="h-4 w-4" />
          Print all QR codes (PDF)
        </button>
      </div>

      <div className="print-qr-grid grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {tables.map((table) => {
          const dataUrl = qrMap[table.table_id];
          const path = `/t/${table.unique_token}`;
          const isConfirming = confirmRegenId === table.table_id;

          return (
            <article
              key={table.table_id}
              className="print-qr-card flex flex-col items-center rounded-xl border border-[#E4DFD5] bg-white p-5 text-center"
            >
              <p className="font-display text-sm font-semibold text-[#5E5B55]">{restaurantName}</p>
              <div className="mt-3 aspect-square w-44 overflow-hidden rounded-lg border border-[#F0ECE4] bg-white p-2">
                {dataUrl ? (
                  <img
                    src={dataUrl}
                    alt={`QR code for Table ${table.table_number}`}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-[#8E897F]">
                    Generating…
                  </div>
                )}
              </div>

              <h3 className="mt-3 font-display text-xl font-semibold text-[#1F1F1D]">
                Table {table.table_number}
              </h3>
              <p className="mt-0.5 text-xs text-[#5E5B55]">Scan to view menu & order</p>
              <p className="mt-1.5 w-full truncate font-mono text-[10px] text-[#8E897F]" title={table.unique_token}>
                {table.unique_token}
              </p>

              <div className="print-hide mt-4 w-full space-y-2 border-t border-[#F0ECE4] pt-3">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => downloadQr(table)}
                    className="inline-flex min-h-[34px] flex-1 items-center justify-center gap-1 rounded-lg border border-[#E4DFD5] bg-[#FAF8F5] text-xs font-medium text-[#1F1F1D] hover:bg-[#F2EFE9]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    PNG
                  </button>
                  <Link
                    to={path}
                    className="inline-flex min-h-[34px] flex-1 items-center justify-center gap-1 rounded-lg border border-[#E4DFD5] bg-[#FAF8F5] text-xs font-medium text-[#1F1F1D] hover:bg-[#F2EFE9]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open
                  </Link>
                </div>

                {isConfirming ? (
                  <div className="space-y-1.5 rounded-lg bg-[#B91C1C]/5 p-2">
                    <p className="text-[11px] text-[#B91C1C]">Deactivate old QR & rotate?</p>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        disabled={regeneratingId === table.table_id}
                        onClick={() => void regenerateToken(table)}
                        className="min-h-[30px] flex-1 rounded bg-[#B91C1C] text-[11px] font-medium text-white"
                      >
                        {regeneratingId === table.table_id ? 'Rotating…' : 'Rotate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRegenId(null)}
                        className="min-h-[30px] flex-1 rounded border border-[#E4DFD5] bg-white text-[11px] text-[#1F1F1D]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmRegenId(table.table_id)}
                    className="inline-flex min-h-[32px] w-full items-center justify-center gap-1 rounded-lg text-xs text-[#5E5B55] hover:bg-[#F2EFE9] hover:text-[#B91C1C]"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Regenerate token
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
