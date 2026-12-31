/* ═══════════════════════════════════════════════════════════════
   SISTEM TEMPAHAN COURT — TVET MARA LUMUT
   Versi: 3.1.0 (Supabase + i18n EN/BM)
   ═══════════════════════════════════════════════════════════════ */

/* ───────── [CONFIG] ───────── */
const API_URL  = 'https://qwldwdywvxamlnaulmye.supabase.co/functions/v1/booking';
const ADMIN_WA = '60195772706';
let deferredInstallPrompt = null;

const SLOTS = [
  { id: 1, type: 'petang', time: '5:00pm – 7:00pm' },
  { id: 2, type: 'malam',  time: '8:00pm – 9:30pm' },
  { id: 3, type: 'malam',  time: '9:30pm – 11:00pm' },
  { id: 4, type: 'malam',  time: '9:00pm – 11:00pm' }
];

// Isnin–Khamis (1-4): 1 slot malam (id 4). Jumaat/Sabtu/Ahad (5,6,0): kekal 2 slot malam (id 2 & 3).
function getSlotsForDate(dateStr) {
  if (!dateStr) return SLOTS;
  const day = new Date(dateStr + 'T00:00:00').getDay(); // 0=Ahad,1=Isnin,...,6=Sabtu
  const isWeekday = day >= 1 && day <= 4;
  return SLOTS.filter(s => isWeekday ? (s.id !== 2 && s.id !== 3) : s.id !== 4);
}

const COURTS = [
  { id: 1, name: 'Court 1', sports: ['futsal','netball','handball'] },
  { id: 2, name: 'Court 2', sports: ['futsal','handball'] },
  { id: 3, name: 'Court 3', sports: ['volleyball'] },
  { id: 4, name: 'Court 4', sports: ['volleyball'] }
];

/* ───────── [I18N] ───────── */
let lang = localStorage.getItem('bookingLang') || 'en';

const SPORT_LABEL = {
  en: { futsal:'Futsal', netball:'Netball',     handball:'Handball',    volleyball:'Volleyball' },
  ms: { futsal:'Futsal', netball:'Bola Jaring', handball:'Bola Baling', volleyball:'Bola Tampar' }
};
function sportLabel(key) { return (SPORT_LABEL[lang] && SPORT_LABEL[lang][key]) || key; }

const SLOT_LABEL = {
  en: { 1:'Afternoon', 2:'Night 1', 3:'Night 2', 4:'Night' },
  ms: { 1:'Petang',    2:'Malam 1', 3:'Malam 2', 4:'Malam' }
};
function slotLabel(id) { return SLOT_LABEL[lang][id]; }

