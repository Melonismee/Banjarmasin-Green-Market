'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  CheckCheck,
  Flag,
  MessageCircle,
  Package,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { notificationService } from '@/services/notification.service';
import { useAuth } from '@/components/providers/AppProviders';
import { formatTanggalWITA } from '@/lib/format';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import { Alert, EmptyState, Pagination, Skeleton, Tabs } from '@/components/ui/Feedback';

const TYPE_META = {
  status_pesanan: { label: 'Pesanan', Icon: ShoppingBag },
  pesan_baru: { label: 'Chat', Icon: MessageCircle },
  hasil_verifikasi: { label: 'Verifikasi', Icon: ShieldCheck },
  hasil_produk: { label: 'Produk', Icon: Package },
  laporan_diperbarui: { label: 'Laporan', Icon: Flag },
};

function resolveNotificationHref(notif, user) {
  const refId = notif.id_referensi;
  const isVerifiedSeller =
    user?.peran === 'penjual' && user?.profil_penjual?.status_verifikasi === 'terverifikasi';

  switch (notif.jenis_notifikasi) {
    case 'status_pesanan':
      if (!refId) return isVerifiedSeller ? '/penjual/pesanan' : '/pesanan';
      if (isVerifiedSeller && notif.judul?.toLowerCase().includes('pesanan baru')) {
        return `/penjual/pesanan?id=${refId}`;
      }
      return `/pesanan/${refId}`;
    case 'pesan_baru':
      return refId ? `/chat/${refId}` : '/chat';
    case 'hasil_verifikasi':
      return '/penjual/verifikasi';
    case 'hasil_produk':
      return '/penjual/produk';
    case 'laporan_diperbarui':
      return '/laporan';
    default:
      return '/';
  }
}

export default function NotificationsView() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [filter, setFilter] = useState('semua');
  const [page, setPage] = useState(1);
  const [markingAll, setMarkingAll] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const notifQuery = useQuery({
    queryKey: ['notifications', { filter, page }],
    queryFn: () => notificationService.getNotifications({ filter, page, per_page: 12 }),
  });

  const notifications = notifQuery.data?.data || [];
  const meta = notifQuery.data?.meta || {
    current_page: 1,
    last_page: 1,
    total_semua: 0,
    unread_count: 0,
  };

  const invalidateNotifs = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['notifications'] }),
      queryClient.invalidateQueries({ queryKey: ['unread-notifications-count'] }),
    ]);
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    setFeedback(null);
    try {
      const res = await notificationService.markAllRead();
      setFeedback({ tone: 'success', text: res.message });
      await invalidateNotifs();
    } catch (err) {
      setFeedback({ tone: 'danger', text: err?.message || 'Gagal menandai notifikasi.' });
    } finally {
      setMarkingAll(false);
    }
  };

  const handleOpenNotification = async (notif) => {
    try {
      if (!notif.dibaca_pada) {
        await notificationService.markRead(notif.id_notifikasi);
        await invalidateNotifs();
      }
    } catch {
      // Tetap lanjutkan navigasi
    }
    router.push(resolveNotificationHref(notif, user));
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink-primary">Notifikasi</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Pembaruan pesanan, pesan baru, hasil verifikasi mitra, dan kurasi produk.
          </p>
        </div>

        {meta.unread_count > 0 && (
          <Button variant="secondary" size="sm" loading={markingAll} onClick={handleMarkAllRead}>
            <CheckCheck className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Tandai Semua Dibaca</span>
          </Button>
        )}
      </div>

      {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}

      <Tabs
        items={[
          { key: 'semua', label: 'Semua', count: meta.total_semua },
          { key: 'belum_dibaca', label: 'Belum Dibaca', count: meta.unread_count },
        ]}
        activeKey={filter}
        onChange={(next) => {
          setFilter(next);
          setPage(1);
        }}
      />

      {notifQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={filter === 'belum_dibaca' ? 'Semua pemberitahuan sudah dibaca' : 'Belum ada pemberitahuan'}
          description="Pemberitahuan mengenai pesanan, chat, atau status verifikasi Anda akan muncul di sini."
        />
      ) : (
        <Card padding="none" className="divide-y divide-border-default overflow-hidden">
          {notifications.map((notif) => {
            const isUnread = !notif.dibaca_pada;
            const typeInfo = TYPE_META[notif.jenis_notifikasi] || { label: 'Info', Icon: Bell };
            const Icon = typeInfo.Icon;

            return (
              <button
                key={notif.id_notifikasi}
                type="button"
                onClick={() => handleOpenNotification(notif)}
                className={[
                  'flex w-full items-start gap-3.5 px-4 py-4 text-left transition-colors sm:px-5',
                  isUnread ? 'bg-brand-primary-soft/40 hover:bg-brand-primary-soft/65' : 'bg-surface hover:bg-surface-subtle/60',
                ].join(' ')}
              >
                <span
                  className={[
                    'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border',
                    isUnread
                      ? 'border-brand-primary/30 bg-surface text-brand-ink'
                      : 'border-border-default bg-surface-subtle text-ink-secondary',
                  ].join(' ')}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-ink-primary">{notif.judul}</p>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-ink-muted">
                        {formatTanggalWITA(notif.dibuat_pada, { includeTime: true })}
                      </span>
                      {isUnread && (
                        <span
                          aria-label="Belum dibaca"
                          className="h-2 w-2 shrink-0 rounded-full bg-brand-primary"
                        />
                      )}
                    </div>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-ink-secondary">{notif.isi}</p>
                </div>
              </button>
            );
          })}
        </Card>
      )}

      <Pagination
        currentPage={meta.current_page}
        lastPage={meta.last_page}
        onPageChange={(nextPage) => setPage(nextPage)}
      />
    </div>
  );
}
