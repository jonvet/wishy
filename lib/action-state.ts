export type FormActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  imageUrl?: string;
};

export type ProductImageLookupState =
  | { status: "success"; imageUrl: string }
  | { status: "not-found"; message: string }
  | { status: "error"; message: string };

export const INITIAL_FORM_STATE: FormActionState = {
  status: "idle",
};
