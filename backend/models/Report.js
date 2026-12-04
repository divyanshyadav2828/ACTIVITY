const mongoose = require('mongoose');

const MediaSchema = new mongoose.Schema({
  filename: { type: String, required: true },
  originalName: { type: String, required: true },
  mimetype: { type: String, required: true },
  size: { type: Number, required: true },
  path: { type: String, required: true }
}, { _id: false });

const ReportSchema = new mongoose.Schema({
  activityName: {
    type: String,
    required: [true, 'Activity name is required'],
    trim: true
  },
  dateFrom: {
    type: Date,
    required: [true, 'Start date is required']
  },
  dateTo: {
    type: Date,
    required: [true, 'End date is required']
  },
  teacherIncharge: [{
    id: { type: String, required: true },
    name: { type: String, required: true }
  }],
  totalStudents: {
    type: Number,
    required: true,
    min: [0, 'Total students cannot be negative']
  },
  students: [{
    id: { type: String, required: true },
    name: { type: String, required: true }
  }],
  reportContent: {
    type: String,
    required: false
  },
  docxFile: {
    type: MediaSchema,
    default: null
  },
  media: [MediaSchema],
  createdBy: {
    username: { type: String, required: true },
    fullName: { type: String, required: true }
  },
  status: {
    type: String,
    enum: ['draft', 'submitted', 'published'],
    default: 'draft'
  },
  editingUnlocked: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Report', ReportSchema);
