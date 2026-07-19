"""
Function-Based Views for the Event Management with Ticket Booking Platform.
Implements all 20+ CRUD API endpoints.
"""
import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from .models import User, Event, Venue, Booking, Payment, EventReview


# ─────────────────────────────────────────────
# Helper Utilities
# ─────────────────────────────────────────────

def success_response(data, status=200):
    return JsonResponse({'status': 'success', 'data': data}, status=status, safe=False)


def error_response(message, status=400):
    return JsonResponse({'status': 'error', 'message': message}, status=status)


def parse_body(request):
    try:
        return json.loads(request.body)
    except json.JSONDecodeError:
        return {}


# ─────────────────────────────────────────────
# Module 1 – User Management APIs
# ─────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["POST"])
def add_user(request):
    """POST /users/add/ — Register a new user."""
    data = parse_body(request)
    required = ['full_name', 'email', 'phone', 'city', 'password']
    for field in required:
        if not data.get(field):
            return error_response(f"'{field}' is required.")

    if User.objects.filter(email=data['email']).exists():
        return error_response("A user with this email already exists.")

    user = User.objects.create(
        full_name=data['full_name'],
        email=data['email'],
        phone=data['phone'],
        city=data['city'],
        password=data['password']
    )
    return success_response({
        'user_id': user.user_id,
        'full_name': user.full_name,
        'email': user.email,
        'phone': user.phone,
        'city': user.city,
        'message': 'User registered successfully.'
    }, status=201)


@csrf_exempt
@require_http_methods(["GET"])
def get_users(request):
    """GET /users/ — Retrieve all users."""
    users = list(User.objects.values('user_id', 'full_name', 'email', 'phone', 'city'))
    return success_response(users)


@csrf_exempt
@require_http_methods(["PUT"])
def update_user(request, id):
    """PUT /users/update/<id>/ — Update a user's details."""
    try:
        user = User.objects.get(user_id=id)
    except User.DoesNotExist:
        return error_response("User not found.", status=404)

    data = parse_body(request)
    user.full_name = data.get('full_name', user.full_name)
    user.email = data.get('email', user.email)
    user.phone = data.get('phone', user.phone)
    user.city = data.get('city', user.city)
    if data.get('password'):
        user.password = data['password']
    user.save()

    return success_response({
        'user_id': user.user_id,
        'full_name': user.full_name,
        'email': user.email,
        'phone': user.phone,
        'city': user.city,
        'message': 'User updated successfully.'
    })


@csrf_exempt
@require_http_methods(["DELETE"])
def delete_user(request, id):
    """DELETE /users/delete/<id>/ — Delete a user."""
    try:
        user = User.objects.get(user_id=id)
        user.delete()
        return success_response({'message': 'User deleted successfully.'})
    except User.DoesNotExist:
        return error_response("User not found.", status=404)


@csrf_exempt
@require_http_methods(["POST"])
def login_user(request):
    """POST /users/login/ — Authenticate a user."""
    data = parse_body(request)
    email = data.get('email')
    password = data.get('password')

    if not email or not password:
        return error_response("Email and password are required.")

    try:
        user = User.objects.get(email=email, password=password)
        return success_response({
            'user_id': user.user_id,
            'full_name': user.full_name,
            'email': user.email,
            'phone': user.phone,
            'city': user.city,
            'role': 'user', # Default role
            'message': 'Login successful.'
        })
    except User.DoesNotExist:
        # Check if login is an Organizer or Admin (simplifying roles for simulation)
        if email.endswith('@organizer.com') and password == 'organizer123':
            return success_response({
                'user_id': 999,
                'full_name': 'Event Organizer',
                'email': email,
                'role': 'organizer',
                'message': 'Login successful as Organizer.'
            })
        elif email.endswith('@admin.com') and password == 'admin123':
            return success_response({
                'user_id': 1000,
                'full_name': 'Platform Admin',
                'email': email,
                'role': 'admin',
                'message': 'Login successful as Admin.'
            })
        return error_response("Invalid email or password.", status=401)


