import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { IndianRupeeIcon, Loader2Icon, PiggyBankIcon, ReceiptIcon, ShoppingCartIcon } from 'lucide-react';
import { KpiCard } from '../components/KpiCard';
import { RevenueTrendChart } from '../components/sales/RevenueTrendChart';
import { CategoryDonut } from '../components/sales/CategoryDonut';
import { TopProductsLeaderboard } from '../components/sales/TopProductsLeaderboard';
import { WinBackTable } from '../components/sales/WinBackTable';
import { formatCurrency, formatNumber } from '../utils/format';
import { handleApiError } from '../lib/errorHandler';
import api from '../lib/axiosInstance';

const RANGE = '30d';
const kpiIcons = { revenue: IndianRupeeIcon, orders: ShoppingCartIcon, aov: ReceiptIcon, profit: PiggyBankIcon };

function dashboardLabel() {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 29);
    const formatter = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    return `${formatter.format(start)} – ${formatter.format(end)} · compared with the previous 30 days`;
}

export function Sales() {
    const [dashboard, setDashboard] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    const loadDashboard = useCallback(async () => {
        setIsLoading(true);
        try {
            const [summaryResponse, trendResponse, categoryResponse, productsResponse, customersResponse] = await Promise.all([
                api.get('/sales/summary', { params: { range: RANGE } }),
                api.get('/sales/revenue', { params: { range: RANGE } }),
                api.get('/sales/by-category', { params: { range: RANGE } }),
                api.get('/sales/top-products', { params: { range: RANGE, limit: 5 } }),
                api.get('/sales/inactive-customers', { params: { days: 30 } })
            ]);

            setDashboard({
                summary: summaryResponse.data.data,
                trend: trendResponse.data.data.data ?? [],
                categories: (categoryResponse.data.data.data ?? []).map((item) => ({ ...item, category: item.name })),
                products: productsResponse.data.data.data ?? [],
                customers: customersResponse.data.data.customers ?? []
            });
        } catch (error) {
            handleApiError(error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadDashboard();
    }, [loadDashboard]);

    const kpis = useMemo(() => {
        const summary = dashboard?.summary;
        if (!summary) return [];

        return [
            { id: 'revenue', label: 'Revenue', value: formatCurrency(summary.revenue), change: summary.changes.revenue ?? 0 },
            { id: 'orders', label: 'Total Orders', value: formatNumber(summary.orders), change: summary.changes.orders ?? 0 },
            { id: 'aov', label: 'Avg Order Value', value: formatCurrency(summary.avgOrderValue, { decimals: 2 }), change: summary.changes.avgOrderValue ?? 0 },
            { id: 'profit', label: 'Profit', value: formatCurrency(summary.profit), change: summary.changes.profit ?? 0 }
        ];
    }, [dashboard]);

    if (isLoading) {
        return (
            <div className="flex min-h-64 items-center justify-center text-muted">
                <Loader2Icon className="h-5 w-5 animate-spin" />
            </div>
        );
    }

    return (
        <div className="space-y-4 lg:space-y-5">
            <p className="text-sm text-muted">{dashboardLabel()}</p>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {kpis.map((kpi) => (
                    <KpiCard key={kpi.id} {...kpi} icon={kpiIcons[kpi.id]} />
                ))}
            </div>

            <RevenueTrendChart data={dashboard?.trend ?? []} />

            <div className="grid gap-4 lg:grid-cols-12">
                <div className="lg:col-span-5 [&>section]:h-full">
                    <CategoryDonut data={dashboard?.categories ?? []} />
                </div>
                <div className="lg:col-span-7 [&>section]:h-full">
                    <TopProductsLeaderboard products={dashboard?.products ?? []} />
                </div>
            </div>

            <WinBackTable customers={dashboard?.customers ?? []} />
        </div>
    );
}