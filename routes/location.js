const express = require('express');
const router = express.Router();
const locationController = require('../controllers/locationController');
const { isAuthenticated } = require('../middleware/authMiddleware');

// Driver location পাঠাবে (শুধু লগইন করা থাকলেই যথেষ্ট, role আলাদা করে চেক করার দরকার নেই)
router.post('/update', isAuthenticated, locationController.updateLocation);

// Student/যেকোনো লগইন করা ইউজার location দেখতে পারবে
router.get('/:busId', isAuthenticated, locationController.getLocation);

// Nearest stop বের করা
router.get('/nearest-stop/:busId', isAuthenticated, locationController.getNearestStop);

// Speed ও ETA বের করা
router.get('/eta/:busId', isAuthenticated, locationController.getETA);

module.exports = router;