import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { parsePDF } from "./server/pdfParser.js";
import { chunkText } from "./server/chunker.js";
import { extractTopics, streamQA, streamRevisionSheet, getRelevantChunks } from "./server/gemini.js";

// Setup global transient in-memory database for uploaded documents
interface Document {
  id: string;
  name: string;
  totalChunks: number;
  chunks: string[];
  topics: string[];
  text: string;
  uploadedAt: Date;
}

const documentsDB = new Map<string, Document>();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Set limits for file handling in Raw middleware (PDF binary)
  app.use("/api/upload", express.raw({ type: "application/pdf", limit: "30mb" }));
  
  // JSON body parser for other API endpoints
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ extended: true, limit: "10mb" }));

  // API Route: Health Status
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", documentsCount: documentsDB.size });
  });

  // API Route: PDF Upload & Parsing
  app.post("/api/upload", async (req, res) => {
    try {
      const buffer = req.body;
      let rawFileName = req.headers["x-file-name"] as string || "document.pdf";
      const fileName = decodeURIComponent(rawFileName);

      if (!buffer || buffer.length === 0) {
        return res.status(400).json({ error: "No PDF data received. Please upload a valid PDF." });
      }

      console.log(`Received PDF upload: ${fileName}, size: ${buffer.length} bytes`);

      // 1. Parse and extract text using pdf-parse
      const extractedText = await parsePDF(buffer);
      if (!extractedText || extractedText.trim().length === 0) {
        return res.status(422).json({ 
          error: "The uploaded PDF appears to be empty or contains scanned images with no selectable text. Please upload a structured text-based PDF." 
        });
      }

      // 2. Fragment extracted text into structured chunks of ~1000 characters with 200 overlap
      const chunks = chunkText(extractedText);
      console.log(`Document chunked into ${chunks.length} modules.`);

      // 3. Extract major conceptual topics using Gemini
      const topics = await extractTopics(extractedText);
      console.log(`Extracted key study topics:`, topics);

      // Create doc model
      const documentId = "doc_" + Math.random().toString(36).substring(2, 11);
      const document: Document = {
        id: documentId,
        name: fileName,
        totalChunks: chunks.length,
        chunks,
        topics,
        text: extractedText,
        uploadedAt: new Date(),
      };

      documentsDB.set(documentId, document);

      return res.status(200).json({
        id: documentId,
        name: fileName,
        totalChunks: chunks.length,
        topics,
      });

    } catch (err: any) {
      console.error("PDF Parsing Server Error:", err);
      return res.status(500).json({ error: err.message || "Failed to process the uploaded study material." });
    }
  });

  // API Route: Student academic Q&A (Streams tokens)
  app.post("/api/ask", async (req, res) => {
    try {
      const { question, markLevel, documentId } = req.body;

      if (!question || question.trim().length === 0) {
        return res.status(400).json({ error: "Please enter a valid study question." });
      }

      let relevantChunks: string[] = [];
      let docName = "General Knowledge (Global)";

      if (documentId && documentsDB.has(documentId)) {
        const doc = documentsDB.get(documentId)!;
        docName = doc.name;
        // Select top 5 most relevant content blocks
        relevantChunks = getRelevantChunks(doc.chunks, question, 5);
      } else if (documentId) {
        return res.status(404).json({ error: "The requested document context is no longer active. Please re-upload your PDF." });
      }

      console.log(`Processing Q&A question: "${question}", Mark Level: ${markLevel}, Context matches: ${relevantChunks.length}`);

      // Call streaming helper
      await streamQA(question, markLevel, relevantChunks, res);

    } catch (err: any) {
      console.error("Q&A Server Error:", err);
      if (!res.headersSent) {
        return res.status(500).json({ error: "Failed to generate answer. Check your Gemini API configuration." });
      }
    }
  });

  // API Route: Generate pre-exam Revision Sheet (Streams markdown)
  app.post("/api/revision-sheet", async (req, res) => {
    try {
      const { topic, documentId } = req.body;

      if (!topic || topic.trim().length === 0) {
        return res.status(400).json({ error: "Please specify a study topic." });
      }

      let chunksToUse: string[] = [];

      if (documentId && documentsDB.has(documentId)) {
        const doc = documentsDB.get(documentId)!;
        // Search & match closest chunks for targeted sheet creation
        chunksToUse = getRelevantChunks(doc.chunks, topic, 12);
      } else {
        return res.status(404).json({ error: "Document not found. Please upload a PDF to generate revision sheets." });
      }

      console.log(`Generating Revision Sheet for topic: "${topic}" using ${chunksToUse.length} reference chunks.`);

      await streamRevisionSheet(topic, chunksToUse, res);

    } catch (err: any) {
      console.error("Revision Sheet Generation Server Error:", err);
      if (!res.headersSent) {
        return res.status(500).json({ error: "Failed to generate revision sheet." });
      }
    }
  });

  // API Route: Export revision sheet to clean, beautiful Print-css preview that prints/saves as PDF
  app.post("/api/export-pdf", (req, res) => {
    try {
      const { topic, htmlContent } = req.body;

      if (!htmlContent) {
        return res.status(400).json({ error: "Missing export content" });
      }

      // Serve a beautifully styled executive print document with custom css that auto-opens print page dialog.
      const printablePage = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Docify Study Revision Note - ${topic || 'Notes'}</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <style>
            @page {
              size: A4;
              margin: 20mm;
            }
            body {
              font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
              background-color: #f8fafc;
              color: #1e293b;
              margin: 0;
              padding: 40px 24px;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            .content-container {
              max-width: 56rem; /* max-w-4xl */
              margin: 0 auto;
              background-color: #ffffff;
              padding: 40px;
              border: 1px solid #e2e8f0;
              border-radius: 0.75rem;
              box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.05);
            }
            @media print {
              body {
                background-color: white !important;
                color: black !important;
                padding: 0 !important;
              }
              .content-container {
                border: none !important;
                box-shadow: none !important;
                padding: 0 !important;
                max-width: 100% !important;
              }
              .no-print {
                display: none !important;
              }
              .page-break {
                page-break-before: always;
              }
            }
            
            /* High fidelity print-safe custom styles to backup dynamic Tailwind compiled tags */
            article h1 { font-size: 1.875rem; font-weight: 900; margin-top: 1.75rem; margin-bottom: 1rem; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.5rem; color: #0f172a; }
            article h2 { font-size: 1.45rem; font-weight: 800; margin-top: 2rem; margin-bottom: 1rem; border-left: 4px solid #0d9488; padding-left: 0.75rem; color: #0f172a; }
            article h3 { font-size: 1.2rem; font-weight: 750; margin-top: 1.5rem; margin-bottom: 0.75rem; color: #1e293b; }
            article p { margin-bottom: 1rem; line-height: 1.75; text-align: justify; color: #334155; }
            article ul { list-style-type: disc; padding-left: 1.5rem; margin-bottom: 1rem; }
            article ol { list-style-type: decimal; padding-left: 1.5rem; margin-bottom: 1rem; }
            article li { margin-bottom: 0.35rem; color: #334155; }
            article blockquote { border-left: 4px solid #0d9488; background-color: #f0fdfa; padding: 12px 16px; margin: 1.5rem 0; border-radius: 0.375rem; font-style: italic; color: #0f172a; }
            article code { background-color: #f1f5f9; padding: 2px 6px; border-radius: 0.25rem; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 0.875rem; color: #b91c1c; font-weight: 600; }
            article pre { background-color: #1e293b; color: #f8fafc; padding: 16px; border-radius: 0.5rem; overflow-x: auto; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; margin-bottom: 1.5rem; }
            article pre code { background-color: transparent; color: inherit; padding: 0; font-size: 0.875rem; font-weight: 400; }
            article strong { font-weight: 800; color: #0f172a; }
            
            /* Beautify flowchart blocks and ASCII art precisely */
            article pre {
              white-space: pre-wrap;
              word-break: break-all;
              background-color: #f8fafc !important;
              color: #0f172a !important;
              border: 1px solid #e2e8f0 !important;
              border-radius: 0.375rem;
              padding: 12px !important;
              font-family: ui-monospace, monospace !important;
              font-size: 0.77rem !important;
              line-height: 1.4 !important;
            }
          </style>
        </head>
        <body class="bg-slate-50 text-slate-800 min-h-screen px-4 sm:px-6 py-6 sm:py-10 font-sans leading-relaxed">
          <div class="content-container bg-white shadow-md border border-slate-100 rounded-lg">
            
            <!-- Controls block (no-print) -->
            <div class="no-print mb-8 p-4 bg-teal-50 border-l-4 border-teal-600 rounded flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
              <div>
                <p class="font-bold text-teal-900 text-sm">Docify Print Engine</p>
                <p class="text-xs text-teal-700">The native dialog has been opened. Change your destination to "Save as PDF" to download the file.</p>
              </div>
              <div class="flex gap-2">
                <button onclick="window.print()" class="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-medium text-xs rounded shadow-sm transition">
                  Trigger Print/PDF Dialog
                </button>
                <button onclick="window.close()" class="px-3.5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-medium rounded transition">
                  Close Tab
                </button>
              </div>
            </div>
 
            <!-- PDF Header -->
            <div class="border-b-2 border-slate-200 pb-6 mb-8 flex justify-between items-end">
              <div>
                <span class="text-xs font-bold uppercase tracking-widest text-teal-600 bg-teal-50 px-2.5 py-1 rounded">Docify Assessment Assistant</span>
                <h1 class="text-2xl sm:text-3xl font-black text-slate-900 mt-2">${topic || 'Revision Notes'}</h1>
              </div>
              <div class="text-right text-xs text-slate-500 font-mono">
                <p>Generated: ${new Date().toLocaleDateString()}</p>
                <p>Academic Level: Exam Ready</p>
              </div>
            </div>
 
            <!-- PDF Content Area -->
            <article class="prose prose-slate max-w-none">
              ${htmlContent}
            </article>
 
            <!-- PDF Footer -->
            <div class="border-t border-slate-100 pt-6 mt-12 text-center text-xs text-slate-400 font-mono flex justify-between items-center">
              <p>Generated via Docify Studio Study Engine</p>
              <p>Page 1 of 1</p>
            </div>
          </div>
 
          <script>
            // Auto open the system print dialog immediately with safeties
            window.addEventListener('DOMContentLoaded', () => {
              // Graceful timeout to let browser layout and resources render stable
              setTimeout(() => {
                window.print();
              }, 800);
            });
          </script>
        </body>
        </html>
      `;

      res.setHeader("Content-Type", "text/html");
      res.send(printablePage);

    } catch (error) {
      console.error("PDF html build failed:", error);
      res.status(500).send("Failed to export.");
    }
  });

  // Vite development / production routing setup
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    // Use Vite middleware
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server launched successfully. Listening on port http://localhost:${PORT}`);
  });
}

startServer();
