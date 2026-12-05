type LogoProps = {
  className?: string;
  tone?: "dark" | "light";
};

/** Marca: sol sobre una ola + wordmark. SVG propio. */
export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="24" fill="#38C6B4" />
      <circle cx="24" cy="21" r="9" fill="#FF8A5B" />
      <path d="M0 29c6-3 10-3 16 0s10 3 16 0 10-3 16 0v19H0Z" fill="#0B3C49" />
      <path d="M0 35c6-3 10-3 16 0s10 3 16 0 10-3 16 0" fill="none" stroke="#BFEDE7" strokeWidth="2" />
    </svg>
  );
}

export function Logo({ className = "", tone = "dark" }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark />
      <span
        className={`font-display text-[1.15rem] leading-none font-extrabold tracking-tight whitespace-nowrap ${
          tone === "light" ? "text-white" : "text-mar"
        }`}
      >
        Bocas <span className={tone === "light" ? "text-laguna" : "text-palmera"}>by Locals</span>
      </span>
    </span>
  );
}
