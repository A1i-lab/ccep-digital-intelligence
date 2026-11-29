import { useEffect,useState } from "react";
export const dateLabel = (d: string) =>
  new Date(d + "T12:00:00").toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
  });
export const CHART_TOOLTIP = {
  border: "1px solid #e8e9ed",
  borderRadius: 12,
  fontSize: 14,
  boxShadow: "0 10px 30px #17203212",
};
export function download(
  name: string,
  content: string,
  type = "text/csv;charset=utf-8",
) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

export function useSaved<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* Browser storage may be unavailable. */
    }
  }, [key, value]);
  return [value, setValue] as const;
}
