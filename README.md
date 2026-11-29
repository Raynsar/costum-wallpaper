# Pegboard Monokrom — wallpaper interaktif

Wallpaper desktop bergaya pegboard gelap untuk setup dual screen:

| Layar | Isi | File |
|---|---|---|
| **Monitor** (layar utama, 1920×1080, scaling 100%) | Wallpaper interaktif via Lively Wallpaper | `wallpaper/` → `dist/pegboard-wallpaper.zip` |
| **Laptop** (layar kedua, 1920×1080, scaling 125%) | Gambar statis, pegboard kosong + anjing pixel | `laptop/wallpaper-laptop.png` |

![Preview monitor](docs/preview-monitor.png)

## Isi wallpaper monitor

1. **Kalender + jadwal**: klik tanggal buat lihat/tambah agenda, tanggal yang ada agendanya diberi titik. Jam agenda dipilih lewat tombol `--:--`: klik jamnya, lalu menitnya (kelipatan 5). Pilih **seharian** kalau agendanya nggak pakai jam.
2. **To-do hari ini**: centang, tambah (Enter), hapus (×), dan klik dua kali buat edit. Tugas yang belum beres otomatis kebawa ke hari berikutnya dengan label `tertunda`.
3. **Progres**: otomatis ngitung dari to-do, plus jumlah sesi fokus pomodoro.
4. **Sticky note**: tinggal ketik, langsung tersimpan.
   - **Tambah catatan:** klik blok **+ catatan** di rak (sebelah bebek).
   - **Pindahin:** drag dari bagian atas catatan (baris "CATATAN 01"). Catatan yang diklik otomatis naik ke paling depan, dan posisinya tersimpan.
   - **Hapus:** klik × di pojok kanan atas. Kalau catatannya ada isi, × berubah jadi "hapus?" dan perlu diklik sekali lagi.
5. **Jam digital**: tanggal, minggu ke-, hari ke-.
6. **Pomodoro**: mulai/jeda, reset, lewati. Klik chip `25/5` buat ganti durasi (25/5 → 50/10 → 15/3).
7. **Terminal**: klik teks status, quote, atau `dev@desk` buat ganti. Enter untuk simpan, Esc untuk batal.
8. **Anjing pixel**: duduk di atas terminal ditemenin bola pixel. Sesekali dia kedip, kibas ekor, atau **main bola**: bola ngegelinding ke kiri, dia lari ngejar, nendang bolanya balik ke kanan, terus lari pulang. Sekali main sekitar 6 detik dan ikut berhenti waktu wallpaper di-pause.
9. **Polaroid**: bingkai foto pribadi di rak, dengan caption yang bisa diklik buat diganti. Cara masukin foto:
   - **Di Lively:** copy foto (dari Explorer atau screenshot), klik area kosong di wallpaper, lalu **Ctrl+V**. Bisa juga lewat Lively: klik kanan wallpaper → **Customise** → *Foto polaroid*. Kalau menu Customise masih abu-abu, restart Lively dulu (klik kanan ikon tray → Exit, lalu buka lagi).
   - **Di browser biasa:** klik bingkai buat pilih file, atau drag & drop fotonya.
   - **Jangan drag foto ke wallpaper di Lively.** File yang di-drop bakal jatuh ke desktop Windows dan bisa kepindah ke folder Desktop.
   - Foto otomatis dikecilin dan dibikin hitam-putih. Kalau mau berwarna, ubah `--photo-filter` jadi `none` di `style.css`.

Semua data disimpan di `localStorage`, jadi tetap ada habis restart, **asal Disk cache di Lively dinyalain** (lihat langkah 5).

**Soal hemat resource:** jam cuma update sekali per detik. Tidak ada animasi yang loop terus, karena anjingnya cuma gerak sekali tiap 5–14 detik. Semua timer dan animasi berhenti total kalau wallpaper ketutup (Lively pause atau halaman hidden).

---

## Panduan pasang

### 1. Install Lively Wallpaper

Download dari Microsoft Store (cari **Lively Wallpaper**) atau dari GitHub `rocksdanister/lively`. Lively gratis dan open source.

### 2. Atur mode per display (penting)

Supaya wallpaper interaktif cuma ada di monitor dan **tidak** ke-span atau ke-duplicate ke laptop:

1. Buka Lively, lalu klik ikon **layar/monitor** di bagian atas jendela Library (pengaturan display). Di beberapa versi letaknya di **Settings (⚙) → Wallpaper**.
2. Di **Wallpaper arrangement / layout**, pilih **Per Display**. Jangan pilih *Span* atau *Duplicate*.
3. Klik **Identify** (atau lihat nomornya di **Windows Settings → System → Display → Identify**) buat mastiin mana yang monitor dan mana yang laptop.

