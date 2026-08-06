const AVATAR_GRADIENTS = [
  "from-pink-400 to-rose-500",
  "from-violet-400 to-purple-600",
  "from-emerald-400 to-teal-600",
  "from-fuchsia-400 to-pink-600",
  "from-cyan-400 to-sky-600",
  "from-amber-400 to-orange-500",
  "from-indigo-400 to-blue-600",
  "from-teal-400 to-emerald-600",
  "from-rose-400 to-pink-600",
  "from-slate-400 to-slate-600",
];

/** Elige un degradado estable a partir de un id, para que cada usuario real
 * conserve siempre el mismo color de avatar (cuando no tiene foto de perfil). */
export function pickAvatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length];
}
