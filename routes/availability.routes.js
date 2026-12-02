const { Router } = require("express");
const router = Router();
const Reservation = require("../models/Reservation.model");
const Table = require("../models/Table.model");
const {
  ALLOWED_TIMES,
  findAvailableTable,
} = require("../services/availability.service");
const mongoose = require("mongoose");
const { verifyToken } = require("../middlewares/auth.middlewares");

router.get(
  "/",
  (req, res, next) => {
    if (req.query.reservationId !== undefined) {
      return verifyToken(req, res, next);
    }

    next();
  },
  async (req, res) => {
    const { date, guests, reservationId } = req.query;

    if (reservationId !== undefined) {
      if (
        typeof reservationId !== "string" ||
        !mongoose.isValidObjectId(reservationId)
      ) {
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

      if (
        reservation.user.toString() !== req.payload._id &&
        req.payload.role !== "staff"
      ) {
        res.status(403).json({
          message: "Access denied",
        });
        return;
      }
    }

  if (date === undefined || guests === undefined) {
    res.status(400).json({
      message: "Date and guests are required",
    });
    return;
  }

  if (typeof date !== "string" || typeof guests !== "string") {
    res.status(400).json({
      message: "Date and guests must be strings",
    });
    return;
  }

  const guestCount = Number(guests);
  if (!Number.isInteger(guestCount) || guestCount < 1) {
    res.status(400).json({
      message: "Guests must be a positive integer",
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

  const now = new Date();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const requestedDate = new Date(`${date}T00:00:00`);

  if (requestedDate < today) {
    res.status(400).json({
      message: "Date cannot be in the past",
    });
    return;
  }

  const suitableTables = await Table.find({
    active: true,
    capacity: { $gte: guestCount },
  });

  if (suitableTables.length === 0) {
    res.status(200).json({
      date: date,
      guests: guestCount,
      availableTimes: [],
    });
    return;
  }

  const reservationQuery = {
  date: reservationDate,
  status: "confirmed",
};

if (reservationId !== undefined) {
  reservationQuery._id = { $ne: reservationId };
}

const existingReservations = await Reservation.find(reservationQuery);

  const availableTimes = [];

  for (const time of ALLOWED_TIMES) {
    const slotDateTime = new Date(`${date}T${time}`);

    if (slotDateTime <= now) {
      continue;
    }
    const availableTable = findAvailableTable(
      suitableTables,
      existingReservations,
      time,
    );

    if (availableTable) {
      availableTimes.push(time);
    }
  }
  res.status(200).json({
    date: date,
    guests: guestCount,
    availableTimes: availableTimes,
  });
});

module.exports = router;
