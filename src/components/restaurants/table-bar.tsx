"use client";

import { useEffect, useState } from "react";
import { buttonClasses } from "@/components/ui/button";

/** Celular: acceso fijo al formulario de mesa. Se esconde cuando el formulario ya está en pantalla. */
export function TableBar({ label, note }: { label: string; note: string }) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const target = document.getElementById("table");
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => setHidden(entry.isIntersecting || entry.boundingClientRect.top < 0), {
      rootMargin: "0px 0px -20% 0px",
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  if (hidden) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-mar/10 bg-white px-5 py-3 lg:hidden">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-mar/80">{note}</p>
        <a href="#table" className={buttonClasses("primary", "md", "shrink-0")}>
          {label}
        </a>
      </div>
    </div>
  );
}
