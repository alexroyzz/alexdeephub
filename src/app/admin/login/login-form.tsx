"use client";

import { useActionState } from "react";
import { initialActionState } from "@/lib/action-state";
import { signIn } from "./actions";

export function LoginForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState(signIn, initialActionState);

  return (
    <form action={formAction} className="mt-7 space-y-4" noValidate>
      <input type="hidden" name="next" value={next ?? "/studio-x7k9/dashboard"} />
      {state.status === "error" ? (
        <p
          role="alert"
          className="rounded-xl border border-clay/30 bg-clay/5 px-4 py-3 text-sm text-clay"
        >
          {state.message}
        </p>
      ) : null}

      <div>
        <label htmlFor="admin-email" className="field-label">
          Email address
        </label>
        <input
          id="admin-email"
          name="email"
          type="email"
          autoComplete="username"
          required
          className="field"
          placeholder="admin@alexdeephub.in"
        />
      </div>

      <div>
        <label htmlFor="admin-password" className="field-label">
          Password
        </label>
        <input
          id="admin-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          minLength={8}
          className="field"
          placeholder="••••••••"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="admin-totp" className="field-label">2FA code</label>
          <input id="admin-totp" name="totp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="field" placeholder="123456" />
        </div>
        <div>
          <label htmlFor="admin-recovery" className="field-label">Recovery code</label>
          <input id="admin-recovery" name="recovery" autoComplete="off" className="field" placeholder="Optional" />
        </div>
      </div>

      <button type="submit" className="btn btn-primary w-full" disabled={pending}>
        {pending ? "Signing in…" : "Sign in securely"}
      </button>
    </form>
  );
}
