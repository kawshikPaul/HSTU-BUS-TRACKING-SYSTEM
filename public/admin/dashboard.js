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

// ==================== TAB SWITCHING ====================
function showTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
    document.querySelectorAll('.tab-btn').forEach(el => {
        el.classList.remove('bg-blue-600', 'text-white');
        el.classList.add('bg-gray-300');
    });

    document.getElementById('content-' + tabName).classList.remove('hidden');
    document.getElementById('tab-' + tabName).classList.remove('bg-gray-300');
    document.getElementById('tab-' + tabName).classList.add('bg-blue-600', 'text-white');

    if (tabName === 'buses') loadBuses();
    if (tabName === 'drivers') loadDrivers();
    if (tabName === 'routes') loadRoutes();
    if (tabName === 'stops') loadStopsTab();
    if (tabName === 'schedules') loadSchedulesTab();
    if (tabName === 'dutyroster') loadDutyRosterTab();
}

// ==================== LOGOUT ====================
async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
}

// ==================== BUS ====================
async function loadBuses() {
    const res = await fetch('/api/admin/buses');
    const data = await res.json();

    if (data.success) {
        const tbody = document.getElementById('busTableBody');
        tbody.innerHTML = '';
        data.buses.forEach(bus => {
            tbody.innerHTML += `
                <tr>
                    <td class="border p-2">${bus.id}</td>
                    <td class="border p-2">${bus.bus_name}</td>
                    <td class="border p-2">${bus.driver_name || '-'}</td>
                    <td class="border p-2">${bus.route_name || '-'}</td>
                    <td class="border p-2 space-x-2">
                        <button onclick='startEditBus(${JSON.stringify(bus)})' class="bg-blue-500 text-white px-3 py-1 rounded text-sm">Edit</button>
                        <button onclick="deleteBus(${bus.id})" class="bg-red-500 text-white px-3 py-1 rounded text-sm">Delete</button>
                    </td>
                </tr>
            `;
        });
    }

    loadDriverDropdown();
    loadRouteDropdown();
}

// একটা বাসের "Edit" বাটনে ক্লিক করলে ফর্মটাকে "Edit mode" এ নেওয়া হয় —
// ফর্মে existing bus এর তথ্য বসিয়ে দেওয়া হয়, hidden id ফিল্ডে বাসের id রাখা হয়
function startEditBus(bus) {
    document.getElementById('bus_edit_id').value = bus.id;
    document.getElementById('bus_name').value = bus.bus_name;
    document.getElementById('bus_driver').value = bus.driver_id || '';
    document.getElementById('bus_route').value = bus.route_id || '';

    document.getElementById('busFormTitle').textContent = 'Edit Bus: ' + bus.bus_name;
    document.getElementById('busFormSubmitBtn').textContent = 'Update Bus';
    document.getElementById('busFormCancelBtn').classList.remove('hidden');

    document.getElementById('busForm').scrollIntoView({ behavior: 'smooth' });
}

// Edit mode বাতিল করে ফর্মকে আবার "Add" mode এ ফিরিয়ে আনা
function cancelEditBus() {
    document.getElementById('busForm').reset();
    document.getElementById('bus_edit_id').value = '';
    document.getElementById('busFormTitle').textContent = 'Add New Bus';
    document.getElementById('busFormSubmitBtn').textContent = 'Add Bus';
    document.getElementById('busFormCancelBtn').classList.add('hidden');
}

document.getElementById('busForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const editId = document.getElementById('bus_edit_id').value;
    const bus_name = document.getElementById('bus_name').value;
    const driver_id = document.getElementById('bus_driver').value;
    const route_id = document.getElementById('bus_route').value;

    // editId থাকলে এটা Update (PUT), না থাকলে নতুন বাস যোগ করা (POST)
    const url = editId ? `/api/admin/buses/${editId}` : '/api/admin/buses';
    const method = editId ? 'PUT' : 'POST';

    const res = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bus_name, driver_id, route_id })
    });

    const data = await res.json();
    alert(data.message);

    if (data.success) {
        cancelEditBus();
        loadBuses();
    }
});

async function deleteBus(id) {
    if (!confirm('Are you sure you want to delete?')) return;

    const res = await fetch(`/api/admin/buses/${id}`, { method: 'DELETE' });
    const data = await res.json();
    alert(data.message);
    loadBuses();
}

