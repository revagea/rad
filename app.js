// State Penyimpanan Lokal
const STORAGE_KEY = "rupiah_pintar_data_v1";

let appState = {
  studentName: "Murid SLB",
  passphrase: "saya setuju bayar",
  faceRegistered: false,
  faceSignature: null,
  balance: 25000,
  dailyLimit: 50000,
  transactions: [
    {
      id: 1,
      type: "TOPUP",
      title: "Saldo Awal Orang Tua",
      amount: 25000,
      time: new Date().toLocaleString("id-ID")
    }
  ]
};

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      appState = { ...appState, ...JSON.parse(saved) };
    } catch (e) {
      console.error("Gagal memuat state:", e);
    }
  }
  updateUI();
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
  updateUI();
}

function formatRupiah(num) {
  return "Rp" + Number(num).toLocaleString("id-ID");
}

// Text-to-Speech Bahasa Indonesia
let lastSpokenText = "Selamat datang di aplikasi Rupiah Pintar.";
function speak(text) {
  lastSpokenText = text;
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "id-ID";
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
  }
}

function updateUI() {
  document.getElementById("header-saldo").textContent = "Saldo: " + formatRupiah(appState.balance);
  document.getElementById("student-name").value = appState.studentName;
  document.getElementById("voice-passphrase").value = appState.passphrase;
  document.getElementById("daily-limit-input").value = appState.dailyLimit;
  document.getElementById("parent-student-label").textContent =
    `Akun Anak: ${appState.studentName} | Saldo Saat Ini: ${formatRupiah(appState.balance)}`;

  if (appState.faceRegistered) {
    document.getElementById("face-enroll-status").textContent = "Status: Wajah sudah terdaftar.";
  }

  renderHistory();
}

function renderHistory() {
  const listEl = document.getElementById("transaction-history-list");
  if (!appState.transactions.length) {
    listEl.innerHTML = `<p style="color:#94a3b8;">Belum ada transaksi.</p>`;
    return;
  }

  listEl.innerHTML = appState.transactions
    .slice()
    .reverse()
    .map((tx) => {
      const isTopUp = tx.type === "TOPUP";
      return `
        <div class="history-item">
          <div>
            <div style="font-weight:700;">${tx.title}</div>
            <div style="font-size:0.8rem; color:#94a3b8;">${tx.time}</div>
          </div>
          <div class="${isTopUp ? "badge-in" : "badge-out"}">
            ${isTopUp ? "+" : "-"}${formatRupiah(tx.amount)}
          </div>
        </div>
      `;
    })
    .join("");
}

// Navigasi Tab
document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-section").forEach((s) => s.classList.remove("active"));

    btn.classList.add("active");
    const targetTab = btn.getAttribute("data-tab");
    document.getElementById(targetTab).classList.add("active");

    if (targetTab === "tab-ar") speak("Mode pindai uang tunai.");
    if (targetTab === "tab-cashless") speak("Mode pembayaran cashless.");
    if (targetTab === "tab-enroll") speak("Halaman pendaftaran wajah dan suara.");
    if (targetTab === "tab-parent") speak("Portal orang tua murid.");
  });
});

// ==========================================
// 1. MODUL WEBAR UANG TUNAI (MindAR, v3)
// ==========================================
const TARGETS_URL = "./assets/targets.mind";
const AR_TIMEOUT_MS = 20000;
const EXPECTED_TARGETS = Object.keys(RUPIAH_TARGETS).length;

let arStarted = false;
let arTimeoutId = null;
let lastDetectedIndex = -1;
let lastDetectTime = 0;

function setArLoading(show, text) {
  const el = document.getElementById("ar-loading");
  if (!el) return;
  el.classList.toggle("hidden", !show);
  if (text) document.getElementById("ar-loading-text").textContent = text;
}

function setArInfo(title, detail, isError) {
  document.getElementById("ar-nominal").textContent = title;
  document.getElementById("ar-detail").textContent = detail;
  document.getElementById("ar-overlay-info").classList.toggle("error", !!isError);
}

