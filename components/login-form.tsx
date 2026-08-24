"use client";

import { useActionState } from "react";

import { loginAction } from "@/app/admin/login/actions";
import { useMessages } from "@/components/locale-provider";
import { INITIAL_FORM_STATE } from "@/lib/action-state";

import { SubmitButton } from "./submit-button";

export function LoginForm() {
  const messages = useMessages();
  const [state, formAction] = useActionState(loginAction, INITIAL_FORM_STATE);

  return (
    <form action={formAction} className="stack-form">
      <div className="form-field">
        <label htmlFor="password">{messages.adminPassword}</label>
        <input
          autoComplete="current-password"
          id="password"
          maxLength={1_024}
          name="password"
          required
          type="password"
        />
      </div>

      <div aria-hidden="true" className="honeypot-field">
        <label htmlFor="company">{messages.company}</label>
        <input autoComplete="off" id="company" name="company" tabIndex={-1} type="text" />
      </div>

      {state.message ? (
        <p className="form-message form-message-error" role="alert">
          {state.message}
        </p>
      ) : null}

      <SubmitButton
        className="button button-primary button-full"
        pendingLabel={messages.opening}
      >
        {messages.openParentsCorner}
      </SubmitButton>
    </form>
  );
}
