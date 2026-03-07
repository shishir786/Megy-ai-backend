// Request DTO for analyzing a pet image
export interface AnalyzePetDto {
  petName?: string;
  petBreed?: string;
}

// Request DTO for generating shareable image
export interface GenerateShareImageDto {
  scanId: string;
  language?: "English" | "German" | "Slovenian";
  format?: "png" | "jpg";
}

// Response DTO for pet analysis
export interface PetAnalysisResponseDto {
  scanId: string;
  petType: string;
  petName?: string;
  compatibility: {
    score: number;
    verdict: "excellent" | "good" | "neutral" | "challenging";
    description: string;
  };
  petHoroscope: {
    sunSign: string;
    traits: string[];
    compatibility: string;
    advice: string;
  };
  petImageUrl: string;
}

// Response DTO for share image generation
export interface ShareImageResponseDto {
  success: boolean;
  shareImageUrl: string;
  petScan: any;
}
