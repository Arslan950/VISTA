export function formatCurrency(value, options = {}) {
    const { compact = false, decimals = 0 } = options;
    const amount = Number(value) || 0;

    if (compact) {
        if (amount === 0) return '₹0';
        const abs = Math.abs(amount);
        const sign = amount < 0 ? '-' : '';
        if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(decimals)}Cr`;
        if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(decimals)}L`;
        if (abs >= 1e3) return `${sign}₹${(abs / 1e3).toFixed(decimals)}K`;
        return `${sign}₹${abs.toFixed(decimals)}`;
    }

    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
    }).format(amount);
}

export function formatNumber(value) {
    return new Intl.NumberFormat('en-IN').format(Number(value) || 0);
}

export function formatMailDate(iso) {
    return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    }).format(new Date(iso));
}
export function formatMailDateTime(iso) {
    return new Intl.DateTimeFormat('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
    }).format(new Date(iso));
}
export function parseISODate(value) {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d);
}
export function formatDueDate(value) {
    return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    }).format(parseISODate(value));
}
export function toISODate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}
export function daysFromNow(days) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return toISODate(date);
}
export function isOverdue(dueDate, status) {
    return status !== 'Done' && dueDate < toISODate(new Date());
}
export function formatFileSize(bytes) {
    if (bytes < 1024)
        return `${bytes} B`;
    if (bytes < 1024 * 1024)
        return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
export function getInitials(name) {
    return name.
        split(' ').
        map((part) => part[0]).
        join('').
        slice(0, 2).
        toUpperCase();
}
