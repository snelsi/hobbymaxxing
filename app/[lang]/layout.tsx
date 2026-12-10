import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";

import { HobbyApp, Footer } from "@/components/HobbyApp";
import { languageTag } from "@/i18n/routing";
import { siteName, siteUrl } from "@/lib/seo";

import "@fontsource-variable/manrope";
import "@/app/styles.css";
import "@/app/transitions.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: siteName, template: `%s | ${siteName}` },
  robots: { "max-image-preview": "large" },
};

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
      </body>
    </html>
  );
};

export default Layout;
