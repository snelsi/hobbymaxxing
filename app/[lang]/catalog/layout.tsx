import type { ReactNode } from "react";
import { getLocale, getTranslations } from "next-intl/server";

import { NavigationSuspense } from "@/components/Skeleton/NavigationSuspense";
import { pageMetadata } from "@/lib/seo";

import { Catalog } from "@/app/catalog/_components/Catalog";
import { CatalogSkeleton } from "@/app/catalog/_components/Catalog/CatalogSkeleton";

export async function generateMetadata() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("ui")]);

  return pageMetadata({
    path: "/catalog",
    title: t("catalogTitle"),
    description: t("seoCatalogDescription"),
    locale,
    preview: { id: "linocut", alt: t("seoCatalogImage") },
  });
}

interface CatalogLayoutProps {
  children: ReactNode;
}

const Layout = async ({ children }: CatalogLayoutProps) => {
  const t = await getTranslations("ui");
  return (
    <main className="page-wrap page-inner">
      <div className="page-heading">
        <h1>{t("catalogTitle")}</h1>
        <p>{t("catalogCopy")}</p>
      </div>
      <Catalog>
        <NavigationSuspense fallback={<CatalogSkeleton />}>
          {children}
        </NavigationSuspense>
      </Catalog>
    </main>
  );
};

export default Layout;
