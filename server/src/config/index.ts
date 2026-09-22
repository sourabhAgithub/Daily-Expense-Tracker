import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
dotenv.config({ path: fileURLToPath(new URL("../../.env", import.meta.url)) });
export const config = {
  port: Number(process.env.PORT || 4000),
  origin:
    process.env.CLIENT_ORIGIN ||
    process.env.RENDER_EXTERNAL_URL ||
    "http://localhost:5173",
  production: process.env.NODE_ENV === "production",
  serveClient:
    process.env.SERVE_CLIENT === "true" ||
    process.env.NODE_ENV === "production",
  onRender: process.env.RENDER === "true",
};
