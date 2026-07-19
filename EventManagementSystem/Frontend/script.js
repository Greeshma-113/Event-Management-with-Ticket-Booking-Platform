/**
 * Event Management & Ticket Booking Platform - Client Engine
 * Integrates Fetch API with Django REST views.
 */

const API_BASE = 'http://127.0.0.1:8000';

// Global Session Utilities
function getCurrentUser() {
    const userStr = localStorage.getItem('currentUser');
    return userStr ? JSON.parse(userStr) : null;
}

function setCurrentUser(user) {
    localStorage.setItem('currentUser', JSON.stringify(user));
}

function logout() {
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';
}

// Global API fetcher helper
async function apiFetch(endpoint, method = 'GET', body = null) {
    const url = `${API_BASE}${endpoint}`;
    const options = {
        method: method,
        headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
        }
    };
    if (body) {
        options.body = JSON.stringify(body);
    }
    
    try {
        const response = await fetch(url, options);
        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.message || 'Something went wrong');
        }
        return result;
    } catch (error) {
        console.error(`API Error [${method} ${endpoint}]:`, error);
        throw error;
    }
}

// Dynamically inject navbar based on session
function initNavbar() {
    const navbarContainer = document.getElementById('navbar-container');
    if (!navbarContainer) return;

    const user = getCurrentUser();
    let navLinksHtml = `
        <li><a href="index.html" id="nav-home">Home</a></li>
        <li><a href="events.html" id="nav-events">Events</a></li>
    `;

    if (user) {
        if (user.role === 'admin') {
            navLinksHtml += `
                <li><a href="admin_dashboard.html" id="nav-admin">Admin Portal</a></li>
            `;
        } else if (user.role === 'organizer') {
            navLinksHtml += `
                <li><a href="organizer_dashboard.html" id="nav-organizer">Organizer Panel</a></li>
            `;
        } else {
            navLinksHtml += `
                <li><a href="user_dashboard.html" id="nav-dashboard">Dashboard</a></li>
                <li><a href="booking_history.html" id="nav-history">My Tickets</a></li>
            `;
        }
        navLinksHtml += `
            <li><span class="user-greeting" style="color: var(--primary); font-weight:600;">Hi, ${user.full_name.split(' ')[0]}</span></li>
            <li><button onclick="logout()" class="btn-nav">Logout</button></li>
        `;
    } else {
        navLinksHtml += `
            <li><a href="login.html" class="btn-nav" style="border-color: var(--primary); color: var(--primary);">Login</a></li>
            <li><a href="register.html" class="btn btn-primary" style="padding: 6px 14px; font-size: 0.85rem;">Register</a></li>
        `;
    }

    navbarContainer.innerHTML = `
        <div class="navbar glass">
            <a href="index.html" class="logo">
                <div class="logo-icon">E</div>
                <span>Event<span class="text-gradient">Pass</span></span>
            </a>
            <ul class="nav-links">
                ${navLinksHtml}
            </ul>
        </div>
    `;

    // Highlight current active tab
    const path = window.location.pathname;
    const page = path.split("/").pop();
    if (page === 'index.html' || page === '') {
        document.getElementById('nav-home')?.classList.add('active');
    } else if (page === 'events.html' || page === 'event_details.html') {
        document.getElementById('nav-events')?.classList.add('active');
    } else if (page === 'user_dashboard.html') {
        document.getElementById('nav-dashboard')?.classList.add('active');
    } else if (page === 'booking_history.html') {
        document.getElementById('nav-history')?.classList.add('active');
    } else if (page === 'organizer_dashboard.html') {
        document.getElementById('nav-organizer')?.classList.add('active');
    } else if (page === 'admin_dashboard.html') {
        document.getElementById('nav-admin')?.classList.add('active');
    }
}

// Show micro-notification messages
function showToast(message, type = 'success') {
    let toast = document.getElementById('toast-notification');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'toast-notification';
        toast.style.position = 'fixed';
        toast.style.bottom = '20px';
        toast.style.right = '20px';
        toast.style.padding = '12px 24px';
        toast.style.borderRadius = '8px';
        toast.style.zIndex = '9999';
        toast.style.color = '#fff';
        toast.style.fontWeight = '600';
        toast.style.fontFamily = 'var(--font-head)';
        toast.style.transition = 'all 0.3s ease';
        document.body.appendChild(toast);
    }
    
    if (type === 'success') {
        toast.style.background = 'var(--success)';
        toast.style.boxShadow = '0 0 15px var(--success-glow)';
    } else if (type === 'error') {
        toast.style.background = 'var(--danger)';
        toast.style.boxShadow = '0 0 15px var(--danger-glow)';
    } else {
        toast.style.background = 'var(--warning)';
        toast.style.boxShadow = '0 0 15px var(--warning-glow)';
    }

    toast.innerText = message;
    toast.style.opacity = '1';
    toast.style.transform = 'translateY(0)';

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(10px)';
    }, 4000);
}

// Helper to format Date strings
function formatDate(dateStr) {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateStr).toLocaleDateString('en-IN', options);
}

// ─────────────────────────────────────────────
// Page-specific Modules
// ─────────────────────────────────────────────

// HOME PAGE
async function initHome() {
    try {
        const res = await apiFetch('/events/');
        const events = res.data || [];
        
        // Populate featured events (first 3 events)
        const featuredContainer = document.getElementById('featured-events-container');
        if (featuredContainer) {
            featuredContainer.innerHTML = '';
            if (events.length === 0) {
                featuredContainer.innerHTML = '<p class="text-muted">No upcoming events listed at the moment.</p>';
            } else {
                events.slice(0, 3).forEach(ev => {
                    featuredContainer.appendChild(createEventCard(ev));
                });
            }
        }
    } catch (e) {
        showToast('Failed to load events.', 'error');
    }
}

// Create an Event Card Element
function createEventCard(ev) {
    const card = document.createElement('div');
    card.className = 'event-card glass';
    
    // Choose icons based on categories
    let iconClass = 'fa-calendar';
    if (ev.category === 'Music Concert') iconClass = 'fa-music';
    else if (ev.category === 'Workshop') iconClass = 'fa-tools';
    else if (ev.category === 'Conference') iconClass = 'fa-users';
    else if (ev.category === 'Seminar') iconClass = 'fa-chalkboard-teacher';
    else if (ev.category === 'Sports') iconClass = 'fa-running';
    else if (ev.category === 'Comedy Show') iconClass = 'fa-laugh';
    else if (ev.category === 'Cultural Event') iconClass = 'fa-theater-masks';

    card.innerHTML = `
        <div class="event-poster">
            <div class="poster-placeholder">
                <i class="fas ${iconClass}"></i>
            </div>
            <span class="event-category-badge">${ev.category}</span>
        </div>
        <div class="event-card-content">
            <h3>${ev.event_name}</h3>
            <div class="event-card-meta">
                <div><i class="far fa-calendar-alt"></i> ${formatDate(ev.event_date)} at ${ev.event_time}</div>
                <div><i class="fas fa-map-marker-alt"></i> ${ev.venue}</div>
                <div><i class="fas fa-ticket-alt"></i> ${ev.available_tickets} tickets left</div>
            </div>
            <div class="event-card-footer">
                <div class="ticket-price-display">₹${ev.ticket_price} <span>/ ticket</span></div>
                <a href="event_details.html?id=${ev.event_id}" class="btn btn-primary" style="padding: 8px 16px; font-size:0.85rem;">Book Now</a>
            </div>
        </div>
    `;
    return card;
}

