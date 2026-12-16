const priorityLabels = {
  low: 'Low',
  medium: 'Medium',
  high: 'High'
};

const statusLabels = {
  todo: 'To Do',
  in_progress: 'In Progress',
  done: 'Done'
};

const sourceLabels = {
  manual: 'Manual',
  agent: 'Agent',
  goal: 'Goal'
};

const priorityValues = Object.fromEntries(Object.entries(priorityLabels).map(([value, label]) => [label, value]));
const statusValues = Object.fromEntries(Object.entries(statusLabels).map(([value, label]) => [label, value]));
const sourceValues = Object.fromEntries(Object.entries(sourceLabels).map(([value, label]) => [label, value]));

const dateOnly = (value) => String(value ?? '').slice(0, 10);

export function mapTask(task) {
  return {
    id: task._id,
    title: task.title,
    description: task.description ?? '',
    dueDate: dateOnly(task.dueDate),
    priority: priorityLabels[task.priority] ?? task.priority,
    status: statusLabels[task.status] ?? task.status,
    source: sourceLabels[task.source] ?? task.source
  };
}

export function toTaskPayload(task) {
  return {
    title: task.title,
    description: task.description,
    dueDate: task.dueDate,
    priority: priorityValues[task.priority] ?? task.priority?.toLowerCase(),
    status: statusValues[task.status] ?? task.status?.toLowerCase().replaceAll(' ', '_'),
    source: sourceValues[task.source] ?? task.source?.toLowerCase()
  };
}

function senderDetails(from = '') {
  const match = from.match(/^(.*?)\s*<([^>]+)>\s*$/);

  if (match) {
    return {
      fromName: match[1].trim().replace(/^"|"$/g, '') || match[2],
      fromEmail: match[2].trim()
    };
  }

  return {
    fromName: from.trim() || 'Unknown sender',
    fromEmail: from.includes('@') ? from.trim() : ''
  };
}

export function mapMails(mails = []) {
  const highestUrgency = Math.max(...mails.map((mail) => Number(mail.urgencyScore) || 0), 1);

  return mails.map((mail) => ({
    id: mail.gmailMessageId,
    ...senderDetails(mail.from),
    date: mail.date,
    subject: mail.subject,
    body: mail.body ?? '',
    urgency: Math.round(((Number(mail.urgencyScore) || 0) / highestUrgency) * 100),
    urgencyScore: Number(mail.urgencyScore) || 0,
    isTaskCreate: Boolean(mail.isTaskCreate),
    isDraftNeeded: Boolean(mail.isDraftNeeded),
    isReplied: Boolean(mail.isReplied)
  }));
}
