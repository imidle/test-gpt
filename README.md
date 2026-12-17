# Rushline

Game balap arcade 3D satu pemain untuk browser desktop. Seluruh antarmuka menggunakan bahasa Indonesia. Konten, kendaraan, bangunan, karakter dan efek suara dibuat di browser. Game memerlukan WebGL 2, keyboard dan mouse. Aktifkan akselerasi grafis di browser.

## Menjalankan dengan Podman

Ekstrak arsip, kemudian buka terminal di dalam folder `rushline` yang berisi `Containerfile`.

```sh
podman build --tag localhost/rushline:1.0 --file Containerfile .
podman run --detach --name rushline --publish 8080:8080 localhost/rushline:1.0
```

Buka [http://localhost:8080](http://localhost:8080) dari komputer server. Dari perangkat lain, gunakan alamat IP atau nama host server dan port yang sama. Apabila port 8080 di host sudah digunakan, ganti angka pertama pada `--publish`, misalnya `--publish 8090:8080`.

Perintah di atas memublikasikan port pada antarmuka jaringan host. Untuk akses khusus komputer server gunakan `--publish 127.0.0.1:8080:8080`. Image dasar Nginx perlu diunduh saat proses build pertama jika belum tersimpan lokal. Setelah itu tidak ada unduhan aset game, npm, CDN, basis data, atau layanan eksternal yang diperlukan saat bermain.

Hentikan dan jalankan kembali kontainer dengan perintah berikut.

```sh
podman stop rushline
podman start rushline
```

## Webserver yang sudah ada

Salin **isi** direktori `public/` ke document root atau subdirektori webserver. Pertahankan struktur `js/` dan `fonts/`. Sebagai contoh, jika ditempatkan di subdirektori `rushline/`, buka URL yang berakhir dengan `/rushline/`.

Gunakan HTTP atau HTTPS. Membuka `index.html` langsung dari pengelola berkas bisa memblokir modul JavaScript. Server harus menyajikan berkas `.js` sebagai `application/javascript` atau `text/javascript`. Bila layar tidak muncul, periksa dukungan WebGL 2, akselerasi grafis, dan pesan di konsol browser.

## Bermain

Di garasi, pilih arena dengan klik atau ↑ dan ↓. Gunakan ← dan → untuk mengganti mobil. Seret model untuk melihat sisi lain. Tekan Enter atau tombol kuning untuk mulai.

| Mobil | Karakter |
| --- | --- |
| Comet GT 07 | Mobil sport kuning dengan kemampuan seimbang |
| Vortex R 23 | Mobil formula berkecepatan tinggi dengan roda terbuka |
| Rocco X 81 | Mobil reli merah dengan respons kemudi dan akselerasi tinggi |

### Sirkuit

**Valdoria** melewati perkampungan Eropa abad pertengahan, kastel dan perbukitan pada siang hari. **Neon Bay** melewati gedung tinggi, papan neon dan gerbang cahaya pada malam hari.

Kalahkan lima pembalap komputer dalam tiga lap. Lewati panel panah untuk mendapat turbo. Tahan Spasi ketika membelok pada kecepatan cukup tinggi. Lepas setelah percikan berubah biru untuk menambah kecepatan. Kotak tanda tanya memberi satu item acak. Tekan E untuk menggunakannya.

- **Nitro super** mengisi tangki dan mempercepat mobil.
- **Gelombang** memperlambat hingga tiga pesaing terdekat dalam urutan lintasan.
- **Pilot otomatis** mengarahkan mobil selama beberapa detik.

### Porto Vista

Kota pesisir ini merupakan satu area jelajah bebas. Kamu mulai sebagai Rin, karakter perempuan bergaya anime yang dimodelkan secara manual dengan kode dan dianimasikan per sendi. Gerakkan mouse untuk mengubah arah pandang. Saat berjalan, arah WASD mengikuti kamera.

- Dekati mobil yang ditandai titik biru pada peta. Tekan E untuk masuk. Berhenti dan tekan E lagi untuk keluar. Tiga model tersedia di sekitar titik awal. Mobil pilihan berada paling dekat di awal.
- Temukan 12 kristal emas yang tersebar di kota. Kristal bisa dikumpulkan saat berjalan maupun berkendara.
- Cari lingkaran kuning di Express dekat titik awal dan tekan F. Ikuti penanda tujuan untuk mengantar empat paket. Setelah selesai, kembali ke Express bila ingin mengulang.
- Mobil yang bergerak di jalan merupakan lalu lintas kota. Kendaraan yang dapat dipilih adalah mobil yang diparkir. Bangunan berfungsi sebagai latar eksterior.

| Kontrol | Fungsi |
| --- | --- |
| W / S | Gas atau maju / rem lalu mundur |
| A / D | Belok atau berjalan ke samping |
| Mouse | Klik layar lalu gerakkan mouse. Jika penguncian kursor diblokir, tahan klik kiri dan seret |
| Roda mouse / C | Perbesar atau perkecil jarak kamera / kembalikan sudut awal |
| Shift | Nitro saat mengemudi, lari saat berjalan |
| Spasi | Drift saat mengemudi, lompat saat berjalan |
| E | Gunakan item saat balapan, masuk atau keluar mobil di kota |
| F | Ambil paket di Express |
| R | Kembalikan mobil ke lintasan atau kembali ke jalan di kota |
| P / Esc | Jeda atau lanjut. Esc juga dapat digunakan browser untuk melepaskan kursor |
| M | Hidupkan atau matikan efek suara |

Saat berkendara, kamera kembali mengikuti mobil sesaat setelah mouse berhenti digerakkan. Tekan P untuk membuka pilihan mulai ulang dan kembali ke garasi. Pilihan mobil, arena, suara dan rekor total waktu per sirkuit tersimpan di localStorage jika browser mengizinkan. Progres tur kota hanya berlaku untuk sesi berjalan.

## Struktur proyek

- `public/index.html` dan `public/style.css` memuat menu, tata letak, panel dan HUD.
- `public/js/engine.js` berisi renderer WebGL 2, shader, material dan geometri dasar.
- `public/js/models.js` memuat model tiga mobil, karakter Rin, dan item.
- `public/js/places.js` memuat bentuk lintasan, bangunan, jalan, dan lokasi misi.
- `public/js/drive.js` mengatur kemudi, karakter, lawan, lalu lintas dan misi.
- `public/js/cards.js` memuat ilustrasi vektor untuk menu arena.
- `public/js/hud.js` mengatur minimap, informasi permainan dan efek suara.
- `public/js/game.js` mengatur menu, input dan putaran permainan.
- `Containerfile` dan `nginx.conf` menyediakan konfigurasi server statis.

Font Barlow Condensed, DM Sans, DM Mono dan Montserrat disertakan dengan salinan lisensi SIL Open Font License masing-masing dalam `public/fonts/`. Game memakai model dan ilustrasi orisinal serta efek suara sintetis nonmusik.

## Status

Game dan konfigurasi Podman diserahkan tanpa uji jalan sesuai permintaan. Pengujian browser, performa GPU dan deployment dilakukan oleh pengguna.

