const db = require('../config/db');

// Driver এর পাঠানো location সেভ করা
exports.updateLocation = async (req, res) => {
    const { bus_id, latitude, longitude } = req.body;

    if (!bus_id || !latitude || !longitude) {
        return res.status(400).json({ success: false, message: 'Missing location data' });
    }

    try {
        // নিরাপত্তা যাচাই: এই bus_id সত্যিই এই লগইন করা driver এর assigned বাস কিনা
        const loggedInUser = req.session.user;

        if (loggedInUser.role === 'driver') {
            const [buses] = await db.query(
                'SELECT id FROM buses WHERE id = ? AND driver_id = ?',
                [bus_id, loggedInUser.id]
            );

            if (buses.length === 0) {
                return res.status(403).json({ success: false, message: 'This bus is not assigned to you' });
            }
        }

        await db.query(
            'INSERT INTO live_locations (bus_id, latitude, longitude) VALUES (?, ?, ?)',
            [bus_id, latitude, longitude]
        );

        res.json({ success: true, message: 'Location updated' });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// একটা নির্দিষ্ট বাসের সর্বশেষ location দেখা (student এর জন্য)
exports.getLocation = async (req, res) => {
    const { busId } = req.params;

    try {
        const [locations] = await db.query(
            'SELECT * FROM live_locations WHERE bus_id = ? ORDER BY created_at DESC LIMIT 1',
            [busId]
        );

        if (locations.length === 0) {
            return res.json({ success: false, message: 'No location data available yet' });
        }

        res.json({ success: true, location: locations[0] });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Haversine formula দিয়ে দুইটা coordinate এর মধ্যে দূরত্ব বের করা (মিটারে)
function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371000; // পৃথিবীর radius (মিটারে)
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;

    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // মিটারে দূরত্ব
}

// একটা বাসের route অনুযায়ী সব stop আনার helper function (Master List + route_stops join করে)
async function getStopsForBus(busId) {
    const [buses] = await db.query('SELECT route_id FROM buses WHERE id = ?', [busId]);

    if (buses.length === 0 || !buses[0].route_id) {
        return null; // কোনো route assign করা নেই
    }

    const [stops] = await db.query(`
        SELECT stops.id, stops.stop_name, stops.latitude, stops.longitude, route_stops.stop_order
        FROM route_stops
        JOIN stops ON route_stops.stop_id = stops.id
        WHERE route_stops.route_id = ?
        ORDER BY route_stops.stop_order ASC
    `, [buses[0].route_id]);

    return stops;
}

// বাসের বর্তমান লোকেশনের সবচেয়ে কাছের স্টপ বের করা
exports.getNearestStop = async (req, res) => {
    const { busId } = req.params;

    try {
        // বাসের সর্বশেষ লোকেশন আনা
        const [locations] = await db.query(
            'SELECT * FROM live_locations WHERE bus_id = ? ORDER BY created_at DESC LIMIT 1',
            [busId]
        );

        if (locations.length === 0) {
            return res.json({ success: false, message: 'No location data available yet' });
        }

        const busLat = locations[0].latitude;
        const busLng = locations[0].longitude;

        // এই বাসের route এর সব stop আনা (Master List থেকে)
        const stops = await getStopsForBus(busId);

        if (stops === null) {
            return res.json({ success: false, message: 'No route assigned to this bus' });
        }

        if (stops.length === 0) {
            return res.json({ success: false, message: 'No stops assigned to this route yet' });
        }

        // প্রতিটা স্টপের সাথে দূরত্ব হিসাব করে সবচেয়ে কাছেরটা বের করা
        let nearestStop = null;
        let minDistance = Infinity;

        stops.forEach(stop => {
            const distance = calculateDistance(busLat, busLng, stop.latitude, stop.longitude);
            if (distance < minDistance) {
                minDistance = distance;
                nearestStop = stop;
            }
        });

        const isNear = minDistance <= 200; // ২০০ মিটারের মধ্যে হলে "কাছে" ধরা হবে

        res.json({
            success: true,
            nearestStop: nearestStop,
            distance: Math.round(minDistance),
            isNear: isNear,
            message: isNear ? `Bus is near ${nearestStop.stop_name}` : `Approaching ${nearestStop.stop_name}`
        });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// বাসের speed ও ETA (Estimated Time of Arrival) বের করা
exports.getETA = async (req, res) => {
    const { busId } = req.params;

    try {
        // শেষ ২টা location entry আনা (speed বের করার জন্য)
        const [locations] = await db.query(
            'SELECT * FROM live_locations WHERE bus_id = ? ORDER BY created_at DESC LIMIT 2',
            [busId]
        );

        if (locations.length < 2) {
            return res.json({ success: false, message: 'Not enough data to calculate speed yet' });
        }

        const latest = locations[0];   // সবচেয়ে নতুন location
        const previous = locations[1]; // তার আগের location

        // দুইটার মধ্যে দূরত্ব (মিটারে)
        const distanceMoved = calculateDistance(
            previous.latitude, previous.longitude,
            latest.latitude, latest.longitude
        );

        // দুইটার মধ্যে সময়ের পার্থক্য (সেকেন্ডে)
        const timeDiffSeconds = (new Date(latest.created_at) - new Date(previous.created_at)) / 1000;

        if (timeDiffSeconds <= 0) {
            return res.json({ success: false, message: 'Invalid time data' });
        }

        // Speed বের করা (মিটার/সেকেন্ড থেকে km/h এ রূপান্তর)
        const speedMps = distanceMoved / timeDiffSeconds;
        const speedKmh = speedMps * 3.6;

        // বাস যদি প্রায় থেমে থাকে (খুব কম speed), তাহলে ETA হিসাব করা যাবে না
        if (speedKmh < 2) {
            return res.json({
                success: true,
                speed: 0,
                message: 'Bus appears to be stopped or moving very slowly'
            });
        }

        // এই বাসের route এর সব stop আনা (Master List থেকে)
        const stops = await getStopsForBus(busId);

        if (stops === null) {
            return res.json({ success: true, speed: Math.round(speedKmh), message: 'No route assigned, cannot calculate ETA' });
        }

        if (stops.length === 0) {
            return res.json({ success: true, speed: Math.round(speedKmh), message: 'No stops found for this route' });
        }

        // সবচেয়ে কাছের স্টপ বের করা (বর্তমান অবস্থান থেকে)
        let nearestStop = null;
        let minDistance = Infinity;

        stops.forEach(stop => {
            const distance = calculateDistance(latest.latitude, latest.longitude, stop.latitude, stop.longitude);
            if (distance < minDistance) {
                minDistance = distance;
                nearestStop = stop;
            }
        });

        // ETA হিসাব করা (সেকেন্ডে, তারপর মিনিটে রূপান্তর)
        const etaSeconds = minDistance / speedMps;
        const etaMinutes = Math.max(1, Math.round(etaSeconds / 60)); // কমপক্ষে ১ মিনিট দেখানো

        res.json({
            success: true,
            speed: Math.round(speedKmh),
            nearestStop: nearestStop.stop_name,
            distance: Math.round(minDistance),
            etaMinutes: etaMinutes
        });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};