"use client";

import { useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import {
  AtIcon,
  BackIcon,
  CalendarIcon,
  CameraIcon,
  ChevronDownIcon,
  EditIcon,
  InfoIcon,
  PersonIcon,
} from "@/components/icons";
import { FormField, inputClassName } from "@/components/auth/form-field";
import {
  ASOCIACIONES,
  ROLES,
  useAuthStore,
  type Asociacion,
  type Role,
} from "@/store/auth-store";
import { useChatStore } from "@/store/chat-store";

interface ProfileViewProps {
  onBack: () => void;
}

interface EditForm {
  nombre: string;
  apellido: string;
  username: string;
  bio: string;
  birthday: string;
  rol: Role | "";
  zona: string;
  iglesia: string;
  asociacion: Asociacion | "";
}

function formatBirthday(birthday: string): string {
  const date = new Date(`${birthday}T00:00:00`);
  const today = new Date();

  let age = today.getFullYear() - date.getFullYear();
  const hasHadBirthdayThisYear =
    today.getMonth() > date.getMonth() ||
    (today.getMonth() === date.getMonth() &&
      today.getDate() >= date.getDate());
  if (!hasHadBirthdayThisYear) age -= 1;

  const formatted = new Intl.DateTimeFormat("es", {
    day: "numeric",
    month: "long",
  }).format(date);

  return `${formatted} (${age} años)`;
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 px-3.5 py-3">
      <span className="shrink-0 text-tg-text-secondary">{icon}</span>
      <div className="min-w-0">
        <p className="truncate text-sm text-tg-text">{value}</p>
        <p className="text-xs text-tg-text-secondary">{label}</p>
      </div>
    </div>
  );
}

function GroupLabel({ children }: { children: ReactNode }) {
  return (
    <p className="px-1 text-xs font-medium tracking-wide text-tg-text-secondary uppercase">
      {children}
    </p>
  );
}

