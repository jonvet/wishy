"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";

import {
  createItemAction,
  findProductImageAction,
  updateItemAction,
} from "@/app/admin/actions";
import { useMessages } from "@/components/locale-provider";
import { INITIAL_FORM_STATE } from "@/lib/action-state";
import type { GiftItem } from "@/lib/types";
import {
  MAX_DESCRIPTION_LENGTH,
  MAX_ITEM_NAME_LENGTH,
  MAX_ITEM_QUANTITY,
  MAX_URL_LENGTH,
} from "@/lib/validation";

import { SubmitButton } from "./submit-button";

type EditableItem = Pick<
  GiftItem,
  "id" | "name" | "description" | "url" | "imageUrl" | "wanted"
>;

type AdminItemFormProps = {
  item?: EditableItem;
  minimumWanted?: number;
};

export function AdminItemForm({ item, minimumWanted = 1 }: AdminItemFormProps) {
  const isEditing = Boolean(item);
  const messages = useMessages();
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const lookupRequestRef = useRef(0);
  const [productUrl, setProductUrl] = useState(item?.url ?? "");
  const [imageUrl, setImageUrl] = useState(item?.imageUrl ?? "");
  const productUrlRef = useRef(productUrl);
  const imageUrlRef = useRef(imageUrl);
  const automaticImageRef = useRef<string | undefined>(undefined);
  const [isFindingImage, setIsFindingImage] = useState(false);
  const [lookupMessage, setLookupMessage] = useState<{
    kind: "success" | "error";
    text: string;
  }>();
  const action = isEditing ? updateItemAction : createItemAction;
  const [state, formAction] = useActionState(action, INITIAL_FORM_STATE);

  useEffect(() => {
    if (state.status !== "success") {
      return;
    }

    if (isEditing) {
      setControlledImageUrl(state.imageUrl ?? "");
      return;
    }

    formRef.current?.reset();
    productUrlRef.current = "";
    imageUrlRef.current = "";
    automaticImageRef.current = undefined;
    lookupRequestRef.current += 1;
    setProductUrl("");
    setImageUrl("");
    setIsFindingImage(false);
    setLookupMessage(undefined);
  }, [isEditing, state.imageUrl, state.status]);

  function setControlledImageUrl(value: string, isAutomatic = false) {
    imageUrlRef.current = value;
    automaticImageRef.current = isAutomatic ? value : undefined;
    setImageUrl(value);
  }

  function handleProductUrlChange(value: string) {
    productUrlRef.current = value;
    setProductUrl(value);
    setLookupMessage(undefined);

    if (
      automaticImageRef.current &&
      imageUrlRef.current === automaticImageRef.current
    ) {
      setControlledImageUrl("");
    }
  }

  function handleImageUrlChange(value: string) {
    lookupRequestRef.current += 1;
    setIsFindingImage(false);
    setLookupMessage(undefined);
    setControlledImageUrl(value);
  }

  async function findImage() {
    const requestedProductUrl = productUrlRef.current.trim();
    if (!requestedProductUrl || imageUrlRef.current.trim()) {
      return;
    }

    const requestId = lookupRequestRef.current + 1;
    lookupRequestRef.current = requestId;
    setIsFindingImage(true);
    setLookupMessage(undefined);

    try {
      const result = await findProductImageAction(requestedProductUrl);
      if (
        lookupRequestRef.current !== requestId ||
        productUrlRef.current.trim() !== requestedProductUrl ||
        imageUrlRef.current.trim()
      ) {
        return;
      }

      if (result.status === "success") {
        setControlledImageUrl(result.imageUrl, true);
        setLookupMessage({ kind: "success", text: messages.imageFound });
        return;
      }

      setLookupMessage({ kind: "error", text: result.message });
    } catch {
      if (lookupRequestRef.current === requestId) {
        setLookupMessage({
          kind: "error",
          text: messages.imageLookupFallback,
        });
      }
    } finally {
      if (lookupRequestRef.current === requestId) {
        setIsFindingImage(false);
      }
    }
  }

  return (
    <form action={formAction} className="stack-form" ref={formRef}>
      {item ? <input name="itemId" type="hidden" value={item.id} /> : null}

      <div className="item-form-grid">
        <div className="form-field form-field-wide">
          <label htmlFor={`${formId}-name`}>{messages.giftName}</label>
          <input
            defaultValue={item?.name}
            id={`${formId}-name`}
            maxLength={MAX_ITEM_NAME_LENGTH}
            name="name"
            placeholder={messages.giftNamePlaceholder}
            required
            type="text"
          />
        </div>

        <div className="form-field form-field-wide">
          <label htmlFor={`${formId}-description`}>{messages.description}</label>
          <textarea
            defaultValue={item?.description}
            id={`${formId}-description`}
            maxLength={MAX_DESCRIPTION_LENGTH}
            name="description"
            placeholder={messages.descriptionPlaceholder}
            rows={3}
          />
        </div>

        <div className="form-field form-field-wide">
          <label htmlFor={`${formId}-url`}>{messages.productUrl}</label>
          <input
            id={`${formId}-url`}
            maxLength={MAX_URL_LENGTH}
            name="url"
            onBlur={(event) => {
              const nextTarget = event.relatedTarget;
              if (
                nextTarget instanceof HTMLButtonElement &&
                nextTarget.type === "submit"
              ) {
                return;
              }
              void findImage();
            }}
            onChange={(event) => handleProductUrlChange(event.target.value)}
            placeholder="https://…"
            type="url"
            value={productUrl}
          />
          {isFindingImage ? (
            <span className="image-lookup-message" role="status">
              {messages.findingImage}
            </span>
          ) : lookupMessage ? (
            <span
              className={`image-lookup-message image-lookup-${lookupMessage.kind}`}
              role={lookupMessage.kind === "error" ? "alert" : "status"}
            >
              {lookupMessage.text}
            </span>
          ) : null}
        </div>

        <div className="form-field form-field-wide">
          <label htmlFor={`${formId}-image-url`}>
            {messages.imageUrlOverride}
          </label>
          <input
            id={`${formId}-image-url`}
            maxLength={MAX_URL_LENGTH}
            name="imageUrl"
            onChange={(event) => handleImageUrlChange(event.target.value)}
            placeholder="https://…"
            type="url"
            value={imageUrl}
          />
          <span className="field-hint">{messages.imageUrlHint}</span>
        </div>

        <div className="form-field form-field-wide">
          <span className="field-label">{messages.imagePreview}</span>
          <AdminImagePreview key={imageUrl || "empty"} imageUrl={imageUrl} />
        </div>

        <div className="form-field">
          <label htmlFor={`${formId}-wanted`}>{messages.quantityWanted}</label>
          <input
            defaultValue={item?.wanted ?? 1}
            id={`${formId}-wanted`}
            inputMode="numeric"
            max={MAX_ITEM_QUANTITY}
            min={Math.max(1, minimumWanted)}
            name="wanted"
            required
            type="number"
          />
        </div>
      </div>

      {state.message ? (
        <p
          className={`form-message ${
            state.status === "success" ? "form-message-success" : "form-message-error"
          }`}
          role={state.status === "error" ? "alert" : "status"}
        >
          {state.message}
        </p>
      ) : null}

      <SubmitButton
        className="button button-primary"
        disabled={isFindingImage}
        pendingLabel={messages.saving}
      >
        {isEditing ? messages.saveChanges : messages.addGift}
      </SubmitButton>
    </form>
  );
}

function AdminImagePreview({ imageUrl }: { imageUrl: string }) {
  const messages = useMessages();
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    imageUrl ? "loading" : "error",
  );
  const showImage = Boolean(imageUrl) && status !== "error";

  return (
    <div className="admin-image-preview">
      {showImage ? (
        // Product images use different hosts, so the browser loads them directly.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          alt={messages.imagePreviewAlt}
          onError={() => setStatus("error")}
          onLoad={() => setStatus("ready")}
          referrerPolicy="no-referrer"
          src={imageUrl}
        />
      ) : (
        <div className="admin-image-preview-placeholder">
          <span aria-hidden="true">🎁</span>
          <strong>
            {imageUrl ? messages.imageUnavailable : messages.imagePreviewEmpty}
          </strong>
        </div>
      )}
      {status === "loading" ? (
        <span className="admin-image-preview-status" role="status">
          {messages.loadingPreview}
        </span>
      ) : null}
    </div>
  );
}
