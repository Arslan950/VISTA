import React, { useCallback, useEffect, useState } from 'react';
import { ClipboardListIcon, Loader2Icon, PlusIcon } from 'lucide-react';
import { toast } from 'react-toastify';
import { TaskTable } from '../components/TaskTable';
import { TaskForm } from '../components/TaskForm';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { isOverdue } from '../utils/format';
import { handleApiError } from '../lib/errorHandler';
import api from '../lib/axiosInstance';
import { mapTask, toTaskPayload } from '../utils/apiMappers';

const primaryBtn = 'inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-fg transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:cursor-not-allowed disabled:opacity-60';

export function Tasks() {
    const [tasks, setTasks] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [form, setForm] = useState({ mode: 'closed' });
    const [toDelete, setToDelete] = useState(null);

    const loadTasks = useCallback(async () => {
        setIsLoading(true);
        try {
            const response = await api.get('/task/getTask');
            setTasks((response.data.data ?? []).map(mapTask));
        } catch (error) {
            handleApiError(error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadTasks();
    }, [loadTasks]);

    const closeForm = () => {
        if (!isSaving) setForm({ mode: 'closed' });
    };

    const handleSubmit = async (values) => {
        setIsSaving(true);
        try {
            if (form.mode === 'edit') {
                const response = await api.patch(`/task/updateTask/${form.task.id}`, toTaskPayload(values));
                const updated = mapTask(response.data.data);
                setTasks((prev) => prev.map((task) => task.id === updated.id ? updated : task));
                toast.success('Task updated successfully.');
            } else {
                const response = await api.post('/task/createTask', toTaskPayload(values));
                setTasks((prev) => [mapTask(response.data.data), ...prev]);
                toast.success('Task created successfully.');
            }

            setForm({ mode: 'closed' });
            return true;
        } catch (error) {
            handleApiError(error);
            return false;
        } finally {
            setIsSaving(false);
        }
    };

    const confirmDelete = async () => {
        if (!toDelete) return;

        setIsSaving(true);
        try {
            await api.delete(`/task/deleteTask/${toDelete.id}`);
            setTasks((prev) => prev.filter((task) => task.id !== toDelete.id));
            setToDelete(null);
            toast.success('Task deleted successfully.');
        } catch (error) {
            handleApiError(error);
        } finally {
            setIsSaving(false);
        }
    };

    const openCount = tasks.filter((task) => task.status !== 'Done').length;
    const overdueCount = tasks.filter((task) => isOverdue(task.dueDate, task.status)).length;

    return (<div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {openCount} open of {tasks.length}
          {overdueCount > 0 && <><span>{' · '}</span><span className="font-medium text-danger">{overdueCount} overdue</span></>}
        </p>
        <button type="button" onClick={() => setForm({ mode: 'add' })} disabled={isLoading} className={primaryBtn}>
          <PlusIcon className="h-4 w-4"/> Add Task
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
        {isLoading ? <div className="flex min-h-56 items-center justify-center text-muted"><Loader2Icon className="h-5 w-5 animate-spin"/></div> : tasks.length === 0 ?
            <EmptyState icon={ClipboardListIcon} title="No tasks yet" description="Create a task manually, or let the agent add them from your inbox and documents." action={<button type="button" onClick={() => setForm({ mode: 'add' })} className={primaryBtn}><PlusIcon className="h-4 w-4"/> Add Task</button>}/> :
            <TaskTable tasks={tasks} onEdit={(task) => setForm({ mode: 'edit', task })} onDelete={setToDelete}/>} 
      </div>

      <Modal open={form.mode !== 'closed'} onClose={closeForm} title={form.mode === 'edit' ? 'Edit task' : 'New task'} description={form.mode === 'edit' ? 'Update the task details below.' : 'Add a task to your operations list.'}>
        {form.mode !== 'closed' && <TaskForm key={form.mode === 'edit' ? form.task.id : 'new'} initial={form.mode === 'edit' ? form.task : undefined} onSubmit={handleSubmit} onCancel={closeForm} isSubmitting={isSaving}/>} 
      </Modal>

      <Modal open={toDelete !== null} onClose={() => !isSaving && setToDelete(null)} title="Delete task?" size="sm">
        <p className="text-sm text-muted"><span className="font-medium text-fg">{toDelete?.title}</span> will be permanently removed. This can’t be undone.</p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={() => setToDelete(null)} disabled={isSaving} className="rounded-lg border border-line px-4 py-2 text-sm font-medium text-fg transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60">Cancel</button>
          <button type="button" onClick={confirmDelete} disabled={isSaving} className="rounded-lg bg-danger px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-danger/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:opacity-60">
            {isSaving ? <Loader2Icon className="h-4 w-4 animate-spin"/> : null} Delete task
          </button>
        </div>
      </Modal>
    </div>);
}
