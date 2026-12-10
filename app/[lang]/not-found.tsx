import { getLocale } from "next-intl/server";

import { PageFailure } from "@/app/_components/PageFailure/PageFailure";
import copy from "@/app/_components/PageFailure/copy.json";

export async function generateMetadata() {
  const locale = await getLocale();
  return { title: copy[locale].notFoundTitle };
}

export default async function NotFound() {
  return <PageFailure locale={await getLocale()} />;
}
