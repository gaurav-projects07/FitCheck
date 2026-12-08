# FitCheck

**A student-focused platform for discovering internships and checking eligibility based on profile requirements.**

FitCheck aims to simplify internship discovery by helping students explore opportunities, understand eligibility requirements and manage their internship applications.

## Project Status

Currently in development.

### Implemented

- RESTful API using Node.js and Express.js
- MySQL database integration
- Internship CRUD operations
- Search, filtering and sorting
- Pagination
- Request validation and centralized error handling
- Automated backend testing using Jest and Supertest

### Planned

- React.js frontend
- Student registration and authentication
- Student profiles
- Rule-based internship eligibility analysis
- Saved internships and application tracking
- Docker and cloud deployment

## Technology Stack

| Category | Technology |
|---|---|
| Frontend | React.js, JavaScript, HTML, CSS, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MySQL |
| Database Driver | mysql2 |
| Testing | Jest, Supertest |
| Environment Configuration | dotenv |
| Version Control | Git, GitHub |

## Features

### Internship Management

- Retrieve all internships.
- Retrieve an internship by ID.
- Create new internship listings.
- Update internship details using PUT and PATCH.
- Delete internship listings.

### Search and Filtering

- Search by company and location.
- Filter by work mode.
- Filter paid and unpaid internships.
- Filter using minimum and maximum stipend amounts.
- Sort by newest, company name and stipend.
- Paginate search results.

### Backend Reliability

- Input validation.
- Parameterized SQL queries.
- Centralized error handling.
- Appropriate HTTP status codes.
- Automated API tests.

## Project Structure

```text
FitCheck/
├── config/
│   ├── db.js
│   └── testDb.js
├── controllers/
│   └── internshipController.js
├── routes/
│   └── internshipRoutes.js
├── services/
│   └── internshipService.js
├── tests/
│   ├── internship.test.js
│   └── setup.js
├── .env.example
├── .gitignore
├── app.js
├── server.js
├── package.json
├── package-lock.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js
- npm
- MySQL Server
- Git

### 1. Clone the repository

```bash
git clone https://github.com/gaurav-projects07/FitCheck.git
```

Navigate into the project directory:

```bash
cd FitCheck
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure MySQL

Create the development database:

```sql
CREATE DATABASE fitcheck;
```

Select the database:

```sql
USE fitcheck;
```

Create the internships table:

```sql
CREATE TABLE internships (
    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    company VARCHAR(100) NOT NULL,
    role VARCHAR(150) NOT NULL,
    location VARCHAR(100) NOT NULL,
    description TEXT,
    work_mode VARCHAR(20),
    stipend_amount DECIMAL(10,2),
    stipend_currency CHAR(3),
    application_url VARCHAR(2048),
    source_url VARCHAR(2048),
    application_deadline DATE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

### 4. Configure environment variables

Create your local `.env` file using the example:

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env
```

Update `.env` with your own MySQL credentials:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=your_mysql_username
DB_PASSWORD=your_mysql_password
DB_NAME=fitcheck
PORT=3000
```

Do not commit your `.env` file or expose database credentials.

### 5. Start the backend server

```bash
node server.js
```

The server runs on:

```text
http://localhost:3000
```

The API base URL is:

```text
http://localhost:3000/api
```

## API Documentation

### Base URL

```text
http://localhost:3000/api
```

### Internship Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/internships` | Retrieve all internships |
| GET | `/internships/:id` | Retrieve an internship by ID |
| POST | `/internships` | Create an internship |
| PUT | `/internships/:id` | Replace internship details |
| PATCH | `/internships/:id` | Partially update an internship |
| DELETE | `/internships/:id` | Delete an internship |
| GET | `/search` | Search and filter internships |

### Search and Filtering

The search endpoint supports the following query parameters:

| Parameter | Description |
|---|---|
| `company` | Filter by company |
| `location` | Filter by location |
| `work_mode` | Filter by work mode |
| `stipend_type` | Filter paid or unpaid internships |
| `min_stipend` | Minimum stipend amount |
| `max_stipend` | Maximum stipend amount |
| `page` | Page number |
| `limit` | Number of results per page |
| `sortBy` | Sorting method |

Supported sorting options:

- `newest`
- `company`
- `stipend`

Example:

```text
GET /api/search?location=Delhi&stipend_type=paid&page=1&limit=10&sortBy=newest
```

Search responses include internship records, pagination metadata, applied filters and sorting information.

### Internship Data Fields

| Field | Description |
|---|---|
| `id` | Unique internship ID |
| `company` | Company name |
| `role` | Internship role |
| `location` | Internship location |
| `description` | Internship description |
| `work_mode` | Work arrangement |
| `stipend_amount` | Stipend amount |
| `stipend_currency` | Three-character currency code |
| `application_url` | Official application link |
| `source_url` | Source of the listing |
| `application_deadline` | Application deadline |
| `created_at` | Record creation timestamp |

## Testing

FitCheck uses Jest and Supertest for automated backend testing.

Run the test suite:

```bash
npm test -- --runInBand
```

The test setup uses a separate MySQL database named:

```text
fitcheck_test
```

Create this database before running tests:

```sql
CREATE DATABASE fitcheck_test;
```

The automated test setup clears the test table and inserts fresh test records before each test.

**Latest verified test results:** 56 tests passing.

## Environment Variables

| Variable | Description |
|---|---|
| `DB_HOST` | MySQL host |
| `DB_PORT` | MySQL port |
| `DB_USER` | MySQL username |
| `DB_PASSWORD` | MySQL password |
| `DB_NAME` | Development database name |
| `PORT` | Backend server port |

## Future Improvements

- Student authentication and authorization.
- Student profile management.
- Internship eligibility matching engine.
- Saved internships and application tracking.
- Frontend integration.
- Automated frontend testing.
- Docker containerization.
- Cloud deployment.

## Author

**Gaurav Mishra**

GitHub: [gaurav-projects07](https://github.com/gaurav-projects07)

---

*FitCheck is an ongoing full-stack development project.*

