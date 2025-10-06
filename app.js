/*[ Automatically open website when app is launched ] (true/false)*/
const autoOpen = false; // disable auto-open inside Docker

/*[ Imports ]*/
// Framework:
const express = require("express");
var session = require("express-session");
// Database:
const mongoose = require("mongoose");
require("dotenv").config(); // enables environment variables
const process = require("process");
const { DB, PORT } = process.env; // load db and port from environment variables
// Aid:
const path = require("path");
const bodyParser = require("body-parser");
const errorController = require("./controllers/error.js"); // handle errors
const open = require("open"); // open page automatically when app launches
const { waitUntil } = require("./utils.js");

// Info:
const port = PORT || 5000; // changed default port to 5000 for Docker mapping
const url = `http://localhost:${port}/`;
const info = `\u001b[2;36mInfo:\u001b[0m `;
const error = `\u001b[2;31mError:\u001b[0m `;
const urlColor = `\u001b[2;32m${url}\u001b[0m`;
const endMsg = `\t\u001b[2;30mpress Ctrl+C to exit\u001b[0m`;
const appLaunch = info + `\tLaunching app...`;
const appReady = info + `\tApp launched at ` + urlColor;
const appClose = info + `\tApp closed.`;
const dbConnecting = info + `\tConnecting to database...`;
const dbConnected = info + `\tDatabase connected.`;
const dbError =
  error + `\tEncountered an error while connecting to database! Make sure that you stored your MongoDB connection string in .env`;

/*[ Initialize app ]*/
console.log(appLaunch);
const app = express();
app.set("view engine", "ejs");
app.set("views", "views");

/*[ Connect to database ]*/
let connected = null;
(async () => {
  mongoose.set("strictQuery", true);
  console.log(dbConnecting);
  try {
    await mongoose.connect(DB, { useNewUrlParser: true, useUnifiedTopology: true }).then(() => {
      connected = true;
      console.log(dbConnected);
    });
  } catch (error) {
    connected = false;
    console.log(error);
  }
})();

/*[ Session support ]*/
app.use(
  session({ resave: false, saveUninitialized: false, secret: "session secret" })
);

/*[ Define routes ]*/
const visitorRoutes = require("./routes/visitor");
const adminRoutes = require("./routes/admin");
const userRoutes = require("./routes/user");

/*[ Define aid tools ]*/
app.use(bodyParser.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, "public")));
app.use("/images", express.static(path.join(__dirname, "public/images")));

/*[ Define paths to routes ]*/
app.use(visitorRoutes);
app.use("/admin", adminRoutes);
app.use("/user", userRoutes);
app.use(errorController.get404Page);

/*[ Launch app ]*/
(async () => {
  await waitUntil((_) => connected != null);
  if (!connected) return console.log(dbError);
  // Launch:
  app.listen(port, "0.0.0.0", () => {
    console.log(`Server running on port ${port}`);
    if (autoOpen) open(url);
    else console.log(appReady);
  });
  // Safely write end message without using clearLine
  try {
    process.stdout.write(endMsg + "\n");
  } catch {}
})();

/*[ Process events ]*/
process.on("SIGINT", (signal, code) => process.exit(128 + signal));
process.on("exit", (code) => {
  console.log(appClose);
});
