import type { NextRequest } from "next/server";

import { parseHobbyQuery } from "@/lib/hobbies/params";
import { getHobbies } from "@/lib/hobbies/server";

const corsHeaders = { "Access-Control-Allow-Origin": "*" };

export async function GET(request: NextRequest) {
  const parsed = parseHobbyQuery(request.nextUrl.searchParams);

  if (!parsed.success) {
    const field = parsed.error.issues[0].path[0];
    const error =
      field === "lang" ? "Unsupported lang" : `Invalid ${String(field)}`;

    return Response.json({ error }, { status: 400, headers: corsHeaders });
  }

  const query = parsed.data;

  const hobbies = await getHobbies(query);

  return Response.json(hobbies, {
    headers: {
      ...corsHeaders,
      "Content-Language": query.lang,
      "Cache-Control": "public, max-age=300",
    },
  });
}
