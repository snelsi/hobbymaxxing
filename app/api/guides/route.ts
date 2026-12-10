import type { NextRequest } from "next/server";

import { localeSchema } from "@/lib/catalog-schemas";
import { getGuides } from "@/lib/guides/server";

const corsHeaders = { "Access-Control-Allow-Origin": "*" };

export async function GET(request: NextRequest) {
  const parsed = localeSchema.safeParse(
    request.nextUrl.searchParams.get("lang") ?? "en",
  );

  if (!parsed.success) {
    return Response.json(
      { error: "Unsupported lang" },
      { status: 400, headers: corsHeaders },
    );
  }

  const lang = parsed.data;

  const guides = await getGuides(lang);

  return Response.json(
    { lang, items: guides },
    {
      headers: {
        ...corsHeaders,
        "Content-Language": lang,
        "Cache-Control": "public, max-age=300",
      },
    },
  );
}
