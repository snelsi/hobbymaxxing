import { getLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { hobbyHref } from "@/lib/catalog";
import { getHobby } from "@/lib/hobbies/server";
import { pageMetadata } from "@/lib/seo";

export async function generateHobbyMetadata({
  params,
}: PageProps<"/[lang]/hobbies/[id]">) {
  const [{ id }, locale] = await Promise.all([params, getLocale()]);
  const hobby = await getHobby(id, locale);
  if (!hobby) notFound();

  return pageMetadata({
    path: hobbyHref(hobby.id),
    title: hobby.name,
    description: hobby.description,
    locale,
    preview: { id: hobby.id, alt: hobby.name },
  });
}