# ─────────────────────────────────────────────
# Module 2 – Event Management APIs
# ─────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["POST"])
def add_event(request):
    """POST /events/add/ — Add a new event."""
    data = parse_body(request)
    required = ['event_name', 'category', 'organizer_name', 'event_date', 'event_time', 'venue', 'ticket_price', 'available_tickets']
    for field in required:
        if data.get(field) is None:
            return error_response(f"'{field}' is required.")

    event = Event.objects.create(
        event_name=data['event_name'],
        category=data['category'],
        organizer_name=data['organizer_name'],
        event_date=data['event_date'],
        event_time=data['event_time'],
        venue=data['venue'],
        ticket_price=data['ticket_price'],
        available_tickets=data['available_tickets']
    )
    return success_response({
        'event_id': event.event_id,
        'event_name': event.event_name,
        'category': event.category,
        'organizer_name': event.organizer_name,
        'event_date': event.event_date.isoformat(),
        'event_time': event.event_time.strftime('%H:%M') if not isinstance(event.event_time, str) else event.event_time,
        'venue': event.venue,
        'ticket_price': float(event.ticket_price),
        'available_tickets': event.available_tickets,
        'message': 'Event created successfully.'
    }, status=201)


@csrf_exempt
@require_http_methods(["GET"])
def get_events(request):
    """GET /events/ — Retrieve events (supports query filtering by category & search string)."""
    category = request.GET.get('category')
    search = request.GET.get('search')
    events_query = Event.objects.all()

    if category:
        events_query = events_query.filter(category=category)
    if search:
        events_query = events_query.filter(event_name__icontains=search)

    events = list(events_query.values(
        'event_id', 'event_name', 'category', 'organizer_name', 
        'event_date', 'event_time', 'venue', 'ticket_price', 'available_tickets'
    ))
    # Convert Decimals and Time fields to serializable formats
    for ev in events:
        ev['ticket_price'] = float(ev['ticket_price'])
        if ev['event_date']:
            ev['event_date'] = ev['event_date'].isoformat()
        if ev['event_time']:
            ev['event_time'] = ev['event_time'].strftime('%H:%M') if not isinstance(ev['event_time'], str) else ev['event_time']

    return success_response(events)


@csrf_exempt
@require_http_methods(["PUT"])
def update_event(request, id):
    """PUT /events/update/<id>/ — Update event details."""
    try:
        event = Event.objects.get(event_id=id)
    except Event.DoesNotExist:
        return error_response("Event not found.", status=404)

    data = parse_body(request)
    event.event_name = data.get('event_name', event.event_name)
    event.category = data.get('category', event.category)
    event.organizer_name = data.get('organizer_name', event.organizer_name)
    event.event_date = data.get('event_date', event.event_date)
    event.event_time = data.get('event_time', event.event_time)
    event.venue = data.get('venue', event.venue)
    event.ticket_price = data.get('ticket_price', event.ticket_price)
    event.available_tickets = data.get('available_tickets', event.available_tickets)
    event.save()

    return success_response({
        'event_id': event.event_id,
        'event_name': event.event_name,
        'category': event.category,
        'organizer_name': event.organizer_name,
        'event_date': event.event_date if isinstance(event.event_date, str) else event.event_date.isoformat(),
        'event_time': event.event_time if isinstance(event.event_time, str) else event.event_time.strftime('%H:%M'),
        'venue': event.venue,
        'ticket_price': float(event.ticket_price),
        'available_tickets': event.available_tickets,
        'message': 'Event updated successfully.'
    })


@csrf_exempt
@require_http_methods(["DELETE"])
def delete_event(request, id):
    """DELETE /events/delete/<id>/ — Delete an event."""
    try:
        event = Event.objects.get(event_id=id)
        event.delete()
        return success_response({'message': 'Event deleted successfully.'})
    except Event.DoesNotExist:
        return error_response("Event not found.", status=404)


