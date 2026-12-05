"use client";

import { Info } from "lucide-react";
import { useSearchParams } from "next/navigation";

export function CheckoutCancelledNotice({ message }: { message: string }) {
  const searchParams = useSearchParams();
  if (searchParams.get("checkout") !== "cancelled") return null;
  return (
    <div role="status" className="mb-6 flex items-start gap-3 rounded-2xl bg-laguna/70 p-4 text-mar">
      <Info aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
      <p>{message}</p>
    </div>
  );
}
