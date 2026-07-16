import { Link } from 'react-router-dom'
import { Home } from 'lucide-react'

function NotFoundPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center px-4">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-gray-300 dark:text-gray-600">404</h1>
        <p className="text-xl text-gray-600 dark:text-gray-400 mt-4">
          Страница не найдена
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 mt-6 px-4 py-2 bg-nord-600 text-white rounded-lg hover:bg-nord-700 text-sm font-medium"
        >
          <Home className="w-4 h-4" />
          На главную
        </Link>
      </div>
    </div>
  )
}

export default NotFoundPage
