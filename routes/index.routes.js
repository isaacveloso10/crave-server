const { Router } = require("express");
const router = Router();

const authRouter = require("./auth.routes");
router.use("/auth", authRouter);

const tableRouter = require("./table.routes.js");
router.use("/tables", tableRouter)

const reservationRouter = require("./reservation.routes");
router.use("/reservations", reservationRouter);

module.exports = router;