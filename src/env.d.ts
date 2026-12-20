/// <reference types="astro/client" />

import type { SupabaseClient } from "./db/supabase.client.ts";
import type { Locale } from "./lib/i18n";

declare global {
  namespace App {
    interface Locals {
      supabase: SupabaseClient;
      locale: Locale;
      user?: {
        id: string;
        email: string | null;
      };
    }
  }
}

interface ImportMetaEnv {
  readonly PUBLIC_SUPABASE_URL: string;
  readonly PUBLIC_SUPABASE_KEY: string;
  readonly PUBLIC_SITE_URL: string;
  readonly SUPABASE_URL: string;
  readonly SUPABASE_KEY: string;
  // more env variables...
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module "astro:env/client" {
  export const PUBLIC_SUPABASE_URL: string;
  export const PUBLIC_SUPABASE_KEY: string;
  export const PUBLIC_SITE_URL: string;
}
