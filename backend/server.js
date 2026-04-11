const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const path = require('path');
const errorHandler = require('./middleware/errorHandler');
const prescriptionRoutes = require('./routes/prescription');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(session({
  secret: 'telemedicine_secret_key',
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false } // set to true in production with HTTPS
}));

// Serve frontend static files
app.use(express.static(path.join(__dirname, '../frontend')));

// API routes
app.use('/api/prescription', prescriptionRoutes);

// Centralized error handler (must be last middleware)
app.use(errorHandler);

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/hospitaldb')
  .then(() => {
    console.log('MongoDB connected');
    app.listen(4000, () => console.log('Server running on http://localhost:4000'));
  })
  .catch(err => console.error('MongoDB connection error:', err));