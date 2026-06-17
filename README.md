# Notes App Backend API

A complete, secure, and professional RESTful API for a Notes Application built using Node.js, Express, and MongoDB (Mongoose). It provides secure user authentication, CRUD operations for notes, soft-deletes, archiving, and relational data population.

## Features

- 🔐 **Authentication & Security**: User Registration and Login with bcrypt password hashing and JSON Web Tokens (JWT).
- 📝 **Notes CRUD**: Create, Read, Update, and Delete notes.
- 🛡️ **Access Control**: Users can only access, modify, or delete notes that they own.
- 🗃️ **Archiving**: Ability to archive and unarchive notes to clear up active lists.
- 🗑️ **Soft Delete**: Trashing system allowing notes to be soft-deleted, listed in trash, restored, or permanently deleted.
- 🔗 **Mongoose Populate**: Fetching note details populates owner profile details (and vice versa for user profile populating user's active notes).
- ☁️ **Zero-Config Database Fallback**: Automatically connects to local MongoDB, but falls back seamlessly to an in-memory database (`mongodb-memory-server`) if a local database service isn't running.

---

## Tech Stack

- **Runtime**: Node.js (v18+)
- **Framework**: Express.js
- **Database ORM**: Mongoose (MongoDB)
- **Security**: JWT (jsonwebtoken), bcryptjs
- **Development Tools**: nodemon, mongodb-memory-server (fallback)

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) installed (v18 or higher recommended).
- Optional: MongoDB installed locally. (If not installed, the app will automatically spin up an in-memory database).

### Installation

1. Clone the repository and navigate to the project directory:
   ```bash
   git clone https://github.com/PrajwalChaple/Syntecxhub_NotesAppBackend.git
   cd Syntecxhub_NotesAppBackend
   ```

2. Install the required dependencies:
   ```bash
   npm install
   ```

3. Create your environment variables file. You can copy the example file:
   ```bash
   cp .env.example .env
   ```

4. Open the `.env` file and customize your variables (e.g., `PORT`, `MONGO_URI`, `JWT_SECRET`).

---

## Running the Application

### Development Mode (with hot-reload)
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

---

## Running Integration Tests

An automated E2E integration test script is included in the project root to verify registration, login, note creation, updating, deletion, archiving, soft-delete, Mongoose population, and unauthorized access controls.

To run the integration tests:
1. Ensure the backend server is running (`npm run dev`).
2. Run the test script in a separate terminal:
   ```bash
   node test.js
   ```

---

## API Documentation

### Authentication Endpoints

| Method | Endpoint | Description | Access | Request Body |
| :--- | :--- | :--- | :--- | :--- |
| **POST** | `/api/auth/register` | Register a new user | Public | `{ "name": "...", "email": "...", "password": "..." }` |
| **POST** | `/api/auth/login` | Authenticate user & get JWT | Public | `{ "email": "...", "password": "..." }` |
| **GET** | `/api/auth/profile` | Get logged-in user profile & their notes | Private | *None (Requires Bearer token)* |

### Notes Endpoints (Private / Requires JWT Authorization Header)

All note routes expect a header: `Authorization: Bearer <your_jwt_token>`

| Method | Endpoint | Description | Query Parameters / Body |
| :--- | :--- | :--- | :--- |
| **POST** | `/api/notes` | Create a new note | `{ "title": "...", "content": "..." }` |
| **GET** | `/api/notes` | Fetch active notes | *Optional*: `?archived=true` (for archive) or `?deleted=true` (for trash) |
| **GET** | `/api/notes/:id` | Fetch details of a single note (populates owner info) | *None* |
| **PUT** | `/api/notes/:id` | Update note title or content | `{ "title": "...", "content": "..." }` |
| **PUT** | `/api/notes/:id/archive` | Toggle note archiving status | *None* |
| **DELETE** | `/api/notes/:id` | Soft-delete note (move to trash) | *None* |
| **PUT** | `/api/notes/:id/restore` | Restore soft-deleted note from trash | *None* |
| **DELETE** | `/api/notes/:id/permanent` | Permanently delete note from database | *None* |

---

## Project Structure

```text
├── src/
│   ├── config/
│   │   └── db.js            # MongoDB connection + memory fallback setup
│   ├── controllers/
│   │   ├── authController.js# User registry, login, profile aggregation
│   │   └── noteController.js# Notes CRUD & archive/trash controls
│   ├── middleware/
│   │   └── authMiddleware.js# JWT verification middleware
│   ├── models/
│   │   ├── User.js          # User schema & virtual populates
│   │   └── Note.js          # Note schema & relations
│   ├── routes/
│   │   ├── authRoutes.js    # Express routing for authentication
│   │   └── noteRoutes.js    # Express routing for notes
│   └── server.js            # Express application entry-point
├── .env.example             # Template for local configurations
├── .gitignore               # Ignored files list
├── package.json             # NPM metadata and dependencies
└── test.js                  # Integration test suite
```
