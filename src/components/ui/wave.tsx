type WaveProps = {
  /** Color de relleno (clase de texto Tailwind, el SVG usa currentColor). */
  className?: string;
  flip?: boolean;
};

/** Divisor con forma de ola. Decorativo. */
export function Wave({ className = "text-white", flip = false }: WaveProps) {
  return (
    <div aria-hidden="true" className={`pointer-events-none leading-[0] ${className}`}>
      <svg
        viewBox="0 0 1440 80"
        preserveAspectRatio="none"
        className={`block h-[40px] w-full md:h-[64px] ${flip ? "rotate-180" : ""}`}
      >
        <path
          fill="currentColor"
          d="M0 48c96-18 192-30 288-26s192 24 288 28 192-14 288-26 192-14 288-2 192 30 288 32v26H0Z"
        />
      </svg>
    </div>
  );
}
