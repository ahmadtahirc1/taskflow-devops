// Decides whether a task is shown for the current search text and filter.
// Kept in its own file so it can be unit tested without a browser.
function matches(text, done, search, filter) {
  if (filter === "open" && done) return false;
  if (filter === "done" && !done) return false;
  return text.toLowerCase().includes(search.trim().toLowerCase());
}

if (typeof module !== "undefined") module.exports = { matches };
