import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SERVICE_REQUEST_META } from '../../constants/domain';
import type { AnalyticsSummary, ServiceRequestType } from '../../types/domain';
import { formatNpr } from '../../utils/pricing';

interface AnalyticsPanelProps {
  analytics: AnalyticsSummary | null;
  currency: string;
}

export function AnalyticsPanel({ analytics, currency }: AnalyticsPanelProps) {
  if (!analytics) {
    return (
      <div className="rounded-xl border border-[#E4DFD5] bg-white px-6 py-12 text-center text-sm text-[#5E5B55]">
        Loading sales and service analytics…
      </div>
    );
  }

  const chartData = analytics.daily_revenue.map((d) => ({
    label: d.date.slice(5),
    revenue: d.revenue,
    orders: d.orders,
  }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E4DFD5] bg-white p-4">
          <p className="text-xs text-[#5E5B55]">Weekly revenue</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#1F1F1D]">
            {formatNpr(analytics.weekly_revenue, currency)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E4DFD5] bg-white p-4">
          <p className="text-xs text-[#5E5B55]">Monthly revenue</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#1F1F1D]">
            {formatNpr(analytics.monthly_revenue, currency)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E4DFD5] bg-white p-4">
          <p className="text-xs text-[#5E5B55]">Total / cancelled orders</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#1F1F1D]">
            {analytics.total_orders}{' '}
            <span className="text-sm font-normal text-[#B91C1C]">/ {analytics.cancelled_orders}</span>
          </p>
        </div>
        <div className="rounded-xl border border-[#E4DFD5] bg-white p-4">
          <p className="text-xs text-[#5E5B55]">Average order value</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#1F1F1D]">
            {formatNpr(analytics.average_order_value, currency)}
          </p>
        </div>
      </div>

      <section className="rounded-xl border border-[#E4DFD5] bg-white p-5">
        <h3 className="font-display text-lg font-semibold text-[#1F1F1D]">Daily revenue (last 7 days)</h3>
        <p className="mt-0.5 text-xs text-[#5E5B55]">Excludes cancelled orders. Amounts in {currency}.</p>
        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EFECE4" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#5E5B55', fontSize: 12 }} axisLine={{ stroke: '#E4DFD5' }} tickLine={false} />
              <YAxis tick={{ fill: '#5E5B55', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip
                cursor={{ fill: '#FAF8F5' }}
                formatter={(value: unknown) => [formatNpr(Number(value), currency), 'Revenue']}
                contentStyle={{
                  background: '#FFFFFF',
                  border: '1px solid #E4DFD5',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="revenue" fill="#2F4F3E" radius={[6, 6, 0, 0]} maxBarSize={48} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-[#E4DFD5] bg-white p-5">
          <h3 className="font-display text-lg font-semibold text-[#1F1F1D]">Popular products</h3>
          {analytics.popular_products.length === 0 ? (
            <p className="mt-4 text-sm text-[#5E5B55]">No completed item sales yet.</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#F0ECE4] text-xs text-[#5E5B55]">
                  <tr>
                    <th className="py-2 font-medium">Item</th>
                    <th className="py-2 text-right font-medium">Qty</th>
                    <th className="py-2 text-right font-medium">Sales</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0ECE4]">
                  {analytics.popular_products.map((prod) => (
                    <tr key={prod.product_id}>
                      <td className="py-2.5 text-[#1F1F1D]">{prod.name}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-[#5E5B55]">
                        {prod.quantity}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-[#1F1F1D]">
                        {formatNpr(prod.revenue, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="space-y-4">
          <section className="rounded-xl border border-[#E4DFD5] bg-white p-5">
            <h3 className="font-display text-lg font-semibold text-[#1F1F1D]">Service requests</h3>
            {analytics.service_request_stats.length === 0 ? (
              <p className="mt-3 text-sm text-[#5E5B55]">No service requests logged yet.</p>
            ) : (
              <ul className="mt-3 space-y-2.5 text-sm">
                {analytics.service_request_stats.map((stat) => {
                  const label =
                    SERVICE_REQUEST_META[stat.type as ServiceRequestType]?.shortLabel ?? stat.type;
                  return (
                    <li key={stat.type} className="flex items-center justify-between">
                      <span className="text-[#1F1F1D]">{label}</span>
                      <span className="font-mono text-xs tabular-nums text-[#5E5B55]">
                        {stat.completed} / {stat.count} completed
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-[#E4DFD5] bg-white p-5">
            <h3 className="font-display text-lg font-semibold text-[#1F1F1D]">Payment breakdown</h3>
            <ul className="mt-3 space-y-2 text-sm">
              {analytics.payment_breakdown.map((p) => (
                <li key={p.method} className="flex items-center justify-between">
                  <span className="text-[#1F1F1D]">
                    {p.method === 'pay_at_counter' ? 'Pay at counter' : p.method} ({p.count})
                  </span>
                  <span className="font-mono tabular-nums text-[#1F1F1D]">
                    {formatNpr(p.amount, currency)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
