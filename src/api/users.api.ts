
import { ChatUser } from '../components/UserList';
import { useAuthStore } from '../store/auth.store';
import { usePresenceStore } from '../store/presence.store';

const API_URL =
  (import.meta as unknown as { env?: { VITE_API_URL?: string } }).env
    ?.VITE_API_URL || 'http://localhost:3000';

interface GetAllUsersResponse {
  users: ChatUser[];
}

export const getAllUsersApi = async (): Promise<GetAllUsersResponse> => {
  const response = await fetch(`${API_URL}/users/all`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error('Failed to fetch users');
  }

  const data: ChatUser[] = await response.json();

  const currentUserId = useAuthStore.getState().user?._id;

  const filteredUsers = data.filter(
    (user) => user._id !== currentUserId,
  );

  const onlineUserIds = filteredUsers
    .filter((user) => user.online)
    .map((user) => user._id);

  usePresenceStore.getState().setOnlineUsers(onlineUserIds);

  return { users: filteredUsers };
};
