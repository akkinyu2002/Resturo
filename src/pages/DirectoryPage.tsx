import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, QrCode, Users } from 'lucide-react';
import { restaurantApi } from '../services/api/client';
import type { PublicDirectoryTable, RestaurantSettings } from '../types/domain';
import { TableStateBadge } from '../components/common/OrderStatusBadge';

const HERO_IMAGE = '/src/assets/images/cafe_hero_interior_1798558659266.jpg';

export function DirectoryPage() {
  const [settings, setSettings] = useState<RestaurantSettings | null>(null);
  const [tables, setTables] = useState<PublicDirectoryTable[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    restaurantApi
      .getDirectory()
      .then((data) => {
        if (!active) return;
        setSettings(data.settings);
        setTables(data.tables);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load cafe directory.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const brandName = settings?.restaurant_name || 'Patan Hearth';

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1F1F1D]">
      <header className="border-b border-[#E4DFD5] bg-[#FAF8F5]/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-5 sm:px-8">
          <Link
            to="/"
            className="whitespace-nowrap font-display text-xl font-semibold tracking-tight text-[#1F1F1D]"
          >
            {brandName}
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-[#5E5B55] md:flex">
            <a href="#tables" className="whitespace-nowrap hover:text-[#1F1F1D]">
              Tables
            </a>
            <a href="#workflow" className="whitespace-nowrap hover:text-[#1F1F1D]">
              How it works
            </a>
            <Link to="/staff/login" className="whitespace-nowrap hover:text-[#1F1F1D]">
              Kitchen &amp; Staff
            </Link>
          </nav>

          <Link
            to="/staff/login"
            className="inline-flex min-h-[38px] shrink-0 items-center whitespace-nowrap rounded-lg bg-[#2F4F3E] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#233C2E]"
          >
            Staff console
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
        {/* Hero Split */}
        <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-5">
            <p className="text-xs font-medium text-[#5E5B55]">
              {settings?.address || 'Mangal Bazaar Lane, Patan, Lalitpur'} ·{' '}
              {settings?.opening_hours || '07:30 AM – 09:30 PM'}
            </p>
            <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.1] tracking-tight text-[#1F1F1D] [text-wrap:balance] sm:text-5xl">
              Scan your table QR to order directly from the kitchen
            </h1>
            <p className="mt-4 max-w-[44ch] text-[15px] leading-relaxed text-[#5E5B55]">
              Browse today’s available dishes, customize spice or size, request water or your bill in one tap, and follow preparation live — managed simply through Google Sheets.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              {tables[0] ? (
                <Link
                  to={`/t/${tables[0].unique_token}`}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#2F4F3E] px-5 text-sm font-medium text-white transition-colors hover:bg-[#233C2E]"
                >
                  Open Table {tables[0].table_number} menu
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <a
                  href="#tables"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#2F4F3E] px-5 text-sm font-medium text-white transition-colors hover:bg-[#233C2E]"
                >
                  Choose a table
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
              <Link
                to="/staff/login"
                className="inline-flex min-h-[44px] items-center rounded-lg border border-[#E4DFD5] bg-white px-5 text-sm font-medium text-[#1F1F1D] transition-colors hover:bg-[#F2EFE9]"
              >
                Open staff dashboard
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="h-full overflow-hidden rounded-2xl border border-[#E4DFD5] bg-[#F2EFE9]">
              <img
                src={HERO_IMAGE}
                alt="Sunlit Patan Hearth cafe dining room with oak tables and handmade ceramics"
                className="aspect-[16/10] h-full w-full object-cover lg:aspect-auto"
              />
            </div>
          </div>
        </section>

        {/* Active Table QR Directory */}
        <section id="tables" className="mt-16 scroll-mt-20">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4DFD5] pb-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#1F1F1D] sm:text-3xl">
                Select a table QR session
              </h2>
              <p className="mt-1 text-sm text-[#5E5B55]">
                Every table uses a unique, unpredictable token validated on the server before accepting orders.
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-[#5E5B55]">
              {tables.length} active tables
            </span>
          </div>

          {error && (
            <div className="mt-6 rounded-xl border border-[#B91C1C]/30 bg-[#B91C1C]/5 p-4 text-sm text-[#B91C1C]">
              {error}
            </div>
          )}

          {loading ? (
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-32 animate-pulse rounded-xl border border-[#E4DFD5] bg-white" />
              ))}
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {tables.map((table) => (
                <Link
                  key={table.table_id}
                  to={`/t/${table.unique_token}`}
                  className="group flex flex-col justify-between rounded-xl border border-[#E4DFD5] bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-[#2F4F3E]/50 hover:shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-xl font-semibold text-[#1F1F1D]">
                        Table {table.table_number}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#5E5B55]">
                        <span>{table.zone}</span>
                        <span aria-hidden="true">·</span>
                        <Users className="h-3 w-3" aria-hidden="true" />
                        <span className="tabular-nums">{table.seats}</span>
                      </p>
                    </div>
                    <TableStateBadge state={table.state} />
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#F0ECE4] pt-3 text-xs font-medium text-[#2F4F3E]">
                    <span className="inline-flex items-center gap-1.5">
                      <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                      Open ordering menu
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Three-Interface Architecture Summary */}
        <section id="workflow" className="mt-16 border-t border-[#E4DFD5] pt-12">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            <div>
              <p className="text-xs font-medium text-[#2F4F3E]">01. Customer ordering</p>
              <h3 className="mt-2 font-display text-xl font-semibold text-[#1F1F1D]">
                Mobile menu &amp; one-click help
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5E5B55]">
                Guests scan their table code, browse live NPR prices, customize dishes, submit orders, track kitchen progress, or call for water, tissues, or the bill in seconds.
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-[#2F4F3E]">02. Staff &amp; kitchen</p>
              <h3 className="mt-2 font-display text-xl font-semibold text-[#1F1F1D]">
                Tablet KDS &amp; session control
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5E5B55]">
                Role-scoped access for owners, managers, kitchen, and floor staff with ticket age timers, service alerts, explicit table resets, QR PDF printing, and sales charts.
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-[#2F4F3E]">03. Owner management</p>
              <h3 className="mt-2 font-display text-xl font-semibold text-[#1F1F1D]">
                Google Sheets primary database
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5E5B55]">
                Non-technical owners edit menu items, sold-out status, tax percentages, and opening hours inside one structured 9-tab spreadsheet powered by Apps Script.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="mt-16 border-t border-[#E4DFD5] bg-[#F2EFE9]/50 py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 text-xs text-[#5E5B55] sm:px-8">
          <p>{brandName} · {settings?.address || 'Patan, Lalitpur'}</p>
          <p>{settings?.contact_number || '+977 1-5524810'}</p>
        </div>
      </footer>
    </div>
  );
}
