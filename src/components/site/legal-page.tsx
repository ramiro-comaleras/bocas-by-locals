import { AlertTriangle } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Markdown } from "@/components/ui/markdown";
import { LEGAL_LAST_UPDATED } from "@/lib/content/legal";
import { formatLongDate } from "@/lib/time";
import { PageHeader } from "./page-header";

export async function LegalPage({ title, markdown, locale }: { title: string; markdown: string; locale: string }) {
  const t = await getTranslations({ locale, namespace: "legal" });
  return (
    <>
      <PageHeader title={title} intro={t("updated", { date: formatLongDate(LEGAL_LAST_UPDATED, locale) })} />
      <div className="container-page py-12">
        <p role="note" className="mb-8 flex max-w-3xl items-start gap-3 rounded-2xl bg-arena p-4 text-sm font-semibold text-terracota">
          <AlertTriangle aria-hidden="true" className="h-5 w-5 shrink-0" />
          {t("draftNotice")}
        </p>
        <Markdown className="max-w-3xl text-mar/90">{markdown}</Markdown>
      </div>
    </>
  );
}
