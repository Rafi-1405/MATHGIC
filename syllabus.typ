// =============================================================================
// Silabus Kurikulum Matematika: Trigonometri SMA (Kelas X, XI, dan XII)
// Format: ASD-STE100 dalam Bahasa Indonesia untuk tinjauan guru Matematika
// =============================================================================

// --- CONFIG: Tampilan dan Tipografi ---
#let CONFIG = (
  // Palet warna akademik formal
  navy: rgb("#1B365D"),
  blue: rgb("#2B5B84"),
  slate-dark: rgb("#1E293B"),
  slate-muted: rgb("#475569"),
  border: rgb("#CBD5E1"),
  surface: rgb("#F8FAFC"),
  surface-blue: rgb("#EFF6FF"),
  teal: rgb("#0F766E"),
  surface-teal: rgb("#F0FDFA"),
  amber: rgb("#92400E"),
  amber-border: rgb("#D97706"),
  surface-amber: rgb("#FFFBEB"),
  // Tipografi
  body-font: ("Cambria", "Georgia", "New Computer Modern"),
  heading-font: ("Segoe UI", "Calibri", "Arial"),
  math-font: ("Cambria Math", "New Computer Modern Math"),
  mono-font: ("Consolas", "DejaVu Sans Mono"),
  body-size: 10pt,
  // Margin halaman A4
  margin-x: 2.0cm,
  margin-top: 2.1cm,
  margin-bottom: 2.0cm,
)

// --- Pengaturan Halaman dan Dokumen ---
#set document(
  title: "Silabus Kurikulum Matematika: Trigonometri SMA",
  author: "Kurikulum Trigonometri SMA (Kelas X, XI, dan XII)",
)

#set page(
  paper: "a4",
  margin: (
    left: CONFIG.margin-x,
    right: CONFIG.margin-x,
    top: CONFIG.margin-top,
    bottom: CONFIG.margin-bottom,
  ),
  header: context {
    if counter(page).get().first() > 1 [
      #set text(font: CONFIG.heading-font, size: 8pt, fill: CONFIG.slate-muted)
      Silabus Kurikulum Matematika: Trigonometri SMA
      #h(1fr)
      Kelas X, XI, dan XII
      #v(-4pt)
      #line(length: 100%, stroke: 0.5pt + CONFIG.border)
    ]
  },
  footer: context {
    set text(font: CONFIG.heading-font, size: 8.5pt, fill: CONFIG.slate-muted)
    line(length: 100%, stroke: 0.5pt + CONFIG.border)
    v(-4pt)
    [Dokumen Tinjauan Guru Matematika SMA]
    h(1fr)
    [Halaman #counter(page).display("1") dari #counter(page).final().first()]
  },
)

#set text(
  font: CONFIG.body-font,
  size: CONFIG.body-size,
  fill: CONFIG.slate-dark,
  lang: "id",
)

#set par(
  leading: 0.65em,
  spacing: 0.7em,
  justify: false,
)

#show math.equation: set text(font: CONFIG.math-font, size: 10.3pt)
#show math.equation.where(block: true): set block(above: 0.75em, below: 0.75em)

#show raw.where(block: false): it => box(
  fill: rgb("#F1F5F9"),
  inset: (x: 3.5pt, y: 1.5pt),
  outset: (y: 1pt),
  radius: 2.5pt,
  text(font: CONFIG.mono-font, size: 8.6pt, fill: CONFIG.navy, it),
)

// --- Hierarki Judul ---
#show heading.where(level: 1): it => {
  block(
    above: 1.35em,
    below: 0.65em,
    sticky: true,
    width: 100%,
    {
      set text(font: CONFIG.heading-font, size: 13.5pt, weight: "bold", fill: CONFIG.navy)
      it.body
      v(-5pt)
      line(length: 100%, stroke: 1.4pt + CONFIG.navy)
    },
  )
}

#show heading.where(level: 2): it => {
  block(
    above: 1.15em,
    below: 0.5em,
    sticky: true,
    text(font: CONFIG.heading-font, size: 11pt, weight: "bold", fill: CONFIG.blue, it.body),
  )
}

#set list(indent: 0.6em, body-indent: 0.45em, spacing: 0.48em)
#set enum(indent: 0.3em, body-indent: 0.5em, spacing: 0.6em)

// --- Komponen Bantu ---
#let section-badge(label, accent, bg) = {
  block(
    above: 0.95em,
    below: 0.55em,
    sticky: true,
    fill: bg,
    stroke: (left: 3pt + accent, rest: 0.5pt + accent.lighten(65%)),
    inset: (x: 9pt, y: 5pt),
    radius: (right: 3pt),
    width: 100%,
    text(font: CONFIG.heading-font, size: 10pt, weight: "bold", fill: accent, label),
  )
}

#let taught-banner(subtitle: none) = section-badge(
  if subtitle == none [Yang Diajarkan] else [Yang Diajarkan (#subtitle)],
  CONFIG.blue,
  CONFIG.surface-blue,
)

#let tested-banner(subtitle: none) = section-badge(
  if subtitle == none [Yang Diuji] else [Yang Diuji (#subtitle)],
  CONFIG.teal,
  CONFIG.surface-teal,
)

#let formula-box(body) = {
  block(
    above: 0.5em,
    below: 0.6em,
    breakable: false,
    width: 100%,
    fill: CONFIG.surface,
    stroke: (left: 2.5pt + CONFIG.blue, rest: 0.5pt + CONFIG.border),
    inset: (x: 11pt, y: 7.5pt),
    radius: 3pt,
    body,
  )
}

#let note-box(title, body) = {
  block(
    above: 0.65em,
    below: 0.75em,
    breakable: false,
    width: 100%,
    fill: CONFIG.surface-amber,
    stroke: (left: 3pt + CONFIG.amber-border, rest: 0.5pt + rgb("#FDE68A")),
    inset: (x: 11pt, y: 8pt),
    radius: 3pt,
    {
      text(font: CONFIG.heading-font, size: 9.8pt, weight: "bold", fill: CONFIG.amber, title)
      v(3pt)
      body
    },
  )
}

