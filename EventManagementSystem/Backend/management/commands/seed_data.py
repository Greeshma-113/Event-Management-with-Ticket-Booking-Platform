"""
Management command to seed the database with sample data.
Run with: python manage.py seed_data
"""
from django.core.management.base import BaseCommand
from Backend.models import User, Event, Venue, Booking, Payment, EventReview


class Command(BaseCommand):
    help = 'Seeds the database with required sample data and supplemental testing records.'

    def handle(self, *args, **kwargs):
        self.stdout.write('Cleaning existing data...')
        User.objects.all().delete()
        Event.objects.all().delete()
        Venue.objects.all().delete()
        Booking.objects.all().delete()
        Payment.objects.all().delete()
        EventReview.objects.all().delete()

        self.stdout.write('Seeding database...')

        # 1. Venues
        v1 = Venue.objects.create(
            venue_id=301,
            venue_name="Bangalore International Convention Center",
            location="Whitefield",
            city="Bangalore",
            capacity=1000,
            contact_person="Anil Kumar"
        )
        v2 = Venue.objects.create(
            venue_id=302,
            venue_name="Cyber Convention Center",
            location="HITEC City",
            city="Hyderabad",
            capacity=600,
            contact_person="Kiran Reddy"
        )
        v3 = Venue.objects.create(
            venue_id=303,
            venue_name="Mumbai Exhibition Center",
            location="Goregaon East",
            city="Mumbai",
            capacity=1500,
            contact_person="Sanjay Mehta"
        )
        self.stdout.write(self.style.SUCCESS('  OK: Venues seeded'))

        # 2. Users
        u1 = User.objects.create(
            user_id=101,
            full_name="Rahul Sharma",
            email="rahul@gmail.com",
            phone="9876543210",
            city="Hyderabad",
            password="rahul123"
        )
        u2 = User.objects.create(
            user_id=102,
            full_name="Priya Patel",
            email="priya@gmail.com",
            phone="9765432100",
            city="Bangalore",
            password="priya123"
        )
        u3 = User.objects.create(
            user_id=103,
            full_name="Amit Gupta",
            email="amit@gmail.com",
            phone="9654321009",
            city="Mumbai",
            password="amit123"
        )
        self.stdout.write(self.style.SUCCESS('  OK: Users seeded'))

        # 3. Events
        e1 = Event.objects.create(
            event_id=201,
            event_name="Tech Innovation Summit 2026",
            category="Conference",
            organizer_name="Tech Events Pvt Ltd",
            event_date="2026-09-15",
            event_time="10:00",
            venue="Bangalore International Convention Center",
            ticket_price=1500,
            available_tickets=498 # Adjusted since Rahul books 2 tickets below
        )
        e2 = Event.objects.create(
            event_id=202,
            event_name="Sunburn Rock Festival 2026",
            category="Music Concert",
            organizer_name="Live Nation Events",
            event_date="2026-10-05",
            event_time="18:00",
            venue="Mumbai Exhibition Center",
            ticket_price=2500,
            available_tickets=200
        )
        e3 = Event.objects.create(
            event_id=203,
            event_name="AI & Machine Learning Workshop",
            category="Workshop",
            organizer_name="Data Academy",
            event_date="2026-08-25",
            event_time="09:30",
            venue="Cyber Convention Center",
            ticket_price=999,
            available_tickets=80
        )
        e4 = Event.objects.create(
            event_id=204,
            event_name="Standup Special with Zakir",
            category="Comedy Show",
            organizer_name="Stage Entertainment",
            event_date="2026-09-02",
            event_time="19:00",
            venue="Cyber Convention Center",
            ticket_price=800,
            available_tickets=150
        )
        e5 = Event.objects.create(
            event_id=205,
            event_name="National Corporate Sports Meet",
            category="Sports",
            organizer_name="Sports Syndicate",
            event_date="2026-11-12",
            event_time="08:00",
            venue="Bangalore International Convention Center",
            ticket_price=300,
            available_tickets=800
        )
        self.stdout.write(self.style.SUCCESS('  OK: Events seeded'))

        # 4. Ticket Bookings
        b1 = Booking.objects.create(
            booking_id=401,
            user_name="Rahul Sharma",
            event_name="Tech Innovation Summit 2026",
            booking_date="2026-08-20",
            number_of_tickets=2,
            total_amount=3000,
            booking_status="Confirmed",
            selected_seats="A1,A2"
        )
        b2 = Booking.objects.create(
            booking_id=402,
            user_name="Priya Patel",
            event_name="Sunburn Rock Festival 2026",
            booking_date="2026-08-22",
            number_of_tickets=1,
            total_amount=2500,
            booking_status="Confirmed",
            selected_seats="B12"
        )
        b3 = Booking.objects.create(
            booking_id=403,
            user_name="Amit Gupta",
            event_name="AI & Machine Learning Workshop",
            booking_date="2026-08-21",
            number_of_tickets=3,
            total_amount=2997,
            booking_status="Pending",
            selected_seats="C5,C6,C7"
        )
        self.stdout.write(self.style.SUCCESS('  OK: Bookings seeded'))

        # 5. Payments
        p1 = Payment.objects.create(
            payment_id=501,
            booking_id=401,
            user_name="Rahul Sharma",
            amount=3000,
            payment_method="UPI",
            payment_status="Success",
            transaction_id="TXN987654321",
            payment_date="2026-08-20"
        )
        p2 = Payment.objects.create(
            payment_id=502,
            booking_id=402,
            user_name="Priya Patel",
            amount=2500,
            payment_method="Credit Card",
            payment_status="Success",
            transaction_id="TXN456789123",
            payment_date="2026-08-22"
        )
        p3 = Payment.objects.create(
            payment_id=503,
            booking_id=403,
            user_name="Amit Gupta",
            amount=2997,
            payment_method="Net Banking",
            payment_status="Pending",
            transaction_id="TXN159263487",
            payment_date="2026-08-21"
        )
        self.stdout.write(self.style.SUCCESS('  OK: Payments seeded'))

        # 6. Event Reviews
        EventReview.objects.create(
            event_id=201,
            user_name="Priya Patel",
            rating=5,
            comment="Absolutely fantastic! The speakers were world-class."
        )
        EventReview.objects.create(
            event_id=201,
            user_name="Amit Gupta",
            rating=4,
            comment="Very informative sessions, though the lunch line was too long."
        )
        EventReview.objects.create(
            event_id=203,
            user_name="Rahul Sharma",
            rating=5,
            comment="Hands-on coding session was outstanding. Highly recommend!"
        )
        self.stdout.write(self.style.SUCCESS('  OK: Reviews seeded'))

        self.stdout.write(self.style.SUCCESS('Database seeding completed successfully!'))
