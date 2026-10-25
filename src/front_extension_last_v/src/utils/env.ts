export const isTauriApp =
  typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

export const isLinuxDesktop =
  isTauriApp && /Linux/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent);