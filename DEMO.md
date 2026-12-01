# SQL Demo Script: for presenting to your mentor

About **10–15 minutes**. Each step tells you what to **say**, what to **type**, and what your mentor will **see**.
The idea: every SQL command visibly changes the real website.

---

## Before the demo (2 minutes)

1. Reset to a clean database (optional): delete `restaurant.db`. It is rebuilt automatically in step 2.
2. **Terminal 1** starts the website:
   ```powershell
   cd D:\Projects\food_menu
   ```
   ```powershell
   python server.py
   ```
3. Open **http://localhost:8000** in the browser.
4. **Terminal 2** opens the SQL shell, with results shown as neat tables:
   ```powershell
   cd D:\Projects\food_menu
   ```
   ```powershell
   sqlite3 -box restaurant.db
   ```
   > If `sqlite3` is not found (for example on another computer), use `python -m sqlite3 restaurant.db` instead. It works the same, but it shows results as plain rows and doesn't support `.tables` or `.schema`.

Arrange the browser and Terminal 2 side by side.

---

## Part 1: Look at the database

### Step 1: Show the tables
**Say:** "The website stores its data in an SQLite database with three tables."
```sql
.tables
```
**See:** `menu   order_items   orders`

### Step 2: Show how a table is defined (CREATE TABLE = DDL)
**Say:** "This is the CREATE TABLE command that built the menu table. Each column has a data type and rules: PRIMARY KEY, NOT NULL, DEFAULT."
```sql
.schema menu
```
**See:** the `CREATE TABLE menu (...)` statement.

---

## Part 2: Reading data (SELECT = DQL)

### Step 3: All rows
**Say:** "SELECT reads data. The star means all columns."
```sql
SELECT * FROM menu;
```
**See:** all 11 dishes, the same as on the website.

### Step 4: Only some columns
```sql
SELECT name, price FROM menu;
```

### Step 5: Filter rows with WHERE
**Say:** "WHERE keeps only the rows that match a condition: here, dishes under ₹150."
```sql
SELECT name, price FROM menu WHERE price < 150;
```
**See:** 6 dishes: Masala Dosa, Gulab Jamun, Chocolate Brownie, Mango Lassi, Masala Chai, Fresh Lime Soda.

```sql
SELECT name, price FROM menu WHERE category = 'Drinks';
SELECT name FROM menu WHERE name LIKE '%Masala%';
```

### Step 6: Sort with ORDER BY, limit with LIMIT
**Say:** "The three most expensive dishes."
```sql
SELECT name, price FROM menu ORDER BY price DESC LIMIT 3;
```
**See:** Butter Chicken 320, Veg Biryani 250, Chicken 65 240.

### Step 7: Aggregate functions and GROUP BY
**Say:** "COUNT and AVG summarise the data. GROUP BY gives one summary row per category."
```sql
SELECT COUNT(*) AS total_dishes FROM menu;
SELECT category, COUNT(*) AS items, ROUND(AVG(price)) AS avg_price FROM menu GROUP BY category;
```
**See:** Desserts 2 / 115, Drinks 3 / 70, Main Course 3 / 230, Starters 3 / 207.

---

## Part 3: Changing data (INSERT, UPDATE, DELETE = DML): watch the website

### Step 8: INSERT adds a new dish
**Say:** "INSERT adds a new row. Watch the website."
```sql
INSERT INTO menu (name, category, description, price) VALUES ('Veg Noodles', 'Main Course', 'Stir-fried noodles with vegetables.', 180);
```
👉 **Refresh the browser.** *Veg Noodles* now appears under Main Course.

### Step 9: UPDATE changes a price
**Say:** "UPDATE changes existing rows. The WHERE clause decides which ones."
```sql
UPDATE menu SET price = 200 WHERE name = 'Veg Noodles';
```
👉 **Refresh.** The price is now ₹200.

> **Point to make:** without `WHERE`, *every* dish would get price 200. Always check the WHERE clause.

### Step 10: Hide a dish (UPDATE again)
```sql
UPDATE menu SET available = 0 WHERE name = 'Chicken 65';
```
👉 **Refresh.** Chicken 65 is gone from the website, but it's still in the database. Bring it back:
```sql
UPDATE menu SET available = 1 WHERE name = 'Chicken 65';
```

### Step 11: DELETE removes a row
```sql
DELETE FROM menu WHERE name = 'Veg Noodles';
SELECT COUNT(*) FROM menu;
```
👉 **Refresh.** Veg Noodles is gone. The count is back to 11.

---

## Part 4: The website writes to the database

### Step 12: Place an order on the website
In the browser: add **2 × Paneer Tikka** and **1 × Mango Lassi**, then go to Checkout. Fill in a name, a 10-digit phone number and an address. Pay with UPI `test@okbank`.

### Step 13: See the order in SQL
**Say:** "When I clicked Pay, the Python server ran an INSERT for me."
```sql
SELECT * FROM orders;
SELECT * FROM order_items;
```
**See:** one order with total **540** and status **PAID**, and two rows in `order_items`.

### Step 14: JOIN combines tables
**Say:** "order_items only stores numbers (order_id, menu_id). A JOIN connects them to the other tables using the foreign keys, so we can see the names."
```sql
SELECT o.id AS order_no, o.customer_name, m.name AS dish, oi.quantity, oi.price * oi.quantity AS amount
FROM orders o
JOIN order_items oi ON oi.order_id = o.id
JOIN menu m ON m.id = oi.menu_id;
```
**See:** Paneer Tikka × 2 = 440 and Mango Lassi × 1 = 100, both with the customer's name.

```sql
SELECT SUM(total) AS revenue FROM orders;
```

---

## Part 5: Changing structure (DDL)

### Step 15: CREATE, ALTER and DROP
**Say:** "DDL commands change the structure of the database, not the data."
```sql
CREATE TABLE feedback (id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER REFERENCES orders(id), rating INTEGER, comment TEXT);
.tables
INSERT INTO feedback (order_id, rating, comment) VALUES (1, 5, 'Tasty food!');
SELECT * FROM feedback;
DROP TABLE feedback;
.tables
```
```sql
ALTER TABLE menu ADD COLUMN is_veg INTEGER DEFAULT 1;
UPDATE menu SET is_veg = 0 WHERE name IN ('Chicken 65', 'Butter Chicken');
SELECT name, is_veg FROM menu;
```

---

## Finish

```sql
.quit
```
Then press **Ctrl+C** in Terminal 1 to stop the server.

## Summary to say at the end

| Group | Full name | Commands shown |
|---|---|---|
| **DDL** | Data Definition Language | CREATE TABLE, ALTER TABLE, DROP TABLE |
| **DML** | Data Manipulation Language | INSERT, UPDATE, DELETE |
| **DQL** | Data Query Language | SELECT with WHERE, ORDER BY, LIMIT, LIKE, GROUP BY, COUNT/AVG/SUM, JOIN |

## If something goes wrong

| Problem | Fix |
|---|---|
| Typed a command and nothing happens (prompt shows `...>`) | You forgot the `;`. Type `;` and press Enter |
| `Error: no such table` | Check spelling: tables are `menu`, `orders`, `order_items` |
| Website doesn't change | Refresh the browser. Check you used the right `WHERE` |
| Messed up the data | Quit both terminals, delete `restaurant.db`, start again |