#let level-tag(name) = {
  let (fg, bg) = if name == "Tingkat Dasar" {
    (rgb("#1D4ED8"), rgb("#DBEAFE"))
  } else if name == "Tingkat Menengah" {
    (rgb("#B45309"), rgb("#FEF3C7"))
  } else if name == "Tingkat Lanjut" {
    (rgb("#991B1B"), rgb("#FEE2E2"))
  } else {
    (CONFIG.teal, CONFIG.surface-teal)
  }
  box(
    fill: bg,
    inset: (x: 4.5pt, y: 1.5pt),
    outset: (y: 1pt),
    radius: 2.5pt,
    text(font: CONFIG.heading-font, size: 8.3pt, weight: "semibold", fill: fg, name),
  )
}

#let styled-table(columns: auto, headers: (), rows: ()) = {
  set text(size: 9.2pt)
  table(
    columns: columns,
    inset: (x: 7pt, y: 6pt),
    stroke: 0.5pt + CONFIG.border,
    fill: (_, y) => if y == 0 { CONFIG.navy } else if calc.odd(y) { white } else { CONFIG.surface },
    align: left + top,
    table.header(
      ..headers.map(h => text(font: CONFIG.heading-font, size: 9pt, weight: "bold", fill: white, h))
    ),
    ..rows.flatten(),
  )
}

// =============================================================================
// HEADER DOKUMEN
// =============================================================================
#block(
  width: 100%,
  fill: CONFIG.navy,
  inset: (x: 16pt, y: 14pt),
  radius: 4pt,
  {
    text(font: CONFIG.heading-font, size: 8.5pt, weight: "semibold", tracking: 0.8pt, fill: rgb("#BFDBFE"))[
      DOKUMEN KURIKULUM DAN EVALUASI | TINJAUAN GURU MATEMATIKA
    ]
    v(3pt)
    text(font: CONFIG.heading-font, size: 17.5pt, weight: "bold", fill: white)[
      Silabus Kurikulum Matematika: Trigonometri SMA
    ]
    v(4pt)
    text(font: CONFIG.body-font, size: 9.8pt, fill: rgb("#E2E8F0"))[
      Cakupan materi ajar, kompetensi evaluasi, ketentuan penilaian, dan analisis celah kurikulum untuk Kelas X, XI, dan XII.
    ]
  },
)

#v(4pt)

Silabus ini memuat ruang lingkup materi (*Yang Diajarkan*) dan kompetensi evaluasi (*Yang Diuji*) untuk topik Trigonometri SMA (Kelas X, XI, dan XII). Dokumen ini memakai kalimat singkat, aktif, dan konsisten agar guru Matematika dapat meninjau isi dengan cepat.

// =============================================================================
// RINGKASAN CAKUPAN MATERI PER JENJANG
// =============================================================================
= Ringkasan Cakupan Materi per Jenjang

#styled-table(
  columns: (18%, 40%, 42%),
  headers: ([Jenjang], [Ruang Lingkup Topik], [Pokok Evaluasi]),
  rows: (
    (
      [*Kelas X*],
      [Enam rasio trigonometri, Teorema Pythagoras, sudut elevasi, serta konversi derajat dan radian.],
      [Identifikasi rasio, perhitungan sisi dan rasio segitiga, tinggi menara, serta konversi dua arah derajat dan radian.],
    ),
    (
      [*Kelas XI*],
      [Lingkaran satuan empat kuadran, akar persamaan sinus dan cosinus, serta rumus jumlah dan ekspansi sinus.],
      [Himpunan penyelesaian pada $[0°, 360°]$, persamaan linear trigonometri, serta nilai $sin A + sin B$ dan $sin(A + B)$.],
    ),
    (
      [*Kelas XII*],
      [Aturan Sinus, Aturan Cosinus (SAS dan SSS), pemilihan aturan segitiga, serta geometri ruang.],
      [Perhitungan panjang sisi, perhitungan sudut, pemilihan aturan segitiga, kemiringan tangga, serta sudut pada kubus.],
    ),
    (
      [*Lintas Kelas X sampai XII*],
      [Sintesis konsep dan penyelesaian soal banyak langkah secara terpadu.],
      [Soal campuran seluruh topik Kelas X sampai XII dengan data pengecoh dan penghilangan beberapa data awal.],
    ),
  ),
)

// =============================================================================
// MATERI KELAS X
// =============================================================================
= Materi Kelas X

#taught-banner()

+ *Perubahan panjang sisi terhadap sudut lancip pada segitiga siku-siku*
  - Siswa mengamati perubahan panjang *sisi depan* ($10 sin theta$) dan *sisi samping* ($10 cos theta$) pada sisi miring $= 10$.
  - Siswa mengamati perubahan nilai $sin theta$, $cos theta$, dan $tan theta$ saat sudut $theta$ berubah dari $5°$ sampai $90°$.
  - Siswa menyimpulkan bahwa saat $theta = 30°$ dan sisi miring $= 10$, panjang sisi depan bernilai $5$.

+ *Definisi enam rasio trigonometri dan batas nilainya*
  - Siswa mempelajari tiga rasio utama dan tiga rasio kebalikan pada segitiga siku-siku:
    #formula-box[
      #grid(
        columns: (1fr, 1fr, 1fr),
        gutter: 10pt,
        align: center,
        [$ sin theta = "depan" / "miring" $],
        [$ cos theta = "samping" / "miring" $],
        [$ tan theta = "depan" / "samping" $],
        [$ csc theta = "miring" / "depan" $],
        [$ sec theta = "miring" / "samping" $],
        [$ cot theta = "samping" / "depan" $],
      )
    ]
  - Siswa menghitung nilai rasio pada segitiga siku-siku $3, 4, 5$ (sisi miring $5$, sisi depan $3$, sisi samping $4$), yaitu $tan theta = display(3/4)$.
  - Siswa mempelajari batas nilai fungsi sinus dan cosinus:
    $ -1 <= sin theta, cos theta <= 1 $

+ *Teorema Pythagoras*
  - Siswa mempelajari hubungan panjang sisi siku-siku $a, b$ dan sisi miring $c$:
    $ a^2 + b^2 = c^2 $
  - Siswa menghitung sisi miring $c = 10$ jika dua sisi siku-sikunya bernilai $6$ dan $8$.

+ *Aplikasi sudut elevasi untuk mengukur ketinggian*
  - Siswa menghitung tinggi benda tegak dengan rumus berikut:
    $ "Tinggi" = "jarak datar" times tan("sudut elevasi") $
  - Jika pengamat memiliki tinggi mata di atas tanah, siswa menjumlahkan tinggi mata pengamat ke hasil akhir.