export function ProfileView({ onBack }: ProfileViewProps) {
  const user = useAuthStore((state) => state.user);
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const uploadAvatar = useAuthStore((state) => state.uploadAvatar);
  const refreshAssociationMemberCounts = useChatStore(
    (state) => state.refreshAssociationMemberCounts
  );

  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState<EditForm>({
    nombre: "",
    apellido: "",
    username: "",
    bio: "",
    birthday: "",
    rol: "",
    zona: "",
    iglesia: "",
    asociacion: "",
  });
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!user) return null;

  const fullName = `${user.nombre} ${user.apellido}`;
  const initials = `${user.nombre[0] ?? ""}${user.apellido[0] ?? ""}`.toUpperCase();
  const hasExtraInfo = !!(user.username || user.bio || user.birthday);

  const startEditing = () => {
    setForm({
      nombre: user.nombre,
      apellido: user.apellido,
      username: user.username ?? "",
      bio: user.bio ?? "",
      birthday: user.birthday ?? "",
      rol: user.rol,
      zona: user.zona,
      iglesia: user.iglesia,
      asociacion: user.asociacion as Asociacion,
    });
    setError(null);
    setIsEditing(true);
  };

  const updateField = <K extends keyof EditForm>(key: K, value: EditForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleAvatarChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Selecciona un archivo de imagen válido");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("La imagen no puede pesar más de 5 MB");
      return;
    }

    setError(null);
    setUploadingAvatar(true);
    const url = await uploadAvatar(file);
    setUploadingAvatar(false);

    if (!url) {
      setError(
        "No se pudo subir la foto. Verifica que el bucket 'avatars' exista en Supabase Storage."
      );
    }
  };

  const handleSave = async () => {
    if (
      !form.nombre.trim() ||
      !form.apellido.trim() ||
      !form.zona.trim() ||
      !form.iglesia.trim() ||
      !form.asociacion.trim() ||
      !form.rol
    ) {
      setError("Completa nombre, apellido, rol, zona, iglesia y asociación");
      return;
    }

    setSaving(true);
    setError(null);

    const previousAsociacion = user?.asociacion;

    const ok = await updateProfile({
      nombre: form.nombre.trim(),
      apellido: form.apellido.trim(),
      username: form.username.trim().replace(/^@/, "") || undefined,
      bio: form.bio.trim() || undefined,
      birthday: form.birthday || undefined,
      rol: form.rol as Role,
      zona: form.zona.trim(),
      iglesia: form.iglesia.trim(),
      asociacion: form.asociacion.trim(),
    });

    setSaving(false);
    if (ok) {
      if (previousAsociacion !== form.asociacion.trim()) {
        await refreshAssociationMemberCounts();
      }
      setIsEditing(false);
    } else {
      setError("No se pudo guardar. Intenta de nuevo.");
    }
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
          Mi perfil
        </h2>
        {!isEditing && (
          <button
            type="button"
            onClick={startEditing}
            aria-label="Editar perfil"
            className="flex h-9 w-9 items-center justify-center rounded-full text-tg-text-secondary transition-colors hover:bg-tg-hover"
          >
            <EditIcon className="h-4.5 w-4.5" />
          </button>
        )}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-col items-center gap-2 px-6 py-6 text-center">
          <div className="relative">
            <Avatar
              chat={{
                name: fullName,
                avatarLabel: initials,
                avatarColor: "from-sky-400 to-blue-500",
              }}
              avatarUrl={user.avatarUrl}
              size="xl"
            />
            {isEditing && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingAvatar}
                aria-label="Cambiar foto de perfil"
                className="absolute right-0 bottom-0 flex h-8 w-8 items-center justify-center rounded-full bg-tg-blue text-white shadow ring-2 ring-tg-panel transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {uploadingAvatar ? (
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                ) : (
                  <CameraIcon className="h-4 w-4" />
                )}
              </button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarChange}
            />
          </div>
          {!isEditing && (
            <div>
              <p className="text-lg font-semibold text-tg-text">{fullName}</p>
              <p className="text-sm text-tg-text-secondary">en línea</p>
            </div>
          )}
        </div>

        {isEditing ? (
          <div className="flex flex-col gap-4 px-4 pb-4">
            <div className="flex flex-col gap-1.5">
              <GroupLabel>Nombre, biografía y username</GroupLabel>
              <div className="flex flex-col gap-3 rounded-xl bg-tg-input p-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Nombre" htmlFor="edit-nombre">
                    <input
                      id="edit-nombre"
                      type="text"
                      value={form.nombre}
                      onChange={(event) =>
                        updateField("nombre", event.target.value)
                      }
                      className={inputClassName}
                    />
                  </FormField>
                  <FormField label="Apellido" htmlFor="edit-apellido">
                    <input
                      id="edit-apellido"
                      type="text"
                      value={form.apellido}
                      onChange={(event) =>
                        updateField("apellido", event.target.value)
                      }
                      className={inputClassName}
                    />
                  </FormField>
                </div>
                <FormField label="Bio" htmlFor="edit-bio">
                  <input
                    id="edit-bio"
                    type="text"
                    value={form.bio}
                    onChange={(event) => updateField("bio", event.target.value)}
                    placeholder="Cuéntanos algo sobre ti"
                    className={inputClassName}
                  />
                </FormField>
                <FormField label="Fecha de nacimiento" htmlFor="edit-birthday">
                  <input
                    id="edit-birthday"
                    type="date"
                    value={form.birthday}
                    onChange={(event) =>
                      updateField("birthday", event.target.value)
                    }
                    className={inputClassName}
                  />
                </FormField>
                <FormField label="Usuario" htmlFor="edit-username">
                  <input
                    id="edit-username"
                    type="text"
                    value={form.username}
                    onChange={(event) =>
                      updateField("username", event.target.value)
                    }
                    placeholder="usuario"
                    className={inputClassName}
                  />
                </FormField>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <GroupLabel>Rol, zona, iglesia y asociación</GroupLabel>
              <div className="flex flex-col gap-3 rounded-xl bg-tg-input p-3.5">
                <FormField label="Rol" htmlFor="edit-rol">
                  <div className="relative">
                    <select
                      id="edit-rol"
                      value={form.rol}
                      onChange={(event) =>
                        updateField("rol", event.target.value as Role)
                      }
                      className={`${inputClassName} appearance-none pr-9`}
                    >
                      <option value="" disabled>
                        Elige uno
                      </option>
                      {ROLES.map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                    </select>
                    <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-tg-muted" />
                  </div>
                </FormField>
                <FormField label="Zona" htmlFor="edit-zona">
                  <input
                    id="edit-zona"
                    type="text"
                    value={form.zona}
                    onChange={(event) => updateField("zona", event.target.value)}
                    placeholder="Zona 1"
                    className={inputClassName}
                  />
                </FormField>
                <FormField label="Iglesia" htmlFor="edit-iglesia">
                  <input
                    id="edit-iglesia"
                    type="text"
                    value={form.iglesia}
                    onChange={(event) =>
                      updateField("iglesia", event.target.value)
                    }
                    className={inputClassName}
                  />
                </FormField>
                <FormField label="Asociación" htmlFor="edit-asociacion">
                  <div className="relative">
                    <select
                      id="edit-asociacion"
                      value={form.asociacion}
                      onChange={(event) =>
                        updateField(
                          "asociacion",
                          event.target.value as Asociacion
                        )
                      }
                      className={`${inputClassName} appearance-none pr-9`}
                    >
                      <option value="" disabled>
                        Elige una
                      </option>
                      {ASOCIACIONES.map((asociacion) => (
                        <option key={asociacion} value={asociacion}>
                          {asociacion}
                        </option>
                      ))}
                    </select>
                    <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-tg-muted" />
                  </div>
                </FormField>
              </div>
            </div>

            {error && <p className="px-1 text-sm text-red-500">{error}</p>}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="flex-1 rounded-lg bg-tg-hover py-2 text-sm font-medium text-tg-text transition-opacity hover:opacity-80"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="flex-1 rounded-lg bg-tg-blue py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {saving ? "Guardando..." : "Guardar"}
              </button>
            </div>
          </div>
        ) : (
          <div className="mx-4 flex flex-col divide-y divide-tg-border overflow-hidden rounded-xl bg-tg-input">
            {user.username && (
              <InfoRow
                icon={<AtIcon className="h-4.5 w-4.5" />}
                label="Usuario"
                value={`@${user.username}`}
              />
            )}
            {user.bio && (
              <InfoRow
                icon={<InfoIcon className="h-4.5 w-4.5" />}
                label="Bio"
                value={user.bio}
              />
            )}
            {user.birthday && (
              <InfoRow
                icon={<CalendarIcon className="h-4.5 w-4.5" />}
                label="Fecha de nacimiento"
                value={formatBirthday(user.birthday)}
              />
            )}
            {!hasExtraInfo && (
              <button
                type="button"
                onClick={startEditing}
                className="px-3.5 py-3 text-left text-sm text-tg-blue transition-colors hover:bg-tg-hover"
              >
                + Agregar usuario, bio y fecha de nacimiento
              </button>
            )}
            <InfoRow
              icon={<PersonIcon className="h-4.5 w-4.5" />}
              label="Rol"
              value={user.rol}
            />
            <InfoRow
              icon={<InfoIcon className="h-4.5 w-4.5" />}
              label="Zona"
              value={user.zona}
            />
            <InfoRow
              icon={<InfoIcon className="h-4.5 w-4.5" />}
              label="Iglesia"
              value={user.iglesia}
            />
            <InfoRow
              icon={<InfoIcon className="h-4.5 w-4.5" />}
              label="Asociación"
              value={user.asociacion}
            />
          </div>
        )}
      </div>
    </div>
  );
}
