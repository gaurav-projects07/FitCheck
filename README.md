# FitCheck

**A student-focused platform for discovering internships and checking eligibility based on profile requirements.**

FitCheck aims to simplify internship discovery by helping students explore opportunities, understand eligibility requirements, and manage their internship applications.

## Project Status

Currently in development.

### Implemented

- RESTful API using Node.js and Express.js.
- MySQL database integration.
- Internship CRUD operations.
- Search, filtering, and sorting.
- Pagination.
- Request validation and centralized error handling.
- Database-level CHECK constraints.
- Structured application logging using Winston.
- API documentation using Swagger and OpenAPI.
- Automated backend testing using Jest and Supertest.

### Planned

- React.js frontend.
- Student registration and authentication.
- Student profiles.
- Rule-based internship eligibility analysis.
- Saved internships and application tracking.
- Docker and cloud deployment.

## Technology Stack

| Category | Technology |
|---|---|
| Frontend | React.js, JavaScript, HTML, CSS, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MySQL |
| Database Driver | mysql2 |
| API Documentation | Swagger UI, swagger-jsdoc, OpenAPI |
| Testing | Jest, Supertest |
| Logging | Winston |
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
- Sort by newest, company name, and stipend.
- Paginate search results.

### Backend Reliability

- Input validation.
- Parameterized SQL queries.
- Centralized error handling.
- Appropriate HTTP status codes.
- Structured application logging.
- Database-level validation constraints.
- Automated API tests.

## Project Structure

```text
FitCheck/
├── config/
│   ├── db.js
│   ├── testDb.js
│   ├── logger.js
│   └── swagger.js
├── controllers/
│   └── internshipController.js
├── database/
│   └── schema.sql
├── docs/
├── middleware/
│   └── errorHandler.js
├── routes/
│   └── internshipRoutes.js
├── services/
│   └── internshipService.js
├── tests/
│   ├── internship.test.js
│   └── setup.js
├── logs/
├── .env
├── .env.example
├── .gitignore
├── app.js
├── server.js
├── test-db.js
├── package.json
├── package-lock.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js
- npm
- MySQL Server
- MySQL command-line client
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/gaurav-projects07/FitCheck.git
```

Navigate into the project directory:

```bash
cd FitCheck
```

### 2. Install Dependencies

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

Create the internships table using the project schema.

**Windows PowerShell:**

```powershell
Get-Content .\database\schema.sql | mysql -u root -p fitcheck
```

**Linux / macOS:**

```bash
mysql -u root -p fitcheck < database/schema.sql
```

The schema includes database-level CHECK constraints for:

- Nonnegative stipend amounts.
- Valid work modes (`Remote`, `Hybrid`, `On-site`).
- Three-letter uppercase stipend currencies.

### 4. Configure Environment Variables

Create your local `.env` file using the example.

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

### 5. Start the Backend Server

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

FitCheck uses Swagger UI and OpenAPI for interactive API documentation.

Once the backend server is running, access:

```text
http://localhost:3000/api-docs
```

The documentation provides details about available endpoints, request parameters, request bodies, and API responses.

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

Search responses include internship records, pagination metadata, applied filters, and sorting information.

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

## Database Validation

FitCheck uses MySQL CHECK constraints to enforce important data integrity rules.

| Constraint | Validation |
|---|---|
| `chk_stipend_nonnegative` | Stipend cannot be negative |
| `chk_work_mode` | Work mode must be Remote, Hybrid, or On-site |
| `chk_stipend_currency` | Currency must contain three uppercase letters |

The schema definition is maintained in:

```text
database/schema.sql
```

Both development and test databases should use this schema.

## Testing

FitCheck uses Jest and Supertest for automated backend testing.

Run the complete test suite:

```bash
npm test -- --runInBand
```

For additional diagnostics:

```bash
npm test -- --runInBand --detectOpenHandles
```

### Test Database Setup

The test environment uses a separate MySQL database:

```text
fitcheck_test
```

Create the database:

```sql
CREATE DATABASE fitcheck_test;
```

Create its internships table using the same project schema.

**Windows PowerShell:**

```powershell
Get-Content .\database\schema.sql | mysql -u root -p fitcheck_test
```

**Linux / macOS:**

```bash
mysql -u root -p fitcheck_test < database/schema.sql
```

The automated test setup:

- Clears previous test records before each test.
- Resets the AUTO_INCREMENT counter.
- Inserts fresh test records.
- Closes the test database connection after all tests.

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
- Frontend integration using React.js.
- Automated frontend testing.
- Docker containerization.
- Cloud deployment.

## Author

**Gaurav Mishra**

GitHub: [gaurav-projects07](https://github.com/gaurav-projects07)

---

*FitCheck is an ongoing full-stack development project.*
