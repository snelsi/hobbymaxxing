import { notFound } from "next/navigation";

import { hasHobby } from "@/lib/hobbies/server";
import { NavigationSuspense } from "@/components/Skeleton/NavigationSuspense";
import { DetailsSkeleton } from "@/app/hobbies/_components/Details/DetailsSkeleton";
import { Details } from "@/app/hobbies/_components/Details";

export { generateHobbyMetadata as generateMetadata } from "@/app/hobbies/_metadata";

const Page = async ({ params }: PageProps<"/[lang]/hobbies/[id]">) => {
  const { id } = await params;
  if (!hasHobby(id)) notFound();

  return (
    <main className="page-wrap page-inner">
      <article className="mx-auto max-w-3xl overflow-hidden rounded-2xl border border-line bg-white">
        <NavigationSuspense fallback={<DetailsSkeleton />}>
          <Details id={id} />
        </NavigationSuspense>
      </article>
    </main>
  );
};

export default Page;
