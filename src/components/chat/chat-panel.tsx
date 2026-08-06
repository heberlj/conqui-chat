"use client";

import { useCallback, useState } from "react";
import { useChatStore } from "@/store/chat-store";
import { useAuthStore } from "@/store/auth-store";
import { useAllChats } from "@/hooks/use-all-chats";
import { ChatHeader } from "@/components/chat/chat-header";
import { MessageList } from "@/components/chat/message-list";
import { MessageInput } from "@/components/chat/message-input";
import { EmptyState } from "@/components/chat/empty-state";
import {
  ImageLightbox,
  type ImageLightboxData,
} from "@/components/chat/image-lightbox";
import type { Message } from "@/types/chat";

export function ChatPanel() {
  const selectedChatId = useChatStore((state) => state.selectedChatId);
  const selectChat = useChatStore((state) => state.selectChat);
  const openInfo = useChatStore((state) => state.openInfo);
  const messagesByChat = useChatStore((state) => state.messagesByChat);
  const user = useAuthStore((state) => state.user);
  const allChats = useAllChats();
  const [lightbox, setLightbox] = useState<ImageLightboxData | null>(null);

  const chat = allChats.find((item) => item.id === selectedChatId);

  const handleImageOpen = useCallback(
    (message: Message) => {
      if (message.attachment?.type !== "image") return;

      const senderName =
        message.senderId === "me"
          ? `${user?.nombre ?? ""} ${user?.apellido ?? ""}`.trim() || "Tú"
          : message.senderId;

      setLightbox({
        url: message.attachment.url,
        name: message.attachment.name,
        senderName,
        time: message.time,
      });
    },
    [user]
  );

  if (!chat) {
    return <EmptyState />;
  }

  const messages = messagesByChat[chat.id] ?? [];

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col bg-tg-chat">
      <ChatHeader
        chat={chat}
        onBack={() => selectChat(null)}
        onOpenInfo={openInfo}
      />
      <MessageList
        messages={messages}
        isGroup={chat.isGroup}
        isTyping={chat.isTyping}
        onImageOpen={handleImageOpen}
      />
      <MessageInput chatId={chat.id} />
      {lightbox && (
        <ImageLightbox data={lightbox} onClose={() => setLightbox(null)} />
      )}
    </div>
  );
}
