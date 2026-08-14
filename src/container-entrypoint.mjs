import { spawn } from "node:child_process";

const [command, ...args] = process.argv.slice(2);

if (!command) throw new Error("A command is required.");

const requiredDatabaseValues = [
  "PVR_DATABASE_HOST",
  "PVR_DATABASE_PORT",
  "PVR_DATABASE_NAME",
  "PVR_DATABASE_USER",
  "PVR_DATABASE_PASSWORD",
];

if (requiredDatabaseValues.every((name) => process.env[name])) {
  const host = process.env.PVR_DATABASE_HOST;
  const port = process.env.PVR_DATABASE_PORT;
  const database = encodeURIComponent(process.env.PVR_DATABASE_NAME);
  const user = encodeURIComponent(process.env.PVR_DATABASE_USER);
  const password = encodeURIComponent(process.env.PVR_DATABASE_PASSWORD);
  process.env.DATABASE_URL = `postgresql://${user}:${password}@${host}:${port}/${database}`;
}

const child = spawn(command, args, { env: process.env, stdio: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
child.once("error", (error) => { throw error; });
child.once("exit", (code, signal) => process.exitCode = code ?? (signal ? 1 : 0));