function resetArButton() {
  const btn = document.getElementById("btn-start-ar");
  btn.textContent = "Coba Lagi Kamera AR";
  btn.disabled = false;
}

// Hentikan AR, bersihkan scene, dan tampilkan pesan error yang jelas.
function failAR(title, detail) {
  if (arTimeoutId) { clearTimeout(arTimeoutId); arTimeoutId = null; }
  setArLoading(false);
  setArInfo(title, detail, true);
  speak(title + ". " + detail);
  stopAR();
  resetArButton();
}

function stopAR() {
  const container = document.getElementById("ar-scene-container");
  const sceneEl = container.querySelector("a-scene");
  try {
    const sys = sceneEl && sceneEl.systems && sceneEl.systems["mindar-image-system"];
    if (sys && typeof sys.stop === "function") sys.stop();
  } catch (e) { console.warn("Gagal menghentikan MindAR:", e); }
  // Matikan kamera yang mungkin masih menyala
  container.querySelectorAll("video").forEach((v) => {
    if (v.srcObject) v.srcObject.getTracks().forEach((t) => t.stop());
  });
  container.innerHTML = "";
  document.querySelectorAll(".mindar-ui-overlay").forEach((el) => el.remove());
  arStarted = false;
}

// Cek dulu targets.mind: ada atau tidak, dan bukan halaman 404 HTML.
async function checkTargetsFile() {
  let res;
  try {
    res = await fetch(TARGETS_URL, { cache: "no-cache" });
  } catch (e) {
    return { ok: false, title: "targets.mind gagal dimuat", detail: "Periksa koneksi internet lalu coba lagi." };
  }
  if (!res.ok) {
    return {
      ok: false,
      title: "targets.mind tidak ditemukan",
      detail: `Server menjawab ${res.status}. Pastikan file bernama persis "targets.mind" (huruf kecil) ada di folder assets/ lalu muat ulang halaman.`
    };
  }
  const type = (res.headers.get("content-type") || "").toLowerCase();
  const buf = await res.arrayBuffer();
  if (type.includes("text/html") || buf.byteLength < 1024) {
    return {
      ok: false,
      title: "targets.mind tidak valid",
      detail: "File yang terbaca bukan hasil compile MindAR. Compile ulang 15 foto uang di MindAR Image Compiler lalu unggah lagi ke assets/."
    };
  }
  return { ok: true, size: buf.byteLength };
}

// MindAR menelan error di dalam promise (spinner berputar selamanya).
// Tangkap error itu di sini selama AR sedang dimuat.
window.addEventListener("unhandledrejection", (ev) => {
  if (!arStarted || !arTimeoutId) return;
  console.error("Error MindAR:", ev.reason);
  failAR("Sistem AR gagal dimuat", "File targets.mind rusak atau dibuat dengan versi MindAR lain. Compile ulang dengan MindAR Image Compiler versi 1.2.5.");
});

const origConsoleError = console.error.bind(console);
console.error = function (...args) {
  origConsoleError(...args);
  const msg = args.map(String).join(" ");
  if (arStarted && arTimeoutId && msg.includes("Please recompile")) {
    failAR("targets.mind versi lama", "File targets.mind dibuat dengan MindAR versi lain. Compile ulang dengan MindAR Image Compiler versi 1.2.5.");
  }
};

document.getElementById("btn-repeat-tts").addEventListener("click", () => {
  speak(lastSpokenText);
});

