import { join } from "node:path";
import sharp from "sharp";

import { getHobbyCover, hasHobby } from "@/lib/hobbies/server";
import { previewSize } from "@/lib/seo";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/og/[id]">,
) {
  const { id } = await params;
  if (!hasHobby(id)) return new Response(null, { status: 404 });

  const cover = join(process.cwd(), "public", getHobbyCover(id));
  const image = await sharp(cover)
    .resize(previewSize)
    .jpeg({ quality: 82 })
    .toBuffer();

  return new Response(new Uint8Array(image), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
