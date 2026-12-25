"use client";

import { useState } from "react";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/locales";

type Status = "idle" | "submitting" | "success" | "error";

function Field({
  label,
  children,
  htmlFor,
  required,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  htmlFor: string;
  required?: boolean;
  hint?: string;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="label">
        {label}
        {required && <span className="ms-1 text-clay-500" aria-hidden="true">*</span>}
      </label>
      {children}
      {hint && <p className="mt-1 text-[11px] text-ink-muted">{hint}</p>}
    </div>
  );
}

export function ContactForm({ dict, locale }: { dict: Dictionary; locale: Locale }) {
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("submitting");
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("failed");
      setStatus("success");
      setMessage(dict.contact.success);
      (event.target as HTMLFormElement).reset();
    } catch {
      setStatus("error");
      setMessage(dict.common.somethingWrong);
    }
  }

  if (status === "success") {
    return (
      <div className="border border-rule border-s-2 border-s-brand-600 bg-paper p-5" role="status">
        <p className="text-kicker font-semibold uppercase text-brand-700">{dict.common.sent}</p>
        <p className="mt-1.5 text-small text-ink-soft">{dict.contact.success}</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <Field label={dict.contact.type} htmlFor="inq-type" required>
        <select id="inq-type" name="type" className="field" required defaultValue="GENERAL">
          <option value="GENERAL">{dict.contact.general}</option>
          <option value="PARTNERSHIP">{dict.contact.partnership}</option>
          <option value="VOLUNTEER">{dict.contact.volunteer}</option>
          <option value="MEDIA">{dict.contact.media}</option>
        </select>
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={dict.contact.name} htmlFor="inq-name" required>
          <input id="inq-name" name="name" className="field" required autoComplete="name" />
        </Field>
        <Field label={dict.contact.email} htmlFor="inq-email" required>
          <input id="inq-email" name="email" type="email" className="field" required autoComplete="email" dir="ltr" />
        </Field>
      </div>
      <Field label={dict.contact.subject} htmlFor="inq-subject" required>
        <input id="inq-subject" name="subject" className="field" required />
      </Field>
      <Field label={dict.contact.message} htmlFor="inq-message" required>
        <textarea id="inq-message" name="message" rows={6} className="field resize-y" required minLength={10} />
      </Field>
      {status === "error" && (
        <p className="border-s-2 border-accent-600 bg-accent-50 px-3 py-2 text-small text-accent-900" role="alert">
          {message}
        </p>
      )}
      <button type="submit" className="btn-primary" disabled={status === "submitting"}>
        {status === "submitting" ? dict.common.loading : dict.contact.submit}
      </button>
    </form>
  );
}

export function VolunteerForm({ dict }: { dict: Dictionary }) {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("submitting");
    const form = new FormData(event.currentTarget);
    try {
      const res = await fetch("/api/volunteers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(form.entries())),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error?.message ?? "failed");
      }
      setStatus("success");
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error && e.message !== "failed" ? e.message : dict.common.somethingWrong);
    }
  }

  if (status === "success") {
    return (
      <div className="border border-rule border-s-2 border-s-brand-600 bg-paper p-5" role="status">
        <p className="text-kicker font-semibold uppercase text-brand-700">{dict.common.sent}</p>
        <p className="mt-1.5 text-small text-ink-soft">{dict.getInvolved.success}</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={dict.getInvolved.name} htmlFor="vol-name" required>
          <input id="vol-name" name="name" className="field" required autoComplete="name" />
        </Field>
        <Field label={dict.getInvolved.email} htmlFor="vol-email" required>
          <input id="vol-email" name="email" type="email" className="field" required autoComplete="email" dir="ltr" />
        </Field>
      </div>
      <Field label={dict.getInvolved.phone} htmlFor="vol-phone" required>
        <input id="vol-phone" name="phone" type="tel" className="field" required autoComplete="tel" dir="ltr" />
      </Field>
      <Field label={dict.getInvolved.interests} htmlFor="vol-interests" required>
        <input id="vol-interests" name="interests" className="field" required placeholder="Medical, translation, logistics…" />
      </Field>
      <Field label={dict.getInvolved.skills} htmlFor="vol-skills">
        <textarea id="vol-skills" name="skills" rows={4} className="field resize-y" />
      </Field>
      {status === "error" && (
        <p className="border-s-2 border-accent-600 bg-accent-50 px-3 py-2 text-small text-accent-900" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="btn-primary" disabled={status === "submitting"}>
        {status === "submitting" ? dict.common.loading : dict.getInvolved.submit}
      </button>
    </form>
  );
}
