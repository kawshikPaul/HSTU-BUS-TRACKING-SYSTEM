const urlParams = new URLSearchParams(window.location.search);
const busId = urlParams.get('bus_id');

let map = null;
let busMarker = null;
let stopMarkers = [];
let routePolyline = null;
let trafficLayer = null;

function initMap() {
    map = new google.maps.Map(document.getElementById('map'), {
        center: { lat: 25.696, lng: 88.658 },
        zoom: 13
    });

    trafficLayer = new google.maps.TrafficLayer();
    trafficLayer.setMap(map);

    loadStops();
    updateBusLocation();
    setInterval(updateBusLocation, 5000);
}

async function loadStops() {
    try {
        const res = await fetch(`/api/student/bus-stops/${busId}`);
        const data = await res.json();

        if (data.success) {
            document.getElementById('busName').textContent = data.busName;

            const pathCoords = [];

            data.stops.forEach(stop => {
                const position = { lat: parseFloat(stop.latitude), lng: parseFloat(stop.longitude) };

                const marker = new google.maps.Marker({
                    position: position,
                    map: map,
                    title: stop.stop_name,
                    icon: { url: 'http://maps.google.com/mapfiles/ms/icons/grey-dot.png' }
                });

                const infoWindow = new google.maps.InfoWindow({ content: stop.stop_name });
                marker.addListener('click', () => infoWindow.open(map, marker));

                stopMarkers.push(marker);
                pathCoords.push(position);
            });

            if (pathCoords.length > 1) {
                routePolyline = new google.maps.Polyline({
                    path: pathCoords,
                    geodesic: true,
                    strokeColor: '#2563eb',
                    strokeOpacity: 1.0,
                    strokeWeight: 3
                });
                routePolyline.setMap(map);
            }
        }
    } catch (error) {
        console.error('Error loading stops:', error);
    }
}

async function updateBusLocation() {
    try {
        const res = await fetch(`/api/location/${busId}`);
        const data = await res.json();

        if (!data.success) {
            document.getElementById('busStatus').textContent = 'No location data yet';
            document.getElementById('busStatus').className = 'text-gray-500 font-bold';
            return;
        }

        const lat = parseFloat(data.location.latitude);
        const lng = parseFloat(data.location.longitude);
        const position = { lat, lng };

        if (busMarker === null) {
            busMarker = new google.maps.Marker({
                position: position,
                map: map,
                title: 'Bus is here',
                icon: { url: 'http://maps.google.com/mapfiles/ms/icons/red-dot.png' }
            });

            map.setCenter(position);
            map.setZoom(15);
        } else {
            busMarker.setPosition(position);
        }

        const updatedTime = new Date(data.location.created_at).toLocaleTimeString();
        document.getElementById('lastUpdated').textContent = updatedTime;

        loadNearestStop();
        loadETA();

    } catch (error) {
        console.error('Error updating location:', error);
    }
}

async function loadNearestStop() {
    try {
        const res = await fetch(`/api/location/nearest-stop/${busId}`);
        const data = await res.json();

        if (data.success) {
            document.getElementById('nearestStopInfo').textContent =
                `${data.message} (${data.distance}m away)`;
        }
    } catch (error) {
        console.error('Error loading nearest stop:', error);
    }
}

async function loadETA() {
    try {
        const res = await fetch(`/api/location/eta/${busId}`);
        const data = await res.json();

        if (!data.success) {
            document.getElementById('etaInfo').textContent = 'Not enough data yet';
            return;
        }

        if (data.speed === 0) {
            document.getElementById('etaInfo').textContent = 'Bus is stopped';
        } else if (data.etaMinutes) {
            document.getElementById('etaInfo').textContent =
                `${data.etaMinutes} min to ${data.nearestStop}`;
        } else {
            document.getElementById('etaInfo').textContent = data.message || '-';
        }

    } catch (error) {
        console.error('Error loading ETA:', error);
    }
}