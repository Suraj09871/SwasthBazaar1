const Datastore = require("nedb-promises");
const path = require("path");

const dbDir = path.join(__dirname, "..", "data");

const db = {
  users: Datastore.create({ filename: path.join(dbDir, "users.db"), autoload: true }),
  products: Datastore.create({ filename: path.join(dbDir, "products.db"), autoload: true }),
  carts: Datastore.create({ filename: path.join(dbDir, "carts.db"), autoload: true }),
  orders: Datastore.create({ filename: path.join(dbDir, "orders.db"), autoload: true }),
  newsletters: Datastore.create({ filename: path.join(dbDir, "newsletters.db"), autoload: true }),
  contacts: Datastore.create({ filename: path.join(dbDir, "contacts.db"), autoload: true }),
};

// Create indexes
db.users.ensureIndex({ fieldName: "email", unique: true });
db.newsletters.ensureIndex({ fieldName: "email", unique: true });

module.exports = db;
