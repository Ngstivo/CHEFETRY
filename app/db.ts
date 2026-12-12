import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
export const ready = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY
);
export const origin =
  process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
export function privileged() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
export async function database() {
  const jar = await cookies();
  return createServerClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => jar.getAll(),
        setAll: (values) => {
          try {
            for (const { name, value, options } of values)
              jar.set(name, value, options);
          } catch {
            /* Read-only render. Actions can refresh cookies. */
          }
        },
      },
    },
  );
}