const LANG = {
  en: {
    appName:'TVET MARA Lumut · Court Booking', heroSub:'TVET MARA Lumut — students only',
    loginTitle:'Log in', loginSub:'Enter your student email to continue.',
    lblEmail:'Student email', phEmail:'2402080.dfd@lumut.tvetmara.edu.my',
    btnContinue:'Continue',
    passTitle:'Password', lblPass:'Password', phPass:'Enter your password',
    btnLogin:'Log in', btnChangeEmail:'← Change email', btnForgot:'Forgot password?',
    firstTitle:'First-time login',
    lblIc:'Last 4 digits of IC', phIc:'e.g. 1234',
    lblNewPass:'New password', phNewPass:'Minimum 6 characters',
    lblConfirmPass:'Confirm password', phConfirmPass:'Re-enter password',
    btnSetContinue:'Set & continue',
    adminTitle:'Admin login', adminSub:'Administrators only.',
    lblAdminUser:'Username', phAdminUser:'Admin username',
    lblAdminPass:'Admin password', phAdminPass:'Admin password',
    btnAdminLogin:'Log in', btnBack:'← Back',
    stepSelect:'Select', stepSlot:'Slot', stepConfirm:'Confirm',
    secSport:'1. Select sport', secCourt:'2. Select court', secDate:'3. Select date',
    btnNext:'Next', btnBackShort:'← Back', btnConfirmBooking:'Confirm booking',
    lblAfternoon:'Afternoon', lblNight:'Night',
    myBookings:'My bookings',
    navBook:'Book', navSchedule:'Schedule', navHistory:'History', navLogout:'Log out',
    schedTitle:'Court schedule', schedSub:'See which slots are free before booking. Tap a free slot to book it.',
    legendFree:'Free', legendTaken:'Booked',
    adminPanel:'Admin Panel', statTotal:'Total', statActive:'Active', statCancelled:'Cancelled',
    recentTitle:'Bookings', btnRefresh:'↻ Refresh',
    addStudentTitle:'Register student', addStudentSub:'Add a new student email — they\'ll set their own password on first login.',
    lblStudentName:'Full name', phStudentName:'e.g. Ahmad Bin Ali',
    btnAddStudent:'Register student', aEnterName:'Please enter the student\'s name.',
    aRegistering:'Registering...', studentAdded:'Student registered! They can now log in with their email to set a password.',
    addStudentFail:'Failed to register student.',
    addAdminTitle:'Add admin', addAdminSub:'The new admin gets full access to this panel, including adding other admins. Give them the username and password yourself.',
    phNewAdminUser:'e.g. ahmad', phNewAdminPass:'Minimum 5 characters', btnAddAdmin:'Add admin',
    aAdminUserBad:'Username must be 3–30 characters: letters, numbers, dot, - or _ only.',
    aAdminPassMin:'Admin password must be at least 5 characters.', aAdminTaken:'This username is already in use.',
    adminAdded:'Admin <strong>{u}</strong> added. They can log in now.', addAdminFail:'Failed to add admin.',
    tabAdmins:'Admin', adminListTitle:'Admin list', adminListSub:'Everyone who can open this panel. If an admin forgets their password, reset it here and give them the new one.',
    admMain:'Main', admYou:'You', admMainNote:'Password is changed in Supabase secrets', admAddedBy:'Added by {u}',
    btnResetShort:'Reset password', btnRemove:'Remove', btnSavePass:'Save new password',
    admResetFor:'New password for {u}', admResetDone:'Password for <strong>{u}</strong> changed. Give them the new password.',
    admRemoveConfirm:'Remove admin "{u}"? They will no longer be able to open this panel.', admRemoved:'Admin <strong>{u}</strong> removed.',
    aAdminNotFound:'This admin no longer exists. Refresh the list.', admActionFail:'Could not complete this. Try again.',
    importTitle:'Import students from Excel',
    importSub:'Add many students at once. The file needs an "email" column and a "nama" (name) column. Students already registered are skipped and keep their password.',
    lblImportFile:'Excel file (.xlsx, .xls or .csv)', btnTemplate:'Download template',
    impReading:'Reading file...', impReadFail:'Could not read this file. Make sure it is an Excel or CSV file without a password.',
    impNoHeader:'No "email" and "nama" columns found. Check the heading row, or use the template.',
    impEmpty:'No students found under the headings.',
    impReady:'{n} students ready to import', impBadCount:'{n} rows with problems', impDupCount:'{n} repeated emails skipped',
    impMore:'and {n} more', impBadTitle:'Rows that will not be imported ({n})',
    impRow:'Row', impValue:'Data', impReason:'Problem',
    impNoEmail:'No email', impBadEmail:'Not a valid @lumut.tvetmara.edu.my email', impNoName:'No name',
    impCancel:'Cancel', impConfirm:'Import {n} students', impProgress:'Importing... {d} of {n}',
    impDone:'{a} students added, {e} already registered.', impRetry:'Press import again to continue.',
    exportTitle:'Export students to Excel',
    exportSub:'Download every registered student: matric no., name and email, in the same layout as the student email system template. Passwords and IC numbers are not included.',
    btnExport:'Export all students', expLoading:'Preparing file...', expDone:'{n} exported ({s} students, {f} staff).',
    expDupTitle:'Repeated matric numbers', expDupNote:'The import keeps only the first row for each number. Please correct these first.',
    expBadTitle:'Rows to check', expBadMatric:'Matric no. is not valid, import will reject it', expBadEmail:'Email is not valid, import will reject it',
    expNoName:'No name, import will reject it', expShortName:'Name has only one word, full name needed', expEmpty:'No students registered yet.',
    resetTitle:'Reset student password',
    resetSub:'When a student messages you about a forgotten password, enter their email here to reset it.',
    phResetEmail:'student email', btnReset:'Reset password', btnAdminLogout:'Log out',
    tabBookings:'Bookings', tabRegister:'Register', tabExcel:'Excel', tabPassword:'Password',
    sumEmail:'Email', sumName:'Name', sumSport:'Sport', sumCourt:'Court', sumDate:'Date', sumSlot:'Slot',
    active:'Active', cancelled:'Cancelled', btnCancel:'Cancel',
    courtsAvailable:'courts available', free:'Free', noBookings:'No bookings found.',
    aEnterEmail:'Please enter your student email.', aChecking:'Checking email...',
    aServerFail:'Could not reach the server. Try again.',
    aEnterIc:'Please enter the last 4 digits of your IC.', aPassMin:'Password must be at least 6 characters.',
    aPassMismatch:'Passwords do not match.', aSaving:'Saving...',
    aEnterPass:'Please enter your password.', aLoggingIn:'Logging in...',
    aWrongPass:'Wrong password.', aSelectSport:'Please select a sport first.',
    aSelectCourt:'Please select a court.', aSelectDate:'Please select a date.',
    aCheckingSlots:'Checking slot availability...', aCheckSlotsFail:'Could not check availability. Try again.',
    aSelectSlot:'Please select a time slot.', aSubmitting:'Submitting booking...',
    bookSuccess:'Booking confirmed! ID:', bookFail:'Booking failed. Try again.',
    confirmCancel:'Cancel this booking?', cancelFail:'Failed to cancel.',
    loadFail:'Failed to load. Try again.', loading:'Loading...',
    adminWrong:'Wrong username or password.',
    resetDone:'Password reset. The student can log in again using their IC.',
    resetFail:'Failed to reset.', recentEmpty:'No bookings yet.',
    thStudent:'Student', thCourse:'Course', thAction:'Action',
    filterPh:'Filter by course, matric or email...',
    adminCancelConfirm:'Cancel this student\'s booking?',
    viewDate:'By date', viewProgram:'By program', viewList:'Full list',
    showCancelled:'Show cancelled', btnToday:'Today',
    upcomingDates:'Upcoming dates with bookings', noUpcoming:'No upcoming bookings.',
    noBookingsDate:'No bookings on this date.',
    bookingsWord:'bookings', activeWord:'active', thBookedAt:'Booked on',
    days:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],
    ruleHint:'Bookings open up to 7 days ahead · 1 slot per student per day · each program intake gets 1 advance booking — extra bookings open at 6:00pm on the day itself (night slots).',
    slotStarted:'This slot has already started. Please choose another slot.',
    ruleTooFar:'Bookings only open {n} days ahead (until {max}). Please choose an earlier date.',
    rulePast:'You cannot book a date that has already passed.',
    ruleDaily:'You already have a booking on <b>{date}</b>. Each student can book only 1 slot per day.',
    ruleProgramTitle:'Give other programs a chance 🙏',
    ruleProgram:'Your group <b>{p}</b> already has a booking on <b>{dates}</b>. To keep things fair, extra bookings for <b>{date}</b> only open <b>on that day itself from 6:00pm</b>. If a night slot is still free then, come back and book it.',
    remindToday:'Today', remindTomorrow:'Tomorrow', remindTitle:'Reminder: you have a booking', remindNext:'Your next booking',
    btnCalendar:'📅 Add to calendar', btnDetails:'Details'
  },
  ms: {
    appName:'TVET MARA Lumut · Tempahan Court', heroSub:'TVET MARA Lumut — khusus pelajar',
    loginTitle:'Log masuk', loginSub:'Masukkan email pelajar anda untuk teruskan.',
    lblEmail:'Email pelajar', phEmail:'2402080.dfd@lumut.tvetmara.edu.my',
    btnContinue:'Teruskan',
    passTitle:'Kata laluan', lblPass:'Kata laluan', phPass:'Masukkan kata laluan',
    btnLogin:'Log masuk', btnChangeEmail:'← Tukar email', btnForgot:'Lupa kata laluan?',
    firstTitle:'Log masuk kali pertama',
    lblIc:'4 digit terakhir IC', phIc:'Contoh: 1234',
    lblNewPass:'Kata laluan baru', phNewPass:'Minimum 6 aksara',
    lblConfirmPass:'Sahkan kata laluan', phConfirmPass:'Taip semula kata laluan',
    btnSetContinue:'Tetapkan & masuk',
    adminTitle:'Log masuk admin', adminSub:'Akses pentadbir sahaja.',
    lblAdminUser:'Nama pengguna', phAdminUser:'Nama pengguna admin',
    lblAdminPass:'Kata laluan admin', phAdminPass:'Kata laluan admin',
    btnAdminLogin:'Log masuk', btnBack:'← Kembali',
    stepSelect:'Pilih', stepSlot:'Slot', stepConfirm:'Sahkan',
    secSport:'1. Pilih sukan', secCourt:'2. Pilih court', secDate:'3. Pilih tarikh',
    btnNext:'Seterusnya', btnBackShort:'← Kembali', btnConfirmBooking:'Sahkan tempahan',
    lblAfternoon:'Petang', lblNight:'Malam',
    myBookings:'Tempahan saya',
    navBook:'Tempah', navSchedule:'Jadual', navHistory:'Sejarah', navLogout:'Keluar',
    schedTitle:'Jadual court', schedSub:'Tengok slot mana kosong sebelum tempah. Tekan petak kosong untuk terus tempah.',
    legendFree:'Kosong', legendTaken:'Dah ditempah',
    adminPanel:'Panel Admin', statTotal:'Jumlah', statActive:'Aktif', statCancelled:'Dibatal',
    recentTitle:'Tempahan', btnRefresh:'↻ Muat semula',
    addStudentTitle:'Daftar pelajar', addStudentSub:'Tambah email pelajar baru — mereka akan tetapkan kata laluan sendiri semasa log masuk kali pertama.',
    lblStudentName:'Nama penuh', phStudentName:'cth: Ahmad Bin Ali',
    btnAddStudent:'Daftar pelajar', aEnterName:'Sila masukkan nama pelajar.',
    aRegistering:'Mendaftar...', studentAdded:'Pelajar berjaya didaftar! Mereka boleh log masuk dengan email untuk tetapkan kata laluan.',
    addStudentFail:'Gagal mendaftar pelajar.',
    addAdminTitle:'Tambah admin', addAdminSub:'Admin baru dapat akses penuh ke panel ini, termasuk menambah admin lain. Beritahu mereka sendiri nama pengguna dan kata laluan ini.',
    phNewAdminUser:'cth: ahmad', phNewAdminPass:'Minimum 5 aksara', btnAddAdmin:'Tambah admin',
    aAdminUserBad:'Nama pengguna mesti 3–30 aksara: huruf, nombor, titik, - atau _ sahaja.',
    aAdminPassMin:'Kata laluan admin minimum 5 aksara.', aAdminTaken:'Nama pengguna ini sudah digunakan.',
    adminAdded:'Admin <strong>{u}</strong> berjaya ditambah. Mereka boleh log masuk sekarang.', addAdminFail:'Gagal menambah admin.',
    tabAdmins:'Admin', adminListTitle:'Senarai admin', adminListSub:'Semua yang boleh buka panel ini. Kalau admin terlupa kata laluan, reset di sini dan beritahu mereka kata laluan baru.',
    admMain:'Utama', admYou:'Anda', admMainNote:'Kata laluan ditukar di secrets Supabase', admAddedBy:'Ditambah oleh {u}',
    btnResetShort:'Reset kata laluan', btnRemove:'Buang', btnSavePass:'Simpan kata laluan baru',
    admResetFor:'Kata laluan baru untuk {u}', admResetDone:'Kata laluan <strong>{u}</strong> sudah ditukar. Beritahu mereka kata laluan baru ini.',
    admRemoveConfirm:'Buang admin "{u}"? Mereka tidak lagi boleh buka panel ini.', admRemoved:'Admin <strong>{u}</strong> sudah dibuang.',
    aAdminNotFound:'Admin ini sudah tiada. Muat semula senarai.', admActionFail:'Tidak berjaya. Cuba lagi.',
    importTitle:'Import pelajar dari Excel',
    importSub:'Tambah ramai pelajar sekali gus. Fail perlu ada lajur "email" dan "nama". Pelajar yang sudah berdaftar akan dilangkau dan kata laluan mereka kekal.',
    lblImportFile:'Fail Excel (.xlsx, .xls atau .csv)', btnTemplate:'Muat turun templat',
    impReading:'Membaca fail...', impReadFail:'Fail ini tidak dapat dibaca. Pastikan ia fail Excel atau CSV tanpa kata laluan.',
    impNoHeader:'Lajur "email" dan "nama" tidak dijumpai. Semak baris tajuk, atau guna templat.',
    impEmpty:'Tiada pelajar dijumpai di bawah baris tajuk.',
    impReady:'{n} pelajar sedia untuk diimport', impBadCount:'{n} baris bermasalah', impDupCount:'{n} email berulang dilangkau',
    impMore:'dan {n} lagi', impBadTitle:'Baris yang tidak akan diimport ({n})',
    impRow:'Baris', impValue:'Data', impReason:'Masalah',
    impNoEmail:'Tiada email', impBadEmail:'Bukan email @lumut.tvetmara.edu.my yang sah', impNoName:'Tiada nama',
    impCancel:'Batal', impConfirm:'Import {n} pelajar', impProgress:'Sedang import... {d} daripada {n}',
    impDone:'{a} pelajar ditambah, {e} sudah berdaftar.', impRetry:'Tekan import sekali lagi untuk sambung.',
    exportTitle:'Eksport pelajar ke Excel',
    exportSub:'Muat turun semua pelajar berdaftar: no. matrik, nama dan email, ikut format templat sistem email pelajar. Kata laluan dan IC tidak disertakan.',
    btnExport:'Eksport semua pelajar', expLoading:'Menyediakan fail...', expDone:'{n} dieksport ({s} pelajar, {f} staf).',
    expDupTitle:'No. matrik berulang', expDupNote:'Import hanya simpan baris pertama bagi setiap nombor. Sila betulkan dahulu.',
    expBadTitle:'Baris yang perlu disemak', expBadMatric:'No. matrik tidak sah, import akan tolak', expBadEmail:'Email tidak sah, import akan tolak',
    expNoName:'Tiada nama, import akan tolak', expShortName:'Nama hanya satu perkataan, perlu nama penuh', expEmpty:'Belum ada pelajar berdaftar.',
    resetTitle:'Reset kata laluan pelajar',
    resetSub:'Bila pelajar WhatsApp untuk lupa kata laluan, masukkan email mereka di sini untuk reset.',
    phResetEmail:'email pelajar', btnReset:'Reset kata laluan', btnAdminLogout:'Log keluar',
    tabBookings:'Tempahan', tabRegister:'Daftar', tabExcel:'Excel', tabPassword:'Kata laluan',
    sumEmail:'Email', sumName:'Nama', sumSport:'Sukan', sumCourt:'Court', sumDate:'Tarikh', sumSlot:'Slot',
    active:'Aktif', cancelled:'Dibatal', btnCancel:'Batal',
    courtsAvailable:'court tersedia', free:'Kosong', noBookings:'Tiada tempahan dijumpai.',
    aEnterEmail:'Sila masukkan email pelajar.', aChecking:'Menyemak email...',
    aServerFail:'Gagal sambung ke pelayan. Cuba lagi.',
    aEnterIc:'Sila masukkan 4 digit IC.', aPassMin:'Kata laluan minimum 6 aksara.',
    aPassMismatch:'Kata laluan tidak sepadan.', aSaving:'Menyimpan...',
    aEnterPass:'Sila masukkan kata laluan.', aLoggingIn:'Log masuk...',
    aWrongPass:'Kata laluan salah.', aSelectSport:'Sila pilih sukan terlebih dahulu.',
    aSelectCourt:'Sila pilih court.', aSelectDate:'Sila pilih tarikh.',
    aCheckingSlots:'Menyemak ketersediaan slot...', aCheckSlotsFail:'Gagal semak ketersediaan. Cuba lagi.',
    aSelectSlot:'Sila pilih slot masa.', aSubmitting:'Menghantar tempahan...',
    bookSuccess:'Tempahan berjaya! ID:', bookFail:'Gagal tempah. Cuba lagi.',
    confirmCancel:'Batalkan tempahan ini?', cancelFail:'Gagal batal.',
    loadFail:'Gagal memuat. Cuba lagi.', loading:'Memuatkan...',
    adminWrong:'Nama pengguna atau kata laluan salah.',
    resetDone:'Kata laluan berjaya direset. Pelajar boleh login semula dengan IC.',
    resetFail:'Gagal reset.', recentEmpty:'Tiada tempahan lagi.',
    thStudent:'Pelajar', thCourse:'Kursus', thAction:'Tindakan',
    filterPh:'Tapis ikut kursus, matrik atau email...',
    adminCancelConfirm:'Batalkan tempahan pelajar ini?',
    viewDate:'Ikut tarikh', viewProgram:'Ikut program', viewList:'Senarai penuh',
    showCancelled:'Tunjuk yang dibatal', btnToday:'Hari ini',
    upcomingDates:'Tarikh akan datang yang ada tempahan', noUpcoming:'Tiada tempahan akan datang.',
    noBookingsDate:'Tiada tempahan pada tarikh ini.',
    bookingsWord:'tempahan', activeWord:'aktif', thBookedAt:'Ditempah pada',
    days:['Ahd','Isn','Sel','Rab','Kha','Jum','Sab'],
    ruleHint:'Tempahan dibuka sehingga 7 hari ke hadapan · 1 slot sehari setiap pelajar · setiap program (ikut ambilan) dapat 1 tempahan awal — tempahan tambahan dibuka pada hari itu sendiri jam 6:00 petang (slot malam).',
    slotStarted:'Slot ini sudah bermula. Sila pilih slot lain.',
    ruleTooFar:'Tempahan hanya dibuka {n} hari ke hadapan (sehingga {max}). Sila pilih tarikh lebih awal.',
    rulePast:'Tidak boleh tempah tarikh yang sudah lepas.',
    ruleDaily:'Anda sudah ada tempahan pada <b>{date}</b>. Setiap pelajar hanya boleh tempah 1 slot sehari.',
    ruleProgramTitle:'Beri peluang program lain 🙏',
    ruleProgram:'Kumpulan anda <b>{p}</b> sudah ada tempahan pada <b>{dates}</b>. Untuk adil kepada semua, tempahan tambahan untuk <b>{date}</b> hanya dibuka <b>pada hari itu sendiri mulai jam 6:00 petang</b>. Kalau slot malam masih kosong waktu itu, sila datang semula untuk tempah.',
    remindToday:'Hari ini', remindTomorrow:'Esok', remindTitle:'Peringatan: anda ada tempahan', remindNext:'Tempahan anda seterusnya',
    btnCalendar:'📅 Tambah ke kalendar', btnDetails:'Butiran'
  }
};
function t(key) { return (LANG[lang] && LANG[lang][key]) || key; }

