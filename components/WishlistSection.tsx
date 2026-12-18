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
    <section className="rounded-lg border border-zinc-200 bg-white p-6 space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-zinc-900">My Wishlist</h2>
        <p className="mt-1 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Only your Secret Santa will see this. Nobody else in the group can.
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleAdd} className="space-y-3 rounded-md border border-zinc-200 bg-zinc-50 p-4">
        <div>
          <label htmlFor="wishTitle" className="block text-xs font-medium text-zinc-700">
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
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="wishNote" className="block text-xs font-medium text-zinc-700">
            Note (optional)
          </label>
          <input
            id="wishNote"
            type="text"
            maxLength={500}
            placeholder="e.g. Prefer stainless steel, 600ml"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="wishLink" className="block text-xs font-medium text-zinc-700">
            Link (optional, must start with https://)
          </label>
          <div className="mt-1 flex gap-2">
            <input
              id="wishLink"
              type="url"
              maxLength={500}
              placeholder="https://www.amazon.in/..."
              value={link}
              onChange={(e) => setLink(e.target.value)}
              className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
            />
            <button
              type="button"
              disabled={!title.trim()}
              onClick={() => setLink(buildAmazonSearchUrl(title))}
              className="shrink-0 rounded-md border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
            >
              Search on Amazon
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="rounded-md bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-50"
        >
          {submitting ? 'Adding...' : 'Add to Wishlist'}
        </button>
      </form>

      {loading ? (
        <p className="text-sm text-zinc-500">Loading your wishlist...</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-zinc-500">No wishlist items yet. Add one above!</p>
      ) : (
        <ul className="divide-y divide-zinc-100">
          {items.map((item) =>
            editingId === item.id ? (
              <li key={item.id} className="py-3">
                <form onSubmit={handleSaveEdit} className="space-y-2 rounded-md bg-zinc-50 p-3">
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm"
                  />
                  <input
                    type="text"
                    maxLength={500}
                    placeholder="Note (optional)"
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    className="w-full rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm"
                  />
                  <div className="flex gap-2">
                    <input
                      type="url"
                      maxLength={500}
                      placeholder="https://..."
                      value={editLink}
                      onChange={(e) => setEditLink(e.target.value)}
                      className="w-full rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm"
                    />
                    <button
                      type="button"
                      disabled={!editTitle.trim()}
                      onClick={() => setEditLink(buildAmazonSearchUrl(editTitle))}
                      className="shrink-0 rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
                    >
                      Search on Amazon
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={savingEdit}
                      className="rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
                    >
                      {savingEdit ? 'Saving...' : 'Save'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </li>
            ) : (
              <li key={item.id} className="flex items-start justify-between gap-4 py-3">
                <div className="space-y-1">
                  <div className="font-medium text-zinc-900">{item.title}</div>
                  {item.note && <p className="text-sm text-zinc-600">{item.note}</p>}
                  {item.link && (
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block text-xs font-medium text-red-700 hover:underline"
                    >
                      View link &rarr;
                    </a>
                  )}
                </div>
                <div className="flex shrink-0 gap-3 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="text-zinc-600 hover:text-zinc-900"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="text-red-600 hover:text-red-800"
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
