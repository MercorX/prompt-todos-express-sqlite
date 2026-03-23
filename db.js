var sqlite3 = require('sqlite3');
var mkdirp = require('mkdirp');

mkdirp.sync('./var/db');

var dbPath = process.env.TODOS_DB_PATH || './var/db/todos.db';
var db = new sqlite3.Database(dbPath);

function ensureColumn(name, definition, done) {
  db.all('PRAGMA table_info(todos)', [], function(err, rows) {
    if (err) { return done(err); }
    var hasColumn = rows.some(function(row) { return row.name === name; });
    if (hasColumn) { return done(); }
    db.run('ALTER TABLE todos ADD COLUMN ' + name + ' ' + definition, done);
  });
}

db.serialize(function() {
  db.run("CREATE TABLE IF NOT EXISTS todos ( \
    id INTEGER PRIMARY KEY, \
    title TEXT NOT NULL, \
    completed INTEGER, \
    priority TEXT NOT NULL DEFAULT 'medium', \
    due_date TEXT \
  )");

  ensureColumn('priority', "TEXT NOT NULL DEFAULT 'medium'", function(err) {
    if (err) { throw err; }
  });
  ensureColumn('due_date', 'TEXT', function(err) {
    if (err) { throw err; }
  });
});

module.exports = db;
