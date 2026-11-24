-- ============================================================
--  Bola baling (handball) kini boleh dimain di 2 court:
--  Court 1 (sedia ada) + Court 2 (court futsal).
--  Cara guna: Supabase Dashboard → SQL Editor → tampal → Run
-- ============================================================
update public.courts
set supported_sports = array['futsal','handball']
where id = 2;
