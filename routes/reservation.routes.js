const { Router } = require("express");
const router = Router();
const Reservation = require("../models/Reservation.model");
const { verifyToken, isStaff } = require("../middlewares/auth.middlewares");
const mongoose = require("mongoose");
const Table = require("../models/Table.model");

router.post("/", verifyToken, async (req, res) => {
  if (!req.body) {
    res.status(400).json({ message: "body not received" });
    return;
  }

  const { date, time, guests } = req.body;

  if (date === undefined || time === undefined || guests === undefined) {
    res.status(400).json({ message: "Date, time and guests are required" });
    return;
  }

  if (
    typeof date !== "string" ||
    typeof time !== "string" ||
    typeof guests !== "number"
  ) {
    res.status(400).json({
      message: "Date and time must be strings, and guests must be a number",
    });
    return;
  }

  if (guests < 1) {
    res.status(400).json({
      message: "Guests must be at least 1",
    });
    return;
  }

  if (!Number.isInteger(guests)) {
    res.status(400).json({
      message: "Guests must be integers",
    });
    return;
  }

  const allowedTimes = [
    "12:00",
    "12:30",
    "13:00",
    "13:30",
    "14:00",
    "19:00",
    "19:30",
    "20:00",
    "20:30",
    "21:00",
    "21:30",
    "22:00",
  ];

  if (!allowedTimes.includes(time)) {
    res.status(400).json({ message: "Invalid booking time" });
    return;
  }

  const reservationDate = new Date(date);

  if (isNaN(reservationDate.getTime())) {
    res.status(400).json({ message: "Invalid reservation date" });
    return;
  }

  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

  if (!dateRegex.test(date)) {
    res.status(400).json({ message: "Invalid date format" });
    return;
  }

  if (reservationDate.toISOString().split("T")[0] !== date) {
    res.status(400).json({ message: "Invalid calendar date" });
    return;
  }

  const reservationDateTime = new Date(`${date}T${time}`);
  const now = new Date();

  if (reservationDateTime <= now) {
    res.status(400).json({
      message: "Reservation must be in the future",
    });
    return;
  }

  const suitableTables = await Table.find({
    active: true,
    capacity: { $gte: guests },
  }).sort({ capacity: 1, number: 1 });

  if (suitableTables.length === 0) {
    res.status(409).json({
      message: "No suitable tables available",
    });
    return;
  }

  const existingReservations = await Reservation.find({
    date: reservationDate,
    status: "confirmed",
  });

  const [hours, minutes] = time.split(":").map(Number);
  const startMinutes = hours * 60 + minutes;
  const endMinutes = startMinutes + 120;

  let assignedTable = null;

  for (const table of suitableTables) {
    const tableReservations = existingReservations.filter(
      (reservation) => reservation.table.toString() === table._id.toString(),
    );

    const hasOverlap = tableReservations.some((reservation) => {
      const [existingHours, existingMinutes] = reservation.time
        .split(":")
        .map(Number);
      const existingStart = existingHours * 60 + existingMinutes;
      const existingEnd = existingStart + 120;

      return startMinutes < existingEnd && endMinutes > existingStart;
    });

    if (!hasOverlap) {
      assignedTable = table;
      break;
    }
  }

  if (!assignedTable) {
    res
      .status(409)
      .json({ message: "No tables available at the selected time." });
    return;
  }

  const newReservation = await Reservation.create({
    user: req.payload._id,
    table: assignedTable._id,
    date: reservationDate,
    time: time,
    guests: guests,
  });
  res.status(201).json(newReservation);
});

router.get("/", verifyToken, isStaff, async (req, res) => {
  const { date } = req.query;
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

  const filter = {};

  if (date !== undefined) {
    if (typeof date !== "string") {
      res.status(400).json({
        message: "Date must be a string",
      });
      return;
    }
    if (!dateRegex.test(date)) {
      res.status(400).json({ message: "Invalid date format" });
      return;
    }
    const reservationDate = new Date(date);

    if (isNaN(reservationDate.getTime())) {
      res.status(400).json({ message: "Invalid reservation date" });
      return;
    }
    if (reservationDate.toISOString().split("T")[0] !== date) {
      res.status(400).json({ message: "Invalid calendar date" });
      return;
    }

    filter.date = reservationDate;
  }

  const reservations = await Reservation.find(filter)
    .populate("user", "name email")
    .populate("table", "number capacity")
    .sort({ date: 1, time: 1 });

  res.status(200).json(reservations);
});

router.get("/mine", verifyToken, async (req, res) => {
  const userId = req.payload._id;

  const reservations = await Reservation.find({ user: userId })
    .populate("table", "number capacity")
    .sort({ date: 1, time: 1 });

  res.status(200).json(reservations);
});

router.get("/:id", verifyToken, async (req, res) => {
  const reservationId = req.params.id;

  if (!mongoose.isValidObjectId(reservationId)) {
    res.status(400).json({
      message: "Invalid reservation ID",
    });
    return;
  }

  const reservation = await Reservation.findById(reservationId);

  if (!reservation) {
    res.status(404).json({ message: "Reservation not found" });
    return;
  }

  const isOwner = reservation.user.toString() === req.payload._id;
  const isStaffMember = req.payload.role === "staff";

  if (!isOwner && !isStaffMember) {
    res.status(403).json({ message: "Access denied" });
    return;
  }

  await reservation.populate("user", "name email");
  await reservation.populate("table", "number capacity");

  res.status(200).json(reservation);
});

