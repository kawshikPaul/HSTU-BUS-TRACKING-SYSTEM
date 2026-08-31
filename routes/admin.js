const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { isAuthenticated, hasRole } = require('../middleware/authMiddleware');

// এই পুরো ফাইলের সব route এর জন্য চেক হবে — ইউজার লগইন করা আছে কিনা এবং role admin কিনা
router.use(isAuthenticated, hasRole('admin'));

// ==================== BUS ====================
router.get('/buses', adminController.getAllBuses);
router.post('/buses', adminController.addBus);
router.put('/buses/:id', adminController.updateBus);
router.delete('/buses/:id', adminController.deleteBus);

// ==================== DRIVER ====================
router.get('/drivers', adminController.getAllDrivers);
router.post('/drivers', adminController.addDriver);
router.delete('/drivers/:id', adminController.deleteDriver);

// ==================== ROUTE ====================
router.get('/routes', adminController.getAllRoutes);
router.post('/routes', adminController.addRoute);
router.delete('/routes/:id', adminController.deleteRoute);

// ==================== STOP (Master List) ====================
router.get('/stops', adminController.getAllStops);
router.post('/stops', adminController.addStop);
router.delete('/stops/:id', adminController.deleteStop);

// ==================== ROUTE-STOP ASSIGNMENT ====================
router.get('/route-stops/:routeId', adminController.getStopsByRoute);
router.post('/route-stops', adminController.assignStopToRoute);
router.delete('/route-stops/:id', adminController.removeStopFromRoute);

// ==================== SCHEDULE ====================
router.get('/schedules/:routeId', adminController.getSchedulesByRoute);
router.post('/schedules', adminController.addSchedule);
router.delete('/schedules/:id', adminController.deleteSchedule);

// ==================== DRIVER DUTY ROSTER ====================
router.get('/driver-schedule/:driverId', adminController.getDriverSchedule);
router.post('/driver-schedule', adminController.addDriverSchedule);
router.delete('/driver-schedule/:id', adminController.deleteDriverSchedule);

module.exports = router;