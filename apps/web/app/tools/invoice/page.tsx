"use client";

import { useId, useMemo, useState, type ChangeEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  FileImage,
  FileText,
  Plus,
  Save,
  Upload,
  X,
} from "lucide-react";
import { Logo } from "@/components/Logo";

const MAX_LOGO_SIZE_BYTES = 2 * 1024 * 1024;
const ACCEPTED_LOGO_TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];

type LineItem = {
  id: number;
  description: string;
  quantity: number;
  unitPrice: number;
};

type LogoState = {
  fileName: string;
  previewUrl: string;
  sizeLabel: string;
};

function formatCurrency(amount: number) {
  return `GHS ${amount.toFixed(2)}`;
}

function formatFileSize(size: number) {
  if (size < 1024 * 1024) {
    return `${Math.max(1, Math.round(size / 1024))} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export default function InvoiceGeneratorPage() {
  const inputId = useId();
  const [businessName, setBusinessName] = useState("");
  const [address, setAddress] = useState("");
  const [vatEnabled, setVatEnabled] = useState(true);
  const [logo, setLogo] = useState<LogoState | null>(null);
  const [logoError, setLogoError] = useState("");
  const [lineItems, setLineItems] = useState<LineItem[]>([
    {
      id: 1,
      description: "Standard Bread Loaf",
      quantity: 1,
      unitPrice: 15,
    },
  ]);

  const subtotal = useMemo(
    () => lineItems.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0),
    [lineItems],
  );
  const vat = vatEnabled ? subtotal * 0.15 : 0;
  const total = subtotal + vat;

  function updateLineItem(id: number, field: keyof Omit<LineItem, "id">, value: string) {
    setLineItems((current) =>
      current.map((item) => {
        if (item.id !== id) {
          return item;
        }

        if (field === "description") {
          return { ...item, description: value };
        }

        const parsed = Number(value);
        return {
          ...item,
          [field]: Number.isFinite(parsed) ? parsed : 0,
        };
      }),
    );
  }

  function addItem() {
    setLineItems((current) => [
      ...current,
      {
        id: Date.now(),
        description: "",
        quantity: 1,
        unitPrice: 0,
      },
    ]);
  }

  function clearLogo() {
    if (logo?.previewUrl) {
      URL.revokeObjectURL(logo.previewUrl);
    }

    setLogo(null);
    setLogoError("");
  }

  function handleLogoUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (!ACCEPTED_LOGO_TYPES.includes(file.type)) {
      setLogoError("Please upload a PNG, JPG, WebP, or SVG logo.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_LOGO_SIZE_BYTES) {
      setLogoError("Please keep your logo under 2 MB.");
      event.target.value = "";
      return;
    }

    if (logo?.previewUrl) {
      URL.revokeObjectURL(logo.previewUrl);
    }

    setLogo({
      fileName: file.name,
      previewUrl: URL.createObjectURL(file),
      sizeLabel: formatFileSize(file.size),
    });
    setLogoError("");
    event.target.value = "";
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 font-sans">
      <header className="fixed top-0 z-50 w-full border-b border-zinc-200/50 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Link
            href="/tools"
            className="group flex items-center gap-2 text-sm font-bold text-zinc-500 transition-colors hover:text-zinc-900"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            Back to Tools
          </Link>
          <Logo />
          <div className="w-24" />
        </div>
      </header>

      <main className="px-6 pb-20 pt-32">
        <div className="mx-auto max-w-5xl">
          <div className="mb-12 flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <div>
              <div className="mb-4 flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-900 text-white">
                  <FileText className="h-6 w-6" />
                </div>
                <div>
                  <h1 className="font-heading text-3xl font-bold">Invoice Generator</h1>
                  <p className="text-sm font-medium text-zinc-500">
                    Free Professional Invoices for Ghanaian SMEs
                  </p>
                </div>
              </div>
            </div>
            <div className="flex gap-3">
              <button className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-6 py-3 text-sm font-bold transition-colors hover:bg-zinc-50">
                <Save className="h-4 w-4" /> Save Draft
              </button>
              <button className="flex items-center gap-2 rounded-xl bg-zinc-900 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-zinc-200 transition-all hover:bg-zinc-800">
                Generate PDF
              </button>
            </div>
          </div>

          <div className="grid gap-10 lg:grid-cols-3">
            <div className="space-y-8 lg:col-span-2">
              <div className="rounded-[2rem] border border-zinc-200 bg-white p-10 shadow-sm">
                <h3 className="mb-8 flex items-center gap-2 text-lg font-bold">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-50 text-xs text-amber-600">
                    1
                  </span>
                  Business Details
                </h3>

                <div className="mb-8 grid gap-6 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      Business Name
                    </label>
                    <input
                      type="text"
                      value={businessName}
                      onChange={(event) => setBusinessName(event.target.value)}
                      className="w-full rounded-xl border border-zinc-200 px-4 py-3 transition-all focus:border-zinc-900 focus:outline-none"
                      placeholder="e.g. Ama's Bakery"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      Address
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(event) => setAddress(event.target.value)}
                      className="w-full rounded-xl border border-zinc-200 px-4 py-3 transition-all focus:border-zinc-900 focus:outline-none"
                      placeholder="Accra, Ghana"
                    />
                  </div>
                </div>

                <div className="mb-8 rounded-[1.5rem] border border-zinc-200 bg-zinc-50/80 p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h4 className="text-sm font-bold uppercase tracking-wider text-zinc-500">
                        VAT Setting
                      </h4>
                      <p className="mt-1 text-sm text-zinc-500">
                        Choose whether this invoice should include Ghana VAT at 15%.
                      </p>
                    </div>

                    <div className="inline-flex rounded-2xl border border-zinc-200 bg-white p-1">
                      <button
                        type="button"
                        onClick={() => setVatEnabled(true)}
                        className={`rounded-xl px-4 py-2 text-sm font-bold transition-all ${
                          vatEnabled
                            ? "bg-zinc-900 text-white shadow-sm"
                            : "text-zinc-500 hover:text-zinc-900"
                        }`}
                      >
                        VAT On
                      </button>
                      <button
                        type="button"
                        onClick={() => setVatEnabled(false)}
                        className={`rounded-xl px-4 py-2 text-sm font-bold transition-all ${
                          !vatEnabled
                            ? "bg-zinc-900 text-white shadow-sm"
                            : "text-zinc-500 hover:text-zinc-900"
                        }`}
                      >
                        VAT Off
                      </button>
                    </div>
                  </div>
                </div>

                <div className="rounded-[1.5rem] border border-dashed border-zinc-300 bg-zinc-50/70 p-6">
                  <div className="mb-4 flex items-start justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-bold uppercase tracking-wider text-zinc-500">
                        Logo Upload
                      </h4>
                      <p className="mt-1 text-sm text-zinc-500">
                        Add your business logo to brand the generated invoice PDF.
                      </p>
                    </div>
                    {logo ? (
                      <button
                        type="button"
                        onClick={clearLogo}
                        className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-bold text-zinc-500 transition-colors hover:text-zinc-900"
                      >
                        <X className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    ) : null}
                  </div>

                  <div className="grid gap-5 md:grid-cols-[1.1fr_0.9fr]">
                    <label
                      htmlFor={inputId}
                      className="flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-[1.5rem] border border-zinc-200 bg-white px-6 py-8 text-center transition-all hover:border-zinc-900 hover:shadow-sm"
                    >
                      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                        <Upload className="h-6 w-6" />
                      </div>
                      <p className="font-bold text-zinc-900">Upload Logo</p>
                      <p className="mt-2 max-w-xs text-sm text-zinc-500">
                        PNG, JPG, WebP, or SVG. Transparent backgrounds work best.
                      </p>
                      <p className="mt-3 text-xs font-medium uppercase tracking-widest text-zinc-400">
                        Max size 2 MB
                      </p>
                      <input
                        id={inputId}
                        type="file"
                        accept=".png,.jpg,.jpeg,.webp,.svg"
                        className="sr-only"
                        onChange={handleLogoUpload}
                      />
                    </label>

                    <div className="rounded-[1.5rem] border border-zinc-200 bg-white p-5">
                      <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-zinc-400">
                        Logo Preview
                      </p>

                      {logo ? (
                        <div className="space-y-4">
                          <div className="flex min-h-28 items-center justify-center rounded-2xl border border-zinc-100 bg-zinc-50 p-4">
                            <img
                              src={logo.previewUrl}
                              alt="Uploaded logo preview"
                              className="max-h-20 w-auto max-w-full object-contain"
                            />
                          </div>
                          <div className="flex items-start gap-3 rounded-2xl bg-zinc-50 px-4 py-3">
                            <FileImage className="mt-0.5 h-4 w-4 text-zinc-400" />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-zinc-900">
                                {logo.fileName}
                              </p>
                              <p className="text-xs text-zinc-500">{logo.sizeLabel}</p>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex min-h-28 items-center justify-center rounded-2xl border border-dashed border-zinc-200 bg-zinc-50 px-4 text-center text-sm text-zinc-400">
                          Your uploaded logo will appear here.
                        </div>
                      )}
                    </div>
                  </div>

                  {logoError ? (
                    <p className="mt-4 text-sm font-medium text-red-600">{logoError}</p>
                  ) : (
                    <p className="mt-4 text-xs text-zinc-500">
                      Tip: square or wide logos usually fit best in invoice headers.
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-[2rem] border border-zinc-200 bg-white p-10 shadow-sm">
                <div className="mb-8 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-lg font-bold">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-50 text-xs text-amber-600">
                      2
                    </span>
                    Line Items
                  </h3>
                  <button
                    type="button"
                    onClick={addItem}
                    className="flex items-center gap-1.5 text-xs font-bold text-amber-600 transition-colors hover:text-amber-700"
                  >
                    <Plus className="h-4 w-4" /> Add Item
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="hidden grid-cols-12 gap-4 border-b border-zinc-100 pb-4 sm:grid">
                    <div className="col-span-6 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                      Description
                    </div>
                    <div className="col-span-2 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                      Qty
                    </div>
                    <div className="col-span-2 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                      Unit Price
                    </div>
                    <div className="col-span-2 text-right text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                      Total
                    </div>
                  </div>

                  {lineItems.map((item) => {
                    const itemTotal = item.quantity * item.unitPrice;

                    return (
                      <div key={item.id} className="grid grid-cols-12 items-center gap-4">
                        <div className="col-span-12 sm:col-span-6">
                          <input
                            type="text"
                            value={item.description}
                            onChange={(event) =>
                              updateLineItem(item.id, "description", event.target.value)
                            }
                            className="w-full rounded-xl border border-zinc-200 px-4 py-3 transition-all focus:border-zinc-900 focus:outline-none"
                            placeholder="Standard Bread Loaf"
                          />
                        </div>
                        <div className="col-span-4 sm:col-span-2">
                          <input
                            type="number"
                            min="0"
                            value={item.quantity}
                            onChange={(event) =>
                              updateLineItem(item.id, "quantity", event.target.value)
                            }
                            className="w-full rounded-xl border border-zinc-200 px-4 py-3 transition-all focus:border-zinc-900 focus:outline-none"
                            placeholder="1"
                          />
                        </div>
                        <div className="col-span-4 sm:col-span-2">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.unitPrice}
                            onChange={(event) =>
                              updateLineItem(item.id, "unitPrice", event.target.value)
                            }
                            className="w-full rounded-xl border border-zinc-200 px-4 py-3 transition-all focus:border-zinc-900 focus:outline-none"
                            placeholder="15.00"
                          />
                        </div>
                        <div className="col-span-4 text-right font-bold sm:col-span-2">
                          {formatCurrency(itemTotal)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="rounded-[2rem] bg-zinc-900 p-8 text-white">
                <h3 className="mb-6 text-sm font-bold uppercase tracking-widest text-zinc-400">
                  Summary
                </h3>
                <div className="space-y-4">
                  <div className="flex justify-between text-zinc-400">
                    <span>Subtotal</span>
                    <span>{formatCurrency(subtotal)}</span>
                  </div>
                  {vatEnabled ? (
                    <div className="flex justify-between text-zinc-400">
                      <span>VAT (15%)</span>
                      <span>{formatCurrency(vat)}</span>
                    </div>
                  ) : (
                    <div className="flex justify-between text-zinc-500">
                      <span>VAT</span>
                      <span>Off</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-white/10 pt-4 text-xl font-bold">
                    <span>Total</span>
                    <span className="text-amber-500">{formatCurrency(total)}</span>
                  </div>
                </div>
              </div>

              <div className="rounded-[2rem] border border-zinc-200 bg-white p-8">
                <h4 className="mb-4 flex items-center gap-2 font-bold">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  Pro Tip
                </h4>
                <p className="text-sm leading-relaxed text-zinc-500">
                  Invoices with professional branding and clear GHS formatting get paid 3x faster
                  in Ghana.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
