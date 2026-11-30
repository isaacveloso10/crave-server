const { Router } = require("express");
const router = Router();
const Reservation = require("../models/Reservation.model");
const Table = require("../models/Table.model");

router.get("/", async (req, res) => {

    const { date, guests } = req.query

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
        message: "Date cannot be in the past"
    });
    return;
}

    const suitableTables = await Table.find({
         active: true,
         capacity: { $gte: guestCount },
  })

  if (suitableTables.length === 0) {
    res.status(200).json({
        date: date,
        guests: guestCount,
        availableTimes: []
    });
    return;
}

    const existingReservations = await Reservation.find({
        date: reservationDate,
        status: "confirmed",
      });

    const allowedTimes = [
    "12:00", "12:30", "13:00", "13:30", "14:00",
    "19:00", "19:30", "20:00", "20:30",
    "21:00", "21:30", "22:00"
];

    const availableTimes = []

    for(const time of allowedTimes) {
        const slotDateTime = new Date(`${date}T${time}`);
        if (slotDateTime <= now) {
    continue;
}
      const [hours, minutes] = time.split(":").map(Number);
      const startMinutes = hours * 60 + minutes;
      const endMinutes = startMinutes + 120;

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
    availableTimes.push(time);
    break;
}
}
}
    res.status(200).json({
    date: date,
    guests: guestCount,
    availableTimes: availableTimes
});

});

module.exports = router;