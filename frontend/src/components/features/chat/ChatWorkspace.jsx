'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Check,
  CheckCheck,
  Compass,
  ExternalLink,
  MessageCircle,
  Plus,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { chatService } from '@/services/chat.service';
import { useChatPolling } from '@/hooks/useChatPolling';
import { useAuth } from '@/components/providers/AppProviders';
import { formatAngka, formatRupiah, formatTanggalWITA, resolveMediaUrl } from '@/lib/format';
import SpotlightTour from '@/components/ui/SpotlightTour';
import { CHAT_TOUR_STEPS } from '@/lib/tour-steps';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import Modal from '@/components/ui/Modal';
import { Alert, EmptyState, Skeleton } from '@/components/ui/Feedback';

export default function ChatWorkspace({ initialConversationId = null }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const sellerParam = searchParams.get('penjual');
  const productParam = searchParams.get('produk');
  const tourParam = searchParams.get('tour');

  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [activeId, setActiveId] = useState(initialConversationId ? Number(initialConversationId) : null);
  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [startModalOpen, setStartModalOpen] = useState(false);
  const [startingSellerId, setStartingSellerId] = useState(null);
  const [tourOpen, setTourOpen] = useState(Boolean(tourParam));

  useEffect(() => {
    if (tourParam) setTourOpen(true);
  }, [tourParam]);

  const handleCloseTour = () => {
    setTourOpen(false);
    if (tourParam) {
      router.replace(activeId ? `/chat/${activeId}` : '/chat', { scroll: false });
    }
  };

  const initParamHandledRef = useRef('');
  const messagesEndRef = useRef(null);

  const isAdmin = user?.peran === 'admin';

  useEffect(() => {
    if (initialConversationId) {
      setActiveId(Number(initialConversationId));
    }
  }, [initialConversationId]);

  // Mulai atau buka percakapan otomatis saat datang dari /produk/[id] atau /pesanan/[id]
  useEffect(() => {
    if (isAdmin || !sellerParam) return;
    const key = `${sellerParam}:${productParam || ''}`;
    if (initParamHandledRef.current === key) return;
    initParamHandledRef.current = key;

    let cancelled = false;
    (async () => {
      try {
        setErrorMsg('');
        const res = await chatService.startConversation({
          id_penjual: Number(sellerParam),
          id_produk: productParam ? Number(productParam) : null,
        });
        if (cancelled) return;
        const convId = res.data?.id_percakapan;
        if (convId) {
          setActiveId(convId);
          await queryClient.invalidateQueries({ queryKey: ['chat-conversations'] });
          router.replace(`/chat/${convId}`, { scroll: false });
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err?.message || 'Gagal membuka percakapan dengan penjual.');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isAdmin, sellerParam, productParam, queryClient, router]);

  const { conversationsQuery, messagesQuery } = useChatPolling({
    searchQuery: appliedSearch,
    activeConversationId: activeId,
    enabled: !isAdmin,
  });

  const sellersQuery = useQuery({
    queryKey: ['verified-sellers-for-chat'],
    queryFn: () => chatService.getVerifiedSellers(),
    enabled: startModalOpen && !isAdmin,
  });

  const conversations = conversationsQuery.data?.data || [];
  const activeConversation = messagesQuery.data?.data?.percakapan || null;
  const messages = messagesQuery.data?.data?.messages || [];

  // Tandai pesan sudah dibaca saat membuka percakapan
  useEffect(() => {
    if (!activeId || !messages.length) return;
    const hasUnread = messages.some((m) => !m.dari_saya && !m.dibaca_pada);
    if (!hasUnread) return;

    chatService
      .markAsRead(activeId)
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ['chat-conversations'] });
      })
      .catch(() => {});
  }, [activeId, messages, queryClient]);

  // Gulir ke pesan terbaru saat daftar pesan bertambah
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages.length, activeId]);

  const handleSelectConversation = (convId) => {
    setErrorMsg('');
    setActiveId(convId);
    router.push(`/chat/${convId}`, { scroll: false });
  };

  const handleStartNewChat = async (sellerId) => {
    setStartingSellerId(sellerId);
    setErrorMsg('');
    try {
      const res = await chatService.startConversation({ id_penjual: sellerId });
      const convId = res.data?.id_percakapan;
      setStartModalOpen(false);
      if (convId) {
        setActiveId(convId);
        await queryClient.invalidateQueries({ queryKey: ['chat-conversations'] });
        router.push(`/chat/${convId}`, { scroll: false });
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Gagal memulai percakapan baru.');
    } finally {
      setStartingSellerId(null);
    }
  };

  const handleSendMessage = async (e) => {
    e?.preventDefault();
    if (!activeId || !messageText.trim() || sending) return;

    setSending(true);
    setErrorMsg('');
    try {
      await chatService.sendMessage(activeId, { isi_pesan: messageText });
      setMessageText('');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['chat-messages', activeId] }),
        queryClient.invalidateQueries({ queryKey: ['chat-conversations'] }),
      ]);
    } catch (err) {
      setErrorMsg(err?.message || 'Pesan gagal dikirim. Coba lagi.');
    } finally {
      setSending(false);
    }
  };

  const handleComposerKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (isAdmin) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <EmptyState
          icon={MessageCircle}
          title="Halaman chat khusus pembeli dan penjual"
          description="Akun admin mengelola verifikasi dan moderasi melalui Dasbor Admin, bukan melalui percakapan transaksi."
          action={
            <Link
              href="/admin"
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-primary-hover"
            >
              Ke Dasbor Admin
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink-primary">Chat Pembeli dan Penjual</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Tanyakan stok, mutu produk, serta kesepakatan titik temu dan jadwal pengambilan di Banjarmasin.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTourOpen(true)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-subtle"
          >
            <Compass className="h-4 w-4 text-brand-ink" strokeWidth={1.75} aria-hidden="true" />
            <span>Panduan interaktif</span>
          </button>
          <Button variant="secondary" data-tour="chat-start-btn" onClick={() => setStartModalOpen(true)}>
            <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Mulai Chat</span>
          </Button>
        </div>
      </div>

      {errorMsg && <Alert tone="danger">{errorMsg}</Alert>}

      {/* Master-Detail Split Pane (Wireframe 14:31) */}
      <div className="grid min-h-[580px] grid-cols-1 overflow-hidden rounded-2xl border border-border-default bg-surface lg:grid-cols-[340px_minmax(0,1fr)]">
        {/* Panel Kiri: Daftar Percakapan */}
        <aside
          aria-label="Daftar percakapan"
          data-tour="chat-list"
          className={[
            'flex flex-col border-b border-border-default lg:border-b-0 lg:border-r',
            activeId ? 'hidden lg:flex' : 'flex',
          ].join(' ')}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setAppliedSearch(searchInput);
            }}
            className="border-b border-border-default p-3.5"
          >
            <label htmlFor="chat-search" className="sr-only">
              Cari percakapan
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <input
                id="chat-search"
                type="search"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setAppliedSearch(e.target.value);
                }}
                placeholder="Cari nama mitra atau produk..."
                className="w-full rounded-lg border border-border-default bg-surface-page py-2 pl-9 pr-3 text-sm text-ink-primary placeholder:text-ink-muted focus:border-brand-primary focus:bg-surface focus:outline-none"
              />
            </div>
          </form>

          <div className="flex-1 divide-y divide-border-default overflow-y-auto">
            {conversationsQuery.isLoading ? (
              <div className="space-y-3 p-4">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-6 text-center">
                <MessageCircle className="mx-auto h-8 w-8 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
                <p className="mt-2.5 text-sm font-medium text-ink-primary">Belum ada percakapan</p>
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  Mulai chat dari halaman detail produk atau pilih mitra melalui tombol Mulai Chat.
                </p>
              </div>
            ) : (
              conversations.map((conv) => {
                const isSelected = Number(conv.id_percakapan) === Number(activeId);
                return (
                  <button
                    key={conv.id_percakapan}
                    type="button"
                    onClick={() => handleSelectConversation(conv.id_percakapan)}
                    className={[
                      'flex w-full flex-col gap-1 px-4 py-3.5 text-left transition-colors',
                      isSelected ? 'bg-brand-primary-soft/60' : 'hover:bg-surface-subtle/60',
                    ].join(' ')}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink-primary">{conv.lawan_bicara.nama}</p>
                        {conv.produk && (
                          <p className="truncate text-xs text-brand-ink">{conv.produk.nama_produk}</p>
                        )}
                      </div>
                      <span className="shrink-0 text-[11px] tabular-nums text-ink-muted">
                        {formatTanggalWITA(conv.terakhir_aktif)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs text-ink-secondary">
                        {conv.pesan_terakhir?.isi_pesan || 'Percakapan baru dimulai'}
                      </p>
                      {conv.jumlah_belum_dibaca > 0 && (
                        <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-brand-primary px-1.5 text-[11px] font-medium tabular-nums text-white">
                          {conv.jumlah_belum_dibaca}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Panel Kanan: Ruang Pesan Aktif */}
        <section
          aria-label="Ruang percakapan"
          data-tour="chat-room"
          className={[
            'flex min-h-[540px] flex-col bg-surface-page/55',
            activeId ? 'flex' : 'hidden lg:flex',
          ].join(' ')}
        >
          {!activeId ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-border-default bg-surface text-ink-secondary">
                <MessageCircle className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              </div>
              <h2 className="text-base font-semibold text-ink-primary">Pilih percakapan</h2>
              <p className="mt-1.5 max-w-sm text-sm text-ink-secondary">
                Pilih salah satu obrolan di sebelah kiri atau mulai chat baru dengan mitra pengolah organik.
              </p>
            </div>
          ) : messagesQuery.isLoading && !activeConversation ? (
            <div className="space-y-4 p-6">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-20 w-2/3" />
              <Skeleton className="ml-auto h-16 w-1/2" />
            </div>
          ) : messagesQuery.isError || !activeConversation ? (
            <div className="p-6">
              <Alert tone="danger">
                {messagesQuery.error?.message || 'Percakapan tidak dapat dimuat.'}
              </Alert>
            </div>
          ) : (
            <>
              {/* Header Lawan Bicara */}
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border-default bg-surface px-4 py-3.5 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveId(null);
                      router.push('/chat', { scroll: false });
                    }}
                    aria-label="Kembali ke daftar percakapan"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-default text-ink-secondary hover:bg-surface-subtle lg:hidden"
                  >
                    <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-sm font-semibold text-ink-primary sm:text-base">
                        {activeConversation.lawan_bicara.nama}
                      </h2>
                      {activeConversation.lawan_bicara.terverifikasi && (
                        <Badge tone="success" dot>
                          Terverifikasi
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-ink-secondary">{activeConversation.lawan_bicara.sub_label}</p>
                  </div>
                </div>

                {activeConversation.peran_saya === 'pembeli' && activeConversation.lawan_bicara.id_penjual && (
                  <Link
                    href={
                      activeConversation.produk
                        ? `/pesanan/ajukan?penjual=${activeConversation.lawan_bicara.id_penjual}&produk=${activeConversation.produk.id_produk}`
                        : `/pesanan/ajukan?penjual=${activeConversation.lawan_bicara.id_penjual}`
                    }
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-subtle"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    <span>Ajukan Pesanan</span>
                  </Link>
                )}
              </header>

              {/* Product Context Card (Wireframe 82:1685) */}
              {activeConversation.produk && (
                <div className="border-b border-border-default bg-surface px-4 py-3 sm:px-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-default bg-surface-page/75 p-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <img
                        src={resolveMediaUrl(activeConversation.produk.foto_utama)}
                        alt={activeConversation.produk.nama_produk}
                        className="h-12 w-16 shrink-0 rounded-lg border border-border-default object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-ink-primary">
                          {activeConversation.produk.nama_produk}
                        </p>
                        <p className="mt-0.5 text-xs tabular-nums text-ink-secondary">
                          {formatRupiah(activeConversation.produk.harga)} / {activeConversation.produk.satuan} · Stok{' '}
                          {formatAngka(activeConversation.produk.stok)}
                        </p>
                      </div>
                    </div>
                    <Link
                      href={`/produk/${activeConversation.produk.id_produk}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-brand-ink hover:underline"
                    >
                      <span>Lihat Produk</span>
                      <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              )}

              {/* Daftar Pesan */}
              <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-5">
                {messages.length === 0 ? (
                  <div className="mx-auto max-w-sm rounded-xl border border-border-default bg-surface p-4 text-center text-xs text-ink-secondary">
                    Belum ada pesan di ruang obrolan ini. Tulis pesan pertama untuk menanyakan stok atau jadwal
                    pengambilan.
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id_pesan}
                      className={['flex flex-col', msg.dari_saya ? 'items-end' : 'items-start'].join(' ')}
                    >
                      <div
                        className={[
                          'max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed sm:max-w-[72%]',
                          msg.dari_saya
                            ? 'rounded-br-sm bg-brand-primary text-white'
                            : 'rounded-bl-sm border border-border-default bg-surface text-ink-primary',
                        ].join(' ')}
                      >
                        <p className="whitespace-pre-wrap break-words">{msg.isi_pesan}</p>
                      </div>
                      <div className="mt-1 flex items-center gap-1 text-[11px] text-ink-muted">
                        <span>{formatTanggalWITA(msg.dikirim_pada, { includeTime: true })}</span>
                        {msg.dari_saya &&
                          (msg.dibaca_pada ? (
                            <CheckCheck className="h-3.5 w-3.5 text-brand-ink" strokeWidth={1.75} aria-label="Dibaca" />
                          ) : (
                            <Check className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} aria-label="Terkirim" />
                          ))}
                      </div>
                    </div>
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Form Kirim Pesan */}
              <form
                onSubmit={handleSendMessage}
                className="border-t border-border-default bg-surface px-4 py-3 sm:px-5"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex-1">
                    <label htmlFor="chat-composer" className="sr-only">
                      Tulis pesan
                    </label>
                    <textarea
                      id="chat-composer"
                      rows={1}
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      onKeyDown={handleComposerKeyDown}
                      placeholder="Tulis pesan untuk menanyakan stok, mutu, atau jadwal pengambilan..."
                      className="block max-h-32 min-h-[44px] w-full resize-none rounded-xl border border-border-default bg-surface-page px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-brand-primary focus:bg-surface focus:outline-none"
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    loading={sending}
                    disabled={!messageText.trim()}
                    aria-label="Kirim pesan"
                  >
                    <Send className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <span className="hidden sm:inline">Kirim</span>
                  </Button>
                </div>
              </form>
            </>
          )}
        </section>
      </div>

      {/* Modal Mulai Chat Umum (Wireframe 82:1610) */}
      <Modal
        open={startModalOpen}
        onClose={() => setStartModalOpen(false)}
        title="Mulai chat dengan mitra"
        description="Pilih mitra pengolah sampah organik terverifikasi di Banjarmasin untuk memulai obrolan."
      >
        {sellersQuery.isLoading ? (
          <div className="space-y-2.5">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : (sellersQuery.data?.data || []).length === 0 ? (
          <p className="text-sm text-ink-secondary">Belum ada mitra terverifikasi yang tersedia saat ini.</p>
        ) : (
          <div className="divide-y divide-border-default rounded-xl border border-border-default">
            {(sellersQuery.data?.data || []).map((seller) => (
              <div key={seller.id_penjual} className="flex items-center justify-between gap-3 p-3.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-sm font-semibold text-ink-primary">{seller.nama_usaha}</p>
                    <ShieldCheck className="h-4 w-4 shrink-0 text-brand-ink" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                  <p className="mt-0.5 truncate text-xs text-ink-secondary">{seller.kecamatan}</p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  loading={startingSellerId === seller.id_penjual}
                  onClick={() => handleStartNewChat(seller.id_penjual)}
                >
                  Pilih
                </Button>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <SpotlightTour
        tourKey="chat_negosiasi"
        steps={CHAT_TOUR_STEPS}
        open={tourOpen}
        ready={!conversationsQuery.isLoading}
        onClose={handleCloseTour}
      />
    </div>
  );
}