function setLang(l) {
  lang = l;
  localStorage.setItem('bookingLang', l);
  applyLang();
}

function applyLang() {
  // Static text
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  // Toggle highlight
  document.querySelectorAll('.lang-opt').forEach(b => b.classList.toggle('active', b.dataset.lang === lang));
  document.querySelectorAll('.lang-btn').forEach(b => b.classList.toggle('active', b.dataset.lang === lang));
  // Mark body ready — removes FOUC hide
  document.body.classList.add('lang-ready');
  // Dynamic re-renders
  if (document.getElementById('sportGrid')) renderSportSelection();
  if (selectedSport && document.getElementById('courtSelectionDiv') &&
      document.getElementById('courtSelectionDiv').style.display !== 'none') renderCourtSelection();
  if (currentStudentTab === 'jadual' && document.getElementById('scheduleCard') &&
      document.getElementById('scheduleCard').style.display !== 'none') loadSchedule();
  if (currentStudentTab === 'history' && document.getElementById('historyCard') &&
      document.getElementById('historyCard').style.display !== 'none') renderStudentHistory();
  if (isAdmin) { renderAdminRecent(); renderImportPreview(); renderAdminList(); }
  if (currentEmail) renderReminder();
}

/* ───────── [STATE] ───────── */
let currentEmail=null, currentName=null, isAdmin=false;
let selectedSport=null, selectedCourtId=null, selectedSlotId=null;
let bookedSlots=[], studentBookings=[], adminBookings=[];
let currentStudentTab='book';

