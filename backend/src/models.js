const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['admin', 'hr', 'employee'], default: 'hr' }
}, { timestamps: true });

const employeeSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  department: { type: String, default: 'General' },
  position: { type: String, default: 'New employee' },
  startDate: { type: Date, default: Date.now },
  status: { type: String, enum: ['Active', 'Pending'], default: 'Active' }
}, { timestamps: true });

const checklistSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  completed: { type: Boolean, default: false },
  dueDate: { type: Date }
}, { timestamps: true });

const resourceSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  category: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  url: { type: String, required: true, trim: true }
}, { timestamps: true });

module.exports = {
  User: mongoose.models.User || mongoose.model('User', userSchema),
  Employee: mongoose.models.Employee || mongoose.model('Employee', employeeSchema),
  Checklist: mongoose.models.Checklist || mongoose.model('Checklist', checklistSchema),
  Resource: mongoose.models.Resource || mongoose.model('Resource', resourceSchema)
};
