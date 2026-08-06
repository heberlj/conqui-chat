"use client";

import { useEffect } from "react";
import { Sidebar } from "@/components/sidebar/sidebar";
import { ChatPanel } from "@/components/chat/chat-panel";
import { UserInfoPanel } from "@/components/chat/user-info-panel";
import { useChatStore } from "@/store/chat-store";
import { useAuthStore } from "@/store/auth-store";
import { usePresenceStore } from "@/store/presence-store";
import { useAllChats } from "@/hooks/use-all-chats";

export function ConquiChatApp() {
  const selectedChatId = useChatStore((state) => state.selectedChatId);
  const isInfoOpen = useChatStore((state) => state.isInfoOpen);
  const closeInfo = useChatStore((state) => state.closeInfo);
  const initializeRealtime = useChatStore((state) => state.initializeRealtime);
  const stopRealtime = useChatStore((state) => state.stopRealtime);
  const initializePresence = usePresenceStore((state) => state.initializePresence);
  const stopPresence = usePresenceStore((state) => state.stopPresence);
  const userId = useAuthStore((state) => state.userId);
  const allChats = useAllChats();

  useEffect(() => {
    if (userId) {
      initializeRealtime(userId);
      initializePresence(userId);
    }
    return () => {
      stopRealtime();
      stopPresence();
    };
  }, [userId, initializeRealtime, stopRealtime, initializePresence, stopPresence]);

  const infoChat = allChats.find((chat) => chat.id === selectedChatId);
  const showInfo = !!infoChat && isInfoOpen;
  const showChat = !!selectedChatId && !showInfo;

  return (
    <div className="flex h-dvh w-full gap-0 overflow-hidden bg-tg-chat p-0 md:gap-3 md:p-3">
      <div
        className={`h-full w-full overflow-hidden rounded-none md:w-auto md:rounded-2xl md:shadow-sm ${selectedChatId ? "hidden md:flex" : "flex"}`}
      >
        <Sidebar />
      </div>
      <div
        className={`h-full min-w-0 flex-1 overflow-hidden rounded-none md:rounded-2xl md:shadow-sm ${showChat ? "flex" : "hidden"} ${selectedChatId ? "md:flex" : "md:hidden"}`}
      >
        <ChatPanel />
      </div>
      {showInfo && (
        <div className="flex h-full w-full overflow-hidden rounded-none md:w-[420px] md:shrink-0 md:rounded-2xl md:shadow-sm">
          <UserInfoPanel chat={infoChat} onClose={closeInfo} />
        </div>
      )}
    </div>
  );
}
