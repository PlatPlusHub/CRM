import type { Metadata } from "next";
import { IBM_Plex_Sans, IBM_Plex_Sans_Arabic, Inter, Noto_Sans_Arabic, Roboto_Flex } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { ThemeProvider } from "@/components/app/theme-provider";
import { DirectionProvider } from "@/components/ui/direction";
import { TooltipProvider } from "@/components/ui/tooltip";
import { routing, rtlLocales } from "@/i18n/routing";
import "../globals.css";

// No automatic fallback for Inter: it is Arial, which has Arabic letters of its own and would draw them before Noto can.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", fallback: [] });
const arabic = Noto_Sans_Arabic({ subsets: ["arabic"], variable: "--font-arabic" });
// The Material and Graphite themes' own open fonts; not preloaded, so the default theme downloads none of them.
const material = Roboto_Flex({ subsets: ["latin"], variable: "--font-material", preload: false, fallback: [] });
const graphite = IBM_Plex_Sans({ subsets: ["latin"], variable: "--font-graphite", preload: false, fallback: [] });
const graphiteArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-graphite-arabic",
  preload: false,
});

export const metadata: Metadata = {
  title: "ORVION",
  // Named here, not by an `apple-icon` file: that route has no file extension, so the locale proxy answers it with a page.
  icons: { icon: { url: "/icon.svg", type: "image/svg+xml", sizes: "any" }, apple: { url: "/icons/apple-180.png", sizes: "180x180" } },
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const dir = rtlLocales.has(locale) ? "rtl" : "ltr";
  return (
    // suppressHydrationWarning: next-themes sets the theme class on <html> before React hydrates (one level deep only).
    <html lang={locale} dir={dir} className={`${inter.variable} ${arabic.variable} ${material.variable} ${graphite.variable} ${graphiteArabic.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh antialiased">
        <ThemeProvider>
          <DirectionProvider dir={dir}>
            <TooltipProvider>
              <NextIntlClientProvider>{children}</NextIntlClientProvider>
            </TooltipProvider>
          </DirectionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
