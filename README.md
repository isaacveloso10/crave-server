
# CRAVE. — Backend API

CRAVE is a full-stack restaurant reservation and management application developed as the final project for the Ironhack Web Development Bootcamp.

The backend provides a RESTful API for customer authentication, restaurant reservations, automatic table assignment and staff management.

## Live Application

- Frontend: https://crave-bar-restaurant.vercel.app
- Backend: https://table-now-server.onrender.com
- Frontend repository: https://github.com/isaacveloso10/crave-client

## Technologies

- Node.js
- Express.js
- MongoDB
- Mongoose
- JSON Web Token (JWT)
- bcryptjs
- Axios (frontend integration)
- CORS
- Morgan
- MongoDB Atlas
- Render
- Postman

## Features

- User registration and authentication
- Password hashing
- Role-based authorisation (customer and staff)
- Restaurant table management
- Real-time reservation availability
- Automatic table assignment based on capacity
- Reservation creation, editing and cancellation
- Prevention of overlapping reservations during availability checks
- Daily reservation management for staff
- Backend validation
- Centralised error handling

## Database Models

### User

- name
- email
- password
- role (customer or staff)

### Table

- number
- capacity
- active

### Reservation

- user (reference to User)
- table (reference to Table)
- date
- time
- guests
- status (confirmed or cancelled)

All models include timestamps.

## API Endpoints

### Authentication

| Method | Endpoint | Access |
|--------|----------|--------|
| POST | /api/auth/signup | Public |
| POST | /api/auth/login | Public |
| GET | /api/auth/verify | Authenticated |

### Availability

| Method | Endpoint | Access |
|--------|----------|--------|
| GET | /api/availability | Public |

Availability accepts date and guests as query parameters. An optional reservationId allows authorised users to check availability when editing an existing reservation.

### Reservations

| Method | Endpoint | Access |
|--------|----------|--------|
| POST | /api/reservations | Authenticated |
| GET | /api/reservations/mine | Authenticated |
| GET | /api/reservations | Staff |
| GET | /api/reservations/:id | Owner or staff |
| PATCH | /api/reservations/:id | Owner or staff |
| DELETE | /api/reservations/:id | Staff |

Only cancelled reservations can be permanently deleted.

### Tables

| Method | Endpoint | Access |
|--------|----------|--------|
| POST | /api/tables | Staff |
| GET | /api/tables | Staff |
| GET | /api/tables/:id | Staff |
| PATCH | /api/tables/:id | Staff |
| DELETE | /api/tables/:id | Staff |

Tables associated with reservations cannot be permanently deleted and should be deactivated instead.

## Reservation Logic

The restaurant operates seven days a week.

- Lunch reservations: 12:00–14:30
- Dinner reservations: 19:00–21:30
- Booking intervals: 30 minutes
- Reservation duration: 2 hours

The system automatically assigns the smallest available active table that can accommodate the requested number of guests.

Availability is checked against existing confirmed reservations to prevent overlapping bookings. Cancelled reservations do not occupy tables.

## Installation

Clone the repository:

```bash
git clone https://github.com/isaacveloso10/crave-server.git
cd crave-server
npm install
```

Create a .env file in the root directory:

```env
PORT=5005
MONGODB_URI=your_mongodb_connection_string
TOKEN_SECRET=your_jwt_secret
TZ=Europe/Lisbon
```

Use a recent version of Node.js that supports process.loadEnvFile().

Start the development server:

```bash
npm run dev
```

Start the production server:

```bash
npm start
```

The local API runs at http://localhost:5005/api.

## Authentication and Security

- Passwords are hashed using bcrypt.
- Authentication is handled using JSON Web Tokens.
- Protected endpoints require a Bearer token.
- Staff endpoints use role-based authorisation middleware.
- Public registration creates customer accounts only.
- CORS is configured for authorised frontend origins.
- Sensitive environment variables are excluded from version control.

## Testing

API endpoints were manually tested using Postman, including successful requests, invalid inputs, authentication errors, authorisation restrictions and reservation conflicts.

The application was also tested through the deployed React frontend.

## Author

Isaac Veloso

Ironhack Web Development Bootcamp — Final Project, 2026

GitHub: https://github.com/isaacveloso10