// ==================== DRIVER ====================
async function loadDrivers() {
    const res = await fetch('/api/admin/drivers');
    const data = await res.json();

    if (data.success) {
        const tbody = document.getElementById('driverTableBody');
        tbody.innerHTML = '';
        data.drivers.forEach(driver => {
            tbody.innerHTML += `
                <tr>
                    <td class="border p-2">${driver.name}</td>
                    <td class="border p-2">${driver.email}</td>
                    <td class="border p-2">
                        <button onclick="deleteDriver(${driver.id})" class="bg-red-500 text-white px-3 py-1 rounded text-sm">Delete</button>
                    </td>
                </tr>
            `;
        });
    }
}

document.getElementById('driverForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('driver_name').value;
    const email = document.getElementById('driver_email').value;
    const password = document.getElementById('driver_password').value;

    const res = await fetch('/api/admin/drivers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
    });

    const data = await res.json();
    alert(data.message);

    if (data.success) {
        document.getElementById('driverForm').reset();
        loadDrivers();
    }
});

async function deleteDriver(id) {
    if (!confirm('Are you sure you want to delete?')) return;

    const res = await fetch(`/api/admin/drivers/${id}`, { method: 'DELETE' });
    const data = await res.json();
    alert(data.message);
    loadDrivers();
}

async function loadDriverDropdown() {
    const res = await fetch('/api/admin/drivers');
    const data = await res.json();

    if (data.success) {
        const select = document.getElementById('bus_driver');
        const currentValue = select.value;
        select.innerHTML = '<option value="">Select Driver</option>';
        data.drivers.forEach(driver => {
            select.innerHTML += `<option value="${driver.id}">${driver.name}</option>`;
        });
        select.value = currentValue;
    }
}

// ==================== ROUTE ====================
async function loadRoutes() {
    const res = await fetch('/api/admin/routes');
    const data = await res.json();

    if (data.success) {
        const tbody = document.getElementById('routeTableBody');
        tbody.innerHTML = '';
        data.routes.forEach(route => {
            tbody.innerHTML += `
                <tr>
                    <td class="border p-2">${route.route_name}</td>
                    <td class="border p-2">
                        <button onclick="deleteRoute(${route.id})" class="bg-red-500 text-white px-3 py-1 rounded text-sm">Delete</button>
                    </td>
                </tr>
            `;
        });
    }
}

document.getElementById('routeForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const route_name = document.getElementById('route_name').value;

    const res = await fetch('/api/admin/routes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ route_name })
    });

    const data = await res.json();
    alert(data.message);

    if (data.success) {
        document.getElementById('routeForm').reset();
        loadRoutes();
    }
});

async function deleteRoute(id) {
    if (!confirm('Are you sure? All stop assignments and schedules under this route will also be removed.')) return;

    const res = await fetch(`/api/admin/routes/${id}`, { method: 'DELETE' });
    const data = await res.json();
    alert(data.message);
    loadRoutes();
}

async function loadRouteDropdown() {
    const res = await fetch('/api/admin/routes');
    const data = await res.json();

    if (data.success) {
        const select = document.getElementById('bus_route');
        const currentValue = select.value;
        select.innerHTML = '<option value="">Select Route</option>';
        data.routes.forEach(route => {
            select.innerHTML += `<option value="${route.id}">${route.route_name}</option>`;
        });
        select.value = currentValue;
    }
}

// ==================== STOP (Master List + Route Assignment) ====================

function loadStopsTab() {
    loadMasterStops();
    loadStopAssignDropdowns();
}

async function loadMasterStops() {
    const res = await fetch('/api/admin/stops');
    const data = await res.json();

    if (data.success) {
        const tbody = document.getElementById('masterStopTableBody');
        tbody.innerHTML = '';
        data.stops.forEach(stop => {
            tbody.innerHTML += `
                <tr>
                    <td class="border p-2">${stop.stop_name}</td>
                    <td class="border p-2">${stop.latitude}</td>
                    <td class="border p-2">${stop.longitude}</td>
                    <td class="border p-2">
                        <button onclick="deleteMasterStop(${stop.id})" class="bg-red-500 text-white px-3 py-1 rounded text-sm">Delete</button>
                    </td>
                </tr>
            `;
        });
    }
}

