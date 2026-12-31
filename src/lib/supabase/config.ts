export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(
    url &&
      anon &&
      !url.includes("YOUR_PROJECT_REF") &&
      !anon.includes("YOUR_SUPABASE_ANON_KEY")
  );
}

export function isSupabaseAdminConfigured(): boolean {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return (
    isSupabaseConfigured() &&
    Boolean(serviceKey && !serviceKey.includes("YOUR_SUPABASE_SERVICE_ROLE_KEY"))
  );
}

export function isYocoConfigured(): boolean {
  const key = process.env.YOCO_SECRET_KEY;
  return Boolean(key && !key.includes("replace_me"));
}
