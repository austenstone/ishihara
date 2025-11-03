# Ishihara Test Generator - Web App Plan 🎨

## Executive Summary

A beautiful, minimal web application that allows users to enter text and generates scientifically-based Ishihara-style color vision test plates. The app will use CIE 1931 color space, confusion lines, and Monte Carlo circle packing to create visually striking plates that simulate the principles of real Ishihara tests.

**Important Disclaimer**: This is an educational/artistic tool. Clinical Ishihara tests require precise colorimetry, calibrated printing, and standardized viewing conditions that cannot be replicated on consumer displays.

---

## 1. Core Objectives

### Primary Goal
Create a minimal, modern web app where users can:
1. Enter text (1-2 characters recommended)
2. Select a CVD type (Protanopia, Deuteranopia, or Normal Vision)
3. Generate a beautiful Ishihara-style plate
4. Download/share the result

### Secondary Goals
- Educate users about color vision deficiency
- Provide an aesthetically pleasing user experience
- Demonstrate computational color science concepts
- Enable creative applications (art, design, awareness)

---

## 2. Technical Architecture

### Technology Stack Decision: **Vanilla JavaScript + HTML5 Canvas**

**Rationale:**
- **Performance**: Minimal bundle size (~10-30KB), optimal rendering speed
- **Simplicity**: No build tools, no dependencies, instant loading
- **Control**: Direct Canvas API manipulation for precise dot rendering
- **2025 Trend**: Return to vanilla JS for performance-critical visualization apps
- **Learning**: Pure implementation helps understand the science

### File Structure
```
ishihara/
├── index.html              # Single-page app shell
├── styles/
│   └── main.css           # Minimal, modern CSS (variables, grid, animations)
├── js/
│   ├── app.js             # Main application controller
│   ├── color-science.js   # CIE 1931, confusion lines, RGB conversions
│   ├── circle-packing.js  # Monte Carlo dot placement algorithm
│   ├── text-processor.js  # Text-to-polygon conversion
│   └── renderer.js        # Canvas rendering engine
├── assets/
│   └── fonts/             # Embedded font files for text rendering
└── README.md
```

---

## 3. Color Science Implementation

### 3.1 CIE 1931 xy Chromaticity Space

**Color Conversion Pipeline:**
```
sRGB (User Input) → Linear RGB → XYZ → xy chromaticity coordinates
```

**Implementation Details:**

#### Step 1: sRGB to Linear RGB
```javascript
function sRGBtoLinear(value) {
  const normalized = value / 255;
  return normalized <= 0.04045
    ? normalized / 12.92
    : Math.pow((normalized + 0.055) / 1.055, 2.4);
}
```

#### Step 2: Linear RGB to XYZ
```javascript
function linearRGBtoXYZ(r, g, b) {
  // Standard sRGB to XYZ transformation matrix
  const X = r * 0.4124 + g * 0.3576 + b * 0.1805;
  const Y = r * 0.2126 + g * 0.7152 + b * 0.0722;
  const Z = r * 0.0193 + g * 0.1192 + b * 0.9505;
  return { X, Y, Z };
}
```

#### Step 3: XYZ to xy
```javascript
function XYZtoXY(X, Y, Z) {
  const sum = X + Y + Z;
  return {
    x: X / sum,
    y: Y / sum,
    luminance: Y  // Preserve for later use
  };
}
```

### 3.2 Color Validation & Adjustment

**Gamut Validation:**
```javascript
function isValidCIEColor(xy) {
  // Check if xy coordinates are within visible spectrum
  // CIE 1931 visible gamut is roughly triangular
  const validX = xy.x >= 0 && xy.x <= 0.8;
  const validY = xy.y >= 0 && xy.y <= 0.9;
  const withinGamut = (xy.x + xy.y) <= 1.0;
  
  return validX && validY && withinGamut;
}

function adjustToNearestValidColor(xy) {
  // Clamp to nearest valid CIE coordinates
  let adjustedX = Math.max(0, Math.min(0.8, xy.x));
  let adjustedY = Math.max(0, Math.min(0.9, xy.y));
  
  // Ensure x + y <= 1
  if (adjustedX + adjustedY > 1.0) {
    const scale = 1.0 / (adjustedX + adjustedY);
    adjustedX *= scale;
    adjustedY *= scale;
  }
  
  return { x: adjustedX, y: adjustedY };
}
```

