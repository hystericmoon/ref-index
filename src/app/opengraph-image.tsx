import { ImageResponse } from "next/og";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/brand";
import { LOGO_RATIO, logoDataUri } from "@/lib/logo";

export const alt = `${SITE_NAME}: ${SITE_TAGLINE}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The kinds of site in the collection (src/lib/categories.ts), shown as chips.
const KINDS = ["Portfolios", "Studios", "SaaS", "E-commerce", "Editorial", "UI libraries"];

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "#d8f04a",
          color: "#0d0d0d",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 28, color: "#0d0d0d", letterSpacing: 2, textTransform: "uppercase" }}>
          Free design references
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- drawn on the server, where next/image does not work */}
          <img alt="" src={logoDataUri("#0d0d0d")} width={Math.round(200 * LOGO_RATIO)} height={200} />
          <div style={{ fontSize: 40, color: "#2b2f12", maxWidth: 900, lineHeight: 1.3 }}>
            {`${SITE_TAGLINE} Thousands of well-designed sites, curated, no paywall.`}
          </div>
        </div>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
          {KINDS.map((g) => (
            <div
              key={g}
              style={{ display: "flex", fontSize: 24, padding: "8px 18px", borderRadius: 999, border: "2px solid #0d0d0d", color: "#0d0d0d" }}
            >
              {g}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
