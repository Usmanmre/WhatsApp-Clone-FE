import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { getSocket } from '../services/socket';
import { useAuthStore } from '../store/auth.store';
import { chatKeys } from '../constants/chat.keys';
import { Message } from '../constants/types';

export function useIncomingMessages() {
  const userId = useAuthStore((state) => state.user?._id);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!userId) return;

    const socket = getSocket(userId);

   const handleIncomingMessage = (message : Message) => {
  console.log('Incoming message:', message);

  if (message.receiver !== userId) return;

  const otherUserId = message.sender;

  queryClient.setQueryData<Message[]>(
    chatKeys.conversation(userId, otherUserId),
    (oldMessages = []) => {
      const alreadyExists = oldMessages.some(
        (existing) => existing.messageId === message.messageId,
      );

      if (alreadyExists) return oldMessages;

      const newMessage: Message = {
        messageId: message.messageId,
        sender: message.sender,
        receiver: message.receiver,
        content: message.content,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        // isRead: false,
      };

      return [...oldMessages, newMessage];
    },
  );
};

    socket.on('message:new', handleIncomingMessage);

    return () => {
      socket.off('message:new', handleIncomingMessage);
    };
  }, [userId, queryClient]);
}