const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { initDatabase } = require('./db');

async function main() {
  console.log('Initializing database...');
  const db = await initDatabase();
  console.log('Database initialized.');

  require('./createTables')(db);

  const authRoutes = require('./routes/auth');
  const usersRoutes = require('./routes/users');
  const projectsRoutes = require('./routes/projects');
  const tasksRoutes = require('./routes/tasks');
  const commentsRoutes = require('./routes/comments');
  const notificationsRoutes = require('./routes/notifications');
  const searchRoutes = require('./routes/search');
  const uploadRoutes = require('./routes/upload');

  const app = express();
  const PORT = process.env.PORT || 3001;

  app.use(cors({
    origin: true,
    credentials: true
  }));

  app.use(express.json({ limit: '10mb' }));

  const uploadsDir = path.join(__dirname, 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  app.use('/api/auth', authRoutes);
  app.use('/api/users', usersRoutes);
  app.use('/api/projects', projectsRoutes);
  app.use('/api/tasks', tasksRoutes);
  app.use('/api', commentsRoutes);
  app.use('/api/notifications', notificationsRoutes);
  app.use('/api/search', searchRoutes);
  app.use('/api/upload', uploadRoutes);
  app.use('/api/uploads', express.static(uploadsDir));

  const clientDistPath = path.join(__dirname, '../client/dist');
  if (fs.existsSync(clientDistPath)) {
    app.use(express.static(clientDistPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  }

  const adminUser = db.prepare('SELECT id FROM users WHERE role = ?').get('admin');
  if (!adminUser) {
    console.log('No admin user found. Run "npm run seed" to create demo data.');
  }

  app.listen(PORT, () => {
    console.log(`NordFlow Tasks server running on port ${PORT}`);
  });
}

main().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
