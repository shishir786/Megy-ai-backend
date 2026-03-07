# Pet Scanner Module

A comprehensive module for analyzing pet compatibility with user horoscopes and generating shareable social media images with MegyAI branding.

## Features

- **Pet Image Analysis**: Upload a pet image and get AI-powered analysis
- **Compatibility Scoring**: Determine pet compatibility with user's astrological profile (0-100 score)
- **Pet Horoscope Generation**: Generate pet horoscope based on user's natal chart
- **Multi-language Support**: Generate content in English, German, and Slovenian
- **Social Media Image Generation**: Create branded, shareable images for social media
- **MegyAI Branding**: Golden circular frames, QR codes, and branded elements

## API Endpoints

### 1. Analyze Pet Image

**POST** `/api/v1/pet-scanner/analyze`

**Authentication**: Required (JWT)

**Parameters**:

- `petImage` (file, required): Pet image file
- `petName` (string, optional): Name of the pet

**Response**:

```json
{
  "success": true,
  "data": {
    "scanId": "string",
    "petType": "dog|cat|bird|etc",
    "petName": "string",
    "compatibility": {
      "score": 85,
      "verdict": "excellent|good|neutral|challenging",
      "description": "string"
    },
    "petHoroscope": {
      "sunSign": "string",
      "traits": ["trait1", "trait2"],
      "compatibility": "string",
      "advice": "string"
    },
    "petImageUrl": "string"
  }
}
```

### 2. Generate Shareable Image

**POST** `/api/v1/pet-scanner/share`

**Authentication**: Required (JWT)

**Parameters**:

```json
{
  "scanId": "string",
  "language": "English|German|Slovenian",
  "format": "png|jpg"
}
```

**Response**:

```json
{
  "success": true,
  "shareImageUrl": "string",
  "petScan": { ... }
}
```

### 3. Get All Pet Scans

**GET** `/api/v1/pet-scanner/`

**Authentication**: Required (JWT)

**Response**:

```json
{
  "success": true,
  "count": 5,
  "data": [...]
}
```

### 4. Get Specific Pet Scan

**GET** `/api/v1/pet-scanner/:scanId`

**Authentication**: Required (JWT)

**Response**:

```json
{
  "success": true,
  "data": { ... }
}
```

### 5. Delete Pet Scan

**DELETE** `/api/v1/pet-scanner/:scanId`

**Authentication**: Required (JWT)

**Response**:

```json
{
  "success": true,
  "message": "Pet scan deleted successfully"
}
```

## Required Dependencies

Add these to your `package.json`:

```json
{
  "dependencies": {
    "@napi-rs/canvas": "^0.1.47",
    "qrcode": "^1.5.3"
  }
}
```

### Installation

```bash
npm install @napi-rs/canvas qrcode
# or with pnpm
pnpm add @napi-rs/canvas qrcode
```

## Environment Variables Required

- `GEMINI_API_KEY`: Google Gemini API key for pet analysis
- `GOOGLE_VISION_API_KEY`: (optional) For enhanced image recognition

## Key Files

- `pet-scanner.controller.ts` - API endpoint handlers
- `pet-scanner.service.ts` - Business logic and pet analysis
- `image-generation.service.ts` - Social media image generation
- `pet-scan.model.ts` - MongoDB model
- `pet-scan.interface.ts` - TypeScript interface
- `pet-scanner.routes.ts` - Route definitions

## Workflow

1. User uploads a pet image → `POST /analyze`
2. System extracts image to public/images folder
3. Gemini AI analyzes pet based on user's horoscope
4. Analysis results stored in MongoDB
5. User can generate shareable image → `POST /share`
6. Canvas generates branded image with:
   - Golden circular frame (starry background)
   - Pet image in circle with glow
   - Pet horoscope text
   - MegyAI branding
   - QR code to website
   - Call-to-action button
   - Language-specific text

## Language Support

The module automatically generates content in the user's preferred language:

- **English**: Full English descriptions and UI text
- **German**: German translations (Deutsch)
- **Slovenian**: Slovenian translations (Slovenščina)

Language is extracted from the user's profile.

## Image Generation Details

- **Canvas Size**: 1080x1920px (Instagram Story format)
- **Format**: PNG or JPG
- **Background**: Dark gradient with animated stars
- **Circle Radius**: 300px with golden border and glow effect
- **Fonts**: Arial (system font)
- **Colors**: Gold (#d4af37), White, Dark blue (#0a0a1a, #1a1a2e)

## Error Handling

- Returns 401 if user not authenticated
- Returns 400 if required fields missing
- Returns 404 if pet scan not found
- Returns 500 for server errors with descriptive messages

## Integration Notes

- Uses existing `auth.middleware.js` for JWT verification
- Uses existing `multer.middleware.js` for file uploads
- Compatible with existing user model that includes language field
- Requires user's horoscope to be generated first
