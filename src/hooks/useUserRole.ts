import { useEffect, useState } from "react";
import { supabase, isSupabaseConfigured } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

type AppRole = "admin" | "pro" | "user";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LOCAL_SEED_IDS = new Set([
  "00000000-0000-0000-0000-000000000000",
  "11111111-1111-1111-1111-111111111111",
  "22222222-2222-2222-2222-222222222222",
]);

export function useUserRole() {
  const { user } = useAuth();
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setRoles([]);
      setLoading(false);
      return;
    }

    if (!isSupabaseConfigured || !UUID_REGEX.test(user.id) || LOCAL_SEED_IDS.has(user.id)) {
      setRoles(user.email?.includes("admin") ? ["admin", "pro"] : ["user", "pro"]);
      setLoading(false);
      return;
    }

    let active = true;
    const fetchRoles = async () => {
      try {
        const { data } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id);
        
        if (active && data && data.length > 0) {
          setRoles(data.map((r) => r.role as AppRole));
        } else if (active) {
          setRoles(["user", "pro"]);
        }
      } catch {
        if (active) {
          setRoles(["user", "pro"]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchRoles();

    return () => {
      active = false;
    };
  }, [user]);

  const isAdmin = roles.includes("admin") || user?.email === "admin@paperforge.com" || user?.email?.includes("admin");
  const isStudentAdmin = user?.email === "studentadmin@paperforge.com";
  const isPro = true; // All authenticated researchers get Pro features
  const hasFullAccess = true;

  return { roles, loading, isAdmin, isPro, hasFullAccess };
}
