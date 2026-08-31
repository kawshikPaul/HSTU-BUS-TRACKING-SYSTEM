let myBuses = [];       // এই driver এর assign করা সব বাস
let activeBusId = null; // যে বাসের journey এখন চলছে (GPS পাঠানো হচ্ছে এই বাসের নামেই)
let watchId = null;
let sendInterval = null;
let latestPosition = null;

// "14:00:00" কে "02:00 PM" এ রূপান্তর করা
function formatTime(timeStr) {
    if (!timeStr) return timeStr;
    const [hourStr, minuteStr] = timeStr.split(':');
    let hour = parseInt(hourStr, 10);
    const minute = minuteStr;

    const ampm = hour >= 12 ? 'PM' : 'AM';
    hour = hour % 12;
    if (hour === 0) hour = 12;

    return `${hour}:${minute} ${ampm}`;
}

// লগআউট
async function logout() {
    stopTracking();
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
}

// ==================== DUTY ROSTER ====================
async function loadMyDuties() {
    try {
        const res = await fetch('/api/driver/my-duties');
        const data = await res.json();

        const dutyListEl = document.getElementById('dutyList');
        const noDutyMsgEl = document.getElementById('noDutyMsg');

        if (!data.success || data.duties.length === 0) {
            noDutyMsgEl.classList.remove('hidden');
            return;
        }

        dutyListEl.innerHTML = '';

        data.duties.forEach(duty => {
            const parts = duty.route_name.split(' to ');
            const from = parts[0] || duty.route_name;
            const to = parts[1] || '';

            dutyListEl.innerHTML += `
                <div class="bg-white p-4 rounded-lg shadow">
                    <p class="font-semibold text-blue-600">${formatTime(duty.start_time)} - ${formatTime(duty.end_time)}</p>
                    <p class="text-gray-700 mt-1">${from} ${to ? `<span class="text-gray-400">→</span> ${to}` : ''}</p>
                </div>
            `;
        });

    } catch (error) {
        console.error('Error loading duties:', error);
    }
}

// ==================== BUS LIST (এখন একাধিক বাস হ্যান্ডেল করে) ====================
async function loadMyBus() {
    try {
        const res = await fetch('/api/driver/my-bus');
        const data = await res.json();

        document.getElementById('loadingMsg').classList.add('hidden');

        if (!data.success) {
            document.getElementById('noBusMsg').classList.remove('hidden');
            return;
        }

        myBuses = data.buses;
        document.getElementById('busSectionTitle').classList.remove('hidden');

        // ইতিমধ্যে কোনো বাসের trip চলমান থাকলে সেটা মনে রাখা (page reload হলেও GPS আবার চালু হবে)
        const runningBus = myBuses.find(bus => bus.activeTrip);
        activeBusId = runningBus ? runningBus.id : null;

        renderBusList();

        if (activeBusId) {
            startTracking(activeBusId);
        }

    } catch (error) {
        alert('Error loading bus info: ' + error.message);
    }
}

function renderBusList() {
    const container = document.getElementById('busListContainer');
    container.innerHTML = '';

    myBuses.forEach(bus => {
        const isRunning = !!bus.activeTrip;
        // এই driver এর অন্য কোনো বাস চলমান থাকলে, এই বাসের Start বাটন disable থাকবে
        const anotherBusRunning = activeBusId !== null && activeBusId !== bus.id;

        const statusText = isRunning ? 'Running' : 'Not Running';
        const statusClass = isRunning ? 'font-bold text-green-600' : 'font-bold text-gray-500';

        const startBtn = `
            <button onclick="startJourney(${bus.id})" ${anotherBusRunning ? 'disabled' : ''}
                class="w-full ${anotherBusRunning ? 'bg-gray-300 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700'} text-white py-3 rounded-lg mb-2">
                Start Journey
            </button>
        `;

        const endBtn = `
            <button onclick="endJourney(${bus.id})"
                class="w-full bg-red-600 text-white py-3 rounded-lg hover:bg-red-700 mb-2">
                End Journey
            </button>
        `;

        container.innerHTML += `
            <div class="bg-white p-6 rounded-lg shadow">
                <div class="space-y-2 mb-4">
                    <p><span class="font-semibold">Bus Name:</span> ${bus.bus_name}</p>
                    <p><span class="font-semibold">Route:</span> ${bus.route_name || 'Not assigned'}</p>
                    <p><span class="font-semibold">Status:</span> <span class="${statusClass}">${statusText}</span></p>
                </div>

                ${isRunning ? endBtn : startBtn}
                ${anotherBusRunning ? '<p class="text-center text-sm text-gray-400">End your other running journey first</p>' : ''}

                ${isRunning ? `<p id="gpsStatus-${bus.id}" class="text-center text-sm text-gray-500 mt-2">GPS tracking active...</p>` : ''}
            </div>
        `;
    });
}

// ==================== START JOURNEY ====================
async function startJourney(busId) {
    try {
        const res = await fetch('/api/driver/start-journey', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ bus_id: busId })
        });

        const data = await res.json();

        if (data.success) {
            activeBusId = busId;
            const bus = myBuses.find(b => b.id === busId);
            if (bus) bus.activeTrip = { bus_id: busId };

            renderBusList();
            startTracking(busId);
        } else {
            alert(data.message);
        }

    } catch (error) {
        alert('Error: ' + error.message);
    }
}

// ==================== END JOURNEY ====================
async function endJourney(busId) {
    try {
        const res = await fetch('/api/driver/end-journey', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ bus_id: busId })
        });

        const data = await res.json();

        if (data.success) {
            const bus = myBuses.find(b => b.id === busId);
            if (bus) bus.activeTrip = null;
            activeBusId = null;

            renderBusList();
            stopTracking();
        } else {
            alert(data.message);
        }

    } catch (error) {
        alert('Error: ' + error.message);
    }
}

// ==================== GPS TRACKING ====================
function startTracking(busId) {
    if (!navigator.geolocation) {
        alert('GPS not supported by your browser');
        return;
    }

    // যে বাসের journey চলছে, GPS আপডেট শুধু সেই বাসের নামেই পাঠানো হবে
    watchId = navigator.geolocation.watchPosition(
        (position) => {
            latestPosition = position;
            const statusEl = document.getElementById(`gpsStatus-${busId}`);
            if (statusEl) {
                statusEl.textContent =
                    `GPS tracking active — Last position: ${position.coords.latitude.toFixed(5)}, ${position.coords.longitude.toFixed(5)}`;
            }
        },
        (error) => {
            const statusEl = document.getElementById(`gpsStatus-${busId}`);
            if (statusEl) statusEl.textContent = 'GPS Error: ' + error.message;
        },
        {
            enableHighAccuracy: true,
            maximumAge: 0,
            timeout: 10000
        }
    );

    sendInterval = setInterval(() => {
        if (latestPosition && activeBusId) {
            sendLocationToServer(activeBusId, latestPosition);
        }
    }, 7000);
}

function stopTracking() {
    if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
        watchId = null;
    }
    if (sendInterval !== null) {
        clearInterval(sendInterval);
        sendInterval = null;
    }
    latestPosition = null;
}

// লোকেশন সার্ভারে AJAX দিয়ে পাঠানো
async function sendLocationToServer(busId, position) {
    try {
        await fetch('/api/location/update', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                bus_id: busId,
                latitude: position.coords.latitude,
                longitude: position.coords.longitude
            })
        });
    } catch (error) {
        console.error('Failed to send location:', error);
    }
}

// পেজ লোড হলে শুরু করা
window.onload = () => {
    loadMyDuties();
    loadMyBus();
};