import { getLocale, getTranslations } from "next-intl/server";
import { NavigationSuspense } from "@/components/Skeleton/NavigationSuspense";
import { HobbyQueryProvider } from "@/components/HobbyQueryProvider";
import { discoveryPageSize } from "@/lib/hobbies/query";
import { getHobbies, discoveryDeck } from "@/lib/hobbies/server";
import { pageMetadata } from "@/lib/seo";

import { FeedPageSkeleton } from "@/app/discover/_components/Feed/FeedPageSkeleton";
import { Feed } from "@/app/discover/_components/Feed";

export async function generateMetadata() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("ui")]);

  return pageMetadata({
    path: "/discover",
    title: t("seoDiscoverTitle"),
    description: t("seoDiscoverDescription"),
    locale,
    preview: { id: "birdwatching", alt: t("seoDiscoverImage") },
  });
}

const DiscoveryFeed = async () => {
  const initialPage = await getHobbies({
    lang: await getLocale(),
    pageSize: discoveryPageSize,
    order: "discovery",
  });
  return (
    <HobbyQueryProvider>
      <Feed deck={discoveryDeck} initialPage={initialPage} />
    </HobbyQueryProvider>
  );
};

const Page = () => (
  <NavigationSuspense fallback={<FeedPageSkeleton />}>
    <DiscoveryFeed />
  </NavigationSuspense>
);

export default Page;
