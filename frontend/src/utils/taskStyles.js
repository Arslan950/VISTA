export const priorityTone = {
    High: 'danger',
    Medium: 'warning',
    Low: 'neutral'
};
export const statusTone = {
    'To Do': 'neutral',
    'In Progress': 'info',
    Done: 'success'
};
export function urgencyTone(score) {
    if (score > 70)
        return 'danger';
    if (score >= 40)
        return 'warning';
    return 'success';
}
