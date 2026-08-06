import { create } from "zustand";
import { supabase } from "@/lib/supabase/client";

export const ROLES = [
  "Conquistador",
  "Guía Mayor",
  "Consejero",
  "Director",
  "Pastor",
] as const;

export type Role = (typeof ROLES)[number];

export const ASOCIACIONES = ["ACD", "ADOSE", "ADE", "ADN", "MDS", "ADONE"] as const;

export type Asociacion = (typeof ASOCIACIONES)[number];

export interface UserProfile {
  nombre: string;
  apellido: string;
  zona: string;
  iglesia: string;
  asociacion: string;
  rol: Role;
  username?: string;
  bio?: string;
  birthday?: string;
  avatarUrl?: string;
}

export interface SignUpInput extends UserProfile {
  email: string;
  password: string;
}

export type ProfileUpdateInput = Partial<UserProfile>;

interface AuthStore {
  user: UserProfile | null;
  userId: string | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;
  needsEmailConfirmation: boolean;
  initialize: () => Promise<void>;
  signUp: (input: SignUpInput) => Promise<boolean>;
  signIn: (email: string, password: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  updateProfile: (updates: ProfileUpdateInput) => Promise<boolean>;
  uploadAvatar: (file: File) => Promise<string | null>;
  clearError: () => void;
}

async function fetchProfile(userId: string): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "nombre, apellido, zona, iglesia, asociacion, rol, username, bio, birthday, avatar_url"
    )
    .eq("id", userId)
    .single();

  if (error || !data) return null;

  const { avatar_url, ...rest } = data as UserProfile & {
    avatar_url?: string | null;
  };
  return { ...rest, avatarUrl: avatar_url ?? undefined };
}

function translateAuthError(message: string): string {
  if (message.includes("Invalid login credentials")) {
    return "Correo o contraseña incorrectos";
  }
  if (message.includes("Email not confirmed")) {
    return "Debes confirmar tu correo antes de iniciar sesión. Revisa tu bandeja de entrada (y spam)";
  }
  if (message.includes("User already registered")) {
    return "Ya existe una cuenta con ese correo. Intenta iniciar sesión";
  }
  if (message.includes("Password should be at least")) {
    return "La contraseña debe tener al menos 6 caracteres";
  }
  if (message.includes("Unable to validate email address")) {
    return "El correo electrónico no es válido";
  }
  return message;
}

let hasSubscribedToAuthChanges = false;

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  userId: null,
  isAuthenticated: false,
  isInitialized: false,
  isLoading: false,
  error: null,
  needsEmailConfirmation: false,

  initialize: async () => {
    if (get().isInitialized) return;

    const { data } = await supabase.auth.getSession();
    const session = data.session;

    if (session) {
      const profile = await fetchProfile(session.user.id);
      set({ user: profile, userId: session.user.id, isAuthenticated: !!profile });
    }

    set({ isInitialized: true });

    if (!hasSubscribedToAuthChanges) {
      hasSubscribedToAuthChanges = true;
      supabase.auth.onAuthStateChange(async (_event, newSession) => {
        if (!newSession) {
          set({ user: null, userId: null, isAuthenticated: false });
          return;
        }
        const profile = await fetchProfile(newSession.user.id);
        set({
          user: profile,
          userId: newSession.user.id,
          isAuthenticated: !!profile,
        });
      });
    }
  },

  signUp: async ({ email, password, ...profile }) => {
    set({ isLoading: true, error: null, needsEmailConfirmation: false });

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: profile },
    });

    if (error) {
      set({ isLoading: false, error: translateAuthError(error.message) });
      return false;
    }

    if (!data.session) {
      // La confirmación por correo está activada en el proyecto: aún no hay sesión.
      set({ isLoading: false, needsEmailConfirmation: true });
      return false;
    }

    // No confiamos en los datos locales del formulario: verificamos que el
    // trigger de Supabase haya creado realmente la fila en `profiles`.
    const createdProfile = await fetchProfile(data.session.user.id);

    if (!createdProfile) {
      set({
        isLoading: false,
        error:
          "Tu cuenta se creó, pero no pudimos guardar tu perfil. Verifica que hayas ejecutado supabase/schema.sql (incluyendo el trigger) en tu proyecto de Supabase.",
      });
      return false;
    }

    set({
      user: createdProfile,
      userId: data.session.user.id,
      isAuthenticated: true,
      isLoading: false,
    });
    return true;
  },

  signIn: async (email, password) => {
    set({ isLoading: true, error: null, needsEmailConfirmation: false });

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      set({ isLoading: false, error: translateAuthError(error.message) });
      return false;
    }

    const profile = await fetchProfile(data.user.id);

    if (!profile) {
      set({
        isLoading: false,
        error:
          "Iniciaste sesión pero no encontramos tu perfil en la base de datos. Verifica que hayas ejecutado supabase/schema.sql en tu proyecto.",
      });
      await supabase.auth.signOut();
      return false;
    }

    set({
      user: profile,
      userId: data.user.id,
      isAuthenticated: true,
      isLoading: false,
    });
    return true;
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ user: null, userId: null, isAuthenticated: false });
  },

  updateProfile: async (updates) => {
    const userId = get().userId;
    if (!userId) return false;

    const { avatarUrl, ...rest } = updates;
    const payload: Record<string, unknown> = { ...rest };
    if (avatarUrl !== undefined) payload.avatar_url = avatarUrl;

    const { error } = await supabase
      .from("profiles")
      .update(payload)
      .eq("id", userId);

    if (error) return false;

    set((state) => ({
      user: state.user ? { ...state.user, ...updates } : state.user,
    }));
    return true;
  },

  uploadAvatar: async (file) => {
    const userId = get().userId;
    if (!userId) return null;

    const fileExt = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
    const path = `${userId}/avatar.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(path, file, { upsert: true, cacheControl: "3600" });

    if (uploadError) return null;

    const { data } = supabase.storage.from("avatars").getPublicUrl(path);
    const publicUrl = `${data.publicUrl}?t=${Date.now()}`;

    const ok = await get().updateProfile({ avatarUrl: publicUrl });
    return ok ? publicUrl : null;
  },

  clearError: () => set({ error: null, needsEmailConfirmation: false }),
}));