document.getElementById("btn-start-ar").addEventListener("click", async () => {
  if (arStarted) return;

  const btn = document.getElementById("btn-start-ar");

  if (typeof AFRAME === "undefined" || !window.MINDAR) {
    setArInfo("Library AR tidak termuat", "File di folder vendor/ belum ikut terunggah. Unggah seluruh isi ZIP termasuk folder vendor/.", true);
    return;
  }

  btn.disabled = true;
  btn.textContent = "Memeriksa...";
  setArInfo("Menyiapkan AR", "Memeriksa file targets.mind...", false);
  setArLoading(true, "Memeriksa file targets.mind...");

  // Langkah 1: cek targets.mind
  const check = await checkTargetsFile();
  if (!check.ok) {
    setArLoading(false);
    setArInfo(check.title, check.detail, true);
    speak(check.title);
    resetArButton();
    return;
  }

  // Langkah 2: minta izin kamera
  btn.textContent = "Meminta Izin Kamera...";
  setArLoading(true, "Silakan izinkan akses kamera.");
  try {
    const camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
    camStream.getTracks().forEach((t) => t.stop());
  } catch (err) {
    setArLoading(false);
    setArInfo("Izin kamera ditolak", "Buka Pengaturan Browser, izinkan akses kamera untuk situs ini, lalu coba lagi.", true);
    speak("Izin kamera ditolak. Silakan izinkan akses kamera di pengaturan browser.");
    resetArButton();
    return;
  }

  // Langkah 3: pasang scene A-Frame + MindAR (UI bawaan MindAR dimatikan)
  arStarted = true;
  btn.textContent = "Memuat AR...";
  setArLoading(true, "Memuat sistem AR, harap tunggu...");
  setArInfo("Memuat AR", "Memuat sistem AR, harap tunggu...", false);

  const container = document.getElementById("ar-scene-container");
  let entitiesHTML = "";
  for (let i = 0; i < EXPECTED_TARGETS; i++) {
    const item = RUPIAH_TARGETS[i];
    entitiesHTML += `
      <a-entity mindar-image-target="targetIndex: ${i}" id="target-entity-${i}">
        <a-plane position="0 0 0" height="0.55" width="1" color="${item.warna}" opacity="0.9"></a-plane>
        <a-text value="${item.nominal}\n${item.emisi}" align="center" color="#0f172a" width="2.2" position="0 0.05 0.05"></a-text>
      </a-entity>
    `;
  }

  container.innerHTML = `
    <a-scene
      mindar-image="imageTargetSrc: ${TARGETS_URL}; autoStart: true; uiLoading: no; uiScanning: no; uiError: no"
      color-space="sRGB"
      renderer="colorManagement: true; alpha: true"
      vr-mode-ui="enabled: false"
      device-orientation-permission-ui="enabled: false"
      embedded
      style="width:100%; height:100%;"
    >
      <a-camera position="0 0 0" look-controls="enabled: false"></a-camera>
      ${entitiesHTML}
    </a-scene>
  `;

  const sceneEl = container.querySelector("a-scene");

  // Timeout: kalau AR tidak siap dalam 20 detik, hentikan spinner.
  arTimeoutId = setTimeout(() => {
    arTimeoutId = null;
    failAR("AR terlalu lama dimuat", "Coba muat ulang halaman. Jika tetap gagal, compile ulang targets.mind dengan MindAR Image Compiler versi 1.2.5.");
  }, AR_TIMEOUT_MS);

  sceneEl.addEventListener("arError", (ev) => {
    const code = ev.detail && ev.detail.error;
    failAR("Kamera AR gagal", code === "VIDEO_FAIL"
      ? "Kamera tidak bisa dibuka. Tutup aplikasi lain yang memakai kamera lalu coba lagi."
      : "Terjadi kesalahan saat memuat AR. Coba muat ulang halaman.");
  });

  sceneEl.addEventListener("arReady", () => {
    if (arTimeoutId) { clearTimeout(arTimeoutId); arTimeoutId = null; }
    setArLoading(false);
    btn.textContent = "Kamera AR Aktif";

    let count = null;
    try {
      const ctrl = sceneEl.systems["mindar-image-system"].controller;
      count = ctrl && ctrl.markerDimensions ? ctrl.markerDimensions.length : null;
    } catch (e) { /* abaikan */ }

    if (count === 0) {
      failAR("targets.mind kosong", "File tidak berisi gambar target. Compile ulang 15 foto uang dengan MindAR Image Compiler versi 1.2.5.");
      return;
    }
    if (count !== null && count !== EXPECTED_TARGETS) {
      setArInfo("Kamera aktif (cek targets.mind)",
        `targets.mind berisi ${count} gambar, aplikasi butuh ${EXPECTED_TARGETS} dengan urutan sesuai config.js. Uang bisa salah/tidak terdeteksi.`, true);
    } else {
      setArInfo("Siap Memindai", "Kamera aktif. Arahkan ke uang kertas Rupiah, isi layar dengan uangnya.", false);
    }
    speak("Kamera aktif. Arahkan ke uang kertas Rupiah.");
  });

  for (let i = 0; i < EXPECTED_TARGETS; i++) {
    const entity = document.getElementById(`target-entity-${i}`);
    if (!entity) continue;
    entity.addEventListener("targetFound", () => {
      const now = Date.now();
      if (lastDetectedIndex !== i || now - lastDetectTime > 4000) {
        lastDetectedIndex = i;
        lastDetectTime = now;
        const info = RUPIAH_TARGETS[i];
        setArInfo(`${info.nominal} (${info.emisi})`, `Pahlawan: ${info.pahlawan}`, false);
        speak(`Ini adalah uang ${info.nominal}, ${info.emisi}, dengan gambar pahlawan ${info.pahlawan}.`);
      }
    });
  }
});

