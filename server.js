const express = require('express');
const path = require('path');
const session = require('express-session');
require('dotenv').config();

const db = require('./config/db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 2 }
}));

app.use(express.static(path.join(__dirname, 'public')));

const authRoutes = require('./routes/auth');
app.use('/api/auth', authRoutes);

const adminRoutes = require('./routes/admin');
app.use('/api/admin', adminRoutes);

const driverRoutes = require('./routes/driver');
app.use('/api/driver', driverRoutes);

const locationRoutes = require('./routes/location');
app.use('/api/location', locationRoutes);

const studentRoutes = require('./routes/student');
app.use('/api/student', studentRoutes);

// Google Maps API Key frontend কে পাঠানো
app.get('/api/config/maps-key', (req, res) => {
    res.json({ apiKey: process.env.GOOGLE_MAPS_API_KEY });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});