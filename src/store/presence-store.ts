import { create } from "zustand";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase/client";

// "En línea" es efímero (Presence de Supabase Realtime: quién está
// conectado ahora mismo, sin tocar la base de datos). "Última vez" en
// cambio sí se guarda en profiles.last_seen_at, para poder mostrarlo
// cuando el contacto no está conectado.

interface PresenceStore {
  onlineUserIds: Record<string, true>;
  initialized: boolean;
  initializePresence: (userId: string) => void;
  stopPresence: () => void;
}

let presenceChannel: RealtimeChannel | null = null;
let heartbeatId: ReturnType<typeof setInterval> | null = null;
let visibilityHandler: (() => void) | null = null;
let trackedUserId: string | null = null;

async function persistLastSeen(userId: string) {
  const { error } = await supabase
    .from("profiles")
    .update({ last_seen_at: new Date().toISOString() })
    .eq("id", userId);
  if (error) {
    console.error("No se pudo actualizar la última vez activa:", error.message);
  }
}

export const usePresenceStore = create<PresenceStore>((set, get) => ({
  onlineUserIds: {},
  initialized: false,

  initializePresence: (userId) => {
    if (get().initialized) return;
    set({ initialized: true });
    trackedUserId = userId;

    presenceChannel = supabase.channel("presence:online", {
      config: { presence: { key: userId } },
    });

    presenceChannel.on("presence", { event: "sync" }, () => {
      const state = presenceChannel?.presenceState() ?? {};
      const ids: Record<string, true> = {};
      for (const key of Object.keys(state)) ids[key] = true;
      set({ onlineUserIds: ids });
    });

    presenceChannel.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        presenceChannel?.track({ online_at: new Date().toISOString() });
      }
    });

    // Además de la presencia en vivo, guardamos "última vez" cada tanto y
    // justo antes de que la pestaña pase a segundo plano, para que otros
    // usuarios vean un "últ. vez" real cuando te desconectes.
    persistLastSeen(userId);
    heartbeatId = setInterval(() => persistLastSeen(userId), 45000);

    if (typeof document !== "undefined") {
      visibilityHandler = () => {
        if (document.visibilityState === "hidden") persistLastSeen(userId);
      };
      document.addEventListener("visibilitychange", visibilityHandler);
    }
  },

  stopPresence: () => {
    if (trackedUserId) persistLastSeen(trackedUserId);
    if (presenceChannel) {
      supabase.removeChannel(presenceChannel);
      presenceChannel = null;
    }
    if (heartbeatId) {
      clearInterval(heartbeatId);
      heartbeatId = null;
    }
    if (visibilityHandler && typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", visibilityHandler);
      visibilityHandler = null;
    }
    trackedUserId = null;
    set({ initialized: false, onlineUserIds: {} });
  },
}));
