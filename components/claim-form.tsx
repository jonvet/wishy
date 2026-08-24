"use client";

import { useActionState, useId, useState } from "react";

import {
  claimGiftAction,
  type ClaimActionState,
} from "@/app/actions/claim";
import { useMessages } from "@/components/locale-provider";
import { MAX_CLAIMANT_NAME_LENGTH } from "@/lib/validation";

import { SubmitButton } from "./submit-button";

type ClaimFormProps = {
  itemId: string;
  itemName: string;
  remaining: number;
  requestId: string;
};

const INITIAL_CLAIM_STATE: ClaimActionState = {
  status: "idle",
};

export function ClaimForm({ itemId, itemName, remaining, requestId }: ClaimFormProps) {
  const messages = useMessages();
  const [isOpen, setIsOpen] = useState(false);
  const [state, formAction] = useActionState(
    claimGiftAction,
    INITIAL_CLAIM_STATE,
  );
  const panelId = useId();

  if (state.status === "success") {
    return (
      <div className="claim-success" role="status">
        <span aria-hidden="true" className="claim-success-icon">
          ✓
        </span>
        <strong>{messages.claimSuccessTitle}</strong>
        <p>{messages.claimSuccessThanks(state.quantity ?? 0, itemName)}</p>
      </div>
    );
  }

  if (!isOpen) {
    return (
      <button
        aria-controls={panelId}
        aria-expanded="false"
        className="button button-primary"
        type="button"
        onClick={() => setIsOpen(true)}
      >
        {messages.claimGift}
      </button>
    );
  }

  const quantityErrors = state.fieldErrors?.quantity;
  const nameErrors = state.fieldErrors?.name;

  return (
    <div className="claim-panel" id={panelId}>
      <form action={formAction} className="stack-form">
        <input name="itemId" type="hidden" value={itemId} />
        <input name="claimId" type="hidden" value={requestId} />

        <div className="claim-form-grid">
          <div className="form-field">
            <label htmlFor={`${panelId}-quantity`}>{messages.quantity}</label>
            <input
              aria-describedby={quantityErrors ? `${panelId}-quantity-error` : undefined}
              aria-invalid={Boolean(quantityErrors)}
              defaultValue={1}
              id={`${panelId}-quantity`}
              inputMode="numeric"
              max={remaining}
              min={1}
              name="quantity"
              required
              type="number"
            />
            {quantityErrors ? (
              <p className="field-error" id={`${panelId}-quantity-error`}>
                {quantityErrors[0]}
              </p>
            ) : null}
          </div>

          <div className="form-field">
            <label htmlFor={`${panelId}-name`}>{messages.yourName}</label>
            <input
              aria-describedby={nameErrors ? `${panelId}-name-error` : undefined}
              aria-invalid={Boolean(nameErrors)}
              autoComplete="name"
              id={`${panelId}-name`}
              maxLength={MAX_CLAIMANT_NAME_LENGTH}
              name="name"
              placeholder={messages.optional}
              type="text"
            />
            {nameErrors ? (
              <p className="field-error" id={`${panelId}-name-error`}>
                {nameErrors[0]}
              </p>
            ) : null}
          </div>
        </div>

        <div aria-hidden="true" className="honeypot-field">
          <label htmlFor={`${panelId}-website`}>{messages.website}</label>
          <input
            autoComplete="off"
            id={`${panelId}-website`}
            name="website"
            tabIndex={-1}
            type="text"
          />
        </div>

        {state.message ? (
          <p className="form-message form-message-error" role="alert">
            {state.message}
          </p>
        ) : null}

        <div className="form-actions">
          <SubmitButton
            className="button button-primary"
            pendingLabel={messages.savingClaim}
          >
            {messages.confirmClaim}
          </SubmitButton>
          <button
            className="button button-quiet"
            type="button"
            onClick={() => setIsOpen(false)}
          >
            {messages.cancel}
          </button>
        </div>
      </form>
    </div>
  );
}
