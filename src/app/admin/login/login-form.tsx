"use client";

import { useActionState } from "react";
import { loginAction } from "../actions";
import type { LoginState } from "../types";

export function LoginForm() {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(
    loginAction,
    null,
  );

  return (
    <form action={formAction}>
      <label className="field">
        <span className="field-label">口令</span>
        <input
          className="input"
          type="password"
          name="password"
          autoComplete="current-password"
          autoFocus
          required
        />
      </label>

      {state?.error ? (
        <p className="notice notice-error" style={{ marginBottom: "1rem" }}>
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        className="btn btn-primary"
        style={{ width: "100%", justifyContent: "center" }}
        disabled={pending}
      >
        {pending ? "验证中…" : "进入"}
      </button>
    </form>
  );
}
