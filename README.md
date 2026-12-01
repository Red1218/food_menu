# Spice Garden – Food Ordering Website with SQL

A restaurant website where customers browse the menu, add items to a cart and pay (demo payment).
Every order is saved in an **SQLite database** (`restaurant.db`) that you can query with SQL commands in the terminal.

---

## 1. What you need

- **Python 3.12 or newer**. Check with `python --version`.
- A web browser.
- Nothing else to install. The project only uses Python's built-in modules.

## 2. Project files

```
food_menu/
├── server.py       Python web server: shows the website and saves orders to the database
├── schema.sql      SQL that creates the tables and adds the menu items
├── restaurant.db   The SQLite database (created automatically on first run)
└── public/         The website shown in the browser
    ├── index.html  Page layout: menu, cart, checkout form
    ├── style.css   Colours and layout
    └── app.js      Cart logic; talks to the server
```

## 3. How it works

```
 Browser (index.html + app.js)
        │   GET  /api/menu    → asks for the menu
        │   POST /api/orders  → sends the cart + customer details
        ▼
 server.py (Python)
        │   SELECT ... FROM menu
        │   INSERT INTO orders / order_items
        ▼
 restaurant.db (SQLite)  ◄──  you run SQL here from the terminal
```

- **Frontend** (HTML/CSS/JavaScript): what the customer sees.
- **Backend** (`server.py`): receives requests, checks the data and runs SQL.
- **Database** (`restaurant.db`): stores the menu and orders in tables.

> The server always takes prices from the database, never from the browser, so a customer can't change the price.

## 4. Database tables

**menu**: the dishes

| Column | Type | Meaning |
|---|---|---|
| id | INTEGER PRIMARY KEY | unique number for each dish |
| name | TEXT | dish name |
| category | TEXT | Starters, Main Course, Desserts, Drinks |
| description | TEXT | short description |
| price | INTEGER | price in ₹ |
| available | INTEGER | 1 = shown on website, 0 = hidden |

**orders**: one row per order

| Column | Meaning |
|---|---|
| id | order number |
| customer_name, phone, address | delivery details |
| payment_method | UPI, Card or Cash |
| status | PAID or PENDING (cash on delivery) |
| total | order total in ₹ |
| created_at | date and time of the order |

**order_items**: the dishes inside each order

| Column | Meaning |
|---|---|
| order_id | which order (**FOREIGN KEY** → orders.id) |
| menu_id | which dish (**FOREIGN KEY** → menu.id) |
| quantity | how many |
| price | price at the time of ordering |

---

## 5. Starting the project (demo steps)

**Step 1: Open a terminal in the project folder**

```powershell
cd D:\Projects\food_menu
```

**Step 2: Start the server**

```powershell
python server.py
```

You should see:

```
Spice Garden running at http://localhost:8000  (Ctrl+C to stop)
```

(On the very first run it also prints `Created restaurant.db from schema.sql`.)

**Step 3: Open the website** at **http://localhost:8000**

**Step 4: Place an order**
1. Click **Add to cart** on a few dishes.
2. Click **🛒 Cart** (top right), then use **+ / −** to change quantities.
3. Click **Proceed to Checkout**.
4. Fill in name, a 10-digit phone number and an address.
5. Choose a payment method:
   - UPI: e.g. `test@okbank`
   - Card: e.g. `4111 1111 1111 1111`, `12/28`, `123`
   - Cash on Delivery
6. Click **Pay**. You'll see the order number.

**Step 5: Open a second terminal for SQL** (keep the server running in the first one)

```powershell
cd D:\Projects\food_menu
```

```powershell
python -m sqlite3 restaurant.db
```

You'll see a `sqlite>` prompt. Type **one SQL command per line** and press Enter. Type `.quit` to exit.

**Step 6: Show the order you just placed**

```sql
SELECT * FROM orders;
```

**Step 7: Stop the server.** Press **Ctrl+C** in the first terminal.

---

## 6. SQL commands to demonstrate

### DQL: reading data (SELECT)

```sql
SELECT * FROM menu;
SELECT name, price FROM menu;
SELECT name, price FROM menu WHERE price < 150;
SELECT name, price FROM menu WHERE category = 'Drinks';
SELECT name, price FROM menu ORDER BY price DESC;
SELECT name FROM menu WHERE name LIKE '%Masala%';
SELECT * FROM menu WHERE price BETWEEN 100 AND 250;
SELECT DISTINCT category FROM menu;
SELECT name, price FROM menu ORDER BY price DESC LIMIT 3;
```

### Aggregate functions and GROUP BY

```sql
SELECT COUNT(*) FROM menu;
SELECT MAX(price), MIN(price), AVG(price) FROM menu;
SELECT category, COUNT(*) AS items FROM menu GROUP BY category;
SELECT category, AVG(price) AS avg_price FROM menu GROUP BY category HAVING AVG(price) > 150;
SELECT SUM(total) AS revenue FROM orders;
SELECT payment_method, COUNT(*) FROM orders GROUP BY payment_method;
```

### JOIN: combining tables

```sql
SELECT o.id, o.customer_name, m.name, oi.quantity, oi.price FROM order_items oi JOIN orders o ON o.id = oi.order_id JOIN menu m ON m.id = oi.menu_id;
SELECT m.name, SUM(oi.quantity) AS times_sold FROM order_items oi JOIN menu m ON m.id = oi.menu_id GROUP BY m.name ORDER BY times_sold DESC;
```

### DML: changing data (refresh the website to see the effect)

```sql
INSERT INTO menu (name, category, description, price) VALUES ('Veg Noodles', 'Main Course', 'Stir-fried noodles with vegetables.', 180);
UPDATE menu SET price = 260 WHERE name = 'Veg Biryani';
UPDATE menu SET available = 0 WHERE name = 'Chicken 65';
UPDATE menu SET available = 1 WHERE name = 'Chicken 65';
DELETE FROM menu WHERE name = 'Veg Noodles';
```

> Don't DELETE a dish that's already in an order. Hide it with `available = 0` instead.

### DDL: changing table structure

```sql
CREATE TABLE feedback (id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER REFERENCES orders(id), rating INTEGER, comment TEXT);
ALTER TABLE menu ADD COLUMN is_veg INTEGER DEFAULT 1;
UPDATE menu SET is_veg = 0 WHERE name IN ('Chicken 65', 'Butter Chicken');
DROP TABLE feedback;
```

### Shell commands (start with a dot, not SQL)

Python's sqlite3 shell has only a few dot commands: `.help` and `.quit`. To see the tables and their structure, use SQL:

```sql
SELECT name FROM sqlite_master WHERE type = 'table';
SELECT sql FROM sqlite_master WHERE name = 'menu';
```

---

## 7. Starting fresh

To reset everything back to the original menu with no orders:
1. Stop the server (Ctrl+C).
2. Delete `restaurant.db`.
3. Run `python server.py` again. The database is rebuilt from `schema.sql`.

## 8. Common problems

| Problem | Fix |
|---|---|
| `python` is not recognized | Install Python from python.org and tick **"Add Python to PATH"** |
| Website says "Could not load the menu" | The server isn't running. Run `python server.py` |
| `Address already in use` | The server is already running in another terminal. Use that one, or close it |
| `You can only execute one statement at a time` | Put each SQL command on its own line |
| `No module named sqlite3.__main__` | Python is older than 3.12. Update Python |

## 9. Note on payment

The payment is a **simulation** for the project. No real money is charged and card details are never sent to the server or saved.
