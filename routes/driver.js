const express = require('express');
const router = express.Router();
const driverController = require('../controllers/driverController');
const { isAuthenticated, hasRole } = require('../middleware/authMiddleware');

// এই পুরো ফাইলের সব route এর জন্য চেক হবে — লগইন করা আছে কিনা এবং role driver কিনা
router.use(isAuthenticated, hasRole('driver'));

router.get('/my-bus', driverController.getMyBus);
router.post('/start-journey', driverController.startJourney);
router.post('/end-journey', driverController.endJourney);
router.get('/my-duties', driverController.getMyDuties);

module.exports = router;