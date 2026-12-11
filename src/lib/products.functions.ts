import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";

import { DEFAULT_STORE_SETTINGS, type Product, type StoreSettings } from "./catalog";
import { createPublicSupabase } from "./public-supabase.server";
import { readStoreSettings } from "./store-settings";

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

export const getStoreSettings = createServerFn({ method: "GET" }).handler(
  async (): Promise<StoreSettings> => {
    try {
      const supabase = createPublicSupabase();
      const { data, error } = await readStoreSettings(supabase);
      if (error) {
        console.warn("getStoreSettings falling back to defaults:", error.message);
        return DEFAULT_STORE_SETTINGS;
      }
      if (!data) return DEFAULT_STORE_SETTINGS;
      return {
        hours: data.hours?.trim() || DEFAULT_STORE_SETTINGS.hours,
        address: data.address?.trim() || DEFAULT_STORE_SETTINGS.address,
        phone: data.phone?.trim() || DEFAULT_STORE_SETTINGS.phone,
        whatsapp: data.whatsapp?.trim() || DEFAULT_STORE_SETTINGS.whatsapp,
      };
    } catch (err) {
      console.warn("getStoreSettings failed, using defaults:", err);
      return DEFAULT_STORE_SETTINGS;
    }
  },
);

export const productsQueryOptions = queryOptions({
  queryKey: ["products"],
  queryFn: () => getProducts(),
});

export const storeSettingsQueryOptions = queryOptions({
  queryKey: ["store-settings"],
  queryFn: () => getStoreSettings(),
});