// ==========================================
// 2. MODUL PENDAFTARAN BIOMETRIK (WAJAH & SUARA)
// ==========================================
let enrollStream = null;

function computeSimpleFaceSignature(videoEl, canvasEl) {
  const ctx = canvasEl.getContext("2d");
  canvasEl.width = 64;
  canvasEl.height = 64;
  ctx.drawImage(videoEl, 0, 0, 64, 64);
  const imgData = ctx.getImageData(16, 16, 32, 32).data;
  let rSum = 0, gSum = 0, bSum = 0;
  const pixels = imgData.length / 4;
  for (let i = 0; i < imgData.length; i += 4) {
    rSum += imgData[i];
    gSum += imgData[i + 1];
    bSum += imgData[i + 2];
  }
  return {
    r: Math.round(rSum / pixels),
    g: Math.round(gSum / pixels),
    b: Math.round(bSum / pixels)
  };
}

document.getElementById("btn-open-enroll-cam").addEventListener("click", async () => {
  try {
    enrollStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
    document.getElementById("enroll-video").srcObject = enrollStream;
    speak("Kamera depan aktif. Posisikan wajah di tengah layar lalu tekan ambil foto wajah.");
  } catch (err) {
    alert("Gagal membuka kamera: " + err.message);
  }
});

document.getElementById("btn-capture-face").addEventListener("click", () => {
  const videoEl = document.getElementById("enroll-video");
  if (!videoEl.srcObject) {
    alert("Buka kamera terlebih dahulu!");
    return;
  }
  const canvasEl = document.getElementById("enroll-canvas");
  appState.faceSignature = computeSimpleFaceSignature(videoEl, canvasEl);
  appState.faceRegistered = true;
  document.getElementById("face-enroll-status").textContent = "Foto wajah berhasil direkam!";
  speak("Foto wajah berhasil direkam.");
});

document.getElementById("btn-test-voice").addEventListener("click", () => {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    alert("Browser ini belum mendukung pengenalan suara (gunakan Google Chrome).");
    return;
  }
  const recognition = new SpeechRecognition();
  recognition.lang = "id-ID";
  recognition.interimResults = false;

  const statusEl = document.getElementById("voice-enroll-status");
  statusEl.textContent = "Mendengarkan... Silakan ucapkan kata sandi suara Anda.";
  speak("Silakan ucapkan kata sandi suara Anda sekarang.");

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript.toLowerCase().trim();
    statusEl.textContent = `Terdengar: "${transcript}" (Tersimpan!)`;
    document.getElementById("voice-passphrase").value = transcript;
    speak("Suara berhasil direkam: " + transcript);
  };

  recognition.onerror = (event) => {
    statusEl.textContent = "Gagal menangkap suara: " + event.error;
  };

  recognition.start();
});

