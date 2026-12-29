import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF8F5] px-6 text-center text-[#1F1F1D]">
      <p className="font-mono text-xs text-[#5E5B55]">404</p>
      <h1 className="mt-2 font-display text-3xl font-semibold">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-[#5E5B55]">
        Scan your table QR code again or return to the cafe directory.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex min-h-[42px] items-center rounded-lg bg-[#2F4F3E] px-5 text-sm font-medium text-white hover:bg-[#233C2E]"
      >
        Go to directory
      </Link>
    </div>
  );
}
