"use client";

/* Lets Next boundaries (not-found / error) set the wrapper's data-page like the prototype body. */
import { useEffect } from "react";

export function DataPage({ value }: { value: string }) {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".cksi-site");
    if (!root) return;
    const previous = root.dataset.page;
    root.dataset.page = value;
    return () => {
      if (root.dataset.page === value && previous !== undefined) root.dataset.page = previous;
    };
  }, [value]);
  return null;
}
