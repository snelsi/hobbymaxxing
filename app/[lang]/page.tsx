import { getLocale, getTranslations } from "next-intl/server";
import { JsonLdScript } from "next-seo";

import { getPathname } from "@/i18n/navigation";
import { pageMetadata, siteName, siteUrl } from "@/lib/seo";

import { Home } from "@/app/_components/Home";

export async function generateMetadata() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("ui")]);
  const title = t("seoHomeTitle");

  return {
    ...pageMetadata({
      path: "/",
      title,
      description: t("seoHomeDescription"),
      locale,
      preview: { id: "wheel-pottery", alt: t("seoHomeImage") },
    }),
    title: { absolute: `${title} | ${siteName}` },
  };
}

const Page = async () => (
  <>
    <JsonLdScript
      scriptKey="website"
      data={{
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: siteName,
        url: siteUrl + getPathname({ href: "/", locale: await getLocale() }),
      }}
    />
    <Home />
  </>
);

export default Page;
