/** Ilustración simple de isla con palmera. Para estados vacíos y 404. Decorativa. */
export function IslandIllustration({ className = "h-40 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 200" className={className} aria-hidden="true">
      <circle cx="232" cy="62" r="30" fill="#FF8A5B" />
      <path d="M0 150c40-10 80-10 120 0s80 10 120 0 60-10 80-6v56H0Z" fill="#38C6B4" />
      <path d="M0 168c40-8 80-8 120 0s80 8 120 0 60-8 80-5v37H0Z" fill="#0B3C49" />
      <ellipse cx="128" cy="150" rx="70" ry="14" fill="#F6E7C8" />
      <path d="M126 148c-2-30 2-58 14-82" stroke="#A53D17" strokeWidth="7" strokeLinecap="round" fill="none" />
      <path d="M140 66c-20-10-42-6-56 8 20-2 36 0 56-8Z" fill="#1F7A5C" />
      <path d="M140 66c8-20 28-30 50-26-16 8-30 16-50 26Z" fill="#1F7A5C" />
      <path d="M140 66c18-6 40 0 52 16-20-6-34-8-52-16Z" fill="#1F7A5C" />
      <path d="M140 66c-6-18-24-30-44-30 14 10 26 18 44 30Z" fill="#1F7A5C" />
      <path d="M140 66c-12 12-16 30-10 46 4-18 6-30 10-46Z" fill="#1F7A5C" />
      <path d="M210 120c10-4 20-4 30 0" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M40 132c10-4 20-4 30 0" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" fill="none" />
    </svg>
  );
}