// EVENTS PAGE WITH FILTER & SEARCH
let allEventsList = [];
async function initEvents() {
    const searchInput = document.getElementById('search-input');
    const categorySelect = document.getElementById('category-select');
    
    try {
        const res = await apiFetch('/events/');
        allEventsList = res.data || [];
        renderFilteredEvents();

        // Bind filter event listeners
        if (searchInput) {
            searchInput.addEventListener('input', renderFilteredEvents);
        }
        if (categorySelect) {
            categorySelect.addEventListener('change', renderFilteredEvents);
        }
        
        // Handle quick links from categories section
        const urlParams = new URLSearchParams(window.location.search);
        const preCat = urlParams.get('category');
        if (preCat && categorySelect) {
            categorySelect.value = preCat;
            renderFilteredEvents();
        }
    } catch (e) {
        showToast('Failed to load events.', 'error');
    }
}

function renderFilteredEvents() {
    const grid = document.getElementById('events-page-grid');
    if (!grid) return;

    const query = document.getElementById('search-input')?.value.toLowerCase() || '';
    const selectedCategory = document.getElementById('category-select')?.value || '';

    const filtered = allEventsList.filter(ev => {
        const matchesQuery = ev.event_name.toLowerCase().includes(query) || ev.venue.toLowerCase().includes(query);
        const matchesCategory = selectedCategory === '' || ev.category === selectedCategory;
        return matchesQuery && matchesCategory;
    });

    grid.innerHTML = '';
    if (filtered.length === 0) {
        grid.innerHTML = '<div style="grid-column: 1/-1; text-align:center; padding: 4rem 0;" class="text-muted"><i class="fas fa-search" style="font-size:3rem; margin-bottom:1rem; display:block;"></i>No events match your criteria. Try another search!</div>';
    } else {
        filtered.forEach(ev => {
            grid.appendChild(createEventCard(ev));
        });
    }
}

// QUICK FILTER FROM CATEGORY CARD (INDEX PAGE)
function filterCategory(catName) {
    window.location.href = `events.html?category=${encodeURIComponent(catName)}`;
}

// EVENT DETAILS PAGE
let activeEvent = null;
async function initEventDetails() {
    const urlParams = new URLSearchParams(window.location.search);
    const eventId = urlParams.get('id');
    if (!eventId) {
        window.location.href = 'events.html';
        return;
    }

    try {
        // Fetch Event Details
        const res = await apiFetch('/events/');
        const events = res.data || [];
        activeEvent = events.find(e => e.event_id == eventId);

        if (!activeEvent) {
            showToast('Event not found.', 'error');
            setTimeout(() => window.location.href = 'events.html', 2000);
            return;
        }

        // Render details
        document.getElementById('detail-title').innerText = activeEvent.event_name;
        document.getElementById('detail-category').innerText = activeEvent.category;
        document.getElementById('detail-date').innerText = formatDate(activeEvent.event_date);
        document.getElementById('detail-time').innerText = activeEvent.event_time;
        document.getElementById('detail-venue').innerText = activeEvent.venue;
        document.getElementById('detail-organizer').innerText = activeEvent.organizer_name;
        document.getElementById('detail-price').innerText = `₹${activeEvent.ticket_price}`;
        document.getElementById('detail-avail').innerText = `${activeEvent.available_tickets} tickets remaining`;
        
        // Details fields description and venue location
        document.getElementById('detail-desc').innerText = `${activeEvent.event_name} is a premier ${activeEvent.category} event organized by ${activeEvent.organizer_name}. Join us on ${formatDate(activeEvent.event_date)} at ${activeEvent.event_time} for an unforgettable experience at ${activeEvent.venue}. Save your spot today before tickets sell out!`;
        document.getElementById('detail-venue-info').innerHTML = `
            <strong>Venue:</strong> ${activeEvent.venue}<br>
            <strong>City:</strong> ${activeEvent.venue.includes('Bangalore') ? 'Bangalore' : activeEvent.venue.includes('Cyber') ? 'Hyderabad' : 'Mumbai'}<br>
            <strong>Directions:</strong> Access via main city transit routes. Secure parking is available on-site.
        `;

        // Handle book ticket button click
        const bookBtn = document.getElementById('book-now-trigger');
        if (bookBtn) {
            bookBtn.onclick = () => {
                const user = getCurrentUser();
                if (!user) {
                    showToast('Please login to book tickets.', 'warning');
                    setTimeout(() => window.location.href = 'login.html', 1500);
                } else if (user.role === 'admin' || user.role === 'organizer') {
                    showToast('Administrators and organizers cannot book tickets.', 'warning');
                } else {
                    window.location.href = `booking.html?id=${activeEvent.event_id}`;
                }
            };
        }

        // Fetch & Load reviews
        loadEventReviews(eventId);

    } catch (e) {
        showToast('Failed to load event details.', 'error');
    }
}

// REVIEWS UTILITIES
let selectedReviewRating = 5;
async function loadEventReviews(eventId) {
    const list = document.getElementById('reviews-list');
    const scoreVal = document.getElementById('avg-score');
    const starsCont = document.getElementById('avg-stars');

    if (!list) return;

    try {
        const res = await apiFetch(`/events/${eventId}/reviews/`);
        const reviews = res.data || [];
        
        list.innerHTML = '';
        if (reviews.length === 0) {
            list.innerHTML = '<p class="text-muted">No reviews yet. Be the first to leave one!</p>';
            scoreVal.innerText = '0.0';
            starsCont.innerHTML = '<i class="far fa-star"></i>'.repeat(5);
        } else {
            // Calculate Average Rating
            const sum = reviews.reduce((acc, curr) => acc + curr.rating, 0);
            const avg = (sum / reviews.length).toFixed(1);
            scoreVal.innerText = avg;
            
            // Build average stars
            const fullStars = Math.round(avg);
            starsCont.innerHTML = '<i class="fas fa-star"></i>'.repeat(fullStars) + '<i class="far fa-star"></i>'.repeat(5 - fullStars);

            // Populate list
            reviews.forEach(rev => {
                const item = document.createElement('div');
                item.className = 'review-item';
                item.innerHTML = `
                    <div class="review-item-header">
                        <span class="review-user">${rev.user_name}</span>
                        <span class="review-stars" style="color: var(--warning);">${'<i class="fas fa-star"></i>'.repeat(rev.rating)}</span>
                    </div>
                    <p style="font-size:0.92rem; color: var(--text-muted);">${rev.comment}</p>
                `;
                list.appendChild(item);
            });
        }
    } catch (e) {
        console.error('Failed to load reviews:', e);
    }
}

function setReviewStarRating(rating) {
    selectedReviewRating = rating;
    const stars = document.querySelectorAll('.star-rating-select i');
    stars.forEach((star, idx) => {
        if (idx < rating) {
            star.classList.add('selected');
        } else {
            star.classList.remove('selected');
        }
    });
}

