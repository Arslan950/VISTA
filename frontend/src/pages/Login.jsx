import React, { useState } from 'react';
import { useGoogleLogin } from '@react-oauth/google';
import { Navigate, useNavigate } from 'react-router-dom';
import { Loader2Icon } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../contexts/AuthContext';
import { useAuthStore } from '../store/AuthStore';
import OrbitImages from '../components/OrbitImages';
import brandLogo from '../../assets/logo.svg';
import gmailImage from '../../assets/gmail.png';
import inventoryImage from '../../assets/inventory.png';
import posImage from '../../assets/POS.png';
import salesImage from '../../assets/sales.png';
import tasksImage from '../../assets/tasks.png';

function GoogleMark() {
    return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 shrink-0">
            <path fill="#4285F4" d="M21.8 12.2c0-.7-.1-1.3-.2-1.9H12v3.6h5.5a4.7 4.7 0 0 1-2 3.1v2.4h3.2c1.9-1.8 3.1-4.3 3.1-7.2Z" />
            <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.7-2.6L15.5 17c-1 .7-2.2 1.1-3.5 1.1-2.7 0-5-1.8-5.8-4.3H3v2.5A10 10 0 0 0 12 22Z" />
            <path fill="#FBBC05" d="M6.2 13.8a6 6 0 0 1 0-3.6V7.7H3a10 10 0 0 0 0 8.6l3.2-2.5Z" />
            <path fill="#EA4335" d="M12 5.9c1.5 0 2.9.5 4 1.6l3-3A10 10 0 0 0 3 7.7l3.2 2.5C7 7.7 9.3 5.9 12 5.9Z" />
        </svg>
    );
}

const orbitImages = [
    { src: salesImage, alt: 'Sales dashboard' },
    { src: inventoryImage, alt: 'Inventory workspace' },
    { src: gmailImage, alt: 'Gmail inbox' },
    { src: tasksImage, alt: 'Task management' },
    { src: posImage, alt: 'Point of sale' },
];



export function Login() {
    const { user, isLoading } = useAuth();
    const googleAuth = useAuthStore((state) => state.googleAuth);
    const navigate = useNavigate();
    const [signingIn, setSigningIn] = useState(false);

    const login = useGoogleLogin({
        flow: 'auth-code',
        scope: 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send',
        onSuccess: async ({ code }) => {
            setSigningIn(true);
            const result = await googleAuth(code);
            setSigningIn(false);
            if (result.isSuccess && result.newUser) {
                navigate('/upload', { replace: true });
            }else if(result.isSuccess){
                navigate('/home', { replace: true });
            }
        },
        onError: () => toast.error('Google sign-in was cancelled or could not be completed.')
    });

    if (user)
        return <Navigate to="/home" replace/>;

    return (
        <main className="min-h-full bg-canvas lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(420px,0.85fr)]">
            <section className="relative hidden min-h-full overflow-hidden border-r border-line bg-surface px-10 py-12 lg:flex lg:flex-col xl:px-16">
                <div className="absolute -left-32 top-1/2 h-80 w-80 -translate-y-1/2 rounded-full bg-primary/15 blur-3xl" />
                <div className="absolute -right-20 top-12 h-64 w-64 rounded-full bg-emerald-300/10 blur-3xl" />

                <div className="relative z-10 flex items-center gap-3 text-sm font-semibold tracking-[0.18em] text-fg">
                    <img src={brandLogo} alt="" className="h-7 w-7" />
                    VISTA
                </div>

                <div className="mt-5">
                    <div className="max-w-lg">
                        <p className="mb-4 text-sm font-medium uppercase tracking-[0.2em] text-primary">Vision . Intelligence . Strategy . Tasks . Action</p>
                        <h1 className="text-4xl font-semibold leading-tight tracking-tight text-fg xl:text-5xl">Every signal, in one orbit.</h1>
                    </div>

                    <OrbitImages
                        images={orbitImages}
                        altPrefix="VISTA feature"
                        className="mt-5 max-w-3xl [&_[data-orbit-item]>div]:bg-white [&_[data-orbit-item]>div]:p-3 [&_[data-orbit-item]_img]:object-contain"
                        shape="ellipse "
                        baseWidth={1200}
                        radiusX={470}
                        radiusY={190}
                        rotation={-8}
                        duration={34}
                        itemSize={148} 
                        depth={0.7}
                        itemRadius={28}
                        shadow={0.5}
                        hoverScale={1.05} 
                        hoverSpeed={0.15}
                        showPath
                        pathColor="rgba(103, 220, 126, 0.36)"
                        pathWidth={1.5}
                        pathDash={8}
                        draggable
                        clickToFront={false}
                        centerContent={<div className="flex h-24 w-24 items-center justify-center rounded-[2rem] border border-primary/30 bg-canvas/90 shadow-pop backdrop-blur"><img src={brandLogo} alt="VISTA" className="h-11 w-11" /></div>}
                    />
                </div>
            </section>

            <section className="flex min-h-full items-center justify-center px-6 py-10 sm:px-10 lg:px-16">
                <div className="w-full max-w-sm">
                    <div className="mb-12 flex items-center gap-3 lg:hidden">
                        <img src={brandLogo} alt="" className="h-8 w-8" />
                        <span className="text-lg font-semibold tracking-[0.16em] text-fg">VISTA</span>
                    </div>

                    <div className="mb-9 flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 shadow-card">
                        <img src={brandLogo} alt="VISTA" className="h-8 w-8" />
                    </div>

                    <h2 className="text-3xl font-semibold tracking-tight text-fg">Welcome back</h2>
                    <p className="mt-3 text-sm leading-6 text-muted">Sign in to continue to your VISTA workspace.</p>

                    <button
                        type="button"
                        onClick={login}
                        disabled={signingIn || isLoading}
                        aria-busy={signingIn || isLoading}
                        className="mt-9 inline-flex h-[3.25rem] w-full items-center justify-center gap-3 rounded-xl border border-line bg-surface px-5 text-sm font-medium text-fg shadow-card transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:bg-surface-2 hover:shadow-pop focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:cursor-not-allowed disabled:opacity-65"
                    >
                        {signingIn || isLoading ? <Loader2Icon className="h-5 w-5 animate-spin" /> : <GoogleMark />}
                        {signingIn ? 'Signing in…' : isLoading ? 'Checking your session…' : 'Sign in with Google'}
                    </button>

                    <p className="mt-6 text-center text-xs leading-5 text-muted">By continuing, you agree to securely connect your Google account.</p>
                </div>
            </section>
        </main>
    );
}