@csrf_exempt
@require_http_methods(["GET", "POST"])
def event_reviews(request, id):
    """GET/POST /events/<id>/reviews/ — Get or Add Event Reviews (Bonus Feature)."""
    if request.method == "GET":
        reviews = list(EventReview.objects.filter(event_id=id).values(
            'review_id', 'event_id', 'user_name', 'rating', 'comment', 'created_at'
        ))
        for rev in reviews:
            rev['created_at'] = rev['created_at'].isoformat()
        return success_response(reviews)

    elif request.method == "POST":
        data = parse_body(request)
        required = ['user_name', 'rating', 'comment']
        for field in required:
            if not data.get(field):
                return error_response(f"'{field}' is required.")

        review = EventReview.objects.create(
            event_id=id,
            user_name=data['user_name'],
            rating=int(data['rating']),
            comment=data['comment']
        )
        return success_response({
            'review_id': review.review_id,
            'event_id': review.event_id,
            'user_name': review.user_name,
            'rating': review.rating,
            'comment': review.comment,
            'created_at': review.created_at.isoformat(),
            'message': 'Review added successfully.'
        }, status=201)


# ─────────────────────────────────────────────
# Module 3 – Venue Management APIs
# ─────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["POST"])
def add_venue(request):
    """POST /venues/add/ — Register a new venue."""
    data = parse_body(request)
    required = ['venue_name', 'location', 'city', 'capacity', 'contact_person']
    for field in required:
        if data.get(field) is None:
            return error_response(f"'{field}' is required.")

    if Venue.objects.filter(venue_name=data['venue_name']).exists():
        return error_response("A venue with this name already exists.")

    venue = Venue.objects.create(
        venue_name=data['venue_name'],
        location=data['location'],
        city=data['city'],
        capacity=data['capacity'],
        contact_person=data['contact_person']
    )
    return success_response({
        'venue_id': venue.venue_id,
        'venue_name': venue.venue_name,
        'location': venue.location,
        'city': venue.city,
        'capacity': venue.capacity,
        'contact_person': venue.contact_person,
        'message': 'Venue registered successfully.'
    }, status=201)


@csrf_exempt
@require_http_methods(["GET"])
def get_venues(request):
    """GET /venues/ — Retrieve all venues."""
    venues = list(Venue.objects.values('venue_id', 'venue_name', 'location', 'city', 'capacity', 'contact_person'))
    return success_response(venues)


@csrf_exempt
@require_http_methods(["PUT"])
def update_venue(request, id):
    """PUT /venues/update/<id>/ — Update venue details."""
    try:
        venue = Venue.objects.get(venue_id=id)
    except Venue.DoesNotExist:
        return error_response("Venue not found.", status=404)

    data = parse_body(request)
    venue.venue_name = data.get('venue_name', venue.venue_name)
    venue.location = data.get('location', venue.location)
    venue.city = data.get('city', venue.city)
    venue.capacity = data.get('capacity', venue.capacity)
    venue.contact_person = data.get('contact_person', venue.contact_person)
    venue.save()

    return success_response({
        'venue_id': venue.venue_id,
        'venue_name': venue.venue_name,
        'location': venue.location,
        'city': venue.city,
        'capacity': venue.capacity,
        'contact_person': venue.contact_person,
        'message': 'Venue updated successfully.'
    })


@csrf_exempt
@require_http_methods(["DELETE"])
def delete_venue(request, id):
    """DELETE /venues/delete/<id>/ — Delete a venue."""
    try:
        venue = Venue.objects.get(venue_id=id)
        venue.delete()
        return success_response({'message': 'Venue deleted successfully.'})
    except Venue.DoesNotExist:
        return error_response("Venue not found.", status=404)


# ─────────────────────────────────────────────
# Module 4 – Ticket Booking Management APIs
# ─────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["POST"])
def add_booking(request):
    """POST /bookings/add/ — Book tickets for an event."""
    data = parse_body(request)
    required = ['user_name', 'event_name', 'booking_date', 'number_of_tickets', 'total_amount', 'booking_status']
    for field in required:
        if data.get(field) is None:
            return error_response(f"'{field}' is required.")

    # Decrement available tickets if confirmation
    try:
        event = Event.objects.get(event_name=data['event_name'])
        num_tickets = int(data['number_of_tickets'])
        if event.available_tickets < num_tickets:
            return error_response(f"Only {event.available_tickets} tickets available.")
        
        event.available_tickets -= num_tickets
        event.save()
    except Event.DoesNotExist:
        return error_response("Event matching the name not found.", status=404)

    booking = Booking.objects.create(
        user_name=data['user_name'],
        event_name=data['event_name'],
        booking_date=data['booking_date'],
        number_of_tickets=num_tickets,
        total_amount=data['total_amount'],
        booking_status=data['booking_status'],
        selected_seats=data.get('selected_seats', '')
    )
    return success_response({
        'booking_id': booking.booking_id,
        'user_name': booking.user_name,
        'event_name': booking.event_name,
        'booking_date': booking.booking_date.isoformat() if not isinstance(booking.booking_date, str) else booking.booking_date,
        'number_of_tickets': booking.number_of_tickets,
        'total_amount': float(booking.total_amount),
        'booking_status': booking.booking_status,
        'selected_seats': booking.selected_seats,
        'message': 'Booking confirmed successfully.'
    }, status=201)


