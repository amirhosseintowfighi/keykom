import { openDb } from "./db";
openDb().close();
console.log("Migrations applied.");