### 3.3 Confusion Lines & Copunctal Points

**Scientific Foundation:**
- Confusion lines are straight lines in xy space connecting colors indistinguishable to specific CVD types
- All confusion lines for a CVD type converge at a "copunctal point"

**Copunctal Point Constants:**
```javascript
const COPUNCTAL_POINTS = {
  protanopia: { x: 0.747, y: 0.253 },   // Red-blind
  deuteranopia: { x: 1.080, y: -0.800 }, // Green-blind
  tritanopia: { x: 0.171, y: 0.0 }       // Blue-blind (optional)
};
```

**Confusion Line Algorithm:**
```javascript
function getConfusionLine(colorXY, cvdType) {
  const copunctal = COPUNCTAL_POINTS[cvdType];
  
  // Calculate slope of line from copunctal point through color
  const slope = (colorXY.y - copunctal.y) / (colorXY.x - copunctal.x);
  
  // Generate multiple colors along this line
  return function(t) {
    // t = 0 is at copunctal point, t = 1 is at original color
    return {
      x: copunctal.x + t * (colorXY.x - copunctal.x),
      y: copunctal.y + t * (colorXY.y - copunctal.y)
    };
  };
}
```

### 3.4 Dynamic Color Generation with Presets ✅

**Primary Approach**: Dynamic confusion line color generator

**Color Generation Algorithm:**
```javascript
function generateColorSet(baseColorXY, cvdType, luminanceVariance = 0.3) {
  const confusionLine = getConfusionLine(baseColorXY, cvdType);
  
  // Generate colors along the confusion line
  const figureColors = [];
  const backgroundColors = [];
  
  // Sample different points on the confusion line
  for (let t = 0.3; t <= 0.7; t += 0.2) {
    const xy = confusionLine(t);
    
    // Create light and dark variants by varying luminance
    const darkVariant = xyToRGB(xy.x, xy.y, 0.3);
    const lightVariant = xyToRGB(xy.x, xy.y, 0.6);
    
    figureColors.push(darkVariant, lightVariant);
  }
  
  // Generate contrasting background on same confusion line
  for (let t = 0.1; t <= 0.3; t += 0.1) {
    const xy = confusionLine(t);
    const darkVariant = xyToRGB(xy.x, xy.y, 0.3);
    const lightVariant = xyToRGB(xy.x, xy.y, 0.6);
    backgroundColors.push(darkVariant, lightVariant);
  }
  
  return { figure: figureColors, background: backgroundColors };
}
```

**Preset Color Sets** (for quick selection):
```javascript
const PRESET_COLOR_SETS = {
  classic_red_green: {
    baseColor: { x: 0.64, y: 0.33 }, // Red
    cvdType: 'deuteranopia',
    name: 'Classic Red/Green'
  },
  blue_yellow: {
    baseColor: { x: 0.15, y: 0.06 }, // Blue
    cvdType: 'tritanopia',
    name: 'Blue/Yellow'
  },
  custom: {
    // User can input their own base color
    name: 'Custom'
  }
};
```

---

## 4. Text-to-Polygon Conversion

### 4.1 Approach: OpenType.js + Canvas Path API ✅

