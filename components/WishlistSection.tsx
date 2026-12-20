'use client';

import { useCallback, useEffect, useState } from 'react';
import { client } from '@/lib/amplify-client';
import type { Schema } from '@/amplify/data/resource';

type WishlistItem = Schema['WishlistItem']['type'];

function validateItem(title: string, note: string, link: string): string | null {
  const t = title.trim();
  const n = note.trim();
  const l = link.trim();
  if (!t) return 'Item title is required.';
  if (t.length > 100) return 'Title must be 100 characters or fewer.';
  if (n.length > 500) return 'Note must be 500 characters or fewer.';
  if (l) {
    if (l.length > 500) return 'Link must be 500 characters or fewer.';
    if (!l.startsWith('https://')) return 'Link must start with https://';
  }
  return null;
}

function buildAmazonSearchUrl(title: string): string {
  return `https://www.amazon.in/s?k=${encodeURIComponent(title.trim())}`;
}

export function WishlistSection({ groupId }: { groupId: string }) {
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [link, setLink] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editLink, setEditLink] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const loadItems = useCallback(async () => {
    try {
      const { data, errors } = await client.models.WishlistItem.listWishlistItemByGroupId({
        groupId,
      });
      if (errors?.length) {
        setError(errors[0].message);
      } else {
        setItems(data ?? []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load wishlist.');
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const validationError = validateItem(title, note, link);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const { data, errors } = await client.mutations.addWishlistItem({
        groupId,
        title: title.trim(),
        note: note.trim() || undefined,
        link: link.trim() || undefined,
      });
      if (errors?.length || !data) {
        throw new Error(errors?.[0]?.message ?? 'Failed to add wishlist item.');
      }
      setItems((prev) => [...prev, data]);
      setTitle('');
      setNote('');
      setLink('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add wishlist item.');
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(item: WishlistItem) {
    setError(null);
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditNote(item.note ?? '');
    setEditLink(item.link ?? '');
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingId) return;
    setError(null);
    const validationError = validateItem(editTitle, editNote, editLink);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSavingEdit(true);
    try {
      const { data, errors } = await client.models.WishlistItem.update({
        id: editingId,
        title: editTitle.trim(),
        note: editNote.trim() || null,
        link: editLink.trim() || null,
      });
      if (errors?.length || !data) {
        throw new Error(errors?.[0]?.message ?? 'Failed to update wishlist item.');
      }
      setItems((prev) => prev.map((it) => (it.id === editingId ? data : it)));
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update wishlist item.');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    const { errors } = await client.models.WishlistItem.delete({ id });
    if (errors?.length) {
      setError(errors[0].message);
      return;
    }
    setItems((prev) => prev.filter((it) => it.id !== id));
  }

  return (
    <section className="santa-card space-y-4 p-6">
      <div>
        <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-text">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-5 w-5 shrink-0 fill-none stroke-primary"
            strokeWidth={2}
          >
            <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
            <rect x="9" y="3" width="6" height="4" rx="1" />
            <path d="M9 12h6M9 16h6" />
          </svg>
          <span>My Wishlist</span>
        </h2>
        <p className="mt-2 rounded-lg border border-success bg-surface-muted px-3 py-2 text-sm font-medium text-success">
          Only your Secret Santa will see this. Nobody else in the group can.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-danger bg-surface-muted p-3 text-sm text-danger">
          {error}
        </div>
      )}

      <form
        onSubmit={handleAdd}
        className="space-y-3 rounded-lg border border-border bg-surface-muted p-4"
      >
        <div>
          <label htmlFor="wishTitle" className="block text-xs font-medium text-text">
            Gift Idea *
          </label>
          <input
            id="wishTitle"
            type="text"
            required
            maxLength={100}
            placeholder="e.g. French press coffee maker"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="santa-input"
          />
        </div>

        <div>
          <label htmlFor="wishNote" className="block text-xs font-medium text-text">
            Note (optional)
          </label>
          <input
            id="wishNote"
            type="text"
            maxLength={500}
            placeholder="e.g. Prefer stainless steel, 600ml"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="santa-input"
          />
        </div>

        <div>
          <label htmlFor="wishLink" className="block text-xs font-medium text-text">
            Link (optional, must start with https://)
          </label>
          <div className="mt-1 flex flex-wrap gap-2 sm:flex-nowrap">
            <input
              id="wishLink"
              type="url"
              maxLength={500}
              placeholder="https://www.amazon.in/..."
              value={link}
              onChange={(e) => setLink(e.target.value)}
              className="santa-input mt-0 flex-1"
            />
            <button
              type="button"
              disabled={!title.trim()}
              onClick={() => setLink(buildAmazonSearchUrl(title))}
              className="santa-btn-secondary shrink-0 px-3 py-2 text-xs"
            >
              Search on Amazon
            </button>
          </div>
        </div>

        <button type="submit" disabled={submitting} className="santa-btn-primary">
          {submitting ? 'Adding...' : 'Add to Wishlist'}
        </button>
      </form>

      {loading ? (
        <p className="text-sm text-text-muted">Loading your wishlist...</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-text-muted">No wishlist items yet. Add one above!</p>
      ) : (
        <ul className="divide-y divide-border/40">
          {items.map((item) =>
            editingId === item.id ? (
              <li key={item.id} className="py-3">
                <form
                  onSubmit={handleSaveEdit}
                  className="space-y-2 rounded-md border border-border bg-surface-muted p-3"
                >
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-text"
                  />
                  <input
                    type="text"
                    maxLength={500}
                    placeholder="Note (optional)"
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    className="w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-text"
                  />
                  <div className="flex gap-2">
                    <input
                      type="url"
                      maxLength={500}
                      placeholder="https://..."
                      value={editLink}
                      onChange={(e) => setEditLink(e.target.value)}
                      className="w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-text"
                    />
                    <button
                      type="button"
                      disabled={!editTitle.trim()}
                      onClick={() => setEditLink(buildAmazonSearchUrl(editTitle))}
                      className="shrink-0 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-text hover:bg-surface-muted disabled:opacity-50"
                    >
                      Search on Amazon
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={savingEdit}
                      className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-contrast hover:opacity-90 disabled:opacity-50"
                    >
                      {savingEdit ? 'Saving...' : 'Save'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text hover:bg-surface-muted"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </li>
            ) : (
              <li key={item.id} className="flex items-start justify-between gap-4 py-3">
                <div className="space-y-1">
                  <div className="font-medium text-text">{item.title}</div>
                  {item.note && <p className="text-sm text-text-muted">{item.note}</p>}
                  {item.link && (
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block text-xs font-medium text-primary hover:underline"
                    >
                      View link &rarr;
                    </a>
                  )}
                </div>
                <div className="flex shrink-0 gap-3 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="text-text-muted hover:text-text"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="text-danger hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </li>
            )
          )}
        </ul>
      )}
    </section>
  );
}
