import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { tasks as tasksApi, comments as commentsApi, projects as projectsApi, upload as uploadApi } from '../api'
import {
  getStatusLabel,
  getStatusClass,
  getPriorityLabel,
  getPriorityClass,
  formatDate,
  formatDateTime,
  isOverdue,
  getInitials
} from '../utils/helpers'
import { X, Send, Paperclip, Trash2, Edit2, Calendar, User, FolderKanban, Tag } from 'lucide-react'

function TaskDetailModal({ task: initialTask, onClose, onUpdate }) {
  const { user } = useAuth()
  const [task, setTask] = useState(initialTask)
  const [comments, setComments] = useState([])
  const [newComment, setNewComment] = useState('')
  const [editMode, setEditMode] = useState(false)
  const [editForm, setEditForm] = useState({})
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(false)
  const [commentLoading, setCommentLoading] = useState(false)

  const taskId = task?.id || task?._id

  useEffect(() => {
    const fetchDetails = async () => {
      if (!taskId) return
      try {
        const [taskRes, commentsRes] = await Promise.all([
          tasksApi.getTask(taskId),
          commentsApi.getComments(taskId)
        ])
        const fullTask = taskRes.data
        setTask(fullTask)
        setEditForm({
          title: fullTask.title || '',
          description: fullTask.description || '',
          status: fullTask.status || 'backlog',
          priority: fullTask.priority || 'medium',
          assigneeId: fullTask.assigneeId || fullTask.assignee_id || '',
          deadline: fullTask.deadline || ''
        })
        const commentsData = Array.isArray(commentsRes.data) ? commentsRes.data : []
        setComments(commentsData)

        const projId = fullTask.projectId || fullTask.project
        if (projId) {
          const projRes = await projectsApi.getProject(projId)
          setMembers(projRes.data.members || [])
        }
      } catch (err) {
        console.error('Failed to load task details:', err)
      }
    }
    fetchDetails()
  }, [taskId])

  const handleUpdateTask = async () => {
    setLoading(true)
    try {
      const res = await tasksApi.updateTask(taskId, editForm)
      const updated = res.data
      setTask(updated)
      setEditMode(false)
      onUpdate?.(updated)
    } catch (err) {
      console.error('Failed to update task:', err)
    }
    setLoading(false)
  }

  const handleAddComment = async (e) => {
    e.preventDefault()
    if (!newComment.trim()) return
    setCommentLoading(true)
    try {
      const res = await commentsApi.addComment(taskId, newComment)
      const newCommentData = res.data
      setComments((prev) => [...prev, newCommentData])
      setNewComment('')
    } catch (err) {
      console.error('Failed to add comment:', err)
    }
    setCommentLoading(false)
  }

  const handleDeleteComment = async (commentId) => {
    try {
      await commentsApi.deleteComment(commentId)
      setComments((prev) => prev.filter((c) => (c.id || c._id) !== commentId))
    } catch (err) {
      console.error('Failed to delete comment:', err)
    }
  }

  const handleFileUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    const formData = new FormData()
    formData.append('file', file)
    formData.append('task_id', taskId)
    try {
      const res = await uploadApi.uploadFile(formData)
      const attachment = res.data
      setTask((prev) => ({
        ...prev,
        attachments: [...(prev.attachments || []), attachment]
      }))
    } catch (err) {
      console.error('Failed to upload file:', err)
    }
  }

  const handleStatusChange = async (newStatus) => {
    try {
      const res = await tasksApi.updateTask(taskId, { status: newStatus })
      const updated = res.data
      setTask(updated)
      onUpdate?.(updated)
    } catch (err) {
      console.error('Failed to update status:', err)
    }
  }

  const handleDeleteTask = async () => {
    if (!window.confirm('Удалить задачу?')) return
    try {
      await tasksApi.deleteTask(taskId)
      onUpdate?.({ ...task, _deleted: true })
      onClose()
    } catch (err) {
      console.error('Failed to delete task:', err)
    }
  }

  const overdue = isOverdue(task.deadline) && task.status !== 'done'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-sm font-mono text-gray-400">{task.taskId}</span>
            <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${getStatusClass(task.status)}`}>
              {getStatusLabel(task.status)}
            </span>
            {overdue && (
              <span className="text-xs text-red-600 dark:text-red-400 font-medium">Просрочено</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDeleteTask}
              className="p-1.5 text-gray-400 hover:text-red-600 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button onClick={onClose} className="p-1.5 text-gray-400 hover:text-gray-600 rounded hover:bg-gray-100 dark:hover:bg-gray-700">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {editMode ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Название</label>
                <input
                  type="text"
                  value={editForm.title || ''}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-nord-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Описание</label>
                <textarea
                  rows={4}
                  value={editForm.description || ''}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-nord-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Статус</label>
                  <select
                    value={editForm.status || 'backlog'}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-nord-500"
                  >
                    <option value="backlog">Бэклог</option>
                    <option value="planned">Запланировано</option>
                    <option value="in_progress">В работе</option>
                    <option value="review">На проверке</option>
                    <option value="done">Выполнено</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Приоритет</label>
                  <select
                    value={editForm.priority || 'medium'}
                    onChange={(e) => setEditForm({ ...editForm, priority: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-nord-500"
                  >
                    <option value="low">Низкий</option>
                    <option value="medium">Средний</option>
                    <option value="high">Высокий</option>
                    <option value="critical">Критический</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Исполнитель</label>
                  <select
                    value={editForm.assigneeId || ''}
                    onChange={(e) => setEditForm({ ...editForm, assigneeId: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-nord-500"
                  >
                    <option value="">Не назначен</option>
                    {members.map((m) => {
                      const memberId = m.id || m._id
                      const memberFirstName = m.firstName || m.first_name || ''
                      const memberLastName = m.lastName || m.last_name || ''
                      return (
                        <option key={memberId} value={memberId}>
                          {memberFirstName} {memberLastName}
                        </option>
                      )
                    })}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Дедлайн</label>
                  <input
                    type="date"
                    value={editForm.deadline ? editForm.deadline.split('T')[0] : ''}
                    onChange={(e) => setEditForm({ ...editForm, deadline: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-nord-500"
                  />
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleUpdateTask}
                  disabled={loading}
                  className="px-4 py-2 bg-nord-600 text-white rounded-lg hover:bg-nord-700 text-sm font-medium disabled:opacity-50"
                >
                  {loading ? 'Сохранение...' : 'Сохранить'}
                </button>
                <button
                  onClick={() => { setEditMode(false); setEditForm(task) }}
                  className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 text-sm font-medium"
                >
                  Отмена
                </button>
              </div>
            </div>
          ) : (
            <>
              <div>
                <div className="flex items-start justify-between mb-2">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">{task.title}</h2>
                  <button
                    onClick={() => setEditMode(true)}
                    className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>
                {task.description && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-wrap">
                    {task.description}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <FolderKanban className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-500">Проект:</span>
                    <span className="text-gray-900 dark:text-white font-medium">
                      {task.projectName || '—'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <User className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-500">Исполнитель:</span>
                    <span className="text-gray-900 dark:text-white font-medium">
                      {task.assignee ? `${task.assignee.firstName || ''} ${task.assignee.lastName || ''}`.trim() || 'Не назначен' : 'Не назначен'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <User className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-500">Автор:</span>
                    <span className="text-gray-900 dark:text-white font-medium">
                      {task.reporter ? `${task.reporter.firstName || ''} ${task.reporter.lastName || ''}`.trim() || '—' : '—'}
                    </span>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-500">Создано:</span>
                    <span className="text-gray-900 dark:text-white">{formatDateTime(task.createdAt)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className={`w-4 h-4 ${overdue ? 'text-red-500' : 'text-gray-400'}`} />
                    <span className="text-gray-500">Дедлайн:</span>
                    <span className={`font-medium ${overdue ? 'text-red-600 dark:text-red-400' : 'text-gray-900 dark:text-white'}`}>
                      {formatDate(task.deadline)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Tag className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-500">Приоритет:</span>
                    <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${getPriorityClass(task.priority)}`}>
                      {getPriorityLabel(task.priority)}
                    </span>
                  </div>
                </div>
              </div>

              {task.tags?.length > 0 && (
                <div className="flex items-center gap-2 flex-wrap">
                  {task.tags.map((tag, i) => (
                    <span key={i} className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded text-xs">
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {task.attachments?.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Вложения</h3>
                  <div className="space-y-2">
                    {task.attachments.map((att, i) => (
                      <div key={i} className="flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                        <Paperclip className="w-4 h-4 text-gray-400" />
                        <a href={att.url || att.path} target="_blank" rel="noreferrer" className="text-sm text-nord-600 hover:underline">
                          {att.original_name || att.originalName || att.filename || `Файл ${i + 1}`}
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Прикрепить файл</label>
                <input
                  type="file"
                  onChange={handleFileUpload}
                  className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-nord-100 file:text-nord-700 hover:file:bg-nord-200 dark:file:bg-nord-900/30 dark:file:text-nord-300"
                />
              </div>

              <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  Комментарии ({comments.length})
                </h3>
                <div className="space-y-3 mb-4">
                  {comments.map((comment) => {
                    const commentId = comment.id || comment._id
                    const commentUserId = comment.userId || comment.user_id
                    return (
                      <div key={commentId} className="flex gap-3">
                        <div className="w-8 h-8 rounded-full bg-nord-600 flex items-center justify-center text-white text-xs font-medium flex-shrink-0">
                          {comment.userAvatar || comment.user?.avatar ? (
                            <img src={comment.userAvatar || comment.user?.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
                          ) : (
                            getInitials(comment.user?.firstName, comment.user?.lastName)
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-medium text-gray-900 dark:text-white">
                              {comment.user?.firstName} {comment.user?.lastName}
                            </span>
                            <span className="text-xs text-gray-400">{formatDateTime(comment.createdAt)}</span>
                            {commentUserId === user.id && (
                              <button
                                onClick={() => handleDeleteComment(commentId)}
                                className="text-gray-400 hover:text-red-500"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                          <p className="text-sm text-gray-600 dark:text-gray-400">{comment.content}</p>
                        </div>
                      </div>
                    )
                  })}
                </div>

                <form onSubmit={handleAddComment} className="flex gap-2">
                  <input
                    type="text"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Написать комментарий..."
                    className="flex-1 px-3 py-2 bg-gray-100 dark:bg-gray-700 border-0 rounded-lg text-sm text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-nord-500"
                  />
                  <button
                    type="submit"
                    disabled={!newComment.trim() || commentLoading}
                    className="px-4 py-2 bg-nord-600 text-white rounded-lg hover:bg-nord-700 disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default TaskDetailModal
