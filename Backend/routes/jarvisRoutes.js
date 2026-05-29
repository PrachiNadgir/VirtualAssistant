const express = require('express');
const router = express.Router();
const { runJarvisCommand } = require('../controllers/jarvisController');

// POST /api/jarvis
router.post('/', async (req, res) => {
  const { command } = req.body || {};
  const apiKey = process.env.JARVIS_API_KEY;
  if (apiKey) {
    const provided = req.get('x-jarvis-key') || req.get('authorization');
    if (!provided || provided !== apiKey) {
      return res.status(401).json({ error: 'unauthorized' });
    }
  }
  if (!command) return res.status(400).json({ error: 'command is required' });

  try {
    const output = await runJarvisCommand(command);
    res.json({ output });
  } catch (err) {
    console.error('Jarvis route error:', err);
    res.status(500).json({ error: 'failed to run jarvis' });
  }
});

module.exports = router;
