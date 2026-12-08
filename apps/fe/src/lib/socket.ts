import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

// Socket.IO chay cung server voi API. Uu tien NEXT_PUBLIC_SOCKET_URL,
// sau do suy ra tu NEXT_PUBLIC_API_URL (bo hau to /api/v1). Khong fallback
// ve localhost o production vi se ket noi sai may.
function getSocketUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SOCKET_URL;
  if (explicit) return explicit;

  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (apiUrl) return apiUrl.replace(/\/api\/v1\/?$/, '');

  if (typeof window !== 'undefined') {
    // Dev: API mac dinh o cong 5000/5001, FE o 3000/3001
    return `${window.location.protocol}//${window.location.hostname}:5001`;
  }
  return 'http://localhost:5001';
}

export function getSocket(): Socket {
  if (!socket) {
    socket = io(getSocketUrl(), {
      autoConnect: false,
      transports: ['websocket'],
    });
  }
  return socket;
}

export function connectSocket(token: string): void {
  const s = getSocket();
  s.auth = { token };
  s.connect();
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

// Socket event names
export const SOCKET_EVENTS = {
  ORDER_CREATED: 'order:created',
  ORDER_STATUS_CHANGED: 'order:statusUpdated',
  ORDER_ASSIGNED: 'order:assigned',
  NOTIFICATION_NEW: 'notification:new',
  SHIPPER_LOCATION_UPDATE: 'shipper:locationUpdate',
} as const;
