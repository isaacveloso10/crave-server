const { Router } = require("express");
const router = Router();
const Table = require("../models/Table.model");
const { verifyToken, isStaff } = require("../middlewares/auth.middlewares");
const mongoose = require("mongoose");
const Reservation = require("../models/Reservation.model")

router.post("/", verifyToken, isStaff, async (req, res) => {
  if (!req.body) {
    res.status(400).json({ message: "body not received" });
    return;
  }

  const { number, capacity, active } = req.body;

  if (number === undefined || capacity === undefined) {
    res.status(400).json({ message: "Table number and capacity are required" });
    return;
  }
  if (typeof number !== "number" || typeof capacity !== "number") {
    res.status(400).json({
      message: "Table number and capacity must be numbers",
    });
    return;
  }

  if (number < 1 || capacity < 1) {
    res.status(400).json({
      message: "Table number and capacity must be at least 1",
    });
    return;
  }

  if (!Number.isInteger(number) || !Number.isInteger(capacity)) {
    res.status(400).json({
      message: "Table number and capacity must be integers",
    });
    return;
  }

  if (active !== undefined) {
  if (typeof active !== "boolean") {
    res.status(400).json({
      message: "Active must be a boolean",
    });
    return;
  }
}

  const existingTable = await Table.findOne({ number });

  if (existingTable) {
    res
      .status(409)
      .json({ message: "A table with that number already exists" });
    return;
  }

  const newTable = await Table.create({ number, capacity, active });

  res.status(201).json(newTable);
});

router.get("/", verifyToken, isStaff, async (req, res) => {
  const tables = await Table.find();
  res.status(200).json(tables);
});

router.get("/:id", verifyToken, isStaff, async (req, res) => {
  const tableId = req.params.id;

  if (!mongoose.isValidObjectId(tableId)) {
    res.status(400).json({
      message: "Invalid table ID",
    });
    return;
  }
  const table = await Table.findById(tableId);

  if (!table) {
    res.status(404).json({ message: "Table not found" });
    return;
  }
  res.status(200).json(table);
});

router.patch("/:id", verifyToken, isStaff, async (req, res) => {
  const tableId = req.params.id;

  if (!mongoose.isValidObjectId(tableId)) {
    res.status(400).json({
      message: "Invalid table ID",
    });
    return;
  }

  if (!req.body) {
    res.status(400).json({ message: "body not received" });
    return;
  }

  const { number, capacity, active } = req.body;

  if (number === undefined && capacity === undefined && active === undefined) {
    res.status(400).json({ message: "At least one field must be provided" });
    return;
  }
  if (number !== undefined) {
    if (typeof number !== "number") {
      res.status(400).json({
        message: "Table number must be a number",
      });
      return;
    }

    if (number < 1) {
      res.status(400).json({
        message: "Table number must be at least 1",
      });
      return;
    }

    if (!Number.isInteger(number)) {
      res.status(400).json({
        message: "Table number must be an integer",
      });
      return;
    }
  
  const existingTable = await Table.findOne({
    number,
    _id: { $ne: tableId },
  });

  if (existingTable) {
    res
      .status(409)
      .json({ message: "A table with that number already exists" });
    return;
  }
}
  if (capacity !== undefined) {
    if (typeof capacity !== "number") {
      res.status(400).json({
        message: "Table capacity must be a number",
      });
      return;
    }

    if (capacity < 1) {
      res.status(400).json({
        message: "Table capacity must be at least 1",
      });
      return;
    }

    if (!Number.isInteger(capacity)) {
      res.status(400).json({
        message: "Table capacity must be an integer",
      });
      return;
    }
  }

   if (active !== undefined) {
    if (typeof active !== "boolean") {
      res.status(400).json({
        message: "Active must be a boolean",
      });
      return;
    }
   }
   
   const updates = {};

   if (number !== undefined) {
    updates.number = number;
}

    if (capacity !== undefined) {
    updates.capacity = capacity;
}

if (active !== undefined) {
    updates.active = active;
}

const updatedTable = await Table.findByIdAndUpdate(
    tableId,
    updates,
    { new: true, runValidators: true }
);

if (!updatedTable) {
    res.status(404).json({
        message: "Table not found"
    });
    return;
}
    res.status(200).json(updatedTable);
})

router.delete("/:id", verifyToken, isStaff, async (req, res) => {

    const tableId = req.params.id;

  if (!mongoose.isValidObjectId(tableId)) {
    res.status(400).json({
      message: "Invalid table ID",
    });
    return;
  }
    
    const existingReservation = await Reservation.findOne({
    table: tableId
});

    if (existingReservation) {
    res
      .status(409)
      .json({ message: "Table has associated reservations. Deactivate it instead." });
    return;
  }

  const deletedTable = await Table.findByIdAndDelete(tableId);

  if (!deletedTable) {
    res.status(404).json({
        message: "Table not found"
    });
    return;
}

res.status(204).send();

});

module.exports = router;
