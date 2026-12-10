import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { Profile } from "@/app/me/_components/Profile";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ui");

  return {
    title: t("meTitle"),
    description: t("profileCopy"),
    robots: { index: false, follow: true },
  };
}

const Page = () => <Profile />;

export default Page;
