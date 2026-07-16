import { format, formatDistanceToNow, isPast, parseISO } from 'date-fns'
import { ru } from 'date-fns/locale'

export function formatDate(date) {
  if (!date) return '—'
  const d = typeof date === 'string' ? parseISO(date) : date
  return format(d, 'd MMM yyyy', { locale: ru })
}

export function formatDateTime(date) {
  if (!date) return '—'
  const d = typeof date === 'string' ? parseISO(date) : date
  return format(d, 'd MMM yyyy, HH:mm', { locale: ru })
}

export function formatRelativeTime(date) {
  if (!date) return ''
  const d = typeof date === 'string' ? parseISO(date) : date
  return formatDistanceToNow(d, { addSuffix: true, locale: ru })
}

export function getInitials(firstName, lastName) {
  return `${(firstName || '')[0] || ''}${(lastName || '')[0] || ''}`.toUpperCase()
}

export function getPriorityLabel(priority) {
  const labels = {
    low: 'Низкий',
    medium: 'Средний',
    high: 'Высокий',
    critical: 'Критический'
  }
  return labels[priority] || priority
}

export function getPriorityClass(priority) {
  const classes = {
    low: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    high: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
    critical: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
  }
  return classes[priority] || 'bg-gray-100 text-gray-800'
}

export function getPriorityDotClass(priority) {
  const classes = {
    low: 'bg-green-500',
    medium: 'bg-yellow-500',
    high: 'bg-orange-500',
    critical: 'bg-red-500'
  }
  return classes[priority] || 'bg-gray-500'
}

export function getStatusLabel(status) {
  const labels = {
    backlog: 'Бэклог',
    planned: 'Запланировано',
    in_progress: 'В работе',
    review: 'На проверке',
    done: 'Выполнено'
  }
  return labels[status] || status
}

export function getStatusClass(status) {
  const classes = {
    backlog: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200',
    planned: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    in_progress: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    review: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
    done: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
  }
  return classes[status] || 'bg-gray-100 text-gray-800'
}

export function getStatusColumnClass(status) {
  const classes = {
    backlog: 'border-gray-300 bg-gray-50 dark:border-gray-600 dark:bg-gray-800/50',
    planned: 'border-blue-300 bg-blue-50 dark:border-blue-600 dark:bg-blue-900/20',
    in_progress: 'border-yellow-300 bg-yellow-50 dark:border-yellow-600 dark:bg-yellow-900/20',
    review: 'border-purple-300 bg-purple-50 dark:border-purple-600 dark:bg-purple-900/20',
    done: 'border-green-300 bg-green-50 dark:border-green-600 dark:bg-green-900/20'
  }
  return classes[status] || 'border-gray-300 bg-gray-50'
}

export function getProjectStatusLabel(status) {
  const labels = {
    planned: 'Запланирован',
    active: 'Активный',
    paused: 'Приостановлен',
    completed: 'Завершён',
    archived: 'Архив'
  }
  return labels[status] || status
}

export function getProjectStatusClass(status) {
  const classes = {
    planned: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200',
    active: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    paused: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    completed: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    archived: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
  }
  return classes[status] || 'bg-gray-100 text-gray-800'
}

export function isOverdue(date) {
  if (!date) return false
  const d = typeof date === 'string' ? parseISO(date) : date
  return isPast(d)
}

export function truncateText(text, maxLength = 100) {
  if (!text) return ''
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength) + '...'
}
