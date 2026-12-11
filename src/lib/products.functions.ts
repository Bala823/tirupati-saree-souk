import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";

import type { Product } from "./catalog";
import { createPublicSupabase } from "./public-supabase.server";

export const getProducts = createServerFn({ method: "GET" }).handler(async (): Promise<Product[]> => {
  const supabase = createPublicSupabase();
  const { data, error } = await supabase
    .from("products")
    .select("id, name, category, description, price, in_stock, image_path, extra_image_paths, created_at")
    .order("created_at", { ascending: false });
  if (error) {
    console.error("getProducts failed", error.message);
    throw new Error("Could not load products");
  }
  return data;
});

export const productsQueryOptions = queryOptions({
  queryKey: ["products"],
  queryFn: () => getProducts(),
});
