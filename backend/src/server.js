// TaskFlow - starts the API and connects it to PostgreSQL
const { Pool } = require("pg");
const { createApp } = require("./app");

const PORT = Number(process.env.PORT) || 3000;

// "db" is the service name in Docker Compose and in Kubernetes; their internal
// DNS turns that name into the database container's IP address.
const pool = new Pool({
  host: process.env.DB_HOST || "db",
  port: 5432,
  user: process.env.DB_USER || "taskflow_app",
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "taskflow",
});

// Log (don't crash on) errors from idle database connections
pool.on("error", (err) => console.error("Postgres pool error:", err.message));

const server = createApp(pool).listen(PORT, () => console.log(`TaskFlow API listening on port ${PORT}`));

// Graceful shutdown so `docker stop` doesn't have to kill the process
for (const sig of ["SIGTERM", "SIGINT"]) {
  process.on(sig, () => server.close(() => pool.end().then(() => process.exit(0))));
}
