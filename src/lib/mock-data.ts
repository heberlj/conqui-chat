import type { Chat, Message } from "@/types/chat";

// "Mensajes guardados" y los grupos globales de asociación son chats reales
// (respaldados por Supabase, ver supabase/schema.sql). Los chats con
// contactos y grupos reales se generan dinámicamente en tiempo de ejecución
// (ver src/store/chat-store.ts) a partir de usuarios de verdad registrados,
// por lo que aquí solo queda la metadata fija de los chats "de sistema".
export const chats: Chat[] = [
  {
    id: "saved",
    name: "Mensajes guardados",
    avatarLabel: "",
    avatarColor: "from-sky-400 to-blue-600",
    isSaved: true,
    lastMessage: "",
    lastMessageTime: "",
    isPinned: true,
  },
  {
    id: "assoc-acd",
    name: "ACD",
    avatarLabel: "AC",
    avatarColor: "from-indigo-400 to-blue-600",
    isGroup: true,
    associationCode: "ACD",
    lastMessage: "Bienvenido al grupo global de la asociación ACD 🎉",
    lastMessageTime: "",
  },
  {
    id: "assoc-adose",
    name: "ADOSE",
    avatarLabel: "AS",
    avatarColor: "from-purple-400 to-fuchsia-600",
    isGroup: true,
    associationCode: "ADOSE",
    lastMessage: "Bienvenido al grupo global de la asociación ADOSE 🎉",
    lastMessageTime: "",
  },
  {
    id: "assoc-ade",
    name: "ADE",
    avatarLabel: "AE",
    avatarColor: "from-teal-400 to-emerald-600",
    isGroup: true,
    associationCode: "ADE",
    lastMessage: "Bienvenido al grupo global de la asociación ADE 🎉",
    lastMessageTime: "",
  },
  {
    id: "assoc-adn",
    name: "ADN",
    avatarLabel: "AN",
    avatarColor: "from-amber-400 to-orange-600",
    isGroup: true,
    associationCode: "ADN",
    lastMessage: "Bienvenido al grupo global de la asociación ADN 🎉",
    lastMessageTime: "",
  },
  {
    id: "assoc-mds",
    name: "MDS",
    avatarLabel: "MD",
    avatarColor: "from-rose-400 to-pink-600",
    isGroup: true,
    associationCode: "MDS",
    lastMessage: "Bienvenido al grupo global de la asociación MDS 🎉",
    lastMessageTime: "",
  },
  {
    id: "assoc-adone",
    name: "ADONE",
    avatarLabel: "AO",
    avatarColor: "from-cyan-400 to-sky-600",
    isGroup: true,
    associationCode: "ADONE",
    lastMessage: "Bienvenido al grupo global de la asociación ADONE 🎉",
    lastMessageTime: "",
  },
];

// Los mensajes reales se cargan desde Supabase (ver chat-store.ts). Este
// objeto solo sirve como valor inicial vacío antes de esa carga.
export const messagesByChat: Record<string, Message[]> = {};
