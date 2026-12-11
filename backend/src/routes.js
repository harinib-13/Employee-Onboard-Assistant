const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const auth = require('./middleware/auth');
const { User, Employee, Checklist, Resource } = require('./models');
const { askHandbook } = require('./services/rag');

const router = express.Router();

router.post('/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password || password.length < 8) {
      return res.status(400).json({ message: 'Name, valid email and password (at least 8 characters) are required.' });
    }
    const normalizedEmail = email.toLowerCase().trim();
    if (await User.findOne({ email: normalizedEmail })) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: await bcrypt.hash(password, 12)
    });
    const token = jwt.sign({ id: user._id, name: user.name, role: user.role }, process.env.JWT_SECRET, { expiresIn: '8h' });
    res.status(201).json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    res.status(500).json({ message: 'Could not create account.' });
  }
});

router.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required.' });
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Incorrect email or password.' });
    }
    const token = jwt.sign({ id: user._id, name: user.name, role: user.role }, process.env.JWT_SECRET, { expiresIn: '8h' });
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch {
    res.status(500).json({ message: 'Login failed.' });
  }
});

router.use(auth);

router.get('/dashboard', async (req, res) => {
  try {
    const [employees, totalTasks, completedTasks, pendingTasks, recentTasks] = await Promise.all([
      Employee.countDocuments(),
      Checklist.countDocuments(),
      Checklist.countDocuments({ completed: true }),
      Checklist.countDocuments({ completed: false }),
      Checklist.find().populate('employeeId', 'name').sort({ updatedAt: -1 }).limit(5)
    ]);
    res.json({
      employees,
      totalTasks,
      completedTasks,
      pendingTasks,
      progress: totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0,
      recentTasks
    });
  } catch {
    res.status(500).json({ message: 'Could not load dashboard.' });
  }
});

router.get('/employees', async (req, res) => {
  const employees = await Employee.find().sort({ createdAt: -1 });
  res.json(employees);
});

router.post('/employees', async (req, res) => {
  try {
    const { name, email, department, position, startDate } = req.body || {};
    if (!name || !email) return res.status(400).json({ message: 'Employee name and email are required.' });
    const employee = await Employee.create({ name, email, department, position, startDate });
    res.status(201).json(employee);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Could not add employee.' });
  }
});

router.get('/checklists', async (req, res) => {
  const items = await Checklist.find().populate('employeeId', 'name email').sort({ createdAt: -1 });
  res.json(items);
});

router.post('/checklists', async (req, res) => {
  try {
    const { title, description, employeeId, dueDate } = req.body || {};
    if (!title || !mongoose.isValidObjectId(employeeId)) {
      return res.status(400).json({ message: 'Task title and a valid employee are required.' });
    }
    const employee = await Employee.findById(employeeId);
    if (!employee) return res.status(400).json({ message: 'Selected employee was not found.' });
    const item = await Checklist.create({ title, description, employeeId, dueDate });
    await item.populate('employeeId', 'name email');
    res.status(201).json(item);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Could not create task.' });
  }
});

router.patch('/checklists/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid task ID.' });
    const allowed = ['title', 'description', 'employeeId', 'dueDate', 'completed'];
    const update = {};
    for (const key of allowed) if (req.body && req.body[key] !== undefined) update[key] = req.body[key];
    const item = await Checklist.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true }).populate('employeeId', 'name email');
    if (!item) return res.status(404).json({ message: 'Task not found.' });
    res.json(item);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Could not update task.' });
  }
});

router.delete('/checklists/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid task ID.' });
  const item = await Checklist.findByIdAndDelete(req.params.id);
  if (!item) return res.status(404).json({ message: 'Task not found.' });
  res.json({ message: 'Task deleted.' });
});

router.get('/resources', async (req, res) => {
  const filter = {};
  if (req.query.category) filter.category = req.query.category;
  if (req.query.search) filter.title = { $regex: req.query.search, $options: 'i' };
  const resources = await Resource.find(filter).sort({ createdAt: -1 });
  res.json(resources);
});

router.post('/resources', async (req, res) => {
  try {
    const { title, category, description, url } = req.body || {};
    if (!title || !category || !url) return res.status(400).json({ message: 'Title, category and URL are required.' });
    if (!/^https?:\/\//i.test(url)) return res.status(400).json({ message: 'Resource URL must start with http:// or https://.' });
    const resource = await Resource.create({ title, category, description, url });
    res.status(201).json(resource);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Could not add resource.' });
  }
});

router.put('/resources/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid resource ID.' });
    const allowed = ['title', 'category', 'description', 'url'];
    const update = {};
    for (const key of allowed) if (req.body && req.body[key] !== undefined) update[key] = req.body[key];
    if (update.url && !/^https?:\/\//i.test(update.url)) return res.status(400).json({ message: 'Resource URL must start with http:// or https://.' });
    const resource = await Resource.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    if (!resource) return res.status(404).json({ message: 'Resource not found.' });
    res.json(resource);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Could not update resource.' });
  }
});

router.delete('/resources/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid resource ID.' });
  const resource = await Resource.findByIdAndDelete(req.params.id);
  if (!resource) return res.status(404).json({ message: 'Resource not found.' });
  res.json({ message: 'Resource deleted.' });
});

router.post('/ai/ask', async (req, res) => {
  const question = (req.body && req.body.question || '').trim();
  if (!question) return res.status(400).json({ message: 'Please enter a question.' });
  try {
    const result = await askHandbook(question);
    res.json(result);
  } catch (error) {
    res.status(503).json({ message: error.message || 'AI handbook is temporarily unavailable.' });
  }
});

module.exports = router;
