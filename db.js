var sqlite3 = require('sqlite3');
var mkdirp = require('mkdirp');

mkdirp.sync('./var/db');

var db = new sqlite3.Database('./var/db/todos.db');

db.serialize(function() {
  db.run("CREATE TABLE IF NOT EXISTS todos ( \
    id INTEGER PRIMARY KEY, \
    title TEXT NOT NULL, \
    completed INTEGER, \
    priority TEXT NOT NULL DEFAULT 'medium', \
    due_date TEXT \
  )");
  // Migrate existing databases that predate the priority/due_date columns.
  db.run("ALTER TABLE todos ADD COLUMN priority TEXT NOT NULL DEFAULT 'medium'", function() {});
  db.run("ALTER TABLE todos ADD COLUMN due_date TEXT", function() {});
});

module.exports = db;
