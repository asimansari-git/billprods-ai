// import { GoogleGenAI, Type } from "@google/genai";
// import { Bill } from "../types";

// // Ensure API Key is available
// const apiKey = process.env.API_KEY || '';
// const ai = new GoogleGenAI({ apiKey });

// Helper to convert file to base64
export const fileToGenerativePart = async (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      // Remove the data URL prefix (e.g., "data:image/jpeg;base64,")
      const base64Data = base64String.split(',')[1];
      resolve(base64Data);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

// export const analyzeBillFile = async (base64Data: string, mimeType: string = 'image/jpeg'): Promise<Partial<Bill>> => {
//   try {
//     const response = await ai.models.generateContent({
//       model: 'gemini-2.5-flash-lite',
//       contents: {
//         parts: [
//           {
//             inlineData: {
//               mimeType: mimeType,
//               data: base64Data
//             }
//           },
//           {
//             text: "Extract the following details from the purchase bill/receipt: Merchant Name, Total Amount, Date (YYYY-MM-DD), Category (Groceries, Utilities, Dining, Transport, Shopping, Healthcare, Other), and a brief Description. Also, extract a list of all Products/Items found in the bill, including their Name, Code (SKU/Product Code), Price, and Quantity. Return the result in JSON format."
//           }
//         ]
//       },
//       config: {
//         responseMimeType: "application/json",
//         responseSchema: {
//           type: Type.OBJECT,
//           properties: {
//             merchantName: { type: Type.STRING },
//             totalAmount: { type: Type.NUMBER },
//             date: { type: Type.STRING },
//             category: { type: Type.STRING },
//             description: { type: Type.STRING },
//             currency: { type: Type.STRING, description: "Currency symbol, default to $" },
//             products: {
//               type: Type.ARRAY,
//               items: {
//                 type: Type.OBJECT,
//                 properties: {
//                   name: { type: Type.STRING },
//                   code: { type: Type.STRING },
//                   price: { type: Type.NUMBER },
//                   quantity: { type: Type.NUMBER }
//                 },
//                 required: ["name", "price"]
//               }
//             }
//           },
//           required: ["merchantName", "totalAmount"]
//         }
//       }
//     });

//     const text = response.text;
//     if (!text) return {};
//     const parsed = JSON.parse(text);

//     // Merge duplicate products
//     if (parsed.products && Array.isArray(parsed.products)) {
//       const mergedProducts: any[] = [];
//       parsed.products.forEach((product: any) => {
//         const existing = mergedProducts.find(p =>
//           p.name.toLowerCase() === product.name.toLowerCase() &&
//           p.code.toLowerCase() === product.code.toLowerCase()
//         );

//         console.log("Existing:", existing);

//         if (existing) {
//           existing.quantity = (existing.quantity || 1) + (product.quantity || 1);
//           existing.price = (existing.price || 0) + (product.price || 0);
//         } else {
//           mergedProducts.push({
//             ...product,
//             quantity: product.quantity || 1,
//             price: product.price || 0
//           });
//         }
//         console.log("Merged Products:", mergedProducts);
//       });
//       parsed.products = mergedProducts;
//     }
//     console.log("Parsed:", parsed);

//     return parsed;
//   } catch (error) {
//     console.error("Error analyzing bill:", error);
//     throw error;
//   }
// };

// export const chatWithFinancialData = async (
//   currentMessage: string,
//   bills: Bill[],
//   history: { role: 'user' | 'model', parts: { text: string }[] }[]
// ): Promise<string> => {
//   try {
//     // Sanitize bills to remove large base64 image strings from the context
//     // This prevents hitting token limits or payload size errors
//     const sanitizedBills = bills.map(({ originalImage, ...rest }) => rest);

//     const systemInstruction = `You are a helpful financial assistant for the "BillProd AI" application.
//     You have access to the user's purchase bill history, which includes products/items: ${JSON.stringify(sanitizedBills)}.
    
//     Your goal is to help users understand their spending, find specific bills or products, or get financial advice based on this data.
//     - Be concise and friendly.
//     - If asked about total spending, calculate it from the data provided.
//     - If asked about specific merchants, categories, or products, filter the data provided.
//     - Format currency appropriately (e.g., $10.00).`;

//     const chat = ai.chats.create({
//       model: 'gemini-3-flash-preview',
//       config: {
//         systemInstruction,
//       },
//       history: history
//     });

//     const response = await chat.sendMessage({ message: currentMessage });
//     return response.text || "I'm sorry, I couldn't generate a response at this time.";
//   } catch (error) {
//     console.error("Error in chat:", error);
//     return "I'm having trouble connecting to the service. Please try again later.";
//   }
// };