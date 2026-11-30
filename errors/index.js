function handleErrors(app) {
  app.use((req, res) => {
    res.status(404).json({ message: "Route not found" });
  });

  app.use((error, req, res, next) => {
    console.error(error);

    if (error.name === "ValidationError") {
      res.status(400).json({
        message: "Validation error",
      });
      return;
    }

    if (error.code === 11000) {
      res.status(409).json({
        message: "Duplicate entry",
      });
      return;
    }

    if (error.type === "entity.parse.failed") {
      res.status(400).json({
        message: "Invalid JSON format",
      });
      return;
    }

    res.status(500).json({
      message: "INTERNAL SERVER ERROR",
    });
  });
}

module.exports = handleErrors;
