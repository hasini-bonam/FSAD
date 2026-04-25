const express = require("express");
const db = require("./db");
const cors = require("cors");
const app = express();

app.use(cors());
app.use(express.json());

/* USER LOGIN */
app.post("/login", (req, res) => {
  const { email, password } = req.body;
  db.query(
    "SELECT * FROM users WHERE email=? AND password=?",
    [email, password],
    (err, result) => {
      if (err) return res.send(err);
      if (result.length === 0) return res.send("Invalid Login ❌");
      res.json(result[0]);
    }
  );
});

/* USER REGISTER */
app.post("/register", (req, res) => {
  const { name, email, password, role } = req.body;
  db.query(
    "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)",
    [name, email, password, role],
    (err) => {
      if (err) return res.send(err);
      res.send("User Registered ✅");
    }
  );
});

/* GET BOOKS */
app.get("/books", (req, res) => {
  db.query("SELECT * FROM books", (err, result) => {
    if (err) return res.send(err);
    res.json(result);
  });
});

/* ISSUE BOOK */
app.post("/issue", (req, res) => {
  const { book_id, student_name } = req.body;
  db.query("SELECT available FROM books WHERE id=?", [book_id], (err, result) => {
    if (err) return res.send(err);
    if (result[0].available === 0) return res.send("Not available ❌");
    db.query(
      "INSERT INTO issues (book_id, student_name, issue_date, due_date) VALUES (?, ?, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 7 DAY))",
      [book_id, student_name]
    );
    db.query("UPDATE books SET available=0 WHERE id=?", [book_id]);
    res.send("Book Issued ✅");
  });
});

/* RETURN BOOK */
app.post("/return", (req, res) => {
  const { book_id } = req.body;
  db.query(
    "SELECT * FROM issues WHERE book_id=? ORDER BY id DESC LIMIT 1",
    [book_id],
    (err, result) => {
      if (err) return res.send(err);
      if (result.length === 0) return res.send("No issue record ❌");

      const due = new Date(result[0].due_date);
      const today = new Date();
      let fine = 0;
      if (today > due) {
        const days = Math.ceil((today - due) / (1000 * 60 * 60 * 24));
        fine = days * 2;
      }
      db.query("UPDATE books SET available=1 WHERE id=?", [book_id]);
      res.send(`Book Returned ✅ Fine: ₹${fine}`);
    }
  );
});

/* BORROWED BOOKS FOR STUDENT */
app.get("/borrowed-books", (req, res) => {
  const { student } = req.query;
  db.query(
    `SELECT b.id, bk.title, i.due_date, 
    GREATEST(0, DATEDIFF(CURDATE(), i.due_date)*2) AS fine
    FROM issues i 
    JOIN books bk ON i.book_id=bk.id
    WHERE i.student_name=? AND bk.available=0`,
    [student],
    (err, result) => {
      if (err) return res.send(err);
      res.json(result);
    }
  );
});

/* ISSUED BOOKS FOR LIBRARIAN */
app.get("/issued-books", (req, res) => {
  db.query(
    `SELECT i.id, bk.title, i.student_name, i.due_date
    FROM issues i
    JOIN books bk ON i.book_id=bk.id
    WHERE bk.available=0`,
    (err, result) => {
      if (err) return res.send(err);
      res.json(result);
    }
  );
});

app.listen(5000, () => console.log("Server running on port 5000 🚀"));