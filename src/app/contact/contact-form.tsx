"use client";

import { useActionState } from "react";
import { submitContact, type ContactState } from "./actions";

const initialContactState: ContactState = { status: "idle", message: "", errors: {} };

export function ContactForm() {
  const [state, formAction, pending] = useActionState(submitContact, initialContactState);

  if (state.status === "success") {
    return (
      <div
        role="status"
        className="rounded-2xl border border-pine/20 bg-pine-soft p-7 text-sm leading-relaxed text-pine"
      >
        <p className="font-semibold">Message sent</p>
        <p className="mt-2">{state.message}</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.status === "error" && state.message ? (
        <div role="alert" className="rounded-xl border border-clay/30 bg-clay/5 px-4 py-3 text-sm text-clay">
          {state.message}
        </div>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="field-label">
            Your name
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            autoComplete="name"
            required
            maxLength={120}
            className="field"
            aria-describedby={state.errors.name ? "name-error" : undefined}
            aria-invalid={state.errors.name ? true : undefined}
          />
          {state.errors.name ? (
            <p id="name-error" className="mt-1.5 text-xs text-clay">
              {state.errors.name}
            </p>
          ) : null}
        </div>
        <div>
          <label htmlFor="contact-email" className="field-label">
            Email address
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={200}
            className="field"
            aria-describedby={state.errors.email ? "email-error" : undefined}
            aria-invalid={state.errors.email ? true : undefined}
          />
          {state.errors.email ? (
            <p id="email-error" className="mt-1.5 text-xs text-clay">
              {state.errors.email}
            </p>
          ) : null}
        </div>
      </div>

      <div>
        <label htmlFor="contact-subject" className="field-label">
          Subject
        </label>
        <input
          id="contact-subject"
          name="subject"
          type="text"
          required
          maxLength={160}
          className="field"
          placeholder="Fit question, Meesho order or collaboration"
          aria-describedby={state.errors.subject ? "subject-error" : undefined}
          aria-invalid={state.errors.subject ? true : undefined}
        />
        {state.errors.subject ? (
          <p id="subject-error" className="mt-1.5 text-xs text-clay">
            {state.errors.subject}
          </p>
        ) : null}
      </div>

      <div>
        <label htmlFor="contact-message" className="field-label">
          Message
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          rows={6}
          maxLength={4000}
          className="field resize-y"
          placeholder="Tell us your iPhone model and what you are looking for."
          aria-describedby={state.errors.message ? "message-error" : undefined}
          aria-invalid={state.errors.message ? true : undefined}
        />
        {state.errors.message ? (
          <p id="message-error" className="mt-1.5 text-xs text-clay">
            {state.errors.message}
          </p>
        ) : null}
      </div>

      {/* Honeypot: visually hidden, must remain empty. */}
      <div aria-hidden className="hidden">
        <label htmlFor="contact-company">Company</label>
        <input id="contact-company" name="company" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={pending}>
        {pending ? "Sending…" : "Send message"}
      </button>
      <p className="text-xs leading-relaxed text-mist">
        By sending this message you agree to our{" "}
        <a href="/privacy-policy" className="underline underline-offset-2">
          privacy policy
        </a>
        . We only use your details to answer your enquiry.
      </p>
    </form>
  );
}
