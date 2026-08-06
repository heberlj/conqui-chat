import { Avatar } from "@/components/ui/avatar";
import { CheckIcon, DoubleCheckIcon, MuteIcon, PinIcon } from "@/components/icons";
import type { Chat } from "@/types/chat";

interface ChatListItemProps {
  chat: Chat;
  active: boolean;
  muted: boolean;
  pinned: boolean;
  onSelect: () => void;
}

export function ChatListItem({
  chat,
  active,
  muted,
  pinned,
  onSelect,
}: ChatListItemProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors ${
        active ? "bg-tg-blue/15" : "hover:bg-tg-hover"
      }`}
    >
      <Avatar chat={chat} online={chat.online} avatarUrl={chat.avatarUrl} />

      <div className="min-w-0 flex-1 border-b border-tg-border pb-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate font-medium text-[15px] text-tg-text">
            {chat.name}
          </span>
          <span
            className={`shrink-0 text-xs ${
              chat.unreadCount ? "text-tg-blue font-medium" : "text-tg-muted"
            }`}
          >
            {chat.lastMessageTime}
          </span>
        </div>

        <div className="mt-0.5 flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-1 truncate text-sm text-tg-text-secondary">
            {chat.isTyping ? (
              <span className="truncate font-medium text-tg-blue">
                escribiendo...
              </span>
            ) : (
              <>
                {chat.lastMessageStatus === "read" && (
                  <DoubleCheckIcon className="h-3.5 w-4 shrink-0 text-tg-read" />
                )}
                {chat.lastMessageStatus === "delivered" && (
                  <DoubleCheckIcon className="h-3.5 w-4 shrink-0 text-tg-muted" />
                )}
                {chat.lastMessageStatus === "sent" && (
                  <CheckIcon className="h-3.5 w-4 shrink-0 text-tg-muted" />
                )}
                <span className="truncate">{chat.lastMessage}</span>
              </>
            )}
          </span>

          <span className="flex shrink-0 items-center gap-1">
            {pinned && !chat.unreadCount && (
              <PinIcon className="h-3.5 w-3.5 text-tg-muted" />
            )}
            {muted && <MuteIcon className="h-3.5 w-3.5 text-tg-muted" />}
            {!!chat.unreadCount && (
              <span
                className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-medium text-white ${
                  muted ? "bg-tg-muted" : "bg-tg-blue"
                }`}
              >
                {chat.unreadCount}
              </span>
            )}
          </span>
        </div>
      </div>
    </button>
  );
}
