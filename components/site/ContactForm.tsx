"use client";

import { useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";

/** The contact form: posts the message to the site's own Worker, which stores it and answers in the status line. */
export function ContactForm({ strings }: { strings: UiStrings }) {
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);

  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    if (!email.includes("@")) { setStatus(strings.contactEmailInvalid); return; }
    if (!message) { setStatus(strings.contactMessageMissing); return; }
    setSending(true);
    setStatus("");
    try {
      const answer = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, message }),
      });
      const body = (await answer.json().catch(() => ({}))) as { stored?: boolean; error?: string };
      if (answer.ok && body.stored) setStatus(strings.contactStored);
      else setStatus(strings.contactFailed);
    } catch {
      setStatus(strings.contactFailed);
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="contact-form" data-shipsite-contact onSubmit={send}>
      <label htmlFor="contact-email">{strings.contactEmail}</label>
      <input id="contact-email" name="email" type="email" required autoComplete="email" />
      <label htmlFor="contact-message">{strings.contactMessage}</label>
      <textarea id="contact-message" name="message" rows={6} required />
      <button type="submit" className="ss-primary" disabled={sending} aria-busy={sending || undefined}>
        {sending ? strings.contactSending : strings.contactSend}
      </button>
      <p data-shipsite-status role="status" aria-live="polite">{status}</p>
    </form>
  );
}
