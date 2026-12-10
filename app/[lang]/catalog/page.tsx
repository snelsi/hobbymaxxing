import { getLocale } from "next-intl/server";

import { HobbyCard } from "@/components/HobbyCard";
import { catalogFilters } from "@/lib/hobbies/params";
import { getHobbies } from "@/lib/hobbies/server";

import { Results } from "@/app/catalog/_components/Catalog/Results";

const Page = async ({ searchParams }: PageProps<"/[lang]/catalog">) => {
  const [values, lang] = await Promise.all([searchParams, getLocale()]);
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (typeof value === "string") params.set(key, value);
    else for (const item of value ?? []) params.append(key, item);
  }

  const filters = catalogFilters(params);
  const result = await getHobbies({ lang, ...filters }, true);

  return (
    <Results
      tag={filters.tag}
      page={result.page}
      totalPages={result.totalPages}
      total={result.total}
    >
      {result.items.map((a) => (
        <HobbyCard key={a.id} a={a} />
      ))}
    </Results>
  );
};

export default Page;
