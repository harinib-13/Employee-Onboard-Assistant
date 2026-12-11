require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const { User, Employee, Checklist, Resource } = require('./models');

async function seed() {
  await connectDB();
  await User.deleteMany({ email: 'admin@example.com' });
  await User.create({
    name: 'Demo Administrator',
    email: 'admin@example.com',
    password: await bcrypt.hash('Onboard123!', 12),
    role: 'admin'
  });

  let employee = await Employee.findOne({ email: 'alex@example.com' });
  if (!employee) employee = await Employee.create({
    name: 'Alex Morgan',
    email: 'alex@example.com',
    department: 'Engineering',
    position: 'Software Engineer'
  });

  if (!(await Checklist.countDocuments())) {
    await Checklist.insertMany([
      { title: 'Complete HR documentation', description: 'Submit joining forms and identity documents.', employeeId: employee._id },
      { title: 'Set up work email', description: 'Activate company email account.', employeeId: employee._id, completed: true },
      { title: 'Attend team introduction', description: 'Meet the immediate team.', employeeId: employee._id }
    ]);
  }

  if (!(await Resource.countDocuments())) {
    await Resource.insertMany([
      { title: 'Employee Handbook', category: 'Policies', description: 'Company policies and employee guidelines.', url: 'https://example.com/employee-handbook' },
      { title: 'IT Setup Guide', category: 'IT', description: 'Instructions for setting up work devices.', url: 'https://example.com/it-setup' }
    ]);
  }

  console.log('Seed complete. Login: admin@example.com / Onboard123!');
  await mongoose.disconnect();
}

seed().catch(async error => {
  console.error(error.message);
  await mongoose.disconnect();
  process.exit(1);
});
