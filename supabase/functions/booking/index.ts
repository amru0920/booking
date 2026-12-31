// ============================================================
//  EDGE FUNCTION: booking
//  Sistem Tempahan Court — TVET MARA Lumut
//  Ganti Apps Script lama. Frontend panggil SATU URL,
//  pass { action, ...data }.
//
//  Deploy:  supabase functions deploy booking --no-verify-jwt
//  Secrets: ADMIN_USER, ADMIN_PASS  (admin utama, set di dashboard)
//           Admin lain diurus di Panel Admin → tab Admin (jadual admins).
//           SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY auto-ada.
// ============================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ---- Config ----
const ALLOWED_DOMAIN = "@lumut.tvetmara.edu.my"; // guard email institut
const DEFAULT_MIN_PASS = 6;
const ADMIN_MIN_PASS = 5;
const IMPORT_MAX_ROWS = 500; // had pelajar setiap panggilan adminImportStudents

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

// ---- CORS ----
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

// ---- Password hashing (PBKDF2, no external lib) ----
const toHex = (buf: ArrayBuffer | Uint8Array) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

async function derive(password: string, salt: Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 100_000, hash: "SHA-256" }, key, 256,
  );
  return toHex(bits);
}
async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `${toHex(salt)}:${await derive(password, salt)}`;
}
async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [saltHex, hashHex] = stored.split(":");
  if (!saltHex || !hashHex) return false;
  const salt = new Uint8Array(saltHex.match(/.{2}/g)!.map((h) => parseInt(h, 16)));
  return (await derive(password, salt)) === hashHex;
}

const cleanEmail = (s: string) => (s || "").trim().toLowerCase();
const cleanUsername = (s: unknown) => String(s ?? "").trim().toLowerCase();

// Admin utama = secrets ADMIN_USER/ADMIN_PASS. Admin tambahan = jadual admins.
async function isAdmin(body: { adminUser?: unknown; adminPass?: unknown }): Promise<boolean> {
  const { adminUser, adminPass } = body;
  if (typeof adminUser !== "string" || typeof adminPass !== "string" || !adminUser || !adminPass)
    return false;
  if (adminUser === Deno.env.get("ADMIN_USER") && adminPass === Deno.env.get("ADMIN_PASS"))
    return true;

  const { data } = await supabase
    .from("admins").select("password_hash").eq("username", cleanUsername(adminUser)).maybeSingle();
  return !!data && await verifyPassword(adminPass, data.password_hash);
}

// ============================================================
//  PERATURAN TEMPAHAN ADIL
//  1) Tempahan hanya boleh dibuat MAX_ADVANCE_DAYS hari ke hadapan.
//  2) Setiap pelajar hanya STUDENT_DAILY_LIMIT slot sehari.
//  3) Setiap kumpulan (program + ambilan, cth. DFD 2402) boleh pegang
//     PROGRAM_QUOTA tempahan aktif akan datang. Tempahan TAMBAHAN untuk
//     tarikh D hanya dibuka pada hari D itu sendiri mulai jam EXTRA_OPEN_HOUR
//     (6 petang) — beri peluang program lain dulu; sisa slot malam je.
//  4) Slot yang sudah bermula (hari ini) tidak boleh ditempah.
// ============================================================
const MAX_ADVANCE_DAYS = 7;
const PROGRAM_QUOTA = 1;
const EXTRA_OPEN_HOUR = 18;
const STUDENT_DAILY_LIMIT = 1;   // 1 slot sehari setiap pelajar
const MYT_OFFSET_MS = 8 * 60 * 60 * 1000; // Malaysia UTC+8
const SLOT_START: Record<number, string> = { 1: "17:00", 2: "20:00", 3: "21:30", 4: "21:00" };