async function submitReview(e) {
    e.preventDefault();
    const user = getCurrentUser();
    if (!user) {
        showToast('Please login to post a review.', 'warning');
        return;
    }

    const comment = document.getElementById('review-comment-input').value;
    const urlParams = new URLSearchParams(window.location.search);
    const eventId = urlParams.get('id');

    if (!comment) return;

    try {
        await apiFetch(`/events/${eventId}/reviews/`, 'POST', {
            user_name: user.full_name,
            rating: selectedReviewRating,
            comment: comment
        });
        showToast('Review submitted successfully!');
        document.getElementById('review-comment-input').value = '';
        setReviewStarRating(5);
        loadEventReviews(eventId);
    } catch (err) {
        showToast('Failed to post review.', 'error');
    }
}

// TICKET BOOKING PAGE WITH SEATING GRID
let selectedSeats = [];
async function initBooking() {
    const user = getCurrentUser();
    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    const urlParams = new URLSearchParams(window.location.search);
    const eventId = urlParams.get('id');
    if (!eventId) {
        window.location.href = 'events.html';
        return;
    }

    try {
        // Fetch event details
        const res = await apiFetch('/events/');
        const events = res.data || [];
        activeEvent = events.find(e => e.event_id == eventId);

        if (!activeEvent) {
            showToast('Event not found.', 'error');
            return;
        }

        // Fill static fields
        document.getElementById('bk-event-name').innerText = activeEvent.event_name;
        document.getElementById('bk-user-name').innerText = user.full_name;
        document.getElementById('bk-ticket-price').innerText = `₹${activeEvent.ticket_price}`;

        // Get all confirmed/pending bookings for this event to calculate occupied seats
        const bkRes = await apiFetch('/bookings/');
        const bookings = bkRes.data || [];
        const eventBookings = bookings.filter(b => b.event_name === activeEvent.event_name && b.booking_status !== 'Cancelled');
        
        let occupiedSeats = [];
        eventBookings.forEach(b => {
            if (b.selected_seats) {
                occupiedSeats = occupiedSeats.concat(b.selected_seats.split(','));
            }
        });

        // Load visual seating grid (5 rows x 8 columns)
        const grid = document.getElementById('booking-seating-grid');
        if (grid) {
            grid.innerHTML = '';
            const rows = ['A', 'B', 'C', 'D', 'E'];
            for (let i = 0; i < 5; i++) {
                for (let j = 1; j <= 8; j++) {
                    const seatNum = `${rows[i]}${j}`;
                    const seat = document.createElement('div');
                    seat.className = 'seat';
                    seat.innerText = seatNum;
                    
                    if (occupiedSeats.includes(seatNum)) {
                        seat.classList.add('occupied');
                    } else {
                        seat.onclick = () => toggleSeatSelection(seat, seatNum);
                    }
                    grid.appendChild(seat);
                }
            }
        }
        updateBookingSummary();

    } catch (e) {
        showToast('Failed to initialize booking.', 'error');
    }
}

function toggleSeatSelection(seatElement, seatNum) {
    if (seatElement.classList.contains('selected')) {
        seatElement.classList.remove('selected');
        selectedSeats = selectedSeats.filter(s => s !== seatNum);
    } else {
        // Limit to available tickets
        if (selectedSeats.length >= activeEvent.available_tickets) {
            showToast('Cannot select more seats than available tickets.', 'warning');
            return;
        }
        seatElement.classList.add('selected');
        selectedSeats.push(seatNum);
    }
    updateBookingSummary();
}

function updateBookingSummary() {
    const count = selectedSeats.length;
    const total = count * parseFloat(activeEvent.ticket_price);
    
    document.getElementById('summary-seat-count').innerText = count;
    document.getElementById('summary-seat-numbers').innerText = count > 0 ? selectedSeats.join(', ') : 'None';
    document.getElementById('summary-total-amount').innerText = `₹${total}`;
    
    // Disable/enable confirmation button
    const confirmBtn = document.getElementById('confirm-booking-btn');
    if (confirmBtn) {
        confirmBtn.disabled = count === 0;
    }
}

async function processBookingConfirmation() {
    const user = getCurrentUser();
    if (!user) return;

    if (selectedSeats.length === 0) {
        showToast('Please select at least one seat.', 'warning');
        return;
    }

    const total = selectedSeats.length * parseFloat(activeEvent.ticket_price);
    const bookingDate = new Date().toISOString().split('T')[0];

    const bookingPayload = {
        user_name: user.full_name,
        event_name: activeEvent.event_name,
        booking_date: bookingDate,
        number_of_tickets: selectedSeats.length,
        total_amount: total,
        booking_status: 'Pending', // Keeps status pending until successful transaction completes
        selected_seats: selectedSeats.join(',')
    };

    try {
        const res = await apiFetch('/bookings/add/', 'POST', bookingPayload);
        const bookingInfo = res.data;
        showToast('Ticket reserved! Redirecting to payment screen...', 'success');
        
        // Save current booking details in local storage for payment processing page
        localStorage.setItem('pendingBooking', JSON.stringify(bookingInfo));
        setTimeout(() => window.location.href = 'payment.html', 1500);
    } catch (err) {
        showToast(err.message || 'Booking reservation failed.', 'error');
    }
}

// PAYMENT PAGE
async function initPayment() {
    const bookingStr = localStorage.getItem('pendingBooking');
    if (!bookingStr) {
        window.location.href = 'events.html';
        return;
    }

    const booking = JSON.parse(bookingStr);
    
    document.getElementById('pay-booking-id').innerText = booking.booking_id;
    document.getElementById('pay-event-name').innerText = booking.event_name;
    document.getElementById('pay-tickets-count').innerText = `${booking.number_of_tickets} ticket(s) - Seats [${booking.selected_seats}]`;
    document.getElementById('pay-amount').innerText = `₹${booking.total_amount}`;
}

function selectPaymentMethod(cardElement, method) {
    // Clear selection
    const cards = document.querySelectorAll('.payment-method-card');
    cards.forEach(c => c.classList.remove('active'));
    
    cardElement.classList.add('active');
    cardElement.querySelector('input[type="radio"]').checked = true;
}

async function processPaymentTransaction() {
    const bookingStr = localStorage.getItem('pendingBooking');
    if (!bookingStr) return;
    
    const booking = JSON.parse(bookingStr);
    const user = getCurrentUser();

    // Check payment method selection
    const selectedRadio = document.querySelector('input[name="pay_method"]:checked');
    if (!selectedRadio) {
        showToast('Please select a payment method.', 'warning');
        return;
    }
    
    const method = selectedRadio.value;
    const txnId = 'TXN' + Math.floor(100000000 + Math.random() * 900000000);
    const paymentDate = new Date().toISOString().split('T')[0];

    const paymentPayload = {
        booking_id: booking.booking_id,
        user_name: user.full_name,
        amount: booking.total_amount,
        payment_method: method,
        payment_status: 'Success',
        transaction_id: txnId,
        payment_date: paymentDate
    };

    try {
        // Submit Payment details
        await apiFetch('/payments/add/', 'POST', paymentPayload);
        
        // Update the booking status in the backend to 'Confirmed'
        await apiFetch(`/bookings/update/${booking.booking_id}/`, 'PUT', {
            booking_status: 'Confirmed'
        });

        showToast('Payment successful! Your ticket is confirmed.', 'success');
        localStorage.removeItem('pendingBooking');
        
        // Redirect to booking history to see QR ticket stub
        setTimeout(() => window.location.href = 'booking_history.html', 2000);
    } catch (e) {
        showToast(e.message || 'Payment transaction failed.', 'error');
    }
}

