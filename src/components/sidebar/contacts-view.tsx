"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { useAuthStore } from "@/store/auth-store";
import { useChatStore } from "@/store/chat-store";
import { usePresenceStore } from "@/store/presence-store";
import { Avatar } from "@/components/ui/avatar";
import { BackIcon, SearchIcon } from "@/components/icons";
import { pickAvatarColor } from "@/lib/avatar-color";

interface ContactsViewProps {
  onBack: () => void;
  onChatStarted: (chatId: string) => void;
}

interface ContactProfile {
  id: string;
  nombre: string;
  apellido: string;
  username: string | null;
  rol: string | null;
  avatar_url: string | null;
  last_seen_at: string | null;
}

export function ContactsView({ onBack, onChatStarted }: ContactsViewProps) {
  const [query, setQuery] = useState("");
  const [contacts, setContacts] = useState<ContactProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [startingId, setStartingId] = useState<string | null>(null);

  const userId = useAuthStore((state) => state.userId);
  const startDirectChat = useChatStore((state) => state.startDirectChat);
  const onlineUserIds = usePresenceStore((state) => state.onlineUserIds);

  useEffect(() => {
    let active = true;

    (async () => {
      setIsLoading(true);
      const { data, error: fetchError } = await supabase
        .from("profiles")
        .select("id, nombre, apellido, username, rol, avatar_url, last_seen_at")
        .order("nombre", { ascending: true });

      if (!active) return;

      if (fetchError) {
        setError(
          "No se pudieron cargar los contactos. Verifica que hayas ejecutado la última versión de supabase/schema.sql."
        );
      } else {
        setContacts((data ?? []).filter((profile) => profile.id !== userId));
      }
      setIsLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [userId]);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredContacts = useMemo(() => {
    if (!normalizedQuery) return contacts;
    return contacts.filter((contact) => {
      const fullName = `${contact.nombre} ${contact.apellido}`.toLowerCase();
      const username = contact.username?.toLowerCase() ?? "";
      return (
        fullName.includes(normalizedQuery) || username.includes(normalizedQuery)
      );
    });
  }, [contacts, normalizedQuery]);

  const handleSelectContact = async (contact: ContactProfile) => {
    if (startingId) return;
    setStartingId(contact.id);
    setError(null);

    const chatId = await startDirectChat({
      id: contact.id,
      nombre: contact.nombre,
      apellido: contact.apellido,
      username: contact.username,
      rol: contact.rol,
      avatar_url: contact.avatar_url,
      last_seen_at: contact.last_seen_at,
    });

    setStartingId(null);

    if (!chatId) {
      setError(
        "No se pudo iniciar el chat. Verifica que hayas ejecutado la última versión de supabase/schema.sql."
      );
      return;
    }

    onChatStarted(chatId);
  };

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-3 border-b border-tg-border px-4 py-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Volver"
          className="flex h-9 w-9 items-center justify-center rounded-full text-tg-text-secondary transition-colors hover:bg-tg-hover"
        >
          <BackIcon className="h-5 w-5" />
        </button>
        <h2 className="flex-1 text-lg font-semibold text-tg-text">
          Contactos
        </h2>
      </header>

      <div className="px-3 py-3">
        <div className="flex items-center gap-2.5 rounded-full bg-tg-input px-4 py-3">
          <SearchIcon className="h-5 w-5 shrink-0 text-tg-muted" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            type="text"
            placeholder="Buscar por nombre o username"
            className="w-full bg-transparent text-base text-tg-text placeholder:text-tg-muted focus:outline-none"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-1">
        {error && (
          <p className="px-4 py-3 text-center text-sm text-red-500">{error}</p>
        )}

        {isLoading ? (
          <p className="px-4 py-10 text-center text-sm text-tg-muted">
            Cargando contactos...
          </p>
        ) : filteredContacts.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-tg-muted">
            <p>No se encontraron contactos</p>
            {!error && !normalizedQuery && contacts.length === 0 && (
              <p className="mt-2 text-xs text-tg-muted">
                Si otras personas ya se registraron pero no aparecen aquí,
                probablemente falta ejecutar la última versión de{" "}
                <code className="text-tg-text-secondary">
                  supabase/schema.sql
                </code>{" "}
                en el SQL Editor de Supabase (política &quot;Los usuarios
                autenticados pueden ver otros perfiles&quot;).
              </p>
            )}
          </div>
        ) : (
          filteredContacts.map((contact) => (
            <button
              key={contact.id}
              type="button"
              onClick={() => handleSelectContact(contact)}
              disabled={startingId === contact.id}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-tg-hover disabled:opacity-60"
            >
              <Avatar
                chat={{
                  name: `${contact.nombre} ${contact.apellido}`,
                  avatarLabel:
                    `${contact.nombre[0] ?? ""}${contact.apellido[0] ?? ""}`.toUpperCase(),
                  avatarColor: pickAvatarColor(contact.id),
                }}
                avatarUrl={contact.avatar_url ?? undefined}
                online={!!onlineUserIds[contact.id]}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-tg-text">
                  {contact.nombre} {contact.apellido}
                </p>
                <p className="truncate text-xs text-tg-text-secondary">
                  {onlineUserIds[contact.id]
                    ? "en línea"
                    : contact.username
                      ? `@${contact.username}`
                      : contact.rol}
                </p>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