document.getElementById("btn-save-profile").addEventListener("click", () => {
  const name = document.getElementById("student-name").value.trim();
  const phrase = document.getElementById("voice-passphrase").value.toLowerCase().trim();

  if (!name || !phrase) {
    alert("Nama murid dan kata sandi suara wajib diisi!");
    return;
  }
  if (!appState.faceRegistered) {
    alert("Silakan ambil foto wajah murid terlebih dahulu!");
    return;
  }

  appState.studentName = name;
  appState.passphrase = phrase;
  saveState();
  speak(`Profil biometrik atas nama ${name} berhasil disimpan.`);
  alert("Profil biometrik murid berhasil disimpan!");
});

// ==========================================
// 3. MODUL TRANSAKSI CASHLESS (QR + WAJAH & SUARA)
// ==========================================
let html5QrCode = null;
let pendingBill = null;

function openCheckout(merchant, amount) {
  pendingBill = { merchant, amount };
  document.getElementById("checkout-panel").style.display = "block";
  document.getElementById("bill-info").textContent =
    `Merchant: ${merchant} | Tagihan: ${formatRupiah(amount)}`;
  speak(`Tagihan dari ${merchant} sebesar ${formatRupiah(amount)}. Tekan tombol verifikasi wajah dan suara untuk membayar.`);
}

document.getElementById("btn-simulasi-qr").addEventListener("click", () => {
  openCheckout("Kantin Sekolah SLB", 10000);
});

document.getElementById("btn-start-qr").addEventListener("click", () => {
  if (typeof Html5Qrcode === "undefined") {
    alert("Library scanner QR tidak termuat. Pastikan folder vendor/ ikut diunggah. Sementara bisa pakai tombol Simulasi QR.");
    return;
  }
  if (!html5QrCode) {
    html5QrCode = new Html5Qrcode("qr-reader");
  }
  html5QrCode
    .start(
      { facingMode: "environment" },
      { fps: 10, qrbox: { width: 220, height: 220 } },
      (decodedText) => {
        let merchant = "Merchant Sekolah";
        let amount = 5000;

        if (decodedText.includes("|")) {
          const parts = decodedText.split("|");
          merchant = parts[0] || merchant;
          amount = parseInt(parts[1], 10) || 5000;
        } else if (!isNaN(parseInt(decodedText, 10))) {
          amount = parseInt(decodedText, 10);
        }

        html5QrCode.stop().catch(() => {});
        openCheckout(merchant, amount);
      },
      () => {}
    )
    .catch((err) => {
      alert("Tidak dapat mengakses kamera QR: " + err);
    });
});

