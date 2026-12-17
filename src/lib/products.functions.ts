import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { Database } from "@/integrations/supabase/types";
import { mapProductRow } from "./product-mapper";

// Product images are public storefront assets. Keep only the permanent Storage
// path in the database and derive the public URL locally (no signing request/cache).
function resolveProductImageUrl(
  client: ReturnType<typeof createStoreProductsClient>,
  reference: string,
): string {
  if (!reference || /^https?:\/\//i.test(reference)) return reference;
  return client.storage.from("product-images").getPublicUrl(reference).data.publicUrl;
}

function createStoreProductsClient() {
  const url =
    process.env["VITE_SUPABASE_URL"] ||
    import.meta.env.VITE_SUPABASE_URL ||
    process.env["SUPABASE_URL"];
  const key =
    process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ||
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) {
    throw new Error("Store products: missing Supabase backend environment variables");
  }

  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}


/** Public storefront list: only sign cover images; gallery files are signed on product detail pages. */
export const listStoreProducts = createServerFn({ method: "GET" }).handler(async () => {
  const client = createStoreProductsClient();
  const { data, error } = await client
    .from("products")
    .select("id,slug,name,brand,sku,category,image_url,price,old_price,rating,rating_count,badge,tags,short_description,stock,active,sort_order")
    .eq("active", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) throw error;

  const rows = data ?? [];

  return rows.map((row) => ({
    ...row,
    image_url: resolveProductImageUrl(client, row.image_url),
    // Gallery paths are resolved only on product detail pages.
    gallery_urls: [],
  })).map(mapProductRow);
});

/** Load the complete text/specifications only for the product detail page. */
export const getStoreProductBySlug = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().trim().min(1).max(160) }))
  .handler(async ({ data }) => {
    const client = createStoreProductsClient();
    const { data: row, error } = await client
      .from("products")
      .select("id,slug,name,brand,sku,category,image_url,price,old_price,rating,rating_count,badge,tags,short_description,description,specs,stock,active,sort_order")
      .eq("slug", data.slug)
      .eq("active", true)
      .maybeSingle();

    if (error) throw error;
    if (!row) return null;

    return mapProductRow({
      ...row,
      image_url: resolveProductImageUrl(client, row.image_url),
      gallery_urls: [],
    });
  });

/** Sign only the selected product gallery when a customer opens its detail page. */
export const getStoreProductGallery = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().trim().min(1).max(160) }))
  .handler(async ({ data }) => {
    const client = createStoreProductsClient();
    const { data: row, error } = await client
      .from("products")
      .select("image_url,gallery_urls")
      .eq("slug", data.slug)
      .eq("active", true)
      .maybeSingle();

    if (error) throw error;
    if (!row) return [];

    const gallery = Array.isArray(row.gallery_urls)
      ? row.gallery_urls.filter((value): value is string => typeof value === "string" && value.length > 0)
      : [];
    const references = [...new Set([row.image_url, ...gallery].filter((value): value is string => typeof value === "string" && value.length > 0))];
    return references.map((reference) => resolveProductImageUrl(client, reference)).filter(Boolean);
  });
