const path = require("path");
const { MongoMemoryServer } = require("mongodb-memory-server");

async function main() {
  const dbPath = path.join(__dirname, "..", ".mongo-data");
  require("fs").mkdirSync(dbPath, { recursive: true });

  const mongod = await MongoMemoryServer.create({
    instance: { port: 27019, dbPath, storageEngine: "wiredTiger" },
  });

  console.log("Local MongoDB running at:", mongod.getUri());
  console.log("Press Ctrl+C to stop.");

  process.on("SIGINT", async () => {
    await mongod.stop();
    process.exit(0);
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