const ymd = (d: Date) => d.toISOString().slice(0, 10);
// Date yang medan UTC-nya = waktu dinding Malaysia
const nowMyt = () => new Date(Date.now() + MYT_OFFSET_MS);
function addDaysStr(s: string, n: number) {
  const d = new Date(s + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return ymd(d);
}
// Kumpulan = program + ambilan, diambil dari email <matric>.<program>@domain
//   matric 2402080 → ambilan "2402" (24 = tahun masuk 2024, 02 = intake ke-2)
//   Jadi DFD ambilan 2402 & DFD ambilan 2501 dikira kumpulan BERLAINAN.
function groupOf(s: { email: string; kursus?: string | null }) {
  const [matric = "", fromEmail = ""] = s.email.split("@")[0].split(".");
  const program = (fromEmail || s.kursus || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const cohort = /^\d{4}/.test(matric) ? matric.slice(0, 4) : "";
  return { program, cohort };
}

type Student = { id: string; email: string; kursus?: string | null };

async function checkBookingRules(s: Student, date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || ""))
    return { ok: false, code: "BAD_DATE", error: "Tarikh tidak sah." };

  const now = nowMyt();
  const today = ymd(now);
  if (date < today)
    return { ok: false, code: "PAST_DATE", error: "Tidak boleh tempah tarikh yang sudah lepas." };

  const maxDate = addDaysStr(today, MAX_ADVANCE_DAYS);
  if (date > maxDate)
    return {
      ok: false, code: "TOO_FAR", maxDays: MAX_ADVANCE_DAYS, maxDate,
      error: `Tempahan hanya dibuka ${MAX_ADVANCE_DAYS} hari ke hadapan (sehingga ${maxDate}).`,
    };

  // (a) Had 1 slot sehari setiap pelajar
  const { data: mine } = await supabase
    .from("bookings").select("id")
    .eq("student_id", s.id).eq("booking_date", date).eq("status", "active");
  if (mine && mine.length >= STUDENT_DAILY_LIMIT)
    return {
      ok: false, code: "STUDENT_DAILY", date,
      error: `Anda sudah ada tempahan pada ${date}. Setiap pelajar hanya boleh tempah ${STUDENT_DAILY_LIMIT} slot sehari.`,
    };

  // (b) Tempahan aktif akan datang oleh kumpulan (program + ambilan) yang sama
  const { program, cohort } = groupOf(s);
  let q = supabase
    .from("bookings")
    .select("booking_date, students!inner(email)")
    .eq("status", "active")
    .gte("booking_date", today);
  q = program
    ? q.ilike("students.email", `${cohort}%.${program}@%`)
    : q.eq("student_id", s.id);
  const { data: held } = await q;

  if ((held?.length || 0) >= PROGRAM_QUOTA) {
    // Dibuka pada HARI ITU SENDIRI jam 6 petang — sisa slot malam yang masih kosong
    const openDate = date;
    const openAt = `${openDate}T${String(EXTRA_OPEN_HOUR).padStart(2, "0")}:00`;
    if (now.toISOString().slice(0, 16) < openAt) {
      const existingDates = [...new Set(held!.map((b) => b.booking_date))].sort();
      const label = `${program.toUpperCase()}${cohort ? ` (${cohort})` : ""}`;
      return {
        ok: false, code: "PROGRAM_LIMIT",
        program: program.toUpperCase(), cohort, existingDates, openDate, openAt,
        error: `Kumpulan ${label} sudah ada tempahan (${existingDates.join(", ")}). ` +
          `Untuk beri peluang program lain, tempahan tambahan untuk ${date} hanya dibuka pada hari itu sendiri mulai jam 6:00 petang (slot malam yang masih kosong).`,
      };
    }
  }
  return { ok: true };
}

