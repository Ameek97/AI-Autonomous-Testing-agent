require("dotenv").config();

const { GoogleGenAI, Type } = require("@google/genai");

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

async function test() {
    try {
        console.log("Calling Gemini...");
        const start = Date.now();

        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: "Generate 3 test cases for a login page.",
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        testCases: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    title: { type: Type.STRING },
                                    expectedResult: { type: Type.STRING }
                                },
                                required: ["title", "expectedResult"]
                            }
                        }
                    },
                    required: ["testCases"]
                }
            }
        });

        console.log(response.text);
        console.log("Time taken:", (Date.now() - start) / 1000);

    } catch (error) {
        console.error(error.message);
    }
}

test();