const morgan = require("morgan");
const cors = require("cors");
const express = require("express");

function addConfig(app) {
  app.use(express.json());
  app.use(morgan("dev"));
  app.use(cors({
  origin: [
    "https://crave-bar-restaurant.vercel.app",
    "http://localhost:5173",
    "http://localhost:4173"
  ]
}));
}

module.exports = addConfig;
