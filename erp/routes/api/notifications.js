const express = require('express');
const router = express.Router();
const { authenticate } = require('../../middleware/auth');
const Notification = require('../../models/Notification');

router.use(authenticate);

/**
 * GET /api/notifications
 * Returns unwatched notifications, per-page nav counts & unread count strictly scoped to req.user
 */
router.get('/', (req, res) => {
  try {
    const data = Notification.getUnwatchedForUser(req.user.id, req.user.role);
    res.json({
      success: true,
      unreadCount: data.unreadCount,
      pageCounts: data.pageCounts,
      notifications: data.notifications
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to load notifications.' });
  }
});

/**
 * POST /api/notifications/mark-page-read
 * Marks unwatched notifications targeted at the opened page as watched
 */
router.post('/mark-page-read', (req, res) => {
  try {
    const pagePath = String((req.body && req.body.path) || req.query.path || '').trim();
    if (!pagePath || !pagePath.startsWith('/')) {
      return res.status(400).json({ success: false, message: 'Valid page path is required.' });
    }
    const result = Notification.markPageWatched(req.user.id, req.user.role, pagePath);
    res.json({
      success: true,
      markedCount: result.markedCount,
      unreadCount: result.unreadCount,
      pageCounts: result.pageCounts,
      notifications: result.notifications
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to mark page notifications read.' });
  }
});

/**
 * POST /api/notifications/read-all
 * Marks all unwatched notifications for req.user as watched
 */
router.post('/read-all', (req, res) => {
  try {
    Notification.markAllWatched(req.user.id, req.user.role);
    res.json({ success: true, unreadCount: 0, pageCounts: {} });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to clear notifications.' });
  }
});

/**
 * POST /api/notifications/:id/read
 * Marks a single notification as watched for req.user
 */
router.post('/:id/read', (req, res) => {
  try {
    const ok = Notification.markWatched(req.params.id, req.user.id, req.user.role);
    if (!ok) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    const { unreadCount, pageCounts } = Notification.getUnwatchedForUser(req.user.id, req.user.role, 1);
    res.json({ success: true, unreadCount, pageCounts });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to mark notification watched.' });
  }
});

module.exports = router;
