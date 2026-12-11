import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import { Analytics } from "@vercel/analytics/next";

import { HobbyApp, Footer } from "@/components/HobbyApp";
import { languageTag } from "@/i18n/routing";
import { siteName, siteUrl, socialPreview } from "@/lib/seo";

import "@fontsource-variable/manrope";
import "@/app/styles.css";
import "@/app/transitions.css";

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL(siteUrl),
    title: { default: siteName, template: `%s | ${siteName}` },
    robots: { "max-image-preview": "large" },
    ...socialPreview(await getLocale()),
  };
}

const Layout = async ({ children, modal }: LayoutProps<"/[lang]">) => {
  const locale = await getLocale();

  return (
    <html lang={languageTag(locale)}>
      <body>
        <NextIntlClientProvider>
          <HobbyApp>
            {children}
            <Footer />
            {modal}
          </HobbyApp>
        </NextIntlClientProvider>
        <Analytics />
      </body>
    </html>
  );
};

export default Layout;
