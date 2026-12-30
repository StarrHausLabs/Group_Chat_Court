import type { MetadataRoute } from "next";
import { SITE } from "@/components/site/contact";

export const dynamic = "force-static";

const PAGES = ["", "support/", "privacy/", "terms/", "delete-account/", "child-safety/"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((page) => ({ url: `${SITE}/${page}` }));
}
