"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import {
  ASOCIACIONES,
  ROLES,
  useAuthStore,
  type Asociacion,
  type Role,
} from "@/store/auth-store";
import { ChevronDownIcon, EyeIcon, EyeOffIcon } from "@/components/icons";
import { ThemeToggle } from "@/components/theme-toggle";
import { FormField, inputClassName } from "@/components/auth/form-field";

type Mode = "sign_up" | "sign_in";

interface FormState {
  nombre: string;
  apellido: string;
  zona: string;
  iglesia: string;
  asociacion: Asociacion | "";
  rol: Role | "";
  email: string;
  password: string;
}

const initialState: FormState = {
  nombre: "",
  apellido: "",
  zona: "",
  iglesia: "",
  asociacion: "",
  rol: "",
  email: "",
  password: "",
};

export function LoginForm() {
  const signUp = useAuthStore((state) => state.signUp);
  const signIn = useAuthStore((state) => state.signIn);
  const clearError = useAuthStore((state) => state.clearError);
  const isLoading = useAuthStore((state) => state.isLoading);
  const authError = useAuthStore((state) => state.error);
  const needsEmailConfirmation = useAuthStore(
    (state) => state.needsEmailConfirmation
  );

  const [mode, setMode] = useState<Mode>("sign_up");
  const [form, setForm] = useState<FormState>(initialState);
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const updateField = <K extends keyof FormState>(
    key: K,
    value: FormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const toggleMode = () => {
    setMode((prev) => (prev === "sign_up" ? "sign_in" : "sign_up"));
    setFormError(null);
    clearError();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    clearError();

    const { nombre, apellido, zona, iglesia, asociacion, rol, email, password } =
      form;

    if (!email.trim() || password.length < 6) {
      setFormError("Ingresa un correo válido y una contraseña de al menos 6 caracteres");
      return;
    }

    if (mode === "sign_in") {
      await signIn(email.trim(), password);
      return;
    }

    if (
      !nombre.trim() ||
      !apellido.trim() ||
      !zona.trim() ||
      !iglesia.trim()
    ) {
      setFormError("Completa todos los campos para continuar");
      return;
    }

    if (!asociacion) {
      setFormError("Selecciona tu asociación");
      return;
    }

    if (!rol) {
      setFormError("Selecciona tu rol");
      return;
    }

    await signUp({
      email: email.trim(),
      password,
      nombre: nombre.trim(),
      apellido: apellido.trim(),
      zona: zona.trim(),
      iglesia: iglesia.trim(),
      asociacion,
      rol,
    });
  };

  const displayedError = formError ?? authError;

  return (
    <div className="relative flex h-dvh w-full flex-col items-center overflow-y-auto bg-tg-chat px-4 py-10">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="m-auto w-full max-w-md rounded-2xl bg-tg-panel p-6 shadow-xl sm:p-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <Image src="/logo.png" alt="ConquiChat" width={72} height={72} />
          <div>
            <h1 className="text-xl font-semibold text-tg-text">
              {mode === "sign_up" ? "Bienvenido a ConquiChat" : "Inicia sesión"}
            </h1>
            <p className="mt-1 text-sm text-tg-text-secondary">
              {mode === "sign_up"
                ? "Ingresa tus datos para comenzar a chatear"
                : "Ingresa tu correo y contraseña para continuar"}
            </p>
          </div>
        </div>

        {needsEmailConfirmation ? (
          <div className="mt-6 rounded-lg bg-tg-blue/10 px-4 py-3 text-sm text-tg-text">
            Te enviamos un correo de confirmación a{" "}
            <span className="font-medium">{form.email}</span>. Abre el enlace
            para activar tu cuenta y luego inicia sesión.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3.5">
            {mode === "sign_up" && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Nombre" htmlFor="nombre">
                    <input
                      id="nombre"
                      type="text"
                      autoComplete="given-name"
                      value={form.nombre}
                      onChange={(event) =>
                        updateField("nombre", event.target.value)
                      }
                      placeholder="Juan"
                      className={inputClassName}
                    />
                  </FormField>
                  <FormField label="Apellido" htmlFor="apellido">
                    <input
                      id="apellido"
                      type="text"
                      autoComplete="family-name"
                      value={form.apellido}
                      onChange={(event) =>
                        updateField("apellido", event.target.value)
                      }
                      placeholder="Pérez"
                      className={inputClassName}
                    />
                  </FormField>
                </div>

                <FormField label="Zona" htmlFor="zona">
                  <input
                    id="zona"
                    type="text"
                    value={form.zona}
                    onChange={(event) => updateField("zona", event.target.value)}
                    placeholder="Zona 1"
                    className={inputClassName}
                  />
                </FormField>

                <FormField label="Iglesia" htmlFor="iglesia">
                  <input
                    id="iglesia"
                    type="text"
                    value={form.iglesia}
                    onChange={(event) =>
                      updateField("iglesia", event.target.value)
                    }
                    placeholder="Iglesia Central"
                    className={inputClassName}
                  />
                </FormField>

                <FormField label="Asociación" htmlFor="asociacion">
                  <div className="relative">
                    <select
                      id="asociacion"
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

                <FormField label="Rol" htmlFor="rol">
                  <div className="relative">
                    <select
                      id="rol"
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
              </>
            )}

            <FormField label="Correo electrónico" htmlFor="email">
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(event) => updateField("email", event.target.value)}
                placeholder="tu@correo.com"
                className={inputClassName}
              />
            </FormField>

            <FormField label="Contraseña" htmlFor="password">
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={
                    mode === "sign_up" ? "new-password" : "current-password"
                  }
                  value={form.password}
                  onChange={(event) =>
                    updateField("password", event.target.value)
                  }
                  placeholder="••••••••"
                  className={`${inputClassName} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={
                    showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                  }
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-tg-muted hover:text-tg-text-secondary"
                >
                  {showPassword ? (
                    <EyeOffIcon className="h-4.5 w-4.5" />
                  ) : (
                    <EyeIcon className="h-4.5 w-4.5" />
                  )}
                </button>
              </div>
            </FormField>

            {displayedError && (
              <p role="alert" className="text-sm text-red-500">
                {displayedError}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="mt-2 w-full rounded-lg bg-tg-blue py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 active:opacity-80 disabled:opacity-60"
            >
              {isLoading
                ? "Cargando..."
                : mode === "sign_up"
                  ? "Crear cuenta"
                  : "Ingresar a ConquiChat"}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-sm text-tg-text-secondary">
          {mode === "sign_up" ? "¿Ya tienes cuenta?" : "¿No tienes cuenta?"}{" "}
          <button
            type="button"
            onClick={toggleMode}
            className="font-medium text-tg-blue hover:underline"
          >
            {mode === "sign_up" ? "Inicia sesión" : "Regístrate"}
          </button>
        </p>
      </div>
    </div>
  );
}
