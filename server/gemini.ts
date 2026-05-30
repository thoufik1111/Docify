import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { type Response } from "express";

let _ai: GoogleGenAI | null = null;

export function getGemini(): GoogleGenAI {
  if (!_ai) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required. Please set it in Settings > Secrets.");
    }
    _ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return _ai;
}

/**
 * Normalizes question and scores chunks based on keyword matching
 */
export function getRelevantChunks(chunks: string[], question: string, topN = 5): string[] {
  if (chunks.length <= topN) {
    return chunks;
  }

  const cleanWords = question
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter(word => word.length > 3 && !['what', 'when', 'where', 'which', 'their', 'there', 'about', 'would', 'could', 'should', 'explain', 'describe', 'define'].includes(word));

  if (cleanWords.length === 0) {
    return chunks.slice(0, topN);
  }

  const chunkScores = chunks.map((chunk, index) => {
    const chunkLower = chunk.toLowerCase();
    let score = 0;
    cleanWords.forEach(word => {
      // Direct substring match
      const occurrences = (chunkLower.match(new RegExp(word, 'g')) || []).length;
      if (occurrences > 0) {
        score += occurrences * 10;
      }
      // Proximity score check or start of word matches
      if (chunkLower.includes(` ${word}`)) {
        score += 5;
      }
    });
    return { chunk, index, score };
  });

  // Sort by score descending, breaking ties with sequence index
  chunkScores.sort((a, b) => b.score - a.score || a.index - b.index);

  // Fallback to first few if no logical keyword match
  if (chunkScores[0].score === 0) {
    return chunks.slice(0, topN);
  }

  return chunkScores.slice(0, topN).map(item => item.chunk);
}

/**
 * Triggers Gemini 1.5 Pro or Flash to extract 5-8 major academic terms/concepts from PDF chunks
 */
