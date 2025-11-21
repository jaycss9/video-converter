import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult } from "../types";

// Helper to capture frames from a video Blob
export const extractFramesFromVideo = async (videoBlob: Blob, frameCount: number = 3): Promise<string[]> => {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    const url = URL.createObjectURL(videoBlob);
    video.src = url;
    video.crossOrigin = "anonymous";
    video.muted = true;

    const frames: string[] = [];
    
    video.onloadeddata = async () => {
      const duration = video.duration;
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject("Could not create canvas context");
        return;
      }

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      try {
        for (let i = 0; i < frameCount; i++) {
          // Capture frames at 20%, 50%, 80%
          const time = duration * (0.2 + (i * 0.3));
          video.currentTime = time;
          await new Promise<void>((r) => {
            const seekHandler = () => {
               video.removeEventListener('seeked', seekHandler);
               r();
            };
            video.addEventListener('seeked', seekHandler);
          });
          
          ctx.drawImage(video, 0, 0);
          const base64 = canvas.toDataURL('image/jpeg', 0.7).split(',')[1]; // Get base64 data part
          frames.push(base64);
        }
        URL.revokeObjectURL(url);
        resolve(frames);
      } catch (e) {
        URL.revokeObjectURL(url);
        reject(e);
      }
    };

    video.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
  });
};

export const analyzeVideoContent = async (videoBlob: Blob): Promise<AnalysisResult> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) throw new Error("API Key not found");

  const frames = await extractFramesFromVideo(videoBlob);
  const ai = new GoogleGenAI({ apiKey });

  const parts = frames.map(frame => ({
    inlineData: {
      mimeType: 'image/jpeg',
      data: frame
    }
  }));

  parts.push({
    // @ts-ignore - Text part
    text: `Analyze these frames from a video. Provide a catchy title, a concise summary of what is happening, and 5 relevant tags. Return JSON.`
  });

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: { parts },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          summary: { type: Type.STRING },
          tags: { type: Type.ARRAY, items: { type: Type.STRING } }
        }
      }
    }
  });

  if (response.text) {
    return JSON.parse(response.text) as AnalysisResult;
  }

  throw new Error("Failed to analyze video");
};
