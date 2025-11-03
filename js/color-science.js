// Color Science Module - CIE 1931 xy Chromaticity Space & Confusion Lines

// Copunctal points for different CVD types (in xy chromaticity space)
const COPUNCTAL_POINTS = {
  protanopia: { x: 0.747, y: 0.253 },   // Red-blind
  deuteranopia: { x: 1.080, y: -0.080 }, // Green-blind (corrected value)
  tritanopia: { x: 0.171, y: 0.0 },      // Blue-blind
  normal: { x: 0.33, y: 0.33 }           // No confusion (neutral)
};

// Preset base colors in xy chromaticity space
// These are versatile base colors that work well with different CVD confusion lines
// The actual confusion line is determined by the user-selected CVD type
const PRESET_COLOR_SETS = {
  warm_red: {
    baseColor: { x: 0.64, y: 0.33 }, // Saturated red - works well for red/green confusion
    name: 'Warm Red',
    description: 'Classic saturated red, great with deuteranopia/protanopia'
  },
  cool_blue: {
    baseColor: { x: 0.15, y: 0.06 }, // Deep blue - works well for blue/yellow confusion  
    name: 'Cool Blue',
    description: 'Deep blue, optimal for tritanopia'
  },
  neutral_green: {
    baseColor: { x: 0.30, y: 0.60 }, // Vibrant green - versatile for most CVD types
    name: 'Neutral Green',
    description: 'Vibrant green, works with all CVD types'
  },
  vivid_orange: {
    baseColor: { x: 0.55, y: 0.42 }, // Orange - good contrast generator
    name: 'Vivid Orange',
    description: 'Rich orange, versatile across CVD types'
  }
};

/**
 * Convert sRGB value (0-255) to linear RGB (0-1)
 */
function sRGBtoLinear(value) {
  const normalized = value / 255;
  return normalized <= 0.04045
    ? normalized / 12.92
    : Math.pow((normalized + 0.055) / 1.055, 2.4);
}

/**
 * Convert linear RGB (0-1) to sRGB (0-255)
 */
function linearToSRGB(value) {
  const srgb = value <= 0.0031308
    ? value * 12.92
    : 1.055 * Math.pow(value, 1 / 2.4) - 0.055;
  return Math.round(Math.max(0, Math.min(1, srgb)) * 255);
}

/**
 * Convert linear RGB to XYZ color space
 */
function linearRGBtoXYZ(r, g, b) {
  // Standard sRGB to XYZ transformation matrix (D65 illuminant)
  const X = r * 0.4124564 + g * 0.3575761 + b * 0.1804375;
  const Y = r * 0.2126729 + g * 0.7151522 + b * 0.0721750;
  const Z = r * 0.0193339 + g * 0.1191920 + b * 0.9503041;
  return { X, Y, Z };
}

/**
 * Convert XYZ to linear RGB
 */
function XYZtoLinearRGB(X, Y, Z) {
  // XYZ to sRGB transformation matrix
  const r = X *  3.2404542 + Y * -1.5371385 + Z * -0.4985314;
  const g = X * -0.9692660 + Y *  1.8760108 + Z *  0.0415560;
  const b = X *  0.0556434 + Y * -0.2040259 + Z *  1.0572252;
  return { r, g, b };
}

/**
 * Convert XYZ to xy chromaticity coordinates
 */
function XYZtoXY(X, Y, Z) {
  const sum = X + Y + Z;
  if (sum === 0) {
    return { x: 0.33, y: 0.33, luminance: Y }; // Default to white point
  }
  return {
    x: X / sum,
    y: Y / sum,
    luminance: Y
  };
}

/**
 * Convert xy chromaticity + luminance to XYZ
 */
function xyToXYZ(x, y, luminance = 0.5) {
  if (y === 0) {
    return { X: 0, Y: 0, Z: 0 };
  }
  const Y = luminance;
  const X = (Y / y) * x;
  const Z = (Y / y) * (1 - x - y);
  return { X, Y, Z };
}

/**
 * Convert hex color to xy chromaticity
 */
function hexToXY(hex) {
  // Remove # if present
  hex = hex.replace('#', '');
  
  // Parse RGB
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  
  // Convert to linear RGB
  const rLinear = sRGBtoLinear(r);
  const gLinear = sRGBtoLinear(g);
  const bLinear = sRGBtoLinear(b);
  
  // Convert to XYZ
  const xyz = linearRGBtoXYZ(rLinear, gLinear, bLinear);
  
  // Convert to xy
  return XYZtoXY(xyz.X, xyz.Y, xyz.Z);
}

