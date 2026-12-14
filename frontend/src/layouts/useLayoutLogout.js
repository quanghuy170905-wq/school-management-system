import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../app/AuthContext';

export function useLayoutLogout() {
    const navigate = useNavigate();
    const { logout } = useAuth();
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const handleLogout = useCallback(async () => {
        if (isLoggingOut) {
            return;
        }
        setIsLoggingOut(true);
        try {
            await logout();
        } finally {
            setIsLoggingOut(false);
        }
    }, [isLoggingOut, logout]);

    const handleSwitchAccount = useCallback(async () => {
        await handleLogout();
        navigate('/login', { replace: true });
    }, [handleLogout, navigate]);

    return {
        isLoggingOut,
        handleLogout,
        handleSwitchAccount,
    };
}