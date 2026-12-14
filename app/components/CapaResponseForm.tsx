"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";

type Language = "id" | "en";
type WhyField =
  | "kategori"
  | "w1"
  | "w2"
  | "w3"
  | "w4"
  | "w5"
  | "kondisi_std"
  | "kondisi_act"
  | "verifikasi"
  | "kesimpulan";

type WhyRow = Record<WhyField, string>;
type ActionValue = { checked: boolean; details: string };
type ActionValues = Record<string, ActionValue>;
type ResponseValues = Record<string, string | null>;

type Props = {
  id: string;
  apiBaseUrl: string;
  capa: {
    id: number | string;
    noCapa: string;
    theme: string;
    findingDate: string;
    description: string | null;
  };
  initialValues: ResponseValues;
  language: Language;
  expiresAt: string;
  onCancel: () => void;
  onSessionExpired: () => void;
  onSubmitted: (data: unknown) => void;
};

const correctiveOptions = [
  "Sortir 100%",
  "Perbaikan Mesin (Repair machine)",
  "Perbaikan Jig/alat kerja (Repair Jig)",
  "Perubahan layout kerja (Work layout changes)",
  "Revisi Instruksi Kerja (Revised Work Instruction)",
  "Revisi point check / CTQ (Revised point check / CTQ)",
  "Briefing dan training operator",
  "Perubahan grade atau jenis material",
  "Penambahan additive/mengubah dosis MB",
  "Lain - lain (Others)",
];

const preventiveOptions = [
  "Penambahan CTQ / jenis pengukuran",
  "Penambahan alat ukur (Adding measuring tools)",
  "Pembuatan Instruksi kerja baru",
  "Penambahan visual kontrol/sistem pokayoke",
  "Penambahan point check preventive maintenance",
  "Penambahan point check corrective maintenance",
  "Sosialisasi dan training operator",
  "Cek ulang kesesuaian material & MB",
  "Cek ulang kesesuaian dosis additive dan MB",
  "Lain - lain (Others)",
];

const documentOptions = [
  "Layout operator",
  "Flow Chart Proses",
  "Pengukuran / Gages",
  "FMEA (Design/Process)",
  "Spesifikasi Produk",
];

const controlChartOptions = [
  "IMR chart",
  "Xbar R chart",
  "Xbar S chart",
  "c chart",
  "u chart",
  "np chart",
  "p chart",
];

const categories = [
  "Manusia (Man)",
  "Mesin (Machine)",
  "Metode (Method)",
  "Material",
  "Cetakan (Mold)",
  "Lingkungan (Environment)",
];

