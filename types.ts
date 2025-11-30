export interface NewsItem {
  id: string;
  title: string;
  summary: string[]; // Array of bullet points
  content: string; // Full article text
  source: string;
  sourceUrl: string;
  imageUrl?: string;
  fallbackImageUrl?: string; // AI generated fallback if real image fails
  date: string;
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
}

export interface GeminiResponse {
  items: NewsItem[];
  groundingChunks?: GroundingChunk[];
}