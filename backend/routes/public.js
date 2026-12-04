const express = require('express');
const router = express.Router();
const Report = require('../models/Report');

// @route   GET /api/public/reports
// @desc    Get all published activity reports
// @access  Public
router.get('/reports', async (req, res) => {
  try {
    const publishedReports = await Report.find({ status: 'published' }).sort({ dateFrom: -1 });
    res.json(publishedReports);
  } catch (error) {
    console.error('Fetch public reports error:', error);
    res.status(500).json({ message: 'Error loading activity reports', error: error.message });
  }
});

// @route   GET /api/public/reports/:id
// @desc    Get a single published report details
// @access  Public
router.get('/reports/:id', async (req, res) => {
  try {
    const report = await Report.findOne({ _id: req.params.id, status: 'published' });
    if (!report) {
      return res.status(404).json({ message: 'Published report not found' });
    }
    res.json(report);
  } catch (error) {
    console.error('Fetch public report details error:', error);
    res.status(500).json({ message: 'Error loading report details', error: error.message });
  }
});

module.exports = router;
