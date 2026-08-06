import { create } from "zustand";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase/client";
import { pickAvatarColor } from "@/lib/avatar-color";
import {
  buildMessageAttachment,
  formatMessagePreviewText,
  uploadChatAttachment,
  validateAttachmentFile,
} from "@/lib/message-attachments";
import { chats, messagesByChat } from "@/lib/mock-data";
import { useAuthStore } from "@/store/auth-store";
import { useGeneralSettingsStore } from "@/store/general-settings-store";
import type { Chat, Message } from "@/types/chat";

// Los grupos globales de asociación (ver src/lib/mock-data.ts) son chats
// reales respaldados por Supabase (tablas chats/chat_members/messages, ver
// supabase/schema.sql). Los chats directos con otros usuarios reales
// (state.directChats) también lo son. El resto (ej. "Mensajes guardados")
// sigue siendo local a este navegador.
const ASSOCIATION_CHAT_IDS = chats
  .filter((chat) => !!chat.associationCode)
  .map((chat) => chat.id);

const ASSOCIATION_CODE_BY_CHAT_ID: Record<string, string> = Object.fromEntries(
  chats
    .filter((chat) => chat.associationCode)
    .map((chat) => [chat.id, chat.associationCode!])
);

interface MessagePreview {
  text: string;
  time: string;
  isMe: boolean;
  senderName?: string;
}

interface ProfileLite {
  id: string;
  nombre: string;
  apellido: string;
  username?: string | null;
  rol?: string | null;
  avatar_url?: string | null;
  last_seen_at?: string | null;
}

const PROFILE_COLUMNS = "id, nombre, apellido, username, rol, avatar_url, last_seen_at";

interface MemberReceipt {
  userId: string;
  lastReadAt: string;
  lastDeliveredAt: string;
}

// Los recibos de entrega/lectura (chat_members.last_read_at /
// last_delivered_at) solo se usan para calcular ✓/✓✓/✓✓ azul en chats
// directos: en grupos (asociaciones) sería "leído por TODOS los miembros",
// algo que casi nunca ocurre y que Telegram tampoco muestra así.
function isDirectChatId(chatId: string): boolean {
  return chatId.startsWith("direct:");
}

function computeMessageStatus(
  chatId: string,
  createdAt: string | undefined,
  receipts: MemberReceipt[]
): Message["status"] {
  if (!createdAt || !isDirectChatId(chatId) || receipts.length === 0) {
    return "sent";
  }
  const created = new Date(createdAt).getTime();
  const allRead = receipts.every(
    (r) => new Date(r.lastReadAt).getTime() >= created
  );
  if (allRead) return "read";
  const allDelivered = receipts.every(
    (r) => new Date(r.lastDeliveredAt).getTime() >= created
  );
  if (allDelivered) return "delivered";
  return "sent";
}

async function markChatRead(chatId: string, userId: string) {
  const nowIso = new Date().toISOString();
  const { error } = await supabase
    .from("chat_members")
    .update({ last_read_at: nowIso, last_delivered_at: nowIso })
    .eq("chat_id", chatId)
    .eq("user_id", userId);
  if (error) console.error("No se pudo marcar como leído:", error.message);
}

async function markChatDelivered(chatId: string, userId: string) {
  const { error } = await supabase
    .from("chat_members")
    .update({ last_delivered_at: new Date().toISOString() })
    .eq("chat_id", chatId)
    .eq("user_id", userId);
  if (error) console.error("No se pudo marcar como entregado:", error.message);
}

interface MessageRow {
  id: string;
  chat_id: string;
  sender_id: string | null;
  text: string;
  created_at: string;
  attachment_url: string | null;
  attachment_type: string | null;
  attachment_name: string | null;
  attachment_size: number | null;
  attachment_mime: string | null;
  profiles:
    | { nombre: string; apellido: string }
    | { nombre: string; apellido: string }[]
    | null;
}

function buildMessageFromRow(
  row: MessageRow,
  chatId: string,
  currentUserId: string | null,
  receipts: MemberReceipt[]
): Message {
  const isMe = row.sender_id === currentUserId;
  const profile = firstOf(row.profiles);
  const senderId = isMe
    ? "me"
    : row.sender_id
      ? profile
        ? `${profile.nombre} ${profile.apellido}`
        : "Miembro"
      : "ConquiChat";

  return {
    id: row.id,
    chatId,
    senderId,
    text: row.text,
    time: formatTime(row.created_at),
    createdAt: row.created_at,
    status: isMe
      ? computeMessageStatus(chatId, row.created_at, receipts)
      : undefined,
    attachment: buildMessageAttachment(row),
  };
}

function firstOf<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

