"use client";

import { useState } from "react";
import { ChatList } from "@/components/sidebar/chat-list";
import { UserMenu } from "@/components/sidebar/user-menu";
import { ProfileView } from "@/components/sidebar/profile-view";
import { SettingsView } from "@/components/sidebar/settings-view";
import { NotificationsView } from "@/components/sidebar/notifications-view";
import { GeneralView } from "@/components/sidebar/general-view";
import { DataStorageView } from "@/components/sidebar/data-storage-view";
import { PrivacySecurityView } from "@/components/sidebar/privacy-security-view";
import { LanguageView } from "@/components/sidebar/language-view";
import { ContactsView } from "@/components/sidebar/contacts-view";
import { useChatStore } from "@/store/chat-store";

type SidebarView =
  | "chats"
  | "profile"
  | "settings"
  | "notifications"
  | "general"
  | "data-storage"
  | "privacy"
  | "language"
  | "contacts";

export function Sidebar() {
  const [view, setView] = useState<SidebarView>("chats");
  const selectChat = useChatStore((state) => state.selectChat);

  if (view === "profile") {
    return (
      <aside className="flex h-full w-full flex-col bg-tg-panel md:w-[400px] md:shrink-0">
        <ProfileView onBack={() => setView("chats")} />
      </aside>
    );
  }

  if (view === "settings") {
    return (
      <aside className="flex h-full w-full flex-col bg-tg-panel md:w-[400px] md:shrink-0">
        <SettingsView
          onBack={() => setView("chats")}
          onOpenProfile={() => setView("profile")}
          onOpenNotifications={() => setView("notifications")}
          onOpenGeneral={() => setView("general")}
          onOpenDataStorage={() => setView("data-storage")}
          onOpenPrivacy={() => setView("privacy")}
          onOpenLanguage={() => setView("language")}
        />
      </aside>
    );
  }

  if (view === "notifications") {
    return (
      <aside className="flex h-full w-full flex-col bg-tg-panel md:w-[400px] md:shrink-0">
        <NotificationsView onBack={() => setView("settings")} />
      </aside>
    );
  }

  if (view === "general") {
    return (
      <aside className="flex h-full w-full flex-col bg-tg-panel md:w-[400px] md:shrink-0">
        <GeneralView onBack={() => setView("settings")} />
      </aside>
    );
  }

  if (view === "data-storage") {
    return (
      <aside className="flex h-full w-full flex-col bg-tg-panel md:w-[400px] md:shrink-0">
        <DataStorageView onBack={() => setView("settings")} />
      </aside>
    );
  }

  if (view === "privacy") {
    return (
      <aside className="flex h-full w-full flex-col bg-tg-panel md:w-[400px] md:shrink-0">
        <PrivacySecurityView onBack={() => setView("settings")} />
      </aside>
    );
  }

  if (view === "language") {
    return (
      <aside className="flex h-full w-full flex-col bg-tg-panel md:w-[400px] md:shrink-0">
        <LanguageView onBack={() => setView("settings")} />
      </aside>
    );
  }

  if (view === "contacts") {
    return (
      <aside className="flex h-full w-full flex-col bg-tg-panel md:w-[400px] md:shrink-0">
        <ContactsView
          onBack={() => setView("chats")}
          onChatStarted={(chatId) => {
            selectChat(chatId);
            setView("chats");
          }}
        />
      </aside>
    );
  }

  return (
    <aside className="flex h-full w-full flex-col bg-tg-panel md:w-[400px] md:shrink-0">
      <header className="flex items-center gap-2 px-4 py-3">
        <UserMenu
          onOpenProfile={() => setView("profile")}
          onOpenSettings={() => setView("settings")}
          onOpenContacts={() => setView("contacts")}
        />
      </header>

      <ChatList />
    </aside>
  );
}
