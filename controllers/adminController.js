const db = require('../config/db');

// শুধুমাত্র @gmail.com Email accept করা (নতুন Driver তৈরির জন্য)
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@gmail\.com$/;
    return emailRegex.test(email);
}

// ==================== BUS ====================

exports.getAllBuses = async (req, res) => {
    try {
        const [buses] = await db.query(`
            SELECT buses.*, users.name AS driver_name, routes.route_name 
            FROM buses 
            LEFT JOIN users ON buses.driver_id = users.id 
            LEFT JOIN routes ON buses.route_id = routes.id
        `);
        res.json({ success: true, buses });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.addBus = async (req, res) => {
    const { bus_name, driver_id, route_id } = req.body;

    if (!bus_name) {
        return res.status(400).json({ success: false, message: 'Please provide bus name' });
    }

    try {
        const [existing] = await db.query('SELECT id FROM buses WHERE bus_name = ?', [bus_name]);

        if (existing.length > 0) {
            return res.status(400).json({ success: false, message: 'A bus with this name already exists' });
        }

        await db.query(
            'INSERT INTO buses (bus_name, driver_id, route_id) VALUES (?, ?, ?)',
            [bus_name, driver_id || null, route_id || null]
        );
        res.json({ success: true, message: 'Bus added successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.updateBus = async (req, res) => {
    const { id } = req.params;
    const { bus_name, driver_id, route_id } = req.body;

    try {
        const [existing] = await db.query(
            'SELECT id FROM buses WHERE bus_name = ? AND id != ?',
            [bus_name, id]
        );

        if (existing.length > 0) {
            return res.status(400).json({ success: false, message: 'A bus with this name already exists' });
        }

        await db.query(
            'UPDATE buses SET bus_name = ?, driver_id = ?, route_id = ? WHERE id = ?',
            [bus_name, driver_id || null, route_id || null, id]
        );
        res.json({ success: true, message: 'Bus updated successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.deleteBus = async (req, res) => {
    const { id } = req.params;

    try {
        await db.query('DELETE FROM buses WHERE id = ?', [id]);
        res.json({ success: true, message: 'Bus deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// ==================== DRIVER ====================

exports.getAllDrivers = async (req, res) => {
    try {
        const [drivers] = await db.query("SELECT id, name, email FROM users WHERE role = 'driver'");
        res.json({ success: true, drivers });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.addDriver = async (req, res) => {
    const bcrypt = require('bcrypt');
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ success: false, message: 'Please provide all details' });
    }

    if (!isValidEmail(email)) {
        return res.status(400).json({ success: false, message: 'Please enter a valid email address' });
    }

    try {
        const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);

        if (existing.length > 0) {
            return res.status(400).json({ success: false, message: 'This email is already registered' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        await db.query(
            "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, 'driver')",
            [name, email, hashedPassword]
        );
        res.json({ success: true, message: 'Driver added successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.deleteDriver = async (req, res) => {
    const { id } = req.params;

    try {
        await db.query('DELETE FROM users WHERE id = ? AND role = "driver"', [id]);
        res.json({ success: true, message: 'Driver deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// ==================== ROUTE ====================

exports.getAllRoutes = async (req, res) => {
    try {
        const [routes] = await db.query('SELECT * FROM routes');
        res.json({ success: true, routes });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.addRoute = async (req, res) => {
    const { route_name } = req.body;

    if (!route_name) {
        return res.status(400).json({ success: false, message: 'Please provide route name' });
    }

    try {
        const [existing] = await db.query('SELECT id FROM routes WHERE route_name = ?', [route_name]);

        if (existing.length > 0) {
            return res.status(400).json({ success: false, message: 'A route with this name already exists' });
        }

        const [result] = await db.query('INSERT INTO routes (route_name) VALUES (?)', [route_name]);
        res.json({ success: true, message: 'Route added successfully', routeId: result.insertId });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.deleteRoute = async (req, res) => {
    const { id } = req.params;

    try {
        await db.query('DELETE FROM routes WHERE id = ?', [id]);
        res.json({ success: true, message: 'Route deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// ==================== STOP (Master List — সব Route এর জন্য শেয়ার করা) ====================

exports.getAllStops = async (req, res) => {
    try {
        const [stops] = await db.query('SELECT * FROM stops ORDER BY stop_name ASC');
        res.json({ success: true, stops });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.addStop = async (req, res) => {
    const { stop_name, latitude, longitude } = req.body;

    if (!stop_name || !latitude || !longitude) {
        return res.status(400).json({ success: false, message: 'Please provide all details' });
    }

    try {
        await db.query(
            'INSERT INTO stops (stop_name, latitude, longitude) VALUES (?, ?, ?)',
            [stop_name, latitude, longitude]
        );
        res.json({ success: true, message: 'Stop added successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.deleteStop = async (req, res) => {
    const { id } = req.params;

    try {
        await db.query('DELETE FROM stops WHERE id = ?', [id]);
        res.json({ success: true, message: 'Stop deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// ==================== ROUTE-STOP ASSIGNMENT ====================

exports.getStopsByRoute = async (req, res) => {
    const { routeId } = req.params;

    try {
        const [stops] = await db.query(`
            SELECT route_stops.id AS route_stop_id, route_stops.stop_order, stops.id AS stop_id, stops.stop_name, stops.latitude, stops.longitude
            FROM route_stops
            JOIN stops ON route_stops.stop_id = stops.id
            WHERE route_stops.route_id = ?
            ORDER BY route_stops.stop_order ASC
        `, [routeId]);

        res.json({ success: true, stops });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.assignStopToRoute = async (req, res) => {
    const { route_id, stop_id, stop_order } = req.body;

    if (!route_id || !stop_id || !stop_order) {
        return res.status(400).json({ success: false, message: 'Please select route, stop and order' });
    }

    try {
        await db.query(
            'INSERT INTO route_stops (route_id, stop_id, stop_order) VALUES (?, ?, ?)',
            [route_id, stop_id, stop_order]
        );
        res.json({ success: true, message: 'Stop assigned to route successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.removeStopFromRoute = async (req, res) => {
    const { id } = req.params;

    try {
        await db.query('DELETE FROM route_stops WHERE id = ?', [id]);
        res.json({ success: true, message: 'Stop removed from route successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// ==================== SCHEDULE ====================

exports.getSchedulesByRoute = async (req, res) => {
    const { routeId } = req.params;

    try {
        const [schedules] = await db.query(
            'SELECT * FROM schedules WHERE route_id = ? ORDER BY departure_time ASC',
            [routeId]
        );
        res.json({ success: true, schedules });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.addSchedule = async (req, res) => {
    const { route_id, departure_time } = req.body;

    if (!route_id || !departure_time) {
        return res.status(400).json({ success: false, message: 'Please select route and time' });
    }

    try {
        const [busesOnThisRoute] = await db.query(
            'SELECT driver_id FROM buses WHERE route_id = ? AND driver_id IS NOT NULL',
            [route_id]
        );

        if (busesOnThisRoute.length > 0) {
            const driverIds = busesOnThisRoute.map(b => b.driver_id);

            const [otherRoutes] = await db.query(
                `SELECT DISTINCT route_id FROM buses 
                 WHERE driver_id IN (?) AND route_id IS NOT NULL AND route_id != ?`,
                [driverIds, route_id]
            );

            if (otherRoutes.length > 0) {
                const otherRouteIds = otherRoutes.map(r => r.route_id);

                const [conflict] = await db.query(
                    `SELECT schedules.*, routes.route_name 
                     FROM schedules 
                     JOIN routes ON schedules.route_id = routes.id
                     WHERE schedules.route_id IN (?) AND schedules.departure_time = ?`,
                    [otherRouteIds, departure_time]
                );

                if (conflict.length > 0) {
                    return res.status(400).json({
                        success: false,
                        message: `Conflict: This driver already has a schedule on "${conflict[0].route_name}" at ${departure_time}`
                    });
                }
            }
        }

        await db.query(
            'INSERT INTO schedules (route_id, departure_time) VALUES (?, ?)',
            [route_id, departure_time]
        );
        res.json({ success: true, message: 'Schedule added successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.deleteSchedule = async (req, res) => {
    const { id } = req.params;

    try {
        await db.query('DELETE FROM schedules WHERE id = ?', [id]);
        res.json({ success: true, message: 'Schedule deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// ==================== DRIVER DUTY ROSTER (route + time-range per driver) ====================

// একজন নির্দিষ্ট Driver এর সব Duty দেখা
exports.getDriverSchedule = async (req, res) => {
    const { driverId } = req.params;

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

// নতুন Duty যোগ করা — একই Driver এর সময় Overlap হচ্ছে কিনা যাচাই সহ
exports.addDriverSchedule = async (req, res) => {
    const { driver_id, route_id, start_time, end_time } = req.body;

    if (!driver_id || !route_id || !start_time || !end_time) {
        return res.status(400).json({ success: false, message: 'Please provide driver, route, start and end time' });
    }

    if (start_time >= end_time) {
        return res.status(400).json({ success: false, message: 'Start time must be before end time' });
    }

    try {
        // এই Driver এর আগে থেকে থাকা সব Duty আনা, তারপর Overlap চেক করা
        // Overlap হয় যখন: new_start < existing_end AND new_end > existing_start
        const [overlaps] = await db.query(
            `SELECT driver_schedules.*, routes.route_name
             FROM driver_schedules
             JOIN routes ON driver_schedules.route_id = routes.id
             WHERE driver_schedules.driver_id = ?
               AND ? < driver_schedules.end_time
               AND ? > driver_schedules.start_time`,
            [driver_id, start_time, end_time]
        );

        if (overlaps.length > 0) {
            return res.status(400).json({
                success: false,
                message: `Conflict: This driver already has a duty on "${overlaps[0].route_name}" from ${overlaps[0].start_time} to ${overlaps[0].end_time}`
            });
        }

        await db.query(
            'INSERT INTO driver_schedules (driver_id, route_id, start_time, end_time) VALUES (?, ?, ?, ?)',
            [driver_id, route_id, start_time, end_time]
        );
        res.json({ success: true, message: 'Duty added successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Duty ডিলিট করা
exports.deleteDriverSchedule = async (req, res) => {
    const { id } = req.params;

    try {
        await db.query('DELETE FROM driver_schedules WHERE id = ?', [id]);
        res.json({ success: true, message: 'Duty deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};