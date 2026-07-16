const express = require('express');
const { authMiddleware, requireRole } = require('../middleware/auth');
const { getDb } = require('../db');

const router = express.Router();

router.get('/', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    let projects;

    if (req.user.role === 'admin') {
      projects = db.prepare(`
        SELECT p.*, 
          u.first_name || ' ' || u.last_name as manager_name,
          (SELECT COUNT(*) FROM project_members WHERE project_id = p.id) as member_count,
          (SELECT COUNT(*) FROM tasks WHERE project_id = p.id) as task_count,
          (SELECT COUNT(*) FROM tasks WHERE project_id = p.id AND status != 'done') as open_tasks_count
        FROM projects p
        LEFT JOIN users u ON p.manager_id = u.id
        ORDER BY p.created_at DESC
      `).all();
    } else {
      projects = db.prepare(`
        SELECT p.*, 
          u.first_name || ' ' || u.last_name as manager_name,
          (SELECT COUNT(*) FROM project_members WHERE project_id = p.id) as member_count,
          (SELECT COUNT(*) FROM tasks WHERE project_id = p.id) as task_count,
          (SELECT COUNT(*) FROM tasks WHERE project_id = p.id AND status != 'done') as open_tasks_count
        FROM projects p
        LEFT JOIN users u ON p.manager_id = u.id
        INNER JOIN project_members pm ON p.id = pm.project_id
        WHERE pm.user_id = ?
        ORDER BY p.created_at DESC
      `).all(req.user.id);
    }

    res.json(projects);
  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', authMiddleware, requireRole('admin'), (req, res) => {
  try {
    const db = getDb();
    const { name, description, status, manager_id, start_date, end_date } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Project name is required' });
    }

    const result = db.prepare(`
      INSERT INTO projects (name, description, status, manager_id, start_date, end_date)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(name, description, status || 'planned', manager_id || req.user.id, start_date, end_date);

    const projectId = result.lastInsertRowid;

    if (manager_id) {
      db.prepare(`
        INSERT OR IGNORE INTO project_members (project_id, user_id, can_create_tasks)
        VALUES (?, ?, 1)
      `).run(projectId, manager_id);
    }

    db.prepare(`
      INSERT OR IGNORE INTO project_members (project_id, user_id, can_create_tasks)
      VALUES (?, ?, 1)
    `).run(projectId, req.user.id);

    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);

    res.status(201).json(project);
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const project = db.prepare(`
      SELECT p.*, 
        u.first_name || ' ' || u.last_name as manager_name
      FROM projects p
      LEFT JOIN users u ON p.manager_id = u.id
      WHERE p.id = ?
    `).get(req.params.id);

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    if (req.user.role !== 'admin') {
      const isMember = db.prepare(
        'SELECT 1 FROM project_members WHERE project_id = ? AND user_id = ?'
      ).get(req.params.id, req.user.id);

      if (!isMember) {
        return res.status(403).json({ error: 'Access denied' });
      }
    }

    const members = db.prepare(`
      SELECT u.id, u.first_name, u.last_name, u.email, u.avatar, u.position, pm.can_create_tasks
      FROM project_members pm
      INNER JOIN users u ON pm.user_id = u.id
      WHERE pm.project_id = ?
    `).all(req.params.id);

    const taskStats = db.prepare(`
      SELECT 
        COUNT(*) as total_tasks,
        SUM(CASE WHEN status = 'backlog' THEN 1 ELSE 0 END) as backlog,
        SUM(CASE WHEN status = 'planned' THEN 1 ELSE 0 END) as planned,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress,
        SUM(CASE WHEN status = 'review' THEN 1 ELSE 0 END) as review,
        SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) as done
      FROM tasks WHERE project_id = ?
    `).get(req.params.id);

    res.json({ ...project, members, ...taskStats });
  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', authMiddleware, requireRole('admin', 'project_manager'), (req, res) => {
  try {
    const db = getDb();
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    if (req.user.role === 'project_manager' && project.manager_id !== req.user.id) {
      return res.status(403).json({ error: 'Can only update projects you manage' });
    }

    const { name, description, status, manager_id, start_date, end_date } = req.body;

    db.prepare(`
      UPDATE projects SET 
        name = COALESCE(?, name),
        description = COALESCE(?, description),
        status = COALESCE(?, status),
        manager_id = COALESCE(?, manager_id),
        start_date = COALESCE(?, start_date),
        end_date = COALESCE(?, end_date)
      WHERE id = ?
    `).run(name, description, status, manager_id, start_date, end_date, req.params.id);

    if (manager_id) {
      db.prepare(`
        INSERT OR IGNORE INTO project_members (project_id, user_id, can_create_tasks)
        VALUES (?, ?, 1)
      `).run(req.params.id, manager_id);
    }

    const updatedProject = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);

    res.json(updatedProject);
  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', authMiddleware, requireRole('admin'), (req, res) => {
  try {
    const db = getDb();
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);

    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/:id/members', authMiddleware, requireRole('admin', 'project_manager'), (req, res) => {
  try {
    const db = getDb();
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    if (req.user.role === 'project_manager' && project.manager_id !== req.user.id) {
      return res.status(403).json({ error: 'Can only manage members of projects you manage' });
    }

    const { user_id, can_create_tasks } = req.body;

    if (!user_id) {
      return res.status(400).json({ error: 'user_id is required' });
    }

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(user_id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const existingMember = db.prepare(
      'SELECT * FROM project_members WHERE project_id = ? AND user_id = ?'
    ).get(req.params.id, user_id);

    if (existingMember) {
      return res.status(400).json({ error: 'User is already a member of this project' });
    }

    db.prepare(`
      INSERT INTO project_members (project_id, user_id, can_create_tasks)
      VALUES (?, ?, ?)
    `).run(req.params.id, user_id, can_create_tasks ? 1 : 0);

    db.prepare(`
      INSERT INTO notifications (user_id, type, title, message, task_id)
      VALUES (?, 'project_added', ?, ?, NULL)
    `).run(user_id, 'Added to project', `You have been added to project "${project.name}"`);

    res.status(201).json({ message: 'Member added successfully' });
  } catch (error) {
    console.error('Add member error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id/members/:userId', authMiddleware, requireRole('admin', 'project_manager'), (req, res) => {
  try {
    const db = getDb();
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    if (req.user.role === 'project_manager' && project.manager_id !== req.user.id) {
      return res.status(403).json({ error: 'Can only manage members of projects you manage' });
    }

    const member = db.prepare(
      'SELECT * FROM project_members WHERE project_id = ? AND user_id = ?'
    ).get(req.params.id, req.params.userId);

    if (!member) {
      return res.status(404).json({ error: 'Member not found' });
    }

    db.prepare('DELETE FROM project_members WHERE project_id = ? AND user_id = ?').run(
      req.params.id,
      req.params.userId
    );

    res.json({ message: 'Member removed successfully' });
  } catch (error) {
    console.error('Remove member error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id/members/:userId', authMiddleware, requireRole('admin', 'project_manager'), (req, res) => {
  try {
    const db = getDb();
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    if (req.user.role === 'project_manager' && project.manager_id !== req.user.id) {
      return res.status(403).json({ error: 'Can only manage members of projects you manage' });
    }

    const member = db.prepare(
      'SELECT * FROM project_members WHERE project_id = ? AND user_id = ?'
    ).get(req.params.id, req.params.userId);

    if (!member) {
      return res.status(404).json({ error: 'Member not found' });
    }

    const { can_create_tasks } = req.body;

    db.prepare(
      'UPDATE project_members SET can_create_tasks = ? WHERE project_id = ? AND user_id = ?'
    ).run(can_create_tasks ? 1 : 0, req.params.id, req.params.userId);

    res.json({ message: 'Member permissions updated' });
  } catch (error) {
    console.error('Update member error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
