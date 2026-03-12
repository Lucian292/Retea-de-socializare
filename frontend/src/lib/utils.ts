import { clsx, type ClassValue } from "clsx";

export const cn = (...inputs: ClassValue[]) => clsx(inputs);

export const toRelativeTime = (isoDate: string): string => {
  const date = new Date(isoDate).getTime();
  const now = Date.now();
  const diff = Math.max(0, now - date);

  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;

  return new Date(isoDate).toLocaleDateString();
};

export const normalizeMediaUrl = (value?: string | null): string | null => {
  if (!value) return null;
  if (value.startsWith("http://") || value.startsWith("https://")) return value;
  const base = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
  return `${base.replace(/\/$/, "")}${value.startsWith("/") ? value : `/${value}`}`;
};
