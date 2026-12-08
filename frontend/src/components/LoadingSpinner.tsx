import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-slate-600">
      <Loader2 className="h-8 w-8 animate-spin text-[#0455e2]" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}