export interface ChatMemberInfo {
  id: string;
  name: string;
  avatarLabel: string;
  avatarColor: string;
  avatarUrl?: string;
  username?: string;
  rol?: string;
}

export interface BlockedUserInfo {
  id: string;
  name: string;
  avatarLabel: string;
  avatarColor: string;
  avatarUrl?: string;
}

interface ChatMemberRow {
  user_id: string;
  profiles:
    | {
        nombre: string;
        apellido: string;
        avatar_url: string | null;
        rol: string | null;
        username: string | null;
      }
    | {
        nombre: string;
        apellido: string;
        avatar_url: string | null;
        rol: string | null;
        username: string | null;
      }[]
    | null;
}

const senderNameCache = new Map<string, string>();

async function resolveSenderName(senderId: string | null): Promise<string> {
  if (!senderId) return "ConquiChat";
  const cached = senderNameCache.get(senderId);
  if (cached) return cached;

  const { data } = await supabase
    .from("profiles")
    .select("nombre, apellido")
    .eq("id", senderId)
    .single();

  const name = data ? `${data.nombre} ${data.apellido}` : "Miembro";
  senderNameCache.set(senderId, name);
  return name;
}

function formatTime(isoDate: string): string {
  const timeFormat = useGeneralSettingsStore.getState().timeFormat;
  return new Date(isoDate).toLocaleTimeString("es", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: timeFormat === "12h",
  });
}

function buildBlockedUser(profile: {
  id: string;
  nombre: string;
  apellido: string;
  avatar_url?: string | null;
}): BlockedUserInfo {
  return {
    id: profile.id,
    name: `${profile.nombre} ${profile.apellido}`.trim(),
    avatarLabel:
      `${profile.nombre[0] ?? ""}${profile.apellido[0] ?? ""}`.toUpperCase(),
    avatarColor: pickAvatarColor(profile.id),
    avatarUrl: profile.avatar_url ?? undefined,
  };
}

function buildDirectChat(chatId: string, profile: ProfileLite): Chat {
  const name = `${profile.nombre} ${profile.apellido}`.trim();
  const initials =
    `${profile.nombre[0] ?? ""}${profile.apellido[0] ?? ""}`.toUpperCase();
  return {
    id: chatId,
    name,
    avatarLabel: initials,
    avatarColor: pickAvatarColor(profile.id),
    avatarUrl: profile.avatar_url ?? undefined,
    username: profile.username ?? undefined,
    rol: profile.rol ?? undefined,
    lastMessage: "",
    lastMessageTime: "",
    contactUserId: profile.id,
    lastSeenAt: profile.last_seen_at ?? undefined,
  };
}

interface ChatStore {
  selectedChatId: string | null;
  messagesByChat: Record<string, Message[]>;
  directChats: Record<string, Chat>;
  memberCountOverrides: Record<string, number>;
  isInfoOpen: boolean;
  mutedOverrides: Record<string, boolean>;
  pinnedOverrides: Record<string, boolean>;
  hiddenChatIds: Record<string, boolean>;
  clearedAtByChat: Record<string, string>;
  blockedUserIds: Record<string, true>;
  blockedUsers: BlockedUserInfo[];
  sendError: string | null;
  isSendingAttachment: boolean;
  unreadOverrides: Record<string, number>;
  lastMessagePreview: Record<string, MessagePreview>;
  receiptsByChat: Record<string, MemberReceipt[]>;
  typingByChat: Record<string, boolean>;
  membersByChat: Record<string, ChatMemberInfo[]>;
  realtimeInitialized: boolean;
  selectChat: (chatId: string | null) => void;
  sendMessage: (chatId: string, text: string) => void;
  sendAttachment: (
    chatId: string,
    file: File,
    caption?: string
  ) => Promise<boolean>;
  loadMessagesForChat: (chatId: string) => Promise<void>;
  loadMembersForChat: (chatId: string) => Promise<void>;
  refreshAssociationMemberCounts: () => Promise<void>;
  startDirectChat: (profile: ProfileLite) => Promise<string | null>;
  initializeRealtime: (userId: string) => void;
  stopRealtime: () => void;
  broadcastTyping: (chatId: string) => void;
  openInfo: () => void;
  closeInfo: () => void;
  toggleMute: (chatId: string) => void;
  togglePin: (chatId: string) => void;
  toggleBlock: (chatId: string) => Promise<void>;
  unblockUser: (userId: string) => Promise<void>;
  deleteChat: (chatId: string) => Promise<void>;
  clearSendError: () => void;
}

let globalChannel: RealtimeChannel | null = null;
const typingTimers = new Map<string, ReturnType<typeof setTimeout>>();