+ *Konversi satuan sudut antara derajat dan radian*
  - Siswa mempelajari kesetaraan dasar sudut pada lingkaran dan faktor konversinya:
    #formula-box[
      $ 180° = pi " rad" quad arrow.r.double quad "derajat" -> "radian" : times pi / 180, quad "radian" -> "derajat" : times 180 / pi $
    ]
  - Siswa menyimpulkan nilai sudut standar, yaitu $90° = display(pi / 2) " rad"$ dan $display(pi / 3) " rad" = 60°$.

#tested-banner()

+ *Identifikasi dan perhitungan enam rasio trigonometri* _(menguji materi ajar 1 dan 2)_
  - #level-tag("Tingkat Dasar") Siswa memilih fungsi yang tepat ($sin, cos, tan, csc, sec, cot$) berdasarkan sisi pada tripel Pythagoras $(3, 4, 5)$, $(5, 12, 13)$, $(8, 15, 17)$, atau $(7, 24, 25)$.
  - #level-tag("Tingkat Menengah") Siswa menghitung nilai satu dari enam rasio trigonometri hingga $2$ angka di belakang koma dari segitiga dengan tiga sisi diketahui.
  - #level-tag("Tingkat Lanjut") Soal menyembunyikan panjang sisi samping. Sebelum menghitung rasio, siswa menghitung sisi samping dengan rumus $b = sqrt(c^2 - a^2)$. Soal paling sulit menyertakan data luas segitiga sebagai data pengecoh.

+ *Perhitungan panjang sisi dan keliling segitiga siku-siku* _(menguji materi ajar 3)_
  - #level-tag("Tingkat Dasar") Siswa menghitung panjang sisi miring $c$ bilangan bulat dari tripel Pythagoras.
  - #level-tag("Tingkat Menengah") Siswa menghitung sisi samping $b = sqrt(c^2 - a^2)$ hingga $2$ angka di belakang koma untuk segitiga non-tripel ($a in [3, 8]$, $c in [a + 2, 13]$).
  - #level-tag("Tingkat Lanjut") Siswa menghitung sisi miring pada segitiga kelipatan tripel (faktor skala $2$ atau $3$). Lalu, siswa menghitung keliling $a + b + c$ dan mengabaikan data luas pengecoh.

+ *Soal cerita sudut elevasi untuk tinggi menara* _(menguji materi ajar 4)_
  - #level-tag("Tingkat Dasar") Siswa menghitung tinggi menara $h = d dot tan alpha$ untuk jarak datar $d in {10, 20, 30, 40} " m"$ dan sudut istimewa ($30°$, $45°$, atau $60°$).
  - #level-tag("Tingkat Menengah") Siswa menghitung tinggi menara untuk sudut acak $alpha in [20°, 55°]$ dan membulatkan hasil hingga $2$ angka di belakang koma.
  - #level-tag("Tingkat Lanjut") Soal menyertakan tinggi mata pengamat ($1","5 " m"$ sampai $1","8 " m"$). Siswa menghitung $h = d tan alpha + e$. Soal paling sulit menyertakan data pohon setinggi $12 " m"$ sebagai data pengecoh.

+ *Konversi dua arah antara radian dan derajat* _(menguji materi ajar 5)_
  - Siswa mengubah sudut dari himpunan pecahan $pi$ standar berikut menjadi satuan derajat:
    $ lr({ pi/6, pi/4, pi/3, pi/2, (2 pi)/3, (3 pi)/4, (5 pi)/6, (3 pi)/2, (5 pi)/4, (7 pi)/6, (4 pi)/3 }) $
  - Sebaliknya, siswa mengubah sudut derajat tersebut menjadi satuan radian (kelipatan $pi$, koefisien pecahan, atau desimal).

// =============================================================================
// MATERI KELAS XI
// =============================================================================
#pagebreak(weak: true)
= Materi Kelas XI

#taught-banner()

+ *Lingkaran satuan dan tanda fungsi di empat kuadran*
  - Siswa mempelajari koordinat titik pada lingkaran berjari-jari $1$. Sumbu mendatar ($x$) menyatakan $cos theta$, sedangkan sumbu tegak ($y$) menyatakan $sin theta$.
  - Siswa mempelajari identitas Pythagoras pada lingkaran satuan:
    $ sin^2 theta + cos^2 theta = 1 $
  - Siswa mempelajari tanda positif dan negatif fungsi pada setiap kuadran:
    #v(2pt)
    #styled-table(
      columns: (18%, 24%, 28%, 30%),
      headers: ([Kuadran], [Rentang Sudut], [Fungsi Positif ($+$)], [Fungsi Negatif ($-$)]),
      rows: (
        ([*Kuadran I*], [$0°$ sampai $90°$], [Semua ($sin, cos, tan$)], [Tidak ada]),
        ([*Kuadran II*], [$90°$ sampai $180°$], [Hanya $sin$], [$cos$ dan $tan$]),
        ([*Kuadran III*], [$180°$ sampai $270°$], [Hanya $tan$], [$sin$ dan $cos$]),
        ([*Kuadran IV*], [$270°$ sampai $360°$], [Hanya $cos$], [$sin$ dan $tan$]),
      ),
    )
  - Siswa menentukan nilai sudut acuan ($30°, 45°, 60°$) dan tanda kuadran. Contohnya, $sin(30°) = display(1/2)$ dan $cos(120°) = -display(1/2)$.

+ *Menentukan seluruh akar persamaan sinus dan cosinus pada interval $[0°, 360°]$*
  - *Untuk persamaan $sin x = k$*: siswa mencari sudut acuan $alpha$, lalu menghitung $x = alpha$ dan $x = 180° - alpha$. Siswa juga memeriksa periode $+ 360° dot n$ agar seluruh akar di $[0°, 360°]$ tercakup.
    - _Contoh_: selain $30°$, akar lain dari $sin x = display(1/2)$ pada $[0°, 360°]$ adalah $150°$.
  - *Untuk persamaan $cos x = k$*: siswa mencari sudut acuan $alpha$, lalu menghitung $x = alpha$ dan $x = 360° - alpha$.
    - _Contoh_: selain $60°$, akar lain dari $cos x = display(1/2)$ pada $[0°, 360°]$ adalah $300°$.

