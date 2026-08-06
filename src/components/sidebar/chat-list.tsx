"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { pickAvatarColor } from "@/lib/avatar-color";
import { useChatStore } from "@/store/chat-store";
import { useAuthStore } from "@/store/auth-store";
import { useAllChats } from "@/hooks/use-all-chats";
import { BackIcon, SearchIcon } from "@/components/icons";
import { Avatar } from "@/components/ui/avatar";
import { ChatListItem } from "@/components/sidebar/chat-list-item";
import type { Chat } from "@/types/chat";

type SearchTab = "chats" | "asociaciones";

interface FoundUser {
  id: string;
  nombre: string;
  apellido: string;
  username: string | null;
  rol: string | null;
  avatar_url: string | null;
  last_seen_at: string | null;
}

const TABS: { id: SearchTab; label: string }[] = [
  { id: "chats", label: "Chats" },
  { id: "asociaciones", label: "Asociaciones" },
];

function sortByPinned(list: Chat[], pinnedOverrides: Record<string, boolean>) {
  const isPinned = (chat: Chat) => pinnedOverrides[chat.id] ?? chat.isPinned ?? false;
  return [...list].sort((a, b) => {
    const pinnedA = isPinned(a);
    const pinnedB = isPinned(b);
    if (pinnedA !== pinnedB) return pinnedA ? -1 : 1;
    return 0;
  });
}

