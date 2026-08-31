const db = require('../config/db');

// লগইন করা ড্রাইভারের assigned সব বাসের তথ্য দেখা (একজন driver একাধিক বাসের দায়িত্বে থাকতে পারে)
exports.getMyBus = async (req, res) => {
    const driverId = req.session.user.id;

    try {
        const [buses] = await db.query(`
            SELECT buses.*, routes.route_name 
            FROM buses 
            LEFT JOIN routes ON buses.route_id = routes.id
            WHERE buses.driver_id = ?
        `, [driverId]);

        if (buses.length === 0) {
            return res.json({ success: false, message: 'No bus assigned to you yet' });
        }

        // এই driver এর প্রতিটা বাসের জন্য আলাদা আলাদা ভাবে চলমান (running) trip আছে কিনা চেক করা
        const busIds = buses.map(b => b.id);
        const [activeTrips] = await db.query(
            "SELECT * FROM trips WHERE bus_id IN (?) AND status = 'running'",
            [busIds]
        );

        // প্রতিটা bus object এর সাথে তার নিজের activeTrip (থাকলে) জুড়ে দেওয়া
        const busesWithTrip = buses.map(bus => {
            const activeTrip = activeTrips.find(trip => trip.bus_id === bus.id) || null;
            return { ...bus, activeTrip };
        });

        res.json({
            success: true,
            buses: busesWithTrip
        });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Journey শুরু করা
exports.startJourney = async (req, res) => {
    const driverId = req.session.user.id;
    const { bus_id } = req.body;

    try {
        // এই বাস আসলেই এই driver এর কিনা যাচাই করা (নিরাপত্তার জন্য)
        const [buses] = await db.query(
            'SELECT * FROM buses WHERE id = ? AND driver_id = ?',
            [bus_id, driverId]
        );

        if (buses.length === 0) {
            return res.status(403).json({ success: false, message: 'This bus is not assigned to you' });
        }

        // এই বাসে ইতিমধ্যে চলমান trip আছে কিনা চেক করা
        const [existingTrip] = await db.query(
            "SELECT * FROM trips WHERE bus_id = ? AND status = 'running'",
            [bus_id]
        );

        if (existingTrip.length > 0) {
            return res.status(400).json({ success: false, message: 'A trip is already running' });
        }

        // একজন driver একই সময়ে তার অন্য কোনো বাসে আগে থেকে trip চালু রাখলে নতুন journey শুরু করতে দেওয়া হবে না
        // (একজন driver বাস্তবে একসাথে দুইটা বাস চালাতে পারে না)
        const [otherRunningTrip] = await db.query(`
            SELECT trips.*, buses.bus_name FROM trips
            JOIN buses ON trips.bus_id = buses.id
            WHERE buses.driver_id = ? AND trips.status = 'running'
        `, [driverId]);

        if (otherRunningTrip.length > 0) {
            return res.status(400).json({
                success: false,
                message: `You already have a running journey on ${otherRunningTrip[0].bus_name}. End that first.`
            });
        }

        // নতুন trip তৈরি করা
        const [result] = await db.query(
            "INSERT INTO trips (bus_id, status) VALUES (?, 'running')",
            [bus_id]
        );

        // বাসের status 'active' করা
        await db.query("UPDATE buses SET status = 'active' WHERE id = ?", [bus_id]);

        res.json({ success: true, message: 'Journey started', tripId: result.insertId });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Journey শেষ করা
exports.endJourney = async (req, res) => {
    const driverId = req.session.user.id;
    const { bus_id } = req.body;

    try {
        // যাচাই করা এই বাস driver এর কিনা
        const [buses] = await db.query(
            'SELECT * FROM buses WHERE id = ? AND driver_id = ?',
            [bus_id, driverId]
        );

        if (buses.length === 0) {
            return res.status(403).json({ success: false, message: 'This bus is not assigned to you' });
        }

        // চলমান trip শেষ করা
        await db.query(
            "UPDATE trips SET status = 'completed', end_time = NOW() WHERE bus_id = ? AND status = 'running'",
            [bus_id]
        );

        // বাসের status 'inactive' করা
        await db.query("UPDATE buses SET status = 'inactive' WHERE id = ?", [bus_id]);

        res.json({ success: true, message: 'Journey ended' });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// লগইন করা Driver এর নিজের Duty Roster দেখা
exports.getMyDuties = async (req, res) => {
    const driverId = req.session.user.id;

    try {
        const [duties] = await db.query(`
            SELECT driver_schedules.*, routes.route_name
            FROM driver_schedules
            JOIN routes ON driver_schedules.route_id = routes.id
            WHERE driver_schedules.driver_id = ?
            ORDER BY driver_schedules.start_time ASC
        `, [driverId]);

        res.json({ success: true, duties });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};