// ============================================================
//  MAIN HANDLER
// ============================================================
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  try {
    const body = await req.json();
    const action = body.action;

    switch (action) {
      // --------------------------------------------------
      // checkEmail — frontend tanya: minta IC atau password?
      // --------------------------------------------------
      case "checkEmail": {
        const email = cleanEmail(body.email);
        if (!email.endsWith(ALLOWED_DOMAIN))
          return json({ success: false, error: "Guna email pelajar rasmi." });

        const { data } = await supabase
          .from("students").select("nama, password_hash").eq("email", email).maybeSingle();

        if (!data)
          return json({ success: false, error: "Email tidak berdaftar. Hubungi admin." });

        return json({
          success: true,
          nama: data.nama,
          passwordSet: data.password_hash !== null, // true → minta password, false → minta IC
        });
      }

      // --------------------------------------------------
      // firstLogin — email berdaftar → set password sendiri
      // --------------------------------------------------
      case "firstLogin": {
        const email = cleanEmail(body.email);
        const { data: s } = await supabase
          .from("students").select("*").eq("email", email).maybeSingle();

        if (!s) return json({ success: false, error: "Email tidak berdaftar." });
        if (s.password_hash !== null)
          return json({ success: false, error: "Akaun sudah ada kata laluan. Sila log masuk." });
        if (!body.newPassword || body.newPassword.length < DEFAULT_MIN_PASS)
          return json({ success: false, error: `Kata laluan minimum ${DEFAULT_MIN_PASS} aksara.` });

        const hash = await hashPassword(body.newPassword);
        await supabase.from("students").update({ password_hash: hash }).eq("id", s.id);

        return json({ success: true, student: { id: s.id, email: s.email, nama: s.nama } });
      }

      // --------------------------------------------------
      // login — email + password
      // --------------------------------------------------
      case "login": {
        const email = cleanEmail(body.email);
        const { data: s } = await supabase
          .from("students").select("*").eq("email", email).maybeSingle();

        if (!s) return json({ success: false, error: "Email tidak berdaftar." });
        if (s.password_hash === null)
          return json({ success: false, needsFirstLogin: true });

        const ok = await verifyPassword(body.password || "", s.password_hash);
        if (!ok) return json({ success: false, error: "Kata laluan salah." });

        return json({ success: true, student: { id: s.id, email: s.email, nama: s.nama } });
      }

      // --------------------------------------------------
      // getAvailability — slot yang dah dibook untuk satu tarikh
      // --------------------------------------------------
      case "getAvailability": {
        const { data } = await supabase
          .from("bookings")
          .select("court_id, slot_id, sport")
          .eq("booking_date", body.date)
          .eq("status", "active");
        return json({ success: true, booked: data || [] });
      }

      // --------------------------------------------------
      // createBooking — tempah (DB tolak kalau clash)
      // --------------------------------------------------
      case "createBooking": {
        const email = cleanEmail(body.email);
        const { data: s } = await supabase
          .from("students").select("id, email, kursus").eq("email", email).maybeSingle();
        if (!s) return json({ success: false, error: "Sila log masuk semula." });

        // peraturan adil (had hari & kuota program)
        const rule = await checkBookingRules(s, body.date);
        if (!rule.ok) return json({ success: false, ...rule });

        // slot hari ini yang sudah bermula tak boleh ditempah
        const nowStr = nowMyt().toISOString().slice(0, 16); // YYYY-MM-DDTHH:MM (MYT)
        const start = SLOT_START[Number(body.slot_id)];
        if (start && `${body.date}T${start}` <= nowStr)
          return json({ success: false, ok: false, code: "SLOT_STARTED", error: "Slot ini sudah bermula. Sila pilih slot lain." });

        // validate sukan disokong oleh court
        const { data: court } = await supabase
          .from("courts").select("supported_sports").eq("id", body.court_id).maybeSingle();
        if (!court) return json({ success: false, error: "Court tidak wujud." });
        if (!court.supported_sports.includes(body.sport))
          return json({ success: false, error: "Sukan ini tidak boleh dimain di court ini." });

        const { data, error } = await supabase.from("bookings").insert({
          student_id: s.id,
          court_id: body.court_id,
          slot_id: body.slot_id,
          sport: body.sport,
          booking_date: body.date,
        }).select().single();

        if (error) {
          if (error.code === "23505") // unique violation = slot penuh
            return json({ success: false, error: "Slot ini sudah dipenuhi. Sila pilih lain." });
          return json({ success: false, error: "Gagal tempah. Cuba lagi." });
        }
        return json({ success: true, booking: data });
      }

      // --------------------------------------------------
      // checkBooking — semak awal (sebelum pilih slot) sama ada pelajar
      // boleh tempah untuk tarikh ini. Tak simpan apa-apa.
      // --------------------------------------------------
      case "checkBooking": {
        const email = cleanEmail(body.email);
        const { data: s } = await supabase
          .from("students").select("id, email, kursus").eq("email", email).maybeSingle();
        if (!s) return json({ success: false, error: "Sila log masuk semula." });
        return json({ success: true, ...(await checkBookingRules(s, body.date)) });
      }

      // --------------------------------------------------
      // cancelBooking — batal (verify pemilik)
      // --------------------------------------------------
      case "cancelBooking": {
        const email = cleanEmail(body.email);
        const { data: s } = await supabase
          .from("students").select("id").eq("email", email).maybeSingle();
        if (!s) return json({ success: false, error: "Sila log masuk semula." });

        const { data } = await supabase
          .from("bookings")
          .update({ status: "cancelled" })
          .eq("id", body.booking_id)
          .eq("student_id", s.id)
          .eq("status", "active")
          .select();

        if (!data || data.length === 0)
          return json({ success: false, error: "Tempahan tidak dijumpai." });
        return json({ success: true });
      }

      // --------------------------------------------------
      // myBookings — sejarah pelajar
      // --------------------------------------------------
      case "myBookings": {
        const email = cleanEmail(body.email);
        const { data: s } = await supabase
          .from("students").select("id").eq("email", email).maybeSingle();
        if (!s) return json({ success: false, error: "Sila log masuk semula." });

        const { data } = await supabase
          .from("bookings")
          .select("id, sport, booking_date, status, court_id, slot_id, courts(name), slots(label_ms)")
          .eq("student_id", s.id)
          .order("booking_date", { ascending: false });

        return json({ success: true, bookings: data || [] });
      }

      // --------------------------------------------------
      // adminBookings — semua tempahan (untuk dashboard admin)
      // --------------------------------------------------
      case "adminBookings": {
        if (!(await isAdmin(body)))
          return json({ success: false, error: "Akses admin ditolak." }, 403);

        const { data } = await supabase
          .from("bookings")
          .select("id, sport, booking_date, status, created_at, court_id, slot_id, students(email, nama, matric, kursus), courts(name), slots(label_ms)")
          .order("created_at", { ascending: false });

        return json({ success: true, bookings: data || [] });
      }

      // --------------------------------------------------
      // adminCancel — admin batalkan tempahan pelajar
      // --------------------------------------------------
      case "adminCancel": {
        if (!(await isAdmin(body)))
          return json({ success: false, error: "Akses admin ditolak." }, 403);

        const { data } = await supabase
          .from("bookings")
          .update({ status: "cancelled" })
          .eq("id", body.booking_id)
          .eq("status", "active")
          .select();

        if (!data || data.length === 0)
          return json({ success: false, error: "Tempahan tidak dijumpai." });
        return json({ success: true });
      }

      // --------------------------------------------------
      // adminAddStudent — daftar email pelajar baru (allowlist)
      // --------------------------------------------------
      case "adminAddStudent": {
        if (!(await isAdmin(body)))
          return json({ success: false, error: "Akses admin ditolak." }, 403);

        const email = cleanEmail(body.email);
        if (!email.endsWith(ALLOWED_DOMAIN))
          return json({ success: false, error: `Email mesti guna domain ${ALLOWED_DOMAIN}.` });

        const nama = (body.nama || "").trim();
        if (!nama) return json({ success: false, error: "Nama diperlukan." });

        // matric & kursus diambil terus dari format email: <matric>.<kursus>@domain
        const [matric, kursus] = email.split("@")[0].split(".");

        // password_hash dibiarkan NULL — pelajar set password sendiri masa first-login
        const { data, error } = await supabase
          .from("students")
          .insert({ email, nama, ic: "", matric: matric || null, kursus: kursus || null })
          .select()
          .single();

        if (error) {
          if (error.code === "23505")
            return json({ success: false, error: "Email ini sudah didaftarkan." });
          return json({ success: false, error: "Gagal daftar pelajar." });
        }
        return json({ success: true, student: data });
      }

      // --------------------------------------------------
      // adminAddAdmin — daftar admin baru (username + password)
      // --------------------------------------------------
      case "adminAddAdmin": {
        if (!(await isAdmin(body)))
          return json({ success: false, error: "Akses admin ditolak." }, 403);

        const username = cleanUsername(body.username);
        if (!/^[a-z0-9._-]{3,30}$/.test(username))
          return json({ success: false, code: "BAD_USERNAME", error: "Nama pengguna mesti 3–30 aksara: huruf, nombor, titik, - atau _ sahaja." });
        if (typeof body.password !== "string" || body.password.length < ADMIN_MIN_PASS)
          return json({ success: false, code: "SHORT_PASS", error: `Kata laluan admin minimum ${ADMIN_MIN_PASS} aksara.` });

        const taken = { success: false, code: "USERNAME_TAKEN", error: "Nama pengguna ini sudah digunakan." };
        if (username === cleanUsername(Deno.env.get("ADMIN_USER"))) return json(taken);

        const { error } = await supabase.from("admins").insert({
          username,
          password_hash: await hashPassword(body.password),
          created_by: cleanUsername(body.adminUser),
        });
        if (error) {
          if (error.code === "23505") return json(taken);
          return json({ success: false, error: "Gagal daftar admin." });
        }
        return json({ success: true, username });
      }

      // --------------------------------------------------
      // adminListAdmins — senarai admin (tanpa password_hash)
      // --------------------------------------------------
      case "adminListAdmins": {
        if (!(await isAdmin(body)))
          return json({ success: false, error: "Akses admin ditolak." }, 403);

        const { data, error } = await supabase
          .from("admins").select("username, created_by, created_at").order("username");
        if (error) return json({ success: false, error: "Gagal ambil senarai admin." });

        const main = cleanUsername(Deno.env.get("ADMIN_USER"));
        return json({
          success: true,
          me: cleanUsername(body.adminUser),
          admins: [...(main ? [{ username: main, main: true }] : []), ...data],
        });
      }

      // --------------------------------------------------
      // adminResetAdmin — tetapkan kata laluan baru untuk admin tambahan.
      // Admin utama tiada dalam jadual; kata laluannya ditukar di secrets.
      // --------------------------------------------------
      case "adminResetAdmin": {
        if (!(await isAdmin(body)))
          return json({ success: false, error: "Akses admin ditolak." }, 403);
        if (typeof body.password !== "string" || body.password.length < ADMIN_MIN_PASS)
          return json({ success: false, code: "SHORT_PASS", error: `Kata laluan admin minimum ${ADMIN_MIN_PASS} aksara.` });

        const { data, error } = await supabase
          .from("admins").update({ password_hash: await hashPassword(body.password) })
          .eq("username", cleanUsername(body.username)).select("username");
        if (error) return json({ success: false, error: "Gagal reset kata laluan admin." });
        if (!data.length) return json({ success: false, code: "ADMIN_NOT_FOUND", error: "Admin tidak dijumpai." });
        return json({ success: true });
      }

      // --------------------------------------------------
      // adminRemoveAdmin — buang admin tambahan (bukan diri sendiri)
      // --------------------------------------------------
      case "adminRemoveAdmin": {
        if (!(await isAdmin(body)))
          return json({ success: false, error: "Akses admin ditolak." }, 403);

        const username = cleanUsername(body.username);
        if (username === cleanUsername(body.adminUser))
          return json({ success: false, error: "Anda tidak boleh buang akaun sendiri." });

        const { data, error } = await supabase
          .from("admins").delete().eq("username", username).select("username");
        if (error) return json({ success: false, error: "Gagal buang admin." });
        if (!data.length) return json({ success: false, code: "ADMIN_NOT_FOUND", error: "Admin tidak dijumpai." });
        return json({ success: true });
      }

      // --------------------------------------------------
      // adminImportStudents — daftar ramai pelajar sekali gus (dari Excel)
      // body.students = [{ email, nama }]. Email sedia ada DILANGKAU,
      // jadi nama & password pelajar lama tak berubah.
      // --------------------------------------------------
      case "adminImportStudents": {
        if (!(await isAdmin(body)))
          return json({ success: false, error: "Akses admin ditolak." }, 403);

        const input = body.students;
        if (!Array.isArray(input) || input.length === 0)
          return json({ success: false, error: "Tiada pelajar untuk diimport." });
        if (input.length > IMPORT_MAX_ROWS)
          return json({ success: false, error: `Maksimum ${IMPORT_MAX_ROWS} pelajar setiap kali.` });

        const rows = new Map<string, Record<string, string | null>>();
        for (const item of input) {
          const email = cleanEmail(String(item?.email ?? ""));
          const nama = String(item?.nama ?? "").trim();
          const local = email.endsWith(ALLOWED_DOMAIN) ? email.slice(0, -ALLOWED_DOMAIN.length) : "";
          if (!/^[a-z0-9][a-z0-9._-]*$/.test(local) || !nama)
            return json({ success: false, error: `Data tidak sah: ${email || nama || "baris kosong"}` });
          const [matric, kursus] = local.split(".");
          rows.set(email, { email, nama, ic: "", matric: matric || null, kursus: kursus || null });
        }

        // ignoreDuplicates → ON CONFLICT DO NOTHING; select pulangkan yang baru masuk sahaja
        const { data, error } = await supabase
          .from("students")
          .upsert([...rows.values()], { onConflict: "email", ignoreDuplicates: true })
          .select("id");

        if (error) return json({ success: false, error: "Gagal import pelajar." });
        const added = data?.length ?? 0;
        return json({ success: true, added, existing: rows.size - added });
      }

      // --------------------------------------------------
      // adminExportStudents — semua pelajar (untuk fail Excel)
      // Sengaja tak pulangkan ic & password_hash.
      // --------------------------------------------------
      case "adminExportStudents": {
        if (!(await isAdmin(body)))
          return json({ success: false, error: "Akses admin ditolak." }, 403);

        // Supabase hadkan baris setiap query (biasanya 1000), jadi baca halaman demi halaman
        const students: Record<string, string | null>[] = [];
        while (true) {
          const { data, error } = await supabase
            .from("students").select("email, nama, matric, kursus")
            .order("email").range(students.length, students.length + 999);
          if (error) return json({ success: false, error: "Gagal ambil senarai pelajar." });
          if (!data.length) break;
          students.push(...data);
        }
        return json({ success: true, students });
      }

      // --------------------------------------------------
      // adminReset — reset password student → NULL (first-login balik)
      // --------------------------------------------------
      case "adminReset": {
        if (!(await isAdmin(body)))
          return json({ success: false, error: "Akses admin ditolak." }, 403);

        const email = cleanEmail(body.email);
        const { data } = await supabase
          .from("students").update({ password_hash: null }).eq("email", email).select();

        if (!data || data.length === 0)
          return json({ success: false, error: "Email tidak dijumpai." });
        return json({ success: true });
      }

      // --------------------------------------------------
      default:
        return json({ success: false, error: "Action tidak dikenali." }, 400);
    }
  } catch (_e) {
    return json({ success: false, error: "Ralat pelayan." }, 500);
  }
});