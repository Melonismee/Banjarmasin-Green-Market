import { Suspense } from 'react';
import ChatWorkspace from '@/components/features/chat/ChatWorkspace';
import { Skeleton } from '@/components/ui/Feedback';

export const metadata = {
  title: 'Ruang Chat — Banjarmasin Green Market',
};

export default async function ChatRoomPage({ params }) {
  const { id } = await params;

  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-[540px] w-full rounded-2xl" />
        </div>
      }
    >
      <ChatWorkspace initialConversationId={id} />
    </Suspense>
  );
}
