
require("dotenv").config();

const fs = require("fs");
const path = require("path");
const { Pinecone } = require("@pinecone-database/pinecone");

async function main() {
  const { PINECONE_API_KEY, PINECONE_INDEX } = process.env;

  if (!PINECONE_API_KEY || !PINECONE_INDEX) {
    throw new Error("PINECONE_API_KEY and PINECONE_INDEX are required.");
  }

  const pc = new Pinecone({ apiKey: PINECONE_API_KEY });

  const index = pc.index({
    name: PINECONE_INDEX,
    namespace: "onboarding"
  });

  const handbookDir = path.join(__dirname, "..", "handbook");

  const files = fs.readdirSync(handbookDir)
    .filter(file => file.endsWith(".txt"));

  const documents = [];

  for (const file of files) {
    const content = fs.readFileSync(
      path.join(handbookDir, file),
      "utf8"
    );

    const chunks = content.match(/[\s\S]{1,900}/g) || [];

    chunks.forEach((chunk, i) => {
      const text = chunk.trim();

      if (text) {
        documents.push({
          _id: `${file}-${i}`,
          title: file,
          chunk_text: text
        });
      }
    });
  }

  for (let i = 0; i < documents.length; i += 96) {
    const batch = documents.slice(i, i + 96);

    await index.documents.upsert({
      documents: batch
    });
  }

  console.log(`Successfully indexed ${documents.length} handbook chunks.`);
}

main().catch(error => {
  console.error("Ingestion failed:", error.message);
  process.exit(1);
});
