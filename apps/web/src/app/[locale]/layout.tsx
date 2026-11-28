import type { Metadata } from "next";
import { Noto_Sans_Arabic } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { DirectionProvider } from "@/components/ui/direction";
import { routing, rtlLocales } from "@/i18n/routing";
import "../globals.css";

const fontSans = Noto_Sans_Arabic({ subsets: ["arabic"], variable: "--font-sans" });

export const metadata: Metadata = { title: "ORVION" };

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const dir = rtlLocales.has(locale) ? "rtl" : "ltr";
  return (
    <html lang={locale} dir={dir} className={fontSans.variable}>
      <body className="min-h-dvh antialiased">
        <DirectionProvider dir={dir}>
          <NextIntlClientProvider>{children}</NextIntlClientProvider>
        </DirectionProvider>
      </body>
    </html>
  );
}
