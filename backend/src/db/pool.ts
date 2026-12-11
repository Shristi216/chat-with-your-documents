import pg from "pg";
import { config } from "../config.js";

export const dbPool = new pg.Pool({ connectionString: config.DATABASE_URL });
