import React, { useEffect, useState } from 'react';
import {
    BadgeCheckIcon,
    CameraIcon,
    ImagePlusIcon,
    Loader2Icon,
    MailIcon,
    ShieldCheckIcon,
    Trash2Icon,
    UserRoundIcon
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Modal } from '../components/Modal';
import { useAuth } from '../contexts/AuthContext';
import { useImageURL } from '../hooks/useImageURL';
import { useAuthStore } from '../store/AuthStore';
import { getInitials } from '../utils/format';

const fieldClass = 'mt-1.5 w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-fg placeholder:text-muted/70 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-60';
const primaryButtonClass = 'inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-fg transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:cursor-not-allowed disabled:opacity-60';

function profileName(user) {
    return user?.fullName ?? user?.name ?? 'Your profile';
}

function ProfileAvatar({ src, name, className }) {
    const [imageFailed, setImageFailed] = useState(false);

    useEffect(() => {
        setImageFailed(false);
    }, [src]);

    if (src && !imageFailed) {
        return <img src={src} alt={`${name}'s profile`} onError={() => setImageFailed(true)} className={`shrink-0 rounded-full bg-surface-2 object-cover ${className}`}/>;
    }

    const initials = name ? getInitials(name) : 'U';
    return <span aria-label={`${name}'s profile`} className={`flex shrink-0 items-center justify-center rounded-full bg-primary/15 font-semibold text-primary ${className}`}>{initials}</span>;
}

