import { GoogleGenAI } from "@google/genai";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.warn("Missing API_KEY in environment variables");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

export const askGeminiSortingAdvice = async (query: string, currentSet?: string) => {
  const ai = getClient();
  if (!ai) return "Brak klucza API. Upewnij się, że zdefiniowałeś process.env.API_KEY.";

  try {
    const modelId = "gemini-3-flash-preview";
    const systemInstruction = `Jesteś ekspertem LEGO i mistrzem organizacji. 
    Twój cel to pomóc użytkownikowi w segregowaniu klocków. 
    Odpowiadaj krótko, konkretnie i z humorem. 
    Jeśli użytkownik pyta o konkretny zestaw (podany w kontekście), odnieś się do jego specyfiki (np. Technic ma dużo pinów, Modular Buildings mają dużo płytek).
    Używaj języka polskiego.`;

    const prompt = currentSet 
      ? `Pracuję nad zestawem ${currentSet}. ${query}`
      : query;

    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
      }
    });

    return response.text;
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Przepraszam, mój procesor klocków się zaciął. Spróbuj ponownie później.";
  }
};
