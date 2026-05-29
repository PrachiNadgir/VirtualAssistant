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

// POST /api/jarvis/interview - save interview transcript
router.post('/interview', async (req, res) => {
  try {
    const { questions, answers, metadata } = req.body || {};
    if (!Array.isArray(questions) || !Array.isArray(answers)) {
      return res.status(400).json({ error: 'questions and answers are required arrays' });
    }

    const { saveInterview } = require('../controllers/interviewController');
    const id = await saveInterview({ questions, answers, metadata });
    res.json({ ok: true, id });
  } catch (err) {
    console.error('Interview save error:', err);
    res.status(500).json({ error: 'failed to save interview' });
  }
});

module.exports = router;
