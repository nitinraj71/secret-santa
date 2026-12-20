'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { client } from '@/lib/amplify-client';
import type { Schema } from '@/amplify/data/resource';

type ChatMessage = Schema['ChatMessage']['type'];
type ChatRole = 'santa' | 'giftee';

function sortMessages(items: ChatMessage[]): ChatMessage[] {
  return [...items].sort((a, b) => {
    const timeCmp = (a.createdAt ?? '').localeCompare(b.createdAt ?? '');
    if (timeCmp !== 0) return timeCmp;
    return a.id.localeCompare(b.id);
  });
}

function mergeMessages(existing: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const byId = new Map<string, ChatMessage>();
  for (const m of existing) byId.set(m.id, m);
  for (const m of incoming) byId.set(m.id, m);
  return sortMessages(Array.from(byId.values()));
}

export function ChatPanel({
  groupId,
  isDropped,
  hasGifteeChangedNotice,
}: {
  groupId: string;
  isDropped: boolean;
  hasGifteeChangedNotice: boolean;
}) {
  const [activeTab, setActiveTab] = useState<ChatRole>('santa');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [cooldown, setCooldown] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const listEndRef = useRef<HTMLDivElement | null>(null);

  const fetchAllMessages = useCallback(async () => {
    try {
      const all: ChatMessage[] = [];
      let nextToken: string | null | undefined = undefined;
      do {
        const res: {
          data?: ChatMessage[];
          errors?: { message: string }[];
          nextToken?: string | null;
        } = await client.models.ChatMessage.listChatMessageByGroupId(
          { groupId },
          { nextToken }
        );
        if (res.errors?.length) {
          throw new Error(res.errors[0].message);
        }
        all.push(...(res.data ?? []));
        nextToken = res.nextToken;
      } while (nextToken);

      setMessages((prev) => mergeMessages(prev, all));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load chat messages.');
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    fetchAllMessages();

    const sub = client.models.ChatMessage.onCreate({
      filter: { groupId: { eq: groupId } },
    }).subscribe({
      next: (msg) => {
        if (msg) {
          setMessages((prev) => mergeMessages(prev, [msg]));
        }
      },
      error: () => {
        // Polling fallback keeps messages in sync if subscription disconnects.
      },
    });

    const intervalId = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      fetchAllMessages();
    }, 5000);

    return () => {
      sub.unsubscribe();
      clearInterval(intervalId);
    };
  }, [groupId, fetchAllMessages]);

  const visibleMessages = messages.filter((m) => m.viewerRole === activeTab);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [visibleMessages.length, activeTab]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (isDropped || sending || cooldown) return;
    const trimmed = body.trim();
    if (!trimmed) return;

    setError(null);
    setSending(true);
    try {
      const { data, errors } = await client.mutations.sendChatMessage({
        groupId,
        asRole: activeTab,
        body,
      });
      if (errors?.length || !data?.ok) {
        throw new Error(errors?.[0]?.message ?? 'Failed to send message.');
      }
      setBody('');
      setCooldown(true);
      setTimeout(() => setCooldown(false), 1000);
      await fetchAllMessages();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setSending(false);
    }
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
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          <span>Anonymous Chat</span>
        </h2>
        <p className="text-xs text-text-muted">
          Anonymous chat. Neither of you will see the other&apos;s name.
        </p>
      </div>

      <div className="flex border-b border-border text-sm font-medium">
        <button
          type="button"
          onClick={() => {
            setError(null);
            setActiveTab('santa');
          }}
          className={`border-b-2 px-4 py-2 focus-visible:outline-2 focus-visible:outline-focus-ring ${
            activeTab === 'santa'
              ? 'border-primary text-primary'
              : 'border-transparent text-text-muted hover:text-text'
          }`}
        >
          Your giftee
        </button>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setActiveTab('giftee');
          }}
          className={`border-b-2 px-4 py-2 focus-visible:outline-2 focus-visible:outline-focus-ring ${
            activeTab === 'giftee'
              ? 'border-primary text-primary'
              : 'border-transparent text-text-muted hover:text-text'
          }`}
        >
          Your Secret Santa
        </button>
      </div>

      {hasGifteeChangedNotice && activeTab === 'santa' && (
        <p className="rounded-md border border-accent bg-surface-muted px-3 py-2 text-xs text-accent">
          Your giftee changed. Earlier messages may be from your previous giftee.
        </p>
      )}

      {error && (
        <div className="rounded-md border border-danger bg-surface-muted p-3 text-xs text-danger">
          {error}
        </div>
      )}

      <div className="h-64 space-y-2 overflow-y-auto rounded-lg border border-border bg-bg p-3">
        {loading ? (
          <p className="text-xs text-text-muted">Loading messages...</p>
        ) : visibleMessages.length === 0 ? (
          <p className="text-xs text-text-muted">
            No messages yet. Start the conversation below!
          </p>
        ) : (
          visibleMessages.map((msg) => {
            const timeLabel = msg.createdAt
              ? new Date(msg.createdAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : null;
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.fromMe ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm shadow-xs ${
                    msg.fromMe
                      ? 'rounded-br-sm bg-primary text-primary-contrast'
                      : 'rounded-bl-sm border border-border bg-surface-muted text-text'
                  }`}
                  style={{ whiteSpace: 'pre-wrap' }}
                >
                  {msg.body}
                </div>
                {timeLabel && (
                  <span className="mt-0.5 px-1 text-[10px] text-text-muted">
                    {timeLabel}
                  </span>
                )}
              </div>
            );
          })
        )}
        <div ref={listEndRef} />
      </div>

      {isDropped ? (
        <p className="rounded-lg border border-border bg-surface-muted px-3 py-2 text-xs text-text-muted">
          You&apos;ve left this group.
        </p>
      ) : (
        <form onSubmit={handleSend} className="sticky bottom-0 space-y-2 bg-surface pt-2">
          <textarea
            rows={2}
            maxLength={500}
            placeholder={
              activeTab === 'santa'
                ? 'Message your giftee anonymously...'
                : 'Message your Secret Santa anonymously...'
            }
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="santa-input mt-0"
          />
          <div className="flex items-center justify-between">
            <span className="text-xs text-text-muted">{body.length}/500</span>
            <button
              type="submit"
              disabled={sending || cooldown || !body.trim()}
              className="santa-btn-primary px-4 py-1.5 text-xs"
            >
              {sending ? 'Sending...' : 'Send'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