// BOOKING HISTORY PAGE
async function initBookingHistory() {
    const user = getCurrentUser();
    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    try {
        const bkRes = await apiFetch('/bookings/');
        const paymentsRes = await apiFetch('/payments/');
        const bookings = bkRes.data || [];
        const payments = paymentsRes.data || [];
        
        // Filter for this user
        const userBookings = bookings.filter(b => b.user_name === user.full_name);
        
        // Sort bookings by date descending
        userBookings.sort((a, b) => new Date(b.booking_date) - new Date(a.booking_date));

        const upcomingContainer = document.getElementById('upcoming-tickets');
        const pastContainer = document.getElementById('past-tickets');
        
        if (upcomingContainer && pastContainer) {
            upcomingContainer.innerHTML = '';
            pastContainer.innerHTML = '';
            
            const today = new Date('2026-07-19'); // Set base date as per current state
            
            let upcomingCount = 0;
            let pastCount = 0;

            userBookings.forEach(bk => {
                const bkDate = new Date(bk.booking_date);
                const isUpcoming = bkDate >= today && bk.booking_status !== 'Cancelled';
                
                // Find matching payment record
                const payment = payments.find(p => p.booking_id == bk.booking_id);
                const payStatus = payment ? payment.payment_status : 'Pending';

                const ticketCard = document.createElement('div');
                ticketCard.className = 'ticket-card glass';
                
                // QR code data
                const qrData = `BOOKING:${bk.booking_id}|USER:${bk.user_name}|EVENT:${bk.event_name}|SEATS:${bk.selected_seats}`;
                const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(qrData)}`;

                ticketCard.innerHTML = `
                    <div class="ticket-main">
                        <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                            <div>
                                <span class="badge ${bk.booking_status === 'Confirmed' ? 'badge-confirmed' : bk.booking_status === 'Pending' ? 'badge-pending' : 'badge-cancelled'}">${bk.booking_status}</span>
                                <span class="badge ${payStatus === 'Success' ? 'badge-success' : payStatus === 'Pending' ? 'badge-pending' : 'badge-failed'}" style="margin-left: 8px;">Payment: ${payStatus}</span>
                            </div>
                            <span style="font-size:0.85rem; color:var(--text-muted);">ID: #${bk.booking_id}</span>
                        </div>
                        <h2 style="font-size:1.5rem; margin-top:8px;">${bk.event_name}</h2>
                        <div class="event-card-meta" style="margin-bottom:0;">
                            <div><i class="far fa-calendar-alt"></i> ${formatDate(bk.booking_date)}</div>
                            <div><i class="fas fa-couch"></i> Seats: <strong>${bk.selected_seats || 'General'}</strong> (${bk.number_of_tickets} tickets)</div>
                            <div><i class="fas fa-wallet"></i> Total Paid: <strong>₹${bk.total_amount}</strong></div>
                        </div>
                        ${bk.booking_status === 'Confirmed' ? `
                            <div style="margin-top: 10px;">
                                <button onclick="cancelBookingAction(${bk.booking_id})" class="btn btn-secondary" style="padding: 6px 12px; font-size: 0.8rem; border-color:var(--danger); color:var(--danger);">Cancel Tickets</button>
                            </div>
                        ` : ''}
                    </div>
                    <div class="ticket-stub">
                        <div class="qr-code-box">
                            <img src="${qrUrl}" alt="Ticket QR Code">
                        </div>
                        <span style="font-size: 0.75rem; color: var(--text-muted); font-weight:600;">SCAN FOR ENTRY</span>
                    </div>
                `;

                if (isUpcoming) {
                    upcomingContainer.appendChild(ticketCard);
                    upcomingCount++;
                } else {
                    pastContainer.appendChild(ticketCard);
                    pastCount++;
                }
            });

            if (upcomingCount === 0) {
                upcomingContainer.innerHTML = '<p class="text-muted" style="text-align:center; padding: 2rem 0;">No upcoming event bookings.</p>';
            }
            if (pastCount === 0) {
                pastContainer.innerHTML = '<p class="text-muted" style="text-align:center; padding: 2rem 0;">No past bookings history.</p>';
            }
        }
    } catch (e) {
        showToast('Failed to load booking history.', 'error');
    }
}

async function cancelBookingAction(id) {
    if (!confirm('Are you sure you want to cancel this booking? This will cancel your ticket reservation.')) return;
    
    try {
        await apiFetch(`/bookings/update/${id}/`, 'PUT', {
            booking_status: 'Cancelled'
        });
        
        // Also cancel matching payment if exists
        const payRes = await apiFetch('/payments/');
        const matchPay = (payRes.data || []).find(p => p.booking_id == id);
        if (matchPay) {
            await apiFetch(`/payments/update/${matchPay.payment_id}/`, 'PUT', {
                payment_status: 'Failed'
            });
        }

        showToast('Booking cancelled successfully.');
        initBookingHistory();
    } catch (err) {
        showToast('Failed to cancel booking.', 'error');
    }
}

function switchHistoryTab(tabName) {
    const tabs = document.querySelectorAll('.tab-btn');
    tabs.forEach(t => t.classList.remove('active'));
    
    document.getElementById(`tab-btn-${tabName}`).classList.add('active');
    
    if (tabName === 'upcoming') {
        document.getElementById('upcoming-tickets').style.display = 'flex';
        document.getElementById('past-tickets').style.display = 'none';
    } else {
        document.getElementById('upcoming-tickets').style.display = 'none';
        document.getElementById('past-tickets').style.display = 'flex';
    }
}

// USER DASHBOARD
async function initUserDashboard() {
    const user = getCurrentUser();
    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    document.getElementById('user-welcome-name').innerText = user.full_name;
    document.getElementById('user-location').innerText = user.city;

    try {
        const bkRes = await apiFetch('/bookings/');
        const paymentsRes = await apiFetch('/payments/');
        const bookings = bkRes.data || [];
        const payments = paymentsRes.data || [];

        const userBookings = bookings.filter(b => b.user_name === user.full_name);
        const userPayments = payments.filter(p => p.user_name === user.full_name && p.payment_status === 'Success');
        
        // Compute statistics
        const totalBookings = userBookings.length;
        
        const today = new Date('2026-07-19');
        const upcomingBookings = userBookings.filter(b => new Date(b.booking_date) >= today && b.booking_status === 'Confirmed');
        const totalUpcoming = upcomingBookings.length;
        
        const totalSpent = userPayments.reduce((acc, curr) => acc + curr.amount, 0);

        document.getElementById('stat-total-bookings').innerText = totalBookings;
        document.getElementById('stat-upcoming-events').innerText = totalUpcoming;
        document.getElementById('stat-total-spent').innerText = `₹${totalSpent}`;

        // Notifications/Reminder Banner (Event occurring within 30 days)
        const reminderContainer = document.getElementById('dashboard-reminder-area');
        if (reminderContainer) {
            reminderContainer.innerHTML = '';
            
            // Look for closest upcoming event within 30 days
            const thirtyDaysLater = new Date();
            thirtyDaysLater.setDate(today.getDate() + 30);
            
            const closeEvents = upcomingBookings.filter(b => {
                const d = new Date(b.booking_date);
                return d >= today && d <= thirtyDaysLater;
            });

            if (closeEvents.length > 0) {
                closeEvents.sort((a, b) => new Date(a.booking_date) - new Date(b.booking_date));
                const nextEvent = closeEvents[0];
                const daysLeft = Math.ceil((new Date(nextEvent.booking_date) - today) / (1000 * 60 * 60 * 24));
                
                reminderContainer.innerHTML = `
                    <div class="reminder-banner">
                        <i class="fas fa-bell"></i>
                        <div>
                            <strong>Upcoming Event Reminder:</strong> "${nextEvent.event_name}" is in ${daysLeft} days (${formatDate(nextEvent.booking_date)}). Don't forget your tickets!
                        </div>
                    </div>
                `;
            }
        }

        // Render mini-tables
        const bookingsBody = document.getElementById('user-dashboard-bookings-body');
        if (bookingsBody) {
            bookingsBody.innerHTML = '';
            if (userBookings.length === 0) {
                bookingsBody.innerHTML = '<tr><td colspan="4" class="text-muted" style="text-align:center;">No bookings found.</td></tr>';
            } else {
                userBookings.slice(0, 5).forEach(b => {
                    bookingsBody.innerHTML += `
                        <tr>
                            <td>#${b.booking_id}</td>
                            <td><strong>${b.event_name}</strong></td>
                            <td>${formatDate(b.booking_date)}</td>
                            <td><span class="badge ${b.booking_status === 'Confirmed' ? 'badge-confirmed' : b.booking_status === 'Pending' ? 'badge-pending' : 'badge-cancelled'}">${b.booking_status}</span></td>
                        </tr>
                    `;
                });
            }
        }

        const paymentsBody = document.getElementById('user-dashboard-payments-body');
        if (paymentsBody) {
            paymentsBody.innerHTML = '';
            if (userPayments.length === 0) {
                paymentsBody.innerHTML = '<tr><td colspan="4" class="text-muted" style="text-align:center;">No payment receipts found.</td></tr>';
            } else {
                userPayments.slice(0, 5).forEach(p => {
                    paymentsBody.innerHTML += `
                        <tr>
                            <td>${p.transaction_id}</td>
                            <td>₹${p.amount}</td>
                            <td>${p.payment_method}</td>
                            <td>${formatDate(p.payment_date)}</td>
                        </tr>
                    `;
                });
            }
        }

    } catch (e) {
        showToast('Failed to load user dashboard.', 'error');
    }
}

// ORGANIZER DASHBOARD
async function initOrganizerDashboard() {
    const user = getCurrentUser();
    if (!user || user.role !== 'organizer') {
        window.location.href = 'login.html';
        return;
    }

    try {
        const eventsRes = await apiFetch('/events/');
        const bookingsRes = await apiFetch('/bookings/');
        const allEvents = eventsRes.data || [];
        const allBookings = bookingsRes.data || [];

        // Filter events created by this organizer (simplified for this model)
        const orgEvents = allEvents.filter(e => e.organizer_name === user.full_name);
        
        // Computations
        const totalEvents = orgEvents.length;
        
        let ticketsSold = 0;
        let revenueGenerated = 0;

        orgEvents.forEach(e => {
            const evBookings = allBookings.filter(b => b.event_name === e.event_name && b.booking_status === 'Confirmed');
            evBookings.forEach(b => {
                ticketsSold += b.number_of_tickets;
                revenueGenerated += b.total_amount;
            });
        });

        document.getElementById('org-total-events').innerText = totalEvents;
        document.getElementById('org-tickets-sold').innerText = ticketsSold;
        document.getElementById('org-revenue').innerText = `₹${revenueGenerated}`;

        // Populate Organizer Events table
        const tbody = document.getElementById('org-events-body');
        if (tbody) {
            tbody.innerHTML = '';
            if (orgEvents.length === 0) {
                tbody.innerHTML = '<tr><td colspan="6" class="text-muted" style="text-align:center;">No events created yet.</td></tr>';
            } else {
                orgEvents.forEach(e => {
                    tbody.innerHTML += `
                        <tr>
                            <td>#${e.event_id}</td>
                            <td><strong>${e.event_name}</strong></td>
                            <td>${e.category}</td>
                            <td>${formatDate(e.event_date)} at ${e.event_time}</td>
                            <td>₹${e.ticket_price}</td>
                            <td>${e.available_tickets}</td>
                        </tr>
                    `;
                });
            }
        }

    } catch (e) {
        showToast('Failed to load organizer dashboard.', 'error');
    }
}

function openAddEventModal() {
    document.getElementById('add-event-modal').classList.add('active');
}

function closeAddEventModal() {
    document.getElementById('add-event-modal').classList.remove('active');
}

async function handleAddEventSubmit(e) {
    e.preventDefault();
    const user = getCurrentUser();

    const name = document.getElementById('evt-name').value;
    const cat = document.getElementById('evt-category').value;
    const date = document.getElementById('evt-date').value;
    const time = document.getElementById('evt-time').value;
    const venue = document.getElementById('evt-venue').value;
    const price = parseFloat(document.getElementById('evt-price').value);
    const capacity = parseInt(document.getElementById('evt-capacity').value);

    const payload = {
        event_name: name,
        category: cat,
        organizer_name: user.full_name,
        event_date: date,
        event_time: time,
        venue: venue,
        ticket_price: price,
        available_tickets: capacity
    };

    try {
        await apiFetch('/events/add/', 'POST', payload);
        showToast('Event created successfully!');
        closeAddEventModal();
        initOrganizerDashboard();
        // Clear inputs
        document.getElementById('add-event-form').reset();
    } catch (err) {
        showToast('Failed to create event.', 'error');
    }
}

// ADMIN DASHBOARD
let activeAdminTab = 'users';
async function initAdminDashboard() {
    const user = getCurrentUser();
    if (!user || user.role !== 'admin') {
        window.location.href = 'login.html';
        return;
    }
    loadAdminData();
}

function switchAdminTab(tabName) {
    activeAdminTab = tabName;
    const btns = document.querySelectorAll('.admin-tab-btn');
    btns.forEach(b => b.classList.remove('active'));
    
    // Highlight active tab
    const activeBtn = Array.from(btns).find(b => b.getAttribute('onclick').includes(tabName));
    if (activeBtn) activeBtn.classList.add('active');

    loadAdminData();
}

async function loadAdminData() {
    const container = document.getElementById('admin-table-container');
    const addBtn = document.getElementById('admin-add-new-btn');
    
    if (!container) return;
    
    container.innerHTML = '<p class="text-muted" style="text-align:center; padding: 2rem;">Loading data...</p>';

    try {
        if (activeAdminTab === 'users') {
            addBtn.style.display = 'inline-flex';
            addBtn.innerHTML = '<i class="fas fa-plus"></i> Add User';
            addBtn.onclick = () => openAdminCrudModal('user', 'add');
            
            const res = await apiFetch('/users/');
            const users = res.data || [];
            
            let html = `
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>User ID</th>
                            <th>Full Name</th>
                            <th>Email Address</th>
                            <th>Phone Number</th>
                            <th>City</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
            `;
            if (users.length === 0) {
                html += '<tr><td colspan="6" style="text-align:center;">No users registered.</td></tr>';
            } else {
                users.forEach(u => {
                    html += `
                        <tr>
                            <td>#${u.user_id}</td>
                            <td><strong>${u.full_name}</strong></td>
                            <td>${u.email}</td>
                            <td>${u.phone}</td>
                            <td>${u.city}</td>
                            <td class="actions-cell">
                                <button class="btn-icon edit" onclick="openAdminCrudModal('user', 'edit', ${u.user_id})"><i class="fas fa-pencil-alt"></i></button>
                                <button class="btn-icon delete" onclick="deleteAdminRecord('user', ${u.user_id})"><i class="fas fa-trash-alt"></i></button>
                            </td>
                        </tr>
                    `;
                });
            }
            html += '</tbody></table>';
            container.innerHTML = html;

        } else if (activeAdminTab === 'events') {
            addBtn.style.display = 'inline-flex';
            addBtn.innerHTML = '<i class="fas fa-plus"></i> Add Event';
            addBtn.onclick = () => openAdminCrudModal('event', 'add');
            
            const res = await apiFetch('/events/');
            const events = res.data || [];
            
            let html = `
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Event ID</th>
                            <th>Event Name</th>
                            <th>Category</th>
                            <th>Organizer</th>
                            <th>Date / Time</th>
                            <th>Price</th>
                            <th>Available</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
            `;
            if (events.length === 0) {
                html += '<tr><td colspan="8" style="text-align:center;">No events listed.</td></tr>';
            } else {
                events.forEach(e => {
                    html += `
                        <tr>
                            <td>#${e.event_id}</td>
                            <td><strong>${e.event_name}</strong></td>
                            <td>${e.category}</td>
                            <td>${e.organizer_name}</td>
                            <td>${formatDate(e.event_date)} at ${e.event_time}</td>
                            <td>₹${e.ticket_price}</td>
                            <td>${e.available_tickets}</td>
                            <td class="actions-cell">
                                <button class="btn-icon edit" onclick="openAdminCrudModal('event', 'edit', ${e.event_id})"><i class="fas fa-pencil-alt"></i></button>
                                <button class="btn-icon delete" onclick="deleteAdminRecord('event', ${e.event_id})"><i class="fas fa-trash-alt"></i></button>
                            </td>
                        </tr>
                    `;
                });
            }
            html += '</tbody></table>';
            container.innerHTML = html;

        } else if (activeAdminTab === 'venues') {
            addBtn.style.display = 'inline-flex';
            addBtn.innerHTML = '<i class="fas fa-plus"></i> Add Venue';
            addBtn.onclick = () => openAdminCrudModal('venue', 'add');
            
            const res = await apiFetch('/venues/');
            const venues = res.data || [];
            
            let html = `
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Venue ID</th>
                            <th>Venue Name</th>
                            <th>Location</th>
                            <th>City</th>
                            <th>Capacity</th>
                            <th>Contact Person</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
            `;
            if (venues.length === 0) {
                html += '<tr><td colspan="7" style="text-align:center;">No venues registered.</td></tr>';
            } else {
                venues.forEach(v => {
                    html += `
                        <tr>
                            <td>#${v.venue_id}</td>
                            <td><strong>${v.venue_name}</strong></td>
                            <td>${v.location}</td>
                            <td>${v.city}</td>
                            <td>${v.capacity}</td>
                            <td>${v.contact_person}</td>
                            <td class="actions-cell">
                                <button class="btn-icon edit" onclick="openAdminCrudModal('venue', 'edit', ${v.venue_id})"><i class="fas fa-pencil-alt"></i></button>
                                <button class="btn-icon delete" onclick="deleteAdminRecord('venue', ${v.venue_id})"><i class="fas fa-trash-alt"></i></button>
                            </td>
                        </tr>
                    `;
                });
            }
            html += '</tbody></table>';
            container.innerHTML = html;

        } else if (activeAdminTab === 'bookings') {
            addBtn.style.display = 'none'; // Bookings are only created via frontend seating flow
            
            const res = await apiFetch('/bookings/');
            const bookings = res.data || [];
            
            let html = `
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Booking ID</th>
                            <th>User Name</th>
                            <th>Event Name</th>
                            <th>Booking Date</th>
                            <th>Seats</th>
                            <th>Tickets</th>
                            <th>Total Amount</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
            `;
            if (bookings.length === 0) {
                html += '<tr><td colspan="9" style="text-align:center;">No bookings recorded.</td></tr>';
            } else {
                bookings.forEach(b => {
                    html += `
                        <tr>
                            <td>#${b.booking_id}</td>
                            <td><strong>${b.user_name}</strong></td>
                            <td>${b.event_name}</td>
                            <td>${formatDate(b.booking_date)}</td>
                            <td>${b.selected_seats || 'N/A'}</td>
                            <td>${b.number_of_tickets}</td>
                            <td>₹${b.total_amount}</td>
                            <td><span class="badge ${b.booking_status === 'Confirmed' ? 'badge-confirmed' : b.booking_status === 'Pending' ? 'badge-pending' : 'badge-cancelled'}">${b.booking_status}</span></td>
                            <td class="actions-cell">
                                <button class="btn-icon edit" onclick="openAdminCrudModal('booking', 'edit', ${b.booking_id})"><i class="fas fa-pencil-alt"></i></button>
                                <button class="btn-icon delete" onclick="deleteAdminRecord('booking', ${b.booking_id})"><i class="fas fa-trash-alt"></i></button>
                            </td>
                        </tr>
                    `;
                });
            }
            html += '</tbody></table>';
            container.innerHTML = html;

        } else if (activeAdminTab === 'payments') {
            addBtn.style.display = 'none'; // Payments are created via transaction flow
            
            const res = await apiFetch('/payments/');
            const payments = res.data || [];
            
            let html = `
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Payment ID</th>
                            <th>Booking ID</th>
                            <th>User Name</th>
                            <th>Amount</th>
                            <th>Method</th>
                            <th>Status</th>
                            <th>Transaction ID</th>
                            <th>Date</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
            `;
            if (payments.length === 0) {
                html += '<tr><td colspan="9" style="text-align:center;">No payments processed.</td></tr>';
            } else {
                payments.forEach(p => {
                    html += `
                        <tr>
                            <td>#${p.payment_id}</td>
                            <td>#${p.booking_id}</td>
                            <td><strong>${p.user_name}</strong></td>
                            <td>₹${p.amount}</td>
                            <td>${p.payment_method}</td>
                            <td><span class="badge ${p.payment_status === 'Success' ? 'badge-success' : p.payment_status === 'Pending' ? 'badge-pending' : 'badge-failed'}">${p.payment_status}</span></td>
                            <td><code>${p.transaction_id}</code></td>
                            <td>${formatDate(p.payment_date)}</td>
                            <td class="actions-cell">
                                <button class="btn-icon edit" onclick="openAdminCrudModal('payment', 'edit', ${p.payment_id})"><i class="fas fa-pencil-alt"></i></button>
                                <button class="btn-icon delete" onclick="deleteAdminRecord('payment', ${p.payment_id})"><i class="fas fa-trash-alt"></i></button>
                            </td>
                        </tr>
                    `;
                });
            }
            html += '</tbody></table>';
            container.innerHTML = html;
        }
    } catch (err) {
        container.innerHTML = `<p class="text-muted" style="text-align:center; padding: 2rem; color:var(--danger);">Failed to load admin dataset: ${err.message}</p>`;
    }
}

// ADMIN CRUD UTILITIES
let activeCrudType = '';
let activeCrudMode = '';
let activeCrudRecordId = null;

async function openAdminCrudModal(type, mode, recordId = null) {
    activeCrudType = type;
    activeCrudMode = mode;
    activeCrudRecordId = recordId;

    const modal = document.getElementById('admin-crud-modal');
    const title = document.getElementById('crud-modal-title');
    const formFields = document.getElementById('crud-modal-fields');

    title.innerText = `${mode === 'add' ? 'Create' : 'Edit'} ${type.charAt(0).toUpperCase() + type.slice(1)}`;
    formFields.innerHTML = '';

    let record = null;
    if (mode === 'edit' && recordId) {
        try {
            if (type === 'user') {
                const res = await apiFetch('/users/');
                record = (res.data || []).find(u => u.user_id == recordId);
            } else if (type === 'event') {
                const res = await apiFetch('/events/');
                record = (res.data || []).find(e => e.event_id == recordId);
            } else if (type === 'venue') {
                const res = await apiFetch('/venues/');
                record = (res.data || []).find(v => v.venue_id == recordId);
            } else if (type === 'booking') {
                const res = await apiFetch('/bookings/');
                record = (res.data || []).find(b => b.booking_id == recordId);
            } else if (type === 'payment') {
                const res = await apiFetch('/payments/');
                record = (res.data || []).find(p => p.payment_id == recordId);
            }
        } catch (e) {
            showToast('Failed to fetch record details.', 'error');
            return;
        }
    }

    // Populate Fields
    if (type === 'user') {
        formFields.innerHTML = `
            <div class="form-group">
                <label>Full Name</label>
                <input type="text" id="crud-user-name" value="${record ? record.full_name : ''}" required>
            </div>
            <div class="form-group">
                <label>Email Address</label>
                <input type="email" id="crud-user-email" value="${record ? record.email : ''}" required>
            </div>
            <div class="form-group">
                <label>Phone Number</label>
                <input type="text" id="crud-user-phone" value="${record ? record.phone : ''}" required>
            </div>
            <div class="form-group">
                <label>City</label>
                <input type="text" id="crud-user-city" value="${record ? record.city : ''}" required>
            </div>
            <div class="form-group">
                <label>Password</label>
                <input type="password" id="crud-user-pass" placeholder="${record ? 'Leave blank to keep current' : ''}" ${record ? '' : 'required'}>
            </div>
        `;
    } else if (type === 'event') {
        formFields.innerHTML = `
            <div class="form-group">
                <label>Event Name</label>
                <input type="text" id="crud-evt-name" value="${record ? record.event_name : ''}" required>
            </div>
            <div class="form-group">
                <label>Category</label>
                <select id="crud-evt-category" required>
                    <option value="Music Concert" ${record && record.category === 'Music Concert' ? 'selected' : ''}>Music Concert</option>
                    <option value="Workshop" ${record && record.category === 'Workshop' ? 'selected' : ''}>Workshop</option>
                    <option value="Conference" ${record && record.category === 'Conference' ? 'selected' : ''}>Conference</option>
                    <option value="Seminar" ${record && record.category === 'Seminar' ? 'selected' : ''}>Seminar</option>
                    <option value="Sports" ${record && record.category === 'Sports' ? 'selected' : ''}>Sports</option>
                    <option value="Cultural Event" ${record && record.category === 'Cultural Event' ? 'selected' : ''}>Cultural Event</option>
                    <option value="Comedy Show" ${record && record.category === 'Comedy Show' ? 'selected' : ''}>Comedy Show</option>
                </select>
            </div>
            <div class="form-group">
                <label>Organizer Name</label>
                <input type="text" id="crud-evt-organizer" value="${record ? record.organizer_name : ''}" required>
            </div>
            <div class="form-group">
                <label>Event Date (YYYY-MM-DD)</label>
                <input type="date" id="crud-evt-date" value="${record ? record.event_date : ''}" required>
            </div>
            <div class="form-group">
                <label>Event Time (HH:MM)</label>
                <input type="time" id="crud-evt-time" value="${record ? record.event_time : ''}" required>
            </div>
            <div class="form-group">
                <label>Venue Location</label>
                <input type="text" id="crud-evt-venue" value="${record ? record.venue : ''}" required>
            </div>
            <div class="form-group">
                <label>Ticket Price (INR)</label>
                <input type="number" id="crud-evt-price" value="${record ? record.ticket_price : ''}" required>
            </div>
            <div class="form-group">
                <label>Available Tickets</label>
                <input type="number" id="crud-evt-avail" value="${record ? record.available_tickets : ''}" required>
            </div>
        `;
    } else if (type === 'venue') {
        formFields.innerHTML = `
            <div class="form-group">
                <label>Venue Name</label>
                <input type="text" id="crud-ven-name" value="${record ? record.venue_name : ''}" required>
            </div>
            <div class="form-group">
                <label>Location Area</label>
                <input type="text" id="crud-ven-location" value="${record ? record.location : ''}" required>
            </div>
            <div class="form-group">
                <label>City</label>
                <input type="text" id="crud-ven-city" value="${record ? record.city : ''}" required>
            </div>
            <div class="form-group">
                <label>Maximum Seating Capacity</label>
                <input type="number" id="crud-ven-capacity" value="${record ? record.capacity : ''}" required>
            </div>
            <div class="form-group">
                <label>Contact Person</label>
                <input type="text" id="crud-ven-contact" value="${record ? record.contact_person : ''}" required>
            </div>
        `;
    } else if (type === 'booking') {
        formFields.innerHTML = `
            <div class="form-group">
                <label>User Name</label>
                <input type="text" id="crud-bk-user" value="${record ? record.user_name : ''}" required>
            </div>
            <div class="form-group">
                <label>Event Name</label>
                <input type="text" id="crud-bk-event" value="${record ? record.event_name : ''}" required readonly>
            </div>
            <div class="form-group">
                <label>Booking Date (YYYY-MM-DD)</label>
                <input type="date" id="crud-bk-date" value="${record ? record.booking_date : ''}" required>
            </div>
            <div class="form-group">
                <label>Seats Selected</label>
                <input type="text" id="crud-bk-seats" value="${record ? record.selected_seats : ''}">
            </div>
            <div class="form-group">
                <label>Number of Tickets</label>
                <input type="number" id="crud-bk-tickets" value="${record ? record.number_of_tickets : ''}" required readonly>
            </div>
            <div class="form-group">
                <label>Total Amount Paid</label>
                <input type="number" id="crud-bk-total" value="${record ? record.total_amount : ''}" required>
            </div>
            <div class="form-group">
                <label>Booking Status</label>
                <select id="crud-bk-status" required>
                    <option value="Confirmed" ${record && record.booking_status === 'Confirmed' ? 'selected' : ''}>Confirmed</option>
                    <option value="Pending" ${record && record.booking_status === 'Pending' ? 'selected' : ''}>Pending</option>
                    <option value="Cancelled" ${record && record.booking_status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
                </select>
            </div>
        `;
    } else if (type === 'payment') {
        formFields.innerHTML = `
            <div class="form-group">
                <label>Booking ID</label>
                <input type="number" id="crud-pay-booking" value="${record ? record.booking_id : ''}" required readonly>
            </div>
            <div class="form-group">
                <label>User Name</label>
                <input type="text" id="crud-pay-user" value="${record ? record.user_name : ''}" required readonly>
            </div>
            <div class="form-group">
                <label>Amount (INR)</label>
                <input type="number" id="crud-pay-amount" value="${record ? record.amount : ''}" required>
            </div>
            <div class="form-group">
                <label>Payment Method</label>
                <select id="crud-pay-method" required>
                    <option value="UPI" ${record && record.payment_method === 'UPI' ? 'selected' : ''}>UPI</option>
                    <option value="Credit Card" ${record && record.payment_method === 'Credit Card' ? 'selected' : ''}>Credit Card</option>
                    <option value="Debit Card" ${record && record.payment_method === 'Debit Card' ? 'selected' : ''}>Debit Card</option>
                    <option value="Net Banking" ${record && record.payment_method === 'Net Banking' ? 'selected' : ''}>Net Banking</option>
                    <option value="Wallet" ${record && record.payment_method === 'Wallet' ? 'selected' : ''}>Wallet</option>
                </select>
            </div>
            <div class="form-group">
                <label>Payment Status</label>
                <select id="crud-pay-status" required>
                    <option value="Success" ${record && record.payment_status === 'Success' ? 'selected' : ''}>Success</option>
                    <option value="Pending" ${record && record.payment_status === 'Pending' ? 'selected' : ''}>Pending</option>
                    <option value="Failed" ${record && record.payment_status === 'Failed' ? 'selected' : ''}>Failed</option>
                </select>
            </div>
            <div class="form-group">
                <label>Transaction ID</label>
                <input type="text" id="crud-pay-txn" value="${record ? record.transaction_id : ''}" required readonly>
            </div>
            <div class="form-group">
                <label>Transaction Date (YYYY-MM-DD)</label>
                <input type="date" id="crud-pay-date" value="${record ? record.payment_date : ''}" required>
            </div>
        `;
    }

    modal.classList.add('active');
}

function closeAdminCrudModal() {
    document.getElementById('admin-crud-modal').classList.remove('active');
}

async function handleAdminCrudSubmit(e) {
    e.preventDefault();
    
    let endpoint = '';
    let method = '';
    let payload = {};

    if (activeCrudMode === 'add') {
        method = 'POST';
        if (activeCrudType === 'user') endpoint = '/users/add/';
        else if (activeCrudType === 'event') endpoint = '/events/add/';
        else if (activeCrudType === 'venue') endpoint = '/venues/add/';
    } else {
        method = 'PUT';
        if (activeCrudType === 'user') endpoint = `/users/update/${activeCrudRecordId}/`;
        else if (activeCrudType === 'event') endpoint = `/events/update/${activeCrudRecordId}/`;
        else if (activeCrudType === 'venue') endpoint = `/venues/update/${activeCrudRecordId}/`;
        else if (activeCrudType === 'booking') endpoint = `/bookings/update/${activeCrudRecordId}/`;
        else if (activeCrudType === 'payment') endpoint = `/payments/update/${activeCrudRecordId}/`;
    }

    // Build payload depending on model type
    if (activeCrudType === 'user') {
        payload = {
            full_name: document.getElementById('crud-user-name').value,
            email: document.getElementById('crud-user-email').value,
            phone: document.getElementById('crud-user-phone').value,
            city: document.getElementById('crud-user-city').value
        };
        const pass = document.getElementById('crud-user-pass').value;
        if (pass) payload.password = pass;
        else if (activeCrudMode === 'add') payload.password = 'password123'; // Default fallback

    } else if (activeCrudType === 'event') {
        payload = {
            event_name: document.getElementById('crud-evt-name').value,
            category: document.getElementById('crud-evt-category').value,
            organizer_name: document.getElementById('crud-evt-organizer').value,
            event_date: document.getElementById('crud-evt-date').value,
            event_time: document.getElementById('crud-evt-time').value,
            venue: document.getElementById('crud-evt-venue').value,
            ticket_price: parseFloat(document.getElementById('crud-evt-price').value),
            available_tickets: parseInt(document.getElementById('crud-evt-avail').value)
        };

    } else if (activeCrudType === 'venue') {
        payload = {
            venue_name: document.getElementById('crud-ven-name').value,
            location: document.getElementById('crud-ven-location').value,
            city: document.getElementById('crud-ven-city').value,
            capacity: parseInt(document.getElementById('crud-ven-capacity').value),
            contact_person: document.getElementById('crud-ven-contact').value
        };

    } else if (activeCrudType === 'booking') {
        payload = {
            user_name: document.getElementById('crud-bk-user').value,
            event_name: document.getElementById('crud-bk-event').value,
            booking_date: document.getElementById('crud-bk-date').value,
            selected_seats: document.getElementById('crud-bk-seats').value,
            number_of_tickets: parseInt(document.getElementById('crud-bk-tickets').value),
            total_amount: parseFloat(document.getElementById('crud-bk-total').value),
            booking_status: document.getElementById('crud-bk-status').value
        };

    } else if (activeCrudType === 'payment') {
        payload = {
            booking_id: parseInt(document.getElementById('crud-pay-booking').value),
            user_name: document.getElementById('crud-pay-user').value,
            amount: parseFloat(document.getElementById('crud-pay-amount').value),
            payment_method: document.getElementById('crud-pay-method').value,
            payment_status: document.getElementById('crud-pay-status').value,
            transaction_id: document.getElementById('crud-pay-txn').value,
            payment_date: document.getElementById('crud-pay-date').value
        };
    }

    try {
        await apiFetch(endpoint, method, payload);
        showToast(`${activeCrudType.charAt(0).toUpperCase() + activeCrudType.slice(1)} record ${activeCrudMode === 'add' ? 'created' : 'updated'} successfully.`);
        closeAdminCrudModal();
        loadAdminData();
    } catch (err) {
        showToast(err.message || 'Operation failed.', 'error');
    }
}

async function deleteAdminRecord(type, id) {
    if (!confirm(`Are you sure you want to delete this ${type} record? This action cannot be undone.`)) return;

    let endpoint = '';
    if (type === 'user') endpoint = `/users/delete/${id}/`;
    else if (type === 'event') endpoint = `/events/delete/${id}/`;
    else if (type === 'venue') endpoint = `/venues/delete/${id}/`;
    else if (type === 'booking') endpoint = `/bookings/delete/${id}/`;
    else if (type === 'payment') endpoint = `/payments/delete/${id}/`;

    try {
        await apiFetch(endpoint, 'DELETE');
        showToast('Record deleted successfully.');
        loadAdminData();
    } catch (err) {
        showToast(err.message || 'Failed to delete record.', 'error');
    }
}

// ─────────────────────────────────────────────
// Page Initializers Dispatcher
// ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    initNavbar();
    
    const path = window.location.pathname;
    const page = path.split("/").pop();

    if (page === 'index.html' || page === '') {
        initHome();
    } else if (page === 'events.html') {
        initEvents();
    } else if (page === 'event_details.html') {
        initEventDetails();
    } else if (page === 'booking.html') {
        initBooking();
    } else if (page === 'payment.html') {
        initPayment();
    } else if (page === 'booking_history.html') {
        initBookingHistory();
    } else if (page === 'user_dashboard.html') {
        initUserDashboard();
    } else if (page === 'organizer_dashboard.html') {
        initOrganizerDashboard();
    } else if (page === 'admin_dashboard.html') {
        initAdminDashboard();
    }
});