export function Profile() {
    const { user, isLoading } = useAuth();
    const editUserInfo = useAuthStore((state) => state.editUserInfo);
    const deleteUser = useAuthStore((state) => state.deleteUser);
    const { uploadImage, loading: isUploading } = useImageURL();
    const navigate = useNavigate();
    const [fullName, setFullName] = useState('');
    const [avatarFile, setAvatarFile] = useState(null);
    const [localPreview, setLocalPreview] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

    const name = profileName(user);
    const avatar = localPreview || user?.avatar;
    const isBusy = isSaving || isUploading;

    useEffect(() => {
        setFullName(user?.fullName ?? user?.name ?? '');
    }, [user?.fullName, user?.name]);

    useEffect(() => () => {
        if (localPreview) URL.revokeObjectURL(localPreview);
    }, [localPreview]);

    const selectAvatar = (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            toast.error('Choose an image file for your profile photo.');
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            toast.error('Profile photo must be 5 MB or smaller.');
            return;
        }

        setAvatarFile(file);
        setLocalPreview(URL.createObjectURL(file));
        event.target.value = '';
    };

    const saveProfile = async (event) => {
        event.preventDefault();
        const nextName = fullName.trim();
        if (nextName.length < 2) {
            toast.error('Enter a name with at least 2 characters.');
            return;
        }

        const nameChanged = nextName !== (user?.fullName ?? user?.name ?? '').trim();
        if (!nameChanged && !avatarFile) {
            toast.info('There are no profile changes to save.');
            return;
        }

        setIsSaving(true);
        try {
            let avatarUrl = user?.avatar;
            if (avatarFile) {
                avatarUrl = await uploadImage(avatarFile);
                if (!avatarUrl) return;
            }

            const saved = await editUserInfo(avatarUrl, undefined, nextName);
            if (!saved) return;

            setAvatarFile(null);
            setLocalPreview('');
            toast.success('Profile updated successfully.');
        } finally {
            setIsSaving(false);
        }
    };

    const confirmDelete = async () => {
        setIsDeleting(true);
        const deleted = await deleteUser();
        setIsDeleting(false);

        if (deleted) {
            setDeleteDialogOpen(false);
            toast.success('Your account has been deleted.');
            navigate('/login', { replace: true });
        }
    };

    if (isLoading) return <div className="flex min-h-64 items-center justify-center text-muted"><Loader2Icon className="h-5 w-5 animate-spin"/></div>;

    return <div className="mx-auto max-w-5xl space-y-5">
      <section className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
        <div className="h-24 bg-gradient-to-r from-primary/30 via-primary/15 to-surface-2 sm:h-28"/>
        <div className="flex flex-col gap-4 px-5 pb-5 sm:flex-row sm:items-end sm:justify-between sm:px-6 sm:pb-6">
          <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end">
            <ProfileAvatar src={user?.avatar} name={name} className="-mt-12 h-24 w-24 border-4 border-surface text-2xl sm:-mt-14 sm:h-28 sm:w-28"/>
            <div className="min-w-0 sm:pb-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-xl font-semibold tracking-tight text-fg">{name}</h2>
                {user?.isEmailVerified && <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"><BadgeCheckIcon className="h-3.5 w-3.5"/> Verified</span>}
              </div>
              <p className="mt-1 truncate text-sm text-muted">{user?.email}</p>
            </div>
          </div>
          <div className="inline-flex self-start items-center gap-2 rounded-lg bg-surface-2 px-3 py-2 text-sm text-muted sm:self-auto"><ShieldCheckIcon className="h-4 w-4 text-primary"/> Account protected</div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <form onSubmit={saveProfile} className="rounded-xl border border-line bg-surface p-5 shadow-card sm:p-6">
          <div>
            <h2 className="font-semibold text-fg">Personal details</h2>
            <p className="mt-1 text-sm text-muted">Update the name and photo shown across Vista.</p>
          </div>

          <div className="mt-6 flex flex-col gap-4 rounded-xl border border-line bg-canvas/40 p-4 sm:flex-row sm:items-center">
            <ProfileAvatar src={avatar} name={fullName || name} className="h-20 w-20 text-xl"/>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-fg">Profile photo</p>
              <p className="mt-0.5 text-xs text-muted">PNG, JPG, or WebP up to 5 MB.</p>
              {avatarFile && <p className="mt-1 truncate text-xs text-primary">{avatarFile.name}</p>}
              <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm font-medium text-fg transition-colors hover:bg-surface-2 focus-within:ring-2 focus-within:ring-primary">
                {isUploading ? <Loader2Icon className="h-4 w-4 animate-spin"/> : <CameraIcon className="h-4 w-4"/>}
                {avatarFile ? 'Choose another photo' : 'Change photo'}
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={selectAvatar} disabled={isBusy} className="sr-only"/>
              </label>
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label>
              <span className="text-sm font-medium text-fg">Full name</span>
              <input required value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Your name" disabled={isBusy} className={fieldClass}/>
            </label>
            <label>
              <span className="text-sm font-medium text-fg">Email address</span>
              <input value={user?.email ?? ''} readOnly aria-readonly="true" className={`${fieldClass} cursor-not-allowed text-muted`}/>
              <span className="mt-1 block text-xs text-muted">Email is managed by your sign-in provider.</span>
            </label>
          </div>

          <div className="mt-6 flex justify-end border-t border-line pt-4">
            <button type="submit" disabled={isBusy} className={primaryButtonClass}>
              {isBusy ? <Loader2Icon className="h-4 w-4 animate-spin"/> : <UserRoundIcon className="h-4 w-4"/>}
              {isUploading ? 'Uploading photo...' : isSaving ? 'Saving changes...' : 'Save changes'}
            </button>
          </div>
        </form>

        <aside className="space-y-5">
          <section className="rounded-xl border border-line bg-surface p-5 shadow-card">
            <h2 className="font-semibold text-fg">Account overview</h2>
            <dl className="mt-4 space-y-4 text-sm">
              <div className="flex gap-3">
                <div className="mt-0.5 rounded-lg bg-primary/10 p-2 text-primary"><MailIcon className="h-4 w-4"/></div>
                <div className="min-w-0"><dt className="text-xs text-muted">Email</dt><dd className="mt-0.5 truncate font-medium text-fg">{user?.email ?? 'Not available'}</dd></div>
              </div>
              <div className="flex gap-3">
                <div className="mt-0.5 rounded-lg bg-primary/10 p-2 text-primary"><BadgeCheckIcon className="h-4 w-4"/></div>
                <div><dt className="text-xs text-muted">Verification</dt><dd className="mt-0.5 font-medium text-fg">{user?.isEmailVerified ? 'Email verified' : 'Verification pending'}</dd></div>
              </div>
              <div className="flex gap-3">
                <div className="mt-0.5 rounded-lg bg-primary/10 p-2 text-primary"><ImagePlusIcon className="h-4 w-4"/></div>
                <div><dt className="text-xs text-muted">Profile photo</dt><dd className="mt-0.5 font-medium text-fg">{user?.avatar ? 'Set' : 'Not set'}</dd></div>
              </div>
            </dl>
          </section>

          <section className="rounded-xl border border-danger/40 bg-danger/5 p-5 shadow-card">
            <h2 className="font-semibold text-fg">Danger zone</h2>
            <p className="mt-1 text-sm text-muted">Permanently remove your Vista account and end this session.</p>
            <button type="button" onClick={() => setDeleteDialogOpen(true)} disabled={isDeleting} className="mt-4 inline-flex items-center gap-2 rounded-lg border border-danger/50 px-3 py-2 text-sm font-semibold text-danger transition-colors hover:bg-danger/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger disabled:cursor-not-allowed disabled:opacity-60"><Trash2Icon className="h-4 w-4"/> Delete account</button>
          </section>
        </aside>
      </div>

      <Modal open={deleteDialogOpen} onClose={() => !isDeleting && setDeleteDialogOpen(false)} title="Delete your account?" description="This action cannot be undone." size="sm">
        <div className="space-y-5">
          <p className="text-sm text-muted">Your profile will be permanently deleted and you will be signed out of Vista.</p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setDeleteDialogOpen(false)} disabled={isDeleting} className="rounded-lg border border-line px-4 py-2 text-sm font-medium text-fg transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60">Cancel</button>
            <button type="button" onClick={confirmDelete} disabled={isDeleting} className="inline-flex items-center justify-center gap-2 rounded-lg bg-danger px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-danger/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger disabled:cursor-not-allowed disabled:opacity-60">{isDeleting && <Loader2Icon className="h-4 w-4 animate-spin"/>}{isDeleting ? 'Deleting account...' : 'Delete account'}</button>
          </div>
        </div>
      </Modal>
    </div>;
}
