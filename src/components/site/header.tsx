"use client";

import { Menu, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Dialog } from "radix-ui";
import { useEffect, useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { buttonClasses } from "@/components/ui/button";
import { LanguageSwitcher } from "./language-switcher";
import { Logo } from "./logo";

const NAV = [
  { href: "/restaurants", key: "restaurants" },
  { href: "/experiences", key: "experiences" },
  { href: "/about", key: "about" },
  { href: "/faq", key: "faq" },
  { href: "/contact", key: "contact" },
] as const;

export function Header() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const overlay = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!overlay) return;
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [overlay]);

  const transparent = overlay && !scrolled;

  return (
    <header
      className={`${overlay ? "fixed" : "sticky"} inset-x-0 top-0 z-40 transition-colors duration-300 ${
        transparent
          ? "on-dark bg-gradient-to-b from-mar-900/70 to-transparent"
          : "border-b border-mar/10 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85"
      }`}
    >
      <div className="container-page flex h-[68px] items-center justify-between gap-4">
        <Link href="/" aria-label={t("home")} className="tap -ml-1 flex items-center rounded-lg px-1">
          <Logo tone={transparent ? "light" : "dark"} />
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {NAV.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`tap inline-flex items-center rounded-pill px-4 text-[0.95rem] font-medium transition-colors ${
                      transparent
                        ? "text-white hover:bg-white/15"
                        : active
                          ? "bg-laguna/60 text-mar"
                          : "text-mar hover:bg-arena-50"
                    }`}
                  >
                    {t(item.key)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <LanguageSwitcher tone={transparent ? "light" : "dark"} />
          <span className="hidden lg:inline-flex">
            <Link href="/restaurants" className={buttonClasses("primary", "sm")}>
              {t("bookNow")}
            </Link>
          </span>
          <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger
              className={`tap inline-flex items-center justify-center rounded-pill lg:hidden ${
                transparent ? "text-white hover:bg-white/15" : "text-mar hover:bg-arena-50"
              }`}
              aria-label={t("menu")}
            >
              <Menu aria-hidden="true" className="h-6 w-6" />
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-50 bg-mar-900/50 backdrop-blur-sm" />
              <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-[min(88vw,360px)] flex-col bg-arena-50 p-6 shadow-float focus:outline-none">
                <div className="flex items-center justify-between">
                  <Dialog.Title className="font-display text-xl font-extrabold">{t("menu")}</Dialog.Title>
                  <Dialog.Close
                    className="tap inline-flex items-center justify-center rounded-pill hover:bg-arena"
                    aria-label={t("closeMenu")}
                  >
                    <X aria-hidden="true" className="h-6 w-6" />
                  </Dialog.Close>
                </div>
                <Dialog.Description className="sr-only">{t("menu")}</Dialog.Description>
                <nav aria-label="Mobile" className="mt-6">
                  <ul className="flex flex-col gap-1">
                    {NAV.map((item) => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setOpen(false)}
                          className="tap flex items-center rounded-2xl px-4 py-3 font-display text-2xl font-extrabold text-mar hover:bg-arena"
                        >
                          {t(item.key)}
                        </Link>
                      </li>
                    ))}
                    <li>
                      <Link
                        href="/restaurants/join"
                        onClick={() => setOpen(false)}
                        className="tap flex items-center rounded-2xl px-4 py-3 font-semibold text-palmera underline underline-offset-4 hover:bg-arena"
                      >
                        {t("join")}
                      </Link>
                    </li>
                  </ul>
                </nav>
                <Link
                  href="/restaurants"
                  onClick={() => setOpen(false)}
                  className={buttonClasses("primary", "lg", "mt-auto w-full")}
                >
                  {t("bookNow")}
                </Link>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </div>
    </header>
  );
}
