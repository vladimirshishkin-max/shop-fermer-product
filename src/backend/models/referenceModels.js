const db = require('../backend/config/db');

// Универсальная модель для простых справочников.
// table, columns и selectSql заданы нами в коде, а не приходят из запросов, поэтому SQL безопасен.
function createReferenceModel({ table, columns, selectSql, orderBy = 't.name' }) {
  const model = {
    getAll() {
      return db.prepare(`${selectSql} ORDER BY ${orderBy}`).all();
    },
    getById(id) {
      return db.prepare(`${selectSql} WHERE t.id = ?`).get(id);
    },
    create(data) {
      const cols = columns.join(', ');
      const params = columns.map((c) => `@${c}`).join(', ');
      const info = db.prepare(`INSERT INTO ${table} (${cols}) VALUES (${params})`).run(data);
      return model.getById(info.lastInsertRowid);
    },
    update(id, data) {
      const set = columns.map((c) => `${c} = @${c}`).join(', ');
      const info = db.prepare(`UPDATE ${table} SET ${set} WHERE id = @id`).run({ ...data, id });
      return info.changes > 0 ? model.getById(id) : null;
    },
    remove(id) {
      return db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id).changes > 0;
    },
  };
  return model;
}

module.exports = {
  units: createReferenceModel({
    table: 'units',
    columns: ['name'],
    selectSql: 'SELECT t.id, t.name FROM units t',
  }),
  farms: createReferenceModel({
    table: 'farms',
    columns: ['name', 'description'],
    selectSql: 'SELECT t.id, t.name, t.description FROM farms t',
  }),
  zones: createReferenceModel({
    table: 'delivery_zones',
    columns: ['name', 'conditions'],
    selectSql: 'SELECT t.id, t.name, t.conditions FROM delivery_zones t',
  }),
  streets: createReferenceModel({
    table: 'streets',
    columns: ['zone_id', 'name'],
    selectSql: `SELECT t.id, t.name, t.zone_id, z.name AS zone_name
                FROM streets t JOIN delivery_zones z ON z.id = t.zone_id`,
  }),
};