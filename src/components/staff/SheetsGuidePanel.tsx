import { SHEET_SCHEMA_SPEC } from '../../constants/domain';
import { API_MODE } from '../../services/api/client';

export function SheetsGuidePanel() {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#E4DFD5] bg-white p-5">
        <h3 className="font-display text-xl font-semibold text-[#1F1F1D]">
          Active backend mode:{' '}
          <span className="text-[#2F4F3E]">
            {API_MODE === 'apps_script' ? 'Google Sheets + Apps Script' : 'Built-in Express Adapter'}
          </span>
        </h3>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5E5B55]">
          {API_MODE === 'apps_script'
            ? 'Connected to your deployed Google Apps Script Web App. Owners can edit prices, stock status, hours, and categories directly inside Google Sheets.'
            : 'Currently running against the local Express API sharing the exact 9-worksheet schema so all ordering, kitchen, QR, and auth workflows work end-to-end immediately. Deploy the Apps Script files in backend/ and set VITE_APPS_SCRIPT_URL to connect your live Google Sheet.'}
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#E4DFD5] bg-white">
        <div className="border-b border-[#F0ECE4] px-5 py-4">
          <h3 className="font-display text-lg font-semibold text-[#1F1F1D]">
            Google Sheets database structure (9 worksheets)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#F0ECE4] bg-[#FAF8F5] text-xs text-[#5E5B55]">
              <tr>
                <th className="px-5 py-3 font-medium">Sheet</th>
                <th className="px-5 py-3 font-medium">Columns</th>
                <th className="px-5 py-3 font-medium">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE4]">
              {SHEET_SCHEMA_SPEC.map((sheet) => (
                <tr key={sheet.name}>
                  <td className="whitespace-nowrap px-5 py-3.5 font-medium text-[#1F1F1D]">
                    {sheet.name}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-[#2F4F3E]">
                    {sheet.columns.join(' | ')}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#5E5B55]">{sheet.purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-[#E4DFD5] bg-white p-5">
        <h3 className="font-display text-lg font-semibold text-[#1F1F1D]">Go-live checklist</h3>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-[#5E5B55]">
          <li>Create a blank Google Sheet and run <code className="rounded bg-[#F2EFE9] px-1.5 py-0.5 font-mono text-xs text-[#1F1F1D]">setupSpreadsheet()</code> from <code className="rounded bg-[#F2EFE9] px-1.5 py-0.5 font-mono text-xs text-[#1F1F1D]">scripts/setup-spreadsheet.js</code> to initialize all 9 worksheets.</li>
          <li>Copy the 11 modules from <code className="rounded bg-[#F2EFE9] px-1.5 py-0.5 font-mono text-xs text-[#1F1F1D]">backend/</code> into Extensions → Apps Script.</li>
          <li>Add <code className="rounded bg-[#F2EFE9] px-1.5 py-0.5 font-mono text-xs text-[#1F1F1D]">SPREADSHEET_ID</code> in Project Settings → Script Properties and run <code className="rounded bg-[#F2EFE9] px-1.5 py-0.5 font-mono text-xs text-[#1F1F1D]">setStaffCredential_()</code> once per staff member.</li>
          <li>Deploy as a Web App (Execute as: Me, Access: Anyone) and paste the resulting URL into <code className="rounded bg-[#F2EFE9] px-1.5 py-0.5 font-mono text-xs text-[#1F1F1D]">VITE_APPS_SCRIPT_URL</code> in Vercel.</li>
        </ol>
      </div>
    </div>
  );
}
