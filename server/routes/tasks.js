const express = require('express');
const { authMiddleware, requireRole } = require('../middleware/auth');
const { getDb } = require('../db');

const router = express.Router();

router.get('/', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const { project_id, status, priority, assignee_id, search, overdue, my_tasks } = req.query;

    let query = `
      SELECT t.*, 
        'NDF-' || t.id as task_key,
        p.name as project_name,
        a.first_name || ' ' || a.last_name as assignee_name,
        a.avatar as assignee_avatar,
        r.first_name || ' ' || r.last_name as reporter_name,
        (SELECT COUNT(*) FROM comments WHERE task_id = t.id) as comment_count,
        (SELECT COUNT(*) FROM task_attachments WHERE task_id = t.id) as attachment_count
      FROM tasks t
      LEFT JOIN projects p ON t.project_id = p.id
      LEFT JOIN users a ON t.assignee_id = a.id
      LEFT JOIN users r ON t.reporter_id = r.id
      WHERE 1=1
    `;
    const params = [];

    if (my_tasks === 'true' || my_tasks === true) {
      query += ' AND t.assignee_id = ?';
      params.push(req.user.id);
    } else if (req.user.role !== 'admin') {
      query += `
        AND (t.project_id IN (
          SELECT project_id FROM project_members WHERE user_id = ?
        ) OR t.assignee_id = ? OR t.reporter_id = ?)
      `;
      params.push(req.user.id, req.user.id, req.user.id);
    }

    if (project_id) {
      query += ' AND t.project_id = ?';
      params.push(project_id);
    }

    if (status) {
      query += ' AND t.status = ?';
      params.push(status);
    }

    if (priority) {
      query += ' AND t.priority = ?';
      params.push(priority);
    }

    if (assignee_id) {
      query += ' AND t.assignee_id = ?';
      params.push(assignee_id);
    }

    if (search) {
      query += ' AND (t.title LIKE ? OR t.description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    if (overdue === 'true') {
      query += " AND t.deadline < date('now') AND t.status != 'done'";
    }

    query += ' ORDER BY t.created_at DESC';

    const tasks = db.prepare(query).all(...params);

    res.json(tasks);
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const { title, description, project_id, status, priority, assignee_id, deadline, tags } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Task title is required' });
    }

    if (project_id) {
      const canCreate = db.prepare(`
        SELECT 1 FROM project_members 
        WHERE project_id = ? AND user_id = ? AND can_create_tasks = 1
      `).get(project_id, req.user.id);

      if (!canCreate && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'You do not have permission to create tasks in this project' });
      }
    }

    const result = db.prepare(`
      INSERT INTO tasks (title, description, project_id, status, priority, assignee_id, reporter_id, deadline)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      title,
      description || null,
      project_id || null,
      status || 'backlog',
      priority || 'medium',
      assignee_id || null,
      req.user.id,
      deadline || null
    );

    const taskId = result.lastInsertRowid;

    if (tags && tags.length > 0) {
      const insertTag = db.prepare('INSERT INTO task_tags (task_id, tag) VALUES (?, ?)');
      for (const tag of tags) {
        insertTag.run(taskId, tag);
      }
    }

    db.prepare(`
      INSERT INTO activity_log (task_id, user_id, action, details)
      VALUES (?, ?, 'created', 'Task created')
    `).run(taskId, req.user.id);

    if (assignee_id && assignee_id !== req.user.id) {
      const project = project_id ? db.prepare('SELECT name FROM projects WHERE id = ?').get(project_id) : null;
      db.prepare(`
        INSERT INTO notifications (user_id, type, title, message, task_id)
        VALUES (?, 'task_assigned', 'New task assigned', ?, ?)
      `).run(assignee_id, `You have been assigned to task "${title}"${project ? ` in project "${project.name}"` : ''}`, taskId);
    }

    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);

    res.status(201).json(task);
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const task = db.prepare(`
      SELECT t.*, 
        'NDF-' || t.id as task_key,
        p.name as project_name,
        a.first_name || ' ' || a.last_name as assignee_name,
        a.avatar as assignee_avatar,
        r.first_name || ' ' || r.last_name as reporter_name
      FROM tasks t
      LEFT JOIN projects p ON t.project_id = p.id
      LEFT JOIN users a ON t.assignee_id = a.id
      LEFT JOIN users r ON t.reporter_id = r.id
      WHERE t.id = ?
    `).get(req.params.id);

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const tags = db.prepare('SELECT * FROM task_tags WHERE task_id = ?').all(req.params.id);
    const attachments = db.prepare('SELECT * FROM task_attachments WHERE task_id = ?').all(req.params.id);
    const comments = db.prepare(`
      SELECT c.*, u.first_name || ' ' || u.last_name as user_name, u.avatar as user_avatar
      FROM comments c
      LEFT JOIN users u ON c.user_id = u.id
      WHERE c.task_id = ?
      ORDER BY c.created_at ASC
    `).all(req.params.id);
    const activityLog = db.prepare(`
      SELECT al.*, u.first_name || ' ' || u.last_name as user_name
      FROM activity_log al
      LEFT JOIN users u ON al.user_id = u.id
      WHERE al.task_id = ?
      ORDER BY al.created_at DESC
    `).all(req.params.id);

    res.json({
      ...task,
      tags: tags.map(t => t.tag),
      attachments,
      comments,
      activity_log: activityLog
    });
  } catch (error) {
    console.error('Get task error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const { title, description, project_id, status, priority, assignee_id, deadline, tags } = req.body;

    const changes = [];

    if (title !== undefined && title !== task.title) {
      changes.push(`title from "${task.title}" to "${title}"`);
    }
    if (status && status !== task.status) {
      changes.push(`status from "${task.status}" to "${status}"`);
    }
    if (priority && priority !== task.priority) {
      changes.push(`priority from "${task.priority}" to "${priority}"`);
    }
    if (assignee_id !== undefined && assignee_id !== task.assignee_id) {
      const newAssignee = db.prepare('SELECT first_name, last_name FROM users WHERE id = ?').get(assignee_id);
      if (newAssignee) {
        changes.push(`assignee to "${newAssignee.first_name} ${newAssignee.last_name}"`);
      }
    }
    if (deadline !== undefined && deadline !== task.deadline) {
      changes.push(`deadline to "${deadline || 'none'}"`);
    }
    if (project_id !== undefined && project_id !== task.project_id) {
      const newProject = db.prepare('SELECT name FROM projects WHERE id = ?').get(project_id);
      if (newProject) {
        changes.push(`project to "${newProject.name}"`);
      }
    }

    db.prepare(`
      UPDATE tasks SET 
        title = COALESCE(?, title),
        description = ?,
        project_id = ?,
        status = COALESCE(?, status),
        priority = COALESCE(?, priority),
        assignee_id = ?,
        deadline = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      title || null,
      description !== undefined ? description : task.description,
      project_id !== undefined ? project_id : task.project_id,
      status || null,
      priority || null,
      assignee_id !== undefined ? assignee_id : task.assignee_id,
      deadline !== undefined ? deadline : task.deadline,
      req.params.id
    );

    if (tags !== undefined) {
      db.prepare('DELETE FROM task_tags WHERE task_id = ?').run(req.params.id);
      if (tags && tags.length > 0) {
        const insertTag = db.prepare('INSERT INTO task_tags (task_id, tag) VALUES (?, ?)');
        for (const tag of tags) {
          insertTag.run(req.params.id, tag);
        }
      }
    }

    if (changes.length > 0) {
      db.prepare(`
        INSERT INTO activity_log (task_id, user_id, action, details)
        VALUES (?, ?, 'updated', ?)
      `).run(req.params.id, req.user.id, `Updated: ${changes.join(', ')}`);
    }

    if (assignee_id !== undefined && assignee_id !== task.assignee_id && assignee_id !== req.user.id) {
      db.prepare(`
        INSERT INTO notifications (user_id, type, title, message, task_id)
        VALUES (?, 'task_assigned', 'Task reassigned', ?, ?)
      `).run(assignee_id, `You have been assigned to task "${task.title}"`, req.params.id);
    }

    if (status && status !== task.status && task.assignee_id && task.assignee_id !== req.user.id) {
      db.prepare(`
        INSERT INTO notifications (user_id, type, title, message, task_id)
        VALUES (?, 'status_changed', 'Task status updated', ?, ?)
      `).run(task.assignee_id, `Task "${task.title}" status changed to "${status}"`, req.params.id);
    }

    if (deadline !== undefined && deadline !== task.deadline && task.assignee_id && task.assignee_id !== req.user.id) {
      db.prepare(`
        INSERT INTO notifications (user_id, type, title, message, task_id)
        VALUES (?, 'deadline_changed', 'Task deadline updated', ?, ?)
      `).run(task.assignee_id, `Task "${task.title}" deadline updated to "${deadline || 'none'}"`, req.params.id);
    }

    const updatedTask = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);

    res.json(updatedTask);
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    if (task.reporter_id !== req.user.id && req.user.role !== 'admin') {
      if (task.project_id) {
        const isManager = db.prepare(`
          SELECT 1 FROM projects WHERE id = ? AND manager_id = ?
        `).get(task.project_id, req.user.id);

        if (!isManager) {
          return res.status(403).json({ error: 'Only reporter, admin, or project manager can delete tasks' });
        }
      } else {
        return res.status(403).json({ error: 'Only reporter or admin can delete tasks' });
      }
    }

    db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);

    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
