import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
    ActivityIcon,
    AlertCircleIcon,
    ArrowUpRightIcon,
    CheckCircle2Icon,
    ClipboardListIcon,
    ListTodoIcon,
    MailIcon,
    MailWarningIcon,
    PackageIcon,
    RefreshCwIcon,
    ShieldCheckIcon,
} from 'lucide-react';
import { handleApiError } from '../lib/errorHandler';
import api from '../lib/axiosInstance';
import { formatNumber } from '../utils/format';

const EMPTY_ORCHESTRATION = {
    executiveSummary: '',
    conflictsResolved: [],
    actionPlan: [],
    blockedCampaignEmails: [],
};

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

const PRIORITY_STYLE = {
    High: { label: 'High priority', dot: 'bg-danger', text: 'text-danger' },
    Medium: { label: 'Medium priority', dot: 'bg-warning', text: 'text-warning' },
    Low: { label: 'Low priority', dot: 'bg-muted', text: 'text-muted' },
};

const DEPARTMENT_DESTINATIONS = {
    Communication: { to: '/mails', label: 'emails', icon: MailIcon, accent: 'text-info', wash: 'bg-info/10' },
    Operations: { to: '/tasks', label: 'tasks', icon: ListTodoIcon, accent: 'text-warning', wash: 'bg-warning/10' },
    Marketing: { to: '/sales', label: 'sales', icon: ActivityIcon, accent: 'text-primary', wash: 'bg-primary/10' },
    'Cross-Department': { to: '/tasks', label: 'tasks', icon: ClipboardListIcon, accent: 'text-fg', wash: 'bg-surface-2' },
};

function asArray(value) {
    return Array.isArray(value) ? value : [];
}

function getActionDestination(department, actionText) {
    const normalized = String(actionText ?? '').toLowerCase();
    if (department === 'Operations' && (normalized.includes('restock') || normalized.includes('stock'))) {
        return { to: '/inventory', label: 'inventory', icon: PackageIcon, accent: 'text-danger' };
    }
    return DEPARTMENT_DESTINATIONS[department] ?? DEPARTMENT_DESTINATIONS['Cross-Department'];
}

function formatSyncTime(timestamp) {
    if (!timestamp) return null;
    return new Intl.DateTimeFormat(undefined, {
        hour: 'numeric',
        minute: '2-digit',
    }).format(new Date(timestamp));
}

async function fetchOrchestrationData() {
    try {
        const response = await api.get('/orchestrator/run');
        const raw = response.data?.data ?? {};
        const orchestration = raw.orchestration ?? raw;
        const metrics = raw.metrics ?? null;

        return {
            orchestration: {
                executiveSummary: typeof orchestration.executiveSummary === 'string' ? orchestration.executiveSummary : '',
                conflictsResolved: asArray(orchestration.conflictsResolved),
                actionPlan: asArray(orchestration.actionPlan),
                blockedCampaignEmails: asArray(orchestration.blockedCampaignEmails),
            },
            metrics,
        };
    } catch (error) {
        handleApiError(error);
        throw error;
    }
}

function ListSkeleton({ rows = 3 }) {
    return (
        <div className="divide-y divide-line">
            {Array.from({ length: rows }).map((_, index) => (
                <div key={index} className="py-5 first:pt-0 last:pb-0">
                    <div className="h-3.5 w-24 animate-pulse rounded bg-surface-2" />
                    <div className="mt-3 h-4 w-4/5 animate-pulse rounded bg-surface-2" />
                    <div className="mt-2 h-3 w-full animate-pulse rounded bg-surface-2" />
                </div>
            ))}
        </div>
    );
}

function EmptyPanel({ icon: Icon, title, description }) {
    return (
        <div className="flex min-h-56 flex-col items-start justify-center py-6">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-2 text-muted">
                <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-sm font-medium text-fg">{title}</h3>
            <p className="mt-1 max-w-sm text-sm leading-6 text-muted">{description}</p>
        </div>
    );
}

function SignalMetric({ icon: Icon, label, value, detail, tone = 'text-fg', isLoading }) {
    return (
        <article className="relative min-w-0 px-5 py-5 sm:px-6">
            <div className="flex items-center gap-2.5">
                <span className={`flex h-8 w-8 items-center justify-center rounded-md bg-surface-2 ${tone}`}>
                    <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <p className="text-xs font-medium text-muted">{label}</p>
            </div>
            {isLoading ? (
                <div className="mt-4 h-8 w-12 animate-pulse rounded bg-surface-2" />
            ) : (
                <p className={`mt-3 text-3xl font-medium tracking-[-0.04em] tabular-nums ${value > 0 ? tone : 'text-fg'}`}>
                    {formatNumber(value)}
                </p>
            )}
            <p className="mt-1 text-xs leading-5 text-muted">{detail}</p>
        </article>
    );
}

