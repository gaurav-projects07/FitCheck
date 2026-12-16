# FitCheck – Frontend

The FitCheck frontend is built using React and JavaScript. It provides the user interface for discovering internships, filtering opportunities, viewing internship details, and checking eligibility.

## Tech Stack

- React 19
- JavaScript (ES Modules)
- Vite
- React Router
- Tailwind CSS v4
- ESLint

## Prerequisites

- Node.js
- npm
- FitCheck backend running locally

## Installation

Navigate to the frontend directory:

```bash
cd client
```

Install dependencies:

```bash
npm install
```

## Development

Start the Vite development server:

```bash
npm run dev
```

The frontend is available at the local URL displayed by Vite, usually:

`http://localhost:5173`

## Backend Connection

The Vite development server proxies requests beginning with `/api` to:

`http://localhost:3000`

Make sure the FitCheck backend is running before using API-dependent functionality.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Create production build |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint checks |

## Production Build

Generate the production build:

```bash
npm run build
```

The generated files are placed in the `dist` directory.