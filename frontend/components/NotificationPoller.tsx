import React, { useEffect } from 'react';
import * as API from '../services/apiService';
import { useToast } from './Toast';

interface NotificationPollerProps {
    onFetchNeeded: () => void;
}

export const NotificationPoller: React.FC<NotificationPollerProps> = ({ onFetchNeeded }) => {
    const { showToast } = useToast();

    useEffect(() => {
        let isMounted = true;
        
        const poll = async () => {
            if (!isMounted) return;
            try {
                const notifications = await API.getNotifications();
                if (notifications && notifications.length > 0) {
                    
                    // Trigger native browser notification if allowed (optional but very useful for background PWA users)
                    if ("Notification" in window && Notification.permission === "granted") {
                        notifications.forEach(n => new Notification("BillProds AI", { body: n.message }));
                    }

                    // Show toast for unread notifications
                    notifications.forEach(n => {
                        showToast(`🔔 ${n.message}`, 'info');
                    });

                    // Mark as read in DB
                    await API.markNotificationsRead();
                    
                    // Signal the UI to refresh its generic dashboard state to pull the new bills!
                    onFetchNeeded();
                }
            } catch (error) {
               // Silently fail for polling
            }

            // Schedule next poll
            if (isMounted) {
                setTimeout(poll, 15000); // 15 seconds polling
            }
        };

        // Start polling initially
        const timer = setTimeout(poll, 5000);

        return () => {
            isMounted = false;
            clearTimeout(timer);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return null; // Headless component
};
