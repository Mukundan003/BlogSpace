# BlogSpace – Full-Stack Blogging Platform

BlogSpace is a responsive blogging platform where users can register, log in, create blog posts, manage their stories, and explore content shared by other writers.

## Features

- User registration and login
- JWT-based authentication
- Create, read, update, and delete blog posts
- Personal dashboard
- Draft and published post management
- Public blog listing
- MongoDB database integration

## Technology Stack

### Frontend
- HTML5
- CSS3
- JavaScript

### Backend
- Node.js
- Express.js
- MongoDB Atlas
- Mongoose
- JWT
- bcrypt

### API Testing
- Postman

## Project Structure

```text
BlogSpace/
├── backend/
│   ├── config/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── server.js
│   └── package.json
├── blogspace/
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   ├── dashboard.html
│   ├── create-blog.html
│   ├── script.js
│   └── style.css
├── docs/
├── postman/
├── .gitignore
└── README.md

## Installation and Setup

### Prerequisites

Make sure you have installed:

- [Node.js](https://nodejs.org/)
- npm (included with Node.js)
- MongoDB Atlas account
- Visual Studio Code

### 1. Clone the repository

```bash
git clone https://github.com/Mukundan003/BlogSpace.git
cd BlogSpace
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Configure environment variables

Create a `.env` file inside the `backend` folder.

Use the following structure:

```env
PORT=5000
JWT_SECRET=your_secure_random_secret
MONGODB_URI=your_mongodb_connection_string
```

Replace the placeholder values with your own credentials. Never upload your actual `.env` file to GitHub.

### 4. Start the backend server

```bash
npm run dev
```

The backend should run at:

`http://localhost:5000`

### 5. Run the frontend

Open the `blogspace` folder in VS Code and launch `index.html` using the Live Server extension.

The frontend will be available at a local address such as:

`http://127.0.0.1:5500/blogspace/index.html`

### 6. Test the APIs

Use Postman to test registration, login, blog creation, retrieval, updating and deletion.

## API Documentation

Base URL:

`http://localhost:5000/api`

### Authentication APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a new user |
| POST | `/auth/login` | Log in an existing user |

### Blog APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/blogs` | Create a blog |
| GET | `/blogs` | Retrieve published/public blogs |
| GET | `/blogs/my` | Retrieve the logged-in user's blogs |
| PUT | `/blogs/:id` | Update a blog |
| DELETE | `/blogs/:id` | Delete a blog |

### Authentication

Protected blog operations require a JWT access token.

Include the following HTTP header:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

### Error Handling

The API returns appropriate HTTP status codes and JSON responses for successful requests, validation errors, unauthorized access and server errors.