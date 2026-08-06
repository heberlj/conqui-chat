"use client";

import { useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import { useChatStore } from "@/store/chat-store";
import { useGeneralSettingsStore } from "@/store/general-settings-store";
import { AttachIcon, EmojiIcon, MicIcon, SendIcon } from "@/components/icons";

interface MessageInputProps {
  chatId: string;
}

const TYPING_BROADCAST_INTERVAL_MS = 2000;

function applyAutoTextReplacements(value: string): string {
  return value.replace(/--/g, "–").replace(/<</g, "«").replace(/>>/g, "»");
}

export function MessageInput({ chatId }: MessageInputProps) {
  const [text, setText] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sendMessage = useChatStore((state) => state.sendMessage);
  const sendAttachment = useChatStore((state) => state.sendAttachment);
  const sendError = useChatStore((state) => state.sendError);
  const clearSendError = useChatStore((state) => state.clearSendError);
  const isSendingAttachment = useChatStore((state) => state.isSendingAttachment);
  const broadcastTyping = useChatStore((state) => state.broadcastTyping);
  const sendShortcut = useGeneralSettingsStore((state) => state.sendShortcut);
  const autoTextReplacements = useGeneralSettingsStore(
    (state) => state.autoTextReplacements
  );
  const lastTypingBroadcastRef = useRef(0);

  const isBusy = isSendingAttachment;

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed || isBusy) return;
    sendMessage(chatId, trimmed);
    setText("");
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || isBusy) return;

    const caption = text.trim();
    const ok = await sendAttachment(chatId, file, caption);
    if (ok) setText("");
  };

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const value = event.target.value;
    setText(autoTextReplacements ? applyAutoTextReplacements(value) : value);

    const now = Date.now();
    if (
      value.trim() &&
      now - lastTypingBroadcastRef.current > TYPING_BROADCAST_INTERVAL_MS
    ) {
      lastTypingBroadcastRef.current = now;
      broadcastTyping(chatId);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const sendsWithPlainEnter = sendShortcut === "enter";
    const isSendCombo = sendsWithPlainEnter
      ? event.key === "Enter" && !event.shiftKey
      : event.key === "Enter" && (event.ctrlKey || event.metaKey);

    if (isSendCombo) {
      event.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="border-t border-tg-border bg-tg-panel">
      {sendError && (
        <div className="flex items-center justify-between gap-2 border-b border-tg-border px-4 py-2 text-xs text-red-500">
          <span>{sendError}</span>
          <button
            type="button"
            onClick={clearSendError}
            className="shrink-0 text-tg-text-secondary hover:text-tg-text"
          >
            Cerrar
          </button>
        </div>
      )}

      {isSendingAttachment && (
        <div className="border-b border-tg-border px-4 py-2 text-xs text-tg-text-secondary">
          Subiendo archivo…
        </div>
      )}

      <div className="flex items-end gap-2 px-3 py-2.5 md:px-4">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip,.rar,.7z,.csv,.mp3,.mp4,.mov,.webm"
          className="hidden"
          onChange={handleFileChange}
        />

        <button
          type="button"
          aria-label="Adjuntar"
          disabled={isBusy}
          onClick={() => fileInputRef.current?.click()}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-tg-text-secondary transition-colors hover:bg-tg-hover disabled:opacity-50"
        >
          <AttachIcon className="h-5 w-5" />
        </button>

        <div className="flex min-h-9 flex-1 items-center rounded-2xl bg-tg-input px-3">
          <textarea
            value={text}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            rows={1}
            disabled={isBusy}
            placeholder={
              sendShortcut === "enter"
                ? "Mensaje (Shift+Enter para salto de línea)"
                : "Mensaje (Ctrl+Enter para enviar)"
            }
            className="max-h-32 w-full resize-none bg-transparent py-2 text-sm text-tg-text placeholder:text-tg-muted focus:outline-none disabled:opacity-50"
          />
          <button
            type="button"
            aria-label="Emoji"
            className="flex h-8 w-8 shrink-0 items-center justify-center text-tg-text-secondary hover:text-tg-text"
          >
            <EmojiIcon className="h-5 w-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={text.trim() && !isBusy ? handleSend : undefined}
          disabled={isBusy}
          aria-label={text.trim() ? "Enviar mensaje" : "Mensaje de voz"}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-tg-blue text-white transition-transform active:scale-95 disabled:opacity-50"
        >
          {text.trim() ? (
            <SendIcon className="h-4.5 w-4.5 -translate-x-px" />
          ) : (
            <MicIcon className="h-5 w-5" />
          )}
        </button>
      </div>
    </div>
  );
}
