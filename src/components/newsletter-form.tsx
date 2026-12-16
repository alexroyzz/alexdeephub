"use client";

import { useActionState } from "react";
import {
  initialNewsletterState,
  subscribeNewsletter,
} from "@/app/contact/actions";

export function NewsletterForm({ id }: { id?: string }) {
  const [state, formAction, pending] = useActionState(
    subscribeNewsletter,
    initialNewsletterState,
  );

  return (
    <form action={formAction} className="mt-7 flex max-w-xl flex-col gap-3 sm:flex-row">
      <label htmlFor={`newsletter-${id ?? "section"}`} className="sr-only">
        Email address
      </label>
      <input
        id={`newsletter-${id ?? "section"}`}
        name="email"
        type="email"
        required
        maxLength={200}
        placeholder="Email address"
        className="field flex-1 border-paper/20 bg-paper text-ink"
      />
      <div aria-hidden className="hidden">
        <label htmlFor={`newsletter-company-${id ?? "section"}`}>Company</label>
        <input
          id={`newsletter-company-${id ?? "section"}`}
          name="company"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>
      <button type="submit" className="btn btn-light" disabled={pending}>
        {pending ? "Subscribing…" : "Subscribe"}
      </button>
      {state.message ? (
        <p role={state.status === "error" ? "alert" : "status"} className="text-xs text-paper/80 sm:basis-full">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