export function Orchestrator() {
    const {
        data: result,
        isPending,
        isFetching,
        isError,
        dataUpdatedAt,
        refetch,
    } = useQuery({
        queryKey: ['orchestrator', 'run'],
        queryFn: fetchOrchestrationData,
        staleTime: FIFTEEN_MINUTES_MS,
        gcTime: FIFTEEN_MINUTES_MS * 2,
        refetchOnWindowFocus: false,
    });

    const isInitialLoad = isPending && !result;
    const isRefreshing = isFetching && Boolean(result);
    const orchestration = result?.orchestration ?? EMPTY_ORCHESTRATION;
    const metrics = result?.metrics;
    const lastSynced = formatSyncTime(dataUpdatedAt);

    const actions = useMemo(() => {
        return [...orchestration.actionPlan].sort((a, b) => {
            const rankA = Number.isFinite(Number(a.rank)) ? Number(a.rank) : Number.MAX_SAFE_INTEGER;
            const rankB = Number.isFinite(Number(b.rank)) ? Number(b.rank) : Number.MAX_SAFE_INTEGER;
            return rankA - rankB;
        });
    }, [orchestration.actionPlan]);

    const signals = [
        { label: 'Customer replies', value: metrics?.unrepliedEmailsCount ?? 0, detail: 'Unreplied messages in queue', icon: MailIcon, tone: 'text-info' },
        { label: 'Due work', value: metrics?.overdueTasksCount ?? 0, detail: 'Overdue operational tasks', icon: ListTodoIcon, tone: 'text-warning' },
        { label: 'Inventory stops', value: metrics?.outOfStockCount ?? 0, detail: 'Products unavailable to sell', icon: PackageIcon, tone: 'text-danger' },
        { label: 'Campaign holds', value: orchestration.blockedCampaignEmails.length, detail: 'Outreach paused by policy', icon: ShieldCheckIcon, tone: 'text-primary' },
    ];

    return (
        <div className="orchestrator-ui space-y-6 pb-2 sm:space-y-7">
            <header className="grid gap-6 border-b border-line pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
                <div>
                    <p className="text-xs font-medium text-primary">Operations command</p>
                    <h1 className="mt-2 text-3xl font-medium tracking-[-0.04em] text-fg sm:text-4xl">Executive orchestration</h1>
                    <p className="mt-3 max-w-2xl text-sm leading-6 text-muted sm:text-base">A ranked operating brief from your communication, operations, and marketing queues.</p>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-3 lg:justify-end">
                    <div className="flex items-center gap-2 text-xs text-muted">
                        <span className={`h-2 w-2 rounded-full ${isFetching ? 'bg-info animate-pulse' : result ? 'bg-primary' : 'bg-muted'}`} aria-hidden="true" />
                        {isFetching ? 'Reviewing queues' : lastSynced ? `Last run ${lastSynced}` : 'No run yet'}
                    </div>
                    <button
                        type="button"
                        onClick={() => void refetch()}
                        disabled={isFetching}
                        className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-fg transition duration-150 hover:-translate-y-px hover:bg-primary-hover active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
                    >
                        <RefreshCwIcon className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
                        {isFetching ? 'Running analysis' : 'Run analysis'}
                    </button>
                </div>
            </header>

            {isError && !result && (
                <div className="flex items-start justify-between gap-4 rounded-lg border border-danger/35 bg-danger/5 px-4 py-3.5 text-sm">
                    <div className="flex gap-2.5 text-danger">
                        <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Orchestration could not reach the current queues. Check the connection and run the analysis again.</span>
                    </div>
                    <button type="button" onClick={() => void refetch()} className="shrink-0 font-medium text-fg underline decoration-line underline-offset-4 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                        Run again
                    </button>
                </div>
            )}

            <section aria-labelledby="briefing-title" className={`overflow-hidden rounded-xl border border-line bg-surface ${isRefreshing ? 'opacity-70 transition-opacity' : ''}`}>
                <div className="grid gap-7 px-5 py-5 sm:px-6 sm:py-6 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-end">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary">
                                <ActivityIcon className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <p className="text-xs font-medium text-muted">Current briefing</p>
                        </div>
                        <h2 id="briefing-title" className="mt-5 text-xl font-medium tracking-[-0.025em] text-fg sm:text-2xl">What needs attention now</h2>
                        {isInitialLoad ? (
                            <div className="mt-3 space-y-2">
                                <div className="h-4 w-full max-w-2xl animate-pulse rounded bg-surface-2" />
                                <div className="h-4 w-4/5 animate-pulse rounded bg-surface-2" />
                            </div>
                        ) : (
                            <p className="mt-3 max-w-3xl text-sm leading-6 text-muted sm:text-base">
                                {orchestration.executiveSummary || 'Run the analysis to turn current queue activity into a ranked operating brief.'}
                            </p>
                        )}
                    </div>

                    <div className="border-l border-line pl-5 xl:pl-6">
                        <p className="text-xs font-medium text-muted">Review scope</p>
                        <div className="mt-4 flex items-center gap-2" aria-label="Communication, operations, and marketing queues are reviewed together">
                            {[
                                { Icon: MailIcon, label: 'Communication', tone: 'text-info', wash: 'bg-info/10' },
                                { Icon: ListTodoIcon, label: 'Operations', tone: 'text-warning', wash: 'bg-warning/10' },
                                { Icon: ActivityIcon, label: 'Marketing', tone: 'text-primary', wash: 'bg-primary/10' },
                            ].map(({ Icon, label, tone, wash }, index) => (
                                <React.Fragment key={label}>
                                    {index > 0 && <span className="h-px flex-1 bg-line" aria-hidden="true" />}
                                    <span title={label} className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${wash} ${tone}`}>
                                        <Icon className="h-4 w-4" aria-hidden="true" />
                                    </span>
                                </React.Fragment>
                            ))}
                        </div>
                        <p className="mt-4 text-sm leading-6 text-muted">Three work queues are reviewed together before a campaign can move.</p>
                    </div>
                </div>

                <div className="grid divide-y divide-line border-t border-line sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-4">
                    {signals.map((signal) => <SignalMetric key={signal.label} {...signal} isLoading={isInitialLoad} />)}
                </div>
            </section>

            <div className={`grid gap-6 xl:grid-cols-12 ${isRefreshing ? 'opacity-70 transition-opacity' : ''}`}>
                <section aria-labelledby="queue-title" className="overflow-hidden rounded-xl border border-line bg-surface xl:col-span-7">
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line px-5 py-5 sm:px-6">
                        <div>
                            <div className="flex items-center gap-2.5">
                                <span className="flex h-8 w-8 items-center justify-center rounded-md bg-surface-2 text-fg">
                                    <ClipboardListIcon className="h-4 w-4" aria-hidden="true" />
                                </span>
                                <p className="text-xs font-medium text-muted">Execution order</p>
                            </div>
                            <h2 id="queue-title" className="mt-4 text-lg font-medium tracking-[-0.025em] text-fg">Decision queue</h2>
                        </div>
                        {!isInitialLoad && actions.length > 0 && <span className="mt-1 text-xs tabular-nums text-muted">{formatNumber(actions.length)} ranked actions</span>}
                    </div>

                    <div className="px-5 py-1 sm:px-6">
                        {isInitialLoad ? (
                            <div className="py-5"><ListSkeleton rows={4} /></div>
                        ) : actions.length === 0 ? (
                            <EmptyPanel icon={ClipboardListIcon} title="No actions ranked" description="Run an analysis to turn open work into a prioritized decision queue." />
                        ) : (
                            <ol className="divide-y divide-line">
                                {actions.map((item, index) => {
                                    const department = DEPARTMENT_DESTINATIONS[item.department] ? item.department : 'Cross-Department';
                                    const priority = PRIORITY_STYLE[item.priority] ? item.priority : 'High';
                                    const destination = getActionDestination(department, item.action);
                                    const DestinationIcon = destination.icon;
                                    const rank = Number.isFinite(Number(item.rank)) ? Number(item.rank) : index + 1;

                                    return (
                                        <li key={`${rank}-${item.action ?? index}`} className="group grid gap-4 py-5 first:pt-5 last:pb-5 sm:grid-cols-[2.5rem_minmax(0,1fr)_auto] sm:items-start">
                                            <span className="font-mono text-sm font-medium tabular-nums text-muted">{String(rank).padStart(2, '0')}</span>
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                                                    <span className="font-medium text-fg/90">{department}</span>
                                                    <span className="inline-flex items-center gap-1.5 text-muted">
                                                        <span className={`h-1.5 w-1.5 rounded-full ${priority.dot}`} aria-hidden="true" />
                                                        <span className={priority.text}>{priority.label}</span>
                                                    </span>
                                                </div>
                                                <h3 className="mt-2 text-sm font-medium leading-6 text-fg sm:text-base">{item.action || 'Action details unavailable'}</h3>
                                                {item.reason && <p className="mt-1 text-sm leading-6 text-muted">{item.reason}</p>}
                                            </div>
                                            <Link to={destination.to} className="inline-flex h-10 items-center gap-2 self-start rounded-lg border border-line px-3 text-sm font-medium text-fg transition duration-150 hover:-translate-y-px hover:border-fg/35 hover:bg-surface-2 active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                                                <DestinationIcon className={`h-3.5 w-3.5 ${destination.accent}`} aria-hidden="true" />
                                                Open {destination.label}
                                                <ArrowUpRightIcon className="h-3.5 w-3.5 text-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ol>
                        )}
                    </div>
                </section>

                <aside aria-label="Orchestration safeguards" className="overflow-hidden rounded-xl border border-line bg-surface xl:col-span-5">
                    <section aria-labelledby="safeguards-title" className="px-5 py-5 sm:px-6">
                        <div className="flex items-start gap-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                                <ShieldCheckIcon className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <div>
                                <p className="text-xs font-medium text-muted">Policy checks</p>
                                <h2 id="safeguards-title" className="mt-1 text-lg font-medium tracking-[-0.025em] text-fg">Automatic safeguards</h2>
                            </div>
                        </div>
                        <p className="mt-4 text-sm leading-6 text-muted">Campaigns pause when customer support or stock availability needs attention first.</p>

                        <div className="mt-5">
                            {isInitialLoad ? (
                                <ListSkeleton rows={2} />
                            ) : orchestration.conflictsResolved.length === 0 ? (
                                <EmptyPanel icon={CheckCircle2Icon} title="No policy conflicts" description="The current recommendations do not require cross-team overrides." />
                            ) : (
                                <div className="divide-y divide-line border-t border-line">
                                    {orchestration.conflictsResolved.map((conflict, index) => {
                                        const agents = asArray(conflict.agentsInvolved);
                                        return (
                                            <article key={`${conflict.issue ?? 'conflict'}-${index}`} className="py-4 first:pt-4 last:pb-0">
                                                {agents.length > 0 && <p className="text-xs font-medium text-muted">{agents.join(' / ')}</p>}
                                                <h3 className="mt-1.5 text-sm font-medium leading-6 text-fg">{conflict.issue || 'Conflict details unavailable'}</h3>
                                                <p className="mt-2 border-l-2 border-primary/55 pl-3 text-sm leading-6 text-muted"><span className="font-medium text-fg">Resolution: </span>{conflict.resolution || 'No resolution supplied.'}</p>
                                            </article>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </section>

                    <section aria-labelledby="holds-title" className="border-t border-line bg-surface-2/35 px-5 py-5 sm:px-6">
                        <div className="flex items-center justify-between gap-4">
                            <div className="flex items-center gap-2.5">
                                <span className="flex h-8 w-8 items-center justify-center rounded-md bg-warning/10 text-warning">
                                    <MailWarningIcon className="h-4 w-4" aria-hidden="true" />
                                </span>
                                <div>
                                    <p className="text-xs font-medium text-muted">Marketing safety</p>
                                    <h2 id="holds-title" className="mt-0.5 text-sm font-medium text-fg">Campaign holds</h2>
                                </div>
                            </div>
                            {!isInitialLoad && <span className="font-mono text-sm tabular-nums text-muted">{formatNumber(orchestration.blockedCampaignEmails.length)}</span>}
                        </div>

                        {isInitialLoad ? (
                            <div className="mt-5"><ListSkeleton rows={2} /></div>
                        ) : orchestration.blockedCampaignEmails.length === 0 ? (
                            <p className="mt-4 text-sm leading-6 text-muted">No customer outreach is currently held.</p>
                        ) : (
                            <ul className="mt-4 divide-y divide-line border-y border-line">
                                {orchestration.blockedCampaignEmails.map((email) => (
                                    <li key={email} className="flex items-center gap-3 py-3 first:pt-3 last:pb-3">
                                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-warning" aria-hidden="true" />
                                        <span className="min-w-0 flex-1 truncate font-mono text-xs text-fg">{email}</span>
                                        <span className="shrink-0 text-xs font-medium text-warning">Held</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </aside>
            </div>
        </div>
    );
}
