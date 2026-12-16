import React, { useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
const DESKTOP_QUERY = '(min-width: 1024px)';
function getTitle(pathname) {
    if (pathname.startsWith('/sales'))
        return 'Sales';
    if (pathname.startsWith('/mails'))
        return 'Mails';
    if (pathname.startsWith('/mail/'))
        return 'Mail';
    if (pathname.startsWith('/tasks'))
        return 'Tasks';
    if (pathname.startsWith('/upload'))
        return 'Upload PDF';
    if (pathname.startsWith('/inventory'))
        return 'Inventory';
    if (pathname.startsWith('/billing'))
        return 'Billing';
    if (pathname.startsWith('/home'))
        return 'Executive Orchestrator';
    if (pathname.startsWith('/profile'))
        return 'Profile';
    return 'Vista';
}
function useIsDesktop() {
    const [isDesktop, setIsDesktop] = useState(() => window.matchMedia(DESKTOP_QUERY).matches);
    useEffect(() => {
        const mql = window.matchMedia(DESKTOP_QUERY);
        const onChange = (e) => setIsDesktop(e.matches);
        mql.addEventListener('change', onChange);
        return () => mql.removeEventListener('change', onChange);
    }, []);
    return isDesktop;
}
export function AppShell() {
    const location = useLocation();
    const isDesktop = useIsDesktop();
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    useEffect(() => {
        setMobileOpen(false);
    }, [location.pathname]);
    useEffect(() => {
        if (isDesktop)
            setMobileOpen(false);
    }, [isDesktop]);
    const closeMobile = useCallback(() => setMobileOpen(false), []);
    const toggleCollapsed = useCallback(() => setCollapsed((c) => !c), []);
    const handleMenuClick = () => {
        if (isDesktop)
            toggleCollapsed();
        else
            setMobileOpen(true);
    };
    const menuLabel = isDesktop ? collapsed ? 'Expand sidebar' : 'Collapse sidebar' : 'Open menu';
    const menuExpanded = isDesktop ? !collapsed : mobileOpen;
    return (<div className="flex h-screen w-full overflow-hidden bg-canvas text-fg">
        <Sidebar variant="desktop" collapsed={collapsed} onToggle={toggleCollapsed} />
        <Sidebar variant="mobile" collapsed={false} onToggle={() => undefined} open={mobileOpen} onClose={closeMobile} />
        <div className="flex min-w-0 flex-1 flex-col">
            <TopBar title={getTitle(location.pathname)} onMenuClick={handleMenuClick} menuLabel={menuLabel} menuExpanded={menuExpanded} />

            <main className="flex-1 overflow-y-auto">
                <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                    <Outlet />
                </div>
            </main>
        </div>
    </div>);
}
