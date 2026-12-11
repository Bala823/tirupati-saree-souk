import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";
import type { StoreSettings } from "@/lib/catalog";

type StoreSettingsError = {
  code?: string;
  message: string;
};

type StoreSettingsQueryBuilder = {
  select: (columns: string) => {
    eq: (
      column: string,
      value: number,
    ) => {
      maybeSingle: () => Promise<{ data: Partial<StoreSettings> | null; error: StoreSettingsError | null }>;
    };
  };
  upsert: (
    values: StoreSettings & { id: number },
    options: { onConflict: string },
  ) => Promise<{ error: StoreSettingsError | null }>;
};

type ClientWithStoreSettings = {
  from: (table: "store_settings") => StoreSettingsQueryBuilder;
};

function storeSettingsTable(client: SupabaseClient<Database>): StoreSettingsQueryBuilder {
  // store_settings is managed via Lovable schema migrations; cast the table accessor without touching generated types.
  return (client as unknown as ClientWithStoreSettings).from("store_settings");
}

export function isStoreSettingsTableMissing(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const maybe = err as { code?: unknown; message?: unknown };
  const code = typeof maybe.code === "string" ? maybe.code : "";
  const message = typeof maybe.message === "string" ? maybe.message.toLowerCase() : "";
  return (
    code === "PGRST205" ||
    code === "42P01" ||
    (message.includes("store_settings") &&
      (message.includes("schema cache") || message.includes("does not exist")))
  );
}

export async function readStoreSettings(client: SupabaseClient<Database>): Promise<{
  data: Partial<StoreSettings> | null;
  error: StoreSettingsError | null;
}> {
  return storeSettingsTable(client).select("hours, address, phone, whatsapp").eq("id", 1).maybeSingle();
}

export async function upsertStoreSettings(
  client: SupabaseClient<Database>,
  settings: StoreSettings,
): Promise<{ error: StoreSettingsError | null }> {
  return storeSettingsTable(client).upsert({ id: 1, ...settings }, { onConflict: "id" });
}
