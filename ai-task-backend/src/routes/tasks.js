const express   = require('express');
const { body, validationResult } = require('express-validator');
const auth      = require('../middleware/auth');
const Task      = require('../models/Task');
const taskQueue = require('../queue/taskQueue');

const router = express.Router();



router.use(auth);

// POST /api/tasks — create task and push to queue
router.post('/', [
  body('title').notEmpty().withMessage('Title is required'),
  body('inputText').notEmpty().withMessage('Input text is required'),
  body('operation')
    .isIn(['uppercase', 'lowercase', 'reverse', 'word_count'])
    .withMessage('Invalid operation'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: errors.array()[0].msg });
  }

  try {
    const { title, inputText, operation } = req.body;

    // 1. Save task to MongoDB with status 'pending'
    const task = await Task.create({
      user: req.user._id,
      title,
      inputText,
      operation,
      status: 'pending',
      logs: ['[INFO] Task created, waiting for worker...'],
    });

    // 2. Push job to Redis queue
    await taskQueue.add('process-task', {
      taskId:    task._id.toString(),
      inputText: task.inputText,
      operation: task.operation,
    });

    res.status(201).json(task);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to create task' });
  }
});

// GET /api/tasks — get all tasks for logged-in user
router.get('/', async (req, res) => {
  try {
    const tasks = await Task.find({ user: req.user._id })
      .sort({ createdAt: -1 })   // newest first
      .limit(50);
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch tasks' });
  }
});

// GET /api/tasks/:id — get single task with logs
router.get('/:id', async (req, res) => {
  try {
    const task = await Task.findOne({
      _id:  req.params.id,
      user: req.user._id,        // ensure user owns this task
    });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    res.json(task);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch task' });
  }
});

module.exports = router;