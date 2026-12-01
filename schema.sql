-- Database for the Spice Garden food ordering website.
-- server.py runs this automatically the first time if restaurant.db does not exist.

CREATE TABLE menu (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL,
  category    TEXT    NOT NULL,
  description TEXT,
  price       INTEGER NOT NULL,          -- in rupees
  available   INTEGER NOT NULL DEFAULT 1 -- 1 = shown on site, 0 = hidden
);

CREATE TABLE orders (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_name  TEXT    NOT NULL,
  phone          TEXT    NOT NULL,
  address        TEXT    NOT NULL,
  payment_method TEXT    NOT NULL,       -- UPI, Card or Cash
  status         TEXT    NOT NULL,       -- PAID or PENDING (cash on delivery)
  total          INTEGER NOT NULL,
  created_at     TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE order_items (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  menu_id  INTEGER NOT NULL REFERENCES menu(id),
  quantity INTEGER NOT NULL,
  price    INTEGER NOT NULL               -- price at the time of the order
);

INSERT INTO menu (name, category, description, price) VALUES
  ('Paneer Tikka',      'Starters',    'Grilled cottage cheese cubes marinated in spices.',       220),
  ('Veg Spring Rolls',  'Starters',    'Crispy rolls stuffed with fresh vegetables.',             160),
  ('Chicken 65',        'Starters',    'Spicy deep-fried chicken with curry leaves.',             240),
  ('Butter Chicken',    'Main Course', 'Tender chicken in a rich tomato and butter gravy.',       320),
  ('Veg Biryani',       'Main Course', 'Fragrant basmati rice cooked with mixed vegetables.',     250),
  ('Masala Dosa',       'Main Course', 'Crispy rice crepe with potato filling, chutney, sambar.', 120),
  ('Gulab Jamun',       'Desserts',    'Soft milk dumplings soaked in sugar syrup.',               90),
  ('Chocolate Brownie', 'Desserts',    'Warm brownie served with vanilla ice cream.',             140),
  ('Mango Lassi',       'Drinks',      'Chilled yogurt drink blended with mango.',                100),
  ('Masala Chai',       'Drinks',      'Hot tea brewed with milk and spices.',                     40),
  ('Fresh Lime Soda',   'Drinks',      'Sweet or salted, served chilled.',                         70);
