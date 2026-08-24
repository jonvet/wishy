"use client";

import { useActionState } from "react";

import {
  deleteClaimAction,
  deleteItemAction,
  logoutAction,
} from "@/app/admin/actions";
import { useMessages } from "@/components/locale-provider";
import { INITIAL_FORM_STATE } from "@/lib/action-state";

import { SubmitButton } from "./submit-button";

export function LogoutButton() {
  const messages = useMessages();

  return (
    <form action={logoutAction}>
      <SubmitButton
        className="button button-secondary button-small"
        pendingLabel={messages.leaving}
      >
        {messages.logOut}
      </SubmitButton>
    </form>
  );
}

export function DeleteItemButton({ itemId, itemName }: { itemId: string; itemName: string }) {
  const messages = useMessages();
  const [state, formAction] = useActionState(deleteItemAction, INITIAL_FORM_STATE);

  return (
    <div>
      <form
        action={formAction}
        onSubmit={(event) => {
          if (!window.confirm(messages.deleteItemConfirm(itemName))) {
            event.preventDefault();
          }
        }}
      >
        <input name="itemId" type="hidden" value={itemId} />
        <SubmitButton
          className="button button-danger button-small"
          pendingLabel={messages.deleting}
        >
          {messages.delete}
        </SubmitButton>
      </form>
      {state.status === "error" ? (
        <p className="field-error inline-action-status" role="alert">
          {state.message}
        </p>
      ) : null}
    </div>
  );
}

export function RemoveClaimButton({
  claimId,
  itemId,
}: {
  claimId: string;
  itemId: string;
}) {
  const messages = useMessages();
  const [state, formAction] = useActionState(deleteClaimAction, INITIAL_FORM_STATE);

  return (
    <div>
      <form
        action={formAction}
        onSubmit={(event) => {
          if (!window.confirm(messages.removeClaimConfirm)) {
            event.preventDefault();
          }
        }}
      >
        <input name="itemId" type="hidden" value={itemId} />
        <input name="claimId" type="hidden" value={claimId} />
        <SubmitButton
          className="button button-quiet button-small"
          pendingLabel={messages.removing}
        >
          {messages.remove}
        </SubmitButton>
      </form>
      {state.status === "error" ? (
        <p className="field-error inline-action-status" role="alert">
          {state.message}
        </p>
      ) : null}
    </div>
  );
}
