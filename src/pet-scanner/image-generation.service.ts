import { createCanvas, loadImage, SKRSContext2D, registerFont } from "@napi-rs/canvas";
import path from "path";
import fs from "fs/promises";
import QRCode from "qrcode";

interface GenerateShareImageInput {
  petImagePath: string;
  petName: string;
  petType: string;
  horoscopeText: string;
  language: "English" | "German" | "Slovenian";
  userId: string;
}

export class ImageGenerationService {
  private readonly CANVAS_WIDTH = 1080;
  private readonly CANVAS_HEIGHT = 1920;
  private fontRegistered = false;

  constructor() {
    this.initializeFonts();
  }

  private initializeFonts() {
    if (this.fontRegistered) return;

    try {
      // Try to register system fonts
      const fontPaths = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/System/Library/Fonts/Helvetica.ttc", // macOS
        "C:\\Windows\\Fonts\\arial.ttf", // Windows
      ];

      for (const fontPath of fontPaths) {
        try {
          if (fs.existsSync ? fs.existsSync(fontPath) : false) {
            registerFont(fontPath, { family: "Arial", weight: "normal" });
            console.log("✓ Registered font:", fontPath);
            this.fontRegistered = true;
            return;
          }
        } catch (error) {
          console.log(`Font ${fontPath} not found, trying next...`);
        }
      }

      // Try bold variant
      try {
        registerFont("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", {
          family: "Arial",
          weight: "bold",
        });
        this.fontRegistered = true;
        console.log("✓ Fallback fonts registered");
      } catch (error) {
        console.warn("Could not register fallback fonts");
      }
    } catch (error) {
      console.warn("Font initialization warning:", error instanceof Error ? error.message : String(error));
    }
  }

  // Language-specific translations
  private translations = {
    English: {
      title: "PET'S HOROSCOPE",
      tryDays: "TRY 5 DAYS! DNI BREZPLAČNE!",
      website: "www.megy.ai",
    },
    German: {
      title: "HAUSTIER HOROSKOP",
      tryDays: "5 TAGE KOSTENLOS TESTEN!",
      website: "www.megy.ai",
    },
    Slovenian: {
      title: "HIŠNI LJUBENEC HOROSKOP",
      tryDays: "PREIZKUSITE 5 DNI BREZPLAČNO!",
      website: "www.megy.ai",
    },
  };

  async generateShareImage(input: GenerateShareImageInput): Promise<string> {
    console.log("Starting share image generation:", {
      userId: input.userId,
      petName: input.petName,
      petImagePath: input.petImagePath,
      language: input.language,
    });

    try {
      const canvas = createCanvas(this.CANVAS_WIDTH, this.CANVAS_HEIGHT);
      const ctx = canvas.getContext("2d");

      console.log("✓ Canvas created:", {
        width: this.CANVAS_WIDTH,
        height: this.CANVAS_HEIGHT,
      });

      // Draw background (dark starry background)
      console.log("Drawing background...");
      await this.drawBackground(ctx);
      console.log("✓ Background drawn");

      // Draw title
      console.log("Drawing title...");
      await this.drawTitle(ctx, input.language);
      console.log("✓ Title drawn");

      // Draw pet image in golden circle
      console.log("Drawing pet in circle...");
      await this.drawPetInCircle(ctx, input.petImagePath);
      console.log("✓ Pet in circle drawn");

      // Draw horoscope text
      console.log("Drawing horoscope text...");
      await this.drawHoroscopeText(ctx, input.horoscopeText, input.petName);
      console.log("✓ Horoscope text drawn");

      // Draw branding (logo, QR, call-to-action)
      console.log("Drawing branding...");
      await this.drawBranding(ctx, input.language);
      console.log("✓ Branding drawn");

      // Save image
      const timestamp = Date.now();
      const fileName = `share_${input.userId}_${timestamp}.png`;
      const outputPath = path.join(process.cwd(), "public", "images", fileName);

      try {
        // Ensure the directory exists
        await fs.mkdir(path.dirname(outputPath), { recursive: true });
        console.log("✓ Output directory ready:", path.dirname(outputPath));

        // Convert canvas to PNG buffer
        let buffer: Buffer;
        try {
          console.log("Converting canvas to buffer...");
          buffer = canvas.toBuffer("image/png");
          console.log(
            "✓ Canvas converted to buffer, size:",
            buffer.length,
            "bytes",
          );
        } catch (bufferError) {
          console.error("Canvas toBuffer error:", bufferError);
          throw new Error(
            `Failed to convert canvas to buffer: ${bufferError instanceof Error ? bufferError.message : "Unknown error"}`,
          );
        }

        // Verify buffer is not empty
        if (!buffer || buffer.length === 0) {
          throw new Error("Canvas buffer is empty - rendering may have failed");
        }

        // Write file with error handling
        try {
          console.log("Writing file to disk:", outputPath);
          await fs.writeFile(outputPath, buffer);
          console.log("✓ File written successfully");
        } catch (writeError) {
          console.error("File write error:", {
            path: outputPath,
            bufferSize: buffer.length,
            error:
              writeError instanceof Error
                ? writeError.message
                : String(writeError),
          });
          throw writeError;
        }

        console.log(`✓ Share image generated successfully:`, {
          fileName,
          size: buffer.length,
          path: outputPath,
          url: `/images/${fileName}`,
        });

        return `/images/${fileName}`;
      } catch (error) {
        console.error("Failed to write share image to disk:", {
          path: outputPath,
          error: error instanceof Error ? error.message : String(error),
          stack: error instanceof Error ? error.stack : undefined,
        });
        throw new Error(
          `Failed to save generated image: ${error instanceof Error ? error.message : "Unknown error"}`,
        );
      }
    } catch (error) {
      console.error("Share image generation failed:", {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  }

  private async drawBackground(ctx: SKRSContext2D) {
    // Create gradient background (dark to darker)
    const gradient = ctx.createLinearGradient(0, 0, 0, this.CANVAS_HEIGHT);
    gradient.addColorStop(0, "#0a0a1a");
    gradient.addColorStop(0.5, "#1a1a2e");
    gradient.addColorStop(1, "#0a0a1a");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.CANVAS_WIDTH, this.CANVAS_HEIGHT);

    // Add stars
    for (let i = 0; i < 200; i++) {
      const x = Math.random() * this.CANVAS_WIDTH;
      const y = Math.random() * this.CANVAS_HEIGHT;
      const radius = Math.random() * 2;
      const opacity = Math.random() * 0.8 + 0.2;

      ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private async drawTitle(
    ctx: SKRSContext2D,
    language: "English" | "German" | "Slovenian",
  ) {
    const title = this.translations[language].title;
    console.log("Drawing title:", title);

    ctx.fillStyle = "#d4af37"; // Gold color
    this.setFont(ctx, 72, "bold");
    ctx.textAlign = "center";
    ctx.textBaseline = "top";

    // Ensure text is visible
    try {
      ctx.fillText(title, this.CANVAS_WIDTH / 2, 80);
      console.log("✓ Title text filled:", title);
    } catch (error) {
      console.error("Error filling title text:", error);
    }
  }

  private async drawPetInCircle(ctx: SKRSContext2D, petImagePath: string) {
    const centerX = this.CANVAS_WIDTH / 2;
    const centerY = 550;
    const radius = 300;

    try {
      console.log("Loading pet image from:", petImagePath);

      // Load pet image - handle both absolute URLs and local paths
      let imageSource: string;

      if (
        petImagePath.startsWith("http://") ||
        petImagePath.startsWith("https://")
      ) {
        // URL image - use directly
        imageSource = petImagePath;
      } else {
        // Local path - remove leading slash and construct full path
        const cleanPath = petImagePath.startsWith("/")
          ? petImagePath.slice(1)
          : petImagePath;
        imageSource = path.join(process.cwd(), "public", cleanPath);
      }

      console.log("Resolved image source:", imageSource);

      const petImage = await loadImage(imageSource);
      console.log("Pet image loaded successfully:", {
        width: petImage.width,
        height: petImage.height,
      });

      // Draw golden circle border
      ctx.strokeStyle = "#d4af37";
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius + 10, 0, Math.PI * 2);
      ctx.stroke();

      // Add glow effect
      ctx.shadowColor = "#d4af37";
      ctx.shadowBlur = 30;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius + 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Clip to circle for pet image
      ctx.save();
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.clip();

      // Draw pet image (centered and scaled)
      const scale = Math.max(
        (radius * 2) / petImage.width,
        (radius * 2) / petImage.height,
      );
      const scaledWidth = petImage.width * scale;
      const scaledHeight = petImage.height * scale;
      const x = centerX - scaledWidth / 2;
      const y = centerY - scaledHeight / 2;

      ctx.drawImage(petImage, x, y, scaledWidth, scaledHeight);
      ctx.restore();
      console.log("✓ Pet image drawn successfully");
    } catch (error) {
      console.error("Failed to load pet image:", {
        path: petImagePath,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      // Draw placeholder circle
      ctx.fillStyle = "#333";
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private async drawHoroscopeText(
    ctx: SKRSContext2D,
    horoscopeText: string,
    petName: string,
  ) {
    console.log("Drawing horoscope text:", {
      textLength: horoscopeText?.length || 0,
      petName,
    });

    const startY = 950;
    const maxWidth = 900;
    const lineHeight = 45;
    const maxLines = 4;

    const summarizedText = this.summarizeHoroscopeText(horoscopeText);

    // Add quotation marks and format text
    const formattedText = `"${summarizedText}"`;

    ctx.fillStyle = "#ffffff";
    this.setFont(ctx, 32, "normal");
    ctx.font = "italic 32px monospace"; // Add italic style
    ctx.textAlign = "center";
    ctx.textBaseline = "top";

    // Word wrap
    const words = formattedText.split(" ");
    let line = "";
    let y = startY;
    let lineCount = 0;

    for (let i = 0; i < words.length; i++) {
      const testLine = line + words[i] + " ";
      const metrics = ctx.measureText(testLine);

      if (metrics.width > maxWidth && i > 0) {
        lineCount++;

        if (lineCount >= maxLines) {
          const truncatedLine = this.fitTextToWidth(
            `${line.trim()}…`,
            maxWidth,
            ctx,
          );
          try {
            ctx.fillText(truncatedLine, this.CANVAS_WIDTH / 2, y);
            console.log(`Text line ${lineCount}:`, truncatedLine);
          } catch (error) {
            console.error(`Error drawing horoscope line ${lineCount}:`, error);
          }
          line = "";
          break;
        }

        try {
          ctx.fillText(line.trim(), this.CANVAS_WIDTH / 2, y);
          console.log(`Text line ${lineCount}:`, line.trim());
        } catch (error) {
          console.error(`Error drawing horoscope line ${lineCount}:`, error);
        }
        line = words[i] + " ";
        y += lineHeight;
      } else {
        line = testLine;
      }
    }

    if (line.trim()) {
      lineCount++;
      const textToRender =
        lineCount > maxLines
          ? this.fitTextToWidth(`${line.trim()}…`, maxWidth, ctx)
          : line.trim();
      try {
        ctx.fillText(textToRender, this.CANVAS_WIDTH / 2, y);
        console.log(`Text line ${lineCount}:`, textToRender);
      } catch (error) {
        console.error(`Error drawing horoscope line ${lineCount}:`, error);
      }
    }

    // Draw pet name below
    if (petName) {
      this.setFont(ctx, 40, "bold");
      ctx.fillStyle = "#d4af37";
      ctx.fillText(`- ${petName}`, this.CANVAS_WIDTH / 2, y + 80);
    }

    console.log("✓ Horoscope text rendered:", { lines: lineCount, petName });
  }

  private summarizeHoroscopeText(text: string): string {
    const normalizedText = text.replace(/\s+/g, " ").trim();
    if (!normalizedText) return "Your pet brings joy and harmony to your life.";

    const maxChars = 340;
    const maxWords = 52;
    const preferredSentenceCount = 2;

    if (
      normalizedText.length <= maxChars &&
      normalizedText.split(" ").length <= maxWords
    ) {
      return normalizedText;
    }

    const sentenceSplit = normalizedText.split(/(?<=[.!?])\s+/).filter(Boolean);
    let summary = "";
    let selectedSentenceCount = 0;

    for (const sentence of sentenceSplit) {
      const candidate = summary ? `${summary} ${sentence}` : sentence;
      const candidateWordCount = candidate.split(" ").length;
      const isWithinLimits =
        candidate.length <= maxChars && candidateWordCount <= maxWords;

      if (!isWithinLimits && selectedSentenceCount >= preferredSentenceCount) {
        break;
      }

      summary = candidate;
      selectedSentenceCount++;

      if (selectedSentenceCount >= preferredSentenceCount && !isWithinLimits) {
        break;
      }
    }

    if (!summary) {
      const words = normalizedText.split(" ").slice(0, maxWords);
      summary = words.join(" ");
    }

    return summary.endsWith(".") ||
      summary.endsWith("!") ||
      summary.endsWith("?")
      ? summary
      : `${summary}…`;
  }

  private setFont(
    ctx: SKRSContext2D,
    size: number,
    weight: "bold" | "normal" = "normal",
  ) {
    // Use monospace which is most likely to be available on all systems
    const fontStyle = weight === "bold" ? `bold ${size}px` : `${size}px`;
    const fontFamily = "monospace"; // Fallback to system monospace font
    ctx.font = `${fontStyle} ${fontFamily}`;
    console.log(`Set font: ${fontStyle} ${fontFamily}`);
  }

  private fitTextToWidth(
    text: string,
    maxWidth: number,
    ctx: SKRSContext2D,
  ): string {
    if (ctx.measureText(text).width <= maxWidth) {
      return text;
    }

    let fittedText = text;
    while (
      fittedText.length > 1 &&
      ctx.measureText(fittedText).width > maxWidth
    ) {
      fittedText = fittedText.slice(0, -2).trimEnd() + "…";
    }

    return fittedText;
  }

  private async drawBranding(
    ctx: SKRSContext2D,
    language: "English" | "German" | "Slovenian",
  ) {
    const bottomY = this.CANVAS_HEIGHT - 200;

    // Draw "Megy AI" text
    ctx.fillStyle = "#d4af37";
    this.setFont(ctx, 60, "bold");
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    try {
      ctx.fillText("Megy AI", this.CANVAS_WIDTH / 2, bottomY);
      console.log("✓ Megy AI text drawn");
    } catch (error) {
      console.error("Error drawing Megy AI text:", error);
    }

    // Draw website
    ctx.fillStyle = "#ffffff";
    this.setFont(ctx, 32, "normal");
    try {
      ctx.fillText(
        this.translations[language].website,
        this.CANVAS_WIDTH / 2,
        bottomY + 50,
      );
      console.log("✓ Website text drawn");
    } catch (error) {
      console.error("Error drawing website text:", error);
    }

    // Draw QR code
    try {
      console.log("Generating QR code...");
      const qrCodeDataUrl = await QRCode.toDataURL("https://www.megy.ai", {
        width: 150,
        margin: 1,
        color: {
          dark: "#000000",
          light: "#ffffff",
        },
      });

      if (!qrCodeDataUrl) {
        throw new Error("QR code generation returned empty data URL");
      }

      console.log("Loading QR code image...");
      const qrImage = await loadImage(qrCodeDataUrl);
      const qrSize = 150;
      const qrX = this.CANVAS_WIDTH - qrSize - 80;
      const qrY = bottomY - 50;

      // White background for QR
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(qrX - 10, qrY - 10, qrSize + 20, qrSize + 20);

      ctx.drawImage(qrImage, qrX, qrY, qrSize, qrSize);
      console.log("✓ QR code drawn successfully");
    } catch (error) {
      console.error("Failed to generate QR code:", {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      // Continue without QR code rather than failing entire image generation
    }

    // Draw call-to-action button
    const buttonY = this.CANVAS_HEIGHT - 80;
    const buttonWidth = 550;
    const buttonHeight = 60;
    const buttonX = (this.CANVAS_WIDTH - buttonWidth) / 2;
    const borderRadius = 30;

    // Button background with rounded corners
    ctx.fillStyle = "#d4af37";
    ctx.beginPath();
    ctx.moveTo(buttonX + borderRadius, buttonY);
    ctx.lineTo(buttonX + buttonWidth - borderRadius, buttonY);
    ctx.quadraticCurveTo(
      buttonX + buttonWidth,
      buttonY,
      buttonX + buttonWidth,
      buttonY + borderRadius,
    );
    ctx.lineTo(buttonX + buttonWidth, buttonY + buttonHeight - borderRadius);
    ctx.quadraticCurveTo(
      buttonX + buttonWidth,
      buttonY + buttonHeight,
      buttonX + buttonWidth - borderRadius,
      buttonY + buttonHeight,
    );
    ctx.lineTo(buttonX + borderRadius, buttonY + buttonHeight);
    ctx.quadraticCurveTo(
      buttonX,
      buttonY + buttonHeight,
      buttonX,
      buttonY + buttonHeight - borderRadius,
    );
    ctx.lineTo(buttonX, buttonY + borderRadius);
    ctx.quadraticCurveTo(buttonX, buttonY, buttonX + borderRadius, buttonY);
    ctx.closePath();
    ctx.fill();

    // Button text
    ctx.fillStyle = "#000000";
    this.setFont(ctx, 28, "bold");
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    try {
      ctx.fillText(
        this.translations[language].tryDays,
        this.CANVAS_WIDTH / 2,
        buttonY + 15,
      );
      console.log("✓ Button text drawn");
    } catch (error) {
      console.error("Error drawing button text:", error);
    }
  }
}