@csrf_exempt
@require_http_methods(["GET"])
def get_bookings(request):
    """GET /bookings/ — Retrieve all bookings."""
    bookings = list(Booking.objects.values(
        'booking_id', 'user_name', 'event_name', 'booking_date', 
        'number_of_tickets', 'total_amount', 'booking_status', 'selected_seats'
    ))
    for bk in bookings:
        bk['total_amount'] = float(bk['total_amount'])
        if bk['booking_date']:
            bk['booking_date'] = bk['booking_date'].isoformat() if not isinstance(bk['booking_date'], str) else bk['booking_date']
    return success_response(bookings)


@csrf_exempt
@require_http_methods(["PUT"])
def update_booking(request, id):
    """PUT /bookings/update/<id>/ — Update booking details or status."""
    try:
        booking = Booking.objects.get(booking_id=id)
    except Booking.DoesNotExist:
        return error_response("Booking not found.", status=404)

    data = parse_body(request)
    old_status = booking.booking_status
    new_status = data.get('booking_status', old_status)

    booking.user_name = data.get('user_name', booking.user_name)
    booking.event_name = data.get('event_name', booking.event_name)
    booking.booking_date = data.get('booking_date', booking.booking_date)
    booking.number_of_tickets = data.get('number_of_tickets', booking.number_of_tickets)
    booking.total_amount = data.get('total_amount', booking.total_amount)
    booking.booking_status = new_status
    booking.selected_seats = data.get('selected_seats', booking.selected_seats)
    booking.save()

    # If booking is cancelled, restore available tickets for the event
    if old_status != 'Cancelled' and new_status == 'Cancelled':
        try:
            event = Event.objects.get(event_name=booking.event_name)
            event.available_tickets += booking.number_of_tickets
            event.save()
        except Event.DoesNotExist:
            pass

    return success_response({
        'booking_id': booking.booking_id,
        'user_name': booking.user_name,
        'event_name': booking.event_name,
        'booking_date': booking.booking_date if isinstance(booking.booking_date, str) else booking.booking_date.isoformat(),
        'number_of_tickets': booking.number_of_tickets,
        'total_amount': float(booking.total_amount),
        'booking_status': booking.booking_status,
        'selected_seats': booking.selected_seats,
        'message': 'Booking updated successfully.'
    })


@csrf_exempt
@require_http_methods(["DELETE"])
def delete_booking(request, id):
    """DELETE /bookings/delete/<id>/ — Delete/Cancel booking."""
    try:
        booking = Booking.objects.get(booking_id=id)
        # Restore available tickets if it wasn't cancelled yet
        if booking.booking_status != 'Cancelled':
            try:
                event = Event.objects.get(event_name=booking.event_name)
                event.available_tickets += booking.number_of_tickets
                event.save()
            except Event.DoesNotExist:
                pass
        booking.delete()
        return success_response({'message': 'Booking deleted successfully.'})
    except Booking.DoesNotExist:
        return error_response("Booking not found.", status=404)


