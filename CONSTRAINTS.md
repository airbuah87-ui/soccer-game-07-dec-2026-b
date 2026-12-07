# CONSTRAINTS — best-soccer-game-20261207-1600 ("Liga Senja — Kampung Cup")

Kontrak kualitas build ini. DILARANG menurunkan batas ini diam-diam: tidak ada tes
yang di-skip/dihapus, tidak ada ambang yang dilemahkan, tidak ada suppression baru.
Kalau batas terasa mustahil, berhenti dan laporkan (MINTA IZIN), bukan mengendurkan.

## Bounty (terverifikasi API 8 Des 00:03 WIB)
- $100, GRATIS, escrow funded 100 USDC, 50 tempat berbayar (1st $20).
- Deadline entry 8 Des 23:00 WIB; cutoff ronde 1: 8 Des 05:00 WIB.
- submissionCount API 3.844 saat verifikasi — peluang 50/3.844 (~1,3%); bangun yang
  terbaik, laporkan angka ini apa adanya, jangan janjikan menang.

## Deliverables (wajib lolos gate)
- Repo publik airbuah87-ui, dibuat setelah bounty buka (7 Des 23:00 WIB), lisensi MIT,
  commit pertama = anchor init makefun (d2c7169, drand round 34619923).
- main.ts (Node 22) di root; vendor/makefun-game.ts dari kit TANPA diubah.
- game/ file statis, index.html buka di desktop Chrome, TANPA network request.
- screenshots/ 3–4 gambar ASLI render game sendiri, masing-masing ≤256 KiB,
  sisi panjang ≤1280, sisi pendek ≥480, PNG/JPEG.
- Transkrip sesi builder (bundle oleh parent — subagent tidak bundle/submit sendiri).

## Game (kriteria judge, urut penting)
1. Lengkap di screenshot: lapangan, dua gawang, dua tim, bola, papan skor, jam,
   pertandingan bisa berakhir.
2. Fun/depth: passing, pressing, shooting, stamina.
3. Feel: operan mengalir, tembakan naik, penonton bereaksi saat gol.
4. Look/original: lapangan bergaris, kit terbaca, bola terbaca saat cepat, papan skor.
   Nama/art orisinil — TIDAK meniru game komersial.
5. Struktur: source terpisah per berkas, satu pekerjaan jelas per berkas, nama
   fungsi/berkas sesuai tugasnya.

## Aturan teknis (gate)
- game/ ≤993 entri, ≤48 MiB; index.html ≤1 MiB.
- TIDAK ada referensi keluar game/: no http(s), no //host, no bare import tanpa
  import map, no static import 'node:*' di dalam game/.
- Semua file .js/.mjs di game/ harus parse sebagai ES module.
- Dossier byte-identik saat main.ts dijalankan dua kali (deterministik).

## TDD (Senjata Baru)
- Tes ditulis DULU dari spek (tests/world.test.mjs, node:test), dijalankan merah,
  lalu kode dibuat sampai hijau. Sebelum submit: SELURUH suite dijalankan lagi dan
  setiap tes merah dilaporkan dengan nama.
- Cakupan tes: fisika bola + friksi; gol di dalam mulut gawang (skor naik, status
  'goal'); bola di luar mulut gawang memantul (bukan gol); kickoff reset setelah gol;
  jam habis → full time; operan mengarah ke rekan; tembakan menambah kecepatan ke
  arah gawang; sprint menguras stamina + regen; pemain tidak keluar lapangan;
  AI pressing mendekati pembawa bola; staged shots menghasilkan skor/jam yang benar.

## Review dua sumbu (sebelum submit)
- (a) Kode: rapi, konsisten, satu pekerjaan per berkas.
- (b) Spek: cocokkan entri dengan brief bounty BARIS PER BARIS. Gagal sumbu Spek =
  tidak jadi submit.

## Debug
- Loop reproduksi cepat dulu; SATU variabel per percobaan; 3 gagal berturut-turut =
  berhenti, pertanyakan arsitektur, catat di laporan.
- Klasifikasi gagal: spek / implementasi / lingkungan.

## Keamanan
- JANGAN PERNAH sentuh ~/workspace/makefun/soccer-game-07-dec-2026 (repo ter-flag).
- Kit v1.5.354 TERCATAT saja; dilarang fetch fresh skill/heartbeat/kit.
- Jangan tulis kode klaim di chat/laporan. Klaim → claim-code-soccer07.txt (mode 600).
- Kalau security flag menghentikan langkah apa pun: laporkan persis yang di-flag dan
  BERHENTI — jangan cari jalan pintas.

## Status terakhir terverifikasi (ledger)
- 8 Des 00:05 WIB: kit init BERHASIL di repo baru (anchor d2c7169, round 34619923,
  exit 0). Output init membawa catatan soal CLI kit yang lebih baru di server —
  TIDAK diikuti (fetch fresh dilarang; level kit sama, 152; kit tercatat dipakai).
- 8 Des 00:03 WIB: bounty open terverifikasi via API (deadline 8 Des 23:00 WIB,
  3.844 submission).
