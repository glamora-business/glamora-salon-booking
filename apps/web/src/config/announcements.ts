// Items shown in the scrolling strip under the header. Each item links somewhere useful.
// `key` points at the copy in i18n/messages (ann.<key> and ann.<key>.cta); edit the text there.
export type Announcement = { key: string; href: string };

export const announcements: Announcement[] = [
  { key: "cancel", href: "/search" },
  { key: "cities", href: "/#cities" },
  { key: "instant", href: "/search" },
  { key: "bridal", href: "/search?q=bridal" },
  { key: "hair", href: "/search?q=haircut" },
  { key: "spa", href: "/search?q=massage" },
  { key: "pay", href: "/search" },
  { key: "owner", href: "/for-business" },
];
