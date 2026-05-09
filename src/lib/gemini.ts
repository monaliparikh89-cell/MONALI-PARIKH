import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });

export const getGeminiModel = (modelName: string = "gemini-3-flash-preview") => {
  return modelName;
};

export async function analyzeFace(base64Image: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: "image/jpeg",
            data: base64Image,
          },
        },
        {
          text: `Analyze this image for biometric face recognition. 
          Return ONLY valid JSON with keys: 
          "face_detected" (boolean), 
          "face_description" (string: a highly detailed textual signature of facial geometry, bone structure, and unique features for biometric matching),
          "quality_score" (number: 0-1),
          "issues" (array of strings: "blur", "low_light", etc).`
        }
      ]
    },
    config: {
      responseMimeType: "application/json"
    }
  });

  return JSON.parse(response.text || "{}");
}

export async function matchFace(frameBase64: string, candidates: { id: string, name: string, description: string }[]) {
  if (candidates.length === 0) return { matched: false };

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: "image/jpeg",
            data: frameBase64,
          },
        },
        {
          text: `You are an expert biometric recognition system. 
          Compare the person in this image against the following facial signatures:
          ${candidates.map(c => `ID: ${c.id}, Signature: ${c.description}`).join('\n')}
          
          Return ONLY valid JSON with keys:
          "matched" (boolean),
          "matched_id" (string | null),
          "confidence" (number 0-1),
          "reasoning" (string).`
        }
      ]
    },
    config: {
      responseMimeType: "application/json"
    }
  });

  return JSON.parse(response.text || "{}");
}
