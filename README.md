# BlogSpace – Full-Stack Blogging Platform

BlogSpace is a responsive blog management application built with HTML, CSS, JavaScript, Node.js, Express.js, MongoDB Atlas, Mongoose and JWT.

## Module 03: Database Integration

Module 03 integrates MongoDB-backed blog data with the frontend and adds individual blog detail pages.

### Features

- MongoDB Atlas persistence through Mongoose
- bcrypt password hashing and JWT authentication
- Registration and login
- Draft/published blog workflow
- Published blog listing on the homepage
- Search and category filtering
- Individual blog details page
- Author-scoped dashboard CRUD operations
- Protected user profile data loaded from `/api/auth/me`
- Profile page linked from the dashboard
- Loading, empty and error states
- Protected API routes and ownership checks

## Technology Stack

- Frontend: HTML5, CSS3, JavaScript
- Backend: Node.js, Express.js
- Database: MongoDB Atlas, Mongoose
- Security: bcrypt password hashing, JWT
- API testing: Postman

## Project Structure

```text
BlogSpace/
├── backend/
│   ├── config/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── .env.example
│   ├── server.js
│   └── package.json
├── blogspace/
│   ├── index.html
│   ├── blog-details.html
│   ├── login.html
│   ├── register.html
│   ├── dashboard.html
│   ├── create-blog.html
│   ├── script.js
│   └── style.css
├── postman/
├── .gitignore
└── README.md
```

## Setup

### Prerequisites

- Node.js and npm
- MongoDB Atlas database

### Backend

```bash
cd backend
npm install
cp .env.example .env
npm start
```

Update `backend/.env` with your own MongoDB Atlas URI and JWT secret. Never commit `.env`.

The backend runs at `http://localhost:5000`.

### Frontend

Serve `blogspace/` with a static server, for example:

```bash
cd blogspace
python -m http.server 8080
```

Open `http://localhost:8080/index.html`.

## API Endpoints

Base URL: `http://localhost:5000/api`

### Authentication

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register a user |
| POST | `/auth/login` | Public | Log in and receive a JWT |
| GET | `/auth/me` | JWT | Retrieve the logged-in user's name, email, and account creation date |

### Blogs

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/blogs` | JWT | Create a blog |
| GET | `/blogs` | Public | Retrieve published blogs |
| GET | `/blogs/my` | JWT | Retrieve the logged-in user's blogs |
| GET | `/blogs/:id` | Public | Retrieve one published blog |
| PUT | `/blogs/:id` | JWT/author | Update an author's blog |
| DELETE | `/blogs/:id` | JWT/author | Delete an author's blog |

`GET /blogs` supports `search` and `category` query parameters. Search matches title,
content, tags and author name; category filtering accepts values such as Technology,
Lifestyle, Education, Programming, Business, General and Other.

Protected requests use:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

## Security

- Passwords are stored as bcrypt hashes.
- JWTs are required for protected routes.
- Profile requests return only safe user fields; password hashes are never returned.
- Dashboard and profile identity data are loaded from protected backend endpoints rather than trusted from browser session storage.
- Blog update/delete operations verify author ownership.
- `.env` and environment-specific `.env` files are ignored.
- `backend/.env.example` contains placeholders only.
