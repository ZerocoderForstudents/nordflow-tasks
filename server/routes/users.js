const express = require('express');
const bcrypt = require('bcryptjs');
const { authMiddleware, requireRole } = require('../middleware/auth');
const { getDb } = require('../db');

const router = express.Router();

router.get('/', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const { search } = req.query;

    let users;

    if (search) {
      users = db.prepare(`
        SELECT * FROM users 
        WHERE first_name LIKE ? OR last_name LIKE ? OR email LIKE ?
        ORDER BY first_name, last_name
      `).all(`%${search}%`, `%${search}%`, `%${search}%`);
    } else {
      users = db.prepare('SELECT * FROM users ORDER BY first_name, last_name').all();
    }

    const usersWithoutPasswords = users.map(({ password, ...user }) => user);

    res.json(usersWithoutPasswords);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { password: _, ...userWithoutPassword } = user;

    const taskStats = db.prepare(`
      SELECT 
        COUNT(*) as total_tasks,
        SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) as completed_tasks,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress_tasks
      FROM tasks WHERE assignee_id = ?
    `).get(req.params.id);

    res.json({ ...userWithoutPassword, ...taskStats });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', authMiddleware, requireRole('admin'), (req, res) => {
  try {
    const db = getDb();
    const { email, password, first_name, last_name, role, position } = req.body;

    if (!email || !password || !first_name || !last_name) {
      return res.status(400).json({ error: 'Email, password, first_name, and last_name are required' });
    }

    const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existingUser) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    const hashedPassword = bcrypt.hashSync(password, 10);

    const result = db.prepare(`
      INSERT INTO users (email, password, first_name, last_name, role, position) 
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(email, hashedPassword, first_name, last_name, role || 'employee', position || null);

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
    const { password: _, ...userWithoutPassword } = user;

    res.status(201).json(userWithoutPassword);
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (req.user.role !== 'admin' && req.user.id !== parseInt(req.params.id)) {
      return res.status(403).json({ error: 'Can only update your own profile' });
    }

    const { email, first_name, last_name, role, position, avatar, theme } = req.body;

    if (req.user.role === 'admin') {
      if (email) {
        const existingUser = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(email, req.params.id);
        if (existingUser) {
          return res.status(400).json({ error: 'Email already exists' });
        }
      }

      db.prepare(`
        UPDATE users SET 
          email = COALESCE(?, email),
          first_name = COALESCE(?, first_name),
          last_name = COALESCE(?, last_name),
          role = COALESCE(?, role),
          position = COALESCE(?, position),
          avatar = COALESCE(?, avatar),
          theme = COALESCE(?, theme)
        WHERE id = ?
      `).run(email, first_name, last_name, role, position, avatar, theme, req.params.id);
    } else {
      db.prepare(`
        UPDATE users SET 
          first_name = COALESCE(?, first_name),
          last_name = COALESCE(?, last_name),
          position = COALESCE(?, position),
          avatar = COALESCE(?, avatar),
          theme = COALESCE(?, theme)
        WHERE id = ?
      `).run(first_name, last_name, position, avatar, theme, req.params.id);
    }

    const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
    const { password: _, ...userWithoutPassword } = updatedUser;

    res.json(userWithoutPassword);
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id/password', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required' });
    }

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (req.user.id !== parseInt(req.params.id)) {
      return res.status(403).json({ error: 'Can only change your own password' });
    }

    const validPassword = bcrypt.compareSync(currentPassword, user.password);

    if (!validPassword) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    const hashedPassword = bcrypt.hashSync(newPassword, 10);

    db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hashedPassword, req.params.id);

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', authMiddleware, requireRole('admin'), (req, res) => {
  try {
    const db = getDb();
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id/tasks', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { status, priority, project_id } = req.query;

    let query = `
      SELECT t.*, p.name as project_name, p.status as project_status
      FROM tasks t
      LEFT JOIN projects p ON t.project_id = p.id
      WHERE t.assignee_id = ?
    `;
    const params = [req.params.id];

    if (status) {
      query += ' AND t.status = ?';
      params.push(status);
    }

    if (priority) {
      query += ' AND t.priority = ?';
      params.push(priority);
    }

    if (project_id) {
      query += ' AND t.project_id = ?';
      params.push(project_id);
    }

    query += ' ORDER BY t.created_at DESC';

    const tasks = db.prepare(query).all(...params);

    res.json(tasks);
  } catch (error) {
    console.error('Get user tasks error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
