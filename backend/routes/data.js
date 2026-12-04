const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const { requireTeacher } = require('../middleware/auth');

let cachedTeachers = [];
let cachedStudents = [];

// Helper to load teachers CSV
const loadTeachers = () => {
  return new Promise((resolve) => {
    const teachersList = [];
    const csvPath = path.join(__dirname, '../data/teachers.csv');

    if (!fs.existsSync(csvPath)) {
      console.warn(`teachers.csv not found at ${csvPath}`);
      return resolve([]);
    }

    fs.createReadStream(csvPath)
      .pipe(csv())
      .on('data', (row) => {
        // row is { id, username }
        if (row.id && row.username) {
          teachersList.push({
            id: row.id.trim(),
            username: row.id.split('@')[0].trim(), // standard name prefix
            fullName: row.username.trim()
          });
        }
      })
      .on('end', () => {
        cachedTeachers = teachersList;
        console.log(`Loaded ${cachedTeachers.length} teachers from CSV.`);
        resolve(cachedTeachers);
      })
      .on('error', (err) => {
        console.error('Error reading teachers.csv:', err);
        resolve([]);
      });
  });
};

// Helper to load students CSV
const loadStudents = () => {
  return new Promise((resolve) => {
    const studentsList = [];
    const csvPath = path.join(__dirname, '../data/students.csv');

    if (!fs.existsSync(csvPath)) {
      console.warn(`students.csv not found at ${csvPath}`);
      return resolve([]);
    }

    fs.createReadStream(csvPath)
      .pipe(csv())
      .on('data', (row) => {
        if (row.id && row.username) {
          studentsList.push({
            id: row.id.trim(),
            fullName: row.username.trim()
          });
        }
      })
      .on('end', () => {
        cachedStudents = studentsList;
        console.log(`Loaded ${cachedStudents.length} students from CSV.`);
        resolve(cachedStudents);
      })
      .on('error', (err) => {
        console.error('Error reading students.csv:', err);
        resolve([]);
      });
  });
};

// Pre-load on startup
loadTeachers();
loadStudents();

// @route   GET /api/data/teachers
// @desc    Get lists of teachers parsed from CSV
// @access  Private (Teacher and Admin)
router.get('/teachers', requireTeacher, async (req, res) => {
  try {
    if (cachedTeachers.length === 0) {
      await loadTeachers();
    }
    res.json(cachedTeachers);
  } catch (error) {
    res.status(500).json({ message: 'Error loading teachers data', error: error.message });
  }
});

// @route   GET /api/data/students
// @desc    Get lists of students parsed from CSV
// @access  Private (Teacher and Admin)
router.get('/students', requireTeacher, async (req, res) => {
  try {
    if (cachedStudents.length === 0) {
      await loadStudents();
    }
    res.json(cachedStudents);
  } catch (error) {
    res.status(500).json({ message: 'Error loading students data', error: error.message });
  }
});

module.exports = router;
