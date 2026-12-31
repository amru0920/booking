-- ============================================================
--  Admin tambahan — didaftar dari Panel Admin → tab Admin.
--  Admin utama kekal dalam secrets (ADMIN_USER / ADMIN_PASS),
--  tidak disimpan di sini.
--  Cara guna: Supabase Dashboard → SQL Editor → tampal → Run
-- ============================================================
create table public.admins (
  id            uuid primary key default gen_random_uuid(),
  username      text unique not null check (username = lower(username)),
  password_hash text not null,
  created_by    text,                  -- username admin yang mendaftarkan
  created_at    timestamptz default now()
);

-- TIADA policy untuk anon → hanya Edge Function (service role) boleh sentuh.
alter table public.admins enable row level security;