document.getElementById("btn-verify-biometric").addEventListener("click", async () => {
  if (!pendingBill) return;

  if (!appState.faceRegistered) {
    speak("Wajah murid belum didaftarkan. Silakan daftar di menu Daftar Suara terlebih dahulu.");
    alert("Silakan daftarkan wajah & suara di tab Daftar Suara terlebih dahulu!");
    return;
  }

  if (appState.balance < pendingBill.amount) {
    speak("Maaf, saldo Anda tidak mencukupi. Minta orang tua untuk mengisi ulang saldo.");
    alert("Saldo tidak mencukupi!");
    return;
  }

  const todayStr = new Date().toLocaleDateString("id-ID");
  const spentToday = appState.transactions
    .filter((t) => t.type === "PAYMENT" && t.dateOnly === todayStr)
    .reduce((sum, t) => sum + t.amount, 0);

  if (spentToday + pendingBill.amount > appState.dailyLimit) {
    speak("Transaksi ditolak karena melebihi batas jajan harian dari orang tua.");
    alert("Melebihi batas jajan harian (" + formatRupiah(appState.dailyLimit) + ")!");
    return;
  }

  const statusEl = document.getElementById("verify-status");
  const videoEl = document.getElementById("verify-video");

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
    videoEl.srcObject = stream;
    statusEl.textContent = "Memindai wajah murid...";
    speak("Arahkan wajah ke kamera dan ucapkan kata sandi suara Anda.");

    setTimeout(() => {
      const currentSig = computeSimpleFaceSignature(videoEl, document.getElementById("verify-canvas"));
      const diff =
        Math.abs(currentSig.r - appState.faceSignature.r) +
        Math.abs(currentSig.g - appState.faceSignature.g) +
        Math.abs(currentSig.b - appState.faceSignature.b);

      if (diff > 160) {
        statusEl.textContent = "Wajah tidak cocok! Pastikan pencahayaan cukup.";
        speak("Verifikasi wajah gagal. Wajah tidak sesuai.");
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      statusEl.textContent = `Wajah cocok! Sekarang ucapkan: "${appState.passphrase}"`;

      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognition) {
        alert("Browser tidak mendukung pengenalan suara.");
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      const recognition = new SpeechRecognition();
      recognition.lang = "id-ID";
      recognition.interimResults = false;

      recognition.onresult = (event) => {
        const spoken = event.results[0][0].transcript.toLowerCase().trim();
        stream.getTracks().forEach((t) => t.stop());

        if (spoken.includes(appState.passphrase) || appState.passphrase.includes(spoken)) {
          appState.balance -= pendingBill.amount;
          appState.transactions.push({
            id: Date.now(),
            type: "PAYMENT",
            title: `Bayar ke ${pendingBill.merchant}`,
            amount: pendingBill.amount,
            dateOnly: todayStr,
            time: new Date().toLocaleString("id-ID")
          });
          saveState();

          statusEl.textContent = "Pembayaran Berhasil!";
          speak(`Pembayaran sebesar ${formatRupiah(pendingBill.amount)} ke ${pendingBill.merchant} berhasil. Sisa saldo Anda ${formatRupiah(appState.balance)}.`);
          alert("Pembayaran Cashless Berhasil!");
          document.getElementById("checkout-panel").style.display = "none";
          pendingBill = null;
        } else {
          statusEl.textContent = `Kata sandi suara salah (terdengar: "${spoken}").`;
          speak("Kata sandi suara tidak sesuai. Transaksi dibatalkan.");
        }
      };

      recognition.onerror = () => {
        stream.getTracks().forEach((t) => t.stop());
        statusEl.textContent = "Suara tidak terdengar. Silakan coba lagi.";
        speak("Suara tidak terdengar. Silakan coba lagi.");
      };

      recognition.start();
    }, 1500);
  } catch (err) {
    alert("Gagal mengakses kamera verifikasi: " + err.message);
  }
});

// ==========================================
// 4. PORTAL ORANG TUA (TOP UP & MONITORING)
// ==========================================
document.getElementById("btn-unlock-parent").addEventListener("click", () => {
  const pin = document.getElementById("parent-pin-input").value;
  if (pin === DEFAULT_PARENT_PIN) {
    document.getElementById("parent-lock-card").style.display = "none";
    document.getElementById("parent-dashboard").style.display = "block";
    document.getElementById("parent-pin-input").value = "";
  } else {
    alert("PIN salah! (PIN default: 1234)");
  }
});

document.getElementById("btn-lock-parent").addEventListener("click", () => {
  document.getElementById("parent-lock-card").style.display = "block";
  document.getElementById("parent-dashboard").style.display = "none";
});

window.quickTopUp = function (amount) {
  document.getElementById("custom-topup").value = amount;
};

document.getElementById("btn-submit-topup").addEventListener("click", () => {
  const val = parseInt(document.getElementById("custom-topup").value, 10);
  if (!val || val <= 0) {
    alert("Masukkan nominal Top Up yang valid!");
    return;
  }

  appState.balance += val;
  appState.transactions.push({
    id: Date.now(),
    type: "TOPUP",
    title: "Top Up oleh Orang Tua",
    amount: val,
    time: new Date().toLocaleString("id-ID")
  });
  saveState();
  document.getElementById("custom-topup").value = "";
  speak(`Saldo berhasil ditambahkan sebesar ${formatRupiah(val)}.`);
  alert(`Top Up ${formatRupiah(val)} berhasil dikirim ke akun anak!`);
});

document.getElementById("btn-save-limit").addEventListener("click", () => {
  const limit = parseInt(document.getElementById("daily-limit-input").value, 10);
  if (!limit || limit < 1000) {
    alert("Masukkan batas harian minimal Rp1.000");
    return;
  }
  appState.dailyLimit = limit;
  saveState();
  alert("Batas jajan harian berhasil diperbarui!");
});

loadState();