const copy = {
  id: {
    title: "Tanggapan CAPA 8D",
    steps: ["Informasi temuan", "Containment", "Akar penyebab", "Tindakan", "Finalisasi"],
    capaNumber: "No. CAPA",
    theme: "Tema masalah",
    findingDate: "Tanggal temuan",
    problemDescription: "Deskripsi masalah",
    product: "Nama produk / komponen",
    lot: "No. seri / lot produksi",
    productionShift: "Tanggal produksi / shift",
    machineLine: "No. mesin / line produksi",
    history: "Sejarah perubahan 5M + 1E",
    man: "Orang / Operator",
    machine: "Mesin",
    method: "Metode",
    mold: "Cetakan",
    material: "Material",
    environment: "Lingkungan",
    containment: "Tindakan penahanan / containment",
    category: "Kategori faktor (5M + 1E)",
    chooseCategory: "-- Pilih kategori --",
    addCategory: "Tambah kategori faktor",
    removeCategory: "Hapus",
    why: (number: number) => `Why ${number}`,
    standard: "Kondisi standar",
    actual: "Kondisi aktual",
    verification: "Verifikasi / alat analisis",
    conclusion: "Kesimpulan faktor",
    yes: "Ya (penyebab)",
    no: "Tidak",
    rootCause: "Kesimpulan akar penyebab",
    corrective: "Tindakan perbaikan (Corrective Action)",
    preventive: "Tindakan pencegahan (Preventive Action)",
    actionResult: "Hasil tindakan",
    validationStatus: "Status validasi",
    pic: "PIC",
    documentTypes: "Jenis dokumen yang distandarisasi",
    documentDescription: "Deskripsi dokumen / perubahan",
    plannedDate: "Tanggal rencana",
    actualDate: "Tanggal aktual",
    controlChart: "Control chart",
    celebration: "Catatan sosialisasi / perayaan tim",
    supplierPic: "Nama PIC / penanggung jawab supplier",
    implementationDate: "Tanggal implementasi perbaikan",
    attachment: "Lampiran jawaban (wajib format PDF, maks. 10 MB)",
    pdfOnlyAttachment: "File lampiran harus berformat PDF (.pdf).",
    back: "Kembali",
    next: "Lanjut",
    submit: "Kirim tanggapan ke Quality",
    submitting: "Mengirim...",
    cancel: "Tutup form",
    submitted: "Tanggapan CAPA berhasil dikirim.",
    sessionExpired: "Sesi berakhir. Silakan masuk kembali.",
    cannotReachApi: "Tidak dapat menghubungi API CAPA. Periksa koneksi dan CORS.",
    invalidResponse: "Respons dari server tidak valid.",
    codeInputNotAllowed:
      "Kode atau skrip tidak boleh dimasukkan. Hapus kode dari isian sebelum melanjutkan.",
    submitFailed: (status: number) => `Gagal mengirim tanggapan (HTTP ${status}).`,
  },
  en: {
    title: "8D CAPA Response",
    steps: ["Finding information", "Containment", "Root cause", "Actions", "Finalization"],
    capaNumber: "CAPA no.",
    theme: "Problem theme",
    findingDate: "Finding date",
    problemDescription: "Problem description",
    product: "Product / component name",
    lot: "Production lot / serial no.",
    productionShift: "Production date / shift",
    machineLine: "Machine / production line",
    history: "5M + 1E change history",
    man: "People / operator",
    machine: "Machine",
    method: "Method",
    mold: "Mold",
    material: "Material",
    environment: "Environment",
    containment: "Containment action",
    category: "Factor category (5M + 1E)",
    chooseCategory: "-- Select a category --",
    addCategory: "Add factor category",
    removeCategory: "Remove",
    why: (number: number) => `Why ${number}`,
    standard: "Standard condition",
    actual: "Actual condition",
    verification: "Verification / analysis tool",
    conclusion: "Factor conclusion",
    yes: "Yes (cause)",
    no: "No",
    rootCause: "Root cause summary",
    corrective: "Corrective action",
    preventive: "Preventive action",
    actionResult: "Action result",
    validationStatus: "Validation status",
    pic: "PIC",
    documentTypes: "Standardized document types",
    documentDescription: "Document / change description",
    plannedDate: "Planned date",
    actualDate: "Actual date",
    controlChart: "Control chart",
    celebration: "Team socialization / celebration notes",
    supplierPic: "Supplier PIC / person in charge",
    implementationDate: "Corrective action implementation date",
    attachment: "Response attachment (PDF format only, max. 10 MB)",
    pdfOnlyAttachment: "Attachment file must be in PDF format (.pdf).",
    back: "Back",
    next: "Next",
    submit: "Submit response to Quality",
    submitting: "Submitting...",
    cancel: "Close form",
    submitted: "CAPA response submitted successfully.",
    sessionExpired: "Your session expired. Please sign in again.",
    cannotReachApi: "Unable to reach the CAPA API. Check the connection and CORS.",
    invalidResponse: "The server returned an invalid response.",
    codeInputNotAllowed:
      "Code or scripts are not allowed. Remove code from the fields before continuing.",
    submitFailed: (status: number) => `Response submission failed (HTTP ${status}).`,
  },
} as const;

