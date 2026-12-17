'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { chatService } from '@/services/chat.service';

/**
 * Hook polling ringan untuk daftar percakapan & pesan aktif (FR-05).
 * Otomatis berhenti saat tab browser tidak aktif agar hemat kuota/baterai.
 */
export function useChatPolling({ searchQuery = '', activeConversationId = null, enabled = true, intervalMs = 5000 }) {
  const [isTabVisible, setIsTabVisible] = useState(true);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const handleVisibility = () => setIsTabVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  const refetchInterval = enabled && isTabVisible ? intervalMs : false;

  const conversationsQuery = useQuery({
    queryKey: ['chat-conversations', searchQuery],
    queryFn: () => chatService.getConversations({ q: searchQuery }),
    enabled,
    refetchInterval,
  });

  const messagesQuery = useQuery({
    queryKey: ['chat-messages', activeConversationId],
    queryFn: () => chatService.getMessages(activeConversationId),
    enabled: Boolean(enabled && activeConversationId),
    refetchInterval,
  });

  return {
    conversationsQuery,
    messagesQuery,
  };
}