+ *Rumus jumlah dan ekspansi dua sudut pada fungsi sinus*
  - Siswa mempelajari rumus ekspansi sudut dan rumus penjumlahan dua sinus:
    #formula-box[
      $ sin(A plus.minus B) &= sin A cos B plus.minus cos A sin B \
        sin A + sin B &= 2 sin((A + B) / 2) cos((A - B) / 2) $
    ]
  - Siswa membedakan bentuk $sin(A + B)$ dari bentuk $sin A + sin B$.

#tested-banner()

+ *Menentukan himpunan penyelesaian persamaan trigonometri pada $[0°, 360°]$* _(menguji materi ajar 1 dan 2)_
  - #level-tag("Tingkat Dasar") Siswa mencari seluruh sudut $x in [0°, 360°]$ yang memenuhi $sin x = k$ atau $cos x = k$ untuk nilai istimewa:
    $ k in lr({ 0, plus.minus 1/2, plus.minus sqrt(2)/2, plus.minus sqrt(3)/2, plus.minus 1 }) $
  - #level-tag("Tingkat Lanjut") Siswa menyelesaikan persamaan linear $a sin x + b = c$ atau $a cos x + b = c$ dengan $a in {2, 3}$ dan $b in [-2, 2]$. Sebelum mencari akar sudut, siswa menyederhanakan persamaan ke bentuk $sin x = k$ atau $cos x = k$ dengan $k in lr({0, plus.minus display(1/2), plus.minus 1})$.

+ *Menghitung nilai penjumlahan sinus dan sudut majemuk* _(menguji materi ajar 3)_
  - #level-tag("Tingkat Dasar") Siswa menghitung $sin A + sin B$ atau $sin(A + B)$ hingga $2$ angka di belakang koma. Soal memakai sudut istimewa atau pasangan berjumlah istimewa ($75°$ dan $15°$, $105°$ dan $45°$, atau $45°$ dan $30°$).
  - #level-tag("Tingkat Menengah") Siswa menghitung ekspresi yang sama untuk sudut acak $A in [20°, 80°]$ dan $B in [10°, 60°]$.
  - #level-tag("Tingkat Lanjut") Soal menambahkan pengali konstanta $f in {2, 3, 4}$, yaitu $f dot (sin A + sin B)$ atau $f dot sin(A + B)$.

// =============================================================================
// MATERI KELAS XII
// =============================================================================
= Materi Kelas XII

#taught-banner()

+ *Aturan Sinus pada segitiga sembarang*
  - Siswa mempelajari perbandingan panjang sisi terhadap sinus sudut di hadapannya:
    #formula-box[
      $ a / (sin A) = b / (sin B) = c / (sin C) $
    ]
  - Jika soal memuat minimal satu pasangan sisi dan sudut yang berhadapan, siswa memakai Aturan Sinus (contoh: sudut $A$, sudut $B$, dan sisi $a$).

+ *Aturan Cosinus pada segitiga sembarang*
  - Siswa mempelajari rumus untuk mencari sisi (kasus SAS) dan mencari sudut (kasus SSS):
    #formula-box[
      $ "Kasus SAS (dua sisi dan sudut apit):" & quad a^2 = b^2 + c^2 - 2 b c cos A \
        "Kasus SSS (ketiga sisi diketahui):" & quad cos A = (b^2 + c^2 - a^2) / (2 b c) $
    ]
  - Sebelum mengurangi dari $b^2 + c^2$, siswa menghitung hasil kali $2 b c cos A$ terlebih dahulu.
  - Siswa mengamati bahwa saat $A = 90°$, Aturan Cosinus menjadi Teorema Pythagoras $a^2 = b^2 + c^2$.

+ *Strategi memilih antara Aturan Sinus dan Aturan Cosinus*
  - Sebelum menghitung, siswa memeriksa jenis data pada soal (pasangan sisi dan sudut, apitan dua sisi, atau tiga sisi) untuk memilih aturan yang tepat.

+ *Proyeksi jarak tegak lurus dan sudut pada bangun ruang*
  - Siswa memproyeksikan garis miring ke bidang datar untuk membentuk segitiga siku-siku.
  - Siswa memodelkan tangga sepanjang $L$ dengan sudut $theta$ terhadap lantai. Siswa menghitung tinggi tegak lurus ujung tangga ke lantai dengan rumus $h = L dot sin theta$.
  - _Contoh_: tangga sepanjang $10 " m"$ dengan sudut $30°$ memiliki tinggi tegak lurus $5 " m"$.

#tested-banner()

+ *Menghitung panjang sisi segitiga menggunakan Aturan Sinus* _(menguji materi ajar 1)_
  - #level-tag("Tingkat Dasar") Soal memberi sisi $a$, sudut $A in {30°, 45°, 60°}$, dan sudut $B in {30°, 45°, 60°, 90°}$. Siswa menghitung sisi $b$ hingga $2$ angka di belakang koma.
  - #level-tag("Tingkat Menengah") Soal memberi sudut acak $A in [30°, 70°]$ dan $B in [30°, 80°]$.
  - #level-tag("Tingkat Lanjut") Soal menyembunyikan sudut $B$ dan memberi sudut $C$. Sebelum memakai Aturan Sinus, siswa menghitung $B = 180° - A - C$. Soal paling sulit menambahkan sisi $c$ sebagai data pengecoh.

+ *Menghitung panjang sisi atau besar sudut menggunakan Aturan Cosinus* _(menguji materi ajar 2)_
  - #level-tag("Ragam Mencari Sisi (SAS)") Soal memberi sisi $b, c in [4, 12]$ dan sudut apit $A$ ($60°, 90°, 120°$ pada tingkat dasar; acak $30°$ sampai $130°$ pada tingkat lanjut). Siswa menghitung panjang $a$ hingga $2$ angka di belakang koma.
  - #level-tag("Ragam Mencari Sudut (SSS)") Soal memberi tiga sisi valid $a, b, c in [5, 12]$. Siswa menghitung besar sudut $A$ dalam derajat menggunakan rumus berikut:
    $ A = arccos((b^2 + c^2 - a^2) / (2 b c)) $

