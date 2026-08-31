const db = require('../config/db');

// চলমান (active) সব বাসের লিস্ট দেখা
exports.getActiveBuses = async (req, res) => {
    try {
        const [buses] = await db.query(`
            SELECT buses.id, buses.bus_name, buses.status, routes.route_name
            FROM buses
            LEFT JOIN routes ON buses.route_id = routes.id
            WHERE buses.status = 'active'
        `);

        res.json({ success: true, buses });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// একটা নির্দিষ্ট বাসের সব স্টপ দেখা (ম্যাপে দেখানোর জন্য) — এখন Master List + route_stops থেকে
exports.getBusStops = async (req, res) => {
    const { busId } = req.params;

    try {
        // বাসের route_id বের করা
        const [buses] = await db.query('SELECT route_id, bus_name FROM buses WHERE id = ?', [busId]);

        if (buses.length === 0 || !buses[0].route_id) {
            return res.json({ success: false, message: 'No route assigned to this bus' });
        }

        const [stops] = await db.query(`
            SELECT stops.id, stops.stop_name, stops.latitude, stops.longitude, route_stops.stop_order
            FROM route_stops
            JOIN stops ON route_stops.stop_id = stops.id
            WHERE route_stops.route_id = ?
            ORDER BY route_stops.stop_order ASC
        `, [buses[0].route_id]);

        res.json({ success: true, stops, busName: buses[0].bus_name });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// সব Route এর জন্য "পরবর্তী বাস কখন" এবং আজকের সম্পূর্ণ সময়সূচী দেখা
// (এখানে দুই ধরনের সময় একসাথে মেশানো হয়: ১) admin এর ম্যানুয়ালি বসানো schedule,
//  ২) driver duty roster এ assign করা trip এর start_time — যেটা automatic ভাবে schedule হিসেবে দেখানো হয়)
exports.getAllSchedules = async (req, res) => {
    try {
        // সব Route আনা
        const [routes] = await db.query('SELECT * FROM routes');

        const result = [];

        for (const route of routes) {
            // Admin এর ম্যানুয়ালি বসানো schedule সময়
            const [manualSchedules] = await db.query(
                'SELECT departure_time FROM schedules WHERE route_id = ?',
                [route.id]
            );

            // Driver Duty Roster থেকে automatic ভাবে আসা trip এর সময় (Duty Assign করলেই এখানে চলে আসবে)
            const [dutySchedules] = await db.query(
                'SELECT start_time AS departure_time FROM driver_schedules WHERE route_id = ?',
                [route.id]
            );

            // দুইটা লিস্ট একসাথে মিলিয়ে, ডুপ্লিকেট বাদ দিয়ে সময় অনুযায়ী সাজানো
            const combinedTimes = new Set([
                ...manualSchedules.map(s => s.departure_time),
                ...dutySchedules.map(s => s.departure_time)
            ]);
            const allTimes = [...combinedTimes].sort();

            // বর্তমান সময় (HH:MM:SS ফরম্যাটে)
            const now = new Date();
            const currentTime = now.toTimeString().split(' ')[0]; // যেমন "14:30:00"

            // বর্তমান সময়ের পরের সবচেয়ে কাছের সময় খুঁজে বের করা
            let nextSchedule = null;
            for (const time of allTimes) {
                if (time > currentTime) {
                    nextSchedule = time;
                    break;
                }
            }

            // যদি আজকের সব সময় পার হয়ে গিয়ে থাকে, তাহলে আগামীকালের প্রথম সময় দেখানো
            if (!nextSchedule && allTimes.length > 0) {
                nextSchedule = allTimes[0] + ' (tomorrow)';
            }

            result.push({
                route_id: route.id,
                route_name: route.route_name,
                all_times: allTimes,
                next_departure: nextSchedule
            });
        }

        res.json({ success: true, routes: result });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};