/**
 * Convert xy chromaticity to RGB object
 */
function xyToRGB(x, y, luminance = 0.5) {
  // Convert to XYZ
  const xyz = xyToXYZ(x, y, luminance);
  
  // Convert to linear RGB
  const rgb = XYZtoLinearRGB(xyz.X, xyz.Y, xyz.Z);
  
  // Convert to sRGB
  const r = linearToSRGB(rgb.r);
  const g = linearToSRGB(rgb.g);
  const b = linearToSRGB(rgb.b);
  
  // Create hex string
  const hex = '#' + [r, g, b].map(x => {
    const h = x.toString(16);
    return h.length === 1 ? '0' + h : h;
  }).join('');
  
  return { r, g, b, hex };
}

/**
 * Check if xy coordinates are within valid CIE gamut
 */
function isValidCIEColor(xy) {
  const validX = xy.x >= 0 && xy.x <= 0.8;
  const validY = xy.y >= 0 && xy.y <= 0.9;
  const withinGamut = (xy.x + xy.y) <= 1.0;
  
  return validX && validY && withinGamut;
}

/**
 * Adjust xy coordinates to nearest valid color
 */
function adjustToNearestValidColor(xy) {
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

/**
 * Get confusion line function for a color and CVD type
 * Returns a function that takes t (0-1) and returns xy coordinates along the confusion line
 */
function getConfusionLine(colorXY, cvdType) {
  const copunctal = COPUNCTAL_POINTS[cvdType] || COPUNCTAL_POINTS.normal;
  
  // Return a function that interpolates along the line
  return function(t) {
    return {
      x: copunctal.x + t * (colorXY.x - copunctal.x),
      y: copunctal.y + t * (colorXY.y - copunctal.y)
    };
  };
}

/**
 * Generate color set for Ishihara plate (VANISHING TYPE)
 * Returns figure and background color arrays
 * 
 * How it works:
 * - Both figure and background use colors from the SAME confusion line
 * - Normal vision: Figure colors (closer to copunctal) appear different from background (further away)
 * - CVD vision: All colors on the line collapse to same perceived color, figure vanishes
 */
function generateColorSet(baseColorXY, cvdType, numVariants = 8, luminanceVariance = 0.3) {
  const copunctal = COPUNCTAL_POINTS[cvdType] || COPUNCTAL_POINTS.normal;
  
  const figureColors = [];
  const backgroundColors = [];
  
  // Get the confusion line from the base color through the copunctal point
  const confusionLine = getConfusionLine(baseColorXY, cvdType);
  
  // Figure colors: Sample from one region of the confusion line (e.g., closer to copunctal)
  // These will appear as one distinct color to normal vision (e.g., "red")
  for (let i = 0; i < numVariants; i++) {
    // Sample from region closer to copunctal point (t = 0.6 to 0.85)
    const t = 0.6 + (i / numVariants) * 0.25;
    const xy = confusionLine(t);
    
    // Adjust if outside valid gamut
    const validXY = isValidCIEColor(xy) ? xy : adjustToNearestValidColor(xy);
    
    // Vary luminance to add natural variation
    const luminance = 0.35 + (Math.random() - 0.5) * luminanceVariance;
    const color = xyToRGB(validXY.x, validXY.y, Math.max(0.1, Math.min(0.7, luminance)));
    
    figureColors.push(color);
  }
  
  // Background colors: Sample from different region of SAME confusion line (further from copunctal)
  // These will appear as a different distinct color to normal vision (e.g., "green")
  for (let i = 0; i < numVariants; i++) {
    // Sample from region further from copunctal point (t = 0.2 to 0.45)
    const t = 0.2 + (i / numVariants) * 0.25;
    const xy = confusionLine(t);
    
    const validXY = isValidCIEColor(xy) ? xy : adjustToNearestValidColor(xy);
    
    // Vary luminance to add natural variation
    const luminance = 0.35 + (Math.random() - 0.5) * luminanceVariance;
    const color = xyToRGB(validXY.x, validXY.y, Math.max(0.1, Math.min(0.7, luminance)));
    
    backgroundColors.push(color);
  }
  
  return {
    figure: figureColors,
    background: backgroundColors
  };
}
