// Safe Supabase client initialization — prevents blank white screen when env vars
// are missing on a live host or when storage is restricted in private browsers.
import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "";
const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  "";

export const isSupabaseConfigured = Boolean(
  SUPABASE_URL &&
  SUPABASE_PUBLISHABLE_KEY &&
  /^https?:\/\//.test(SUPABASE_URL)
);

const memoryStorage = new Map<string, string>();
const safeStorage: Storage = {
  get length() {
    try { return window.localStorage.length; } catch { return memoryStorage.size; }
  },
  clear() {
    try { window.localStorage.clear(); } catch { memoryStorage.clear(); }
  },
  getItem(key: string) {
    try { return window.localStorage.getItem(key); } catch { return memoryStorage.get(key) ?? null; }
  },
  key(index: number) {
    try { return window.localStorage.key(index); } catch { return Array.from(memoryStorage.keys())[index] ?? null; }
  },
  removeItem(key: string) {
    try { window.localStorage.removeItem(key); } catch { memoryStorage.delete(key); }
  },
  setItem(key: string, value: string) {
    try { window.localStorage.setItem(key, value); } catch { memoryStorage.set(key, value); }
  },
};

if (!isSupabaseConfigured) {
  console.warn(
    "Supabase environment variables (VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY) are missing or invalid. Running in local-first mode."
  );
}

// Import the supabase client like this:
// import { supabase } from "@/integrations/supabase/client";
export const supabase = createClient<Database>(
  isSupabaseConfigured ? SUPABASE_URL : "https://placeholder.supabase.co",
  isSupabaseConfigured ? SUPABASE_PUBLISHABLE_KEY : "placeholder-anon-key",
  {
    auth: {
      storage: typeof window !== "undefined" ? safeStorage : undefined,
      persistSession: isSupabaseConfigured,
      autoRefreshToken: isSupabaseConfigured,
    }
  }
);