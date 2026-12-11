import { env } from "./config/env.js";
import { prisma } from "./config/prisma.js";
import { createApp } from "./app.js";

const app = createApp();

app.listen(env.port, () => {
  console.log(`Server running on http://localhost:${env.port}`);
  prisma
    .$connect()
    .then(() => console.log("Connected to PostgreSQL"))
    .catch((err) =>
      console.warn("Initial DB warmup pending:", err.message || err)
    );
});
