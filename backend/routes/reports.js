const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const Report = require('../models/Report');
const { verifyToken, requireTeacher, requireAdmin } = require('../middleware/auth');
const { upload, validateUploads } = require('../middleware/upload');

// Helper to convert form fields parsed as JSON strings back to objects
const parseJSONFields = (req, res, next) => {
  try {
    if (req.body.teacherIncharge && typeof req.body.teacherIncharge === 'string') {
      req.body.teacherIncharge = JSON.parse(req.body.teacherIncharge);
    }
    if (req.body.students && typeof req.body.students === 'string') {
      req.body.students = JSON.parse(req.body.students);
    }
    next();
  } catch (err) {
    return res.status(400).json({ message: 'Invalid JSON format in request parameters' });
  }
};

// @route   POST /api/reports
// @desc    Create a new report
// @access  Private (Teacher and Admin)
router.post(
  '/',
  requireTeacher,
  upload.array('media', 20),
  validateUploads,
  parseJSONFields,
  async (req, res) => {
    try {
      const {
        activityName,
        dateFrom,
        dateTo,
        teacherIncharge,
        totalStudents,
        students,
        reportContent,
        status // 'draft' or 'submitted'
      } = req.body;

      const hasDocx = req.files && req.files.some(file => file.originalname.endsWith('.docx') || file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');

      if (!activityName || !dateFrom || !dateTo || (!reportContent && !hasDocx)) {
        return res.status(400).json({ message: 'Please provide all required fields' });
      }

      // Format media files and detect docx file for DB
      const mediaFiles = [];
      let docxFileMetadata = null;
      if (req.files) {
        req.files.forEach(file => {
          const isDocx = file.originalname.endsWith('.docx') || file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
          const fileMetadata = {
            filename: file.filename,
            originalName: file.originalname,
            mimetype: file.mimetype,
            size: file.size,
            path: `/uploads/${file.filename}` // Web URL path
          };

          if (isDocx) {
            docxFileMetadata = fileMetadata;
          } else {
            mediaFiles.push(fileMetadata);
          }
        });
      }

      // Force status to draft or submitted. Only Admin can set to published directly.
      let targetStatus = 'draft';
      if (status === 'submitted') {
        targetStatus = 'submitted';
      }

      const newReport = new Report({
        activityName,
        dateFrom,
        dateTo,
        teacherIncharge: teacherIncharge || [],
        totalStudents: Number(totalStudents) || 0,
        students: students || [],
        reportContent: reportContent || '',
        docxFile: docxFileMetadata,
        media: mediaFiles,
        createdBy: {
          username: req.user.username,
          fullName: req.user.fullName
        },
        status: targetStatus,
        editingUnlocked: false
      });

      const savedReport = await newReport.save();
      res.status(201).json(savedReport);
    } catch (error) {
      console.error('Create report error:', error);
      res.status(500).json({ message: 'Error creating report', error: error.message });
    }
  }
);

// @route   GET /api/reports
// @desc    Get all reports (Admins view all, Teachers view only their own)
// @access  Private (Teacher and Admin)
router.get('/', requireTeacher, async (req, res) => {
  try {
    let query = {};
    if (req.user.role !== 'admin') {
      query['createdBy.username'] = req.user.username;
    }

    // Sort by updated time descending
    const reports = await Report.find(query).sort({ updatedAt: -1 });
    res.json(reports);
  } catch (error) {
    console.error('Get reports error:', error);
    res.status(500).json({ message: 'Error fetching reports', error: error.message });
  }
});

// @route   GET /api/reports/:id
// @desc    Get report by ID
// @access  Private (Teacher and Admin)
router.get('/:id', requireTeacher, async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    // Teachers can only view their own reports
    if (req.user.role !== 'admin' && report.createdBy.username !== req.user.username) {
      return res.status(403).json({ message: 'Access Denied: You do not own this report' });
    }

    res.json(report);
  } catch (error) {
    console.error('Get report ID error:', error);
    res.status(500).json({ message: 'Error fetching report details', error: error.message });
  }
});

