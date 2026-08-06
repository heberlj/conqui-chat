import type { MessageAttachment, MessageAttachmentType } from "@/types/chat";
import { supabase } from "@/lib/supabase/client";

export const MAX_ATTACHMENT_SIZE_MB = 20;
export const MAX_ATTACHMENT_SIZE_BYTES = MAX_ATTACHMENT_SIZE_MB * 1024 * 1024;

const ALLOWED_FILE_EXTENSIONS = new Set([
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
  "txt",
  "zip",
  "rar",
  "7z",
  "csv",
  "mp3",
  "mp4",
  "mov",
  "webm",
]);

export function getAttachmentTypeFromFile(
  file: File
): MessageAttachmentType | null {
  if (file.type.startsWith("image/")) return "image";

  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (ALLOWED_FILE_EXTENSIONS.has(extension)) return "file";

  return null;
}

export function validateAttachmentFile(file: File): string | null {
  if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
    return `El archivo no puede pesar más de ${MAX_ATTACHMENT_SIZE_MB} MB`;
  }

  if (!getAttachmentTypeFromFile(file)) {
    return "Tipo de archivo no permitido. Usa imágenes o documentos comunes (PDF, Word, Excel, ZIP…)";
  }

  return null;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatMessagePreviewText(input: {
  text: string;
  attachment_type?: string | null;
  attachment_name?: string | null;
}): string {
  const trimmed = input.text.trim();
  if (trimmed) return trimmed;
  if (input.attachment_type === "image") return "📷 Foto";
  if (input.attachment_type === "file") {
    return `📎 ${input.attachment_name ?? "Archivo"}`;
  }
  return input.text;
}

export function buildMessageAttachment(row: {
  attachment_url: string | null;
  attachment_type: string | null;
  attachment_name: string | null;
  attachment_size: number | null;
  attachment_mime: string | null;
}): MessageAttachment | undefined {
  if (!row.attachment_url || !row.attachment_type) return undefined;

  return {
    url: row.attachment_url,
    type: row.attachment_type as MessageAttachmentType,
    name: row.attachment_name ?? "archivo",
    size: row.attachment_size ?? undefined,
    mime: row.attachment_mime ?? undefined,
  };
}

export async function uploadChatAttachment(
  chatId: string,
  userId: string,
  file: File
): Promise<{
  url: string;
  type: MessageAttachmentType;
  name: string;
  size: number;
  mime: string;
} | null> {
  const type = getAttachmentTypeFromFile(file);
  if (!type) return null;

  const extension = file.name.split(".").pop()?.toLowerCase() ?? "bin";
  const path = `${chatId}/${userId}/${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from("chat-attachments")
    .upload(path, file, {
      cacheControl: "3600",
      contentType: file.type || undefined,
    });

  if (error) {
    console.error("No se pudo subir el adjunto:", error.message);
    return null;
  }

  const { data } = supabase.storage.from("chat-attachments").getPublicUrl(path);

  return {
    url: data.publicUrl,
    type,
    name: file.name,
    size: file.size,
    mime: file.type,
  };
}
