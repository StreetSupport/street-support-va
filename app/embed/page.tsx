'use client';

import { useCallback, useState } from 'react';
import ChatWidget from '@/components/ChatWidget';
import { notifyHostClose } from '@/lib/hostSignal';

// The chat alone, already open, for the website's frame. There is no launcher:
// the website has its own button and shows or removes the frame.
export default function EmbedPage() {
  const [isOpen, setIsOpen] = useState(true);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    notifyHostClose(window);
  }, []);

  return <ChatWidget isOpen={isOpen} onClose={handleClose} embedded />;
}
