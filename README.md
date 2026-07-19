# Event Management with Ticket Booking Platform

A premium, full-stack event discovery and ticket booking application. The backend is powered by **Django REST APIs** with function-based views and an **SQLite** database, while the frontend is built using **HTML5, CSS3 (Glassmorphism theme), and Vanilla JavaScript (ES6)** communicating via the **Fetch API**.

---

## Project Structure

The project has been organized to match the expected folder structure exactly, while maintaining standard Django compliance.

```
EventManagementSystem/
├── Backend/
│   ├── event_project/
│   │   ├── __init__.py
│   │   ├── settings.py (App database, CORS, and Flat App registration)
│   │   ├── urls.py
│   │   └── wsgi.py
│   ├── management/
│   │   └── commands/
│   │       └── seed_data.py (Seeds database with required sample dataset)
│   ├── migrations/
│   │   └── 0001_initial.py (Generated database migration schemas)
│   ├── db.py (Contains the 5 module database models + reviews)
│   ├── models.py (Imports everything from db.py for migration detection)
│   ├── views.py (Function-Based Views implementing 20+ CRUD REST APIs)
│   ├── urls.py (App-level routes mapping endpoints to views)
│   ├── manage.py (Django CLI execution entrypoint)
│   └── db.sqlite3 (Pre-populated SQLite database)
└── Frontend/
    ├── index.html (Home Page with category selector & featured events)
    ├── login.html (Login with auto-fill test credentials info)
    ├── register.html (Registration form)
    ├── events.html (Browsing list with filters & real-time search)
    ├── event_details.html (Event description, venue panel & attendee reviews)
    ├── booking.html (Interactive seating selection layout grid)
    ├── payment.html (Payment selections and authorization simulation)
    ├── booking_history.html (Upcoming/past tickets timeline with custom stubs)
    ├── user_dashboard.html (Total spent stats, bookings/payment logs & alerts)
    ├── organizer_dashboard.html (Events managed table, metrics and add event modal)
    ├── admin_dashboard.html (Tabbed tables, edit/delete controls & CRUD forms modal)
    ├── style.css (Premium Dark Cosmic Glassmorphism stylesheets)
    └── script.js (Interactive UI state engine, Fetch API connectors & calculations)
```

---

## Technology Stack

- **Frontend:** HTML5, CSS3 (Glassmorphism & Neon accent variables), JavaScript (ES6 Modules & Fetch APIs)
- **Backend:** Django 6.0.6, Function-Based Views, REST JSON API Payloads
- **Database:** SQLite (Relational DB utilizing Django ORM migrations)
- **Authentication:** Session simulation based on client side `localStorage` tokens and backend verification views.

---

## How to Install and Run

### 1. Prerequisites
Ensure you have **Python 3.10+** installed.

### 2. Install Dependencies
Run the following commands in your shell to ensure Django and its CORS extension are installed:
```bash
pip install django django-cors-headers
```

### 3. Setup Database & Migrations
We have pre-configured database files. If you need to re-run migrations from scratch:
```bash
# Navigate to the Backend folder
cd EventManagementSystem/Backend

# Create and apply migrations
python manage.py makemigrations Backend
python manage.py migrate
```

### 4. Seed Database with Sample Data
Run the following custom management command to clear old tables and load the required testing data ( राहुल, Priya, Amit, venues, events, bookings, and payments ):
```bash
python manage.py seed_data
```

### 5. Launch the Backend Server
Start the Django development server:
```bash
python manage.py runserver
```
The REST API server will run at: `http://127.0.0.1:8000/`

### 6. Run the Frontend Application
Simply open `EventManagementSystem/Frontend/index.html` directly in any web browser, or use a local development server (such as Live Server in VS Code).

---

## Standard Testing Credentials

Use the following accounts on the `login.html` form to access distinct features:

| Role | Email | Password | Allowed Dashboards & Features |
| :--- | :--- | :--- | :--- |
| **Regular User** | `rahul@gmail.com` | `rahul123` | Book tickets, view upcoming reminder alerts, checkout payments, rate events, view ticket stubs. |
| **Organizer** | `org@organizer.com` | `organizer123` | Publish new events, monitor tickets sold, track aggregate revenue, view organized events log. |
| **Platform Admin** | `admin@admin.com` | `admin123` | Access Admin Portal, perform full CRUD operations on all Users, Events, Venues, Bookings, and Payments. |

---

## Implemented API Endpoints (20 APIs)

### Module 1: User Management
- `POST /users/add/` - Registers a new user.
- `GET /users/` - Fetches all registered users.
- `PUT /users/update/<id>/` - Modifies a user's details.
- `DELETE /users/delete/<id>/` - Deletes a user account.
- `POST /users/login/` - Verifies email/password and returns session tokens.

### Module 2: Event Management
- `POST /events/add/` - Creates a new event.
- `GET /events/` - Retrieves all events (supports category query `?category=...` and search `?search=...`).
- `PUT /events/update/<id>/` - Updates event details.
- `DELETE /events/delete/<id>/` - Deletes an event.
- `GET /events/<id>/reviews/` - Fetches attendee reviews for an event (Bonus).
- `POST /events/<id>/reviews/` - Publishes a review and star rating (Bonus).

### Module 3: Venue Management
- `POST /venues/add/` - Registers a new venue.
- `GET /venues/` - Lists all venues.
- `PUT /venues/update/<id>/` - Modifies venue capacities or details.
- `DELETE /venues/delete/<id>/` - Deletes a venue from registries.

### Module 4: Ticket Booking Management
- `POST /bookings/add/` - Confirms a ticket booking (automatically decrements available tickets).
- `GET /bookings/` - Retrieves all bookings.
- `PUT /bookings/update/<id>/` - Updates booking details (cancelling bookings restores tickets).
- `DELETE /bookings/delete/<id>/` - Deletes booking references.

### Module 5: Payment Management
- `POST /payments/add/` - Records a payment transaction.
- `GET /payments/` - Lists all transactions.
- `PUT /payments/update/<id>/` - Updates payment statuses.
- `DELETE /payments/delete/<id>/` - Removes a payment record.

---

## Bonus Features Implemented (20 Marks)

1. **Event Search & Category Filters (4 Marks):** Complete keyword text parsing matching titles or locations, coupled with category dropdown filters on the Events page.
2. **Seat Selection Layout (4 Marks):** An interactive 5x8 grid on the Booking page. Clicking seats highlights them, limits bookings to available tickets, and calculates total price in real-time.
3. **QR Code Ticket Generation (4 Marks):** Displays mock QR codes inside tickets on the booking history timeline. Scanning data yields booking details (`BOOKING:401|USER:Rahul Sharma|...`).
4. **Event Reminder Notifications (4 Marks):** Banners alerting user of upcoming events occurring within 30 days of the mock date (`2026-07-19`) appear in the user dashboard.
5. **Event Reviews & Ratings (4 Marks):** Interactive 5-star rating selectors and reviews form under Event Details. Displays star counts and average scores dynamically.