const codeLikePatterns = [
  /<\s*\/?\s*(?:script|iframe|object|embed|style|svg|html|body)\b/i,
  /<\?(?:php|=)?|<%=?/i,
  /\b(?:javascript|vbscript)\s*:/i,
  /\b(?:function|class|const|let|var|def)\s+[A-Za-z_$][\w$]*/i,
  /\b(?:console\.(?:log|warn|error)|System\.out\.print(?:ln)?|print|printf|echo)\s*\(/i,
  /\b(?:SELECT\s+[\s\S]+?\s+FROM|INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM|DROP\s+(?:TABLE|DATABASE)|UNION\s+SELECT)\b/i,
  /^\s*#include\s*[<"]/m,
  /\b(?:using\s+System|public\s+(?:static|class)|package\s+[\w.]+)\b/i,
  /\b(?:if|for|while|switch)\s*\([^)]*\)\s*\{/i,
  /=>\s*(?:\{|[A-Za-z_$])/,
];

function isCodeLikeInput(value: string): boolean {
  return codeLikePatterns.some((pattern) => pattern.test(value));
}

function initialText(values: ResponseValues, key: string): string {
  return values[key] ?? "";
}

function today(): string {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}

function dateValue(value: string | null | undefined): string {
  return value?.slice(0, 10) || today();
}

function lines(value: string | null | undefined): string[] {
  return value ? value.split(/\r?\n/) : [];
}

function parseWhyRows(values: ResponseValues): WhyRow[] {
  const fields = ["why_1", "why_2", "why_3", "why_4", "why_5"] as const;
  const whyLines = fields.map((field) => lines(values[field]));
  const stdLines = lines(values.kondisi_std);
  const actualLines = lines(values.kondisi_act);
  const verificationLines = lines(values.verifikasi);
  const conclusionLines = lines(values.kesimpulan_verifikasi);
  const selectedCategories = values.root_cause_category
    ?.split(",")
    .map((category) => category.trim())
    .filter(Boolean) ?? [];
  const rowCount = Math.max(
    1,
    selectedCategories.length,
    ...whyLines.map((items) => items.length),
    stdLines.length,
    actualLines.length,
    verificationLines.length,
    conclusionLines.length,
  );

  return Array.from({ length: rowCount }, (_, index) => {
    const rawWhy = whyLines.map((items) => items[index] ?? "");
    const categoryFromWhy = rawWhy[0].match(/^\[([^\]]+)\]/)?.[1] ?? "";
    const removeCategory = (value: string) => value.replace(/^\[[^\]]+\]\s*/, "");

    return {
      kategori: selectedCategories[index] || categoryFromWhy,
      w1: removeCategory(rawWhy[0]),
      w2: removeCategory(rawWhy[1]),
      w3: removeCategory(rawWhy[2]),
      w4: removeCategory(rawWhy[3]),
      w5: removeCategory(rawWhy[4]),
      kondisi_std: stdLines[index] ?? "",
      kondisi_act: actualLines[index] ?? "",
      verifikasi: verificationLines[index] ?? "",
      kesimpulan: conclusionLines[index] ?? "",
    };
  });
}

function parseActionValues(
  value: string | null | undefined,
  options: string[],
): ActionValues {
  const result: ActionValues = {};
  for (const option of options) {
    result[option] = { checked: false, details: "" };
  }

  for (const line of lines(value)) {
    const normalized = line.trim().replace(/^☑\s*/, "");
    const option = options.find(
      (candidate) =>
        normalized === candidate || normalized.startsWith(`${candidate} : `),
    );
    if (!option) continue;

    result[option] = {
      checked: true,
      details: normalized.slice(option.length).replace(/^\s*:\s*/, ""),
    };
  }

  return result;
}

function isPdfFile(file: File): boolean {
  const hasPdfExtension = file.name.toLowerCase().endsWith(".pdf");
  const hasValidMime = file.type === "" || file.type === "application/pdf";
  return hasPdfExtension && hasValidMime;
}

function Field({
  label,
  name,
  initialValue = "",
  type = "text",
  required = false,
  placeholder,
}: {
  label: string;
  name: string;
  initialValue?: string;
  type?: "text" | "date";
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="response-form-field">
      <span>{label}</span>
      <input
        className="response-form-input"
        name={name}
        type={type}
        defaultValue={initialValue}
        required={required}
        placeholder={placeholder}
      />
    </label>
  );
}

function TextAreaField({
  label,
  name,
  initialValue = "",
  required = false,
  rows = 3,
}: {
  label: string;
  name: string;
  initialValue?: string;
  required?: boolean;
  rows?: number;
}) {
  return (
    <label className="response-form-field response-form-field-full">
      <span>{label}</span>
      <textarea
        className="response-form-input"
        name={name}
        defaultValue={initialValue}
        required={required}
        rows={rows}
      />
    </label>
  );
}