document.getElementById('masterStopForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const stop_name = document.getElementById('master_stop_name').value;
    const latitude = document.getElementById('master_stop_lat').value;
    const longitude = document.getElementById('master_stop_lng').value;

    const res = await fetch('/api/admin/stops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stop_name, latitude, longitude })
    });

    const data = await res.json();
    alert(data.message);

    if (data.success) {
        document.getElementById('masterStopForm').reset();
        loadMasterStops();
        loadStopAssignDropdowns();
    }
});

async function deleteMasterStop(id) {
    if (!confirm('Are you sure? This will remove the stop from the master list and any routes using it.')) return;

    const res = await fetch(`/api/admin/stops/${id}`, { method: 'DELETE' });
    const data = await res.json();
    alert(data.message);
    loadMasterStops();
    loadStopAssignDropdowns();
}

async function loadStopAssignDropdowns() {
    const routeRes = await fetch('/api/admin/routes');
    const routeData = await routeRes.json();

    const assignRouteSelect = document.getElementById('assign_route');
    const viewRouteSelect = document.getElementById('viewStopsRoute');

    if (routeData.success) {
        assignRouteSelect.innerHTML = '<option value="">Select Route</option>';
        viewRouteSelect.innerHTML = '<option value="">Select Route</option>';

        routeData.routes.forEach(route => {
            assignRouteSelect.innerHTML += `<option value="${route.id}">${route.route_name}</option>`;
            viewRouteSelect.innerHTML += `<option value="${route.id}">${route.route_name}</option>`;
        });
    }

    const stopRes = await fetch('/api/admin/stops');
    const stopData = await stopRes.json();

    const assignStopSelect = document.getElementById('assign_stop');

    if (stopData.success) {
        assignStopSelect.innerHTML = '<option value="">Select Stop</option>';
        stopData.stops.forEach(stop => {
            assignStopSelect.innerHTML += `<option value="${stop.id}">${stop.stop_name}</option>`;
        });
    }
}

document.getElementById('assignStopForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const route_id = document.getElementById('assign_route').value;
    const stop_id = document.getElementById('assign_stop').value;
    const stop_order = document.getElementById('assign_order').value;

    const res = await fetch('/api/admin/route-stops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ route_id, stop_id, stop_order })
    });

    const data = await res.json();
    alert(data.message);

    if (data.success) {
        document.getElementById('assignStopForm').reset();
    }
});

async function loadRouteStops() {
    const routeId = document.getElementById('viewStopsRoute').value;
    if (!routeId) return;

    const res = await fetch(`/api/admin/route-stops/${routeId}`);
    const data = await res.json();

    if (data.success) {
        const tbody = document.getElementById('routeStopTableBody');
        tbody.innerHTML = '';
        data.stops.forEach(stop => {
            tbody.innerHTML += `
                <tr>
                    <td class="border p-2">${stop.stop_order}</td>
                    <td class="border p-2">${stop.stop_name}</td>
                    <td class="border p-2">${stop.latitude}</td>
                    <td class="border p-2">${stop.longitude}</td>
                    <td class="border p-2">
                        <button onclick="removeStopFromRoute(${stop.route_stop_id})" class="bg-red-500 text-white px-3 py-1 rounded text-sm">Remove</button>
                    </td>
                </tr>
            `;
        });
    }
}

async function removeStopFromRoute(routeStopId) {
    if (!confirm('Remove this stop from the route?')) return;

    const res = await fetch(`/api/admin/route-stops/${routeStopId}`, { method: 'DELETE' });
    const data = await res.json();
    alert(data.message);
    loadRouteStops();
}

// ==================== SCHEDULE ====================

function loadSchedulesTab() {
    loadScheduleRouteDropdowns();
}

async function loadScheduleRouteDropdowns() {
    const res = await fetch('/api/admin/routes');
    const data = await res.json();

    const scheduleRouteSelect = document.getElementById('schedule_route');
    const viewScheduleRouteSelect = document.getElementById('viewScheduleRoute');

    if (data.success) {
        scheduleRouteSelect.innerHTML = '<option value="">Select Route</option>';
        viewScheduleRouteSelect.innerHTML = '<option value="">Select Route</option>';

        data.routes.forEach(route => {
            scheduleRouteSelect.innerHTML += `<option value="${route.id}">${route.route_name}</option>`;
            viewScheduleRouteSelect.innerHTML += `<option value="${route.id}">${route.route_name}</option>`;
        });
    }
}

