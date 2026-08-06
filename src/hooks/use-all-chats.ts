import { useMemo } from "react";
import { chats } from "@/lib/mock-data";
import { useChatStore } from "@/store/chat-store";
import { usePresenceStore } from "@/store/presence-store";
import type { Chat } from "@/types/chat";

/** Combina los chats "de sistema" (mock-data.ts) con los chats directos
 * reales descubiertos en tiempo de ejecución, y les aplica los overrides en
 * vivo (última vista previa, no leídos, miembros, en línea, escribiendo...)
 * que llegan por Realtime/Presence. */
export function useAllChats(): Chat[] {
  const directChats = useChatStore((state) => state.directChats);
  const lastMessagePreview = useChatStore((state) => state.lastMessagePreview);
  const unreadOverrides = useChatStore((state) => state.unreadOverrides);
  const memberCountOverrides = useChatStore(
    (state) => state.memberCountOverrides
  );
  const membersByChat = useChatStore((state) => state.membersByChat);
  const typingByChat = useChatStore((state) => state.typingByChat);
  const onlineUserIds = usePresenceStore((state) => state.onlineUserIds);

  return useMemo(() => {
    const resolve = (chat: Chat): Chat => {
      const preview = lastMessagePreview[chat.id];
      const prefix = preview?.isMe
        ? "Tú: "
        : chat.isGroup && preview?.senderName
          ? `${preview.senderName}: `
          : "";
      const loadedMembers = membersByChat[chat.id];
      const memberCount = chat.associationCode
        ? loadedMembers !== undefined
          ? loadedMembers.length
          : (memberCountOverrides[chat.id] ?? 0)
        : memberCountOverrides[chat.id] ?? chat.memberCount;

      return {
        ...chat,
        lastMessage: preview ? `${prefix}${preview.text}` : chat.lastMessage,
        lastMessageTime: preview ? preview.time : chat.lastMessageTime,
        unreadCount: unreadOverrides[chat.id] ?? chat.unreadCount,
        memberCount,
        online: chat.contactUserId
          ? !!onlineUserIds[chat.contactUserId]
          : chat.online,
        isTyping: typingByChat[chat.id] ?? chat.isTyping,
      };
    };

    return [...chats.map(resolve), ...Object.values(directChats).map(resolve)];
  }, [
    directChats,
    lastMessagePreview,
    unreadOverrides,
    memberCountOverrides,
    membersByChat,
    typingByChat,
    onlineUserIds,
  ]);
}