export default function CapaResponseForm({
  id,
  apiBaseUrl,
  capa,
  initialValues,
  language,
  expiresAt,
  onCancel,
  onSessionExpired,
  onSubmitted,
}: Props) {
  const text = copy[language];
  const formRef = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState(1);
  const [whyRows, setWhyRows] = useState<WhyRow[]>(() => parseWhyRows(initialValues));
  const [corrective, setCorrective] = useState<ActionValues>(() =>
    parseActionValues(initialValues.corrective_action, correctiveOptions),
  );
  const [preventive, setPreventive] = useState<ActionValues>(() =>
    parseActionValues(initialValues.preventive_action, preventiveOptions),
  );
  const [selectedDocuments, setSelectedDocuments] = useState<Set<string>>(
    () =>
      new Set(
        (initialValues.doc_types ?? "")
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      ),
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function findCodeInput(
    container: ParentNode,
  ): HTMLInputElement | HTMLTextAreaElement | null {
    const textControls = container.querySelectorAll<
      HTMLInputElement | HTMLTextAreaElement
    >('input:not([type]), input[type="text"], textarea');
    let firstInvalid: HTMLInputElement | HTMLTextAreaElement | null = null;

    textControls.forEach((control) => {
      const containsCode = isCodeLikeInput(control.value);
      control.setCustomValidity(containsCode ? text.codeInputNotAllowed : "");
      if (containsCode && firstInvalid === null) firstInvalid = control;
    });

    return firstInvalid;
  }

  function validateStep(stepNumber: number): boolean {
    const panel = formRef.current?.querySelector<HTMLElement>(
      `[data-response-step="${stepNumber}"]`,
    );
    if (!panel) return true;

    const codeInput = findCodeInput(panel);
    if (codeInput) {
      setError(text.codeInputNotAllowed);
      codeInput.reportValidity();
      return false;
    }

    const invalidControl = Array.from(
      panel.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
        "[required]",
      ),
    ).find((control) => !control.checkValidity());
    if (!invalidControl) return true;

    invalidControl.reportValidity();
    return false;
  }

  function handleFormInput(event: FormEvent<HTMLFormElement>) {
    const control = event.target;
    if (
      control instanceof HTMLTextAreaElement ||
      (control instanceof HTMLInputElement &&
        (control.type === "text" || control.type === ""))
    ) {
      control.setCustomValidity("");
    }
  }

  function changeStep(nextStep: number) {
    if (nextStep > step && !validateStep(step)) return;
    setError(null);
    setStep(Math.min(5, Math.max(1, nextStep)));
  }

  function updateWhyRow(index: number, field: WhyField, value: string) {
    setWhyRows((current) =>
      current.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [field]: value } : row,
      ),
    );
  }

  function updateAction(
    setter: (value: ActionValues | ((current: ActionValues) => ActionValues)) => void,
    current: ActionValues,
    option: string,
    update: Partial<ActionValue>,
  ) {
    setter({
      ...current,
      [option]: { ...current[option], ...update },
    });
  }

  function handleAttachmentChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) {
      input.setCustomValidity("");
      return;
    }

    if (!isPdfFile(file)) {
      input.value = "";
      setError(text.pdfOnlyAttachment);
      return;
    }

    input.setCustomValidity("");
    setError((current) => (current === text.pdfOnlyAttachment ? null : current));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const form = event.currentTarget;
    const codeInput = findCodeInput(form);
    if (codeInput) {
      setError(text.codeInputNotAllowed);
      const invalidStep = Number(
        codeInput.closest<HTMLElement>("[data-response-step]")?.dataset.responseStep,
      );
      if (invalidStep) {
        setStep(invalidStep);
        window.requestAnimationFrame(() => codeInput.reportValidity());
      }
      return;
    }

    const invalidControl = Array.from(
      form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
        "[required]",
      ),
    ).find((control) => !control.checkValidity());
    if (invalidControl) {
      const invalidStep = Number(
        invalidControl.closest<HTMLElement>("[data-response-step]")?.dataset.responseStep,
      );
      if (invalidStep) setStep(invalidStep);
      window.requestAnimationFrame(() => invalidControl.reportValidity());
      return;
    }

    const attachmentInput = form.elements.namedItem("file_supplier");
    if (
      attachmentInput instanceof HTMLInputElement &&
      attachmentInput.files?.[0] &&
      !isPdfFile(attachmentInput.files[0])
    ) {
      setError(text.pdfOnlyAttachment);
      return;
    }

    if (Date.parse(expiresAt) <= Date.now()) {
      setError(text.sessionExpired);
      onSessionExpired();
      return;
    }

    const formData = new FormData(form);
    formData.set("_method", "PUT");
    setIsSubmitting(true);

    try {
      let response: Response;
      try {
        response = await fetch(
          `${apiBaseUrl}/api/supplier/capas/${encodeURIComponent(String(capa.id))}/response`,
          {
            method: "POST",
            headers: {
              Accept: "application/json",
            },
            body: formData,
            credentials: "include",
          },
        );
      } catch {
        setError(text.cannotReachApi);
        return;
      }

      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        setError(text.invalidResponse);
        return;
      }

      if (response.status === 401) {
        setError(text.sessionExpired);
        onSessionExpired();
        return;
      }
      if (!response.ok) {
        const message =
          typeof payload === "object" &&
          payload !== null &&
          "message" in payload &&
          typeof payload.message === "string"
            ? payload.message
            : text.submitFailed(response.status);
        setError(message);
        return;
      }
      if (
        typeof payload !== "object" ||
        payload === null ||
        !("data" in payload) ||
        typeof payload.data !== "object" ||
        payload.data === null
      ) {
        setError(text.invalidResponse);
        return;
      }

      const message =
        "message" in payload && typeof payload.message === "string"
          ? payload.message
          : text.submitted;
      setSuccess(message);
      onSubmitted(payload.data);
    } finally {
      setIsSubmitting(false);
    }
  }

  const currentWhyFields: Array<{ field: WhyField; label: string }> = [
    { field: "w1", label: text.why(1) },
    { field: "w2", label: text.why(2) },
    { field: "w3", label: text.why(3) },
    { field: "w4", label: text.why(4) },
    { field: "w5", label: text.why(5) },
  ];

  function renderActionOptions(
    options: string[],
    values: ActionValues,
    setter: (value: ActionValues | ((current: ActionValues) => ActionValues)) => void,
  ) {
    return (
      <div className="response-action-options">
        {options.map((option) => (
          <div className="response-action-option" key={option}>
            <label>
              <input
                type="checkbox"
                name={options === correctiveOptions ? "corrective_options[]" : "preventive_options[]"}
                value={option}
                checked={values[option]?.checked ?? false}
                onChange={(event) => {
                  const checked = event.currentTarget.checked;
                  updateAction(setter, values, option, { checked });
                }}
              />
              <span>{option}</span>
            </label>
            {values[option]?.checked ? (
              <input
                className="response-form-input"
                name={`${options === correctiveOptions ? "corrective_details" : "preventive_details"}[${option}]`}
                value={values[option]?.details ?? ""}
                onChange={(event) =>
                  updateAction(setter, values, option, { details: event.currentTarget.value })
                }
                placeholder={text.actionResult}
              />
            ) : null}
          </div>
        ))}
      </div>
    );
  }

  return (
    <section id={id} className="response-form-panel" aria-labelledby="response-form-title">
      <header className="response-form-header">
        <div>
          <h4 id="response-form-title">{text.title}</h4>
          <p>{capa.noCapa}</p>
        </div>
        <button className="response-form-close" type="button" onClick={onCancel}>
          {text.cancel}
        </button>
      </header>

      <ol className="response-form-steps">
        {text.steps.map((label, index) => (
          <li
            key={label}
            className={index + 1 === step ? "is-current" : index + 1 < step ? "is-complete" : ""}
            aria-current={index + 1 === step ? "step" : undefined}
          >
            <span>{index + 1}</span>
            <small>{label}</small>
          </li>
        ))}
      </ol>

      <form
        ref={formRef}
        className="response-form"
        onInput={handleFormInput}
        onSubmit={handleSubmit}
        noValidate
      >
        <div data-response-step="1" hidden={step !== 1}>
          <div className="response-form-summary">
            <dl>
              <div><dt>{text.capaNumber}</dt><dd>{capa.noCapa}</dd></div>
              <div><dt>{text.findingDate}</dt><dd>{capa.findingDate}</dd></div>
              <div><dt>{text.theme}</dt><dd>{capa.theme}</dd></div>
            </dl>
            <div>
              <strong>{text.problemDescription}</strong>
              <p>{capa.description?.trim() || "—"}</p>
            </div>
          </div>
        </div>

        <div data-response-step="2" hidden={step !== 2}>
          <div className="response-form-grid">
            <Field label={text.product} name="nama_produk" initialValue={initialText(initialValues, "nama_produk")} />
            <Field label={text.lot} name="no_lot" initialValue={initialText(initialValues, "no_lot")} />
            <Field label={text.productionShift} name="tanggal_produksi_shift" initialValue={initialText(initialValues, "tanggal_produksi_shift")} />
            <Field label={text.machineLine} name="no_mesin_line" initialValue={initialText(initialValues, "no_mesin_line")} />
          </div>
          <fieldset className="response-form-fieldset">
            <legend>{text.history}</legend>
            <div className="response-form-grid">
              <Field label={text.man} name="history_man" initialValue={initialText(initialValues, "history_man")} />
              <Field label={text.machine} name="history_machine" initialValue={initialText(initialValues, "history_machine")} />
              <Field label={text.method} name="history_method" initialValue={initialText(initialValues, "history_method")} />
              <Field label={text.mold} name="history_mold" initialValue={initialText(initialValues, "history_mold")} />
              <Field label={text.material} name="history_material" initialValue={initialText(initialValues, "history_material")} />
              <Field label={text.environment} name="history_env" initialValue={initialText(initialValues, "history_env")} />
            </div>
          </fieldset>
          <TextAreaField
            label={text.containment}
            name="containment_action"
            initialValue={initialText(initialValues, "containment_action")}
            required
          />
        </div>

        <div data-response-step="3" hidden={step !== 3}>
          <div className="response-form-section-heading">
            <h5>{text.category}</h5>
            <button
              className="response-link-button"
              type="button"
              onClick={() =>
                setWhyRows((current) => [
                  ...current,
                  {
                    kategori: "",
                    w1: "",
                    w2: "",
                    w3: "",
                    w4: "",
                    w5: "",
                    kondisi_std: "",
                    kondisi_act: "",
                    verifikasi: "",
                    kesimpulan: "Ya",
                  },
                ])
              }
            >
              + {text.addCategory}
            </button>
          </div>

          {whyRows.map((row, index) => (
            <fieldset className="response-form-fieldset" key={index}>
              <legend>{text.category} {index + 1}</legend>
              <div className="response-form-grid">
                <label className="response-form-field">
                  <span>{text.category}</span>
                  <select
                    className="response-form-input"
                    name={`why_analysis[${index}][kategori]`}
                    value={row.kategori}
                    required={index === 0}
                    onChange={(event) => updateWhyRow(index, "kategori", event.currentTarget.value)}
                  >
                    <option value="">{text.chooseCategory}</option>
                    {categories.map((category) => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </label>
                {currentWhyFields.map(({ field, label }) => (
                  <label className="response-form-field" key={field}>
                    <span>{label}</span>
                    <input
                      className="response-form-input"
                      name={`why_analysis[${index}][${field}]`}
                      value={row[field]}
                      onChange={(event) => updateWhyRow(index, field, event.currentTarget.value)}
                    />
                  </label>
                ))}
                <Field label={text.standard} name={`why_analysis[${index}][kondisi_std]`} initialValue={row.kondisi_std} />
                <Field label={text.actual} name={`why_analysis[${index}][kondisi_act]`} initialValue={row.kondisi_act} />
                <Field label={text.verification} name={`why_analysis[${index}][verifikasi]`} initialValue={row.verifikasi} />
                <label className="response-form-field">
                  <span>{text.conclusion}</span>
                  <select
                    className="response-form-input"
                    name={`why_analysis[${index}][kesimpulan]`}
                    value={row.kesimpulan || "Ya"}
                    onChange={(event) => updateWhyRow(index, "kesimpulan", event.currentTarget.value)}
                  >
                    <option value="Ya">{text.yes}</option>
                    <option value="Tdk">{text.no}</option>
                  </select>
                </label>
              </div>
              {whyRows.length > 1 ? (
                <button
                  className="response-link-button is-danger"
                  type="button"
                  onClick={() => setWhyRows((current) => current.filter((_, i) => i !== index))}
                >
                  {text.removeCategory}
                </button>
              ) : null}
            </fieldset>
          ))}
          <TextAreaField
            label={text.rootCause}
            name="root_cause"
            initialValue={initialText(initialValues, "root_cause")}
            required
          />
        </div>

        <div data-response-step="4" hidden={step !== 4}>
          <fieldset className="response-form-fieldset">
            <legend>{text.corrective}</legend>
            {renderActionOptions(correctiveOptions, corrective, setCorrective)}
          </fieldset>
          <fieldset className="response-form-fieldset">
            <legend>{text.preventive}</legend>
            {renderActionOptions(preventiveOptions, preventive, setPreventive)}
          </fieldset>
          <fieldset className="response-form-fieldset">
            <legend>{text.corrective} · {text.actionResult}</legend>
            <div className="response-form-grid">
              <Field label={text.actionResult} name="val_hasil_ca" initialValue={initialText(initialValues, "val_hasil_ca")} />
              <label className="response-form-field">
                <span>{text.validationStatus}</span>
                <select className="response-form-input" name="val_status_ca" defaultValue={initialText(initialValues, "val_status_ca") || "OK"}>
                  <option value="OK">OK</option><option value="Not OK">Not OK</option>
                </select>
              </label>
              <Field label={text.pic} name="val_pic_ca" initialValue={initialText(initialValues, "val_pic_ca")} />
              <Field label={`${text.preventive} · ${text.actionResult}`} name="val_hasil_pa" initialValue={initialText(initialValues, "val_hasil_pa")} />
              <label className="response-form-field">
                <span>{text.validationStatus} · PA</span>
                <select className="response-form-input" name="val_status_pa" defaultValue={initialText(initialValues, "val_status_pa") || "OK"}>
                  <option value="OK">OK</option><option value="Not OK">Not OK</option>
                </select>
              </label>
              <Field label={`${text.pic} · PA`} name="val_pic_pa" initialValue={initialText(initialValues, "val_pic_pa")} />
            </div>
          </fieldset>
        </div>

        <div data-response-step="5" hidden={step !== 5}>
          <fieldset className="response-form-fieldset">
            <legend>{text.documentTypes}</legend>
            <div className="response-action-options">
              {documentOptions.map((option) => (
                <label className="response-checkbox-option" key={option}>
                  <input
                    type="checkbox"
                    name="doc_types[]"
                    value={option}
                    checked={selectedDocuments.has(option)}
                    onChange={(event) => {
                      const checked = event.currentTarget.checked;
                      setSelectedDocuments((current) => {
                        const next = new Set(current);
                        if (checked) next.add(option);
                        else next.delete(option);
                        return next;
                      });
                    }}
                  />
                  <span>{option}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="response-form-grid">
            <TextAreaField
              label={text.documentDescription}
              name="deskripsi_dokumen"
              initialValue={initialText(initialValues, "deskripsi_dokumen")}
            />
            <Field label={text.plannedDate} name="doc_plan_date" type="date" initialValue={dateValue(initialValues.doc_plan_date)} />
            <Field label={text.actualDate} name="doc_act_date" type="date" initialValue={dateValue(initialValues.doc_act_date)} />
          </div>
          <fieldset className="response-form-fieldset">
            <legend>{text.controlChart}</legend>
            <div className="response-action-options">
              {controlChartOptions.map((option) => (
                <label className="response-checkbox-option" key={option}>
                  <input type="radio" name="control_chart" value={option} defaultChecked={initialValues.control_chart === option} />
                  <span>{option}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="response-form-grid">
            <Field label={text.celebration} name="team_celebration" initialValue={initialText(initialValues, "team_celebration")} />
            <Field label={text.supplierPic} name="pic_supplier" initialValue={initialText(initialValues, "pic_supplier")} required />
            <Field label={text.implementationDate} name="tanggal_implementasi" type="date" initialValue={dateValue(initialValues.tanggal_implementasi)} required />
            <label className="response-form-field response-form-field-full">
              <span>{text.attachment}</span>
              <input
                className="response-form-input"
                type="file"
                name="file_supplier"
                accept=".pdf,application/pdf"
                onChange={handleAttachmentChange}
              />
            </label>
          </div>
        </div>

        {error ? <p className="response-form-error" role="alert">{error}</p> : null}
        {success ? <p className="response-form-success" role="status">{success}</p> : null}

        <div className="response-form-footer">
          <button type="button" className="response-form-secondary" onClick={() => changeStep(step - 1)} disabled={step === 1 || isSubmitting}>
            {text.back}
          </button>
          {step < 5 ? (
            <button type="button" className="response-form-primary" onClick={() => changeStep(step + 1)}>
              {text.next}
            </button>
          ) : (
            <button type="submit" className="response-form-primary" disabled={isSubmitting}>
              {isSubmitting ? text.submitting : text.submit}
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
