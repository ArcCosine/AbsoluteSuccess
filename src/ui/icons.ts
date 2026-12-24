import type { LocaleCode } from '../core/i18n';

/**
 * Compact 16x12 inline SVG country flags (renders consistently across all OS/browsers).
 */
export const FLAG_ICONS: Record<LocaleCode, string> = {
  ja: `<svg width="16" height="12" viewBox="0 0 16 12" aria-hidden="true"><rect width="16" height="12" rx="1.5" fill="#fff"/><circle cx="8" cy="6" r="3.2" fill="#bc002d"/></svg>`,
  en: `<svg width="16" height="12" viewBox="0 0 16 12" aria-hidden="true"><rect width="16" height="12" rx="1.5" fill="#b22234"/><path d="M0 2.5h16M0 5.5h16M0 8.5h16M0 11h16" stroke="#fff" stroke-width="1.1"/><rect width="7.5" height="6.5" rx="1" fill="#3c3b6e"/></svg>`,
  es: `<svg width="16" height="12" viewBox="0 0 16 12" aria-hidden="true"><rect width="16" height="12" rx="1.5" fill="#aa151b"/><rect y="3" width="16" height="6" fill="#f1bf00"/></svg>`,
  'zh-TW': `<svg width="16" height="12" viewBox="0 0 16 12" aria-hidden="true"><rect width="16" height="12" rx="1.5" fill="#fe0000"/><rect width="8" height="6" rx="1" fill="#000095"/><circle cx="4" cy="3" r="1.6" fill="#fff"/></svg>`,
  'zh-CN': `<svg width="16" height="12" viewBox="0 0 16 12" aria-hidden="true"><rect width="16" height="12" rx="1.5" fill="#de2910"/><circle cx="3.5" cy="3.5" r="1.4" fill="#ffde00"/><circle cx="6.2" cy="2.2" r="0.6" fill="#ffde00"/><circle cx="7" cy="3.6" r="0.6" fill="#ffde00"/><circle cx="6.2" cy="5" r="0.6" fill="#ffde00"/></svg>`,
  ko: `<svg width="16" height="12" viewBox="0 0 16 12" aria-hidden="true"><rect width="16" height="12" rx="1.5" fill="#fff"/><path d="M8 3.2a2.8 2.8 0 0 1 0 5.6 1.4 1.4 0 0 1 0-2.8 1.4 1.4 0 0 0 0-2.8z" fill="#cd2e3a"/><path d="M8 8.8a2.8 2.8 0 0 1 0-5.6 1.4 1.4 0 0 1 0 2.8 1.4 1.4 0 0 0 0 2.8z" fill="#0047a0"/></svg>`,
  fr: `<svg width="16" height="12" viewBox="0 0 16 12" aria-hidden="true"><rect width="16" height="12" rx="1.5" fill="#fff"/><rect width="5.3" height="12" rx="1" fill="#002395"/><rect x="10.7" width="5.3" height="12" rx="1" fill="#ed2939"/></svg>`,
  it: `<svg width="16" height="12" viewBox="0 0 16 12" aria-hidden="true"><rect width="16" height="12" rx="1.5" fill="#fff"/><rect width="5.3" height="12" rx="1" fill="#009246"/><rect x="10.7" width="5.3" height="12" rx="1" fill="#ce2b37"/></svg>`,
  ru: `<svg width="16" height="12" viewBox="0 0 16 12" aria-hidden="true"><rect width="16" height="12" rx="1.5" fill="#fff"/><rect y="4" width="16" height="4" fill="#0039a6"/><rect y="8" width="16" height="4" rx="1" fill="#d52b1e"/></svg>`,
};

/**
 * Compact 16x16 inline SVG icons for SNS share & UI actions.
 * UI icons (copy, download, share) follow Lucide Icons (ISC License, commercial-use OK).
 */
export const SHARE_ICONS = {
  x: `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`,
  bluesky: `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 10.8c-1.087-2.114-4.046-6.053-6.798-7.995C2.566.944 1.561 1.266.902 1.565.139 1.908 0 3.08 0 3.768c0 .69.378 5.65.624 6.479.815 2.736 3.713 3.66 6.383 3.364.136-.02.275-.039.415-.056-.138.022-.276.04-.415.056-3.912.58-7.387 2.005-2.83 7.078 5.013 5.19 6.87-1.113 7.823-4.308.953 3.195 2.05 9.271 7.733 4.308 4.267-4.308 1.172-6.498-2.74-7.078a8.741 8.741 0 0 1-.415-.056c.14.017.279.036.415.056 2.67.297 5.568-.628 6.383-3.364.246-.828.624-5.79.624-6.478 0-.69-.139-1.861-.902-2.206-.659-.298-1.664-.62-4.3 1.24C16.046 4.748 13.087 8.687 12 10.8z"/></svg>`,
  facebook: `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z"/></svg>`,
  copy: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`,
  download: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>`,
  share: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/></svg>`,
};

/**
 * Musical note icons for the quick sound ON/OFF floating button (Lucide-style).
 */
export const SOUND_ICONS = {
  on: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3" fill="currentColor"/><circle cx="18" cy="16" r="3" fill="currentColor"/></svg>`,
  off: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g opacity="0.5"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3" fill="currentColor"/><circle cx="18" cy="16" r="3" fill="currentColor"/></g><line x1="3" y1="3" x2="21" y2="21" stroke="#141824" stroke-width="5" stroke-linecap="round"/><line x1="3" y1="3" x2="21" y2="21" stroke="#ff6b6b" stroke-width="2.5" stroke-linecap="round"/></svg>`,
};
