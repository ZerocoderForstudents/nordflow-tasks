import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { notifications as notificationsApi } from '../api'
import { Bell, Check, CheckCheck } from 'lucide-react'
import { formatRelativeTime } from '../utils/helpers'

function NotificationsPage() {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  const fetchNotifications = async () => {
    setLoading(true)
    try {
      const res = await notificationsApi.getNotifications()
      setNotifications(Array.isArray(res.data) ? res.data : [])
    } catch (err) {
      console.error(err)
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchNotifications()
  }, [])

  const handleMarkAsRead = async (id) => {
    try {
      await notificationsApi.markAsRead(id)
      setNotifications((prev) =>
        prev.map((n) => ((n.id || n._id) === id ? { ...n, isRead: true } : n))
      )
    } catch (err) {
      console.error(err)
    }
  }

  const handleMarkAllAsRead = async () => {
    try {
      await notificationsApi.markAllAsRead()
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
    } catch (err) {
      console.error(err)
    }
  }

  const handleClick = (notification) => {
    if (!notification.isRead) {
      handleMarkAsRead(notification.id || notification._id)
    }
    if (notification.taskId) {
      navigate(`/my-tasks`)
    }
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-nord-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Уведомления</h1>
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllAsRead}
            className="flex items-center gap-2 px-4 py-2 text-sm text-nord-600 hover:bg-nord-50 dark:hover:bg-nord-900/20 rounded-lg"
          >
            <CheckCheck className="w-4 h-4" />
            Отметить все как прочитанные
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-12 text-center">
          <Bell className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
          <p className="text-gray-500 dark:text-gray-400">Нет уведомлений</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="divide-y divide-gray-100 dark:divide-gray-700">
            {notifications.map((notification) => (
              <div
                key={notification.id || notification._id}
                onClick={() => handleClick(notification)}
                className={`flex items-start gap-4 px-5 py-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors ${
                  !notification.isRead ? 'bg-nord-50/50 dark:bg-nord-900/10' : ''
                }`}
              >
                <div className={`p-2 rounded-lg flex-shrink-0 ${
                  !notification.isRead ? 'bg-nord-100 dark:bg-nord-900/30' : 'bg-gray-100 dark:bg-gray-700'
                }`}>
                  <Bell className={`w-4 h-4 ${
                    !notification.isRead ? 'text-nord-600' : 'text-gray-400'
                  }`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${
                    !notification.isRead ? 'text-gray-900 dark:text-white' : 'text-gray-700 dark:text-gray-300'
                  }`}>
                    {notification.title || notification.message}
                  </p>
                  {notification.message && notification.title && (
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                      {notification.message}
                    </p>
                  )}
                  <p className="text-xs text-gray-400 mt-1">
                    {formatRelativeTime(notification.createdAt)}
                  </p>
                </div>
                {!notification.isRead && (
                  <div className="w-2 h-2 bg-nord-600 rounded-full flex-shrink-0 mt-2" />
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default NotificationsPage
