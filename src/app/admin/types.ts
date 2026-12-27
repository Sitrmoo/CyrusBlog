export type {
  DraftPayload,
  SaveResult,
  PublishResult,
} from "@/lib/publishing";

export type LoginState = { error?: string } | null;

export type PreviewBlock =
  | { kind: "html"; html: string; align?: "right" }
  | { kind: "card"; data: import("@/lib/posts").CardData };

export type PreviewResponse = {
  blocks: PreviewBlock[];
  prefaceHtml: string;
  previewCss: string;
  cssProblems: string[];
};
