import {createClient} from "@supabase/supabase-js";

export const cloudMode = import.meta.env.MODE === "cloud";
export const SUPABASE_URL = "https://htstqcoganpruywmpeyh.supabase.co";
export const ADMIN_UID = "1c0f4e29-099e-4fb0-b5a3-daeadea98c93";

let client;

export function cloudClient() {
  client ||= createClient(
    SUPABASE_URL,
    "sb_publishable_Ww9Op9fPmjpokcK04kw9vg_ZSSZZ-LL",
    {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    },
  );

  return client;
}

export async function cloudRequest(method, content) {
  const table = cloudClient().from("catalogs");

  if (method === "GET") {
    const {data, error} = await table
      .select("content")
      .eq("id", "main")
      .single();

    if (error || !data?.content) {
      throw new Error("Облачный каталог пока недоступен.");
    }

    return data.content;
  }

  const {data, error} = await table
    .update({content})
    .eq("id", "main")
    .select("content")
    .single();

  if (error || !data?.content) {
    throw new Error("Не удалось сохранить облачный каталог.");
  }

  return data.content;
}
