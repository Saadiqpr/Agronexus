import "dotenv/config";
const url = new URL(process.env.TEST_DATABASE_URL!);
if (url.pathname !== "/agronexus_test" || url.hostname !== "127.0.0.1") throw Error("Local test database required");
process.env.DATABASE_URL = url.href;
process.env.REDIS_ENABLED = "false";
