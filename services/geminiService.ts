import { GoogleGenAI, Type } from "@google/genai";
import { PDFDocument, Message, MessageRole, ChartData, Citation } from "../types";

const responseSchema = {
    type: Type.OBJECT,
    properties: {
        answer: {
            type: Type.STRING,
            description: "The text answer to the user's question based on the document.",
        },
        citations: {
            type: Type.ARRAY,
            description: "List of specific pages where the answer or relevant charts/diagrams are found.",
            items: {
                type: Type.OBJECT,
                properties: {
                    documentIndex: { type: Type.NUMBER, description: "The 1-based index of the document in the provided list." },
                    pageNumber: { type: Type.NUMBER, description: "The page number where the info/chart is located." },
                    reason: { type: Type.STRING, description: "Why this page is relevant." }
                }
            }
        },
        hasChart: {
            type: Type.BOOLEAN,
            description: "Whether the answer is best represented with a generated data chart.",
        },
        chartConfig: {
            type: Type.OBJECT,
            nullable: true,
            description: "Configuration for the chart if hasChart is true.",
            properties: {
                type: {
                    type: Type.STRING,
                    enum: ["bar", "line", "pie", "area"],
                },
                title: { type: Type.STRING },
                xKey: { type: Type.STRING },
                dataKeys: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                },
                data: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            name: { type: Type.STRING },
                            value: { type: Type.NUMBER },
                            category: { type: Type.STRING },
                            amount: { type: Type.NUMBER },
                            year: { type: Type.STRING },
                            month: { type: Type.STRING },
                        }
                    },
                }
            }
        }
    },
    required: ["answer", "hasChart"]
};


export const generateAnswer = async (
  query: string,
  documents: PDFDocument[],
  history: Message[]
): Promise<{ text: string; chart?: ChartData; citations?: Citation[] }> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Sort documents by date descending (newest first) to ensure index #1 is always the latest
  const sortedDocs = [...documents].sort((a, b) => b.uploadDate - a.uploadDate);
  
  let contextString = "AVAILABLE DOCUMENTS (Ordered by Recency - Newest First):\n\n";
  sortedDocs.forEach((doc, index) => {
    const dateStr = new Date(doc.uploadDate).toLocaleDateString('vi-VN');
    contextString += `=== DOCUMENT INDEX #${index + 1}: ${doc.name} (Uploaded: ${dateStr}) ===\n`;
    contextString += `${doc.textContent}\n\n`;
  });

  const prompt = `
    User Query: ${query}

    Instructions:
    1. Answer the query based ONLY on the "AVAILABLE DOCUMENTS" provided.
    2. **STRICTLY PRIORITIZE** information from the first few documents (Index #1, #2, etc.) as they are the most recent.
    3. If there is conflicting information between documents, assume the information in the newer document (lower Index number) is correct.
    4. Identify the specific Document Index and Page Number for every key piece of information.
    5. If the data is numerical and suitable for visualization, provide a chart configuration.
    6. Always reply in Vietnamese.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        { role: 'user', parts: [{ text: contextString }] },
        ...history.filter(h => h.role !== MessageRole.SYSTEM).map(h => ({
             role: h.role === MessageRole.USER ? 'user' : 'model',
             parts: [{ text: h.text }]
        })),
        { role: 'user', parts: [{ text: prompt }] }
      ],
      config: {
        systemInstruction: "You are a helpful and precise document analyst. You speak Vietnamese. You always prioritize the most recent information found in the provided documents.",
        responseMimeType: "application/json",
        responseSchema: responseSchema,
      }
    });

    const resultText = response.text;
    if (!resultText) throw new Error("No response from AI");

    const parsed = JSON.parse(resultText);

    let chartData: ChartData | undefined = undefined;
    if (parsed.hasChart && parsed.chartConfig) {
        chartData = {
            type: parsed.chartConfig.type,
            title: parsed.chartConfig.title,
            data: parsed.chartConfig.data,
            xKey: parsed.chartConfig.xKey || "name",
            dataKeys: parsed.chartConfig.dataKeys || ["value"]
        };
    }

    const citations: Citation[] = [];
    if (parsed.citations && Array.isArray(parsed.citations)) {
        parsed.citations.forEach((c: any) => {
            const docIndex = c.documentIndex - 1;
            if (docIndex >= 0 && docIndex < sortedDocs.length) {
                citations.push({
                    documentId: sortedDocs[docIndex].id,
                    pageNumber: c.pageNumber,
                    label: c.reason || `Trang ${c.pageNumber}`
                });
            }
        });
    }

    return {
      text: parsed.answer,
      chart: chartData,
      citations: citations.length > 0 ? citations : undefined
    };

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};