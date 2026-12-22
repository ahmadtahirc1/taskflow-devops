// TaskFlow - backend REST API (Express)
// Author: Muhammad Ahmad - FA23-BSE-217 - CSC418
//
// createApp() receives the database pool as a parameter. The real server passes
// a PostgreSQL pool; the automated tests pass a fake one.
const os = require("os");
const express = require("express");

const PRIORITIES = ["low", "medium", "high"];
const COLUMNS =
  "id, title, course, priority, done, to_char(due_date, 'YYYY-MM-DD') AS due_date, created_at";

// Returns a clean task object, or an error message
function readTask(body = {}) {
  const title = String(body.title || "").trim();
  const course = String(body.course || "").trim();
  const priority = String(body.priority || "medium");
  const dueDate = String(body.due_date || "").trim();

  if (!title || !course) return { error: "title and course are required" };
  if (!PRIORITIES.includes(priority)) return { error: "priority must be low, medium or high" };
  if (dueDate && !isRealDate(dueDate)) return { error: "due_date must be YYYY-MM-DD" };

  return {
    task: {
      title: title.slice(0, 120),
      course: course.slice(0, 60),
      priority,
      dueDate: dueDate || null,
    },
  };
}

function isRealDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(text + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

function createApp(pool) {
  // Express 4 does not catch errors thrown in async handlers; this wrapper
  // forwards them to the error middleware instead of crashing the process.
  const ah = (fn) => (req, res, next) => fn(req, res, next).catch(next);
  const taskId = (req) => {
    const id = Number(req.params.id);
    return Number.isInteger(id) && id > 0 ? id : null;
  };

  const app = express();
  app.use(express.json());

  // Used by Docker and Kubernetes health checks. 200 only if the DB answers.
  app.get("/health", async (_req, res) => {
    try {
      await pool.query("SELECT 1");
      res.json({ status: "ok", db: "connected" });
    } catch {
      res.status(503).json({ status: "error", db: "disconnected" });
    }
  });

  // Which container / pod answered (shows load balancing in Kubernetes)
  app.get("/api/info", (_req, res) => {
    res.json({ app: "TaskFlow", author: "Muhammad Ahmad", regNo: "FA23-BSE-217", host: os.hostname() });
  });

  app.get("/api/tasks", ah(async (_req, res) => {
    const { rows } = await pool.query(
      `SELECT ${COLUMNS} FROM tasks ORDER BY done ASC, id DESC`
    );
    res.json(rows);
  }));

  app.get("/api/stats", ah(async (_req, res) => {
    const totals = await pool.query(
      `SELECT COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE done)::int AS done,
              COUNT(*) FILTER (WHERE NOT done)::int AS open,
              COUNT(*) FILTER (WHERE NOT done AND due_date < CURRENT_DATE)::int AS overdue
       FROM tasks`
    );
    const courses = await pool.query(
      `SELECT course, COUNT(*)::int AS total, COUNT(*) FILTER (WHERE done)::int AS done
       FROM tasks GROUP BY course ORDER BY course`
    );
    res.json({ ...totals.rows[0], courses: courses.rows });
  }));

  app.post("/api/tasks", ah(async (req, res) => {
    const { task, error } = readTask(req.body);
    if (error) return res.status(400).json({ error });
    // $1..$4 are parameters, so user input is never pasted into the SQL text
    const { rows } = await pool.query(
      `INSERT INTO tasks (title, course, priority, due_date)
       VALUES ($1, $2, $3, $4) RETURNING ${COLUMNS}`,
      [task.title, task.course, task.priority, task.dueDate]
    );
    res.status(201).json(rows[0]);
  }));

  // Mark a task done / not done
  app.patch("/api/tasks/:id", ah(async (req, res) => {
    const id = taskId(req);
    if (!id) return res.status(400).json({ error: "bad id" });
    const { rows } = await pool.query(
      `UPDATE tasks SET done = $1 WHERE id = $2 RETURNING ${COLUMNS}`,
      [Boolean(req.body.done), id]
    );
    if (!rows.length) return res.status(404).json({ error: "task not found" });
    res.json(rows[0]);
  }));

  app.delete("/api/tasks/:id", ah(async (req, res) => {
    const id = taskId(req);
    if (!id) return res.status(400).json({ error: "bad id" });
    await pool.query("DELETE FROM tasks WHERE id = $1", [id]);
    res.status(204).end();
  }));

  app.use((err, _req, res, _next) => {
    console.error(err.message);
    res.status(err.status || 500).json({ error: err.status ? "Bad request" : "Internal server error" });
  });

  return app;
}

module.exports = { createApp, readTask };
