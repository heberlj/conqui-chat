"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import {
  BackIcon,
  BlockIcon,
  MoreIcon,
  MuteIcon,
  PinIcon,
  SelectIcon,
  TrashIcon,
  VerifiedIcon,
} from "@/components/icons";
import { useChatStore } from "@/store/chat-store";
import { getChatStatusLabel } from "@/lib/chat-status";
import type { Chat } from "@/types/chat";

interface ChatHeaderProps {
  chat: Chat;
  onBack: () => void;
  onOpenInfo: () => void;
}

function MenuOption({
  icon,
  label,
  onClick,
  danger,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 px-3.5 py-2.5 text-left text-sm transition-colors hover:bg-tg-hover ${
        danger ? "text-red-500" : "text-tg-text"
      }`}
    >
      <span className={danger ? "text-red-500" : "text-tg-text-secondary"}>
        {icon}
      </span>
      <span>{label}</span>
    </button>
  );
}

export function ChatHeader({ chat, onBack, onOpenInfo }: ChatHeaderProps) {
  const status = getChatStatusLabel(chat);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const mutedOverrides = useChatStore((state) => state.mutedOverrides);
  const pinnedOverrides = useChatStore((state) => state.pinnedOverrides);
  const blockedUserIds = useChatStore((state) => state.blockedUserIds);
  const toggleMute = useChatStore((state) => state.toggleMute);
  const togglePin = useChatStore((state) => state.togglePin);
  const toggleBlock = useChatStore((state) => state.toggleBlock);
  const deleteChat = useChatStore((state) => state.deleteChat);

  const isMuted = mutedOverrides[chat.id] ?? chat.isMuted ?? false;
  const isPinned = pinnedOverrides[chat.id] ?? chat.isPinned ?? false;
  const isDirectChat = !!chat.contactUserId;
  const isBlocked = chat.contactUserId
    ? !!blockedUserIds[chat.contactUserId]
    : false;

  useEffect(() => {
    if (!menuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  const handleDelete = () => {
    setMenuOpen(false);
    if (window.confirm(`¿Eliminar la conversación con ${chat.name}?`)) {
      deleteChat(chat.id);
      onBack();
    }
  };

  return (
    <header className="flex items-center gap-2 border-b border-tg-border bg-tg-panel px-3 py-2.5 md:px-4">
      <button
        type="button"
        onClick={onBack}
        aria-label="Volver"
        className="flex h-9 w-9 items-center justify-center rounded-full text-tg-text-secondary hover:bg-tg-hover md:hidden"
      >
        <BackIcon className="h-5 w-5" />
      </button>

      <button
        type="button"
        onClick={onOpenInfo}
        className="flex min-w-0 flex-1 items-center gap-2 rounded-lg py-1 text-left transition-colors hover:bg-tg-hover"
      >
        <Avatar
          chat={chat}
          size="sm"
          avatarUrl={chat.avatarUrl}
          online={chat.online}
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <span className="truncate font-medium text-tg-text">
              {chat.name}
            </span>
            {chat.isVerified && (
              <VerifiedIcon className="h-4 w-4 shrink-0" />
            )}
          </div>
          <p
            className={`truncate text-xs ${chat.isTyping ? "text-tg-blue" : "text-tg-muted"}`}
          >
            {status}
          </p>
        </div>
      </button>

      <div ref={menuRef} className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((value) => !value)}
          aria-label="Más opciones"
          className="flex h-9 w-9 items-center justify-center rounded-full text-tg-text-secondary hover:bg-tg-hover"
        >
          <MoreIcon className="h-5 w-5" />
        </button>

        {menuOpen && (
          <div className="absolute top-full right-0 z-20 mt-2 w-56 rounded-xl bg-tg-panel py-1.5 shadow-xl ring-1 ring-tg-border">
            <MenuOption
              icon={<PinIcon className="h-4.5 w-4.5" />}
              label={isPinned ? "Desfijar chat" : "Fijar chat"}
              onClick={() => {
                setMenuOpen(false);
                togglePin(chat.id);
              }}
            />
            <MenuOption
              icon={<MuteIcon className="h-4.5 w-4.5" />}
              label={isMuted ? "Activar sonido..." : "Silenciar..."}
              onClick={() => {
                setMenuOpen(false);
                toggleMute(chat.id);
              }}
            />
            <MenuOption
              icon={<SelectIcon className="h-4.5 w-4.5" />}
              label="Seleccionar mensajes"
              onClick={() => setMenuOpen(false)}
            />
            {isDirectChat && (
              <MenuOption
                icon={<BlockIcon className="h-4.5 w-4.5" />}
                label={isBlocked ? "Desbloquear usuario" : "Bloquear usuario"}
                onClick={() => {
                  setMenuOpen(false);
                  void toggleBlock(chat.id);
                }}
              />
            )}
            <MenuOption
              icon={<TrashIcon className="h-4.5 w-4.5" />}
              label="Eliminar chat"
              onClick={handleDelete}
              danger
            />
          </div>
        )}
      </div>
    </header>
  );
}
