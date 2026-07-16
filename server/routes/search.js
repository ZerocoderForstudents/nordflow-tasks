const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const { getDb } = require('../db');

const router = express.Router();

router.get('/', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const { q } = req.query;

    if (!q || !q.trim()) {
      return res.status(400).json({ error: 'Search query is required' });
    }

    const searchTerm = `%${q}%`;

    let projectsQuery = `
      SELECT p.*, 
        u.first_name || ' ' || u.last_name as manager_name
      FROM projects p
      LEFT JOIN users u ON p.manager_id = u.id
      WHERE (p.name LIKE ? OR p.description LIKE ?)
    `;
    const projectParams = [searchTerm, searchTerm];

    if (req.user.role !== 'admin') {
      projectsQuery += `
        AND (p.id IN (
          SELECT project_id FROM project_members WHERE user_id = ?
        ) OR p.manager_id = ?)
      `;
      projectParams.push(req.user.id, req.user.id);
    }

    projectsQuery += ' ORDER BY p.name LIMIT 10';

    const projects = db.prepare(projectsQuery).all(...projectParams);

    let tasksQuery = `
      SELECT t.*, 
        p.name as project_name,
        a.first_name || ' ' || a.last_name as assignee_name
      FROM tasks t
      LEFT JOIN projects p ON t.project_id = p.id
      LEFT JOIN users a ON t.assignee_id = a.id
      WHERE (t.title LIKE ? OR t.description LIKE ?)
    `;
    const taskParams = [searchTerm, searchTerm];

    if (req.user.role !== 'admin') {
      tasksQuery += `
        AND (t.project_id IN (
          SELECT project_id FROM project_members WHERE user_id = ?
        ) OR t.assignee_id = ? OR t.reporter_id = ?)
      `;
      taskParams.push(req.user.id, req.user.id, req.user.id);
    }

    tasksQuery += ' ORDER BY t.created_at DESC LIMIT 20';

    const tasks = db.prepare(tasksQuery).all(...taskParams);

    const usersQuery = `
      SELECT id, email, first_name, last_name, role, position, avatar
      FROM users
      WHERE (first_name LIKE ? OR last_name LIKE ? OR email LIKE ? OR position LIKE ?)
      ORDER BY first_name, last_name
      LIMIT 10
    `;

    const users = db.prepare(usersQuery).all(searchTerm, searchTerm, searchTerm, searchTerm);

    res.json({
      projects,
      tasks,
      users
    });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