export async function extractTopics(text: string): Promise<string[]> {
  const ai = getGemini();
  const sampleText = text.slice(0, 30000); // Send first 30k characters for speed and token efficiency
  
  try {
    const prompt = `Analyze the following academic document text and identify 5-8 key conceptual topics or main chapters discussed. Extract active educational subjects or chapters (1-3 words each like 'Photosynthesis', 'Deep Learning', 'Electromagnetic Induction'). Avoid generic titles. Return ONLY a JSON array of strings. Do not write explanations or markdown other than valid JSON. 
    
    Document sample:
    ${sampleText}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "Key educational/academic topics found in the course material."
        },
        temperature: 0.2,
      }
    });

    const topicsJson = response.text?.trim() || "[]";
    return JSON.parse(topicsJson);
  } catch (error) {
    console.error("Error extracting topics with Gemini:", error);
    // Fallback topics
    return ["Introduction", "Core Concepts", "Definitions", "Advanced Application", "Exam Q&A"];
  }
}

/**
 * Streams the grounded academic Q&A response.
 */
export async function streamQA(
  question: string,
  markLevel: string,
  chunks: string[],
  res: Response
) {
  const ai = getGemini();

  // Combine query detection logic
  let finalMarkLevel = markLevel;
  if (markLevel === 'Auto' || !markLevel) {
    finalMarkLevel = detectMarkLevel(question);
  }

  const contextText = chunks.join("\n\n---\n\n");

  const systemInstruction = `You are an intelligent academic study assistant. Your job is to answer student questions based on uploaded study material.

Answer format rules — follow strictly:
- **2-mark:** 2–3 sentences. Direct definition or key fact only. No examples.
- **5-mark:** One paragraph of 80–120 words. Cover the concept, a brief explanation, and one example.
- **13-mark:** A structured, clear exam-essay of 40–45 lines max (approx. 350–500 words). It MUST include these sections:
  1. Introduction
  2. Core Concepts (2–3 bullet points or numbered items with concise mechanical/logical subheadings)
  3. Process Flowchart / Logical Diagram (A direct ASCII flowchart, e.g., [A] -> [B] -> [C] for a fast visual glance)
  4. Real-world Case Study or Illustration
  5. Conclusion

Auto-detect mark level from question keywords:
- "define", "what is", "state", "list" → 2-mark
- "explain", "describe", "outline", "how does" → 5-mark
- "discuss", "evaluate", "critically analyse", "with examples", "in detail" → 13-mark

Always ground answers in the provided document context. If the answer is not in the document, say exactly: "This topic isn't in the uploaded material. Here's general knowledge:" and continue answering using accurate scientific/academic general knowledge.
Keep tone clear, academic, and encouraging. Define technical terms inline on first use.`;

  const prompt = `Academic Material Context:
${contextText}

Question:
${question}

Requested Format Level:
${finalMarkLevel}

Provide the formatted answer. Remember to start directly with the content without any polite introductory remarks. If the requested format is 2-mark, be brief. If 13-mark, structure carefully with headers.`;

  try {
    const responseStream = await ai.models.generateContentStream({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.3,
      }
    });

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    // Write a metadata header so the frontend can receive the final detected mark level
    res.write(`data: ${JSON.stringify({ type: 'metadata', markLevel: finalMarkLevel })}\n\n`);

    for await (const chunk of responseStream) {
      const text = chunk.text;
      if (text) {
        res.write(`data: ${JSON.stringify({ type: 'content', text })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
    res.end();
  } catch (error: any) {
    console.error("Error in Gemini Streaming Q&A:", error);
    res.write(`data: ${JSON.stringify({ type: 'error', message: error.message || 'An error occurred during generation' })}\n\n`);
    res.end();
  }
}

/**
 * Automagically generates a structured revision sheet
 */
export async function streamRevisionSheet(
  topic: string,
  chunks: string[],
  res: Response
) {
  const ai = getGemini();
  const contextText = chunks.slice(0, 10).join("\n\n---\n\n"); // Use top 10 relevant chunks

  const systemInstruction = `You are an intelligent academic study assistant. Your job is to answer student questions based on uploaded study material.

Always ground answers in the provided document context. If the answer is not in the document, say exactly: "This topic isn't in the uploaded material. Here's general knowledge:" and continue answering.
Keep tone clear, academic, and encouraging. Define technical terms inline on first use.

For Revision Sheets, always output this exact structure:
# Revision Sheet: [Topic]
## Key Definitions
## Logical Process Flowchart / Diagram (Provide a beautifully constructed ASCII-art workflow, sequence state diagram, or structured diagram explaining any process pathways. Draw this professionally with arrows and labels so it acts as an absolute focal point)
## Core Concepts & Architectural Insights
## Exam Questions (2-mark × 3, 5-mark × 2, 13-mark × 1 - Remember, make the 13-mark essay response concise and structured, adhering strictly to the exam essay layout of 40-45 lines max)
## Quick Memory Aid & Mnemonic Triggers (List 3 practical mnemonic words or phrase hooks to facilitate dynamic pre-exam recall)`;

  const prompt = `Academic Material Context:
${contextText}

Generate a comprehensive pre-exam Revision Sheet for the following topic: "${topic}".
Adhere exactly to the standard Revision Sheet schema and make it rigorous, detailed, and highly beneficial for a student studying this topic.`;

  try {
    const responseStream = await ai.models.generateContentStream({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.4,
      }
    });

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    for await (const chunk of responseStream) {
      const text = chunk.text;
      if (text) {
        res.write(`data: ${JSON.stringify({ type: 'content', text })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
    res.end();
  } catch (error: any) {
    console.error("Error generating Revision Sheet in stream:", error);
    res.write(`data: ${JSON.stringify({ type: 'error', message: error.message || 'An error occurred' })}\n\n`);
    res.end();
  }
}

/**
 * Auto-detect keyword-based mark levels
 */
export function detectMarkLevel(question: string): '2-mark' | '5-mark' | '13-mark' {
  const q = question.toLowerCase();
  
  const m13 = ["discuss", "evaluate", "critically analyse", "critically analyze", "with examples", "in detail", "essay", "elaborate"];
  const m5 = ["explain", "describe", "outline", "how does", "how do", "why", "summarize", "summarise", "briefly"];
  const m2 = ["define", "what is", "what are", "state", "list", "name", "who is", "give direct", "formula"];

  for (const keyword of m13) {
    if (q.includes(keyword)) return '13-mark';
  }
  for (const keyword of m5) {
    if (q.includes(keyword)) return '5-mark';
  }
  for (const keyword of m2) {
    if (q.includes(keyword)) return '2-mark';
  }
  
  return '2-mark'; // default
}
