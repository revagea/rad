// Konfigurasi Pemetaan Target Rupiah (Indeks 0 - 14) & Pengaturan Sistem
const RUPIAH_TARGETS = {
  0: {
    nominal: "Rp1.000",
    nilai: 1000,
    emisi: "Emisi 2016",
    pahlawan: "Tjut Meutia",
    warna: "#D4E157",
    deskripsi: "Uang kertas pecahan seribu rupiah emisi tahun 2016 dengan gambar pahlawan nasional Tjut Meutia."
  },
  1: {
    nominal: "Rp1.000",
    nilai: 1000,
    emisi: "Emisi 2022",
    pahlawan: "Tjut Meutia",
    warna: "#DCE775",
    deskripsi: "Uang kertas pecahan seribu rupiah emisi tahun 2022 dengan gambar pahlawan nasional Tjut Meutia."
  },
  2: {
    nominal: "Rp2.000",
    nilai: 2000,
    emisi: "Emisi 2016",
    pahlawan: "Mohammad Hoesni Thamrin",
    warna: "#CFD8DC",
    deskripsi: "Uang kertas pecahan dua ribu rupiah emisi tahun 2016 dengan gambar pahlawan nasional Mohammad Hoesni Thamrin."
  },
  3: {
    nominal: "Rp2.000",
    nilai: 2000,
    emisi: "Emisi 2022",
    pahlawan: "Mohammad Hoesni Thamrin",
    warna: "#B0BEC5",
    deskripsi: "Uang kertas pecahan dua ribu rupiah emisi tahun 2022 dengan gambar pahlawan nasional Mohammad Hoesni Thamrin."
  },
  4: {
    nominal: "Rp5.000",
    nilai: 5000,
    emisi: "Emisi 2016",
    pahlawan: "Dr. K.H. Idham Chalid",
    warna: "#FFCC80",
    deskripsi: "Uang kertas pecahan lima ribu rupiah emisi tahun 2016 dengan gambar pahlawan nasional Doktor Kiai Haji Idham Chalid."
  },
  5: {
    nominal: "Rp5.000",
    nilai: 5000,
    emisi: "Emisi 2022",
    pahlawan: "Dr. K.H. Idham Chalid",
    warna: "#FFB74D",
    deskripsi: "Uang kertas pecahan lima ribu rupiah emisi tahun 2022 dengan gambar pahlawan nasional Doktor Kiai Haji Idham Chalid."
  },
  6: {
    nominal: "Rp10.000",
    nilai: 10000,
    emisi: "Emisi 2016",
    pahlawan: "Frans Kaisiepo",
    warna: "#CE93D8",
    deskripsi: "Uang kertas pecahan sepuluh ribu rupiah emisi tahun 2016 dengan gambar pahlawan nasional Frans Kaisiepo."
  },
  7: {
    nominal: "Rp10.000",
    nilai: 10000,
    emisi: "Emisi 2022",
    pahlawan: "Frans Kaisiepo",
    warna: "#BA68C8",
    deskripsi: "Uang kertas pecahan sepuluh ribu rupiah emisi tahun 2022 dengan gambar pahlawan nasional Frans Kaisiepo."
  },
  8: {
    nominal: "Rp20.000",
    nilai: 20000,
    emisi: "Emisi 2016",
    pahlawan: "Dr. G.S.S.J. Ratulangi",
    warna: "#80CBC4",
    deskripsi: "Uang kertas pecahan dua puluh ribu rupiah emisi tahun 2016 dengan gambar pahlawan nasional Doktor Sam Ratulangi."
  },
  9: {
    nominal: "Rp20.000",
    nilai: 20000,
    emisi: "Emisi 2022",
    pahlawan: "Dr. G.S.S.J. Ratulangi",
    warna: "#4DB6AC",
    deskripsi: "Uang kertas pecahan dua puluh ribu rupiah emisi tahun 2022 dengan gambar pahlawan nasional Doktor Sam Ratulangi."
  },
  10: {
    nominal: "Rp50.000",
    nilai: 50000,
    emisi: "Emisi 2016",
    pahlawan: "Ir. H. Djuanda Kartawidjaja",
    warna: "#90CAF9",
    deskripsi: "Uang kertas pecahan lima puluh ribu rupiah emisi tahun 2016 dengan gambar pahlawan nasional Insinyur Haji Djuanda Kartawidjaja."
  },
  11: {
    nominal: "Rp50.000",
    nilai: 50000,
    emisi: "Emisi 2022",
    pahlawan: "Ir. H. Djuanda Kartawidjaja",
    warna: "#64B5F6",
    deskripsi: "Uang kertas pecahan lima puluh ribu rupiah emisi tahun 2022 dengan gambar pahlawan nasional Insinyur Haji Djuanda Kartawidjaja."
  },
  12: {
    nominal: "Rp75.000",
    nilai: 75000,
    emisi: "Emisi 2020 (75 Tahun RI)",
    pahlawan: "Dr. (H.C.) Ir. Soekarno & Dr. (H.C.) Drs. Mohammad Hatta",
    warna: "#EF9A9A",
    deskripsi: "Uang peringatan kemerdekaan 75 tahun Republik Indonesia pecahan tujuh puluh lima ribu rupiah emisi 2020 dengan gambar Proklamator Soekarno dan Mohammad Hatta."
  },
  13: {
    nominal: "Rp100.000",
    nilai: 100000,
    emisi: "Emisi 2016",
    pahlawan: "Dr. (H.C.) Ir. Soekarno & Dr. (H.C.) Drs. Mohammad Hatta",
    warna: "#E57373",
    deskripsi: "Uang kertas pecahan seratus ribu rupiah emisi tahun 2016 dengan gambar Proklamator Soekarno dan Mohammad Hatta."
  },
  14: {
    nominal: "Rp100.000",
    nilai: 100000,
    emisi: "Emisi 2022",
    pahlawan: "Dr. (H.C.) Ir. Soekarno & Dr. (H.C.) Drs. Mohammad Hatta",
    warna: "#EF5350",
    deskripsi: "Uang kertas pecahan seratus ribu rupiah emisi tahun 2022 dengan gambar Proklamator Soekarno dan Mohammad Hatta."
  }
};

// PIN Default Portal Orang Tua (bisa diubah di aplikasi)
const DEFAULT_PARENT_PIN = "1234";