+ *Menentukan aturan segitiga yang tepat tanpa menghitung nilai akhir* _(menguji materi ajar 3)_
  - Siswa memilih Aturan Sinus atau Aturan Cosinus untuk empat kasus berikut:
    #v(2pt)
    #styled-table(
      columns: (55%, 22%, 23%),
      headers: ([Data pada Soal], [Unsur Target], [Aturan yang Tepat]),
      rows: (
        ([Sudut $A$, sudut $B$, dan sisi $a$], [Sisi $b$], [*Aturan Sinus*]),
        ([Sudut $A$, sudut $C$, dan sisi $c$], [Sisi $a$], [*Aturan Sinus*]),
        ([Sisi $a$, sisi $b$, dan sudut apit $C$], [Sisi $c$], [*Aturan Cosinus*]),
        ([Ketiga sisi $a, b, c$], [Sudut $A$], [*Aturan Cosinus*]),
      ),
    )

+ *Soal trigonometri bangun ruang dan jarak tegak lurus* _(menguji materi ajar 4)_
  - #level-tag("Ragam Kemiringan Tangga") Tangga sepanjang $L in [4, 12] " m"$ membentuk sudut $alpha in [25°, 65°]$ terhadap lantai. Siswa menghitung tinggi tegak lurus ujung tangga ke lantai dengan $h = L sin alpha$.
  - #level-tag("Ragam Kubus Ruang") Kubus $A B C D . E F G H$ memiliki rusuk $s in [4, 12] " cm"$. Siswa menghitung besar sudut antara diagonal ruang $A G$ dan bidang alas $A B C D$ dalam derajat:
    $ theta = arctan(1 / sqrt(2)) approx 35","26° $

// =============================================================================
// MATERI EVALUASI CAMPURAN
// =============================================================================
= Materi Evaluasi Campuran (Lintas Kelas X sampai XII)

#taught-banner()

+ *Strategi penyelesaian terpadu langkah demi langkah*
  - Siswa mengulang seluruh rumus inti Kelas X, XI, dan XII tanpa teori baru.
  - Siswa melatih urutan kerja pada soal campuran:
    + Pilih aturan yang sesuai dengan data soal.
    + Hitung unsur perantara, seperti sisi hilang atau sudut pelurus $180° - A - C$.
    + Periksa seluruh akar yang memenuhi batas interval.

+ *Analisis pola kesalahan hitung dan kesalahan konsep*
  - Jika jawaban siswa salah, pembahasan membantu siswa membedakan kesalahan hitung akhir dari kesalahan pemilihan rumus atau kuadran.

#tested-banner()

+ *Ujian campuran sepuluh jenis soal Kelas X sampai XII pada tingkat lanjut*
  - Ujian menyajikan seluruh materi Kelas X, XI, dan XII secara acak dalam variasi menengah sampai lanjut.
  - Setiap soal menuntut beberapa langkah penyelesaian:
    - Soal rasio menyembunyikan sisi samping segitiga.
    - Persamaan trigonometri berbentuk linear ($a sin x + b = c$ atau $a cos x + b = c$).
    - Soal Aturan Sinus menyembunyikan sudut target lewat sudut pelurus.
    - Narasi soal menyertakan data pengecoh.

+ *Ujian konseptual tanpa keterangan angka sudut pada gambar*
  - Pada variasi lanjutan, gambar segitiga tidak menampilkan label angka sudut. Siswa membaca hubungan antarunsur secara konseptual.

// =============================================================================
// KETENTUAN PENULISAN DAN PENILAIAN JAWABAN
// =============================================================================
= Ketentuan Penulisan dan Penilaian Jawaban

+ *Format Jawaban*: Untuk soal numerik, siswa dapat menulis jawaban dalam empat format berikut:
  - Bilangan desimal ($2$ angka di belakang koma).
  - Pecahan biasa, seperti `3/4` untuk $display(3/4)$.
  - Bentuk akar, seperti `√3/2` untuk $display(sqrt(3)/2)$.
  - Kelipatan $pi$, seperti `π/2` untuk $display(pi/2)$.
+ *Toleransi Pembulatan*:
  - Untuk jawaban numerik umum, sistem menerima batas galat berikut:
    $ max(0","05; quad 0","5% times abs("nilai eksak")) $
  - Untuk konversi ke radian, sistem menerima koefisien rasional dari $pi$ (contoh: `1/2` untuk $display(pi/2)$) dalam batas toleransi berikut:
    $ max(0","02; quad 0","5% times abs("koefisien")) $
+ *Himpunan Penyelesaian Persamaan*: Siswa menulis seluruh akar pada interval $[0°, 360°]$ dengan pemisah tanda koma. Urutan angka bebas selama jumlah dan nilai setiap akar tepat (batas selisih $< 0","011$).

// =============================================================================
// CATATAN KURIKULUM UNTUK GURU PENINJAU
// =============================================================================
= Catatan Kurikulum untuk Guru Peninjau

#note-box("1. Prasyarat Diagonal Bidang Kubus pada Materi Kelas XII")[
  Materi pengantar hanya mengajarkan proyeksi tegak lurus dan model tangga ($L sin theta$). Untuk mencari sudut antara diagonal ruang $A G$ dan bidang alas $A B C D$, siswa memerlukan panjang diagonal bidang $A C = s sqrt(2)$ agar memperoleh $tan theta = display(1 / sqrt(2))$. Sebelum evaluasi, guru perlu memastikan siswa sudah memahami konsep diagonal bidang kubus.
]

#note-box("2. Cakupan Identitas Trigonometri Kelas XI")[
  Soal ekspansi sudut dan identitas pada Kelas XI saat ini hanya mencakup $sin(A + B)$ dan $sin A + sin B$. Bank soal belum memasukkan rumus jumlah dan selisih cosinus serta rumus sudut rangkap ($2 theta$).
]

// =============================================================================
// ANALISIS CELAH DAN KOMPONEN YANG BELUM TERCAKUP
// =============================================================================
#pagebreak()
= Analisis Celah dan Komponen Materi yang Belum Tercakup

Analisis ini membandingkan enam berkas referensi pada direktori `c:\.Skripsi\Data` terhadap isi silabus di atas:
- `Silabus Matematik Kelas 10.pdf` dan `E-Book Matematik Kls 10.pdf`
- `Silabus Matematik Kelas 11.pdf` dan `E-Book Matematik Kls 11.pdf`
- `Silabus Matematika Kelas 12.pdf` dan `E-Book Matematik Kls 12.pdf`

