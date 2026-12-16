import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { Loader2Icon } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
export function ProtectedRoute() {
    const { isLoading, isLoggedIn } = useAuth();

    if (isLoading) {
        return <div className="flex min-h-screen items-center justify-center bg-canvas text-muted"><Loader2Icon className="h-5 w-5 animate-spin"/></div>;
    }

    if (!isLoggedIn)
        return <Navigate to="/login" replace/>;
    return <Outlet />;
}