export const useChatStore = create<ChatStore>((set, get) => {
  function isRealChatId(chatId: string): boolean {
    return ASSOCIATION_CHAT_IDS.includes(chatId) || chatId in get().directChats;
  }

  function isPersistedChatId(chatId: string): boolean {
    return (
      chatId !== "saved" &&
      (ASSOCIATION_CHAT_IDS.includes(chatId) ||
        chatId.startsWith("direct:") ||
        chatId in get().directChats)
    );
  }

  async function unhideChatIfNeeded(chatId: string, userId: string) {
    if (!get().hiddenChatIds[chatId]) return;
    await supabase
      .from("hidden_chats")
      .delete()
      .eq("user_id", userId)
      .eq("chat_id", chatId);
    set((state) => {
      const hiddenChatIds = { ...state.hiddenChatIds };
      delete hiddenChatIds[chatId];
      return { hiddenChatIds };
    });
  }

  // Recalcula el ✓/✓✓/✓✓ azul de mis mensajes ya cargados en este chat,
  // usando los recibos más recientes de los demás miembros.
  function applyStatusesForChat(chatId: string) {
    if (!isDirectChatId(chatId)) return;
    const receipts = get().receiptsByChat[chatId] ?? [];
    set((state) => {
      const messages = state.messagesByChat[chatId];
      if (!messages) return {};
      let changed = false;
      const updated = messages.map((message) => {
        if (message.senderId !== "me") return message;
        const status = computeMessageStatus(chatId, message.createdAt, receipts);
        if (status === message.status) return message;
        changed = true;
        return { ...message, status };
      });
      if (!changed) return {};
      return { messagesByChat: { ...state.messagesByChat, [chatId]: updated } };
    });
  }

  return {
    selectedChatId: null,
    messagesByChat,
    directChats: {},
    memberCountOverrides: {},
    isInfoOpen: false,
    mutedOverrides: {},
    pinnedOverrides: {},
    hiddenChatIds: {},
    clearedAtByChat: {},
    blockedUserIds: {},
    blockedUsers: [],
    sendError: null,
    isSendingAttachment: false,
    unreadOverrides: {},
    lastMessagePreview: {},
    receiptsByChat: {},
    typingByChat: {},
    membersByChat: {},
    realtimeInitialized: false,

    selectChat: (chatId) => {
      set({ selectedChatId: chatId, isInfoOpen: false });
      if (chatId && isRealChatId(chatId)) {
        set((state) => ({
          unreadOverrides: { ...state.unreadOverrides, [chatId]: 0 },
        }));
        get().loadMessagesForChat(chatId);
        if (ASSOCIATION_CHAT_IDS.includes(chatId)) {
          get().loadMembersForChat(chatId);
        }
        const currentUserId = useAuthStore.getState().userId;
        if (currentUserId) markChatRead(chatId, currentUserId);
      }
    },

    loadMessagesForChat: async (chatId) => {
      const { data, error } = await supabase
        .from("messages")
        .select(
          "id, chat_id, sender_id, text, created_at, attachment_url, attachment_type, attachment_name, attachment_size, attachment_mime, profiles(nombre, apellido)"
        )
        .eq("chat_id", chatId)
        .order("created_at", { ascending: true });

      if (error || !data) return;

      const currentUserId = useAuthStore.getState().userId;
      const rows = data as unknown as MessageRow[];
      const receipts = get().receiptsByChat[chatId] ?? [];

      const nextMessages: Message[] = rows.map((row) =>
        buildMessageFromRow(row, chatId, currentUserId, receipts)
      );

      set((state) => ({
        messagesByChat: { ...state.messagesByChat, [chatId]: nextMessages },
      }));
    },

    loadMembersForChat: async (chatId) => {
      if (!isRealChatId(chatId)) return;

      const assocCode = ASSOCIATION_CODE_BY_CHAT_ID[chatId];
      const members: ChatMemberInfo[] = [];

      if (assocCode) {
        // Para grupos de asociación, la lista y el conteo salen de profiles
        // (todos los usuarios autenticados pueden verlos), no de chat_members
        // (RLS solo deja ver miembros de chats donde participas).
        const { data, error } = await supabase
          .from("profiles")
          .select("id, nombre, apellido, avatar_url, rol, username")
          .eq("asociacion", assocCode);

        if (error || !data) return;

        for (const profile of data) {
          members.push({
            id: profile.id,
            name: `${profile.nombre} ${profile.apellido}`.trim(),
            avatarLabel:
              `${profile.nombre[0] ?? ""}${profile.apellido[0] ?? ""}`.toUpperCase(),
            avatarColor: pickAvatarColor(profile.id),
            avatarUrl: profile.avatar_url ?? undefined,
            username: profile.username ?? undefined,
            rol: profile.rol ?? undefined,
          });
        }
      } else {
        const { data, error } = await supabase
          .from("chat_members")
          .select("user_id, profiles(nombre, apellido, avatar_url, rol, username)")
          .eq("chat_id", chatId);

        if (error || !data) return;

        const rows = data as unknown as ChatMemberRow[];
        for (const row of rows) {
          const profile = firstOf(row.profiles);
          if (!profile) continue;
          members.push({
            id: row.user_id,
            name: `${profile.nombre} ${profile.apellido}`.trim(),
            avatarLabel:
              `${profile.nombre[0] ?? ""}${profile.apellido[0] ?? ""}`.toUpperCase(),
            avatarColor: pickAvatarColor(row.user_id),
            avatarUrl: profile.avatar_url ?? undefined,
            username: profile.username ?? undefined,
            rol: profile.rol ?? undefined,
          });
        }
      }

      members.sort((a, b) => a.name.localeCompare(b.name, "es"));

      set((state) => ({
        membersByChat: { ...state.membersByChat, [chatId]: members },
        memberCountOverrides: {
          ...state.memberCountOverrides,
          [chatId]: members.length,
        },
      }));
    },

    refreshAssociationMemberCounts: async () => {
      const counts: Record<string, number> = {};
      for (const chatId of ASSOCIATION_CHAT_IDS) counts[chatId] = 0;

      const { data: countRows, error } = await supabase.rpc(
        "get_association_member_counts"
      );

      if (!error && countRows) {
        for (const row of countRows as { chat_id: string; member_count: number }[]) {
          counts[row.chat_id] = Number(row.member_count);
        }
      } else {
        // Si el RPC aún no existe en Supabase, cuenta desde profiles.
        const { data: profiles } = await supabase
          .from("profiles")
          .select("asociacion");

        if (profiles) {
          for (const profile of profiles) {
            const chatId = `assoc-${profile.asociacion.toLowerCase()}`;
            if (chatId in counts) counts[chatId]++;
          }
        }
      }

      set((state) => ({
        memberCountOverrides: { ...state.memberCountOverrides, ...counts },
      }));
    },

    startDirectChat: async (profile) => {
      const { data, error } = await supabase.rpc("get_or_create_direct_chat", {
        other_user_id: profile.id,
      });

      if (error || !data) {
        console.error("No se pudo iniciar el chat:", error?.message);
        return null;
      }

      const chatId = data as string;
      const chat = buildDirectChat(chatId, profile);

      set((state) => ({
        directChats: { ...state.directChats, [chatId]: chat },
      }));

      return chatId;
    },

    initializeRealtime: (userId) => {
      if (get().realtimeInitialized) return;
      set({ realtimeInitialized: true });

      (async () => {
        // 0. Bloqueos y chats ocultos (eliminar chat) persistidos en Supabase.
        const [blocksResult, hiddenResult] = await Promise.all([
          supabase
            .from("blocked_users")
            .select("blocked_id, profiles(id, nombre, apellido, avatar_url)"),
          supabase.from("hidden_chats").select("chat_id"),
        ]);

        if (blocksResult.data) {
          const blockedUserIds: Record<string, true> = {};
          const blockedUsers: BlockedUserInfo[] = [];
          for (const row of blocksResult.data) {
            const profile = firstOf(
              row.profiles as
                | {
                    id: string;
                    nombre: string;
                    apellido: string;
                    avatar_url: string | null;
                  }
                | {
                    id: string;
                    nombre: string;
                    apellido: string;
                    avatar_url: string | null;
                  }[]
                | null
            );
            if (!profile) continue;
            blockedUserIds[row.blocked_id] = true;
            blockedUsers.push(
              buildBlockedUser({
                id: row.blocked_id,
                nombre: profile.nombre,
                apellido: profile.apellido,
                avatar_url: profile.avatar_url,
              })
            );
          }
          blockedUsers.sort((a, b) => a.name.localeCompare(b.name, "es"));
          set({ blockedUserIds, blockedUsers });
        }

        if (hiddenResult.data) {
          const hiddenChatIds: Record<string, boolean> = {};
          for (const row of hiddenResult.data) {
            hiddenChatIds[row.chat_id] = true;
          }
          set((state) => ({
            hiddenChatIds: { ...state.hiddenChatIds, ...hiddenChatIds },
          }));
        }

        // 1. Descubre en qué chats reales soy miembro (asociaciones +
        // cualquier chat directo que otra persona haya iniciado conmigo).
        const { data: memberships } = await supabase
          .from("chat_members")
          .select("chat_id, cleared_at, chats(type)")
          .eq("user_id", userId);

        const clearedAtByChat: Record<string, string> = {};
        for (const row of memberships ?? []) {
          if (row.cleared_at) clearedAtByChat[row.chat_id] = row.cleared_at;
        }
        set({ clearedAtByChat });

        const directChatIds = (memberships ?? [])
          .filter((row) => {
            const chatMeta = row.chats as
              | { type: string }
              | { type: string }[]
              | null;
            const type = Array.isArray(chatMeta) ? chatMeta[0]?.type : chatMeta?.type;
            return type === "direct";
          })
          .map((row) => row.chat_id);

        if (directChatIds.length > 0) {
          const { data: otherMembers } = await supabase
            .from("chat_members")
            .select("chat_id, user_id")
            .in("chat_id", directChatIds)
            .neq("user_id", userId);

          const otherUserIds = Array.from(
            new Set((otherMembers ?? []).map((row) => row.user_id))
          );

          if (otherUserIds.length > 0) {
            const { data: profiles } = await supabase
              .from("profiles")
              .select(PROFILE_COLUMNS)
              .in("id", otherUserIds);

            const profileById = new Map(
              (profiles ?? []).map((profile) => [profile.id, profile])
            );

            const discoveredDirectChats: Record<string, Chat> = {};
            for (const member of otherMembers ?? []) {
              const profile = profileById.get(member.user_id);
              if (!profile) continue;
              discoveredDirectChats[member.chat_id] = buildDirectChat(
                member.chat_id,
                profile
              );
            }

            set((state) => ({
              directChats: { ...discoveredDirectChats, ...state.directChats },
            }));
          }
        }

        // 2. Conteo real de miembros para todos los grupos de asociación.
        await get().refreshAssociationMemberCounts();

        const realIds = [...ASSOCIATION_CHAT_IDS, ...directChatIds];

        // 3. Recibos de entrega/lectura: trae el estado de los demás
        // miembros (para pintar ✓✓ reales) y marca mis chats como
        // "entregados" ahora que mi cliente está en línea y sincronizado.
        if (realIds.length > 0) {
          const { data: receiptRows } = await supabase
            .from("chat_members")
            .select("chat_id, user_id, last_read_at, last_delivered_at")
            .in("chat_id", realIds)
            .neq("user_id", userId);

          if (receiptRows && receiptRows.length > 0) {
            const grouped: Record<string, MemberReceipt[]> = {};
            for (const row of receiptRows) {
              const entry: MemberReceipt = {
                userId: row.user_id,
                lastReadAt: row.last_read_at,
                lastDeliveredAt: row.last_delivered_at,
              };
              grouped[row.chat_id] = [...(grouped[row.chat_id] ?? []), entry];
            }
            set((state) => ({
              receiptsByChat: { ...state.receiptsByChat, ...grouped },
            }));
            for (const chatId of Object.keys(grouped)) {
              applyStatusesForChat(chatId);
            }
          }

          await supabase
            .from("chat_members")
            .update({ last_delivered_at: new Date().toISOString() })
            .eq("user_id", userId)
            .in("chat_id", realIds);
        }

        // 4. Vista previa (sidebar) del último mensaje de cada chat real.
        if (realIds.length === 0) return;

        const { data: latestMessages } = await supabase
          .from("messages")
          .select(
            "chat_id, sender_id, text, created_at, attachment_type, attachment_name"
          )
          .in("chat_id", realIds)
          .order("created_at", { ascending: false });

        if (!latestMessages) return;

        const latestByChat = new Map<string, (typeof latestMessages)[number]>();
        for (const row of latestMessages) {
          if (!latestByChat.has(row.chat_id)) latestByChat.set(row.chat_id, row);
        }

        const previews: Record<string, MessagePreview> = {};
        for (const [chatId, row] of latestByChat) {
          const isMe = row.sender_id === userId;
          previews[chatId] = {
            text: formatMessagePreviewText(row),
            time: formatTime(row.created_at),
            isMe,
            senderName: isMe
              ? undefined
              : await resolveSenderName(row.sender_id),
          };
        }
        set((state) => ({
          lastMessagePreview: { ...state.lastMessagePreview, ...previews },
        }));
      })();

      if (globalChannel) return;
      globalChannel = supabase
        .channel("messages-global")
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "messages" },
          async (payload) => {
            const row = payload.new as {
              id: string;
              chat_id: string;
              sender_id: string | null;
              text: string;
              created_at: string;
              attachment_url: string | null;
              attachment_type: string | null;
              attachment_name: string | null;
              attachment_size: number | null;
              attachment_mime: string | null;
            };

            // Chat directo nuevo iniciado por otra persona que aún no
            // conocemos localmente: recupera su perfil para poder mostrarlo.
            if (
              !ASSOCIATION_CHAT_IDS.includes(row.chat_id) &&
              !(row.chat_id in get().directChats) &&
              row.sender_id &&
              row.sender_id !== userId
            ) {
              const { data: profile } = await supabase
                .from("profiles")
                .select(PROFILE_COLUMNS)
                .eq("id", row.sender_id)
                .single();
              if (profile) {
                set((state) => ({
                  directChats: {
                    ...state.directChats,
                    [row.chat_id]: buildDirectChat(row.chat_id, profile),
                  },
                }));
              }
            }

            if (get().hiddenChatIds[row.chat_id]) {
              void unhideChatIfNeeded(row.chat_id, userId);
            }

            const clearedAt = get().clearedAtByChat[row.chat_id];
            if (
              clearedAt &&
              new Date(row.created_at).getTime() <= new Date(clearedAt).getTime()
            ) {
              return;
            }

            const isMe = row.sender_id === userId;
            const senderName = isMe
              ? "me"
              : await resolveSenderName(row.sender_id);
            const time = formatTime(row.created_at);
            const isChatOpenNow = get().selectedChatId === row.chat_id;

            if (!isMe) {
              if (isChatOpenNow) {
                markChatRead(row.chat_id, userId);
              } else {
                markChatDelivered(row.chat_id, userId);
              }
            }

            set((state) => {
              const existing = state.messagesByChat[row.chat_id] ?? [];
              const alreadyPresent = existing.some(
                (item) => item.id === row.id
              );
              const message: Message = {
                id: row.id,
                chatId: row.chat_id,
                senderId: senderName,
                text: row.text,
                time,
                createdAt: row.created_at,
                attachment: buildMessageAttachment(row),
                status: isMe
                  ? computeMessageStatus(
                      row.chat_id,
                      row.created_at,
                      state.receiptsByChat[row.chat_id] ?? []
                    )
                  : undefined,
              };

              const isChatOpen = state.selectedChatId === row.chat_id;

              return {
                messagesByChat: alreadyPresent
                  ? state.messagesByChat
                  : {
                      ...state.messagesByChat,
                      [row.chat_id]: [...existing, message],
                    },
                lastMessagePreview: {
                  ...state.lastMessagePreview,
                  [row.chat_id]: {
                    text: formatMessagePreviewText(row),
                    time,
                    isMe,
                    senderName: isMe ? undefined : senderName,
                  },
                },
                unreadOverrides:
                  isChatOpen || isMe
                    ? state.unreadOverrides
                    : {
                        ...state.unreadOverrides,
                        [row.chat_id]:
                          (state.unreadOverrides[row.chat_id] ?? 0) + 1,
                      },
              };
            });
          }
        )
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "chat_members" },
          (payload) => {
            const row = payload.new as {
              chat_id: string;
              user_id: string;
              last_read_at: string;
              last_delivered_at: string;
            };

            // Solo me interesan los recibos de LOS DEMÁS miembros de chats
            // que conozco, para actualizar mis ✓✓ en vivo.
            if (row.user_id === userId) return;
            const isKnownChat =
              ASSOCIATION_CHAT_IDS.includes(row.chat_id) ||
              row.chat_id in get().directChats;
            if (!isKnownChat) return;

            set((state) => {
              const existing = state.receiptsByChat[row.chat_id] ?? [];
              const others = existing.filter((r) => r.userId !== row.user_id);
              return {
                receiptsByChat: {
                  ...state.receiptsByChat,
                  [row.chat_id]: [
                    ...others,
                    {
                      userId: row.user_id,
                      lastReadAt: row.last_read_at,
                      lastDeliveredAt: row.last_delivered_at,
                    },
                  ],
                },
              };
            });
            applyStatusesForChat(row.chat_id);
          }
        )
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "profiles" },
          (payload) => {
            const row = payload.new as {
              id: string;
              nombre: string;
              apellido: string;
              username: string | null;
              rol: string | null;
              avatar_url: string | null;
              last_seen_at?: string | null;
            };

            const name = `${row.nombre} ${row.apellido}`.trim();
            senderNameCache.set(row.id, name);

            // Si ya tengo un chat directo con esta persona, le refresco la
            // foto/nombre/username/rol de inmediato (sin recargar la app).
            set((state) => {
              const chatId = Object.keys(state.directChats).find(
                (id) => state.directChats[id].contactUserId === row.id
              );
              if (!chatId) return {};
              const existing = state.directChats[chatId];
              const initials =
                `${row.nombre[0] ?? ""}${row.apellido[0] ?? ""}`.toUpperCase();
              return {
                directChats: {
                  ...state.directChats,
                  [chatId]: {
                    ...existing,
                    name,
                    avatarLabel: initials,
                    avatarUrl: row.avatar_url ?? undefined,
                    username: row.username ?? undefined,
                    rol: row.rol ?? undefined,
                    lastSeenAt: row.last_seen_at ?? existing.lastSeenAt,
                  },
                },
              };
            });
          }
        )
        .on("broadcast", { event: "typing" }, (payload) => {
          const data = payload.payload as
            | { chatId?: string; userId?: string }
            | undefined;
          const typingChatId = data?.chatId;
          const senderId = data?.userId;
          if (!typingChatId || !senderId || senderId === userId) return;

          const isKnownChat =
            ASSOCIATION_CHAT_IDS.includes(typingChatId) ||
            typingChatId in get().directChats;
          if (!isKnownChat) return;

          set((state) => ({
            typingByChat: { ...state.typingByChat, [typingChatId]: true },
          }));

          const existingTimer = typingTimers.get(typingChatId);
          if (existingTimer) clearTimeout(existingTimer);
          typingTimers.set(
            typingChatId,
            setTimeout(() => {
              set((state) => ({
                typingByChat: { ...state.typingByChat, [typingChatId]: false },
              }));
            }, 3000)
          );
        })
        .subscribe();
    },

    stopRealtime: () => {
      if (globalChannel) {
        supabase.removeChannel(globalChannel);
        globalChannel = null;
      }
      for (const timer of typingTimers.values()) clearTimeout(timer);
      typingTimers.clear();
      set({ realtimeInitialized: false, typingByChat: {} });
    },

    broadcastTyping: (chatId) => {
      const myUserId = useAuthStore.getState().userId;
      if (!globalChannel || !myUserId || !isRealChatId(chatId)) return;
      globalChannel.send({
        type: "broadcast",
        event: "typing",
        payload: { chatId, userId: myUserId },
      });
    },

    sendMessage: (chatId, text) => {
      if (isRealChatId(chatId)) {
        const senderId = useAuthStore.getState().userId;
        if (!senderId) return;
        set({ sendError: null });
        supabase
          .from("messages")
          .insert({ chat_id: chatId, sender_id: senderId, text })
          .then(async ({ error }) => {
            if (error) {
              set({
                sendError:
                  error.code === "42501"
                    ? "No puedes enviar mensajes a este chat."
                    : "No se pudo enviar el mensaje.",
              });
              return;
            }
            await unhideChatIfNeeded(chatId, senderId);
          });
        return;
      }

      set((state) => {
        const timeFormat = useGeneralSettingsStore.getState().timeFormat;
        const newMessage: Message = {
          id: `${chatId}-${Date.now()}`,
          chatId,
          senderId: "me",
          text,
          time: new Date().toLocaleTimeString("es", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: timeFormat === "12h",
          }),
          status: "sent",
        };
        const existing = state.messagesByChat[chatId] ?? [];
        return {
          messagesByChat: {
            ...state.messagesByChat,
            [chatId]: [...existing, newMessage],
          },
        };
      });
    },

    sendAttachment: async (chatId, file, caption = "") => {
      if (!isRealChatId(chatId)) return false;

      const senderId = useAuthStore.getState().userId;
      if (!senderId) return false;

      const validationError = validateAttachmentFile(file);
      if (validationError) {
        set({ sendError: validationError });
        return false;
      }

      set({ sendError: null, isSendingAttachment: true });
      try {
        const uploaded = await uploadChatAttachment(chatId, senderId, file);
        if (!uploaded) {
          set({
            sendError:
              "No se pudo subir el archivo. Verifica que el bucket 'chat-attachments' exista en Supabase Storage.",
          });
          return false;
        }

        const { error } = await supabase.from("messages").insert({
          chat_id: chatId,
          sender_id: senderId,
          text: caption.trim(),
          attachment_url: uploaded.url,
          attachment_type: uploaded.type,
          attachment_name: uploaded.name,
          attachment_size: uploaded.size,
          attachment_mime: uploaded.mime,
        });

        if (error) {
          set({
            sendError:
              error.code === "42501"
                ? "No puedes enviar mensajes a este chat."
                : "No se pudo enviar el archivo.",
          });
          return false;
        }

        await unhideChatIfNeeded(chatId, senderId);
        return true;
      } finally {
        set({ isSendingAttachment: false });
      }
    },
    openInfo: () => set({ isInfoOpen: true }),
    closeInfo: () => set({ isInfoOpen: false }),
    toggleMute: (chatId) =>
      set((state) => {
        const baseline = chats.find((chat) => chat.id === chatId)?.isMuted ?? false;
        const current = state.mutedOverrides[chatId] ?? baseline;
        return {
          mutedOverrides: { ...state.mutedOverrides, [chatId]: !current },
        };
      }),
    togglePin: (chatId) =>
      set((state) => {
        const baseline = chats.find((chat) => chat.id === chatId)?.isPinned ?? false;
        const current = state.pinnedOverrides[chatId] ?? baseline;
        return {
          pinnedOverrides: { ...state.pinnedOverrides, [chatId]: !current },
        };
      }),
    toggleBlock: async (chatId) => {
      const userId = useAuthStore.getState().userId;
      if (!userId) return;

      const contactId = get().directChats[chatId]?.contactUserId;
      if (!contactId) return;

      const isBlocked = !!get().blockedUserIds[contactId];
      if (isBlocked) {
        const { error } = await supabase
          .from("blocked_users")
          .delete()
          .eq("blocker_id", userId)
          .eq("blocked_id", contactId);
        if (error) {
          console.error("No se pudo desbloquear:", error.message);
          return;
        }
        set((state) => {
          const blockedUserIds = { ...state.blockedUserIds };
          delete blockedUserIds[contactId];
          return {
            blockedUserIds,
            blockedUsers: state.blockedUsers.filter((user) => user.id !== contactId),
          };
        });
        return;
      }

      const { error } = await supabase
        .from("blocked_users")
        .insert({ blocker_id: userId, blocked_id: contactId });
      if (error) {
        console.error("No se pudo bloquear:", error.message);
        return;
      }

      const contact = get().directChats[chatId];
      const blockedUser: BlockedUserInfo = contact
        ? {
            id: contactId,
            name: contact.name,
            avatarLabel: contact.avatarLabel,
            avatarColor: contact.avatarColor,
            avatarUrl: contact.avatarUrl,
          }
        : buildBlockedUser({
            id: contactId,
            nombre: "Usuario",
            apellido: "",
          });

      set((state) => ({
        blockedUserIds: { ...state.blockedUserIds, [contactId]: true },
        blockedUsers: [...state.blockedUsers, blockedUser].sort((a, b) =>
          a.name.localeCompare(b.name, "es")
        ),
      }));
    },
    unblockUser: async (userId) => {
      const myUserId = useAuthStore.getState().userId;
      if (!myUserId || !get().blockedUserIds[userId]) return;

      const { error } = await supabase
        .from("blocked_users")
        .delete()
        .eq("blocker_id", myUserId)
        .eq("blocked_id", userId);
      if (error) {
        console.error("No se pudo desbloquear:", error.message);
        return;
      }

      set((state) => {
        const blockedUserIds = { ...state.blockedUserIds };
        delete blockedUserIds[userId];
        return {
          blockedUserIds,
          blockedUsers: state.blockedUsers.filter((user) => user.id !== userId),
        };
      });
    },
    deleteChat: async (chatId) => {
      const userId = useAuthStore.getState().userId;
      const clearedAt = new Date().toISOString();

      if (userId && isPersistedChatId(chatId)) {
        const [hiddenResult, clearedResult] = await Promise.all([
          supabase
            .from("hidden_chats")
            .upsert({ user_id: userId, chat_id: chatId }),
          supabase
            .from("chat_members")
            .update({ cleared_at: clearedAt })
            .eq("user_id", userId)
            .eq("chat_id", chatId),
        ]);

        if (hiddenResult.error || clearedResult.error) {
          console.error(
            "No se pudo eliminar el chat:",
            hiddenResult.error?.message ?? clearedResult.error?.message
          );
          return;
        }
      }

      set((state) => {
        const messagesByChat = { ...state.messagesByChat };
        const lastMessagePreview = { ...state.lastMessagePreview };
        const unreadOverrides = { ...state.unreadOverrides };
        const clearedAtByChat = { ...state.clearedAtByChat };

        delete lastMessagePreview[chatId];
        delete unreadOverrides[chatId];

        if (userId && isPersistedChatId(chatId)) {
          delete messagesByChat[chatId];
          clearedAtByChat[chatId] = clearedAt;
        } else {
          messagesByChat[chatId] = [];
        }

        return {
          hiddenChatIds: { ...state.hiddenChatIds, [chatId]: true },
          messagesByChat,
          lastMessagePreview,
          unreadOverrides,
          clearedAtByChat,
        };
      });

      if (get().selectedChatId === chatId) {
        set({ selectedChatId: null, isInfoOpen: false });
      }
    },
    clearSendError: () => set({ sendError: null }),
  };
});