document.getElementById('scheduleForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const route_id = document.getElementById('schedule_route').value;
    const departure_time = document.getElementById('schedule_time').value;

    const res = await fetch('/api/admin/schedules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ route_id, departure_time })
    });

    const data = await res.json();
    alert(data.message);

    if (data.success) {
        document.getElementById('scheduleForm').reset();
        loadSchedules();
    }
});

async function loadSchedules() {
    const routeId = document.getElementById('viewScheduleRoute').value;
    if (!routeId) return;

    const res = await fetch(`/api/admin/schedules/${routeId}`);
    const data = await res.json();

    if (data.success) {
        const tbody = document.getElementById('scheduleTableBody');
        tbody.innerHTML = '';
        data.schedules.forEach(schedule => {
            tbody.innerHTML += `
                <tr>
                    <td class="border p-2">${formatTime(schedule.departure_time)}</td>
                    <td class="border p-2">
                        <button onclick="deleteSchedule(${schedule.id})" class="bg-red-500 text-white px-3 py-1 rounded text-sm">Delete</button>
                    </td>
                </tr>
            `;
        });
    }
}

async function deleteSchedule(id) {
    if (!confirm('Are you sure you want to delete this schedule?')) return;

    const res = await fetch(`/api/admin/schedules/${id}`, { method: 'DELETE' });
    const data = await res.json();
    alert(data.message);
    loadSchedules();
}

// ==================== DUTY ROSTER (driver + route + time range) ====================

function loadDutyRosterTab() {
    loadDutyDropdowns();
}

async function loadDutyDropdowns() {
    // Drivers
    const driverRes = await fetch('/api/admin/drivers');
    const driverData = await driverRes.json();

    const dutyDriverSelect = document.getElementById('duty_driver');
    const viewDutyDriverSelect = document.getElementById('viewDutyDriver');

    if (driverData.success) {
        dutyDriverSelect.innerHTML = '<option value="">Select Driver</option>';
        viewDutyDriverSelect.innerHTML = '<option value="">Select Driver</option>';

        driverData.drivers.forEach(driver => {
            dutyDriverSelect.innerHTML += `<option value="${driver.id}">${driver.name}</option>`;
            viewDutyDriverSelect.innerHTML += `<option value="${driver.id}">${driver.name}</option>`;
        });
    }

    // Routes
    const routeRes = await fetch('/api/admin/routes');
    const routeData = await routeRes.json();

    const dutyRouteSelect = document.getElementById('duty_route');

    if (routeData.success) {
        dutyRouteSelect.innerHTML = '<option value="">Select Route</option>';
        routeData.routes.forEach(route => {
            dutyRouteSelect.innerHTML += `<option value="${route.id}">${route.route_name}</option>`;
        });
    }
}

document.getElementById('dutyForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const driver_id = document.getElementById('duty_driver').value;
    const route_id = document.getElementById('duty_route').value;
    const start_time = document.getElementById('duty_start').value;
    const end_time = document.getElementById('duty_end').value;

    const res = await fetch('/api/admin/driver-schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ driver_id, route_id, start_time, end_time })
    });

    const data = await res.json();
    alert(data.message);

    if (data.success) {
        document.getElementById('dutyForm').reset();
    }
});

async function loadDriverDuties() {
    const driverId = document.getElementById('viewDutyDriver').value;
    if (!driverId) return;

    const res = await fetch(`/api/admin/driver-schedule/${driverId}`);
    const data = await res.json();

    if (data.success) {
        const tbody = document.getElementById('dutyTableBody');
        tbody.innerHTML = '';
        data.duties.forEach(duty => {
            tbody.innerHTML += `
                <tr>
                    <td class="border p-2">${formatTime(duty.start_time)}</td>
                    <td class="border p-2">${formatTime(duty.end_time)}</td>
                    <td class="border p-2">${duty.route_name}</td>
                    <td class="border p-2">
                        <button onclick="deleteDuty(${duty.id})" class="bg-red-500 text-white px-3 py-1 rounded text-sm">Delete</button>
                    </td>
                </tr>
            `;
        });
    }
}

async function deleteDuty(id) {
    if (!confirm('Are you sure you want to delete this duty?')) return;

    const res = await fetch(`/api/admin/driver-schedule/${id}`, { method: 'DELETE' });
    const data = await res.json();
    alert(data.message);
    loadDriverDuties();
}

// ==================== PAGE LOAD ====================
window.onload = () => {
    loadBuses();
};