# ─────────────────────────────────────────────
# Module 5 – Payment Management APIs
# ─────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["POST"])
def add_payment(request):
    """POST /payments/add/ — Add payment details."""
    data = parse_body(request)
    required = ['booking_id', 'user_name', 'amount', 'payment_method', 'payment_status', 'transaction_id', 'payment_date']
    for field in required:
        if data.get(field) is None:
            return error_response(f"'{field}' is required.")

    if Payment.objects.filter(transaction_id=data['transaction_id']).exists():
        return error_response("Transaction ID already exists.")

    payment = Payment.objects.create(
        booking_id=data['booking_id'],
        user_name=data['user_name'],
        amount=data['amount'],
        payment_method=data['payment_method'],
        payment_status=data['payment_status'],
        transaction_id=data['transaction_id'],
        payment_date=data['payment_date']
    )

    # Automatically update the booking status if payment failed
    if payment.payment_status == 'Failed':
        try:
            booking = Booking.objects.get(booking_id=payment.booking_id)
            booking.booking_status = 'Cancelled'
            booking.save()
            # Restore tickets
            event = Event.objects.get(event_name=booking.event_name)
            event.available_tickets += booking.number_of_tickets
            event.save()
        except (Booking.DoesNotExist, Event.DoesNotExist):
            pass

    return success_response({
        'payment_id': payment.payment_id,
        'booking_id': payment.booking_id,
        'user_name': payment.user_name,
        'amount': float(payment.amount),
        'payment_method': payment.payment_method,
        'payment_status': payment.payment_status,
        'transaction_id': payment.transaction_id,
        'payment_date': payment.payment_date.isoformat() if not isinstance(payment.payment_date, str) else payment.payment_date,
        'message': 'Payment recorded successfully.'
    }, status=201)


@csrf_exempt
@require_http_methods(["GET"])
def get_payments(request):
    """GET /payments/ — Retrieve all payments."""
    payments = list(Payment.objects.values(
        'payment_id', 'booking_id', 'user_name', 'amount', 
        'payment_method', 'payment_status', 'transaction_id', 'payment_date'
    ))
    for pm in payments:
        pm['amount'] = float(pm['amount'])
        if pm['payment_date']:
            pm['payment_date'] = pm['payment_date'].isoformat() if not isinstance(pm['payment_date'], str) else pm['payment_date']
    return success_response(payments)


@csrf_exempt
@require_http_methods(["PUT"])
def update_payment(request, id):
    """PUT /payments/update/<id>/ — Update payment details/status."""
    try:
        payment = Payment.objects.get(payment_id=id)
    except Payment.DoesNotExist:
        return error_response("Payment not found.", status=404)

    data = parse_body(request)
    old_status = payment.payment_status
    new_status = data.get('payment_status', old_status)

    payment.booking_id = data.get('booking_id', payment.booking_id)
    payment.user_name = data.get('user_name', payment.user_name)
    payment.amount = data.get('amount', payment.amount)
    payment.payment_method = data.get('payment_method', payment.payment_method)
    payment.payment_status = new_status
    payment.transaction_id = data.get('transaction_id', payment.transaction_id)
    payment.payment_date = data.get('payment_date', payment.payment_date)
    payment.save()

    # Handle transitions
    if old_status != 'Failed' and new_status == 'Failed':
        try:
            booking = Booking.objects.get(booking_id=payment.booking_id)
            booking.booking_status = 'Cancelled'
            booking.save()
            # Restore tickets
            event = Event.objects.get(event_name=booking.event_name)
            event.available_tickets += booking.number_of_tickets
            event.save()
        except (Booking.DoesNotExist, Event.DoesNotExist):
            pass

    return success_response({
        'payment_id': payment.payment_id,
        'booking_id': payment.booking_id,
        'user_name': payment.user_name,
        'amount': float(payment.amount),
        'payment_method': payment.payment_method,
        'payment_status': payment.payment_status,
        'transaction_id': payment.transaction_id,
        'payment_date': payment.payment_date if isinstance(payment.payment_date, str) else payment.payment_date.isoformat(),
        'message': 'Payment updated successfully.'
    })


@csrf_exempt
@require_http_methods(["DELETE"])
def delete_payment(request, id):
    """DELETE /payments/delete/<id>/ — Delete payment record."""
    try:
        payment = Payment.objects.get(payment_id=id)
        payment.delete()
        return success_response({'message': 'Payment record deleted successfully.'})
    except Payment.DoesNotExist:
        return error_response("Payment not found.", status=404)
