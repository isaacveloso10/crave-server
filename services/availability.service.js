 const ALLOWED_TIMES = [
    "12:00", "12:30", "13:00", "13:30", "14:00", "14:30",
    "19:00", "19:30", "20:00", "20:30",
    "21:00", "21:30"
];

const RESERVATION_DURATION = 120;

function timeToMinutes(time) {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
}

function hasOverlap(time, existingTime) {
    const startMinutes = timeToMinutes(time);
    const existingStart = timeToMinutes(existingTime);
    const endMinutes = startMinutes + RESERVATION_DURATION;
    const existingEnd = existingStart + RESERVATION_DURATION;

    return startMinutes < existingEnd && endMinutes > existingStart;
}

function findAvailableTable(suitableTables, existingReservations, time) {
    for (const table of suitableTables) {
    const tableReservations = existingReservations.filter(
      (reservation) => reservation.table.toString() === table._id.toString(),
    );

    const isOccupied = tableReservations.some((reservation) => {
    return hasOverlap(time, reservation.time);
});
    if (!isOccupied) {
        return table;
}
}
return null;
}

module.exports = {
    ALLOWED_TIMES,
    findAvailableTable
};

