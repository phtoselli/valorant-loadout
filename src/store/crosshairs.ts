import { useCallback, useEffect, useState } from 'react';
import { CODE_PATTERN } from '../lib/crosshair';

/** Crosshairs the user saved, kept only in this browser (localStorage). */
export interface SavedCrosshair {
  id: string;
  name: string;
  code: string;
  createdAt: number;
}

const KEY = 'vlb:crosshairs';
export const MAX_SAVED_CROSSHAIRS = 60;
const UNSAFE_CHARS = /[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩﻿]/g;

export const cleanName = (s: string) => s.replace(UNSAFE_CHARS, '').trim().slice(0, 40);

function load(): SavedCrosshair[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((r) => r && typeof r === 'object' && typeof r.code === 'string' && CODE_PATTERN.test(r.code))
      .slice(0, MAX_SAVED_CROSSHAIRS)
      .map((r) => ({
        id: typeof r.id === 'string' && /^[\w-]{1,64}$/.test(r.id) ? r.id : crypto.randomUUID(),
        name: cleanName(typeof r.name === 'string' ? r.name : '') || '—',
        code: r.code,
        createdAt: Number.isFinite(r.createdAt) ? r.createdAt : Date.now(),
      }));
  } catch {
    return [];
  }
}

export function useSavedCrosshairs() {
  const [items, setItems] = useState<SavedCrosshair[]>(load);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  }, [items]);

  const full = items.length >= MAX_SAVED_CROSSHAIRS;

  const add = useCallback(
    (name: string, code: string) => {
      if (full || !CODE_PATTERN.test(code)) return null;
      const item = { id: crypto.randomUUID(), name: cleanName(name) || '—', code, createdAt: Date.now() };
      setItems((list) => [item, ...list].slice(0, MAX_SAVED_CROSSHAIRS));
      return item.id;
    },
    [full],
  );

  const update = useCallback((id: string, name: string, code: string) => {
    if (!CODE_PATTERN.test(code)) return;
    setItems((list) => list.map((c) => (c.id === id ? { ...c, name: cleanName(name) || c.name, code } : c)));
  }, []);

  const remove = useCallback((id: string) => setItems((list) => list.filter((c) => c.id !== id)), []);

  return { items, add, update, remove, saveFailed, full };
}

/** Copy text, falling back to a hidden textarea where the async clipboard API is unavailable. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}
