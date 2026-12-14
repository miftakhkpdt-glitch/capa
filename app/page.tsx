"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import CapaResponseForm from "./components/CapaResponseForm";

type Supplier = {
  name: string;
  email: string;
};

type SupplierSession = {
  expires_at: string;
  supplier: Supplier;
};

type SupplierSessionSnapshot = {
  ready: boolean;
  session: SupplierSession | null;
  storageError: "invalid" | "unavailable" | null;
  needsLoad: boolean;
};

type Capa = {
  id: number | string;
  no_capa: string;
  tema_masalah: string;
  tanggal_temuan: string;
  status: string;
  issued_at?: string | null;
  created_at?: string | null;
};

type CapaDetails = Capa & {
  deskripsi_masalah: string | null;
  foto_masalah_url: string | null;
  file_supplier_url: string | null;
  responseValues: Record<string, string | null>;
};

type CapaAttachmentType = "problem" | "supplier";

type ApiConfig = { url: string } | { error: string };

const translations = {
  id: {
    language: "Pilih bahasa",
    languageLabel: "Bahasa",
    indonesianLanguage: "Bahasa Indonesia",
    englishLanguage: "Bahasa Inggris",
    apiNotConfigured:
      "Alamat API belum dikonfigurasi. Isi NEXT_PUBLIC_API_BASE_URL, lalu jalankan ulang portal.",
    apiInvalidUrl: "Format NEXT_PUBLIC_API_BASE_URL tidak valid.",
    apiMustUseHttp: "Alamat API harus menggunakan HTTP atau HTTPS.",
    apiMustUseHttps: "Portal production hanya dapat terhubung ke API melalui HTTPS.",
    sessionExpired: "Sesi Anda sudah berakhir. Silakan masuk kembali.",
    sessionRestoreFailed: "Sesi tersimpan tidak dapat dipulihkan. Silakan masuk kembali.",
    sessionStorageUnavailable:
      "Browser tidak dapat menyimpan sesi. Anda mungkin perlu masuk kembali setelah refresh.",
    restoringSession: "Memulihkan sesi Anda...",
    cannotReachApi:
      "Tidak dapat menghubungi API CAPA. Periksa alamat API, koneksi, dan konfigurasi CORS.",
    invalidCapaResponse: "Respons daftar CAPA dari server tidak valid.",
    capaLoadFailed: (status: number) => `Gagal memuat daftar CAPA (HTTP ${status}).`,
    invalidCapaFormat: "Format respons daftar CAPA tidak sesuai.",
    cannotReachBackend:
      "Tidak dapat menghubungi backend. Periksa alamat API, koneksi, dan konfigurasi CORS.",
    invalidLoginResponse: "Respons login dari server tidak valid.",
    invalidCredentials: "Email atau kata sandi tidak sesuai.",
    loginFailed: (status: number) => `Login gagal (HTTP ${status}).`,
    invalidLoginFormat: "Format respons login dari server tidak sesuai.",
    invalidTokenExpiry:
      "Server mengembalikan token dengan waktu kedaluwarsa yang tidak valid.",
    otpTitle: "Verifikasi email",
    otpDescription: (email: string) =>
      `Masukkan kode 6 digit yang dikirim ke ${email}. Kode berlaku selama 5 menit.`,
    otpLabel: "Kode OTP",
    otpPlaceholder: "6 digit",
    otpVerify: "Verifikasi dan masuk",
    otpResend: "Kirim ulang kode",
    otpResending: "Mengirim kode...",
    otpSent: "Kode OTP baru sudah dikirim ke email terdaftar.",
    otpBack: "Kembali ke login",
    logoutNotConfirmed:
      "Sesi di portal sudah dihapus, tetapi server belum mengonfirmasi logout.",
    cannotReachBackendForLogout:
      "Sesi di portal sudah dihapus, tetapi server tidak dapat dihubungi untuk logout.",
    logoutFailed: (status: number) =>
      `Sesi di portal sudah dihapus, tetapi server tidak mengonfirmasi logout (HTTP ${status}).`,
    supplierPortal: "PORTAL SUPPLIER",
    supplierWorkspace: "RUANG KERJA SUPPLIER",
    welcome: "Selamat datang,",
    dashboardDescription: "Pantau status dan tindak lanjut CAPA Anda dalam satu tempat.",
    summary: "Ringkasan CAPA",
    loadedList: "DAFTAR YANG DIMUAT",
    displayedCapas: "CAPA ditampilkan",
    followUpNeeded: "PERLU TINDAK LANJUT",
    notClosed: "Belum ditutup",
    completed: "SELESAI",
    closedCapas: "CAPA ditutup",
    statusChartTitle: "Grafik status CAPA",
    statusChartDescription:
      "Distribusi status berdasarkan daftar CAPA yang sedang ditampilkan.",
    statusChartAccessibility: (open: number, closed: number) =>
      `Grafik status CAPA: ${open} belum ditutup, ${closed} ditutup.`,
    statusChartEmpty: "Grafik akan terisi setelah CAPA tersedia.",
    statusChartLoading: "Memuat data grafik...",
    monthlyIssuedTitle: "CAPA terbit per bulan",
    monthlyIssuedDescription:
      "Jumlah CAPA per bulan selama 12 bulan terakhir, berdasarkan tanggal penerbitan.",
    monthlyIssuedAxisLabel: "Jumlah CAPA",
    monthlyIssuedTotal: (count: number) => `${count} CAPA`,
    monthlyIssuedAccessibility: (summary: string) =>
      `Grafik penerbitan CAPA per bulan: ${summary}.`,
    monthlyIssuedPeak: (count: number) => `Puncak (${count})`,
    monthlyIssuedLowest: (count: number) => `Terendah (${count})`,
    monthlyIssuedNoDates:
      "Tanggal penerbitan CAPA belum tersedia dari API. Minta backend mengirimkan issued_at atau created_at.",
    monthlyIssuedPartialDates: (count: number) =>
      `${count} CAPA tidak memiliki tanggal terbit; grafik hanya menghitung data yang tersedia.`,
    monthlyIssuedEmpty: "Tidak ada CAPA terbit dalam 12 bulan terakhir.",
    viewDetails: "Rincian",
    hideDetails: "Tutup rincian",
    actions: "Tindakan",
    respondToCapa: "Isi tanggapan",
    reviseCapaResponse: "Revisi tanggapan",
    closeResponseForm: "Tutup form tanggapan",
    capaDetails: "Rincian CAPA",
    loadingDetails: "Memuat rincian CAPA...",
    detailsLoadFailed: "Rincian CAPA tidak dapat dimuat.",
    invalidDetailsResponse: "Respons rincian CAPA dari server tidak valid.",
    problemDescription: "Deskripsi masalah",
    attachments: "Lampiran",
    problemPhoto: "Foto temuan",
    supplierFile: "File jawaban supplier",
    openFile: "Buka file",
    openProblemPhoto: "Buka foto temuan",
    openSupplierFile: "Buka file jawaban supplier",
    openingFile: "Membuka file...",
    noDescription: "Tidak ada deskripsi.",
    noAttachments: "Belum ada file yang dilampirkan pada CAPA ini.",
    attachmentOpenFailed: "File tidak dapat dibuka.",
    invalidAttachmentUrl: "Alamat file tidak valid.",
    popupBlocked: "Browser memblokir tab file. Izinkan pop-up lalu coba lagi.",
    unsupportedFile: "Format ini akan diunduh karena tidak dapat ditampilkan di browser.",
    capaList: "Daftar CAPA",
    displayedCount: (count: number) => `${count} ditampilkan`,
    capaDescription: "Informasi temuan dan tindak lanjut yang terkait dengan akun Anda.",
    loading: "Memuat...",
    refresh: "Muat ulang",
    loadingCapas: "Memuat daftar CAPA...",
    noCapas: "Belum ada CAPA",
    noCapasDescription:
      "CAPA yang ditugaskan kepada perusahaan Anda akan muncul di halaman ini.",
    capaNumber: "No. CAPA",
    issueTopic: "Tema masalah",
    findingDate: "Tanggal temuan",
    status: "Status",
    closedStatus: "Ditutup",
    openStatus: "Terbuka",
    heroTitle: "Informasi supplier dalam satu portal.",
    heroDescription: "Masuk untuk melihat informasi dan pendingan CAPA Anda.",
    copyright: "© 2026 PT Kimpai Dyna Tube",
    supplierAccount: "AKUN SUPPLIER",
    loginTitle: "Masuk ke akun",
    loginDescription: "Gunakan email dan kata sandi yang terdaftar.",
    email: "Email",
    password: "Kata sandi",
    passwordPlaceholder: "Masukkan kata sandi",
    checking: "Memeriksa...",
    login: "Masuk",
    registrationPrompt: "Belum punya akun?",
    contactKpdt: "Hubungi tim KPDT.",
    logout: "Keluar",
    supplier: "Supplier",
  },
  en: {
    language: "Select language",
    languageLabel: "Language",
    indonesianLanguage: "Indonesian",
    englishLanguage: "English",
    apiNotConfigured:
      "The API address is not configured. Set NEXT_PUBLIC_API_BASE_URL, then restart the portal.",
    apiInvalidUrl: "NEXT_PUBLIC_API_BASE_URL is not a valid URL.",
    apiMustUseHttp: "The API address must use HTTP or HTTPS.",
    apiMustUseHttps: "The production portal can only connect to the API over HTTPS.",
    sessionExpired: "Your session has expired. Please sign in again.",
    sessionRestoreFailed: "The saved session could not be restored. Please sign in again.",
    sessionStorageUnavailable:
      "Your browser could not save the session. You may need to sign in again after refreshing.",
    restoringSession: "Restoring your session...",
    cannotReachApi:
      "Unable to reach the CAPA API. Check the API address, connection, and CORS configuration.",
    invalidCapaResponse: "The server returned an invalid CAPA list response.",
    capaLoadFailed: (status: number) => `Failed to load CAPA list (HTTP ${status}).`,
    invalidCapaFormat: "The CAPA list response has an unexpected format.",
    cannotReachBackend:
      "Unable to reach the backend. Check the API address, connection, and CORS configuration.",
    invalidLoginResponse: "The server returned an invalid login response.",
    invalidCredentials: "The email or password is incorrect.",
    loginFailed: (status: number) => `Sign-in failed (HTTP ${status}).`,
    invalidLoginFormat: "The login response has an unexpected format.",
    invalidTokenExpiry: "The server returned a token with an invalid expiration time.",
    otpTitle: "Verify your email",
    otpDescription: (email: string) =>
      `Enter the 6-digit code sent to ${email}. The code expires in 5 minutes.`,
    otpLabel: "One-time code",
    otpPlaceholder: "6 digits",
    otpVerify: "Verify and sign in",
    otpResend: "Resend code",
    otpResending: "Sending code...",
    otpSent: "A new code was sent to your registered email.",
    otpBack: "Back to sign in",
    logoutNotConfirmed:
      "Your portal session was cleared, but the server did not confirm sign-out.",
    cannotReachBackendForLogout:
      "Your portal session was cleared, but the server could not be reached to sign out.",
    logoutFailed: (status: number) =>
      `Your portal session was cleared, but the server did not confirm sign-out (HTTP ${status}).`,
    supplierPortal: "SUPPLIER PORTAL",
    supplierWorkspace: "SUPPLIER WORKSPACE",
    welcome: "Welcome,",
    dashboardDescription: "Track your CAPA status and follow-up in one place.",
    summary: "CAPA summary",
    loadedList: "LOADED CAPA LIST",
    displayedCapas: "CAPAs displayed",
    followUpNeeded: "FOLLOW-UP NEEDED",
    notClosed: "Not closed",
    completed: "COMPLETED",
    closedCapas: "Closed CAPAs",
    statusChartTitle: "CAPA status chart",
    statusChartDescription:
      "Status breakdown for the CAPAs currently displayed.",
    statusChartAccessibility: (open: number, closed: number) =>
      `CAPA status chart: ${open} not closed, ${closed} closed.`,
    statusChartEmpty: "The chart will populate when CAPA data is available.",
    statusChartLoading: "Loading chart data...",
    monthlyIssuedTitle: "CAPAs issued per month",
    monthlyIssuedDescription:
      "CAPAs issued in each of the last 12 months, based on the issue date.",
    monthlyIssuedAxisLabel: "CAPAs issued",
    monthlyIssuedTotal: (count: number) => `${count} CAPAs`,
    monthlyIssuedAccessibility: (summary: string) =>
      `CAPA issuance by month: ${summary}.`,
    monthlyIssuedPeak: (count: number) => `Peak (${count})`,
    monthlyIssuedLowest: (count: number) => `Lowest (${count})`,
    monthlyIssuedNoDates:
      "CAPA issue dates are not available from the API. Ask the backend to send issued_at or created_at.",
    monthlyIssuedPartialDates: (count: number) =>
      `${count} CAPAs have no issue date; the chart counts only available dates.`,
    monthlyIssuedEmpty: "No CAPAs were issued in the last 12 months.",
    viewDetails: "Details",
    hideDetails: "Hide details",
    actions: "Action",
    respondToCapa: "Respond to CAPA",
    reviseCapaResponse: "Revise response",
    closeResponseForm: "Close response form",
    capaDetails: "CAPA details",
    loadingDetails: "Loading CAPA details...",
    detailsLoadFailed: "CAPA details could not be loaded.",
    invalidDetailsResponse: "The server returned an invalid CAPA details response.",
    problemDescription: "Problem description",
    attachments: "Attachments",
    problemPhoto: "Finding photo",
    supplierFile: "Supplier response file",
    openFile: "Open file",
    openProblemPhoto: "Open finding photo",
    openSupplierFile: "Open supplier response file",
    openingFile: "Opening file...",
    noDescription: "No description provided.",
    noAttachments: "No files are attached to this CAPA.",
    attachmentOpenFailed: "The file could not be opened.",
    invalidAttachmentUrl: "The file URL is invalid.",
    popupBlocked: "Your browser blocked the file tab. Allow pop-ups and try again.",
    unsupportedFile: "This format will be downloaded because it cannot be previewed in the browser.",
    capaList: "CAPA list",
    displayedCount: (count: number) => `${count} displayed`,
    capaDescription: "Findings and follow-up information associated with your account.",
    loading: "Loading...",
    refresh: "Refresh",
    loadingCapas: "Loading CAPA list...",
    noCapas: "No CAPAs yet",
    noCapasDescription:
      "CAPAs assigned to your company will appear on this page.",
    capaNumber: "CAPA no.",
    issueTopic: "Issue topic",
    findingDate: "Finding date",
    status: "Status",
    closedStatus: "Closed",
    openStatus: "Open",
    heroTitle: "Supplier information in one place.",
    heroDescription: "Sign in to view your information and pending CAPAs.",
    copyright: "© 2026 PT Kimpai Dyna Tube",
    supplierAccount: "SUPPLIER ACCOUNT",
    loginTitle: "Sign in to your account",
    loginDescription: "Use your registered email and password.",
    email: "Email",
    password: "Password",
    passwordPlaceholder: "Enter your password",
    checking: "Checking...",
    login: "Sign in",
    registrationPrompt: "Don't have an account?",
    contactKpdt: "Contact the KPDT team.",
    logout: "Sign out",
    supplier: "Supplier",
  },
} as const;

