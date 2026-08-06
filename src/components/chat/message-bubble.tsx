import Image from "next/image";
import { CheckIcon, DoubleCheckIcon, FileIcon } from "@/components/icons";
import { formatBytes } from "@/lib/message-attachments";
import type { Message } from "@/types/chat";

interface MessageBubbleProps {
  message: Message;
  isOutgoing: boolean;
  showSender: boolean;
  onImageOpen?: (message: Message) => void;
}

function MessageMeta({
  message,
  isOutgoing,
  overlay,
}: {
  message: Message;
  isOutgoing: boolean;
  overlay?: boolean;
}) {
  return (
    <span
      className={`flex items-center gap-1 text-[11px] ${
        overlay
          ? "rounded-full bg-black/45 px-1.5 py-0.5 text-white/90"
          : isOutgoing
            ? "text-white/75"
            : "text-tg-muted"
      }`}
    >
      {message.time}
      {isOutgoing &&
        (message.status === "read" ? (
          <DoubleCheckIcon className="h-3 w-3.5 text-tg-read" />
        ) : message.status === "delivered" ? (
          <DoubleCheckIcon className="h-3 w-3.5 opacity-70" />
        ) : (
          <CheckIcon className="h-3 w-3.5" />
        ))}
    </span>
  );
}

export function MessageBubble({
  message,
  isOutgoing,
  showSender,
  onImageOpen,
}: MessageBubbleProps) {
  const attachment = message.attachment;
  const hasCaption = message.text.trim().length > 0;
  const isImageOnly = attachment?.type === "image" && !hasCaption;

  return (
    <div className={`flex ${isOutgoing ? "justify-end" : "justify-start"}`}>
      <div
        className={`relative max-w-[75%] shadow-sm sm:max-w-[65%] ${
          attachment
            ? "overflow-hidden rounded-2xl"
            : `rounded-2xl px-3 py-2 ${
                isOutgoing
                  ? "rounded-br-sm bg-tg-out text-white"
                  : "rounded-bl-sm bg-tg-bubble-in text-tg-text"
              }`
        } ${
          attachment
            ? isOutgoing
              ? "bg-tg-out text-white"
              : "bg-tg-bubble-in text-tg-text"
            : ""
        }`}
      >
        {showSender && !isOutgoing && (
          <p className="mb-0.5 px-3 pt-2 text-xs font-medium text-tg-blue">
            {message.senderId}
          </p>
        )}

        {attachment?.type === "image" && (
          <button
            type="button"
            onClick={() => onImageOpen?.(message)}
            className="block w-full cursor-zoom-in text-left"
          >
            <div className="relative max-w-[min(280px,100%)]">
              <Image
                src={attachment.url}
                alt={attachment.name}
                width={280}
                height={210}
                unoptimized
                className="h-auto max-h-72 w-full object-cover"
              />
              {isImageOnly && (
                <span className="absolute right-2 bottom-2">
                  <MessageMeta message={message} isOutgoing={isOutgoing} overlay />
                </span>
              )}
            </div>
          </button>
        )}

        {attachment?.type === "file" && (
          <a
            href={attachment.url}
            target="_blank"
            rel="noopener noreferrer"
            download={attachment.name}
            className={`mx-2 mt-2 flex items-center gap-3 rounded-xl px-3 py-2.5 transition-opacity hover:opacity-90 ${
              isOutgoing ? "bg-white/10" : "bg-tg-input"
            }`}
          >
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                isOutgoing ? "bg-white/15 text-white" : "bg-tg-blue/10 text-tg-blue"
              }`}
            >
              <FileIcon className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">
                {attachment.name}
              </span>
              {attachment.size !== undefined && (
                <span
                  className={`block text-xs ${
                    isOutgoing ? "text-white/70" : "text-tg-muted"
                  }`}
                >
                  {formatBytes(attachment.size)}
                </span>
              )}
            </span>
          </a>
        )}

        {(!attachment || hasCaption) && (
          <p
            className={`whitespace-pre-wrap break-words leading-snug ${
              attachment ? "px-3 py-2" : "pr-12"
            }`}
            style={{ fontSize: "var(--message-font-size, 15px)" }}
          >
            {message.text}
          </p>
        )}

        {!isImageOnly && (
          <span
            className={`flex justify-end px-3 pb-1.5 ${
              attachment && !hasCaption
                ? "pt-1"
                : attachment
                  ? ""
                  : "absolute right-2 bottom-1"
            }`}
          >
            <MessageMeta message={message} isOutgoing={isOutgoing} />
          </span>
        )}
      </div>
    </div>
  );
}
