
const { GoogleGenAI } = require("@google/genai");
const { Pinecone } = require("@pinecone-database/pinecone");

// Initialize Gemini and Pinecone
function getClients() {
  const {
    GEMINI_API_KEY,
    PINECONE_API_KEY,
    PINECONE_INDEX
  } = process.env;

  if (!GEMINI_API_KEY || !PINECONE_API_KEY) {
    throw new Error(
      "Configure GEMINI_API_KEY and PINECONE_API_KEY in backend/.env"
    );
  }

  const ai = new GoogleGenAI({
    apiKey: GEMINI_API_KEY
  });

  const pc = new Pinecone({
    apiKey: PINECONE_API_KEY
  });

  const index = pc.index({
    name: PINECONE_INDEX || "employee-handbook-vectors",
    namespace: "onboarding"
  });

  return { ai, index };
}

// Ask a question using the employee handbook
async function askHandbook(question) {
  if (
    typeof question !== "string" ||
    !question.trim()
  ) {
    throw new Error("Please enter a valid handbook question.");
  }

  const { ai, index } = getClients();

  // Search Pinecone using its integrated embedding model
  const result = await index.documents.search({
    scoreBy: [
      {
        type: "embed",
        field: "chunk_text",
        query: question.trim()
      }
    ],
    topK: 5,
    includeFields: ["title", "chunk_text"]
  });

  const matches = result.matches || [];

  // Extract document fields from Pinecone results
  const context = matches
    .map((match) => {
      // Document API returns fields directly on the match.
      // The fallback also supports wrapped fields.
      const title =
        match.title || match.fields?.title || "Employee Handbook";

      const chunkText =
        match.chunk_text || match.fields?.chunk_text || "";

      if (!chunkText) {
        return null;
      }

      return `Source: ${title}\n${chunkText}`;
    })
    .filter(Boolean)
    .join("\n\n");

  // Handle empty search results
  if (!context) {
    return {
      answer:
        "I could not find relevant information in the indexed employee handbook. Please check whether your handbook documents have been uploaded successfully.",
      sources: []
    };
  }

  // Generate an answer using Gemini
  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: `
You are an Employee Onboarding Assistant.

Answer the employee's question using ONLY the handbook content below.

Instructions:
1. Do not invent company policies.
2. Give a simple and clear answer.
3. If the handbook does not contain the answer, say so.
4. Use bullet points when helpful.
5. Keep the answer relevant to the question.

HANDBOOK CONTENT:
${context}

EMPLOYEE QUESTION:
${question.trim()}

ANSWER:
`
  });

  // Collect source document names
  const sources = [
    ...new Set(
      matches
        .map((match) =>
          match.title || match.fields?.title
        )
        .filter(Boolean)
    )
  ];

  return {
    answer:
      response.text ||
      "I could not generate an answer. Please try again.",
    sources
  };
}

module.exports = {
  askHandbook
};
