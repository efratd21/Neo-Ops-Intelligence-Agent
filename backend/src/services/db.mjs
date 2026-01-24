import sqlite3 from 'sqlite3';

// יצירת חיבור למסד נתונים בזיכרון (Memory) לצרכי דמו

const sqlite = sqlite3.verbose();
const db = new sqlite.Database(":memory:");

export const initDB = () => {
  console.log("initDB");
  
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // טבלת מוצרים
      db.run(`CREATE TABLE products (
        id INTEGER PRIMARY KEY,
        name TEXT,
        category TEXT,
        temp_range TEXT
      )`);

      // טבלת הזמנות
      db.run(`CREATE TABLE orders (
        id INTEGER PRIMARY KEY,
        product_id INTEGER,
        status TEXT,
        location TEXT,
        FOREIGN KEY(product_id) REFERENCES products(id)
      )`);

      // הכנסת נתונים למטרת הדגמה
      db.run("INSERT INTO products VALUES (1, 'Insulin', 'Diabetes', '2-8°C')");
      db.run("INSERT INTO products VALUES (2, 'Acamol', 'Painkillers', 'Room Temp')");
      db.run("INSERT INTO orders VALUES (101, 1, 'In Transit', 'Haifa Port')");
      db.run("INSERT INTO orders VALUES (102, 2, 'Delivered', 'Tel Aviv Warehouse')");
      
      console.log("Database initialized with dummy data.");
      resolve();
    });
  });
};

export { db };