import { ImageResponse } from "next/og";
import { site } from "@/config/site";

const SIZES = [180, 192, 512];

export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const size = Number((await params).size);
  if (!SIZES.includes(size)) return new Response("Not found", { status: 404 });
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #8b5cf6, #ec4899)",
          color: "white",
          fontSize: size * 0.55,
          fontWeight: 800,
        }}
      >
        {site.name[0]}
      </div>
    ),
    { width: size, height: size },
  );
}