== Ringkasan Temuan Kesenjangan per Jenjang

Keenam berkas memakai tiga kurikulum berbeda (*Kurikulum Merdeka Fase E/F*, *Kurikulum 2013*, dan *KTSP 2006 SMA IPA*). Selain itu, berkas `E-Book Matematik Kls 10.pdf` hanya berupa salinan pratinjau (`DUMMY`) yang memuat Daftar Isi dan Capaian Pembelajaran tanpa isi `Bab 7 Trigonometri`. Akibatnya, tabel berikut merangkum komponen trigonometri penting yang belum masuk ke silabus ini:

#styled-table(
  columns: (13%, 27%, 60%),
  headers: ([Jenjang], [Sumber Pembanding], [Celah Utama Materi Trigonometri]),
  rows: (
    (
      [*Kelas X*],
      [`Silabus Matematik Kelas 10.pdf` (ATP Fase E); Daftar Isi `Bab 7` `E-Book Matematik Kls 10.pdf`; prasyarat di `E-Book Matematik Kls 11.pdf` hal. 76.],
      [
        - *Sudut berelasi*: $sin(180° - A)$, $cos(90° - A)$, $cos(90° - beta)$, sudut negatif ($-alpha, -beta$), dan sudut $> 360°$ ($375°, 405°$).
        - *Identitas kuadrat dan rasio dasar*: $tan A = display((sin A)/(cos A))$, $1 + tan^2 A = sec^2 A$, $1 + cot^2 A = csc^2 A$, serta titik tak terdefinisi ($tan display(pi/2)$).
        - *Soal kontekstual rasio kebalikan*: penggunaan langsung $csc, sec, cot$ sesuai `Silabus X`.
      ],
    ),
    (
      [*Kelas XI*],
      [`Silabus Matematik Kelas 11.pdf` (K-13 Peminatan XI/1 KD 3.1 dan KD 3.2); `E-Book Matematik Kls 11.pdf` (KTSP IPA: `Bab 3`, `4`, `6`, `7B`, `8`, Tes Semester dan Akhir Tahun).],
      [
        - *Kurva dan gelombang*: periode $y = display(1/3) cos(P x)$, amplitudo $sqrt(3) cos x$, pembatasan domain bijektif, dan GHS.
        - *Persamaan trigonometri lanjutan*: campuran identitas $display((tan^2 x)/(1 + sec x)) = 1$, sudut majemuk $3 cos(x + display(pi/6)) = cos(x - display(pi/6))$, dan interval radian.
        - *Jumlah dan selisih lengkap*: $cos(alpha plus.minus beta)$ beserta bukti geometris, $tan(alpha plus.minus beta)$, dan nilai eksak tanpa kalkulator.
        - *Sudut ganda ($2 alpha$), setengah ($display(alpha/2)$), serta lipat $3$ dan $4$*.
        - *Perkalian ke penjumlahan (4 rumus) dan sisa penjumlahan ke perkalian (3 rumus)*.
        - *Pembuktian identitas, nilai ekstrem fungsi trigonometri, dan eliminasi parameter lingkaran*.
        - *Limit Fungsi Trigonometri*: $lim_(t -> 0) display((sin t)/t) = 1$ memakai Prinsip Apit.
        - *Turunan Fungsi Trigonometri dan L'Hôpital*: $sin, cos, tan, csc$, komposit, aturan rantai dan hasil bagi, kemonotonan, stasioner, serta kecepatan sesaat.
      ],
    ),
    (
      [*Kelas XII*],
      [`Silabus Matematika Kelas 12.pdf` (K-13 Wajib KD 3.1 dan KD 3.2); `E-Book Matematik Kls 12.pdf` (Kurikulum Merdeka Fase F `Bab 1.D` dan `Bab 2`).],
      [
        - *Matriks rotasi trigonometri*:
          $ mat(cos alpha, -sin alpha; sin alpha, cos alpha) $
          dengan konvensi tanda sudut $plus.minus alpha$.
        - *Geometri lingkaran (busur, juring, tembereng)*: proporsi sudut pusat, hubungan radian pada luas juring, tembereng dengan tali busur dan apotema, sabuk lilitan, serta metode Eratosthenes.
        - *Aplikasi Aturan Sinus dan Cosinus*: pada *kesebangunan dan kekongruenan bangun datar* (`Silabus XII` KD 3.1) serta *jarak ruang* (`Silabus XII` KD 3.2).
      ],
    ),
  ),
)

// --- Celah Kelas X ---
== Komponen Materi Trigonometri Kelas X yang Belum Tercakup

#taught-banner(subtitle: "Tambahan")

+ *Sudut berelasi (suplemen, komplemen, sudut negatif, dan sudut $> 360°$)*
  - Siswa mempelajari identitas pelurus $sin(180° - A)$ dan komplemen $cos(90° - A)$.
  - Siswa mempelajari pergeseran tanda pada relasi kuadran dan sudut $> 360°$, seperti $375°$ dan $405°$ (`E-Book Kls 11` tes akhir tahun).
  - Siswa mempelajari sifat paritas sudut negatif:
    #formula-box[
      $ sin(-alpha) = -sin alpha, quad cos(-beta) = cos beta, quad tan(-beta) = -tan beta $
    ]

+ *Identitas rasio, identitas Pythagoras turunan, dan titik tak terdefinisi*
  - Siswa mempelajari identitas rasio dan identitas Pythagoras turunan sebagai prasyarat pembuktian di Kelas XI (`E-Book Kls 11` Bab 3 dan Bab 8):
    #formula-box[
      $ tan A = (sin A) / (cos A), quad 1 + tan^2 A = sec^2 A, quad 1 + cot^2 A = csc^2 A $
    ]
  - Siswa mengenali kondisi saat $tan theta$ atau $sec theta$ tidak terdefinisi, contohnya $tan display(pi/2)$ (`E-Book Kls 11` hal. 81).

+ *Pemecahan masalah kontekstual dengan rasio kebalikan ($csc, sec, cot$)*
  - Sesuai `Silabus Matematik Kelas 10.pdf`, siswa menyelesaikan soal cerita segitiga siku-siku dengan memakai $sec$, $csc$, dan $cot$ secara langsung.

#tested-banner(subtitle: "Tambahan")

