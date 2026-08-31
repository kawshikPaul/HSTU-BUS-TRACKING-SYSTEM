const express = require('express');
const router = express.Router();
const studentController = require('../controllers/studentController');
const { isAuthenticated, hasRole } = require('../middleware/authMiddleware');

router.use(isAuthenticated, hasRole('student'));

router.get('/active-buses', studentController.getActiveBuses);
router.get('/bus-stops/:busId', studentController.getBusStops);
router.get('/schedules', studentController.getAllSchedules);

module.exports = router;