// @route   PUT /api/reports/:id
// @desc    Update a report
// @access  Private (Teacher and Admin)
router.put(
  '/:id',
  requireTeacher,
  upload.array('media', 20),
  validateUploads,
  parseJSONFields,
  async (req, res) => {
    try {
      const report = await Report.findById(req.params.id);
      if (!report) {
        return res.status(404).json({ message: 'Report not found' });
      }

      const isAdmin = req.user.role === 'admin';
      const isOwner = report.createdBy.username === req.user.username;

      if (!isAdmin && !isOwner) {
        return res.status(403).json({ message: 'Access Denied: You cannot edit this report' });
      }

      // Check editing permissions for non-admins
      if (!isAdmin) {
        // Teacher can only edit if report is 'draft' OR admin has unlocked editing
        const isDraft = report.status === 'draft';
        const isUnlocked = report.editingUnlocked === true;
        
        if (!isDraft && !isUnlocked) {
          return res.status(403).json({ 
            message: 'Access Denied: Report is submitted/published and editing is locked. Contact Admin to unlock.' 
          });
        }
      }

      const {
        activityName,
        dateFrom,
        dateTo,
        teacherIncharge,
        totalStudents,
        students,
        reportContent,
        status, // user can submit it
        keepMedia // names of files to keep, passed as JSON string
      } = req.body;

      // Update fields if provided
      if (activityName) report.activityName = activityName;
      if (dateFrom) report.dateFrom = dateFrom;
      if (dateTo) report.dateTo = dateTo;
      if (teacherIncharge) report.teacherIncharge = teacherIncharge;
      if (totalStudents !== undefined) report.totalStudents = Number(totalStudents) || 0;
      if (students) report.students = students;
      if (reportContent) report.reportContent = reportContent;

      // Handle media updates
      let keptMedia = [];
      if (keepMedia) {
        try {
          const keepList = typeof keepMedia === 'string' ? JSON.parse(keepMedia) : keepMedia;
          // Filter current media to only keep files in keepList
          keptMedia = report.media.filter(m => keepList.includes(m.filename));

          // Physical delete for removed files
          const removedFiles = report.media.filter(m => !keepList.includes(m.filename));
          removedFiles.forEach(file => {
            const filepath = path.join(__dirname, '../uploads', file.filename);
            if (fs.existsSync(filepath)) {
              fs.unlinkSync(filepath);
            }
          });
        } catch (err) {
          console.error('Error parsing keepMedia:', err);
        }
      } else {
        // If keepMedia is not specified at all, retain all files
        keptMedia = report.media;
      }

      // Detect new docx and format media files
      const newMedia = [];
      let newDocxFile = null;
      if (req.files) {
        req.files.forEach(file => {
          const isDocx = file.originalname.endsWith('.docx') || file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
          const fileMetadata = {
            filename: file.filename,
            originalName: file.originalname,
            mimetype: file.mimetype,
            size: file.size,
            path: `/uploads/${file.filename}`
          };

          if (isDocx) {
            newDocxFile = fileMetadata;
          } else {
            newMedia.push(fileMetadata);
          }
        });
      }

      if (newDocxFile) {
        // Delete old docx file from disk
        if (report.docxFile && report.docxFile.filename) {
          const oldFilepath = path.join(__dirname, '../uploads', report.docxFile.filename);
          if (fs.existsSync(oldFilepath)) {
            fs.unlinkSync(oldFilepath);
          }
        }
        report.docxFile = newDocxFile;
      } else if (req.body.removeDocx === 'true') {
        // Explicit removal requested
        if (report.docxFile && report.docxFile.filename) {
          const oldFilepath = path.join(__dirname, '../uploads', report.docxFile.filename);
          if (fs.existsSync(oldFilepath)) {
            fs.unlinkSync(oldFilepath);
          }
        }
        report.docxFile = null;
      }

      report.media = [...keptMedia, ...newMedia];

      // Handle status transitions
      if (status) {
        if (isAdmin) {
          // Admin can set any status
          report.status = status;
        } else {
          // Teacher can set to draft or submitted
          if (status === 'submitted' || status === 'draft') {
            report.status = status;
          }
        }
      }

      // If a teacher successfully updates an unlocked report, re-lock it unless they are keeping it in draft
      if (!isAdmin && report.status === 'submitted') {
        report.editingUnlocked = false;
      }

      const updatedReport = await report.save();
      res.json(updatedReport);
    } catch (error) {
      console.error('Update report error:', error);
      res.status(500).json({ message: 'Error updating report', error: error.message });
    }
  }
);

// @route   PATCH /api/reports/:id/toggle-edit
// @desc    Admin unlock/lock teacher editing
// @access  Private (Admin only)
router.patch('/:id/toggle-edit', requireAdmin, async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    report.editingUnlocked = !report.editingUnlocked;
    await report.save();

    res.json({ 
      message: `Report editing successfully ${report.editingUnlocked ? 'unlocked' : 'locked'}`,
      report 
    });
  } catch (error) {
    console.error('Toggle edit error:', error);
    res.status(500).json({ message: 'Error toggling edit lock', error: error.message });
  }
});

// @route   PATCH /api/reports/:id/publish
// @desc    Admin publish report
// @access  Private (Admin only)
router.patch('/:id/publish', requireAdmin, async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    report.status = 'published';
    await report.save();

    res.json({ message: 'Report published successfully', report });
  } catch (error) {
    console.error('Publish report error:', error);
    res.status(500).json({ message: 'Error publishing report', error: error.message });
  }
});

// @route   PATCH /api/reports/:id/unpublish
// @desc    Admin unpublish report (revert to submitted)
// @access  Private (Admin only)
router.patch('/:id/unpublish', requireAdmin, async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    report.status = 'submitted';
    await report.save();

    res.json({ message: 'Report unpublished successfully', report });
  } catch (error) {
    console.error('Unpublish report error:', error);
    res.status(500).json({ message: 'Error unpublishing report', error: error.message });
  }
});

// @route   DELETE /api/reports/:id
// @desc    Admin delete report
// @access  Private (Admin only)
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    // Delete associated upload files
    report.media.forEach(file => {
      const filepath = path.join(__dirname, '../uploads', file.filename);
      if (fs.existsSync(filepath)) {
        fs.unlinkSync(filepath);
      }
    });

    // Delete associated docxFile
    if (report.docxFile && report.docxFile.filename) {
      const docxPath = path.join(__dirname, '../uploads', report.docxFile.filename);
      if (fs.existsSync(docxPath)) {
        fs.unlinkSync(docxPath);
      }
    }

    await Report.findByIdAndDelete(req.params.id);
    res.json({ message: 'Report and associated files deleted successfully' });
  } catch (error) {
    console.error('Delete report error:', error);
    res.status(500).json({ message: 'Error deleting report', error: error.message });
  }
});

module.exports = router;
