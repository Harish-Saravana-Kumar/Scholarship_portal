import { useEffect } from 'react';
import { io } from 'socket.io-client';
import { SOCKET_URL } from '../config';

let socketInstance;

const getSocket = () => {
    if (!socketInstance) {
        socketInstance = io(SOCKET_URL, {
            transports: ['websocket'],
            withCredentials: true,
        });
    }
    return socketInstance;
};

const normalizeSubscriptions = (subscriptions) =>
    (Array.isArray(subscriptions) ? subscriptions : []).filter(
        (item) => item && typeof item.event === 'string' && typeof item.handler === 'function'
    );

export default function useRealtimeEvents(subscriptions = []) {
    useEffect(() => {
        const client = getSocket();
        const activeSubscriptions = normalizeSubscriptions(subscriptions);

        activeSubscriptions.forEach(({ event, handler }) => {
            client.on(event, handler);
        });

        return () => {
            activeSubscriptions.forEach(({ event, handler }) => {
                client.off(event, handler);
            });
        };
    }, [subscriptions]);
}
