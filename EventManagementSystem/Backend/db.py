"""
Database schema and models for the Event Management with Ticket Booking Platform.
Defines all 5 core modules + bonus review module.
"""
from django.db import models


class User(models.Model):
    """Module 1 – User Management"""
    user_id = models.AutoField(primary_key=True)
    full_name = models.CharField(max_length=200)
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=15)
    city = models.CharField(max_length=100)
    password = models.CharField(max_length=255)

    def __str__(self):
        return self.full_name

    class Meta:
        db_table = 'users'


class Event(models.Model):
    """Module 2 – Event Management"""
    CATEGORY_CHOICES = [
        ('Music Concert', 'Music Concert'),
        ('Workshop', 'Workshop'),
        ('Conference', 'Conference'),
        ('Seminar', 'Seminar'),
        ('Sports', 'Sports'),
        ('Cultural Event', 'Cultural Event'),
        ('Comedy Show', 'Comedy Show'),
    ]
    event_id = models.AutoField(primary_key=True)
    event_name = models.CharField(max_length=200)
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES)
    organizer_name = models.CharField(max_length=200)
    event_date = models.DateField()
    event_time = models.TimeField()
    venue = models.CharField(max_length=200)
    ticket_price = models.DecimalField(max_digits=10, decimal_places=2)
    available_tickets = models.IntegerField()

    def __str__(self):
        return self.event_name

    class Meta:
        db_table = 'events'


class Venue(models.Model):
    """Module 3 – Venue Management"""
    venue_id = models.AutoField(primary_key=True)
    venue_name = models.CharField(max_length=200, unique=True)
    location = models.CharField(max_length=255)
    city = models.CharField(max_length=100)
    capacity = models.IntegerField()
    contact_person = models.CharField(max_length=100)

    def __str__(self):
        return self.venue_name

    class Meta:
        db_table = 'venues'


class Booking(models.Model):
    """Module 4 – Ticket Booking Management"""
    STATUS_CHOICES = [
        ('Confirmed', 'Confirmed'),
        ('Pending', 'Pending'),
        ('Cancelled', 'Cancelled'),
    ]
    booking_id = models.AutoField(primary_key=True)
    user_name = models.CharField(max_length=200)
    event_name = models.CharField(max_length=200)
    booking_date = models.DateField()
    number_of_tickets = models.IntegerField()
    total_amount = models.DecimalField(max_digits=10, decimal_places=2)
    booking_status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default='Confirmed'
    )
    selected_seats = models.TextField(blank=True, default='') # Comma separated list of seat numbers (Bonus)

    def __str__(self):
        return f"Booking {self.booking_id} - {self.user_name} ({self.event_name})"

    class Meta:
        db_table = 'bookings'


class Payment(models.Model):
    """Module 5 – Payment Management"""
    METHOD_CHOICES = [
        ('UPI', 'UPI'),
        ('Credit Card', 'Credit Card'),
        ('Debit Card', 'Debit Card'),
        ('Net Banking', 'Net Banking'),
        ('Wallet', 'Wallet'),
    ]
    STATUS_CHOICES = [
        ('Success', 'Success'),
        ('Pending', 'Pending'),
        ('Failed', 'Failed'),
    ]
    payment_id = models.AutoField(primary_key=True)
    booking_id = models.IntegerField()
    user_name = models.CharField(max_length=200)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    payment_method = models.CharField(max_length=20, choices=METHOD_CHOICES)
    payment_status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default='Success'
    )
    transaction_id = models.CharField(max_length=100, unique=True)
    payment_date = models.DateField()

    def __str__(self):
        return f"Payment {self.payment_id} (TXN: {self.transaction_id})"

    class Meta:
        db_table = 'payments'


class EventReview(models.Model):
    """Bonus Feature – Reviews & Ratings"""
    review_id = models.AutoField(primary_key=True)
    event_id = models.IntegerField()
    user_name = models.CharField(max_length=200)
    rating = models.IntegerField()  # 1 to 5 stars
    comment = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Review for Event {self.event_id} by {self.user_name} ({self.rating}*)"

    class Meta:
        db_table = 'reviews'