export function ChatList() {
  const [query, setQuery] = useState("");
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [tab, setTab] = useState<SearchTab>("chats");
  const inputRef = useRef<HTMLInputElement>(null);

  const [foundUsers, setFoundUsers] = useState<FoundUser[]>([]);
  const [isSearchingUsers, setIsSearchingUsers] = useState(false);
  const [startingUserId, setStartingUserId] = useState<string | null>(null);

  const selectedChatId = useChatStore((state) => state.selectedChatId);
  const selectChat = useChatStore((state) => state.selectChat);
  const mutedOverrides = useChatStore((state) => state.mutedOverrides);
  const pinnedOverrides = useChatStore((state) => state.pinnedOverrides);
  const hiddenChatIds = useChatStore((state) => state.hiddenChatIds);
  const directChats = useChatStore((state) => state.directChats);
  const startDirectChat = useChatStore((state) => state.startDirectChat);
  const userId = useAuthStore((state) => state.userId);
  const userAsociacion = useAuthStore((state) => state.user?.asociacion);
  const allChats = useAllChats();

  const knownContactIds = useMemo(
    () =>
      new Set(
        Object.values(directChats)
          .map((chat) => chat.contactUserId)
          .filter((id): id is string => !!id)
      ),
    [directChats]
  );

  const visibleChats = useMemo(
    () => allChats.filter((chat) => !hiddenChatIds[chat.id]),
    [allChats, hiddenChatIds]
  );

  const associationGroups = useMemo(
    () => visibleChats.filter((chat) => !!chat.associationCode),
    [visibleChats]
  );

  // En la lista principal solo aparece el grupo global de la asociación a
  // la que pertenece el usuario (elegida al registrarse); el resto de
  // asociaciones quedan disponibles para descubrir desde el buscador.
  const mainChats = useMemo(
    () =>
      visibleChats.filter(
        (chat) =>
          !chat.associationCode || chat.associationCode === userAsociacion
      ),
    [visibleChats, userAsociacion]
  );
  const sortedMainChats = useMemo(
    () => sortByPinned(mainChats, pinnedOverrides),
    [mainChats, pinnedOverrides]
  );

  const normalizedQuery = query.trim().toLowerCase();

  const searchChatResults = useMemo(() => {
    if (!normalizedQuery) return [];
    return visibleChats.filter((chat) =>
      chat.name.toLowerCase().includes(normalizedQuery)
    );
  }, [visibleChats, normalizedQuery]);

  const filteredAssociationGroups = useMemo(() => {
    if (!normalizedQuery) return associationGroups;
    return associationGroups.filter((chat) =>
      chat.name.toLowerCase().includes(normalizedQuery)
    );
  }, [associationGroups, normalizedQuery]);

  // Busca usuarios reales registrados que coincidan con la búsqueda (no
  // solo chats que ya tengas), para poder iniciar una conversación nueva
  // directamente desde la barra de búsqueda, como en Telegram.
  useEffect(() => {
    // setState se dispara dentro de setTimeout (incluso con 0ms) en vez de
    // directamente en el cuerpo del efecto, para evitar renders en cascada.
    if (!isSearchActive || tab !== "chats" || !normalizedQuery) {
      const resetId = setTimeout(() => setFoundUsers([]), 0);
      return () => clearTimeout(resetId);
    }

    let active = true;
    const searchingId = setTimeout(() => setIsSearchingUsers(true), 0);

    const timeout = setTimeout(async () => {
      const { data } = await supabase
        .from("profiles")
        .select("id, nombre, apellido, username, rol, avatar_url, last_seen_at")
        .or(
          `nombre.ilike.%${normalizedQuery}%,apellido.ilike.%${normalizedQuery}%,username.ilike.%${normalizedQuery}%`
        )
        .limit(15);

      if (!active) return;
      setFoundUsers(
        (data ?? []).filter(
          (profile) => profile.id !== userId && !knownContactIds.has(profile.id)
        )
      );
      setIsSearchingUsers(false);
    }, 300);

    return () => {
      active = false;
      clearTimeout(searchingId);
      clearTimeout(timeout);
    };
  }, [isSearchActive, tab, normalizedQuery, userId, knownContactIds]);

  const handleStartUserChat = async (user: FoundUser) => {
    if (startingUserId) return;
    setStartingUserId(user.id);
    const chatId = await startDirectChat({
      id: user.id,
      nombre: user.nombre,
      apellido: user.apellido,
      username: user.username,
      rol: user.rol,
      avatar_url: user.avatar_url,
      last_seen_at: user.last_seen_at,
    });
    setStartingUserId(null);
    if (chatId) {
      selectChat(chatId);
      closeSearch();
    }
  };

  const closeSearch = () => {
    setIsSearchActive(false);
    setTab("chats");
    setQuery("");
    inputRef.current?.blur();
  };

  const handleSelectChat = (chatId: string) => {
    selectChat(chatId);
    closeSearch();
  };

  const renderChatItem = (chat: Chat) => (
    <ChatListItem
      key={chat.id}
      chat={chat}
      active={chat.id === selectedChatId}
      muted={mutedOverrides[chat.id] ?? chat.isMuted ?? false}
      pinned={pinnedOverrides[chat.id] ?? chat.isPinned ?? false}
      onSelect={() => handleSelectChat(chat.id)}
    />
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="px-3 pb-3">
        <div className="flex items-center gap-2">
          {isSearchActive && (
            <button
              type="button"
              onClick={closeSearch}
              aria-label="Cerrar búsqueda"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-tg-text-secondary transition-colors hover:bg-tg-hover"
            >
              <BackIcon className="h-5 w-5" />
            </button>
          )}
          <div className="flex flex-1 items-center gap-2.5 rounded-full bg-tg-input px-4 py-3">
            <SearchIcon className="h-5 w-5 shrink-0 text-tg-muted" />
            <input
              ref={inputRef}
              value={query}
              onFocus={() => setIsSearchActive(true)}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") closeSearch();
              }}
              type="text"
              placeholder="Buscar"
              className="w-full bg-transparent text-base text-tg-text placeholder:text-tg-muted focus:outline-none"
            />
          </div>
        </div>

        {isSearchActive && (
          <div className="mt-3 flex items-center gap-5 border-b border-tg-border px-1">
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`relative pb-2.5 text-sm font-medium transition-colors ${
                  tab === item.id
                    ? "text-tg-blue"
                    : "text-tg-text-secondary hover:text-tg-text"
                }`}
              >
                {item.label}
                {tab === item.id && (
                  <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-tg-blue" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {isSearchActive ? (
          tab === "asociaciones" ? (
            filteredAssociationGroups.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-tg-muted">
                No se encontraron asociaciones
              </p>
            ) : (
              filteredAssociationGroups.map(renderChatItem)
            )
          ) : normalizedQuery === "" ? (
            <p className="px-4 py-10 text-center text-sm text-tg-muted">
              Escribe para buscar chats
            </p>
          ) : (
            <>
              {searchChatResults.length > 0 && searchChatResults.map(renderChatItem)}

              {(isSearchingUsers || foundUsers.length > 0) && (
                <p className="px-4 pt-3 pb-1 text-xs font-medium tracking-wide text-tg-text-secondary uppercase">
                  Contactos
                </p>
              )}
              {isSearchingUsers ? (
                <p className="px-4 py-3 text-center text-sm text-tg-muted">
                  Buscando...
                </p>
              ) : (
                foundUsers.map((user) => (
                  <button
                    key={user.id}
                    type="button"
                    disabled={startingUserId === user.id}
                    onClick={() => handleStartUserChat(user)}
                    className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-tg-hover disabled:opacity-60"
                  >
                    <Avatar
                      chat={{
                        name: `${user.nombre} ${user.apellido}`,
                        avatarLabel:
                          `${user.nombre[0] ?? ""}${user.apellido[0] ?? ""}`.toUpperCase(),
                        avatarColor: pickAvatarColor(user.id),
                      }}
                      avatarUrl={user.avatar_url ?? undefined}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-[15px] text-tg-text">
                        {user.nombre} {user.apellido}
                      </p>
                      <p className="truncate text-sm text-tg-text-secondary">
                        {user.username ? `@${user.username}` : user.rol}
                      </p>
                    </div>
                  </button>
                ))
              )}

              {searchChatResults.length === 0 &&
                !isSearchingUsers &&
                foundUsers.length === 0 && (
                  <p className="px-4 py-6 text-center text-sm text-tg-muted">
                    No se encontraron chats ni contactos
                  </p>
                )}
            </>
          )
        ) : sortedMainChats.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-tg-muted">
            No se encontraron chats
          </p>
        ) : (
          sortedMainChats.map(renderChatItem)
        )}
      </div>
    </div>
  );
}
