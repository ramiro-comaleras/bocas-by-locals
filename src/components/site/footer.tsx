import { Lock, Mail } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { SiteSettings } from "@/lib/content/site-settings";
import { InstagramIcon } from "@/components/ui/brand-icons";
import { Wave } from "@/components/ui/wave";
import { Logo } from "./logo";
import { WhatsAppIcon, waLink } from "./whatsapp";

export async function Footer({ settings, whatsappNumber }: { settings: SiteSettings; whatsappNumber: string }) {
  const t = await getTranslations("footer");
  const nav = await getTranslations("nav");
  const wa = await getTranslations("whatsapp");
  const { email, instagram } = settings.contact;
  const igHandle = instagram.replace(/^@/, "");
  const year = new Date().getFullYear();

  const linkClass = "tap inline-flex items-center rounded-md text-arena-50/90 hover:text-white hover:underline underline-offset-4";

  return (
    <footer className="on-dark mt-auto bg-mar text-arena-50">
      <Wave className="-mt-px text-white" flip />
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div className="max-w-xs">
          <Logo tone="light" />
          <p className="mt-4 text-sm leading-relaxed text-arena-50/85">{t("tagline")}</p>
          <p className="mt-6 inline-flex items-center gap-2 rounded-pill bg-white/10 px-4 py-2 text-sm font-medium">
            <Lock aria-hidden="true" className="h-4 w-4 text-turquesa" />
            {t("securePayment")}
          </p>
        </div>

        <nav aria-label={t("explore")}>
          <h2 className="font-display text-base font-extrabold tracking-normal text-white">{t("explore")}</h2>
          <ul className="mt-3 space-y-0.5 text-sm">
            <li><Link className={linkClass} href="/restaurants">{nav("restaurants")}</Link></li>
            <li><Link className={linkClass} href="/restaurants/join">{nav("join")}</Link></li>
            <li><Link className={linkClass} href="/experiences">{nav("experiences")}</Link></li>
            <li><Link className={linkClass} href="/about">{nav("about")}</Link></li>
            <li><Link className={linkClass} href="/faq">{nav("faq")}</Link></li>
            <li><Link className={linkClass} href="/contact">{nav("contact")}</Link></li>
          </ul>
        </nav>

        <nav aria-label={t("legal")}>
          <h2 className="font-display text-base font-extrabold tracking-normal text-white">{t("legal")}</h2>
          <ul className="mt-3 space-y-0.5 text-sm">
            <li><Link className={linkClass} href="/terms">{t("terms")}</Link></li>
            <li><Link className={linkClass} href="/privacy">{t("privacy")}</Link></li>
            <li><Link className={linkClass} href="/cancellation-policy">{t("cancellation")}</Link></li>
          </ul>
        </nav>

        <div>
          <h2 className="font-display text-base font-extrabold tracking-normal text-white">{t("contactTitle")}</h2>
          <ul className="mt-3 space-y-0.5 text-sm">
            <li>
              {whatsappNumber ? (
                <a className={`${linkClass} gap-2`} href={waLink(whatsappNumber, wa("default"))} target="_blank" rel="noopener noreferrer">
                  <WhatsAppIcon className="h-4 w-4" /> WhatsApp
                </a>
              ) : (
                <span className="inline-flex min-h-[44px] items-center gap-2 text-arena-50/80">
                  <WhatsAppIcon className="h-4 w-4" /> WhatsApp {t("toDefine")}
                </span>
              )}
            </li>
            <li>
              {email ? (
                <a className={`${linkClass} gap-2`} href={`mailto:${email}`}>
                  <Mail aria-hidden="true" className="h-4 w-4" /> {email}
                </a>
              ) : (
                <span className="inline-flex min-h-[44px] items-center gap-2 text-arena-50/80">
                  <Mail aria-hidden="true" className="h-4 w-4" /> Email {t("toDefine")}
                </span>
              )}
            </li>
            <li>
              {igHandle ? (
                <a className={`${linkClass} gap-2`} href={`https://instagram.com/${igHandle}`} target="_blank" rel="noopener noreferrer">
                  <InstagramIcon className="h-4 w-4" /> @{igHandle}
                </a>
              ) : (
                <span className="inline-flex min-h-[44px] items-center gap-2 text-arena-50/80">
                  <InstagramIcon className="h-4 w-4" /> Instagram {t("toDefine")}
                </span>
              )}
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="container-page py-6 text-xs text-arena-50/75">{t("rights", { year })}</p>
      </div>
    </footer>
  );
}