### 3. Import wallpaper interaktif

1. Pastikan file `dist/pegboard-wallpaper.zip` ada. Kalau belum ada atau lo habis ngedit file di `wallpaper/`, bikin ulang pakai:
   ```powershell
   Compress-Archive -Path wallpaper\* -DestinationPath dist\pegboard-wallpaper.zip -Force
   ```
2. Di Lively, klik **+ (Add wallpaper)**, lalu pilih `pegboard-wallpaper.zip` (bisa juga drag-and-drop zip-nya ke jendela Lively).
3. Wallpaper **Pegboard Monokrom** bakal muncul di Library.
4. Pilih display **monitor** di pemilih display (langkah 2), lalu klik wallpaper-nya, atau klik kanan → **Set as wallpaper**.

### 4. Nyalain interaksi (biar bisa diklik dan diketik)

**Settings → Wallpaper → Wallpaper input**. Pilihannya ada tiga (dites di Lively 2.6, versi Store):

| Pilihan | Klik widget | Ngetik (to-do, jadwal, sticky, terminal) | Ikon desktop |
|---|---|---|---|
| Mouse | ✅ | ❌ | tetap kelihatan |
| **Keyboard** | ✅ | ✅ | **disembunyiin Lively** |

Di mode **Keyboard**, Lively kadang ngirim tiap tombol dua kali ("a" jadi "aa"). Wallpaper ini udah nyaring duplikat yang datang dalam selang kurang dari 30 ms, jadi ketikan tetap normal. Tahan tombol (auto-repeat) dan nekan tombol yang sama dua kali beneran tetap jalan biasa.

Mode **Keyboard** udah termasuk mouse. Konsekuensinya, Lively otomatis nyembunyiin ikon desktop biar nggak kepilih nggak sengaja (Lively nampilin keterangan ini di halaman setting). Kalau ikon desktop lebih penting buat lo, pakai mode **Mouse**. Wallpaper tetap bisa diklik, cuma nggak bisa diketik.

> Wallpaper cuma bisa diklik waktu desktop kelihatan, misalnya habis tekan **Win + D** atau semua jendela di-minimize. Klik pertama kadang cuma ngefokusin desktop, jadi klik sekali lagi kalau tombolnya belum bereaksi.

> Lively juga nggak nerusin **scroll wheel** ke wallpaper, dan pemilih bawaan browser (jam, file) nggak bisa kebuka. Karena itu list to-do, jadwal, dan sticky note pakai **scrollbar buatan**: klik relnya buat loncat satu halaman, atau drag thumb-nya. Kolom jam juga pakai pemilih buatan sendiri.

### 5. Nyalain Disk cache (wajib, biar data nggak hilang)

Buka **Settings → Wallpaper → Web browser → Disk cache**, lalu set ke **On**.

Kalau ini **Off** (bawaan Lively), WebView2 bikin profil baru di folder Temp setiap kali wallpaper dimuat. Akibatnya to-do, jadwal, catatan, dan foto **hilang tiap Lively restart atau PC reboot**. Ini udah dicek langsung: dengan **On**, data tetap ada walaupun wallpaper dimuat ulang.

### 6. Atur jeda otomatis (hemat resource)

Masuk ke **Settings → Performance**:
- **Other application fullscreen / maximized** → **Pause**
- **Display pause rule** → **Per display**, supaya app yang di-maximize di laptop nggak ikut nge-pause wallpaper di monitor
- **On battery** → **Pause** (opsional)

Wallpaper ini otomatis berhenti pas di-pause Lively, jadi waktu itu nggak ada timer atau animasi yang jalan.

### 7. Pasang PNG statis di laptop

Cara paling ringan pakai Windows langsung, karena Lively nggak perlu jalan di layar ini:

1. **Settings → Personalization → Background**.
2. **Personalize your background** → **Picture** → **Browse photos**, lalu pilih `laptop/wallpaper-laptop.png`.
3. Di **Recent images**, klik kanan gambarnya → **Set for monitor N**, dengan N = nomor laptop dari langkah *Identify*.
4. **Choose a fit** → **Fill**.

Scaling 125% di laptop nggak ngaruh ke wallpaper. Windows menggambar wallpaper pakai piksel asli layar, jadi PNG 1920×1080 tetap pas 1:1. Karena Lively diatur *Per Display* dan cuma dipasang di monitor, layar laptop tetap nampilin wallpaper Windows ini.

---

## Hiasan

