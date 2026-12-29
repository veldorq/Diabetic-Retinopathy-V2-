import { AlertTriangle } from 'lucide-react';

export function DisclaimerBanner() {
  return (
    <div
      role="note"
      aria-label="Medical screening disclaimer"
      className="border-b border-[#E8C56E] bg-[#FFF8E6] px-4 py-2.5 sm:px-6"
    >
      <div className="mx-auto flex max-w-6xl items-start gap-2.5 text-[13px] font-medium leading-snug text-[#5C3A05] sm:items-center sm:text-sm">
        <AlertTriangle
          className="mt-0.5 h-4 w-4 shrink-0 text-[#9A5B00] sm:mt-0"
          aria-hidden="true"
        />
        <p>
          <strong className="font-bold">Screening Prototype Only</strong> — Not a medical diagnosis. Patients flagged as high risk must be referred to a qualified ophthalmologist.
        </p>
      </div>
    </div>
  );
}
