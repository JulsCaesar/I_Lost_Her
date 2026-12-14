import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';

export function StudentForbiddenNotice({ message }: { message: string }) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-xs">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
        <ShieldAlert className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-lg font-bold text-slate-900">Student Access Not Eligible</h2>
      <p className="mt-2 text-sm text-slate-600">{message}</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link
          to="/"
          className="rounded-xl bg-[#0455e2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#033ea8]"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}
