const express = require('express');
const { search } = require('../controllers/youtubeController');

const router = express.Router();

router.get('/search', search);

module.exports = router;