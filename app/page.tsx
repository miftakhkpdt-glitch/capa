"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";

type Supplier = {
  name: string;
  email: string;
};

type SupplierSession = {
  token: string;
  token_type: string;
  expires_at: string;
  supplier: Supplier;
};

type Capa = {
  id: number | string;
  no_capa: string;
  tema_masalah: string;
  tanggal_temuan: string;
  status: string;
};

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

  let url: URL;
  try {
    url = new URL(configuredUrl);
  } catch {
    return { error: text.apiInvalidUrl };
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { error: text.apiMustUseHttp };
  }
  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
    return { error: text.apiMustUseHttps };
  }

  return { url: url.toString().replace(/\/+$/, "") };
}

function getApiMessage(payload: unknown): string | null {
  return isRecord(payload) && typeof payload.message === "string"
    ? payload.message
    : null;
}

function parseLoginResponse(payload: unknown): SupplierSession | null {
  if (!isRecord(payload) || !isRecord(payload.supplier)) return null;
  if (
    typeof payload.token !== "string" ||
    typeof payload.token_type !== "string" ||
    payload.token_type.toLowerCase() !== "bearer" ||
    typeof payload.expires_at !== "string" ||
    typeof payload.supplier.name !== "string" ||
    typeof payload.supplier.email !== "string"
  ) {
    return null;
  }

  return {
    token: payload.token,
    token_type: payload.token_type,
    expires_at: payload.expires_at,
    supplier: {
      name: payload.supplier.name,
      email: payload.supplier.email,
    },
  };
}

function parseCapaResponse(payload: unknown): Capa[] | null {
  if (!isRecord(payload) || !Array.isArray(payload.data)) return null;

  const isCapa = (item: unknown): item is Capa =>
    isRecord(item) &&
    (typeof item.id === "number" || typeof item.id === "string") &&
    typeof item.no_capa === "string" &&
    typeof item.tema_masalah === "string" &&
    typeof item.tanggal_temuan === "string" &&
    typeof item.status === "string";

  return payload.data.every(isCapa) ? payload.data : null;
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
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [session, setSession] = useState<SupplierSession | null>(null);
  const [capas, setCapas] = useState<Capa[]>([]);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [capaError, setCapaError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingCapas, setIsLoadingCapas] = useState(false);
  const text = translations[language];

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  async function loadCapas(activeSession: SupplierSession, apiBaseUrl: string) {
    if (Date.parse(activeSession.expires_at) <= Date.now()) {
      setSession(null);
      setLoginError(text.sessionExpired);
      return;
    }

    setIsLoadingCapas(true);
    setCapaError(null);

    try {
      let response: Response;
      try {
        response = await fetch(`${apiBaseUrl}/api/supplier/capas`, {
          headers: {
            Accept: "application/json",
            Authorization: `${activeSession.token_type} ${activeSession.token}`,
          },
          cache: "no-store",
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
        setSession(null);
        setCapas([]);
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
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginError(null);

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
        },
        body: JSON.stringify({ email, password }),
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

    setPassword("");
    setSession(authenticatedSupplier);
    await loadCapas(authenticatedSupplier, apiConfig.url);
  }

  async function handleRefreshCapas() {
    if (!session) return;

    const apiConfig = resolveApiBaseUrl(language);
    if ("error" in apiConfig) {
      setCapaError(apiConfig.error);
      return;
    }

    await loadCapas(session, apiConfig.url);
  }

  async function handleLogout() {
    if (!session) return;

    const activeSession = session;
    setSession(null);
    setCapas([]);
    setLoginError(null);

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
          Authorization: `${activeSession.token_type} ${activeSession.token}`,
        },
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
                        </tr>
                      </thead>
                      <tbody>
                        {capas.map((capa) => (
                          <tr key={capa.id}>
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
                          </tr>
                        ))}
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
            <h2 id="login-heading">{text.loginTitle}</h2>
            <p className="form-description">{text.loginDescription}</p>

            <form className="login-form" onSubmit={handleLogin}>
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

              {loginError && <p className="login-error" role="alert">{loginError}</p>}

              <button className="submit-button" type="submit" disabled={isSubmitting}>
                {isSubmitting ? text.checking : text.login}
                {!isSubmitting && (
                  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="M4 10h12m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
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