router.patch("/:id", verifyToken, async (req, res) => {
  const reservationId = req.params.id;

  if (!mongoose.isValidObjectId(reservationId)) {
    res.status(400).json({
      message: "Invalid reservation ID",
    });
    return;
  }

  const reservation = await Reservation.findById(reservationId);

  if (!reservation) {
    res.status(404).json({ message: "Reservation not found" });
    return;
  }

  const isOwner = reservation.user.toString() === req.payload._id;
  const isStaffMember = req.payload.role === "staff";

  if (!isOwner && !isStaffMember) {
    res.status(403).json({ message: "Access denied" });
    return;
  }

  if (reservation.status === "cancelled") {
    res.status(409).json({
      message: "Cancelled reservations cannot be modified",
    });
    return;
  }
  const currentDate = reservation.date.toISOString().split("T")[0];
  const currentDateTime = new Date(`${currentDate}T${reservation.time}`);
  const now = new Date();

  if (currentDateTime <= now) {
    res.status(409).json({
      message: "Past reservations cannot be modified",
    });
    return;
  }

  if (!req.body) {
    res.status(400).json({ message: "body not received" });
    return;
  }

  const { date, time, guests, status } = req.body;

  if (
    date === undefined &&
    time === undefined &&
    guests === undefined &&
    status === undefined
  ) {
    res.status(400).json({ message: "At least one field must be provided" });
    return;
  }

  if (status !== undefined) {
    if (status !== "cancelled") {
      res.status(400).json({
        message: "Status can only be changed to cancelled",
      });
      return;
    }
    if (date !== undefined || time !== undefined || guests !== undefined) {
      res
        .status(400)
        .json({
          message: "Cancellation cannot be combined with other updates",
        });
      return;
    }
    reservation.status = "cancelled";
    await reservation.save();
    res.status(200).json(reservation);
    return;
  }
  if (guests !== undefined) {
    if (typeof guests !== "number") {
      res.status(400).json({
        message: "Guests must be a number",
      });
      return;
    }

    if (guests < 1) {
      res.status(400).json({
        message: "Guests must be at least 1",
      });
      return;
    }

    if (!Number.isInteger(guests)) {
      res.status(400).json({
        message: "Guests must be integers",
      });
      return;
    }
  }

  if (time !== undefined) {
    if (typeof time !== "string") {
      res.status(400).json({
        message: "Time must be a string",
      });
      return;
    }
    const allowedTimes = [
      "12:00",
      "12:30",
      "13:00",
      "13:30",
      "14:00",
      "19:00",
      "19:30",
      "20:00",
      "20:30",
      "21:00",
      "21:30",
      "22:00",
    ];

    if (!allowedTimes.includes(time)) {
      res.status(400).json({ message: "Invalid booking time" });
      return;
    }
  }

  if (date !== undefined) {
    if (typeof date !== "string") {
      res.status(400).json({
        message: "Date must be a string",
      });
      return;
    }
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

    if (!dateRegex.test(date)) {
      res.status(400).json({ message: "Invalid date format" });
      return;
    }
    const reservationDate = new Date(date);

    if (isNaN(reservationDate.getTime())) {
      res.status(400).json({ message: "Invalid reservation date" });
      return;
    }
    if (reservationDate.toISOString().split("T")[0] !== date) {
      res.status(400).json({ message: "Invalid calendar date" });
      return;
    }
  }
  const updatedGuests = guests !== undefined ? guests : reservation.guests;
  const updatedTime = time !== undefined ? time : reservation.time;
  const updatedDate = date !== undefined ? date : currentDate;

  const updatedDateTime = new Date(`${updatedDate}T${updatedTime}`);

  if (updatedDateTime <= now) {
    res.status(400).json({
      message: "Reservation must be in the future",
    });
    return;
  }

  const suitableTables = await Table.find({
    active: true,
    capacity: { $gte: updatedGuests },
  }).sort({ capacity: 1 });

  if (suitableTables.length === 0) {
    res.status(409).json({
      message: "No suitable tables available",
    });
    return;
  }

  const updatedReservationDate = new Date(updatedDate);

  const existingReservations = await Reservation.find({
    date: updatedReservationDate,
    status: "confirmed",
    _id: { $ne: reservationId },
  });

  const [hours, minutes] = updatedTime.split(":").map(Number);
  const startMinutes = hours * 60 + minutes;
  const endMinutes = startMinutes + 120;

  let assignedTable = null;

  for (const table of suitableTables) {
    const tableReservations = existingReservations.filter(
      (reservation) => reservation.table.toString() === table._id.toString(),
    );

    const hasOverlap = tableReservations.some((reservation) => {
      const [existingHours, existingMinutes] = reservation.time
        .split(":")
        .map(Number);
      const existingStart = existingHours * 60 + existingMinutes;
      const existingEnd = existingStart + 120;

      return startMinutes < existingEnd && endMinutes > existingStart;
    });

    if (!hasOverlap) {
      assignedTable = table;
      break;
    }
  }

  if (!assignedTable) {
    res
      .status(409)
      .json({ message: "No tables available at the selected time." });
    return;
  }

  reservation.date = updatedReservationDate;
  reservation.time = updatedTime;
  reservation.guests = updatedGuests;
  reservation.table = assignedTable._id;

  await reservation.save();
  res.status(200).json(reservation);
});

router.delete("/:id", verifyToken, isStaff, async (req, res) => {
  const reservationId = req.params.id;

  if (!mongoose.isValidObjectId(reservationId)) {
    res.status(400).json({
      message: "Invalid reservation ID",
    });
    return;
  }

  const reservation = await Reservation.findById(reservationId);

  if (!reservation) {
    res.status(404).json({
      message: "Reservation not found",
    });
    return;
  }
  if (reservation.status !== "cancelled") {
    res.status(409).json({
        message: "Reservation must be cancelled before deletion"
    });
    return;
}

await Reservation.findByIdAndDelete(reservationId);
res.status(204).send();

});

module.exports = router;
