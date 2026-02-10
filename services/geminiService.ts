
import { GoogleGenAI } from "@google/genai";
import { CharacterRole } from "../types";

/**
 * Creates a new instance of GoogleGenAI right before the call.
 * This ensures we always use the latest API key selected by the user.
 */
const getAIInstance = () => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY_MISSING");
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export async function morphImage(
  base64Image: string,
  characterName: string,
  role: CharacterRole,
  showFace: boolean
): Promise<string> {
  const ai = getAIInstance();
  const model = 'gemini-2.5-flash-image';
  
  let facialLogic = "";
  let roleSpecifics = "";

  if (role === CharacterRole.RANGER) {
    roleSpecifics = `
      - Costume: Signature Mighty Morphin Power Ranger suit for ${characterName}.
      - Pose: Heroic, confident, and powerful stance.
      - Background: Energy explosions, futuristic battlefield, dramatic sky.
    `;
    
    if (!showFace) {
      facialLogic = `
        RANGER - HELMET ON LOGIC:
        - The character wears a full, opaque, iconic ${characterName} helmet.
        - Do NOT show the reference face.
        - No facial features, no transparency, no reflections in the visor.
        - The helmet visor must be solid and non-transparent.
      `;
    } else {
      facialLogic = `
        RANGER - HELMET OFF LOGIC:
        - Remove the helmet completely.
        - Show the user's real face from the reference photo clearly.
        - Preserve facial structure, proportions, and identity exactly.
        - The user is the ${characterName} without their helmet on.
      `;
    }
  } else {
    roleSpecifics = `
      - Costume: Canonical armor and visual traits of ${characterName}.
      - Pose: Intimidating, dominant, sinister, or menacing pose.
      - Background: Dark lair, cosmic space, evil energy aura.
    `;
    
    facialLogic = `
      VILLAIN - FACE ADAPTATION LOGIC:
      - Always generate ${characterName}'s canonical form.
      - Adapt the reference face from the photo to match the villain's anatomy.
      - MAINTAIN STRONG FACIAL RESEMBLANCE: Same bone structure, eye shape, and recognizable facial proportions.
      - The result must look like: "${characterName} if they were portrayed by the person in the reference photo".
    `;
  }

  const prompt = `
    ROLE: Professional AI image generator.
    TASK: Transform the reference photo into ${characterName} from Mighty Morphin Power Rangers.
    INSTRUCTIONS:
    ${facialLogic}
    ${roleSpecifics}
    STYLE & QUALITY:
    - Realistic cinematic style, ultra-detailed, high realism.
    - 4K resolution, sharp focus, dynamic lighting.
    - Dramatic lighting inspired by modern superhero films.
    NEGATIVE PROMPT: Distorted face, generic face, extra limbs, blurry, low quality, cartoon, anime.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Image.split(',')[1],
              mimeType: 'image/png',
            },
          },
          { text: prompt },
        ],
      },
      config: {
        imageConfig: { aspectRatio: "1:1" }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image data returned.");
  } catch (err: any) {
    // Pass specific error strings up to the UI handler
    if (err.message?.includes("Requested entity was not found")) {
      throw new Error("API_KEY_INVALID");
    }
    throw err;
  }
}

export async function editMorphedImage(
  base64Image: string,
  editPrompt: string
): Promise<string> {
  const ai = getAIInstance();
  const model = 'gemini-2.5-flash-image';

  try {
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Image.split(',')[1],
              mimeType: 'image/png',
            },
          },
          { text: `Edit this image based on: ${editPrompt}. Maintain high-realism cinematic style.` },
        ],
      },
      config: {
        imageConfig: { aspectRatio: "1:1" }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("Failed to edit image.");
  } catch (err: any) {
    if (err.message?.includes("Requested entity was not found")) {
      throw new Error("API_KEY_INVALID");
    }
    throw err;
  }
}