+ *Evaluasi sudut berelasi dan penyederhanaan ekspresi sudut*: Siswa menyederhanakan dan menghitung nilai $sin(180° - A)$, $cos(90° - A)$, $sin(-alpha)$, $cos(-beta)$, $tan(-beta)$, serta nilai eksak sudut $> 360°$ ($375°, 405°$).
+ *Soal cerita segitiga siku-siku dengan rasio kebalikan dan identitas dasar*: Siswa mencari sisi segitiga pada soal cerita memakai $csc theta$, $sec theta$, atau $cot theta$. Siswa juga menyederhanakan ekspresi rasio memakai $1 + tan^2 theta = sec^2 theta$ dan $tan theta = display((sin theta)/(cos theta))$.

// --- Celah Kelas XI ---
== Komponen Materi Trigonometri Kelas XI yang Belum Tercakup

#taught-banner(subtitle: "Tambahan")

+ *Kurva fungsi trigonometri, amplitudo, periode, dan pembatasan domain*
  - Siswa menggambar kurva fungsi trigonometri (`Silabus XI` KD 3.1). Siswa menentukan amplitudo ($sqrt(3) cos x$), periode ($y = display(1/3) cos(P x)$), serta nilai maksimum dan minimumnya.
  - Siswa memodelkan Gerak Harmonik Sederhana $y = A sin(display((2 pi)/T) t)$ (`E-Book Kls 11` Bab 3.B).
  - Siswa membatasi domain $y = 4 cos x$ pada $[0, 2 pi]$ agar fungsi bersifat injektif dan bijektif (`Bab 6`).

+ *Persamaan trigonometri lanjutan (identitas pecahan, argumen majemuk, dan variasi nilai)*
  - Siswa menyelesaikan persamaan identitas rasio, persamaan argumen bergeser, serta persamaan logaritmik atau kuadrat trigonometri dalam derajat dan radian:
    #formula-box[
      $ (tan^2 x) / (1 + sec x) = 1, quad quad 3 cos(x + pi/6) = cos(x - pi/6) $
    ]

+ *Rumus jumlah dan selisih dua sudut lengkap ($cos$ dan $tan$) beserta bukti geometris*
  - Siswa membuktikan $cos(alpha + beta) = cos alpha cos beta - sin alpha sin beta$ memakai lingkaran berpusat $O$ dan kekongruenan $triangle O C A tilde.equiv triangle O B D$. Lalu, siswa menurunkan $cos(alpha - beta)$ dan rumus tangen:
    #formula-box[
      $ cos(alpha plus.minus beta) = cos alpha cos beta minus.plus sin alpha sin beta, quad quad tan(alpha plus.minus beta) = (tan alpha plus.minus tan beta) / (1 minus.plus tan alpha tan beta) $
    ]
  - Siswa menerapkan sifat sudut segitiga $A + B + C = 180°$, termasuk identitas $tan A + tan B + tan C = tan A tan B tan C$.
  - Siswa menyelesaikan soal fisika terkait, seperti gaya batang berengsel $75°$ dan usaha bidang miring $W = m g s cos(90° + alpha) = -m g s sin alpha$.

+ *Rumus sudut ganda ($2 alpha$), setengah sudut ($display(alpha/2)$), serta sudut lipat tiga dan empat ($3 alpha, 4 alpha$)*
  - Siswa mempelajari rumus sudut ganda dan setengah sudut berikut:
    #formula-box[
      $ sin 2 alpha &= 2 sin alpha cos alpha \
        cos 2 alpha &= cos^2 alpha - sin^2 alpha = 1 - 2 sin^2 alpha = 2 cos^2 alpha - 1 \
        tan 2 alpha &= (2 tan alpha) / (1 - tan^2 alpha), quad quad sin(theta / 2) = plus.minus sqrt((1 - cos theta) / 2) $
    ]
  - Siswa menerapkan rumus setengah sudut (termasuk bentuk $cos$ dan $tan$) untuk sudut $22","5°$, $67","5°$, $112","5°$, $157","5°$, $165°$, dan $292","5°$.
  - Siswa mempelajari ekspansi sudut lipat ($sin 3 alpha, cos 3 alpha, sin 4 alpha, cos 4 alpha$). Siswa menerapkan konsep ini pada soal mekanika (sudut tembak roket $theta = 45°$ dan silinder pada kemiringan $22","5°$).

+ *Rumus perkalian ke penjumlahan dan rumus penjumlahan ke perkalian lengkap*
  - Siswa mempelajari seluruh rumus jumlah dan selisih ke perkalian serta rumus perkalian ke penjumlahan dan pengurangan:
    #formula-box[
      #grid(
        columns: (1fr,),
        row-gutter: 6pt,
        [
          #text(font: CONFIG.heading-font, size: 8.8pt, weight: "bold", fill: CONFIG.navy)[Rumus Jumlah dan Selisih ke Perkalian (tambahan 3 rumus):]
          $ sin A - sin B &= 2 cos((A + B) / 2) sin((A - B) / 2) \
            cos A + cos B &= 2 cos((A + B) / 2) cos((A - B) / 2) \
            cos A - cos B &= -2 sin((A + B) / 2) sin((A - B) / 2) $
        ],
        line(length: 100%, stroke: 0.4pt + CONFIG.border),
        [
          #text(font: CONFIG.heading-font, size: 8.8pt, weight: "bold", fill: CONFIG.navy)[Rumus Perkalian ke Penjumlahan dan Pengurangan (4 rumus):]
          $ 2 sin alpha cos beta &= sin(alpha + beta) + sin(alpha - beta) \
            2 cos alpha sin beta &= sin(alpha + beta) - sin(alpha - beta) \
            2 cos alpha cos beta &= cos(alpha + beta) + cos(alpha - beta) \
            -2 sin alpha sin beta &= cos(alpha + beta) - cos(alpha - beta) $
        ],
      )
    ]

+ *Pembuktian identitas trigonometri, nilai ekstrem, dan persamaan parametrik lingkaran*
  - Siswa membuktikan kesamaan identitas trigonometri banyak langkah:
    #formula-box[
      $ (cos^4 a - sin^4 a) / (1 - tan^4 a) = cos^4 a, quad quad (2 sin 3 x) / (sin x) + (2 cos 3 x) / (cos x) = 8 cos 2 x $
    ]
  - Siswa mencari nilai ekstrem ekspresi, seperti $y = 4 sin x sin(x + 60°)$.
  - Siswa mengeliminasi parameter $theta$ pada tempat kedudukan $(10 cos theta, 10 sin theta)$ (`Bab 4`).