/* ───────── [API] ───────── */
async function callApi(payload) {
  const res = await fetch(API_URL, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

/* ───────── UTILS ───────── */
function showAlert(elId, msg, type='danger', persist=false) {
  const el = document.getElementById(elId);
  if (!el) return;
  el.innerHTML = `<div class="alert alert-${type}">${msg}</div>`;
  clearTimeout(el._alertTimer);
  if (!persist) el._alertTimer = setTimeout(() => { if (el) el.innerHTML = ''; }, 5000);
}

/* ───────── [PERATURAN ADIL] — mesti sama dengan backend ───────── */
const MAX_ADVANCE_DAYS = 7;
function maxBookDate() { return addDays(localToday(), MAX_ADVANCE_DAYS); }
/* Tukar respons peraturan dari backend → mesej ikut bahasa. Pulang null kalau bukan isu peraturan. */
function ruleMessage(r, date) {
  if (!r || r.ok !== false || !r.code) return null;
  if (r.code === 'TOO_FAR') return t('ruleTooFar').replace('{n}', r.maxDays).replace('{max}', fmtDate(r.maxDate, true));
  if (r.code === 'PAST_DATE') return t('rulePast');
  if (r.code === 'SLOT_STARTED') return t('slotStarted');
  if (r.code === 'STUDENT_DAILY') return t('ruleDaily').replace('{date}', fmtDate(r.date || date));
  if (r.code === 'PROGRAM_LIMIT') {
    return `<strong>${t('ruleProgramTitle')}</strong><br>` + t('ruleProgram')
      .replace('{p}', esc(r.program + (r.cohort ? ` (${r.cohort})` : '')))
      .replace('{dates}', (r.existingDates || []).map(d => fmtDate(d)).join(', '))
      .replace('{date}', fmtDate(date))
      .replace('{open}', fmtDate(r.openDate));
  }
  return esc(r.error || '');
}

/* ───────── [PERINGATAN] — banner dalam app + "Tambah ke kalendar" ─────────
   Kalendar telefon (Google Calendar) akan beri notifikasi automatik sebelum main. */
const SLOT_TIMES = { 1:['17:00','19:00'], 2:['20:00','21:30'], 3:['21:30','23:00'], 4:['21:00','23:00'] };
function bookingSlotId(b) {
  if (b.slot_id) return b.slot_id;
  const ms = b.slots?.label_ms || '';
  return /Sesi 1/i.test(ms) ? 2 : /Sesi 2/i.test(ms) ? 3 : /Petang/i.test(ms) ? 1 : 4;
}
function bookingSlotText(b) {
  const id = bookingSlotId(b), s = SLOTS.find(x => x.id === id);
  return s ? `${slotLabel(id)} (${s.time})` : slotLabelFromMs(b.slots?.label_ms);
}
function calendarUrl(b) {
  const [st, en] = SLOT_TIMES[bookingSlotId(b)] || ['17:00','19:00'];
  const d = b.booking_date.replace(/-/g, '');
  const court = b.courts?.name || 'Court';
  const p = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${sportLabel(b.sport)} — ${court}`,
    dates: `${d}T${st.replace(':','')}00/${d}T${en.replace(':','')}00`,
    ctz: 'Asia/Kuala_Lumpur',
    details: `${t('appName')}\n${court} · ${bookingSlotText(b)}`,
    location: 'TVET MARA Lumut'
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}
/* Tempahan aktif terdekat yang belum tamat */
function nextBooking() {
  const today = localToday(), now = new Date();
  const hhmm = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
  return studentBookings
    .filter(b => b.status === 'active' &&
      (b.booking_date > today || (b.booking_date === today && (SLOT_TIMES[bookingSlotId(b)]?.[1] || '23:59') > hhmm)))
    .sort((a, b) => a.booking_date.localeCompare(b.booking_date) ||
      (SLOT_TIMES[bookingSlotId(a)]?.[0] || '').localeCompare(SLOT_TIMES[bookingSlotId(b)]?.[0] || ''))[0];
}
function renderReminder() {
  const el = document.getElementById('reminderBanner'); if (!el) return;
  const b = nextBooking();
  if (!b) { el.innerHTML = ''; return; }
  const today = localToday();
  const when = b.booking_date === today ? t('remindToday')
             : b.booking_date === addDays(today, 1) ? t('remindTomorrow') : fmtDate(b.booking_date);
  const soon = b.booking_date <= addDays(today, 1);
  const idx = studentBookings.indexOf(b);
  el.innerHTML = `<div class="reminder ${soon ? 'is-soon' : ''}">
    <div class="reminder-icon">${soon ? '🔔' : '📌'}</div>
    <div class="reminder-body">
      <div class="reminder-kicker">${soon ? t('remindTitle') : t('remindNext')}</div>
      <div class="reminder-main"><strong>${when}</strong> · ${b.courts?.name || 'Court'} · ${sportLabel(b.sport)}</div>
      <div class="reminder-sub">${bookingSlotText(b)}</div>
      <div class="reminder-actions">
        <a class="btn-outline-sm" href="${calendarUrl(b)}" target="_blank" rel="noopener">${t('btnCalendar')}</a>
        <button class="btn-outline-sm" type="button" onclick="openBookingModal(studentBookings[${idx}])">${t('btnDetails')}</button>
      </div>
    </div></div>`;
}
function clearAlert(elId) { const el = document.getElementById(elId); if (el) el.innerHTML = ''; }
function openBookingModal(booking) {
  const modal = document.getElementById('bookingModal');
  if (!modal || !booking) return;
  const status = booking.status === 'active' ? t('active') : t('cancelled');
  const court = booking.courts?.name || 'Court';
  const slot = bookingSlotText(booking);
  const upcoming = booking.status === 'active' && booking.booking_date >= localToday();
  document.getElementById('modalTitle').textContent = `${court} — ${sportLabel(booking.sport)}`;
  document.getElementById('modalStatus').textContent = status;
  document.getElementById('modalStatus').className = `modal-status ${booking.status === 'active' ? 'is-active' : 'is-cancelled'}`;
  document.getElementById('modalDetails').innerHTML = `
    <div class="modal-detail"><span>${t('sumDate')}</span><strong>${booking.booking_date}</strong></div>
    <div class="modal-detail"><span>${t('sumSlot')}</span><strong>${slot}</strong></div>
    <div class="modal-detail"><span>${t('sumSport')}</span><strong>${sportLabel(booking.sport)}</strong></div>
    <div class="modal-detail"><span>${t('sumEmail')}</span><strong>${currentEmail || ''}</strong></div>`;
  document.getElementById('modalActions').innerHTML = upcoming
    ? `<a class="btn btn-primary" href="${calendarUrl(booking)}" target="_blank" rel="noopener">${t('btnCalendar')}</a>
       <button class="btn btn-danger" type="button" onclick="closeBookingModal();cancelMyBooking('${booking.id}')">${t('btnCancel')}</button>`
    : '';
  modal.hidden = false;
  document.body.classList.add('modal-open');
}
function closeBookingModal() {
  const modal = document.getElementById('bookingModal');
  if (modal) modal.hidden = true;
  document.body.classList.remove('modal-open');
}

function showInstallBanner() {
  if (localStorage.getItem('installBannerDismissed') === '1') return;
  const banner = document.getElementById('installBanner');
  if (banner) banner.hidden = false;
}
function dismissInstallBanner() {
  const banner = document.getElementById('installBanner');
  if (banner) banner.hidden = true;
  localStorage.setItem('installBannerDismissed', '1');
}
async function installPwa() {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  const result = await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  if (result.outcome === 'accepted') dismissInstallBanner();
}
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  showInstallBanner();
});
window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  dismissInstallBanner();
});
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeBookingModal(); });
document.addEventListener('click', event => { if (event.target.id === 'bookingModal') closeBookingModal(); });
function showScreen(id) {
  ['screenLogin','screenStudent','screenAdmin'].forEach(s => {
    const el = document.getElementById(s); if (el) el.classList.remove('active');
  });
  const tgt = document.getElementById(id); if (tgt) tgt.classList.add('active');
}

/* ───────── [AUTH] check email ───────── */
async function checkEmail() {
  const email = document.getElementById('inEmail').value.trim().toLowerCase();
  clearAlert('loginAlert');
  if (!email) { showAlert('loginAlert', t('aEnterEmail'), 'warning'); return; }

  showAlert('loginAlert', t('aChecking'), 'info');
  try {
    const data = await callApi({ action: 'checkEmail', email });
    if (!data.success) { showAlert('loginAlert', data.error || 'Email not found.'); return; }
    clearAlert('loginAlert');
    currentEmail = email;
    currentName  = data.nama;
    document.getElementById('loginEmailStep').style.display = 'none';

    if (data.passwordSet) {
      document.getElementById('loginWelcomePass').innerHTML =
        (lang==='en' ? 'Welcome back, ' : 'Selamat kembali, ') + `<strong>${data.nama}</strong>`;
      document.getElementById('loginPasswordStep').style.display = 'block';
      document.getElementById('inPass').focus();
    } else {
      document.getElementById('loginWelcomeIc').innerHTML = lang==='en'
        ? `Hi <strong>${data.nama}</strong>, verify your identity & set your password.`
        : `Hai <strong>${data.nama}</strong>, sahkan identiti & tetapkan kata laluan anda.`;
      document.getElementById('loginIcStep').style.display = 'block';
      const fp = document.getElementById('inFirstPass'); if (fp) fp.focus();
    }
  } catch(e) { showAlert('loginAlert', t('aServerFail')); }
}

/* ───────── [AUTH] first login ───────── */
async function doFirstLogin() {
  const newPass = document.getElementById('inFirstPass').value;
  const confirmPass = document.getElementById('inFirstPassConfirm').value;
  clearAlert('loginAlert');
  if (newPass.length < 6) { showAlert('loginAlert', t('aPassMin'), 'warning'); return; }
  if (newPass !== confirmPass) { showAlert('loginAlert', t('aPassMismatch'), 'warning'); return; }

  showAlert('loginAlert', t('aSaving'), 'info');
  try {
    const data = await callApi({ action:'firstLogin', email:currentEmail, newPassword:newPass });
    if (data.success) enterStudentApp(data.student.nama);
    else showAlert('loginAlert', data.error || t('bookFail'));
  } catch(e) { showAlert('loginAlert', t('aServerFail')); }
}

/* ───────── [AUTH] login ───────── */
async function doLogin() {
  const pass = document.getElementById('inPass').value;
  clearAlert('loginAlert');
  if (!pass) { showAlert('loginAlert', t('aEnterPass'), 'warning'); return; }

  showAlert('loginAlert', t('aLoggingIn'), 'info');
  try {
    const data = await callApi({ action:'login', email:currentEmail, password:pass });
    if (data.success) enterStudentApp(data.student.nama);
    else if (data.needsFirstLogin) {
      document.getElementById('loginPasswordStep').style.display = 'none';
      document.getElementById('loginWelcomeIc').innerHTML = lang==='en'
        ? `Hi <strong>${currentName||''}</strong>, verify your identity & set your password.`
        : `Hai <strong>${currentName||''}</strong>, sahkan identiti & tetapkan kata laluan anda.`;
      document.getElementById('loginIcStep').style.display = 'block';
    } else showAlert('loginAlert', data.error || t('aWrongPass'));
  } catch(e) { showAlert('loginAlert', t('aServerFail')); }
}

function enterStudentApp(nama) {
  currentName = nama;
  document.getElementById('userChipName').textContent = nama.split(' ')[0];
  document.getElementById('userAvatar').textContent   = nama.charAt(0).toUpperCase();
  document.getElementById('userChip').style.display   = 'flex';
  showScreen('screenStudent');
  showStudentTab('book');
  loadMyBookings();
}

function resetLoginForm() {
  currentEmail=null;
  ['inEmail','inPass','inIc','inFirstPass','inFirstPassConfirm'].forEach(id => {
    const el=document.getElementById(id); if(el) el.value='';
  });
  document.getElementById('loginEmailStep').style.display='block';
  document.getElementById('loginPasswordStep').style.display='none';
  document.getElementById('loginIcStep').style.display='none';
  clearAlert('loginAlert');
}

function contactAdminWhatsApp() {
  const email = currentEmail || '(email not entered)';
  const msg = lang==='en'
    ? `Hi, I forgot my court booking password.%0AEmail: ${email}%0APlease reset. Thank you.`
    : `Assalamualaikum, saya lupa kata laluan sistem tempahan court.%0AEmail: ${email}%0AMohon reset. Terima kasih.`;
  window.open(`https://wa.me/${ADMIN_WA}?text=${msg}`, '_blank');
}

/* ───────── [AUTH] admin ───────── */
function forgotAdminPassword() {
  const u = document.getElementById('inAdminUser').value.trim() || '-';
  const msg = lang==='en'
    ? `Hi, I forgot my admin password for the court booking system.\nUsername: ${u}\nPlease reset it. Thank you.`
    : `Assalamualaikum, saya lupa kata laluan admin sistem tempahan court.\nNama pengguna: ${u}\nMohon reset. Terima kasih.`;
  window.open(`https://wa.me/${ADMIN_WA}?text=${encodeURIComponent(msg)}`, '_blank');
}
let _adminTap=0,_adminTapTimer=null;
function adminTapCount() {
  _adminTap++; clearTimeout(_adminTapTimer);
  _adminTapTimer=setTimeout(()=>{_adminTap=0;},3000);
  if (_adminTap>=5) {
    _adminTap=0;
    document.getElementById('adminLoginCard').style.display='block';
    document.getElementById('studentLoginCard').style.display='none';
  }
}
function hideAdminLogin() {
  document.getElementById('adminLoginCard').style.display='none';
  document.getElementById('studentLoginCard').style.display='block';
}
async function doAdminLogin() {
  const u=document.getElementById('inAdminUser').value.trim();
  const p=document.getElementById('inAdminPass').value;
  clearAlert('adminLoginAlert');
  if (!u||!p) { showAlert('adminLoginAlert', t('aEnterPass'), 'warning'); return; }
  showAlert('adminLoginAlert', t('aLoggingIn'), 'info');
  try {
    const data = await callApi({ action:'adminBookings', adminUser:u, adminPass:p });
    if (!data.success) { showAlert('adminLoginAlert', t('adminWrong')); return; }
    isAdmin=true;
    adminBookings = data.bookings || [];
    document.getElementById('userAvatar').textContent='AD';
    document.getElementById('userChipName').textContent='Admin';
    document.getElementById('userChip').style.display='flex';
    showScreen('screenAdmin'); setAdminTab('bookings');
    updateAdminStats(); renderAdminRecent();
  } catch(e) { showAlert('adminLoginAlert', t('aServerFail')); }
}

function doLogout() {
  currentEmail=null;currentName=null;isAdmin=false;
  selectedSport=null;selectedCourtId=null;selectedSlotId=null;
  bookedSlots=[];studentBookings=[];adminBookings=[];
  const rb=document.getElementById('reminderBanner'); if(rb) rb.innerHTML='';
  document.getElementById('userChip').style.display='none';
  clearAlert('importAlert'); clearAlert('exportAlert'); clearImport();
  clearAlert('addAdminAlert'); clearAlert('adminListAlert'); clearAdminForm();
  adminList=null;adminMe='';adminResetUser=null; renderAdminList();
  ['inAdminUser','inAdminPass'].forEach(id => { document.getElementById(id).value=''; });
  clearAlert('adminLoginAlert');
  resetLoginForm(); hideAdminLogin(); showScreen('screenLogin');
}

/* ───────── [BOOKING] sport & court ───────── */
function renderSportSelection() {
  const grid=document.getElementById('sportGrid'); if(!grid) return;
  const all=[...new Set(COURTS.flatMap(c=>c.sports))];
  grid.innerHTML=all.map(sport=>`
    <button class="court-card ${selectedSport===sport?'selected':''}" onclick="selectSport('${sport}')">
      <div class="court-name">${sportLabel(sport)}</div>
      <div class="court-badge">${courtsForSport(sport).length} ${t('courtsAvailable')}</div>
    </button>`).join('');
}
function courtsForSport(sport){ return COURTS.filter(c=>c.sports.includes(sport)); }
function selectSport(sport){
  selectedSport=sport; selectedCourtId=null; selectedSlotId=null;
  renderSportSelection(); renderCourtSelection();
  document.getElementById('courtSelectionDiv').style.display='block';
}
function renderCourtSelection() {
  const grid=document.getElementById('courtGrid'); if(!grid) return;
  grid.innerHTML=courtsForSport(selectedSport).map(c=>`
    <button class="court-card ${selectedCourtId===c.id?'selected':''}" onclick="selectCourt(${c.id})">
      <div class="court-name">${c.name}</div>
      <div class="court-badge">${c.sports.map(s=>sportLabel(s)).join(' · ')}</div>
    </button>`).join('');
}
function selectCourt(id){ selectedCourtId=id; renderCourtSelection(); }

/* ───────── [BOOKING] step nav ───────── */
function updateStepBar(step) {
  for (let i=1;i<=3;i++){
    const c=document.getElementById('sc'+i), l=document.getElementById('sl'+i);
    if(!c) continue;
    c.classList.remove('active','done'); if(l) l.classList.remove('active','done');
    if(i<step){c.classList.add('done');c.innerHTML='✓';if(l)l.classList.add('done');}
    else if(i===step){c.classList.add('active');c.textContent=i;if(l)l.classList.add('active');}
    else c.textContent=i;
  }
  const l1=document.getElementById('sline1'),l2=document.getElementById('sline2');
  if(l1)l1.classList.toggle('done',step>1);
  if(l2)l2.classList.toggle('done',step>2);
}
function goToStep1() {
  document.getElementById('step1Div').style.display='block';
  document.getElementById('step2Div').style.display='none';
  document.getElementById('step3Div').style.display='none';
  updateStepBar(1);
  selectedSport=null;selectedCourtId=null;selectedSlotId=null;
  renderSportSelection();
  document.getElementById('courtSelectionDiv').style.display='none';
  const today=localToday(), max=maxBookDate();
  const d=document.getElementById('inDate');
  if(d){d.min=today;d.max=max;if(!d.value||d.value<today||d.value>max)d.value=today;}
}
async function goToStep2() {
  clearAlert('s1Alert');
  if(!selectedSport){showAlert('s1Alert',t('aSelectSport'),'warning');return;}
  if(!selectedCourtId){showAlert('s1Alert',t('aSelectCourt'),'warning');return;}
  const date=document.getElementById('inDate').value;
  if(!date){showAlert('s1Alert',t('aSelectDate'),'warning');return;}
  showAlert('s1Alert',t('aCheckingSlots'),'info');
  try {
    const [data, rule]=await Promise.all([
      callApi({action:'getAvailability',date}),
      callApi({action:'checkBooking',email:currentEmail,date}).catch(()=>null)
    ]);
    const ruleMsg=ruleMessage(rule,date);
    if(ruleMsg){ showAlert('s1Alert',ruleMsg,'warning',true); return; }
    bookedSlots=data.booked||[]; clearAlert('s1Alert');
    document.getElementById('step1Div').style.display='none';
    document.getElementById('step2Div').style.display='block';
    const court=COURTS.find(c=>c.id===selectedCourtId);
    document.getElementById('selectedCourtLabel').textContent=`${court.name} — ${sportLabel(selectedSport)} — ${date}`;
    updateStepBar(2); renderSlots();
  } catch(e){ showAlert('s1Alert',t('aCheckSlotsFail')); }
}
function goToStep3() {
  clearAlert('s2Alert');
  if(!selectedSlotId){showAlert('s2Alert',t('aSelectSlot'),'warning');return;}
  document.getElementById('step2Div').style.display='none';
  document.getElementById('step3Div').style.display='block';
  updateStepBar(3); renderSummary();
}

/* ───────── [SLOTS] ───────── */
function renderSlots() {
  const pg=document.getElementById('slotGridAfternoon'), ng=document.getElementById('slotGridNight');
  if(!pg||!ng) return; pg.innerHTML=''; ng.innerHTML='';
  const date=document.getElementById('inDate').value;
  const now=new Date(), hhmm=`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
  getSlotsForDate(date).forEach(s=>{
    // slot hari ini yang sudah bermula → tak boleh pilih
    const started=date===localToday() && SLOT_TIMES[s.id][0]<=hhmm;
    const isBooked=isSlotBooked(selectedCourtId, s.id) || started;
    const btn=document.createElement('button');
    btn.className='slot-btn'+(isBooked?' booked':'')+(selectedSlotId===s.id?' selected':'');
    btn.disabled=isBooked;
    btn.innerHTML=`${s.time}<span class="slot-tag">${slotLabel(s.id)}</span>`;
    if(!isBooked) btn.onclick=()=>selectSlot(s.id);
    (s.type==='petang'?pg:ng).appendChild(btn);
  });
}
// Slot 4 (Isnin-Khamis, 9-11pm) overlap dengan booking lama slot 2 (8-9:30pm) & slot 3 (9:30-11pm).
// Kalau ada booking lama guna slot 2/3 untuk court+tarikh yang sama, anggap slot 4 pun "booked"
// supaya tak clash sekali gus tak perlu cancel booking lama yang masih dalam waktu (slot 3).
function isSlotBooked(courtId, slotId, list) {
  const arr = list || bookedSlots;
  const direct = arr.some(b => b.court_id === courtId && b.slot_id === slotId);
  if (direct) return true;
  if (slotId === 4) {
    return arr.some(b => b.court_id === courtId && (b.slot_id === 2 || b.slot_id === 3));
  }
  return false;
}
function selectSlot(id){ selectedSlotId=id; renderSlots(); }

/* ───────── [SUMMARY] ───────── */
function renderSummary() {
  const date=document.getElementById('inDate').value;
  const court=COURTS.find(c=>c.id===selectedCourtId);
  const slot=SLOTS.find(s=>s.id===selectedSlotId);
  document.getElementById('shValue').textContent=`${court.name} — ${sportLabel(selectedSport)} — ${date}`;
  document.getElementById('summaryTable').innerHTML=`
    <tr><td>${t('sumEmail')}</td><td>${currentEmail}</td></tr>
    <tr><td>${t('sumName')}</td><td>${currentName}</td></tr>
    <tr><td>${t('sumSport')}</td><td>${sportLabel(selectedSport)}</td></tr>
    <tr><td>${t('sumCourt')}</td><td>${court.name}</td></tr>
    <tr><td>${t('sumDate')}</td><td>${date}</td></tr>
    <tr><td>${t('sumSlot')}</td><td>${slotLabel(slot.id)} (${slot.time})</td></tr>`;
}

/* ───────── [SUBMIT] ───────── */
async function submitBooking() {
  clearAlert('s3Alert');
  const date=document.getElementById('inDate').value;
  showAlert('s3Alert',t('aSubmitting'),'info');
  try {
    const data=await callApi({action:'createBooking',email:currentEmail,court_id:selectedCourtId,slot_id:selectedSlotId,sport:selectedSport,date});
    if(data.success){
      showAlert('s3Alert',`${t('bookSuccess')} ${data.booking.id.slice(0,8).toUpperCase()}`,'success');
      const court=COURTS.find(c=>c.id===selectedCourtId);
      const newBooking={...data.booking, courts:{name:court?.name}};
      setTimeout(async()=>{
        goToStep1();showStudentTab('book');await loadMyBookings();
        openBookingModal(studentBookings.find(b=>b.id===newBooking.id)||newBooking); // terus tawar "Tambah ke kalendar"
      },1500);
    } else {
      const ruleMsg=ruleMessage(data,date);
      if(ruleMsg) showAlert('s3Alert',ruleMsg,'warning',true);
      else showAlert('s3Alert',esc(data.error||t('bookFail')));
    }
  } catch(e){ showAlert('s3Alert',t('aServerFail')); }
}

/* ───────── [STUDENT-TAB] ───────── */
function showStudentTab(tab) {
  currentStudentTab=tab;
  ['book','jadual','history'].forEach(tb=>{
    const nav=document.getElementById('nav'+tb.charAt(0).toUpperCase()+tb.slice(1));
    if(nav) nav.classList.toggle('active',tb===tab);
  });
  const show=(id,vis)=>{const el=document.getElementById(id);if(el)el.style.display=vis?(id==='stepBar'?'flex':'block'):'none';};
  show('stepBar',tab==='book'); show('step1Div',tab==='book');
  show('step2Div',false); show('step3Div',false);
  show('scheduleCard',tab==='jadual'); show('historyCard',tab==='history');
  if(tab==='book') goToStep1();
  if(tab==='jadual') loadSchedule();
  if(tab==='history') renderStudentHistory();
}

/* ───────── [JADUAL] ───────── */
async function loadSchedule() {
  const dateEl=document.getElementById('scheduleDate'); if(!dateEl) return;
  const today=localToday();
  if(!dateEl.value) dateEl.value=today; if(!dateEl.min) dateEl.min=today;
  dateEl.max=maxBookDate();
  const date=dateEl.value;
  const grid=document.getElementById('scheduleGrid');
  grid.innerHTML=`<div class="empty-state"><p>${t('loading')}</p></div>`;
  try {
    const data=await callApi({action:'getAvailability',date});
    renderSchedule(date,data.booked||[]);
  } catch(e){ grid.innerHTML=`<div class="empty-state"><p>${t('loadFail')}</p></div>`; }
}
function renderSchedule(date,booked) {
  const grid=document.getElementById('scheduleGrid');
  const slots=getSlotsForDate(date);
  const cols=`80px repeat(${slots.length},1fr)`;
  let h=`<div class="sched-table"><div class="sched-row sched-head" style="grid-template-columns:${cols}"><div class="sched-court"></div>`;
  slots.forEach(s=>{ h+=`<div class="sched-cell-head">${slotLabel(s.id)}<span>${s.time}</span></div>`; });
  h+='</div>';
  COURTS.forEach(c=>{
    h+=`<div class="sched-row" style="grid-template-columns:${cols}"><div class="sched-court"><strong>${c.name}</strong><span>${c.sports.map(x=>sportLabel(x)).join(' · ')}</span></div>`;
    slots.forEach(s=>{
      const b=booked.find(x=>x.court_id===c.id&&x.slot_id===s.id) ||
               (s.id===4 ? booked.find(x=>x.court_id===c.id&&(x.slot_id===2||x.slot_id===3)) : null);
      if(b) h+=`<div class="sched-cell taken">${sportLabel(b.sport)}</div>`;
      else  h+=`<div class="sched-cell free" onclick="planFromSchedule('${date}',${c.id})">${t('free')}</div>`;
    });
    h+='</div>';
  });
  h+='</div>'; grid.innerHTML=h;
}
function planFromSchedule(date,courtId) {
  const court=COURTS.find(c=>c.id===courtId);
  showStudentTab('book');
  const d=document.getElementById('inDate'); if(d)d.value=date;
  if(court&&court.sports.length===1){ selectSport(court.sports[0]); selectCourt(courtId); }
}

/* ───────── [HISTORY] ───────── */
async function loadMyBookings() {
  try { const data=await callApi({action:'myBookings',email:currentEmail}); if(data.success) studentBookings=data.bookings||[]; } catch(e){}
  renderReminder();
}
function renderStudentHistory() {
  const el=document.getElementById('historyListEl'); if(!el) return;
  if(!studentBookings.length){ el.innerHTML=`<div class="empty-state"><p>${t('noBookings')}</p></div>`; return; }
  el.innerHTML=studentBookings.map((b, index)=>`
    <div class="booking-item" role="button" tabindex="0" onclick="openBookingModal(studentBookings[${index}])" onkeydown="if(event.key==='Enter')openBookingModal(studentBookings[${index}])">
      <div class="booking-main">
        <div class="booking-court-label">${b.courts?.name||'Court'} — ${sportLabel(b.sport)}</div>
        <div class="booking-meta">${b.booking_date} &nbsp;•&nbsp; ${slotLabelFromMs(b.slots?.label_ms)}</div>
      </div>
      <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px;">
        <span class="badge badge-${b.status==='active'?'active':'cancelled'}">${b.status==='active'?t('active'):t('cancelled')}</span>
        <span class="booking-view">View details</span>
      </div>
    </div>`).join('');
}
/* slots.label_ms dari DB sentiasa BM — kalau EN, tunjuk ringkas */
function slotLabelFromMs(ms){
  if(!ms) return '';
  if(lang==='ms') return ms;
  return ms.replace('Petang','Afternoon').replace('Malam Sesi','Night').replace('Malam','Night');
}
async function cancelMyBooking(id) {
  if(!confirm(t('confirmCancel'))) return;
  try {
    const data=await callApi({action:'cancelBooking',email:currentEmail,booking_id:id});
    if(data.success){ await loadMyBookings(); renderStudentHistory(); }
    else alert(data.error||t('cancelFail'));
  } catch(e){ alert(t('aServerFail')); }
}

/* ───────── [ADMIN] ───────── */
let adminFilter = '';

/* Parse matrik + kursus dari email: 2402080.dfd@... → {matric:'2402080', course:'DFD'} */
function parseStudent(email) {
  if (!email) return { matric: '', course: '—' };
  const local = email.split('@')[0];
  const parts = local.split('.');
  return { matric: parts[0] || '', course: (parts[1] || '').toUpperCase() || '—' };
}

async function loadAdminData() {
  const u=document.getElementById('inAdminUser')?.value, p=document.getElementById('inAdminPass')?.value;
  try {
    const res=await callApi({action:'adminBookings',adminUser:u,adminPass:p});
    if(res.success) adminBookings=res.bookings||[];
  } catch(e){}
  updateAdminStats(); renderAdminRecent();
}
function updateAdminStats() {
  const set=(id,v)=>{const el=document.getElementById(id);if(el)el.textContent=v;};
  set('statTotal',adminBookings.length);
  set('statActive',adminBookings.filter(b=>b.status==='active').length);
  set('statCancelled',adminBookings.filter(b=>b.status==='cancelled').length);
}
function setAdminFilter(v){ adminFilter=(v||'').trim().toLowerCase(); renderAdminRecent(); }

/* State paparan admin */
let adminView = 'date';            // 'date' | 'program' | 'list'
let adminDate = null;              // YYYY-MM-DD yang dipilih (paparan ikut tarikh)
let adminShowCancelled = false;
const adminOpenPrograms = new Set();

/* Tarikh tempatan (bukan UTC) — elak "semalam" sebelum 8 pagi waktu Malaysia */
function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function addDays(dateStr, n) {
  const d = new Date(dateStr + 'T00:00:00'); d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function fmtDate(dateStr, withYear) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  const dd = String(d.getDate()).padStart(2,'0'), mm = String(d.getMonth()+1).padStart(2,'0');
  return `${t('days')[d.getDay()]}, ${dd}/${mm}${withYear ? '/' + d.getFullYear() : ''}`;
}
function fmtDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
/* Susunan slot ikut masa mula: Petang → Malam 1 (8pm) → Malam (9pm) → Malam 2 (9:30pm) */
const SLOT_ORDER = { 1: 1, 2: 2, 4: 3, 3: 4 };

/* Normalise data booking — guna data dari DB, fallback parse dari email/label kalau backend lama */
function normAdminBooking(b) {
  const ps = parseStudent(b.students?.email);
  const ms = b.slots?.label_ms || '';
  const slotId = b.slot_id ?? (/Sesi 1/i.test(ms) ? 2 : /Sesi 2/i.test(ms) ? 3 : /Petang/i.test(ms) ? 1 : 4);
  const courtId = b.court_id ?? parseInt((b.courts?.name || '').replace(/\D/g, ''), 10);
  return {
    ...b,
    _email: b.students?.email || '',
    _name: b.students?.nama || '',
    _matric: b.students?.matric || ps.matric,
    _course: (b.students?.kursus || ps.course || '—').toUpperCase(),
    _group: (b.students?.kursus || ps.course || '—').toUpperCase() + (/^\d{4}/.test(ps.matric) ? ' · ' + ps.matric.slice(0, 4) : ''),
    _slotId: slotId,
    _courtId: courtId
  };
}

function getAdminList() {
  let list = adminBookings.map(normAdminBooking);
  if (!adminShowCancelled) list = list.filter(b => b.status === 'active');
  if (adminFilter) {
    list = list.filter(b =>
      [b._email, b._name, b._course, b._matric, sportLabel(b.sport), b.courts?.name || '']
        .some(v => v.toLowerCase().includes(adminFilter)));
  }
  return list;
}

/* Tab utama panel admin: bookings | register | excel | password | admins */
function setAdminTab(tab) {
  document.querySelectorAll('.adm-maintab').forEach(b => {
    const on = b.dataset.tab === tab;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', on);
  });
  document.querySelectorAll('.adm-panel').forEach(p => { p.hidden = p.id !== 'admPanel-' + tab; });
  window.scrollTo(0, 0);
  if (tab === 'admins') { renderAdminList(); loadAdminList(); }
}

function setAdminView(v) {
  adminView = v;
  document.querySelectorAll('.adm-tab').forEach(b => b.classList.toggle('active', b.dataset.view === v));
  renderAdminRecent();
}
function setAdminDate(d) { if (d) { adminDate = d; renderAdminRecent(); } }
function shiftAdminDate(n) { setAdminDate(addDays(adminDate || localToday(), n)); }
function setAdminShowCancelled(v) { adminShowCancelled = !!v; renderAdminRecent(); }
function toggleAdminProgram(key, open) { open ? adminOpenPrograms.add(key) : adminOpenPrograms.delete(key); }

function statusBadge(b) {
  return `<span class="badge badge-${b.status==='active'?'active':'cancelled'}">${b.status==='active'?t('active'):t('cancelled')}</span>`;
}
function cancelBtn(b) {
  return b.status==='active' ? `<button class="btn-danger-sm" onclick="adminCancelBooking('${b.id}')">${t('btnCancel')}</button>` : '';
}

function renderAdminRecent() {
  const el = document.getElementById('adminRecentList'); if (!el) return;
  if (!adminDate) adminDate = localToday();
  const bar = document.getElementById('adminDateBar');
  if (bar) bar.style.display = adminView === 'date' ? 'block' : 'none';
  const list = getAdminList();
  if (adminView === 'date') renderAdminByDate(el, list);
  else if (adminView === 'program') renderAdminByProgram(el, list);
  else renderAdminFullList(el, list);
}

/* ── Paparan 1: Ikut tarikh — grid slot × court untuk satu hari ── */
function renderAdminByDate(el, list) {
  const dateInput = document.getElementById('adminDate');
  if (dateInput) dateInput.value = adminDate;

  // Chip tarikh akan datang yang ada tempahan aktif
  const today = localToday();
  const counts = {};
  list.filter(b => b.booking_date >= today && b.status === 'active')
      .forEach(b => { counts[b.booking_date] = (counts[b.booking_date] || 0) + 1; });
  const dates = Object.keys(counts).sort().slice(0, 21);
  const chips = document.getElementById('adminDateChips');
  if (chips) chips.innerHTML = dates.length
    ? dates.map(d => `<button class="adm-chip ${d===adminDate?'active':''}" onclick="setAdminDate('${d}')">
        <span>${fmtDate(d)}</span><b>${counts[d]}</b></button>`).join('')
    : `<span class="adm-muted">${t('noUpcoming')}</span>`;

  const day = list.filter(b => b.booking_date === adminDate);
  const activeCount = day.filter(b => b.status === 'active').length;

  // Slot untuk tarikh ni + slot lama yang masih ada booking (cth. Malam 1/2 pada hari biasa)
  const slotIds = new Set(getSlotsForDate(adminDate).map(s => s.id));
  day.forEach(b => slotIds.add(b._slotId));
  const slots = [...slotIds].sort((a, b) => (SLOT_ORDER[a]||9) - (SLOT_ORDER[b]||9))
    .map(id => SLOTS.find(s => s.id === id)).filter(Boolean);

  let h = `<div class="adm-daysum"><strong>${fmtDate(adminDate, true)}</strong>
    <span>${activeCount} ${t('bookingsWord')} ${t('activeWord')}</span></div>`;

  if (!day.length) {
    el.innerHTML = h + `<div class="empty-state"><p>${t('noBookingsDate')}</p></div>`;
    return;
  }

  slots.forEach(s => {
    h += `<div class="adm-slot"><div class="adm-slot-head">${slotLabel(s.id)} <span>${s.time}</span></div><div class="adm-courts">`;
    COURTS.forEach(c => {
      const bs = day.filter(b => b._courtId === c.id && b._slotId === s.id)
                    .sort((a, b) => (a.status === 'active' ? 0 : 1) - (b.status === 'active' ? 0 : 1));
      if (!bs.length) {
        h += `<div class="adm-court free"><div class="adm-court-name">${c.name}</div><div class="adm-muted">${t('free')}</div></div>`;
        return;
      }
      bs.forEach(b => {
        h += `<div class="adm-court ${b.status==='active'?'taken':'cancelled'}">
          <div class="adm-court-top"><span class="adm-court-name">${c.name}</span><span class="adm-sport">${sportLabel(b.sport)}</span></div>
          <div class="adm-who">${esc(b._name || b._matric)}</div>
          <div class="adm-meta"><span class="adm-prog">${esc(b._course)}</span> ${esc(b._matric)}</div>
          <div class="adm-email">${esc(b._email)}</div>
          <div class="adm-court-foot">${b.status==='active' ? cancelBtn(b) : statusBadge(b)}
            ${b.created_at ? `<span class="adm-muted" title="${t('thBookedAt')}">${t('thBookedAt')} ${fmtDateTime(b.created_at)}</span>` : ''}</div>
        </div>`;
      });
    });
    h += `</div></div>`;
  });
  el.innerHTML = h;
}

/* ── Paparan 2: Ikut program — kumpulan boleh buka/tutup ── */
function renderAdminByProgram(el, list) {
  if (!list.length) { el.innerHTML = `<div class="empty-state"><p>${t('recentEmpty')}</p></div>`; return; }
  const groups = {};
  list.forEach(b => { (groups[b._group] = groups[b._group] || []).push(b); });
  const keys = Object.keys(groups).sort((a, b) => groups[b].length - groups[a].length || a.localeCompare(b));
  const autoOpen = !!adminFilter; // bila cari, buka semua supaya hasil nampak

  el.innerHTML = keys.map(k => {
    const rows = groups[k].sort((a, b) => b.booking_date.localeCompare(a.booking_date) || (SLOT_ORDER[a._slotId]||9) - (SLOT_ORDER[b._slotId]||9));
    const act = rows.filter(b => b.status === 'active').length;
    const open = autoOpen || adminOpenPrograms.has(k);
    return `<details class="adm-group" ${open?'open':''} data-prog="${esc(k)}" ontoggle="toggleAdminProgram(this.dataset.prog, this.open)">
      <summary><span class="adm-prog">${esc(k)}</span>
        <span class="adm-group-count">${rows.length} ${t('bookingsWord')}${adminShowCancelled ? ` · ${act} ${t('activeWord')}` : ''}</span></summary>
      <div class="adm-rows">${rows.map(b => `
        <div class="adm-row ${b.status!=='active'?'is-cancelled':''}">
          <div class="adm-row-date"><strong>${fmtDate(b.booking_date)}</strong><span>${slotLabel(b._slotId) || slotLabelFromMs(b.slots?.label_ms)}</span></div>
          <div class="adm-row-main"><div class="adm-who">${esc(b._name || b._matric)}</div>
            <div class="adm-meta">${esc(b._matric)} · ${b.courts?.name||''} · ${sportLabel(b.sport)}</div></div>
          <div class="adm-row-act">${b.status==='active' ? cancelBtn(b) : statusBadge(b)}</div>
        </div>`).join('')}</div>
    </details>`;
  }).join('');
}

/* ── Paparan 3: Senarai penuh — disusun ikut tarikh tempahan ── */
function renderAdminFullList(el, list) {
  if (!list.length) { el.innerHTML = `<div class="empty-state"><p>${t('recentEmpty')}</p></div>`; return; }
  list.sort((a, b) => b.booking_date.localeCompare(a.booking_date) || (SLOT_ORDER[a._slotId]||9) - (SLOT_ORDER[b._slotId]||9) || (a._courtId - b._courtId));
  el.innerHTML = `<div style="overflow-x:auto;"><table class="data-table">
    <thead><tr>
      <th>${t('sumDate')}</th><th>${t('sumSlot')}</th><th>${t('sumCourt')}</th>
      <th>${t('thStudent')}</th><th>${t('thCourse')}</th><th>${t('sumSport')}</th>
      <th>Status</th><th>${t('thAction')}</th>
    </tr></thead>
    <tbody>${list.map(b => `<tr>
      <td style="white-space:nowrap;"><strong>${fmtDate(b.booking_date, true)}</strong></td>
      <td style="font-size:11px;white-space:nowrap;">${slotLabel(b._slotId) || slotLabelFromMs(b.slots?.label_ms)}</td>
      <td>${b.courts?.name||''}</td>
      <td><strong>${esc(b._name || b._matric)}</strong><br><span style="font-size:10px;color:var(--muted);">${esc(b._matric)} · ${esc(b._email)}</span></td>
      <td><span class="adm-prog">${esc(b._course)}</span></td>
      <td>${sportLabel(b.sport)}</td>
      <td>${statusBadge(b)}</td>
      <td>${cancelBtn(b) || '—'}</td>
    </tr>`).join('')}</tbody></table></div>`;
}

async function adminCancelBooking(id) {
  if(!confirm(t('adminCancelConfirm'))) return;
  const u=document.getElementById('inAdminUser')?.value, p=document.getElementById('inAdminPass')?.value;
  try {
    const data=await callApi({action:'adminCancel',adminUser:u,adminPass:p,booking_id:id});
    if(data.success){ await loadAdminData(); }
    else alert(data.error||t('cancelFail'));
  } catch(e){ alert(t('aServerFail')); }
}

async function adminAddStudent() {
  const email = document.getElementById('inNewEmail').value.trim().toLowerCase();
  const nama  = document.getElementById('inNewName').value.trim();
  clearAlert('addStudentAlert');
  if (!email) { showAlert('addStudentAlert', t('aEnterEmail'), 'warning'); return; }
  if (!nama)  { showAlert('addStudentAlert', t('aEnterName'), 'warning'); return; }

  const u=document.getElementById('inAdminUser')?.value, p=document.getElementById('inAdminPass')?.value;
  showAlert('addStudentAlert', t('aRegistering'), 'info');
  try {
    const data = await callApi({ action:'adminAddStudent', adminUser:u, adminPass:p, email, nama });
    if (data.success) {
      showAlert('addStudentAlert', t('studentAdded'), 'success');
      document.getElementById('inNewEmail').value='';
      document.getElementById('inNewName').value='';
    } else {
      showAlert('addStudentAlert', data.error || t('addStudentFail'));
    }
  } catch(e) { showAlert('addStudentAlert', t('aServerFail')); }
}

/* Peraturan nama pengguna & panjang kata laluan mesti sama dengan backend (adminAddAdmin, adminResetAdmin) */
const ADMIN_MIN_PASS = 5;
const ADMIN_ERR = { BAD_USERNAME: 'aAdminUserBad', SHORT_PASS: 'aAdminPassMin', USERNAME_TAKEN: 'aAdminTaken', ADMIN_NOT_FOUND: 'aAdminNotFound' };
const adminErr = (data, fallback) => ADMIN_ERR[data.code] ? t(ADMIN_ERR[data.code]) : esc(data.error || t(fallback));
const adminCreds = () => ({ adminUser: document.getElementById('inAdminUser').value.trim(), adminPass: document.getElementById('inAdminPass').value });
function clearAdminForm() {
  ['inNewAdminUser', 'inNewAdminPass', 'inNewAdminPass2'].forEach(id => { document.getElementById(id).value = ''; });
}
async function adminAddAdmin(btn) {
  const username = document.getElementById('inNewAdminUser').value.trim().toLowerCase();
  const password = document.getElementById('inNewAdminPass').value;
  const warn = key => showAlert('addAdminAlert', t(key), 'warning');
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) return warn('aAdminUserBad');
  if (password.length < ADMIN_MIN_PASS) return warn('aAdminPassMin');
  if (password !== document.getElementById('inNewAdminPass2').value) return warn('aPassMismatch');

  btn.disabled = true;
  showAlert('addAdminAlert', t('aRegistering'), 'info', true);
  try {
    const data = await callApi({ action: 'adminAddAdmin', ...adminCreds(), username, password });
    if (data.success) {
      showAlert('addAdminAlert', t('adminAdded').replace('{u}', esc(data.username)), 'success', true);
      clearAdminForm();
      loadAdminList();
    } else showAlert('addAdminAlert', adminErr(data, 'addAdminFail'));
  } catch (e) { showAlert('addAdminAlert', t('aServerFail')); }
  finally { btn.disabled = false; }
}

/* Senarai admin: reset kata laluan & buang */
let adminList = null, adminMe = '', adminResetUser = null;   // adminResetUser = baris yang borang resetnya terbuka

async function loadAdminList() {
  try {
    const data = await callApi({ action: 'adminListAdmins', ...adminCreds() });
    if (!isAdmin) return;   // sudah log keluar sementara menunggu
    if (!data.success) { showAlert('adminListAlert', adminErr(data, 'loadFail'), 'danger', true); return; }
    adminList = data.admins; adminMe = data.me;
    renderAdminList();
  } catch (e) { showAlert('adminListAlert', t('aServerFail')); }
}

function renderAdminList() {
  const el = document.getElementById('adminList');
  if (!adminList) { el.innerHTML = `<p class="adm-muted">${t('loading')}</p>`; return; }
  el.innerHTML = adminList.map(a => {
    const name = esc(a.username), me = a.username === adminMe;
    const added = a.created_at ? new Date(a.created_at).toLocaleDateString('en-GB') : '';
    const note = a.main ? t('admMainNote') : [a.created_by ? t('admAddedBy').replace('{u}', esc(a.created_by)) : '', added].filter(Boolean).join(' · ');
    return `<div class="adm-user" data-user="${name}">
      <div class="adm-user-main">
        <strong>${name}</strong>
        ${a.main ? `<span class="adm-prog">${t('admMain')}</span>` : ''}${me ? ` <span class="badge badge-active">${t('admYou')}</span>` : ''}
        <div class="adm-muted">${note}</div>
      </div>
      ${a.main ? '' : `<div class="adm-user-actions">
        <button class="btn-outline-sm" onclick="toggleAdminReset(this)" aria-expanded="${adminResetUser === a.username}">${t('btnResetShort')}</button>
        ${me ? '' : `<button class="btn-danger-sm" onclick="adminRemoveAdmin(this)">${t('btnRemove')}</button>`}
      </div>`}
      ${adminResetUser === a.username ? `<div class="adm-user-reset">
        <div class="form-group">
          <label class="form-label" for="inResetAdminPass">${t('admResetFor').replace('{u}', name)}</label>
          <input class="form-input" type="password" id="inResetAdminPass" placeholder="${t('phNewAdminPass')}" autocomplete="new-password">
        </div>
        <div class="form-group">
          <label class="form-label" for="inResetAdminPass2">${t('lblConfirmPass')}</label>
          <input class="form-input" type="password" id="inResetAdminPass2" placeholder="${t('phConfirmPass')}" autocomplete="new-password">
        </div>
        <button class="btn btn-primary" onclick="adminSaveReset(this)">${t('btnSavePass')}</button>
      </div>` : ''}
    </div>`;
  }).join('');
}

const adminRowUser = btn => btn.closest('.adm-user').dataset.user;
function toggleAdminReset(btn) {
  const user = adminRowUser(btn);
  adminResetUser = adminResetUser === user ? null : user;
  clearAlert('adminListAlert');
  renderAdminList();
  document.getElementById('inResetAdminPass')?.focus();
}

async function adminSaveReset(btn) {
  const username = adminRowUser(btn), password = document.getElementById('inResetAdminPass').value;
  if (password.length < ADMIN_MIN_PASS) return showAlert('adminListAlert', t('aAdminPassMin'), 'warning');
  if (password !== document.getElementById('inResetAdminPass2').value) return showAlert('adminListAlert', t('aPassMismatch'), 'warning');
  btn.disabled = true;
  try {
    const data = await callApi({ action: 'adminResetAdmin', ...adminCreds(), username, password });
    if (!data.success) { showAlert('adminListAlert', adminErr(data, 'admActionFail')); return; }
    // Tukar kata laluan sendiri: sesi ini guna nilai dalam borang login, jadi kemas kini sekali
    if (username === adminMe) document.getElementById('inAdminPass').value = password;
    adminResetUser = null;
    renderAdminList();
    showAlert('adminListAlert', t('admResetDone').replace('{u}', esc(username)), 'success', true);
  } catch (e) { showAlert('adminListAlert', t('aServerFail')); }
  finally { btn.disabled = false; }
}

async function adminRemoveAdmin(btn) {
  const username = adminRowUser(btn);
  if (!confirm(t('admRemoveConfirm').replace('{u}', username))) return;
  btn.disabled = true;
  try {
    const data = await callApi({ action: 'adminRemoveAdmin', ...adminCreds(), username });
    if (!data.success) { showAlert('adminListAlert', adminErr(data, 'admActionFail')); return; }
    if (adminResetUser === username) adminResetUser = null;
    showAlert('adminListAlert', t('admRemoved').replace('{u}', esc(username)), 'success');
    await loadAdminList();
  } catch (e) { showAlert('adminListAlert', t('aServerFail')); }
  finally { btn.disabled = false; }
}

/* ───────── [ADMIN] IMPORT PELAJAR DARI EXCEL ─────────
   Fail dibaca dalam browser (SheetJS, dimuat hanya bila perlu). Hanya email + nama
   dihantar ke backend, selepas admin semak pratonton. */
const STUDENT_DOMAIN = '@lumut.tvetmara.edu.my';
const IMPORT_BATCH = 200;          // mesti <= IMPORT_MAX_ROWS di backend
const IMPORT_PREVIEW_ROWS = 10;
const IMPORT_EMAIL_HEADERS = ['email','emel','emailpelajar','emelpelajar','studentemail','alamatemail','alamatemel','emailaddress'];
const IMPORT_NAME_HEADERS  = ['nama','namapelajar','namapenuh','name','fullname','studentname'];
let importData = null;             // { valid:[{email,nama}], bad:[{where,email,reason}], dup:n }
let importBusy = false;
let _xlsxPromise = null;

function loadXlsx() {
  if (window.XLSX) return Promise.resolve();
  if (!_xlsxPromise) _xlsxPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'vendor/xlsx.full.min.js';
    s.onload = resolve;
    s.onerror = () => { _xlsxPromise = null; s.remove(); reject(new Error('xlsx')); };
    document.head.appendChild(s);
  });
  return _xlsxPromise;
}

/* Cari baris tajuk (ada lajur email DAN nama) dalam 20 baris pertama */
function findImportHeader(rows) {
  const norm = v => String(v).toLowerCase().replace(/[^a-z]/g, '');
  for (let i = 0; i < Math.min(rows.length, 20); i++) {
    const cells = rows[i].map(norm);
    const nameCol = cells.findIndex(c => IMPORT_NAME_HEADERS.includes(c));
    const emailCols = cells.map((c, j) => IMPORT_EMAIL_HEADERS.includes(c) ? j : -1).filter(j => j >= 0);
    if (nameCol < 0 || !emailCols.length) continue;
    // Kalau ada lebih satu lajur email (peribadi + pelajar), pilih yang paling banyak email institut
    const score = j => rows.filter(r => String(r[j]).toLowerCase().includes(STUDENT_DOMAIN)).length;
    const emailCol = emailCols.reduce((best, j) => score(j) > score(best) ? j : best);
    return { row: i, emailCol, nameCol };
  }
  return null;
}

/* Workbook → senarai sah / bermasalah. Semua sheet yang ada lajur email + nama dibaca. */
function parseStudentWorkbook(wb) {
  const valid = [], bad = [], seen = new Set();
  let dup = 0, found = false;
  wb.SheetNames.forEach(name => {
    const ws = wb.Sheets[name];
    if (!ws || !ws['!ref']) return;
    const firstRow = XLSX.utils.decode_range(ws['!ref']).s.r + 1;
    const rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '', blankrows: true });
    const h = findImportHeader(rows);
    if (!h) return;
    found = true;
    for (let i = h.row + 1; i < rows.length; i++) {
      const email = String(rows[i][h.emailCol] ?? '').trim().toLowerCase();
      const nama = String(rows[i][h.nameCol] ?? '').replace(/\s+/g, ' ').trim();
      if (!email && !nama) continue;
      const where = (wb.SheetNames.length > 1 ? name + ' · ' : '') + (firstRow + i);
      const local = email.endsWith(STUDENT_DOMAIN) ? email.slice(0, -STUDENT_DOMAIN.length) : '';
      let reason = null;
      if (!email) reason = 'impNoEmail';
      else if (!/^[a-z0-9][a-z0-9._-]*$/.test(local)) reason = 'impBadEmail';
      else if (!nama) reason = 'impNoName';
      if (reason) { bad.push({ where, email: email || nama, reason }); continue; }
      if (seen.has(email)) { dup++; continue; }
      seen.add(email);
      valid.push({ email, nama });
    }
  });
  return found ? { valid, bad, dup } : null;
}

function clearImport() {
  importData = null;
  const f = document.getElementById('inImportFile'); if (f) f.value = '';
  renderImportPreview();
}

async function handleImportFile(input) {
  const file = input.files && input.files[0];
  clearAlert('importAlert');
  importData = null; renderImportPreview();
  if (!file) return;
  showAlert('importAlert', t('impReading'), 'info', true);
  try {
    await loadXlsx();
    const wb = /\.csv$/i.test(file.name)
      ? XLSX.read(await file.text(), { type: 'string', raw: true })
      : XLSX.read(await file.arrayBuffer(), { type: 'array' });
    if (input.files[0] !== file) return;   // admin dah tukar fail
    const parsed = parseStudentWorkbook(wb);
    if (!parsed) { showAlert('importAlert', t('impNoHeader'), 'danger', true); input.value = ''; return; }
    if (!parsed.valid.length && !parsed.bad.length) { showAlert('importAlert', t('impEmpty'), 'warning', true); input.value = ''; return; }
    clearAlert('importAlert');
    importData = parsed;
    renderImportPreview();
  } catch (e) {
    showAlert('importAlert', t('impReadFail'), 'danger', true);
    input.value = '';
  }
}

function renderImportPreview() {
  const el = document.getElementById('importPreview'); if (!el) return;
  if (!importData) { el.innerHTML = ''; return; }
  const { valid, bad, dup } = importData;
  const more = n => n > 0 ? `<div class="adm-muted imp-more">${t('impMore').replace('{n}', n)}</div>` : '';
  const table = (head, rows) => `<div class="imp-table"><table class="data-table"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
  let html = `<div class="adm-daysum"><strong>${t('impReady').replace('{n}', valid.length)}</strong><span>${[
    bad.length ? t('impBadCount').replace('{n}', bad.length) : '',
    dup ? t('impDupCount').replace('{n}', dup) : ''
  ].filter(Boolean).join(' · ')}</span></div>`;
  html += `<div class="btn-row imp-actions">
    <button class="btn btn-secondary" onclick="clearAlert('importAlert');clearImport()">${t('impCancel')}</button>
    ${valid.length ? `<button class="btn btn-primary" onclick="importStudents()">${t('impConfirm').replace('{n}', valid.length)}</button>` : ''}
  </div>`;
  if (valid.length) html += table([t('sumEmail'), t('sumName')],
    valid.slice(0, IMPORT_PREVIEW_ROWS).map(s => `<tr><td>${esc(s.email)}</td><td>${esc(s.nama)}</td></tr>`)) + more(valid.length - IMPORT_PREVIEW_ROWS);
  if (bad.length) html += `<details class="adm-group imp-bad"><summary>${t('impBadTitle').replace('{n}', bad.length)}</summary>` +
    table([t('impRow'), t('impValue'), t('impReason')],
      bad.map(b => `<tr><td>${esc(b.where)}</td><td>${esc(b.email)}</td><td>${t(b.reason)}</td></tr>`)) + `</details>`;
  el.innerHTML = html;
  setImportBusy(importBusy);
}

function setImportBusy(busy) {
  importBusy = busy;
  document.querySelectorAll('#importPreview button, #inImportFile').forEach(b => { b.disabled = busy; });
}

async function importStudents() {
  if (importBusy || !importData || !importData.valid.length) return;
  const list = importData.valid;
  const u = document.getElementById('inAdminUser').value.trim(), p = document.getElementById('inAdminPass').value;
  let added = 0, existing = 0, done = 0;
  const summary = () => t('impDone').replace('{a}', added).replace('{e}', existing);
  setImportBusy(true);
  try {
    while (done < list.length) {
      showAlert('importAlert', t('impProgress').replace('{d}', done).replace('{n}', list.length), 'info', true);
      const batch = list.slice(done, done + IMPORT_BATCH);
      const data = await callApi({ action: 'adminImportStudents', adminUser: u, adminPass: p, students: batch });
      if (!data.success) throw Object.assign(new Error(), { userMsg: data.error });
      added += data.added; existing += data.existing; done += batch.length;
    }
    showAlert('importAlert', summary(), 'success', true);
    clearImport();
  } catch (e) {
    // Selamat diulang: email yang sudah masuk akan dilangkau
    showAlert('importAlert', `${esc(e.userMsg || t('aServerFail'))}<br>${summary()} ${t('impRetry')}`, 'danger', true);
  } finally { setImportBusy(false); }
}

async function downloadImportTemplate() {
  try {
    await loadXlsx();
    const ws = XLSX.utils.aoa_to_sheet([['email', 'nama']]);
    ws['!cols'] = [{ wch: 40 }, { wch: 40 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Pelajar');
    XLSX.writeFile(wb, 'templat-pelajar.xlsx');
  } catch (e) { showAlert('importAlert', t('aServerFail')); }
}

/* ───────── [ADMIN] EKSPORT PELAJAR ─────────
   Fail ikut template-pelajar.xlsx di sistem semak email pelajar, supaya boleh diimport terus.
   SheetJS versi percuma tak tulis gaya sel, jadi styles.xml & sheet1.xml diganti selepas fail dijana. */
const EXPORT_STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
  '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
  '<fonts count="2"><font><sz val="11"/><color theme="1"/><name val="Calibri"/><family val="2"/><scheme val="minor"/></font>' +
  '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/><scheme val="minor"/></font></fonts>' +
  '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FF1B3A8B"/><bgColor indexed="64"/></patternFill></fill></fills>' +
  '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +          // 1: sel data (teks)
  '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center"/></xf></cellXfs>' + // 2: tajuk
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

function buildStudentXlsx(rows) {
  const ws = XLSX.utils.aoa_to_sheet([['No. Matrik', 'Nama', 'Email'], ...rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Pelajar');
  const zip = XLSX.CFB.read(new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' })), { type: 'array' });
  const setPart = (path, xml) => {
    const part = XLSX.CFB.find(zip, path);
    part.content = new TextEncoder().encode(xml);
    part.size = part.content.length;
  };
  const sheet = new TextDecoder().decode(new Uint8Array(XLSX.CFB.find(zip, '/xl/worksheets/sheet1.xml').content))
    .replace(/<sheetViews>.*?<\/sheetViews>/, '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews>' +
      '<sheetFormatPr defaultRowHeight="15"/><cols><col min="1" max="1" width="18" style="1" customWidth="1"/><col min="2" max="3" width="44" style="1" customWidth="1"/></cols>')
    .replace(/<c r="([A-C])(\d+)"/g, (m, col, row) => `${m} s="${row === '1' ? 2 : 1}"`)
    .replace('<row r="1"', '<row r="1" ht="24" customHeight="1"');
  setPart('/xl/worksheets/sheet1.xml', sheet);
  setPart('/xl/styles.xml', EXPORT_STYLES);
  return XLSX.CFB.write(zip, { fileType: 'zip', type: 'array', compression: true });
}

function downloadXlsx(bytes, filename) {
  const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

const EXPORT_STAFF = 'STAF';
const EXPORT_SKIP = ['12345.dfd@lumut.tvetmara.edu.my', '123456.dfd@lumut.tvetmara.edu.my'];   // akaun ujian

/* Peraturan sama dengan import Semak Email: matrik tanpa nombor = staf (dikenali melalui email) */
function prepareExport(students) {
  const rows = [], bad = [], byMatric = new Map();
  students.forEach(s => {
    const email = String(s.email || '').trim().toLowerCase();
    if (EXPORT_SKIP.includes(email)) return;
    const nama = String(s.nama || '').replace(/\s+/g, ' ').trim();
    // rekod lama mungkin tiada matrik — ambil dari email
    let matric = String(s.matric || '').trim().toUpperCase() || parseStudent(email).matric.toUpperCase();
    if (!/\d/.test(matric)) matric = EXPORT_STAFF;
    const staff = matric === EXPORT_STAFF;
    rows.push([matric, nama, email]);
    if (!staff) byMatric.set(matric, [...(byMatric.get(matric) || []), email]);
    const issues = [];
    if (!staff && !/^[A-Z0-9]{4,20}$/.test(matric)) issues.push('expBadMatric');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) issues.push('expBadEmail');
    if (!nama) issues.push('expNoName');
    else if (!nama.includes(' ')) issues.push('expShortName');
    if (issues.length) bad.push({ matric, email: email || nama, issues });
  });
  const dups = [...byMatric].filter(([, emails]) => emails.length > 1);
  return { rows, bad, dups, staffCount: rows.filter(r => r[0] === EXPORT_STAFF).length };
}

function exportWarnings({ dups, bad }) {
  const list = items => `<ul class="exp-list">${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
  let html = '';
  if (dups.length) html += `<div class="alert alert-warning"><strong>${t('expDupTitle')} (${dups.length})</strong><br>${t('expDupNote')}` +
    list(dups.map(([m, emails]) => `<strong>${esc(m)}</strong>: ${emails.map(esc).join(', ')}`)) + '</div>';
  if (bad.length) html += `<div class="alert alert-warning"><strong>${t('expBadTitle')} (${bad.length})</strong>` +
    list(bad.map(b => `<strong>${esc(b.matric)}</strong> · ${esc(b.email)}: ${b.issues.map(t).join('; ')}`)) + '</div>';
  return html;
}

async function exportStudents(btn) {
  const u = document.getElementById('inAdminUser').value.trim(), p = document.getElementById('inAdminPass').value;
  btn.disabled = true;
  showAlert('exportAlert', t('expLoading'), 'info', true);
  try {
    const [data] = await Promise.all([callApi({ action: 'adminExportStudents', adminUser: u, adminPass: p }), loadXlsx()]);
    if (!data.success) { showAlert('exportAlert', esc(data.error || t('aServerFail')), 'danger', true); return; }
    if (!data.students.length) { showAlert('exportAlert', t('expEmpty'), 'warning'); return; }
    const out = prepareExport(data.students), rows = out.rows;
    if (!rows.length) { showAlert('exportAlert', t('expEmpty'), 'warning'); return; }
    downloadXlsx(buildStudentXlsx(rows), `pelajar-${localToday()}.xlsx`);
    showAlert('exportAlert', t('expDone').replace('{n}', rows.length).replace('{s}', rows.length - out.staffCount).replace('{f}', out.staffCount), 'success', true);
    document.getElementById('exportAlert').insertAdjacentHTML('beforeend', exportWarnings(out));
  } catch (e) { showAlert('exportAlert', t('aServerFail'), 'danger', true); }
  finally { btn.disabled = false; }
}

async function adminResetPassword(email) {
  if(!email){ alert(t('aEnterEmail')); return; }
  if(!confirm(`${t('btnReset')}: ${email}?`)) return;
  const u=document.getElementById('inAdminUser')?.value, p=document.getElementById('inAdminPass')?.value;
  try {
    const data=await callApi({action:'adminReset',adminUser:u,adminPass:p,email});
    if(data.success){ alert(t('resetDone')); document.getElementById('inResetEmail').value=''; }
    else alert(data.error||t('resetFail'));
  } catch(e){ alert(t('aServerFail')); }
}

/* ───────── [INIT] ───────── */
document.addEventListener('DOMContentLoaded',()=>{
  const today=localToday();
  const d=document.getElementById('inDate'); if(d){d.min=today;d.max=maxBookDate();d.value=today;}
  document.getElementById('inEmail')?.addEventListener('keydown',e=>{if(e.key==='Enter')checkEmail();});
  document.getElementById('inPass')?.addEventListener('keydown',e=>{if(e.key==='Enter')doLogin();});
  document.getElementById('inAdminPass')?.addEventListener('keydown',e=>{if(e.key==='Enter')doAdminLogin();});
  applyLang();
  renderSportSelection();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./service-worker.js').catch(() => {});
});