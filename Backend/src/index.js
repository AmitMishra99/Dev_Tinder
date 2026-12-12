const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const dotenv = require("dotenv");
const http = require("http");
const path = require("path");
dotenv.config();

const connectDb = require("./config/connectDB.js");
const initializeSocket = require("./config/socket.js");

const app = express();
const server = http.createServer(app);

initializeSocket(server);

const port = process.env.PORT || process.env.port || 3000;

app.set("trust proxy", 1);
app.use(cookieParser());
app.use(express.json());

app.use(
  cors({
    origin: process.env.FRONTEND_URL || true,
    credentials: true,
  }),
);

const authRouter = require("./routes/auth.route.js");
const profileRouter = require("./routes/profile.route.js");
const usersRouter = require("./routes/users.route.js");
const reqRouter = require("./routes/request.route.js");
const chatRouter = require("./routes/chat.route.js");

const { userAuth } = require("./middlewares/user.Auth.js");

app.use("/api/auth", authRouter);
app.use("/api/profile", userAuth, profileRouter);
app.use("/api/users", userAuth, usersRouter);
app.use("/api/request", userAuth, reqRouter);
app.use("/api/chat", userAuth, chatRouter);

// Serve built frontend static files and SPA fallback
const frontendDist = path.resolve(__dirname, "../../Frontend/dist");
app.use(express.static(frontendDist));

app.use((req, res, next) => {
  if (req.method === "GET" && !req.path.startsWith("/api")) {
    return res.sendFile(path.join(frontendDist, "index.html"), (err) => {
      if (err) next(err);
    });
  }
  next();
});

// Route-level fallback when MongoDB is offline
app.use((err, req, res, next) => {
  if (
    err.name === "MongooseError" ||
    err.name === "MongoNetworkError" ||
    err.name === "MongoServerSelectionError" ||
    err.message?.includes("buffering timed out")
  ) {
    console.warn("[AI Studio] Database offline — returning fallback response");
    if (req.method === "GET") {
      return res.json(req.path.endsWith("s") || req.path.endsWith("s/") ? [] : {});
    }
    return res.status(503).json({
      success: false,
      error: "Service temporarily unavailable (database offline)",
    });
  }
  next(err);
});

connectDb()
  .then(() => {
    server.listen(port, "0.0.0.0", () => {
      console.log(`Server listening on port - ${port}`);
    });
  })
  .catch((err) => {
    console.error("Server error - ", err);
  });
