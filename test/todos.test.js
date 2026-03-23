var assert = require('node:assert/strict');
var fs = require('node:fs');
var path = require('node:path');
var request = require('supertest');

var tmpDir = path.join(__dirname, 'tmp');

function deleteModule(modulePath) {
  delete require.cache[require.resolve(modulePath)];
}

function closeDb(db) {
  return new Promise(function(resolve, reject) {
    db.close(function(err) {
      if (err) { return reject(err); }
      resolve();
    });
  });
}

function getRow(db, sql, params) {
  return new Promise(function(resolve, reject) {
    db.get(sql, params, function(err, row) {
      if (err) { return reject(err); }
      resolve(row);
    });
  });
}

function run(db, sql, params) {
  return new Promise(function(resolve, reject) {
    db.run(sql, params, function(err) {
      if (err) { return reject(err); }
      resolve(this);
    });
  });
}

async function createFixture() {
  fs.mkdirSync(tmpDir, { recursive: true });

  var dbPath = path.join(tmpDir, 'todos-' + Date.now() + '-' + Math.random().toString(16).slice(2) + '.db');
  process.env.TODOS_DB_PATH = dbPath;

  deleteModule('../db');
  deleteModule('../routes/index');
  deleteModule('../app');

  return {
    app: require('../app'),
    db: require('../db'),
    dbPath: dbPath
  };
}

async function withFixture(fn) {
  var fixture = await createFixture();
  try {
    await fn(fixture);
  } finally {
    await closeDb(fixture.db);
    fs.rmSync(fixture.dbPath, { force: true });
    delete process.env.TODOS_DB_PATH;
  }
}

async function runTest(name, fn) {
  try {
    await fn();
    console.log('PASS ' + name);
  } catch (err) {
    console.error('FAIL ' + name);
    throw err;
  }
}

async function main() {
  await runTest('creates a todo with priority and due date', async function() {
    await withFixture(async function(fixture) {
      await request(fixture.app)
        .post('/')
        .type('form')
        .send({
          title: 'Ship product upgrade',
          priority: 'high',
          due_date: '2026-04-01'
        })
        .expect(302)
        .expect('Location', '/');

      var row = await getRow(fixture.db, 'SELECT title, priority, due_date, completed FROM todos', []);
      assert.deepEqual(row, {
        title: 'Ship product upgrade',
        priority: 'high',
        due_date: '2026-04-01',
        completed: null
      });
    });
  });

  await runTest('defaults priority to medium and due date to null on create', async function() {
    await withFixture(async function(fixture) {
      await request(fixture.app)
        .post('/')
        .type('form')
        .send({ title: 'Default fields' })
        .expect(302);

      var row = await getRow(fixture.db, 'SELECT priority, due_date FROM todos', []);
      assert.equal(row.priority, 'medium');
      assert.equal(row.due_date, null);
    });
  });

  await runTest('rejects invalid priority on create', async function() {
    await withFixture(async function(fixture) {
      await request(fixture.app)
        .post('/')
        .type('form')
        .send({
          title: 'Bad priority',
          priority: 'urgent'
        })
        .expect(400);

      var row = await getRow(fixture.db, 'SELECT COUNT(*) AS count FROM todos', []);
      assert.equal(row.count, 0);
    });
  });

  await runTest('rejects malformed due date on create', async function() {
    await withFixture(async function(fixture) {
      await request(fixture.app)
        .post('/')
        .type('form')
        .send({
          title: 'Bad due date',
          due_date: '2026-02-30'
        })
        .expect(400);

      var row = await getRow(fixture.db, 'SELECT COUNT(*) AS count FROM todos', []);
      assert.equal(row.count, 0);
    });
  });

  await runTest('updates priority and clears due date', async function() {
    await withFixture(async function(fixture) {
      var result = await run(
        fixture.db,
        'INSERT INTO todos (title, completed, priority, due_date) VALUES (?, ?, ?, ?)',
        ['Existing todo', 1, 'low', '2026-05-10']
      );

      await request(fixture.app)
        .post('/' + result.lastID)
        .type('form')
        .send({
          title: 'Existing todo updated',
          completed: 'on',
          priority: 'medium',
          due_date: ''
        })
        .expect(302)
        .expect('Location', '/');

      var row = await getRow(
        fixture.db,
        'SELECT title, completed, priority, due_date FROM todos WHERE id = ?',
        [result.lastID]
      );
      assert.deepEqual(row, {
        title: 'Existing todo updated',
        completed: 1,
        priority: 'medium',
        due_date: null
      });
    });
  });

  await runTest('rejects invalid update fields without changing the todo', async function() {
    await withFixture(async function(fixture) {
      var result = await run(
        fixture.db,
        'INSERT INTO todos (title, completed, priority, due_date) VALUES (?, ?, ?, ?)',
        ['Stable todo', null, 'medium', '2026-06-15']
      );

      await request(fixture.app)
        .post('/' + result.lastID)
        .type('form')
        .send({
          title: 'Stable todo',
          priority: 'invalid',
          due_date: 'not-a-date'
        })
        .expect(400);

      var row = await getRow(
        fixture.db,
        'SELECT title, completed, priority, due_date FROM todos WHERE id = ?',
        [result.lastID]
      );
      assert.deepEqual(row, {
        title: 'Stable todo',
        completed: null,
        priority: 'medium',
        due_date: '2026-06-15'
      });
    });
  });

  await runTest('keeps blank-title update behavior by deleting the todo', async function() {
    await withFixture(async function(fixture) {
      var result = await run(
        fixture.db,
        'INSERT INTO todos (title, completed, priority, due_date) VALUES (?, ?, ?, ?)',
        ['Delete me', null, 'high', null]
      );

      await request(fixture.app)
        .post('/' + result.lastID)
        .type('form')
        .send({
          title: '   ',
          priority: 'high',
          due_date: ''
        })
        .expect(302);

      var row = await getRow(fixture.db, 'SELECT COUNT(*) AS count FROM todos WHERE id = ?', [result.lastID]);
      assert.equal(row.count, 0);
    });
  });
}

main().catch(function(err) {
  console.error(err);
  process.exitCode = 1;
});