type Language = keyof typeof translations;

const languageStorageKey = "capa-portal-language";
const languageChangeEvent = "capa-portal-language-change";
const supplierSessionStorageKey = "capa-supplier-session";
const supplierSessionChangeEvent = "capa-supplier-session-change";
const serverSupplierSessionSnapshot: SupplierSessionSnapshot = {
  ready: false,
  session: null,
  storageError: null,
  needsLoad: false,
};
let cachedSupplierSessionSnapshot: SupplierSessionSnapshot | null = null;

function subscribeToLanguagePreference(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(languageChangeEvent, onChange);

  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(languageChangeEvent, onChange);
  };
}

function getLanguagePreference(): Language {
  return window.localStorage.getItem(languageStorageKey) === "en" ? "en" : "id";
}

function getServerLanguagePreference(): Language {
  return "id";
}

function saveLanguagePreference(language: Language) {
  window.localStorage.setItem(languageStorageKey, language);
  window.dispatchEvent(new Event(languageChangeEvent));
}

function LanguageSwitcher({
  language,
  onChange,
}: {
  language: Language;
  onChange: (language: Language) => void;
}) {
  const text = translations[language];

  return (
    <label className="language-switcher">
      <span>{text.languageLabel}</span>
      <select
        aria-label={text.language}
        value={language}
        onChange={(event) => {
          const selectedLanguage = event.currentTarget.value;
          if (selectedLanguage === "id" || selectedLanguage === "en") {
            onChange(selectedLanguage);
          }
        }}
      >
        <option value="id">{text.indonesianLanguage}</option>
        <option value="en">{text.englishLanguage}</option>
      </select>
    </label>
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function resolveApiBaseUrl(language: Language): ApiConfig {
  const text = translations[language];
  const configuredUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (!configuredUrl) {
    return { error: text.apiNotConfigured };
  }

  const isSameOriginPath =
    configuredUrl.startsWith("/") && !configuredUrl.startsWith("//");
  let url: URL;
  try {
    url = isSameOriginPath
      ? new URL(configuredUrl, "https://capa.invalid")
      : new URL(configuredUrl);
  } catch {
    return { error: text.apiInvalidUrl };
  }

  if (
    isSameOriginPath &&
    (url.origin !== "https://capa.invalid" || url.search || url.hash)
  ) {
    return { error: text.apiInvalidUrl };
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { error: text.apiMustUseHttp };
  }
  if (
    process.env.NODE_ENV === "production" &&
    (isSameOriginPath
      ? typeof window !== "undefined" && window.location.protocol !== "https:"
      : url.protocol !== "https:")
  ) {
    return { error: text.apiMustUseHttps };
  }

  return {
    url: isSameOriginPath
      ? url.pathname.replace(/\/+$/, "")
      : url.toString().replace(/\/+$/, ""),
  };
}

function getApiMessage(payload: unknown): string | null {
  return isRecord(payload) && typeof payload.message === "string"
    ? payload.message
    : null;
}

function parseLoginResponse(payload: unknown): SupplierSession | null {
  if (!isRecord(payload) || !isRecord(payload.supplier)) return null;
  if (
    typeof payload.expires_at !== "string" ||
    typeof payload.supplier.name !== "string" ||
    typeof payload.supplier.email !== "string"
  ) {
    return null;
  }

  return {
    expires_at: payload.expires_at,
    supplier: {
      name: payload.supplier.name,
      email: payload.supplier.email,
    },
  };
}

function getSupplierSessionSnapshot(): SupplierSessionSnapshot {
  if (cachedSupplierSessionSnapshot) return cachedSupplierSessionSnapshot;

  let serializedSession: string | null;
  try {
    serializedSession = window.sessionStorage.getItem(supplierSessionStorageKey);
  } catch {
    cachedSupplierSessionSnapshot = {
      ready: true,
      session: null,
      storageError: "unavailable",
      needsLoad: false,
    };
    return cachedSupplierSessionSnapshot;
  }

  if (!serializedSession) {
    cachedSupplierSessionSnapshot = {
      ready: true,
      session: null,
      storageError: null,
      needsLoad: false,
    };
    return cachedSupplierSessionSnapshot;
  }

  let payload: unknown;
  try {
    payload = JSON.parse(serializedSession);
  } catch {
    cachedSupplierSessionSnapshot = {
      ready: true,
      session: null,
      storageError: "invalid",
      needsLoad: false,
    };
    return cachedSupplierSessionSnapshot;
  }

  const session = parseLoginResponse(payload);
  let storageError: SupplierSessionSnapshot["storageError"] = null;
  if (session) {
    try {
      window.sessionStorage.setItem(
        supplierSessionStorageKey,
        JSON.stringify(session),
      );
    } catch {
      storageError = "unavailable";
    }
  }
  cachedSupplierSessionSnapshot = {
    ready: true,
    session,
    storageError:
      session && !Number.isNaN(Date.parse(session.expires_at))
        ? storageError
        : "invalid",
    needsLoad:
      session !== null && !Number.isNaN(Date.parse(session.expires_at)),
  };
  return cachedSupplierSessionSnapshot;
}

function subscribeToSupplierSession(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(supplierSessionChangeEvent, onChange);

  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(supplierSessionChangeEvent, onChange);
  };
}

function getServerSupplierSessionSnapshot(): SupplierSessionSnapshot {
  return serverSupplierSessionSnapshot;
}

function storeSupplierSession(session: SupplierSession): boolean {
  let storageError: SupplierSessionSnapshot["storageError"] = null;
  try {
    window.sessionStorage.setItem(
      supplierSessionStorageKey,
      JSON.stringify(session),
    );
  } catch {
    storageError = "unavailable";
  }

  cachedSupplierSessionSnapshot = {
    ready: true,
    session,
    storageError,
    needsLoad: false,
  };
  window.dispatchEvent(new Event(supplierSessionChangeEvent));
  return storageError === null;
}

function removeStoredSupplierSession(): boolean {
  let storageError: SupplierSessionSnapshot["storageError"] = null;
  try {
    window.sessionStorage.removeItem(supplierSessionStorageKey);
  } catch {
    storageError = "unavailable";
  }

  cachedSupplierSessionSnapshot = {
    ready: true,
    session: null,
    storageError,
    needsLoad: false,
  };
  window.dispatchEvent(new Event(supplierSessionChangeEvent));
  return storageError === null;
}

function markStoredSupplierSessionLoaded() {
  const snapshot = cachedSupplierSessionSnapshot ?? getSupplierSessionSnapshot();
  if (!snapshot.needsLoad) return;

  cachedSupplierSessionSnapshot = { ...snapshot, needsLoad: false };
  window.dispatchEvent(new Event(supplierSessionChangeEvent));
}

function parseCapaResponse(payload: unknown): Capa[] | null {
  if (!isRecord(payload) || !Array.isArray(payload.data)) return null;

  const isCapa = (item: unknown): item is Capa =>
    isRecord(item) &&
    (typeof item.id === "number" || typeof item.id === "string") &&
    typeof item.no_capa === "string" &&
    typeof item.tema_masalah === "string" &&
    typeof item.tanggal_temuan === "string" &&
    typeof item.status === "string" &&
    (item.issued_at === undefined || isNullableString(item.issued_at)) &&
    (item.created_at === undefined || isNullableString(item.created_at));

  return payload.data.every(isCapa) ? payload.data : null;
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function getCapaIssuedDate(capa: Capa): Date | null {
  for (const value of [capa.issued_at, capa.created_at, capa.tanggal_temuan]) {
    if (typeof value !== "string" || value.trim() === "") continue;
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date;
  }
  return null;
}

const responseValueFields = [
  "nama_produk",
  "no_lot",
  "tanggal_produksi_shift",
  "no_mesin_line",
  "history_man",
  "history_machine",
  "history_method",
  "history_mold",
  "history_material",
  "history_env",
  "containment_action",
  "root_cause_category",
  "why_1",
  "why_2",
  "why_3",
  "why_4",
  "why_5",
  "kondisi_std",
  "kondisi_act",
  "verifikasi",
  "kesimpulan_verifikasi",
  "root_cause",
  "corrective_action",
  "preventive_action",
  "val_hasil_ca",
  "val_status_ca",
  "val_pic_ca",
  "val_hasil_pa",
  "val_status_pa",
  "val_pic_pa",
  "doc_types",
  "deskripsi_dokumen",
  "doc_plan_date",
  "doc_act_date",
  "control_chart",
  "team_celebration",
  "pic_supplier",
  "tanggal_implementasi",
] as const;

function parseCapaDetails(payload: unknown): CapaDetails | null {
  if (!isRecord(payload) || !isRecord(payload.data)) return null;

  const capa = parseCapaResponse({ data: [payload.data] })?.[0];
  const details = payload.data;
  if (
    !capa ||
    !isNullableString(details.deskripsi_masalah) ||
    !isNullableString(details.foto_masalah_url) ||
    !isNullableString(details.file_supplier_url)
  ) {
    return null;
  }

  const responseValues: Record<string, string | null> = {};
  for (const field of responseValueFields) {
    const value = details[field];
    if (value !== undefined && !isNullableString(value)) return null;
    responseValues[field] = typeof value === "string" ? value : null;
  }

  return {
    ...capa,
    deskripsi_masalah: details.deskripsi_masalah,
    foto_masalah_url: details.foto_masalah_url,
    file_supplier_url: details.file_supplier_url,
    responseValues,
  };
}

function isSessionExpired(expiresAt: string): boolean {
  return Date.parse(expiresAt) <= Date.now();
}

function formatDate(value: string, language: Language): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat(language === "id" ? "id-ID" : "en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatCapaStatus(value: string, language: Language): string {
  if (language === "en") return value;

  const status = value.trim().toLowerCase();
  if (status === "closed") return translations[language].closedStatus;
  if (status === "open") return translations[language].openStatus;
  return value;
}

export default function Home() {
  const language = useSyncExternalStore(
    subscribeToLanguagePreference,
    getLanguagePreference,
    getServerLanguagePreference,
  );
  const sessionSnapshot = useSyncExternalStore(
    subscribeToSupplierSession,
    getSupplierSessionSnapshot,
    getServerSupplierSessionSnapshot,
  );
  const session = sessionSnapshot.session;
  const isRestoringSession = !sessionSnapshot.ready;
  const sessionStorageMessage =
    sessionSnapshot.storageError === "invalid"
      ? translations[language].sessionRestoreFailed
      : sessionSnapshot.storageError === "unavailable"
        ? translations[language].sessionStorageUnavailable
        : null;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otpChallengeId, setOtpChallengeId] = useState<string | null>(null);
  const [otpEmailHint, setOtpEmailHint] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [capas, setCapas] = useState<Capa[]>([]);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginNotice, setLoginNotice] = useState<string | null>(null);
  const [isResendingOtp, setIsResendingOtp] = useState(false);
  const [capaError, setCapaError] = useState<string | null>(null);
  const [expandedCapaId, setExpandedCapaId] = useState<Capa["id"] | null>(null);
  const [responseFormCapaId, setResponseFormCapaId] = useState<Capa["id"] | null>(null);
  const [capaDetails, setCapaDetails] = useState<CapaDetails | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [attachmentNotice, setAttachmentNotice] = useState<string | null>(null);
  const [isOpeningAttachment, setIsOpeningAttachment] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingCapas, setIsLoadingCapas] = useState(false);
  const didLoadStoredSession = useRef(false);
  const text = translations[language];
  const sessionPersistenceWarning = session ? sessionStorageMessage : null;
  const visibleLoginError =
    loginError ?? (!session ? sessionStorageMessage : null);

  const clearPersistedSession = useCallback(() => {
    removeStoredSupplierSession();
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const loadCapas = useCallback(async (
    activeSession: SupplierSession,
    apiConfig: ApiConfig,
  ) => {
    if ("error" in apiConfig) {
      setCapaError(apiConfig.error);
      return;
    }

    if (Date.parse(activeSession.expires_at) <= Date.now()) {
      clearPersistedSession();
      setCapas([]);
      setExpandedCapaId(null);
      setResponseFormCapaId(null);
      setCapaDetails(null);
      setLoginError(text.sessionExpired);
      return;
    }

    setIsLoadingCapas(true);
    setCapaError(null);

    try {
      let response: Response;
      try {
        response = await fetch(`${apiConfig.url}/api/supplier/capas`, {
          headers: {
            Accept: "application/json",
          },
          cache: "no-store",
          credentials: "include",
        });
      } catch {
        setCapaError(text.cannotReachApi);
        return;
      }

      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        setCapaError(text.invalidCapaResponse);
        return;
      }

      if (response.status === 401) {
        clearPersistedSession();
        setCapas([]);
        setExpandedCapaId(null);
        setResponseFormCapaId(null);
        setCapaDetails(null);
        setLoginError(text.sessionExpired);
        return;
      }
      if (!response.ok) {
        setCapaError(
          getApiMessage(payload) ?? text.capaLoadFailed(response.status),
        );
        return;
      }

      const capaList = parseCapaResponse(payload);
      if (!capaList) {
        setCapaError(text.invalidCapaFormat);
        return;
      }

      setCapas(capaList);
    } finally {
      setIsLoadingCapas(false);
    }
  }, [clearPersistedSession, text]);

  useEffect(() => {
    if (
      !session ||
      !sessionSnapshot.needsLoad ||
      didLoadStoredSession.current
    ) {
      return;
    }

    didLoadStoredSession.current = true;
    markStoredSupplierSessionLoaded();
    void loadCapas(session, resolveApiBaseUrl(language));
  }, [language, loadCapas, session, sessionSnapshot.needsLoad]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginError(null);
    setLoginNotice(null);

    const apiConfig = resolveApiBaseUrl(language);
    if ("error" in apiConfig) {
      setLoginError(apiConfig.error);
      return;
    }

    setIsSubmitting(true);
    let response: Response;
    try {
      response = await fetch(`${apiConfig.url}/api/supplier/capas/login`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "X-CAPA-Auth-Mode": "cookie",
        },
        body: JSON.stringify({ email, password }),
        credentials: "include",
      });
    } catch {
      setIsSubmitting(false);
      setLoginError(text.cannotReachBackend);
      return;
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      setIsSubmitting(false);
      setLoginError(text.invalidLoginResponse);
      return;
    }
    setIsSubmitting(false);

    if (!response.ok) {
      setLoginError(
        getApiMessage(payload) ??
          (response.status === 401
            ? text.invalidCredentials
            : text.loginFailed(response.status)),
      );
      return;
    }

    const authenticatedSupplier = parseLoginResponse(payload);
    if (authenticatedSupplier) {
      if (
        Number.isNaN(Date.parse(authenticatedSupplier.expires_at)) ||
        Date.parse(authenticatedSupplier.expires_at) <= Date.now()
      ) {
        setLoginError(text.invalidTokenExpiry);
        return;
      }

      setPassword("");
      setOtpCode("");
      storeSupplierSession(authenticatedSupplier);
      await loadCapas(authenticatedSupplier, apiConfig);
      return;
    }

    if (
      !isRecord(payload) ||
      typeof payload.challenge_id !== "string" ||
      typeof payload.email_hint !== "string"
    ) {
      setLoginError(text.invalidLoginFormat);
      return;
    }

    setPassword("");
    setOtpCode("");
    setOtpChallengeId(payload.challenge_id);
    setOtpEmailHint(payload.email_hint);
    setLoginNotice(text.otpDescription(payload.email_hint));
  }

  async function handleVerifyOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!otpChallengeId) return;
    setLoginError(null);
    setLoginNotice(null);

    const apiConfig = resolveApiBaseUrl(language);
    if ("error" in apiConfig) {
      setLoginError(apiConfig.error);
      return;
    }

    setIsSubmitting(true);
    let response: Response;
    try {
      response = await fetch(
        `${apiConfig.url}/api/supplier/capas/login/verify-otp`,
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "X-CAPA-Auth-Mode": "cookie",
          },
          body: JSON.stringify({ challenge_id: otpChallengeId, code: otpCode }),
          credentials: "include",
        },
      );
    } catch {
      setIsSubmitting(false);
      setLoginError(text.cannotReachBackend);
      return;
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      setIsSubmitting(false);
      setLoginError(text.invalidLoginResponse);
      return;
    }
    setIsSubmitting(false);

    if (!response.ok) {
      setLoginError(getApiMessage(payload) ?? text.loginFailed(response.status));
      return;
    }

    const authenticatedSupplier = parseLoginResponse(payload);
    if (!authenticatedSupplier) {
      setLoginError(text.invalidLoginFormat);
      return;
    }
    if (
      Number.isNaN(Date.parse(authenticatedSupplier.expires_at)) ||
      Date.parse(authenticatedSupplier.expires_at) <= Date.now()
    ) {
      setLoginError(text.invalidTokenExpiry);
      return;
    }

    setOtpChallengeId(null);
    setOtpCode("");
    storeSupplierSession(authenticatedSupplier);
    await loadCapas(authenticatedSupplier, apiConfig);
  }

  async function handleResendOtp() {
    if (!otpChallengeId || isResendingOtp) return;
    setLoginError(null);
    setLoginNotice(null);
    setIsResendingOtp(true);

    const apiConfig = resolveApiBaseUrl(language);
    if ("error" in apiConfig) {
      setLoginError(apiConfig.error);
      setIsResendingOtp(false);
      return;
    }

    try {
      const response = await fetch(
        `${apiConfig.url}/api/supplier/capas/login/resend-otp`,
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "X-CAPA-Auth-Mode": "cookie",
          },
          body: JSON.stringify({ challenge_id: otpChallengeId }),
          credentials: "include",
        },
      );
      const payload: unknown = await response.json();
      if (!response.ok) {
        setLoginError(getApiMessage(payload) ?? text.loginFailed(response.status));
        return;
      }

      if (isRecord(payload) && typeof payload.email_hint === "string") {
        setOtpEmailHint(payload.email_hint);
      }
      setLoginNotice(text.otpSent);
    } catch {
      setLoginError(text.cannotReachBackend);
    } finally {
      setIsResendingOtp(false);
    }
  }

  async function handleRefreshCapas() {
    if (!session) return;

    setExpandedCapaId(null);
    setResponseFormCapaId(null);
    setCapaDetails(null);
    setDetailsError(null);
    setAttachmentError(null);
    setAttachmentNotice(null);

    await loadCapas(session, resolveApiBaseUrl(language));
  }

  async function handleToggleCapaDetails(capa: Capa) {
    if (isLoadingDetails) return;
    if (expandedCapaId === capa.id) {
      setExpandedCapaId(null);
      setResponseFormCapaId(null);
      setCapaDetails(null);
      setDetailsError(null);
      setAttachmentError(null);
      setAttachmentNotice(null);
      return;
    }
    if (!session) return;

    setExpandedCapaId(capa.id);
    setResponseFormCapaId(null);
    setCapaDetails(null);
    setDetailsError(null);
    setAttachmentError(null);
    setAttachmentNotice(null);

    if (isSessionExpired(session.expires_at)) {
      clearPersistedSession();
      setCapas([]);
      setExpandedCapaId(null);
      setResponseFormCapaId(null);
      setCapaDetails(null);
      setLoginError(text.sessionExpired);
      return;
    }

    const apiConfig = resolveApiBaseUrl(language);
    if ("error" in apiConfig) {
      setDetailsError(apiConfig.error);
      return;
    }

    setIsLoadingDetails(true);
    try {
      let response: Response;
      try {
        response = await fetch(
          `${apiConfig.url}/api/supplier/capas/${encodeURIComponent(String(capa.id))}`,
          {
            headers: {
              Accept: "application/json",
            },
            cache: "no-store",
            credentials: "include",
          },
        );
      } catch {
        setDetailsError(text.cannotReachApi);
        return;
      }

      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        setDetailsError(text.invalidDetailsResponse);
        return;
      }

      if (response.status === 401) {
        clearPersistedSession();
        setCapas([]);
        setExpandedCapaId(null);
        setResponseFormCapaId(null);
        setCapaDetails(null);
        setLoginError(text.sessionExpired);
        return;
      }
      if (!response.ok) {
        setDetailsError(getApiMessage(payload) ?? text.detailsLoadFailed);
        return;
      }

      const details = parseCapaDetails(payload);
      if (!details) {
        setDetailsError(text.invalidDetailsResponse);
        return;
      }

      setCapaDetails(details);
    } finally {
      setIsLoadingDetails(false);
    }
  }

  async function handleOpenCapaAttachment(
    attachmentUrl: string,
    type: CapaAttachmentType,
    capaId: Capa["id"],
    capaNumber: string,
  ) {
    if (!session || isOpeningAttachment) return;
    setAttachmentError(null);
    setAttachmentNotice(null);

    if (isSessionExpired(session.expires_at)) {
      clearPersistedSession();
      setCapas([]);
      setExpandedCapaId(null);
      setResponseFormCapaId(null);
      setCapaDetails(null);
      setLoginError(text.sessionExpired);
      return;
    }

    const apiConfig = resolveApiBaseUrl(language);
    if ("error" in apiConfig) {
      setAttachmentError(apiConfig.error);
      return;
    }

    const apiBase = new URL(apiConfig.url, window.location.origin);
    let fileUrl: URL;
    try {
      fileUrl = new URL(attachmentUrl, apiBase);
    } catch {
      setAttachmentError(text.invalidAttachmentUrl);
      return;
    }
    if (
      fileUrl.origin !== apiBase.origin ||
      fileUrl.pathname !==
        new URL(
          `${apiConfig.url}/api/supplier/capas/${encodeURIComponent(String(capaId))}/attachments/${type}`,
          window.location.origin,
        ).pathname ||
      fileUrl.search ||
      fileUrl.hash
    ) {
      setAttachmentError(text.invalidAttachmentUrl);
      return;
    }

    const fileWindow = window.open("about:blank", "_blank");
    if (!fileWindow) {
      setAttachmentError(text.popupBlocked);
      return;
    }
    fileWindow.opener = null;
    setIsOpeningAttachment(true);

    try {
      let response: Response;
      try {
        response = await fetch(fileUrl, {
          headers: {
            Accept: "*/*",
          },
          cache: "no-store",
          credentials: "include",
        });
      } catch {
        fileWindow.close();
        setAttachmentError(text.cannotReachApi);
        return;
      }

      if (response.status === 401) {
        fileWindow.close();
        clearPersistedSession();
        setCapas([]);
        setExpandedCapaId(null);
        setResponseFormCapaId(null);
        setCapaDetails(null);
        setLoginError(text.sessionExpired);
        return;
      }
      if (!response.ok) {
        fileWindow.close();
        setAttachmentError(`${text.attachmentOpenFailed} (HTTP ${response.status}).`);
        return;
      }

      let blob: Blob;
      try {
        blob = await response.blob();
      } catch {
        fileWindow.close();
        setAttachmentError(text.attachmentOpenFailed);
        return;
      }

      const contentType = (response.headers.get("content-type") ?? "")
        .split(";")[0]
        .trim()
        .toLowerCase();
      const objectUrl = URL.createObjectURL(blob);
      if (
        contentType === "application/pdf" ||
        ["image/jpeg", "image/png", "image/gif", "image/webp", "image/bmp"].includes(
          contentType,
        )
      ) {
        fileWindow.location.replace(objectUrl);
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
        return;
      }

      fileWindow.close();
      const extensions: Record<string, string> = {
        "application/msword": ".doc",
        "application/vnd.ms-excel": ".xls",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
          ".docx",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
          ".xlsx",
        "text/csv": ".csv",
        "text/plain": ".txt",
      };
      const safeCapaNumber = capaNumber.replace(/[^a-zA-Z0-9._-]+/g, "_");
      const downloadLink = document.createElement("a");
      downloadLink.href = objectUrl;
      downloadLink.download = `${safeCapaNumber}-${type}${extensions[contentType] ?? ""}`;
      document.body.append(downloadLink);
      downloadLink.click();
      downloadLink.remove();
      setAttachmentNotice(text.unsupportedFile);
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } finally {
      setIsOpeningAttachment(false);
    }
  }

  async function handleLogout() {
    if (!session) return;

    const storedSessionRemoved = removeStoredSupplierSession();
    setCapas([]);
    setExpandedCapaId(null);
    setResponseFormCapaId(null);
    setCapaDetails(null);
    setDetailsError(null);
    setAttachmentError(null);
    setAttachmentNotice(null);
    setLoginError(
      storedSessionRemoved ? null : text.sessionStorageUnavailable,
    );

    const apiConfig = resolveApiBaseUrl(language);
    if ("error" in apiConfig) {
      setLoginError(text.logoutNotConfirmed);
      return;
    }

    let response: Response;
    try {
      response = await fetch(`${apiConfig.url}/api/supplier/capas/logout`, {
        method: "POST",
        headers: {
          Accept: "application/json",
        },
        credentials: "include",
      });
    } catch {
      setLoginError(text.cannotReachBackendForLogout);
      return;
    }

    if (!response.ok) {
      setLoginError(
        getApiMessage(await response.json().catch(() => null)) ??
          text.logoutFailed(response.status),
      );
    }
  }

  if (isRestoringSession) {
    return (
      <main className="supplier-page">
        <div className="capa-empty-state" role="status">
          <span className="capa-loading-spinner" aria-hidden="true" />
          <p>{text.restoringSession}</p>
        </div>
      </main>
    );
  }

  if (session) {
    const closedCapaCount = capas.filter(
      (capa) => capa.status.trim().toLowerCase() === "closed",
    ).length;
    const openCapaCount = capas.length - closedCapaCount;
    const supplierInitial = session.supplier.name.trim().charAt(0).toUpperCase() || "S";
    const chartCircumference = 2 * Math.PI * 48;
    const openChartLength =
      capas.length === 0 ? 0 : (openCapaCount / capas.length) * chartCircumference;
    const closedChartLength =
      capas.length === 0 ? 0 : (closedCapaCount / capas.length) * chartCircumference;
    const responseApiConfig = resolveApiBaseUrl(language);
    const currentDate = new Date();
    const issuedMonthCounts = new Map<string, number>();
    let missingIssuedDateCount = 0;
    for (const capa of capas) {
      const issuedDate = getCapaIssuedDate(capa);
      if (!issuedDate) {
        missingIssuedDateCount += 1;
        continue;
      }

      const monthKey = `${issuedDate.getUTCFullYear()}-${String(
        issuedDate.getUTCMonth() + 1,
      ).padStart(2, "0")}`;
      issuedMonthCounts.set(monthKey, (issuedMonthCounts.get(monthKey) ?? 0) + 1);
    }
    const monthlyIssuedData = Array.from({ length: 12 }, (_, index) => {
      const monthDate = new Date(
        Date.UTC(currentDate.getUTCFullYear(), currentDate.getUTCMonth() - 11 + index, 1),
      );
      const monthKey = `${monthDate.getUTCFullYear()}-${String(
        monthDate.getUTCMonth() + 1,
      ).padStart(2, "0")}`;
      return {
        key: monthKey,
        label: new Intl.DateTimeFormat(language === "id" ? "id-ID" : "en-US", {
          month: "short",
          year: "2-digit",
          timeZone: "UTC",
        }).format(monthDate),
        count: issuedMonthCounts.get(monthKey) ?? 0,
      };
    });
    const monthlyIssuedTotal = monthlyIssuedData.reduce(
      (total, month) => total + month.count,
      0,
    );
    const maxMonthlyIssuedCount = Math.max(
      0,
      ...monthlyIssuedData.map((month) => month.count),
    );
    const monthlyChartWidth = 800;
    const monthlyChartHeight = 320;
    const monthlyChartLeft = 56;
    const monthlyChartRight = 20;
    const monthlyChartTop = 18;
    const monthlyChartBottom = 270;
    const monthlyChartPlotWidth =
      monthlyChartWidth - monthlyChartLeft - monthlyChartRight;
    const monthlyChartPlotHeight = monthlyChartBottom - monthlyChartTop;
    const monthlyChartTickStep = Math.max(1, Math.ceil(maxMonthlyIssuedCount / 4));
    const monthlyChartScaleMax = monthlyChartTickStep * 4;
    const monthlyChartPoints = monthlyIssuedData.map((month, index) => ({
      ...month,
      x:
        monthlyChartLeft +
        (index / (monthlyIssuedData.length - 1)) * monthlyChartPlotWidth,
      y:
        monthlyChartBottom -
        (month.count / monthlyChartScaleMax) * monthlyChartPlotHeight,
    }));
    const monthlyChartLinePath = monthlyChartPoints
      .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
      .join(" ");
    const monthlyChartPeak = monthlyChartPoints.reduce((peak, point) =>
      point.count > peak.count ? point : peak,
    );
    const monthlyChartLowest = monthlyChartPoints
      .filter((point) => point.count > 0 && point.count < monthlyChartPeak.count)
      .reduce<typeof monthlyChartPoints[number] | null>(
        (lowest, point) =>
          lowest === null || point.count < lowest.count ? point : lowest,
        null,
      );
    const monthlyIssuedSummary = monthlyIssuedData
      .map((month) => `${month.label}: ${month.count}`)
      .join(", ");

    return (
      <main className="dashboard-page">
        <div className="dashboard-shell">
          <header className="dashboard-header">
            <div className="dashboard-brand">
              <div className="dashboard-brand-copy">
                <strong>PT Kimpai Dyna Tube</strong>
                <span>{text.supplierPortal}</span>
              </div>
            </div>
            <div className="dashboard-account">
              <span className="dashboard-avatar" aria-hidden="true">
                {supplierInitial}
              </span>
              <div className="dashboard-account-copy">
                <strong>{session.supplier.name}</strong>
                <span>{session.supplier.email}</span>
              </div>
              <LanguageSwitcher language={language} onChange={saveLanguagePreference} />
              <button type="button" className="logout-button" onClick={handleLogout}>
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path
                    d="M8 3.5H4.75A1.25 1.25 0 0 0 3.5 4.75v10.5a1.25 1.25 0 0 0 1.25 1.25H8m4-3 3.5-3.5L12 6.5m3.25 3.5H7.5"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {text.logout}
              </button>
            </div>
          </header>

          {sessionPersistenceWarning ? (
            <p className="api-error" role="alert">
              {sessionPersistenceWarning}
            </p>
          ) : null}

          <section className="dashboard-content">
            <section className="dashboard-hero" aria-labelledby="dashboard-heading">
              <div className="dashboard-hero-copy">
                <p className="dashboard-eyebrow">{text.supplierWorkspace}</p>
                <h1 id="dashboard-heading">
                  {text.welcome} <span>{session.supplier.name}</span>
                </h1>
                <p className="dashboard-hero-description">
                  {text.dashboardDescription}
                </p>
              </div>
              <div className="dashboard-hero-art" aria-hidden="true">
                <div className="dashboard-hero-orbit">
                  <div className="dashboard-hero-icon">
                    <svg viewBox="0 0 48 48" fill="none">
                      <path
                        d="M15 8.5h12l7 7v21A3.5 3.5 0 0 1 30.5 40h-15a3.5 3.5 0 0 1-3.5-3.5v-24A4 4 0 0 1 16 8.5Z"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M27 9v8h7M18 25h10M18 31h7"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="m27.5 34 2.5 2.5 5-6"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <span className="dashboard-orbit-dot" />
                </div>
                <div className="dashboard-art-label">
                  <span>CAPA</span>
                  <strong>{text.supplier}</strong>
                </div>
              </div>
            </section>

            <section className="dashboard-metrics" aria-label={text.summary}>
              <article className="dashboard-metric-card">
                <div className="dashboard-metric-top">
                  <span className="dashboard-metric-icon metric-icon-total" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none">
                      <path
                        d="M7 4.75h7.5L19 9.2v9.05A1.75 1.75 0 0 1 17.25 20h-10A1.75 1.75 0 0 1 5.5 18.25v-11A2.5 2.5 0 0 1 8 4.75Z"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M14 5v4.5h4.5M9 13h6M9 16.5h6"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <span className="dashboard-metric-caption">{text.loadedList}</span>
                </div>
                <strong className="dashboard-metric-value">{capas.length}</strong>
                <span className="dashboard-metric-label">{text.displayedCapas}</span>
              </article>

              <article className="dashboard-metric-card">
                <div className="dashboard-metric-top">
                  <span className="dashboard-metric-icon metric-icon-open" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="8.25" stroke="currentColor" strokeWidth="1.6" />
                      <path
                        d="M12 7.5v5l3.25 2"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <span className="dashboard-metric-caption">{text.followUpNeeded}</span>
                </div>
                <strong className="dashboard-metric-value">{openCapaCount}</strong>
                <span className="dashboard-metric-label">{text.notClosed}</span>
              </article>

              <article className="dashboard-metric-card">
                <div className="dashboard-metric-top">
                  <span className="dashboard-metric-icon metric-icon-closed" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none">
                      <path
                        d="M7 12.5 10.25 16 17.5 8.5"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <circle cx="12" cy="12" r="8.25" stroke="currentColor" strokeWidth="1.6" />
                    </svg>
                  </span>
                  <span className="dashboard-metric-caption">{text.completed}</span>
                </div>
                <strong className="dashboard-metric-value">{closedCapaCount}</strong>
                <span className="dashboard-metric-label">{text.closedCapas}</span>
              </article>
            </section>

            <section
              className="monthly-chart-panel"
              aria-labelledby="monthly-chart-heading"
            >
              <header className="status-chart-header">
                <div>
                  <h2 id="monthly-chart-heading">{text.monthlyIssuedTitle}</h2>
                  <p>{text.monthlyIssuedDescription}</p>
                </div>
                <span className="status-chart-total">
                  {text.monthlyIssuedTotal(monthlyIssuedTotal)}
                </span>
              </header>

              <div
                className="monthly-chart-scroll"
                role="img"
                aria-label={text.monthlyIssuedAccessibility(monthlyIssuedSummary)}
              >
                <svg
                  className="monthly-chart-svg"
                  viewBox={`0 0 ${monthlyChartWidth} ${monthlyChartHeight}`}
                  width={monthlyChartWidth}
                  height={monthlyChartHeight}
                  aria-hidden="true"
                >
                  <text
                    x="16"
                    y="144"
                    transform="rotate(-90 16 144)"
                    textAnchor="middle"
                    fill="#63747b"
                    fontSize="12"
                  >
                    {text.monthlyIssuedAxisLabel}
                  </text>
                  {Array.from({ length: 5 }, (_, index) => {
                    const value = monthlyChartTickStep * index;
                    const y =
                      monthlyChartBottom -
                      (value / monthlyChartScaleMax) * monthlyChartPlotHeight;
                    return (
                      <g key={value}>
                        <line
                          x1={monthlyChartLeft}
                          y1={y}
                          x2={monthlyChartWidth - monthlyChartRight}
                          y2={y}
                          stroke="#dce4e5"
                          strokeWidth="1"
                        />
                        <text
                          x={monthlyChartLeft - 10}
                          y={y + 4}
                          textAnchor="end"
                          fill="#63747b"
                          fontSize="12"
                        >
                          {value}
                        </text>
                      </g>
                    );
                  })}
                  {monthlyChartPoints.map((point) => (
                    <line
                      key={`grid-${point.key}`}
                      x1={point.x}
                      y1={monthlyChartTop}
                      x2={point.x}
                      y2={monthlyChartBottom}
                      stroke="#e5eaeb"
                      strokeWidth="1"
                    />
                  ))}
                  <line
                    x1={monthlyChartLeft}
                    y1={monthlyChartBottom}
                    x2={monthlyChartWidth - monthlyChartRight}
                    y2={monthlyChartBottom}
                    stroke="#aab7bb"
                    strokeWidth="1"
                  />
                  <path
                    d={monthlyChartLinePath}
                    fill="none"
                    stroke="#3568ff"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {monthlyChartPoints.map((point) => (
                    <g key={`point-${point.key}`}>
                      <circle
                        cx={point.x}
                        cy={point.y}
                        r="4.5"
                        fill="#3568ff"
                        stroke="#fff"
                        strokeWidth="1.5"
                      />
                      <text
                        x={point.x}
                        y={monthlyChartBottom + 24}
                        textAnchor="middle"
                        fill="#63747b"
                        fontSize="11"
                      >
                        {point.label}
                      </text>
                    </g>
                  ))}
                  {maxMonthlyIssuedCount > 0 ? (
                    <text
                      x={monthlyChartPeak.x > monthlyChartWidth - 150
                        ? monthlyChartPeak.x - 10
                        : monthlyChartPeak.x + 10}
                      y={Math.max(monthlyChartTop + 14, monthlyChartPeak.y - 10)}
                      textAnchor={
                        monthlyChartPeak.x > monthlyChartWidth - 150 ? "end" : "start"
                      }
                      fill="#344b57"
                      fontSize="12"
                      fontWeight="600"
                    >
                      {text.monthlyIssuedPeak(monthlyChartPeak.count)}
                    </text>
                  ) : null}
                  {monthlyChartLowest ? (
                    <text
                      x={monthlyChartLowest.x > monthlyChartWidth - 150
                        ? monthlyChartLowest.x - 10
                        : monthlyChartLowest.x + 10}
                      y={Math.min(
                        monthlyChartBottom - 8,
                        monthlyChartLowest.y + 18,
                      )}
                      textAnchor={
                        monthlyChartLowest.x > monthlyChartWidth - 150
                          ? "end"
                          : "start"
                      }
                      fill="#344b57"
                      fontSize="12"
                      fontWeight="600"
                    >
                      {text.monthlyIssuedLowest(monthlyChartLowest.count)}
                    </text>
                  ) : null}
                </svg>
              </div>

              {missingIssuedDateCount > 0 ? (
                <p className="monthly-chart-note" role="status">
                  {monthlyIssuedTotal === 0 && missingIssuedDateCount === capas.length
                    ? text.monthlyIssuedNoDates
                    : text.monthlyIssuedPartialDates(missingIssuedDateCount)}
                </p>
              ) : monthlyIssuedTotal === 0 ? (
                <p className="monthly-chart-note">{text.monthlyIssuedEmpty}</p>
              ) : null}
            </section>

            <div className="dashboard-data-grid">
              <section className="status-chart-panel" aria-labelledby="status-chart-heading">
                <header className="status-chart-header">
                  <div>
                    <h2 id="status-chart-heading">{text.statusChartTitle}</h2>
                    <p>{text.statusChartDescription}</p>
                  </div>
                  <span className="status-chart-total">
                    {text.displayedCount(capas.length)}
                  </span>
                </header>

                <div className="status-chart-body">
                  <div
                    className="status-chart-graphic"
                    role="img"
                    aria-label={text.statusChartAccessibility(
                      openCapaCount,
                      closedCapaCount,
                    )}
                  >
                    <svg viewBox="0 0 140 140" aria-hidden="true">
                      <circle className="status-chart-ring status-chart-track" cx="70" cy="70" r="48" />
                      <circle
                        className="status-chart-ring status-chart-open"
                        cx="70"
                        cy="70"
                        r="48"
                        strokeDasharray={`${openChartLength} ${chartCircumference}`}
                      />
                      <circle
                        className="status-chart-ring status-chart-closed"
                        cx="70"
                        cy="70"
                        r="48"
                        strokeDasharray={`${closedChartLength} ${chartCircumference}`}
                        strokeDashoffset={-openChartLength}
                      />
                    </svg>
                    <div className="status-chart-center" aria-hidden="true">
                      <strong>{capas.length}</strong>
                      <span>CAPA</span>
                    </div>
                  </div>

                  <div className="status-chart-legend">
                    <div className="status-chart-legend-row">
                      <span className="status-chart-dot status-chart-dot-open" aria-hidden="true" />
                      <span>{text.notClosed}</span>
                      <strong>{openCapaCount}</strong>
                    </div>
                    <div className="status-chart-legend-row">
                      <span className="status-chart-dot status-chart-dot-closed" aria-hidden="true" />
                      <span>{text.closedCapas}</span>
                      <strong>{closedCapaCount}</strong>
                    </div>
                    {capas.length === 0 && (
                      <p className="status-chart-empty">
                        {isLoadingCapas ? text.statusChartLoading : text.statusChartEmpty}
                      </p>
                    )}
                  </div>
                </div>
              </section>

              <section className="capa-panel" aria-labelledby="capa-heading">
                <header className="capa-panel-header">
                  <div className="capa-panel-title">
                    <div className="capa-panel-heading-row">
                      <h2 id="capa-heading">{text.capaList}</h2>
                      <span className="capa-count">
                        {text.displayedCount(capas.length)}
                      </span>
                    </div>
                    <p>{text.capaDescription}</p>
                  </div>
                  <button
                    type="button"
                    className="refresh-button"
                    onClick={handleRefreshCapas}
                    disabled={isLoadingCapas}
                  >
                    <svg
                      className={
                        isLoadingCapas ? "refresh-icon is-spinning" : "refresh-icon"
                      }
                      viewBox="0 0 20 20"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M16.2 8A6.5 6.5 0 0 0 5 5.4L3.5 7M3.5 7V3.8M3.5 7h3.2M3.8 12A6.5 6.5 0 0 0 15 14.6l1.5-1.6m0 0v3.2m0-3.2h-3.2"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    {isLoadingCapas ? text.loading : text.refresh}
                  </button>
                </header>

                {capaError && <p className="api-error" role="alert">{capaError}</p>}
                {isLoadingCapas && capas.length === 0 ? (
                  <div className="capa-empty-state" role="status">
                    <span className="capa-loading-spinner" aria-hidden="true" />
                    <p>{text.loadingCapas}</p>
                  </div>
                ) : capas.length === 0 && !capaError ? (
                  <div className="capa-empty-state">
                    <div className="capa-empty-illustration" aria-hidden="true">
                      <svg viewBox="0 0 64 64" fill="none">
                        <path
                          d="M20 12h17l10 10v26a5 5 0 0 1-5 5H20a5 5 0 0 1-5-5V17a5 5 0 0 1 5-5Z"
                          fill="#fff"
                          stroke="#9bc9c2"
                          strokeWidth="2"
                        />
                        <path d="M37 12v11h10" stroke="#9bc9c2" strokeWidth="2" strokeLinejoin="round" />
                        <path d="M24 33h14M24 39h10" stroke="#72aaa1" strokeWidth="2" strokeLinecap="round" />
                        <circle cx="46" cy="46" r="10" fill="#e1f2eb" stroke="#fff" strokeWidth="3" />
                        <path d="M46 41v10m-5-5h10" stroke="#318278" strokeWidth="2" strokeLinecap="round" />
                      </svg>
                    </div>
                    <h3>{text.noCapas}</h3>
                    <p>{text.noCapasDescription}</p>
                  </div>
                ) : capas.length > 0 ? (
                  <div className="capa-table-scroll">
                    <table className="capa-table">
                      <thead>
                        <tr>
                          <th>{text.capaNumber}</th>
                          <th>{text.issueTopic}</th>
                          <th>{text.findingDate}</th>
                          <th>{text.status}</th>
                          <th>{text.actions}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {capas.map((capa) => {
                          const isExpanded = expandedCapaId === capa.id;
                          const canRespond = capa.status.trim().toLowerCase() !== "closed";
                          const isResponseFormOpen = responseFormCapaId === capa.id;
                          const detailsPanelId = `capa-details-${String(capa.id).replace(
                            /[^a-zA-Z0-9_-]/g,
                            "-",
                          )}`;

                          return (
                            <Fragment key={capa.id}>
                              <tr>
                                <td className="capa-number">{capa.no_capa}</td>
                                <td>{capa.tema_masalah}</td>
                                <td>{formatDate(capa.tanggal_temuan, language)}</td>
                                <td>
                                  <span
                                    className={
                                      capa.status.trim().toLowerCase() === "closed"
                                        ? "capa-status is-closed"
                                        : "capa-status is-open"
                                    }
                                  >
                                    <span className="capa-status-dot" />
                                    {formatCapaStatus(capa.status, language)}
                                  </span>
                                </td>
                                <td>
                                  <button
                                    className="capa-details-toggle"
                                    type="button"
                                    aria-expanded={isExpanded}
                                    aria-controls={isExpanded ? detailsPanelId : undefined}
                                    disabled={isLoadingDetails}
                                    onClick={() => void handleToggleCapaDetails(capa)}
                                  >
                                    {isExpanded ? text.hideDetails : text.viewDetails}
                                  </button>
                                </td>
                              </tr>
                              {isExpanded ? (
                                <tr className="capa-details-row">
                                  <td colSpan={5}>
                                    <div
                                      className="capa-detail-content"
                                      id={detailsPanelId}
                                      aria-live="polite"
                                    >
                                      <h3>
                                        {text.capaDetails} · {capa.no_capa}
                                      </h3>
                                      {isLoadingDetails ? (
                                        <p className="capa-detail-message" role="status">
                                          {text.loadingDetails}
                                        </p>
                                      ) : detailsError ? (
                                        <p className="capa-detail-error" role="alert">
                                          {detailsError}
                                        </p>
                                      ) : capaDetails?.id === capa.id ? (
                                        <>
                                          <section className="capa-detail-description">
                                            <h4>{text.problemDescription}</h4>
                                            <p>
                                              {capaDetails.deskripsi_masalah?.trim() ||
                                                text.noDescription}
                                            </p>
                                          </section>
                                          <section className="capa-detail-attachments">
                                            <h4>{text.attachments}</h4>
                                            {capaDetails.foto_masalah_url ||
                                            capaDetails.file_supplier_url ? (
                                              <div className="capa-attachment-actions">
                                                {capaDetails.foto_masalah_url ? (
                                                  <button
                                                    className="capa-attachment-button"
                                                    type="button"
                                                    disabled={isOpeningAttachment}
                                                    onClick={() =>
                                                      void handleOpenCapaAttachment(
                                                        capaDetails.foto_masalah_url!,
                                                        "problem",
                                                        capa.id,
                                                        capa.no_capa,
                                                      )
                                                    }
                                                  >
                                                    {isOpeningAttachment
                                                      ? text.openingFile
                                                      : text.openProblemPhoto}
                                                  </button>
                                                ) : null}
                                                {capaDetails.file_supplier_url ? (
                                                  <button
                                                    className="capa-attachment-button"
                                                    type="button"
                                                    disabled={isOpeningAttachment}
                                                    onClick={() =>
                                                      void handleOpenCapaAttachment(
                                                        capaDetails.file_supplier_url!,
                                                        "supplier",
                                                        capa.id,
                                                        capa.no_capa,
                                                      )
                                                    }
                                                  >
                                                    {isOpeningAttachment
                                                      ? text.openingFile
                                                      : text.openSupplierFile}
                                                  </button>
                                                ) : null}
                                              </div>
                                            ) : (
                                              <p className="capa-detail-message">
                                                {text.noAttachments}
                                              </p>
                                            )}
                                            {attachmentError ? (
                                              <p className="capa-detail-error" role="alert">
                                                {attachmentError}
                                              </p>
                                            ) : null}
                                            {attachmentNotice ? (
                                              <p className="capa-detail-message" role="status">
                                                {attachmentNotice}
                                              </p>
                                            ) : null}
                                          </section>
                                          {canRespond ? (
                                            <section className="capa-response-section">
                                              <button
                                                className="capa-response-toggle"
                                                type="button"
                                                aria-expanded={isResponseFormOpen}
                                                aria-controls={
                                                  isResponseFormOpen
                                                    ? `${detailsPanelId}-response-form`
                                                    : undefined
                                                }
                                                onClick={() =>
                                                  setResponseFormCapaId(
                                                    isResponseFormOpen ? null : capa.id,
                                                  )
                                                }
                                              >
                                                {isResponseFormOpen
                                                  ? text.closeResponseForm
                                                  : capa.status.trim().toLowerCase() === "open"
                                                    ? text.respondToCapa
                                                    : text.reviseCapaResponse}
                                              </button>
                                              {isResponseFormOpen ? (
                                                "error" in responseApiConfig ? (
                                                  <p className="capa-detail-error" role="alert">
                                                    {responseApiConfig.error}
                                                  </p>
                                                ) : (
                                                  <CapaResponseForm
                                                    apiBaseUrl={responseApiConfig.url}
                                                    capa={{
                                                      id: capa.id,
                                                      noCapa: capa.no_capa,
                                                      theme: capa.tema_masalah,
                                                      findingDate: capa.tanggal_temuan,
                                                      description:
                                                        capaDetails.deskripsi_masalah,
                                                    }}
                                                    initialValues={capaDetails.responseValues}
                                                    language={language}
                                                    expiresAt={session.expires_at}
                                                    onCancel={() =>
                                                      setResponseFormCapaId(null)
                                                    }
                                                    onSessionExpired={() => {
                                                      clearPersistedSession();
                                                      setCapas([]);
                                                      setExpandedCapaId(null);
                                                      setResponseFormCapaId(null);
                                                      setCapaDetails(null);
                                                      setLoginError(text.sessionExpired);
                                                    }}
                                                    onSubmitted={(data) => {
                                                      const updatedDetails =
                                                        parseCapaDetails({ data });
                                                      if (updatedDetails) {
                                                        setCapaDetails(updatedDetails);
                                                      }
                                                      setCapas((current) =>
                                                        current.map((item) =>
                                                          item.id === capa.id
                                                            ? { ...item, status: "Review" }
                                                            : item,
                                                        ),
                                                      );
                                                      setResponseFormCapaId(null);
                                                      void loadCapas(
                                                        session,
                                                        responseApiConfig,
                                                      );
                                                    }}
                                                    id={`${detailsPanelId}-response-form`}
                                                  />
                                                )
                                              ) : null}
                                            </section>
                                          ) : null}
                                        </>
                                      ) : null}
                                    </div>
                                  </td>
                                </tr>
                              ) : null}
                            </Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </section>
            </div>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="supplier-page">
      <div className="login-layout">
        <section className="brand-panel" aria-labelledby="welcome-heading">
          <header className="brand-header">
            <div className="brand-lockup">
              <span className="brand-company">PT Kimpai Dyna Tube</span>
            </div>
          </header>

          <div className="brand-content">
            <p className="hero-eyebrow">{text.supplierPortal}</p>
            <h1 id="welcome-heading">{text.heroTitle}</h1>
            <p className="hero-description">{text.heroDescription}</p>
          </div>

          <footer className="brand-footer">{text.copyright}</footer>
        </section>

        <section className="login-panel" aria-labelledby="login-heading">
          <div className="login-language-row">
            <LanguageSwitcher language={language} onChange={saveLanguagePreference} />
          </div>
          <div className="login-card">
            <p className="form-eyebrow">{text.supplierAccount}</p>
            <h2 id="login-heading">
              {otpChallengeId ? text.otpTitle : text.loginTitle}
            </h2>
            <p className="form-description">
              {otpChallengeId
                ? text.otpDescription(otpEmailHint)
                : text.loginDescription}
            </p>

            <form
              className="login-form"
              onSubmit={otpChallengeId ? handleVerifyOtp : handleLogin}
            >
              {otpChallengeId ? (
                <>
                  <label htmlFor="supplier-otp">{text.otpLabel}</label>
                  <input
                    id="supplier-otp"
                    name="code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder={text.otpPlaceholder}
                    value={otpCode}
                    onChange={(event) =>
                      setOtpCode(event.currentTarget.value.replace(/\D/g, "").slice(0, 6))
                    }
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                  />
                </>
              ) : (
                <>
                  <label htmlFor="supplier-email">{text.email}</label>
                  <div className="input-wrap">
                    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <rect x="2.5" y="4" width="15" height="12" rx="2" stroke="currentColor" strokeWidth="1.5" />
                      <path d="m3.5 5 6.5 5 6.5-5" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                    </svg>
                    <input
                      id="supplier-email"
                      name="email"
                      type="email"
                      autoComplete="username"
                      placeholder="nama@perusahaan.co.id"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      required
                    />
                  </div>

                  <label className="password-label" htmlFor="supplier-password">
                    {text.password}
                  </label>
                  <div className="input-wrap">
                    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <rect x="3.5" y="8.5" width="13" height="9" rx="2" stroke="currentColor" strokeWidth="1.5" />
                      <path d="M6.5 8.5V6a3.5 3.5 0 1 1 7 0v2.5" stroke="currentColor" strokeWidth="1.5" />
                    </svg>
                    <input
                      id="supplier-password"
                      name="password"
                      type="password"
                      autoComplete="current-password"
                      placeholder={text.passwordPlaceholder}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      required
                    />
                  </div>
                </>
              )}

              {visibleLoginError ? (
                <p className="login-error" role="alert">
                  {visibleLoginError}
                </p>
              ) : null}
              {loginNotice ? (
                <p className="login-success" role="status">{loginNotice}</p>
              ) : null}

              <button className="submit-button" type="submit" disabled={isSubmitting}>
                {isSubmitting
                  ? text.checking
                  : otpChallengeId
                    ? text.otpVerify
                    : text.login}
                {!isSubmitting && (
                  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="M4 10h12m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>

              {otpChallengeId ? (
                <>
                  <button
                    className="response-form-secondary"
                    type="button"
                    onClick={() => void handleResendOtp()}
                    disabled={isResendingOtp || isSubmitting}
                  >
                    {isResendingOtp ? text.otpResending : text.otpResend}
                  </button>
                  <button
                    className="response-form-secondary"
                    type="button"
                    onClick={() => {
                      setOtpChallengeId(null);
                      setOtpCode("");
                      setLoginError(null);
                      setLoginNotice(null);
                    }}
                    disabled={isSubmitting || isResendingOtp}
                  >
                    {text.otpBack}
                  </button>
                </>
              ) : null}
            </form>
          </div>

          <p className="registration-note">
            {text.registrationPrompt} <span>{text.contactKpdt}</span>
          </p>
        </section>
      </div>
    </main>
  );
}
