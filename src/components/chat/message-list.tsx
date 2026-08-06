"use client";

import { useEffect, useRef } from "react";
import { MessageBubble } from "@/components/chat/message-bubble";
import { TypingIndicator } from "@/components/chat/typing-indicator";
import type { Message } from "@/types/chat";

interface MessageListProps {
  messages: Message[];
  isGroup?: boolean;
  isTyping?: boolean;
  onImageOpen?: (message: Message) => void;
}

export function MessageList({
  messages,
  isGroup,
  isTyping,
  onImageOpen,
}: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, isTyping]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto px-3 py-4 sm:px-6 md:px-10">
      <div className="sticky top-0 z-10 mx-auto mb-2 rounded-full bg-tg-panel/90 px-3 py-1 text-xs font-medium text-tg-text-secondary shadow-sm">
        Hoy
      </div>

      {messages.map((message, index) => {
        const isOutgoing = message.senderId === "me";
        const previous = messages[index - 1];
        const showSender =
          !!isGroup && !isOutgoing && previous?.senderId !== message.senderId;

        return (
          <MessageBubble
            key={message.id}
            message={message}
            isOutgoing={isOutgoing}
            showSender={showSender}
            onImageOpen={onImageOpen}
          />
        );
      })}

      {isTyping && <TypingIndicator />}

      <div ref={bottomRef} />
    </div>
  );
}
