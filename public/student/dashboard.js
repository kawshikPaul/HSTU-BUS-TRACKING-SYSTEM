// "14:00:00" কে "02:00 PM" এ রূপান্তর করা
function formatTime(timeStr) {
    if (!timeStr) return timeStr;

    let suffix = '';
    if (timeStr.includes('(tomorrow)')) {
        suffix = ' (tomorrow)';
        timeStr = timeStr.replace(' (tomorrow)', '');
    }

    const [hourStr, minuteStr] = timeStr.split(':');
    let hour = parseInt(hourStr, 10);
    const minute = minuteStr;

    const ampm = hour >= 12 ? 'PM' : 'AM';
    hour = hour % 12;
    if (hour === 0) hour = 12;

    return `${hour}:${minute} ${ampm}${suffix}`;
}

async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
}

async function loadActiveBuses() {
    try {
        const res = await fetch('/api/student/active-buses');
        const data = await res.json();

        const busListEl = document.getElementById('busList');
        const noBusMsgEl = document.getElementById('noBusMsg');

        if (!data.success || data.buses.length === 0) {
            noBusMsgEl.classList.remove('hidden');
            return;
        }

        busListEl.innerHTML = '';

        data.buses.forEach(bus => {
            busListEl.innerHTML += `
                <div class="bg-white p-4 rounded-lg shadow flex justify-between items-center">
                    <div>
                        <p class="font-bold text-lg">${bus.bus_name}</p>
                        <p class="text-gray-500">Route: ${bus.route_name || 'Not assigned'}</p>
                        <p class="text-green-600 font-semibold text-sm">● Running</p>
                    </div>
                    <a href="/student/track.html?bus_id=${bus.id}"
                       class="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
                        Track Bus
                    </a>
                </div>
            `;
        });

    } catch (error) {
        alert('Error loading buses: ' + error.message);
    }
}

async function loadSchedules() {
    try {
        const res = await fetch('/api/student/schedules');
        const data = await res.json();

        const scheduleListEl = document.getElementById('scheduleList');

        if (!data.success || data.routes.length === 0) {
            scheduleListEl.innerHTML = '<p class="text-gray-500">No schedule information available.</p>';
            return;
        }

        scheduleListEl.innerHTML = '';

        data.routes.forEach(route => {
            let timesListHtml = '<p class="text-gray-400 text-sm px-4 py-3">No fixed times set</p>';

            if (route.all_times.length > 0) {
                timesListHtml = route.all_times.map(time => `
                    <div class="flex justify-between items-center border-b px-4 py-2 last:border-b-0">
                        <span class="text-gray-700">${formatTime(time)}</span>
                    </div>
                `).join('');
            }

            scheduleListEl.innerHTML += `
                <div class="bg-white rounded-lg shadow overflow-hidden">
                    <div class="bg-blue-600 text-white px-4 py-3">
                        <p class="font-bold">${route.route_name}</p>
                        <p class="text-blue-100 text-xs mt-1">
                            Next Bus: ${formatTime(route.next_departure) || 'Not scheduled'}
                        </p>
                    </div>
                    <div class="py-1">
                        ${timesListHtml}
                    </div>
                </div>
            `;
        });

    } catch (error) {
        console.error('Error loading schedules:', error);
    }
}

window.onload = () => {
    loadActiveBuses();
    loadSchedules();
};