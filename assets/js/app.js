document.addEventListener('DOMContentLoaded', () => {
    const startBookingBtn = document.getElementById('start-booking-btn');
    if (startBookingBtn) {
        startBookingBtn.addEventListener('click', () => {
            showStep('booking-screen');
        });
    }

    const bookingForm = document.getElementById('booking-form');
    const pickupSelect = document.getElementById('pickup');
    const destSelect = document.getElementById('destination');
    const luggageCheckbox = document.getElementById('has_luggage');

    let allData = null;
    let selectedBus = null;
    let formData = {};

    const ROUTE_FARES = {
        'Kumasi': 80,
        'Cape Coast': 60,
        'Sekondi-Takoradi': 75,
        'Koforidua': 35,
        'Ho': 60,
        'Tamale': 150,
        'Bolgatanga': 195,
        'Wa': 185,
        'Sunyani': 110,
        'Techiman': 110,
        'Goaso': 105,
        'Damongo': 150,
        'Nalerigu': 185,
        'Dambai': 105
    };

    function calculateFare(bus, destination) {
        const baseFare = ROUTE_FARES[destination] || 80;
        const name = bus.name.toLowerCase();
        let multiplier = 1.0;

        if (name.includes('voxy')) multiplier = 1.5;
        else if (name.includes('hiace') || name.includes('sprinter')) multiplier = 1.2;

        return Math.ceil(baseFare * multiplier);
    }

    // Set default date to today
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('travel_date').value = today;
    document.getElementById('travel_date').min = today;

    // Initial Data Load
    if (typeof VEHICLES_DATA !== 'undefined') {
        allData = VEHICLES_DATA;
        
        // Define all supported stops from our fare table
        const stops = ['Accra', ...Object.keys(ROUTE_FARES)].sort();
        const uniqueStops = [...new Set(stops)];
        
        uniqueStops.forEach(stop => {
            const opt = document.createElement('option');
            opt.value = stop;
            opt.textContent = stop;
            pickupSelect.appendChild(opt);
        });
    } else {
        console.error('VEHICLES_DATA not found. Please ensure data/vehicles.js is loaded.');
    }

    // Dynamic Destination Filtering
    pickupSelect.addEventListener('change', (e) => {
        const selectedPickup = e.target.value;
        destSelect.innerHTML = '<option value="">Select Destination</option>';
        updatePricePreview();

        if (selectedPickup) {
            // Since all vehicles can go anywhere, all stops except the pickup are valid destinations
            const destinations = ['Accra', ...Object.keys(ROUTE_FARES)].filter(d => d !== selectedPickup).sort();
            const uniqueDestinations = [...new Set(destinations)];

            destSelect.disabled = false;
            uniqueDestinations.forEach(dest => {
                const opt = document.createElement('option');
                opt.value = dest;
                opt.textContent = dest;
                destSelect.appendChild(opt);
            });
        } else {
            destSelect.disabled = true;
        }
    });

    destSelect.addEventListener('change', updatePricePreview);
    luggageCheckbox.addEventListener('change', updatePricePreview);

    function updatePricePreview() {
        const from = pickupSelect.value;
        const to = destSelect.value;
        const type = document.getElementById('vehicle_type').value;
        const previewDiv = document.getElementById('price-preview');
        const amountDiv = document.getElementById('preview-amount');

        if (from && to) {
            const buses = allData.filter(v => {
                if (type === 'any') return true;
                const name = v.name.toLowerCase();
                if (type === 'premium') return name.includes('voxy');
                if (type === 'minivan') return name.includes('hiace') || name.includes('sprinter');
                if (type === 'coach') return name.includes('mmt') || name.includes('metro mass') || name.includes('vvip') || name.includes('coach');
                return true;
            });

            if (buses.length > 0) {
                const basePrice = calculateFare(buses[0], to); 
                const luggageFee = luggageCheckbox.checked ? 10 : 0;
                amountDiv.textContent = `GH₵${basePrice + luggageFee}`;
                previewDiv.classList.remove('hidden');
            } else {
                previewDiv.classList.add('hidden');
            }
        } else {
            previewDiv.classList.add('hidden');
        }
    }

    document.getElementById('vehicle_type').addEventListener('change', updatePricePreview);

    // Handle Search
    bookingForm.addEventListener('submit', (e) => {
        e.preventDefault();
        formData = {
            passenger_name: document.getElementById('passenger_name').value,
            phone: document.getElementById('phone').value,
            pickup: pickupSelect.value,
            destination: destSelect.value,
            travel_date: document.getElementById('travel_date').value,
            has_luggage: luggageCheckbox.checked,
            vehicle_type: document.getElementById('vehicle_type').value
        };

        const buses = allData.filter(v => {
            if (formData.vehicle_type === 'any') return true;

            const name = v.name.toLowerCase();
            if (formData.vehicle_type === 'premium') return name.includes('voxy');
            if (formData.vehicle_type === 'minivan') return name.includes('hiace') || name.includes('sprinter');
            if (formData.vehicle_type === 'coach') return name.includes('mmt') || name.includes('metro mass') || name.includes('vvip') || name.includes('coach');

            return true;
        });

        if (buses.length === 0) {
            showStep('no-buses');
        } else {
            renderBusList(buses);
            showStep(2);
        }
    });

    function renderBusList(buses) {
        const busList = document.getElementById('bus-list');
        busList.innerHTML = '';

        buses.forEach(bus => {
            const seatPercentage = (bus.available_seats / bus.total_seats) * 100;
            const statusColor = seatPercentage < 20 ? '--warning' : '--success';

            const card = document.createElement('div');
            card.className = 'vehicle-card animate-fade-in';
            card.innerHTML = `
                <div class="vehicle-image-container">
                    <img src="${bus.image_url || 'assets/img/buses/default.png'}" alt="${bus.name}" class="bus-image">
                </div>
                <div class="vehicle-info">
                    <div class="vehicle-main-details">
                        <div class="vehicle-title-group">
                            <div class="departure-badge">${bus.departure_time}</div>
                            <h4>${bus.name}</h4>
                            <div class="vehicle-meta">
                                <span class="meta-item">ID: ${bus.number_plate}</span>
                                <span class="meta-item-dot">•</span>
                                <span class="meta-item">${bus.color}</span>
                            </div>
                        </div>
                        
                        <div class="vehicle-details-grid">
                            <div class="detail-box">
                                <span class="detail-label">Route</span>
                                <span class="detail-value">${formData.pickup} → ${formData.destination}</span>
                            </div>
                            <div class="detail-box">
                                <span class="detail-label">Driver Info</span>
                                <span class="detail-value">${bus.driver_name} (${bus.driver_contact})</span>
                            </div>
                        </div>

                        <div class="seat-availability">
                            <div class="seat-text">
                                <span class="seat-status status-${seatPercentage < 20 ? 'warning' : 'success'}">${bus.available_seats} seats remaining</span>
                            </div>
                            <div class="seat-progress-container">
                                <div class="seat-progress-bar status-bg-${seatPercentage < 20 ? 'warning' : 'success'}" style="width: ${seatPercentage}%;"></div>
                            </div>
                        </div>
                    </div>

                    <div class="vehicle-action-area">
                        <div class="vehicle-price">
                            <div class="price-label">Per Ticket</div>
                            <div class="price-value">₵${calculateFare(bus, formData.destination)}</div>
                        </div>
                        <button type="button" class="btn btn-primary btn-select" data-bus-id="${bus.id}">Select Bus</button>
                    </div>
                </div>
            `;
            busList.appendChild(card);
        });

        // Add event listeners to all buttons
        const selectButtons = document.querySelectorAll('.btn-select');
        selectButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const busId = e.target.getAttribute('data-bus-id');
                console.log("Button clicked for bus ID:", busId);
                selectedBus = buses.find(b => b.id.toString() === busId.toString());
                if (selectedBus) {
                    renderConfirmation();
                    showStep(3);
                } else {
                    console.error("Bus not found with ID:", busId);
                    alert("Sorry, there was an issue selecting this bus. Please try again.");
                }
            });
        });
    }

    function renderConfirmation() {
        const summary = document.getElementById('confirmation-summary');
        const baseFare = calculateFare(selectedBus, formData.destination);
        const total = baseFare + (formData.has_luggage ? 10 : 0);
        summary.innerHTML = `
            <div class="confirmation-details-box">
                <div class="summary-row">
                    <span class="summary-label">Passenger</span>
                    <span class="summary-value">${formData.passenger_name}</span>
                </div>
                <div class="summary-row">
                    <span class="summary-label">Trip</span>
                    <span class="summary-value">${formData.pickup} → ${formData.destination}</span>
                </div>
                <div class="summary-row">
                    <span class="summary-label">Date & Time</span>
                    <span class="summary-value">${formData.travel_date} @ ${selectedBus.departure_time}</span>
                </div>
                <div class="summary-row">
                    <span class="summary-label">Vehicle</span>
                    <span class="summary-value">${selectedBus.name}</span>
                </div>
                <div class="summary-row">
                    <span class="summary-label">Plate & Color</span>
                    <span class="summary-value">${selectedBus.number_plate} (${selectedBus.color})</span>
                </div>
                <div class="summary-row">
                    <span class="summary-label">Driver</span>
                    <span class="summary-value">${selectedBus.driver_name} <br>(${selectedBus.driver_contact})</span>
                </div>
                <div class="summary-row">
                    <span class="summary-label">Luggage</span>
                    <span class="summary-value">${formData.has_luggage ? 'Yes (+GH₵10)' : 'No'}</span>
                </div>
                <div class="summary-divider"></div>
                <div class="summary-row total-row">
                    <span class="total-label">Total Fare</span>
                    <span class="total-amount">GH₵${total.toFixed(2)}</span>
                </div>
            </div>
        `;
    }

    // Process Booking
    document.getElementById('confirm-booking-btn').onclick = () => {
        const ticketId = 'BG-' + new Date().toISOString().split('T')[0].replace(/-/g, '') + '-' + Math.random().toString(36).substr(2, 5).toUpperCase();
        const baseFare = calculateFare(selectedBus, formData.destination);
        const amountPaid = baseFare + (formData.has_luggage ? 10 : 0);

        const ticket = {
            ticket_id: ticketId,
            passenger_name: formData.passenger_name,
            phone: formData.phone,
            pickup: formData.pickup,
            destination: formData.destination,
            travel_date: formData.travel_date,
            vehicle_id: selectedBus.id,
            vehicle_name: selectedBus.name,
            departure_time: selectedBus.departure_time,
            seat_number: Math.floor(Math.random() * 45) + 1,
            has_luggage: formData.has_luggage,
            amount_paid: amountPaid,
            number_plate: selectedBus.number_plate,
            driver_name: selectedBus.driver_name,
            driver_contact: selectedBus.driver_contact,
            color: selectedBus.color,
            booked_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
        };

        const existingBookings = JSON.parse(localStorage.getItem('busgo_bookings') || '[]');
        existingBookings.push(ticket);
        localStorage.setItem('busgo_bookings', JSON.stringify(existingBookings));

        renderTicket(ticket);
        showStep(4);
    };

    function renderTicket(ticket) {
        const container = document.getElementById('ticket-container');
        container.innerHTML = `
            <div class="ticket-header">
                <h3 style="letter-spacing:0.1em">OFFICIAL TICKET</h3>
                <p style="font-size:0.75rem; opacity:0.7; margin-top:0.5rem">ID: ${ticket.ticket_id}</p>
            </div>
            <div class="ticket-body">
                <div class="ticket-row">
                    <span class="ticket-label">Passenger</span>
                    <span class="ticket-value">${ticket.passenger_name}</span>
                </div>
                <div class="ticket-row">
                    <span class="ticket-label">Phone</span>
                    <span class="ticket-value">${ticket.phone}</span>
                </div>
                <div class="ticket-row">
                    <span class="ticket-label">Route</span>
                    <span class="ticket-value">${ticket.pickup} → ${ticket.destination}</span>
                </div>
                <div class="ticket-row">
                    <span class="ticket-label">Bus Name</span>
                    <span class="ticket-value">${ticket.vehicle_name}</span>
                </div>
                <div class="ticket-row">
                    <span class="ticket-label">Plate & color</span>
                    <span class="ticket-value">${ticket.number_plate} (${ticket.color})</span>
                </div>
                <div class="ticket-row">
                    <span class="ticket-label">Driver Info</span>
                    <span class="ticket-value">${ticket.driver_name} (${ticket.driver_contact})</span>
                </div>
                <div class="ticket-row">
                    <span class="ticket-label">Travel Date</span>
                    <span class="ticket-value" style="font-weight:bold">${ticket.travel_date}</span>
                </div>
                <div class="ticket-row">
                    <span class="ticket-label">Set-off Time</span>
                    <span class="ticket-value">${ticket.departure_time}</span>
                </div>
                <div class="ticket-row">
                    <span class="ticket-label">Seat</span>
                    <span class="ticket-value">#${ticket.seat_number}</span>
                </div>
                <div class="ticket-row">
                    <span class="ticket-label">Luggage</span>
                    <span class="ticket-value">${ticket.has_luggage ? 'Yes' : 'No'}</span>
                </div>
                <div class="ticket-footer">
                    <div class="amount-paid-label">AMOUNT PAID</div>
                    <div class="amount-paid-value">GH₵${ticket.amount_paid}</div>
                </div>
                <p style="font-size:0.6rem; color:#94a3b8; margin-top:2rem; text-align:center">
                    Booked on ${ticket.booked_at}
                </p>
            </div>
        `;
    }

    // History Logic
    document.getElementById('view-history-btn').onclick = () => showStep('history-prompt');

    document.getElementById('lookup-history-btn').onclick = () => {
        const phone = document.getElementById('history-phone').value;
        if (!phone) return alert('Please enter your phone number');

        const btn = document.getElementById('lookup-history-btn');
        btn.disabled = true;
        btn.textContent = 'Loading...';

        try {
            const allBookings = JSON.parse(localStorage.getItem('busgo_bookings') || '[]');
            const history = allBookings.filter(b => b.phone === phone).sort((a, b) => new Date(b.booked_at) - new Date(a.booked_at));
            const totalSpent = history.reduce((sum, item) => sum + parseFloat(item.amount_paid), 0);

            renderHistory(history, totalSpent.toFixed(2));
            showStep('history-screen');
        } catch (e) {
            alert('An error occurred');
        } finally {
            btn.disabled = false;
            btn.textContent = 'View History';
        }
    };

    function renderHistory(history, total) {
        const list = document.getElementById('history-list');
        const totalDiv = document.getElementById('total-spending').querySelector('div');

        totalDiv.textContent = `GH₵${total}`;
        list.innerHTML = '';

        if (history.length === 0) {
            list.innerHTML = `<p style="text-align:center; padding: 2rem; color:var(--text-muted)">No bookings found for this number.</p>`;
            return;
        }

        history.forEach(item => {
            const row = document.createElement('div');
            row.className = 'history-row animate-fade-in';
            row.innerHTML = `
                <div class="history-main">
                    <div class="history-route">${item.pickup} → ${item.destination}</div>
                    <div class="history-meta">Date: <strong>${item.travel_date || 'N/A'}</strong> • Set-off: ${item.departure_time}</div>
                    <div class="history-submeta">${item.vehicle_name} • ${item.ticket_id}</div>
                </div>
                <div class="history-price-area">
                    <div class="history-price">GH₵${item.amount_paid}</div>
                    <button class="btn-minimal reprint-btn" data-id="${item.ticket_id}" style="margin-top: 0.5rem;">Reprint Receipt</button>
                </div>
            `;
            list.appendChild(row);
        });

        // Add event listeners for reprint buttons
        document.querySelectorAll('.reprint-btn').forEach(btn => {
            btn.onclick = (e) => {
                const ticketId = e.target.getAttribute('data-id');
                const ticket = history.find(b => b.ticket_id === ticketId);
                if (ticket) {
                    renderTicket(ticket);
                    showStep(4);
                }
            };
        });
    }

    const showStep = (step) => {
        // Hide all major sections
        const introScreen = document.getElementById('intro-screen');
        if(introScreen) introScreen.classList.add('hidden');
        
        const bookingScreen = document.getElementById('booking-screen');
        if(bookingScreen) bookingScreen.classList.add('hidden');

        document.getElementById('step-2').classList.add('hidden');
        document.getElementById('step-3').classList.add('hidden');
        document.getElementById('step-4').classList.add('hidden');
        if (document.getElementById('no-buses')) document.getElementById('no-buses').classList.add('hidden');
        document.getElementById('history-screen').classList.add('hidden');
        document.getElementById('history-prompt').classList.add('hidden');

        if (step === 1 || step === 'booking-screen') {
            if(bookingScreen) bookingScreen.classList.remove('hidden');
        } else if (step === 'intro-screen') {
            if(introScreen) introScreen.classList.remove('hidden');
        } else if (typeof step === 'string') {
            document.getElementById(step).classList.remove('hidden');
        } else {
            document.getElementById(`step-${step}`).classList.remove('hidden');
        }
        window.scrollTo(0, 0);
    };

    window.showStep = showStep;
});
