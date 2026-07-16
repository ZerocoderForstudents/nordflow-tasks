const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const { getDb } = require('../db');

const router = express.Router();

router.get('/tasks/:taskId/comments', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.taskId);

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const comments = db.prepare(`
      SELECT c.*, 
        u.first_name || ' ' || u.last_name as user_name,
        u.avatar as user_avatar,
        u.position as user_position
      FROM comments c
      LEFT JOIN users u ON c.user_id = u.id
      WHERE c.task_id = ?
      ORDER BY c.created_at ASC
    `).all(req.params.taskId);

    res.json(comments);
  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/tasks/:taskId/comments', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.taskId);

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Comment content is required' });
    }

    const result = db.prepare(`
      INSERT INTO comments (task_id, user_id, content)
      VALUES (?, ?, ?)
    `).run(req.params.taskId, req.user.id, content.trim());

    const comment = db.prepare(`
      SELECT c.*, 
        u.first_name || ' ' || u.last_name as user_name,
        u.avatar as user_avatar
      FROM comments c
      LEFT JOIN users u ON c.user_id = u.id
      WHERE c.id = ?
    `).get(result.lastInsertRowid);

    db.prepare(`
      INSERT INTO activity_log (task_id, user_id, action, details)
      VALUES (?, ?, 'commented', 'Added a comment')
    `).run(req.params.taskId, req.user.id);

    if (task.assignee_id && task.assignee_id !== req.user.id) {
      db.prepare(`
        INSERT INTO notifications (user_id, type, title, message, task_id)
        VALUES (?, 'new_comment', 'New comment on task', ?, ?)
      `).run(
        task.assignee_id,
        `${req.user.first_name} ${req.user.last_name} commented on task "${task.title}"`,
        req.params.taskId
      );
    }

    res.status(201).json(comment);
  } catch (error) {
    console.error('Create comment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/comments/:id', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const comment = db.prepare('SELECT * FROM comments WHERE id = ?').get(req.params.id);

    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    if (comment.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Only comment owner can edit comments' });
    }

    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Comment content is required' });
    }

    db.prepare(`
      UPDATE comments SET content = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `).run(content.trim(), req.params.id);

    const updatedComment = db.prepare(`
      SELECT c.*, 
        u.first_name || ' ' || u.last_name as user_name,
        u.avatar as user_avatar
      FROM comments c
      LEFT JOIN users u ON c.user_id = u.id
      WHERE c.id = ?
    `).get(req.params.id);

    res.json(updatedComment);
  } catch (error) {
    console.error('Update comment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/comments/:id', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const comment = db.prepare('SELECT * FROM comments WHERE id = ?').get(req.params.id);

    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    if (comment.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only comment owner or admin can delete comments' });
    }

    db.prepare('DELETE FROM comments WHERE id = ?').run(req.params.id);

    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
