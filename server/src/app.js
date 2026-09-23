const express = require("express");
const cors = require("cors");
require("./config/firebase");
const config = require("./config");
const routes = require("./routes");
const errorHandler = require("./middleware/error.middleware");

const app = express();

app.use(
    cors({
        origin:
            config.env === "development" ? true : config.clientUrl || false,
        credentials: true,
    })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "PeopleSync server is running",
    });
});

app.use("/api", routes);

app.use((req, res, next) => {
    const error = new Error("Route not found");
    error.status = 404;
    next(error);
});

app.use(errorHandler);

module.exports = app;