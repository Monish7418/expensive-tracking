const express = require("express");
const Transaction = require("../modles/tansactoin");
const auth = require("../middleware/auth");

const router = express.Router();

// Ella transaction routes-ayum protect panrom
router.use(auth);

// GET /api/transactions/summary - Total Income, Expense, Balance
router.get("/summary", async (req, res) => {
    try {
        const filter = { user: req.user.id };
        if (req.query.month && req.query.year) {
            const start = new Date(req.query.year, req.query.month - 1, 1);
            const end = new Date(req.query.year, req.query.month, 1);
            filter.date = { $gte: start, $lt: end };
        }

        const transactions = await Transaction.find(filter);

        const income = transactions
            .filter((t) => t.type === "income")
            .reduce((acc, t) => acc + t.amount, 0);

        const expense = transactions
            .filter((t) => t.type === "expense")
            .reduce((acc, t) => acc + t.amount, 0);

        res.json({
            income,
            expense,
            balance: income - expense,
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET /api/transactions - Get all (optional ?type=expense&category=Food)
router.get("/", async (req, res) => {
    try {
        const { type, category } = req.query;
        const filter = { user: req.user.id };

        if (type) filter.type = type;
        if (category) filter.category = category;

        const transactions = await Transaction.find(filter).sort({ date: -1 });
        res.json(transactions);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST /api/transactions - Add new transaction
router.post("/", async (req, res) => {
    try {
        const transaction = new Transaction({
            ...req.body,
            user: req.user.id,
        });
        const saved = await transaction.save();
        res.status(201).json(saved);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// PUT /api/transactions/:id - Update transaction
router.put("/:id", async (req, res) => {
    try {
        const updated = await Transaction.findOneAndUpdate(
            { _id: req.params.id, user: req.user.id },
            { ...req.body, user: req.user.id },
            { new: true, runValidators: true }
        );
        if (!updated) {
            return res.status(404).json({ message: "Transaction not found" });
        }
        res.json(updated);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE /api/transactions/:id - Delete transaction
router.delete("/:id", async (req, res) => {
    try {
        const deleted = await Transaction.findOneAndDelete({
            _id: req.params.id,
            user: req.user.id,
        });
        if (!deleted) {
            return res.status(404).json({ message: "Transaction not found" });
        }
        res.json({ message: "Transaction deleted" });
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

module.exports = router;