const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const dotenv = require("dotenv");
const fs = require("fs");
const http = require("http");
const path = require("path");
const { createRequire } = require("module");
const { pathToFileURL } = require("url");
dotenv.config();

const connectDb = require("./config/connectDB.js");
const initializeSocket = require("./config/socket.js");

const authRouter = require("./routes/auth.route.js");
const profileRouter = require("./routes/profile.route.js");
const usersRouter = require("./routes/users.route.js");
const reqRouter = require("./routes/request.route.js");
const chatRouter = require("./routes/chat.route.js");
const { userAuth } = require("./middlewares/user.Auth.js");

const startServer = async () => {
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

  app.use("/api/auth", authRouter);
  app.use("/api/profile", userAuth, profileRouter);
  app.use("/api/users", userAuth, usersRouter);
  app.use("/api/request", userAuth, reqRouter);
  app.use("/api/chat", userAuth, chatRouter);

  const frontendDir = path.resolve(__dirname, "../../Frontend");
  const frontendDist = path.join(frontendDir, "dist");

  let usedVite = false;
  if (process.env.NODE_ENV !== "production") {
    try {
      const frontendRequire = createRequire(
        path.join(frontendDir, "package.json"),
      );
      const viteEntry = frontendRequire.resolve("vite");
      const { createServer: createViteServer } = await import(
        pathToFileURL(viteEntry).href
      );
      const vite = await createViteServer({
        configFile: path.join(frontendDir, "vite.config.js"),
        root: frontendDir,
        server: {
          middlewareMode: true,
          hmr: false,
        },
        appType: "spa",
      });
      app.use(vite.middlewares);
      usedVite = true;
    } catch (err) {
      console.warn(
        "Vite dev middleware unavailable, falling back to dist:",
        err.message,
      );
    }
  }

  if (!usedVite) {
    if (fs.existsSync(frontendDist)) {
      app.use(express.static(frontendDist));
    }
    app.use((req, res, next) => {
      if (req.method === "GET" && !req.path.startsWith("/api")) {
        return res.sendFile(path.join(frontendDist, "index.html"), (err) => {
          if (err) next(err);
        });
      }
      next();
    });
  }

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
        return res.json(
          req.path.endsWith("s") || req.path.endsWith("s/") ? [] : {},
        );
      }
      return res.status(503).json({
        success: false,
        error: "Service temporarily unavailable (database offline)",
      });
    }
    next(err);
  });

  connectDb().catch((err) => {
    console.warn("MongoDB connection skipped:", err.message);
  });

  server.listen(port, "0.0.0.0", () => {
    console.log(`Server listening on port - ${port}`);
  });
};

startServer().catch((err) => {
  console.error("Server error - ", err);
  process.exit(1);
});