**Library**: [opentype.js](https://github.com/opentypejs/opentype.js)
- Parse TrueType/OpenType font files
- Extract glyph outlines as Path objects
- Use Canvas `isPointInPath()` for hit-testing (native, fast, accurate)
- **Supports full alphanumeric input**
- **Multi-line word support** for creative layouts

**Why This Approach:**
- **Simplicity**: One-line `ctx.isPointInPath()` vs complex polygon sampling + ray-casting
- **Accuracy**: Native browser handles complex shapes, compound paths (holes in 'O'), winding rules
- **Performance**: Native C++ implementation, extremely fast
- **Correctness**: No edge cases or geometric bugs to worry about

**Implementation:**
```javascript
async function loadFont(fontPath) {
  return await opentype.load(fontPath);
}

function createTextPath(text, font, fontSize, x = 50, y = 400) {
  // Create an off-screen canvas for hit-testing
  const offscreenCanvas = new OffscreenCanvas(800, 800);
  const hitCtx = offscreenCanvas.getContext('2d');
  
  // Get the path from opentype.js and draw it to the context
  const path = font.getPath(text, x, y, fontSize);
  path.draw(hitCtx);
  
  return hitCtx; // Return the context with the path drawn
}
```

### 4.2 Multi-line Text Support

**Implementation:**
```javascript
function createMultiLineTextPath(text, font, fontSize, lineHeight = 1.2) {
  const offscreenCanvas = new OffscreenCanvas(800, 800);
  const hitCtx = offscreenCanvas.getContext('2d');
  
  const lines = text.split('\n');
  
  // Draw all lines to the same context
  lines.forEach((line, index) => {
    const yOffset = 400 + (index * fontSize * lineHeight);
    const path = font.getPath(line, 50, yOffset, fontSize);
    path.draw(hitCtx);
  });
  
  return hitCtx; // Single context with all text paths
}
```

---

## 5. Circle Packing Algorithm

### 5.1 Monte Carlo Approach

**Algorithm Overview:**
1. Start with large radius circles
2. Randomly attempt to place circles
3. Check for overlaps with existing circles
4. If valid, add circle; if not, try again
5. After N failed attempts, reduce radius
6. Repeat until minimum radius reached

**Implementation:**
```javascript
class CirclePacker {
  constructor(width, height, minRadius, maxRadius) {
    this.width = width;
    this.height = height;
    this.minRadius = minRadius;
    this.maxRadius = maxRadius;
    this.circles = [];
  }
  
  packCircles(maxAttempts = 10000) {
    let currentRadius = this.maxRadius;
    let consecutiveFails = 0;
    const failsBeforeReduction = 100;
    
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const candidate = {
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        radius: currentRadius * (0.8 + Math.random() * 0.4) // Vary size
      };
      
      if (!this.overlapsAny(candidate)) {
        this.circles.push(candidate);
        consecutiveFails = 0;
      } else {
        consecutiveFails++;
        
        if (consecutiveFails >= failsBeforeReduction) {
          currentRadius *= 0.9; // Reduce radius by 10%
          consecutiveFails = 0;
          
          if (currentRadius < this.minRadius) {
            break; // Cannot place smaller circles
          }
        }
      }
    }
    
    return this.circles;
  }
  
  overlapsAny(candidate) {
    for (const circle of this.circles) {
      const dx = candidate.x - circle.x;
      const dy = candidate.y - circle.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      if (distance < candidate.radius + circle.radius) {
        return true;
      }
    }
    return false;
  }
}
```

### 5.2 Optimization: Quadtree Spatial Partitioning

For performance with 1000+ circles, implement quadtree:
```javascript
class Quadtree {
  // Divide canvas into regions
  // Only check overlaps within same region
  // Dramatically faster for dense packings
}
```

**Decision**: Start without quadtree, add if performance issues arise

---

## 6. Rendering Engine

### 6.1 Canvas Rendering Pipeline

**Steps:**
1. Create off-screen canvas with text path (once, during setup)
2. Clear visible canvas
3. For each circle:
   - Use `isPointInPath()` to test if center is inside text
   - Select color from appropriate set (figure or background)
   - Draw filled circle

**Why No Manual Point-in-Polygon:**
- Canvas API provides `ctx.isPointInPath(x, y)` - native, fast, accurate
- Handles all edge cases: compound paths, holes, winding rules
- One line of code vs. complex ray-casting algorithm

**Rendering Loop:**
```javascript
function renderPlate(visibleCtx, circles, hitTestCtx, colorSet) {
  visibleCtx.clearRect(0, 0, 800, 800);
  
  circles.forEach(circle => {
    // Use native Canvas API for point-in-path testing
    const isInside = hitTestCtx.isPointInPath(circle.x, circle.y);
    
    // Select random color from appropriate set
    const colors = isInside ? colorSet.figure : colorSet.background;
    const color = colors[Math.floor(Math.random() * colors.length)];
    
    // Draw circle on visible canvas
    visibleCtx.fillStyle = color.hex;
    visibleCtx.beginPath();
    visibleCtx.arc(circle.x, circle.y, circle.radius, 0, Math.PI * 2);
    visibleCtx.fill();
  });
}
```

---

## 7. User Interface Design

### 7.1 Minimal Design Principles (2025)

**Visual Style:**
- Clean, spacious layout with purposeful whitespace
- Subtle gradients or solid backgrounds
- Large, readable typography (Inter or SF Pro)
- Smooth transitions and micro-interactions
- Mobile-responsive grid layout

**Color Palette:**
```css
:root {
  /* Neutral base */
  --bg-primary: #ffffff;
  --bg-secondary: #f8f9fa;
  --text-primary: #1a1a1a;
  --text-secondary: #6c757d;
  
  /* Accent */
  --accent: #0066cc;
  --accent-hover: #0052a3;
  
  /* Semantic */
  --success: #28a745;
  --warning: #ffc107;
}
```

### 7.2 Layout Structure

```
┌─────────────────────────────────────────┐
│           HEADER                        │
│   Ishihara Test Generator               │
│   [Small educational note]              │
├─────────────────────────────────────────┤
│  INPUT PANEL                            │
│                                         │
│  Text: [___________]  (multi-line OK)   │
│                                         │
│  CVD Type: ( ) Protanopia               │
│            (•) Deuteranopia             │
│            ( ) Normal Vision            │
│                                         │
│  Color Preset: [Classic Red/Green ▼]    │
│  or Custom Color: [🎨 #FF0000]       │
│                                         │
│  Seed: [a3f9k2] [🔄]                   │
│                                         │
│  [Generate Plate 🎨]                   │
│                                         │
├─────────────────────────────────────────┤
│                                         │
│         CANVAS DISPLAY                  │
│     (800x800px circular plate)          │
│                                         │
│                                         │
├─────────────────────────────────────────┤
│  ACTIONS                                │
│  [Download PNG] [Share]                 │
│  [Regenerate Seed]                      │
└─────────────────────────────────────────┘
```

### 7.3 Component Breakdown

**HTML Structure:**
```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Ishihara Test Generator</title>
  <link rel="stylesheet" href="styles/main.css">
</head>
<body>
  <div class="container">
    <header>
      <h1>Ishihara Test Generator</h1>
      <p class="subtitle">Educational color vision visualization tool</p>
    </header>
    
    <main>
      <section class="controls">
        <div class="input-group">
          <label for="text-input">Text (alphanumeric, max 3 lines)</label>
          <textarea id="text-input" rows="3" maxlength="50" placeholder="42&#10;TEST">42</textarea>
          <small class="hint">Press Enter for new lines (max 3)</small>
        </div>
        
        <div class="input-group">
          <label>Color Vision Deficiency</label>
          <div class="radio-group">
            <label>
              <input type="radio" name="cvd-type" value="protanopia">
              Protanopia (Red-blind)
            </label>
            <label>
              <input type="radio" name="cvd-type" value="deuteranopia" checked>
              Deuteranopia (Green-blind)
            </label>
            <label>
              <input type="radio" name="cvd-type" value="normal">
              Normal Vision
            </label>
          </div>
        </div>
        
        <div class="input-group">
          <label for="color-preset">Color Preset</label>
          <select id="color-preset">
            <option value="classic_red_green">Classic Red/Green</option>
            <option value="blue_yellow">Blue/Yellow</option>
            <option value="custom">Custom Color...</option>
          </select>
          <input type="color" id="custom-color" value="#FF0000" style="display:none;">
        </div>
        
        <div class="input-group">
          <label for="seed-input">Random Seed</label>
          <div class="seed-controls">
            <input type="text" id="seed-input" readonly value="">
            <button id="regenerate-seed-btn" class="btn-icon" title="Generate new seed">🔄</button>
          </div>
        </div>
        
        <button id="generate-btn" class="btn-primary">
          Generate Plate
        </button>
      </section>
      
      <section class="canvas-container">
        <canvas id="plate-canvas" width="800" height="800"></canvas>
        <div class="loading" id="loading">Generating...</div>
      </section>
      
      <section class="actions">
        <button id="download-png-btn" class="btn-secondary">Download PNG</button>
        <button id="share-btn" class="btn-secondary">Share</button>
      </section>
    </main>
    
    <footer>
      <p class="disclaimer">
        ⚠️ This is an educational tool. Clinical color vision testing requires 
        calibrated printed plates under standardized lighting.
      </p>
    </footer>
  </div>
  
  <script src="js/color-science.js"></script>
  <script src="js/circle-packing.js"></script>
  <script src="js/text-processor.js"></script>
  <script src="js/renderer.js"></script>
  <script src="js/app.js"></script>
</body>
</html>
```

### 7.4 CSS Approach

**Strategy**: Utility-first custom CSS (not Tailwind, to keep it minimal)

```css
/* Modern CSS Variables + Grid + Flexbox */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  background: var(--bg-primary);
  color: var(--text-primary);
  line-height: 1.6;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
}

/* Use CSS Grid for main layout */
main {
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: 3rem;
  margin: 3rem 0;
}

/* Smooth transitions */
button, input {
  transition: all 0.2s ease;
}

/* Responsive - Mobile First */
@media (max-width: 768px) {
  main {
    grid-template-columns: 1fr;
  }
  
  .canvas-container canvas {
    max-width: 100%;
    height: auto;
  }
  
  .controls {
    order: 2; /* Move controls below canvas on mobile */
  }
}

@media (min-width: 769px) and (max-width: 1024px) {
  .container {
    padding: 1.5rem;
  }
  
  main {
    grid-template-columns: 1fr 1.5fr;
  }
}
```

---

## 8. Application Flow

### 8.1 User Journey

```mermaid
graph TD
    A[User Lands] --> B[Enters Text: "42"]
    B --> C[Selects CVD Type: Deuteranopia]
    C --> D[Clicks Generate]
    D --> E[Show Loading State]
    E --> F[Generate Text Polygon]
    F --> G[Pack Circles: Monte Carlo]
    G --> H[Color Circles: Point-in-Polygon]
    H --> I[Render to Canvas]
    I --> J[Display Result]
    J --> K{User Action}
    K -->|Download| L[Save PNG]
    K -->|Regenerate| G
    K -->|Change Text| B
```

### 8.2 Seed Management

**Seed Generation:**
```javascript
function generateSeed() {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let seed = '';
  for (let i = 0; i < 6; i++) {
    seed += chars[Math.floor(Math.random() * chars.length)];
  }
  return seed;
}

function seedRandom(seed) {
  // Simple seeded random using seed string
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = ((hash << 5) - hash) + seed.charCodeAt(i);
    hash = hash & hash;
  }
  Math.seedrandom(hash); // Using seedrandom.js library
}
```

**URL Sharing:**
```javascript
function updateURL() {
  const params = new URLSearchParams({
    text: document.getElementById('text-input').value,
    cvd: document.querySelector('input[name="cvd-type"]:checked').value,
    preset: document.getElementById('color-preset').value,
    seed: document.getElementById('seed-input').value
  });
  window.history.replaceState({}, '', `?${params}`);
}

function loadFromURL() {
  const params = new URLSearchParams(window.location.search);
  if (params.has('text')) {
    document.getElementById('text-input').value = params.get('text');
    document.querySelector(`input[value="${params.get('cvd')}"]`).checked = true;
    document.getElementById('color-preset').value = params.get('preset');
    document.getElementById('seed-input').value = params.get('seed');
    generatePlate();
  } else {
    // Generate default "42" plate on page load
    document.getElementById('seed-input').value = generateSeed();
    generatePlate(); // Default: "42", deuteranopia, classic red/green
  }
}

// Initialize on page load
window.addEventListener('DOMContentLoaded', loadFromURL);
```

### 8.3 Generation Pipeline

```javascript
async function generatePlate() {
  // 1. Get user inputs
  let text = document.getElementById('text-input').value;
  
  // Validate: max 3 lines
  const lines = text.split('\n');
  if (lines.length > 3) {
    text = lines.slice(0, 3).join('\n');
    showWarning('Text limited to 3 lines');
  }
  
  // Validate: alphanumeric only
  text = text.replace(/[^a-zA-Z0-9\n\s]/g, '');
  const cvdType = document.querySelector('input[name="cvd-type"]:checked').value;
  const colorPreset = document.getElementById('color-preset').value;
  const customColor = document.getElementById('custom-color').value;
  const seed = document.getElementById('seed-input').value;
  
  // 2. Show loading
  showLoading();
  
  // 3. Load font and create text path for hit-testing
  const font = await loadFont('assets/fonts/arial-bold.ttf');
  const hitTestCtx = createMultiLineTextPath(text, font, 350);
  
  // 4. Pack circles with seeded random
  seedRandom(seed);
  const packer = new CirclePacker(800, 800, 5, 40);
  const circles = packer.packCircles(10000);
  
  // 5. Generate or get color set
  let colorSet;
  if (colorPreset === 'custom') {
    let baseColorXY = hexToXY(customColor);
    
    // Validate color is within visible gamut
    if (!isValidCIEColor(baseColorXY)) {
      baseColorXY = adjustToNearestValidColor(baseColorXY);
      showWarning('Color adjusted to nearest valid value for CVD simulation');
    }
    
    colorSet = generateColorSet(baseColorXY, cvdType);
  } else {
    const preset = PRESET_COLOR_SETS[colorPreset];
    colorSet = generateColorSet(preset.baseColor, cvdType);
  }
  
  // 6. Render
  const canvas = document.getElementById('plate-canvas');
  const ctx = canvas.getContext('2d');
  renderPlate(ctx, circles, hitTestCtx, colorSet);
  
  // 7. Hide loading
  hideLoading();
}
```

---

## 9. Advanced Features (Future Enhancements)

### 9.1 Phase 2 Features

1. **Dynamic Color Selection**
   - Color picker for base colors
   - Automatic confusion line calculation
   - Real-time preview of selected colors in CIE diagram

2. **Plate Types**
   - Vanishing (implemented in MVP)
   - Transformation (number changes for CVD viewers)
   - Hidden (only visible to CVD viewers)

3. **Animation**
   - Smooth circle placement animation
   - Color transition effects
   - Interactive hover states showing individual dots

3. **Export Options**
   - PNG export (raster format) ✅ MVP
   - SVG export (vector format) - Phase 2
   - Multiple resolutions (future)
   - Print-optimized settings (future)

**PNG Export Implementation (MVP):**
```javascript
function exportAsPNG() {
  const canvas = document.getElementById('plate-canvas');
  const link = document.createElement('a');
  link.download = 'ishihara-plate.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}
```

**SVG Export Implementation (Phase 2):**
⚠️ **Important**: Canvas is raster-based; SVG is vector-based. You cannot simply "convert" the canvas.

Instead, build SVG markup manually by rendering circles as SVG elements:

```javascript
function exportAsSVG(circles, hitTestCtx, colorSet) {
  let svgString = '<svg width="800" height="800" xmlns="http://www.w3.org/2000/svg">';
  
  circles.forEach(circle => {
    const isInside = hitTestCtx.isPointInPath(circle.x, circle.y);
    const colors = isInside ? colorSet.figure : colorSet.background;
    const color = colors[Math.floor(Math.random() * colors.length)];
    
    // Build SVG circle element as string
    svgString += `<circle cx="${circle.x}" cy="${circle.y}" r="${circle.radius}" fill="${color.hex}" />`;
  });
  
  svgString += '</svg>';
  
  // Create blob and download
  const blob = new Blob([svgString], { type: 'image/svg+xml' });
  const link = document.createElement('a');
  link.download = 'ishihara-plate.svg';
  link.href = URL.createObjectURL(blob);
  link.click();
}
```

**Note**: This is essentially a separate rendering engine. SVG export listed in Phase 2 is the right prioritization.

### 9.2 Phase 3 Features

1. **Educational Mode**
   - Interactive CIE 1931 diagram
   - Confusion line visualization
   - Explain-as-you-go tooltips

2. **Gallery**
   - Save/load previous generations
   - Community sharing (with backend)
   - Preset templates

3. **Accessibility**
   - Screen reader support
   - Keyboard navigation
   - High contrast mode

---

## 10. Performance Considerations

### 10.1 Optimization Strategies

**Target Performance:**
- Initial load: < 1 second
- Generation time: < 3 seconds for 1000 circles
- 60 FPS during interactions

**Techniques:**

1. **Web Workers for Circle Packing**
   ```javascript
   // Move heavy computation off main thread
   const worker = new Worker('js/packing-worker.js');
   worker.postMessage({ width, height, params });
   worker.onmessage = (e) => {
     const circles = e.data;
     renderPlate(circles);
   };
   ```

2. **Progressive Rendering**
   - Render circles in batches
   - Update canvas every 100ms to show progress
   - Prevents UI freeze

3. **Canvas Optimization**
   - Use `requestAnimationFrame` for smooth updates
   - Implement off-screen canvas for complex operations
   - Disable anti-aliasing for faster fills

4. **Lazy Loading**
   - Load font files only when needed
   - Defer non-critical JavaScript

### 10.2 Browser Compatibility

**Target Browsers:**
- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile: iOS Safari 14+, Chrome Android 90+

**Required APIs:**
- Canvas 2D Context ✅ (universal support)
- Web Workers ✅ (universal support)
- Modern JavaScript (ES6+) ✅ (transpile if needed)

---

## 11. Testing Strategy

### 11.1 Unit Tests

**Framework**: Jest (minimal setup for utility functions)

Test coverage:
- Color space conversions (RGB → XYZ → xy)
- Confusion line calculations
- Point-in-polygon algorithm
- Circle overlap detection

### 11.2 Visual Regression Tests

**Approach**: Manual verification with screenshots
- Generate plates with known inputs
- Compare against reference images
- Verify color accuracy with color picker tools

### 11.3 User Testing

**Scenarios:**
1. Person with normal vision sees number clearly
2. Person with protanopia cannot distinguish number
3. Person with deuteranopia cannot distinguish number

**Method**: User surveys with actual CVD participants (if possible)

---

## 12. Deployment

### 12.1 Hosting Strategy

**Recommended**: GitHub Pages (free, fast, simple)

**Alternatives:**
- Netlify (better analytics, form handling)
- Vercel (optimized for performance)
- Cloudflare Pages (global CDN)

**Setup:**
```bash
# GitHub Pages
git add .
git commit -m "Deploy Ishihara generator"
git push origin main

# Enable GitHub Pages in repository settings
# Point to main branch, root directory
```

### 12.2 Domain & Branding

**Suggested Domains:**
- `ishihara-gen.app`
- `colorvisiontest.art`
- `ishihara.tools`

**Branding:**
- Simple logo with overlapping circles
- Favicon with mini plate design
- Social media card with example plate

---

## 13. Documentation

### 13.1 User Documentation

**README.md:**
- What is an Ishihara test?
- How does the generator work?
- Scientific disclaimer
- Usage instructions
- Examples

### 13.2 Developer Documentation

**Technical docs:**
- API documentation for each module
- Color science explanations
- Algorithm complexity analysis
- Contribution guidelines

---

## 14. Success Metrics

### Quantitative
- [ ] Generation time < 3 seconds
- [ ] 90+ Lighthouse performance score
- [ ] < 500KB total page weight
- [ ] 1000+ circles per plate

### Qualitative
- [ ] Visually indistinguishable from reference Ishihara plates (to normal vision)
- [ ] Clear figure/background separation
- [ ] Professional, modern aesthetic
- [ ] Intuitive user interface

---

## 16. Open Questions & Research Needed

### Confirmed Decisions ✅

1. **Text Input**: Full alphanumeric (numbers + letters)
   - ✅ Opens creative and artistic uses beyond traditional number-only tests
   - ✅ Multi-line support (max 3 lines) for words and phrases

2. **Plate Size**: Fixed 800x800px for MVP
   - ✅ Simplifies circle packing algorithm
   - ✅ Provides consistent, predictable results

3. **Dot Density**: Medium density (500-1000 circles)
   - ✅ Best balance between "filled" appearance and fast generation
   - ✅ < 3 second generation time on modern hardware

4. **Font Choice**: Bold sans-serif (Arial Black or Impact)
   - ✅ Unambiguous glyph shapes perfect for legibility testing
   - ✅ Clear, simple outlines work well with circle packing

### Additional Research

1. **Color Accuracy**: How can we validate colors on different displays?
   - Consider adding "calibration" guide in docs
   - Mention sRGB color space requirement

2. **Scientific Validation**: Connect with color vision researchers?
   - Reach out to optometry departments
   - Reference existing literature in documentation

3. **Ethical Considerations**: Add disclaimer about misuse?
   - Prevent use for actual medical diagnosis
   - Clear educational/artistic purpose statement

---

## 17. Risk Mitigation

| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|------------|
| Poor color accuracy on varied displays | High | High | Add calibration instructions, sRGB disclaimer |
| Slow generation times | Medium | Medium | Implement Web Workers, progressive rendering |
| Text-to-polygon conversion complexity | High | Low | Use established library (opentype.js) |
| Browser compatibility issues | Medium | Low | Target modern browsers, provide fallbacks |
| Misuse for medical diagnosis | High | Low | Prominent disclaimers, educational framing |

---

## 18. References & Resources

### Scientific Papers
- Wyszecki & Stiles, "Color Science" (Table 1 (5.14.2) p. 464)
- CIE 1931 Color Space Standard
- Ishihara test methodology papers

### Code Libraries
- [opentype.js](https://github.com/opentypejs/opentype.js) - Font parsing
- [points-on-path](https://github.com/pshihn/points-on-path) - SVG path sampling
- [pointinpoly](https://github.com/metafloor/pointinpoly) - Point-in-polygon testing

### Inspiration
- [DaltonLens](https://daltonlens.org/colorblindness-simulator) - CVD simulation
- [Colblindor](https://www.color-blindness.com/) - CVD education
- [Ishihara Dot Plate Generator (Python)](https://github.com/rummansust/ishihara-dot-plate-generator)

### Design
- 2025 Web Design Trends: Minimalism, performance-first
- Vanilla JavaScript revival for visualization apps
- HTML5 Canvas best practices

---

## 19. Conclusion

This plan outlines a comprehensive approach to building a beautiful, scientifically-grounded Ishihara test generator. The vanilla JavaScript + Canvas approach ensures optimal performance while the modular architecture allows for future enhancements.

**Next Steps:**
1. Review and approve this plan
2. Set up development environment
3. Begin Week 1 implementation
4. Iterate based on testing and feedback

**Key Success Factors:**
- Accurate color science implementation
- Smooth, performant user experience
- Clear educational value
- Beautiful, minimal design

---

**Version**: 1.0  
**Date**: November 2, 2025  
**Status**: Ready for Review 🚀