Semua hiasan dibikin statis (nggak ada animasi yang muter terus) dan nggak bisa diklik, jadi nggak nutupin widget:
- Lampu gantung di paling atas, lubang pegboard 3D, cahaya lembut dari atas, dan pojok layar yang agak gelap.
- Kartu dengan bayangan berlapis dan highlight tipis di tepi atas.
- Rak 3D. Tanaman, mug, keycap, layar kode, dan bebek punya isi warna, highlight, dan bayangan.
- Strip kiri: headphone, gulungan kabel, dan pot gantung. Area ini aman karena ikon desktop disembunyiin Lively di mode Keyboard. Kalau balik ke mode Mouse, hiasan ini bakal ketiban ikon.
- Lanyard di sela kanan, tiket yang nyelip di belakang kalender, selotip, binder clip, klip kertas, dan ujung sticky note yang ngelengkung.
- Pot sukulen di pojok terminal, bendera "DEEP WORK" di antara to-do dan progres, penggaris yang digantung di sela kolom, dan stiker `{ }`, `git`, `ctrl+s` di terminal.
- **Pomodoro versi gadget timer:** bezel dengan sekrup, layar LCD yang tenggelam ke dalam, LED yang nyala waktu timer jalan, dan tombol gaya keycap.

Warna kedalamannya ada di `:root` (`--surface-hi`, `--surface-lo`, `--light`, `--vignette`, `--glow`).

> **Hati-hati di Lively:** "Set as Wallpaper" masang wallpaper di display yang **lagi dipilih**, dan pilihan itu bisa pindah ke laptop tanpa kerasa. Kalau wallpaper malah muncul di laptop, buka **Control Panel** (ikon layar di Lively), pilih layar laptop, klik **Close Wallpapers**, lalu pilih layar monitor (yang ada ikon rumah) dan pasang ulang.

## Kustomisasi

- **Warna**: semua ada di blok `:root` di `wallpaper/style.css` (`--bg`, `--surface`, `--border`, `--text`, `--muted`, `--accent`, dst.).
- **Posisi widget**: lihat bagian *posisi widget* di `style.css`. Ukurannya dalam px untuk kanvas 1920×1080. Di resolusi lain, seluruh kanvas di-scale otomatis.
- **Hiasan rak dan snippet kode**: SVG langsung di `wallpaper/index.html`, bagian *rak hiasan*.
- **Anjing pixel**: peta piksel di `wallpaper/dog.js`.
- **Lihat contoh data**: buka `wallpaper/index.html?demo` di browser. Mode ini nggak nyimpen apa-apa.
- **Bikin ulang PNG laptop** setelah ngedit `laptop/laptop-wallpaper.html`:
  ```powershell
  & "C:\Program Files\Google\Chrome\Application\chrome.exe" --headless=new --hide-scrollbars --window-size=1920,1080 --screenshot="$PWD\laptop\wallpaper-laptop.png" "file:///$($PWD -replace '\\','/')/laptop/laptop-wallpaper.html"
  ```

> Lively nyimpen salinan wallpaper sendiri, jadi perubahan di folder `wallpaper/` nggak otomatis kebawa. Cara update **tanpa kehilangan data**: di Library, klik kanan **Pegboard Monokrom** → **Open file location**, salin file yang lo ubah ke folder itu, lalu klik kanan lagi → **Set as Wallpaper** buat muat ulang. Kalau import zip baru, Lively bikin entri baru dengan folder baru, dan datanya bisa nggak kebawa (backup dulu).

## Backup data

Di pojok bawah terminal ada tombol **export** dan **import**:

- **export** buka panel berisi semua data dalam bentuk teks JSON. Klik **salin**, lalu simpan di Notepad atau tempat lain.
- **import** buka panel kosong. Tempel teks backup, lalu klik **terapkan**.

Download file `.json` nggak jalan di dalam Lively (udah dites), makanya backup-nya lewat salin-tempel. Tombol **unduh .json** dan **dari file** cuma jalan kalau `index.html` dibuka di browser biasa.

**Backup dulu sebelum hapus atau import ulang wallpaper di Lively.**

## Struktur data (buat sinkron Google Calendar nanti)

Data disimpan di key `pegboard-wallpaper`. Bentuk tiap jadwal sengaja dibuat mirip event Google Calendar:

```js
{ id, title, date: 'YYYY-MM-DD', start: 'HH:MM' | null, end, allDay,
  source: 'local' | 'google', externalId, updatedAt }
```

Semua akses jadwal lewat objek `Events` di `app.js` (`forDate`, `add`, `upsert`, `remove`). Sinkron nanti tinggal nambah adapter yang manggil `Events.upsert({ ..., source: 'google', externalId })`, tanpa perlu ngubah UI.

## Struktur folder

```
wallpaper/      ← isi wallpaper Lively (index.html, style.css, app.js, dog.js, LivelyInfo.json)
laptop/         ← sumber + hasil PNG statis laptop
docs/           ← gambar preview
dist/           ← zip hasil build (tidak di-commit)
```
