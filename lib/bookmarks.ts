'use client';

/**
 * Reading bookmarks, kept on the device only.
 *
 * A bookmark stores the place as a fraction of the chapter, never a pixel
 * offset: the text size can change, the phone can be rotated, and the reader
 * still lands where they left off. The excerpt is captured at save time so two
 * bookmarks in the same chapter stay distinguishable.
 */
export type Bookmark = {
  id: string;
  book: 'seerah' | 'quran' | 'hadith';
  href: string;
  title: string;
  excerpt: string;
  ratio: number;
  createdAt: number;
};

const KEY = 'naja-bookmarks:v1';

export function readBookmarks(): Bookmark[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Bookmark[];
    return Array.isArray(parsed) ? parsed.filter((item) => item && item.id && item.href) : [];
  } catch {
    return [];
  }
}

function write(list: Bookmark[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list));
    window.dispatchEvent(new Event('naja-bookmarks'));
  } catch {
    /* private mode */
  }
}

export function saveBookmark(entry: Omit<Bookmark, 'id' | 'createdAt'>): Bookmark {
  const bookmark: Bookmark = { ...entry, id: `bm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, createdAt: Date.now() };
  const list = readBookmarks();
  // The same place saved twice replaces the older copy instead of stacking.
  const others = list.filter((item) => !(item.href === bookmark.href && Math.abs(item.ratio - bookmark.ratio) < 0.02));
  write([bookmark, ...others]);
  return bookmark;
}

export function removeBookmark(id: string) {
  write(readBookmarks().filter((item) => item.id !== id));
}

export function renameBookmark(id: string, title: string) {
  write(readBookmarks().map((item) => (item.id === id ? { ...item, title: title.trim() || item.title } : item)));
}