+ *Limit fungsi trigonometri*
  - Siswa mempelajari bukti geometris Prinsip Apit (_Squeeze Theorem_) pada lingkaran satuan untuk:
    $ lim_(t -> 0) (sin t) / t = 1 $
    serta turunannya pada $display((tan t)/t)$.
  - Siswa menyelesaikan limit bentuk $display(0/0)$ dengan empat cara:
    - Pemfaktoran koefisien, seperti $display((sin a x)/(tan b x))$.
    - Substitusi identitas Bab 3, seperti $1 - cos x = 2 sin^2 display(x/2)$ dan $cos 2 x$.
    - Pergeseran sudut, seperti $x -> display(pi/4)$ dan $x -> display(pi/2)$.
    - Kuosien selisih $lim_(h -> 0) display((f(x + h) - f(x))/h)$.

+ *Turunan fungsi trigonometri dan aplikasinya*
  - Siswa menurunkan dan menerapkan turunan fungsi trigonometri dasar:
    #formula-box[
      $ (sin x)' = cos x, quad (cos x)' = -sin x, quad (tan x)' = sec^2 x, quad (csc x)' = -cot x csc x $
    ]
  - Siswa menerapkan aturan hasil kali ($cos x sin x$), hasil bagi, aturan rantai ($3 sin^3(1/x) + 2 cos^2(x/2)$, $cot(5 x - 3)$), dan turunan kedua ($(sqrt(x) sin x)''$).
  - Siswa memakai *Teorema L'Hôpital* untuk limit $display(0/0)$, seperti $lim_(x -> 0) display((cos 4 x - 1)/(x sin x))$.
  - Siswa menentukan interval naik, interval turun, dan nilai stasioner pada $[0, 2 pi]$, serta menghitung kecepatan maksimum $s(t) = A sin t$.

#tested-banner(subtitle: "Tambahan")

+ *Kurva dan persamaan lanjutan*: Siswa menentukan amplitudo, periode, dan batasan domain kurva. Siswa juga menyelesaikan persamaan lanjutan, seperti $display((tan^2 x)/(1 + sec x)) = 1$ dan $3 cos(x + display(pi/6)) = cos(x - display(pi/6))$.
+ *Nilai eksak dan pembuktian identitas*: Siswa menghitung nilai eksak tanpa kalkulator dalam bentuk akar ($165°, 195°, 255°, 285°, 375°, 405°, 22","5°, 67","5°, 112","5°, 157","5°, 292","5°$). Siswa juga membuktikan identitas sudut ganda, setengah sudut, dan perkalian ke penjumlahan.
+ *Evaluasi limit fungsi trigonometri*: Siswa menghitung limit untuk $x -> 0$, $x -> display(pi/4)$, dan $x -> display(pi/2)$ memakai identitas trigonometri atau Teorema L'Hôpital.
+ *Turunan dan aplikasi gerak*: Siswa menghitung turunan pertama dan kedua, interval naik dan turun, nilai stasioner, serta kecepatan gerak harmonik pada $[0, 2 pi]$.

// --- Celah Kelas XII ---
== Komponen Materi Trigonometri Kelas XII yang Belum Tercakup

#taught-banner(subtitle: "Tambahan")

+ *Matriks rotasi trigonometri pada transformasi fungsi dan titik*
  - Siswa mempelajari tanda sudut rotasi: searah jarum jam bernilai negatif ($-alpha$) dan berlawanan arah jarum jam bernilai positif ($+alpha$).
  - Siswa menerapkan matriks rotasi terhadap pusat $(0, 0)$ dan $(a, b)$:
    #formula-box[
      $ mat(x'; y') = mat(cos alpha, -sin alpha; sin alpha, cos alpha) mat(x; y) $
    ]
  - Siswa merotasikan titik, kurva fungsi (linear, kuadrat, eksponen), dan kombinasi transformasi (`E-Book Kls 12` Bab 1.D).

+ *Geometri lingkaran: panjang busur, luas juring, tembereng, tali busur, apotema, dan hubungan radian*
  - Siswa mempelajari perbandingan sudut pusat terhadap panjang busur dan luas juring:
    #formula-box[
      $ alpha / (360°) = "panjang busur" / (2 pi r) = "luas juring" / (pi r^2) $
    ]
  - Siswa menghubungkan rumus luas juring dengan satuan radian (`Luas Juring Lingkaran dengan Rad`, `E-Book Kls 12` hal. 73).
  - Siswa menghitung luas *tembereng* ($"Luas Juring" - "Luas " triangle A O B$) memakai tali busur dan apotema (`Definisi 2.3`).
  - Siswa menyelesaikan soal panjang sabuk lilitan dua roda gigi serta perhitungan jari-jari bumi metode Eratosthenes ($7","2°$).

+ *Integrasi Aturan Sinus dan Aturan Cosinus pada kesebangunan, kekongruenan, dan jarak ruang*
  - Siswa memakai Aturan Sinus, Aturan Cosinus, dan sifat transformasi geometri untuk menganalisis *kesebangunan dan kekongruenan bangun datar* (`Silabus XII` KD 3.1).
  - Siswa menghitung *jarak dalam ruang*: antar titik, titik ke garis lewat proyeksi tegak lurus $B B'$, dan titik ke bidang (`Silabus XII` KD 3.2).

#tested-banner(subtitle: "Tambahan")

+ *Transformasi rotasi titik dan kurva fungsi*: Siswa merotasikan titik dan kurva memakai matriks rotasi sinus dan cosinus serta tanda sudut $plus.minus alpha$.
+ *Geometri lingkaran dan aplikasinya*: Siswa menghitung panjang busur, luas juring, apotema, tali busur, dan luas tembereng. Soal mencakup diagram lingkaran berderajat, sabuk lilitan katrol atau roda gigi, dan busur planet (Eratosthenes).
+ *Kesebangunan, kekongruenan, dan jarak ruang*: Siswa menganalisis kesebangunan dan kekongruenan memakai Aturan Sinus dan Aturan Cosinus. Siswa juga menghitung jarak titik ke garis dan titik ke bidang pada bangun ruang.
