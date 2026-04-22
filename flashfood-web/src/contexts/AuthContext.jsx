import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(() => {
        const storedUser = sessionStorage.getItem('user');
        return storedUser ? JSON.parse(storedUser) : null;
    });

    // Inactivity Watchdog
    const INACTIVITY_TIMEOUT = 30 * 60 * 1000; // 30 minutes

    const performLogout = useCallback(() => {
        sessionStorage.removeItem('access_token');
        sessionStorage.removeItem('user');
        setUser(null);
    }, []);

    const resetTimer = useCallback(() => {
        if (user) {
            sessionStorage.setItem('lastActivity', Date.now().toString());
        }
    }, [user]);

    useEffect(() => {
        if (!user) return;

        let interval;
        const checkInactivity = () => {
            const lastActivity = parseInt(sessionStorage.getItem('lastActivity') || '0', 10);
            if (Date.now() - lastActivity > INACTIVITY_TIMEOUT) {
                performLogout();
                window.location.href = '/'; // Hard redirect on logout
            }
        };

        // Reset timer on instantiation
        resetTimer();

        // Listen for activity
        const events = ['mousemove', 'keydown', 'scroll', 'touchstart'];
        events.forEach(event => document.addEventListener(event, resetTimer));

        // Periodically check timer
        interval = setInterval(checkInactivity, 10000); // Check every 10 seconds

        return () => {
            events.forEach(event => document.removeEventListener(event, resetTimer));
            clearInterval(interval);
        };
    }, [user, resetTimer, performLogout]);

    // Hard Exit Watchdog
    useEffect(() => {
        const handleUnload = () => {
            // Unload event fires when tab or window is closed (and unfortunately sometimes on refresh).
            // We'll clear the token on standard unload to guarantee a bank-like hard exit.
            sessionStorage.removeItem('access_token');
            sessionStorage.removeItem('user');
        };

        window.addEventListener('beforeunload', handleUnload);
        return () => {
            window.removeEventListener('beforeunload', handleUnload);
        };
    }, []);

    const loginUser = (userData, token) => {
        sessionStorage.setItem('user', JSON.stringify(userData));
        sessionStorage.setItem('access_token', token);
        setUser(userData);
        resetTimer();
    };

    const logoutUser = () => {
        performLogout();
        window.location.href = '/';
    };

    const refreshUser = async () => {
        const token = sessionStorage.getItem('access_token');
        if (!token) return;
        try {
            const res = await fetch('http://localhost:8001/users/me', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setUser(data);
                sessionStorage.setItem('user', JSON.stringify(data));
            } else if (res.status === 401 || res.status === 403) {
                performLogout();
            }
        } catch (e) {
            console.error('Core Auth sync failed.', e);
        }
    };

    return (
        <AuthContext.Provider value={{ user, loginUser, logoutUser, refreshUser }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
