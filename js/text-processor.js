// Text Processor - Convert text to canvas path for hit-testing

/**
 * Create a canvas context with text path for hit-testing
 * Uses native Canvas text rendering (no external font library needed)
 * @param {string} text - Text to render (supports multi-line with \n)
 * @param {number} fontSize - Font size in pixels
 * @param {number} canvasWidth - Canvas width
 * @param {number} canvasHeight - Canvas height
 * @returns {CanvasRenderingContext2D} Context with text path for hit-testing
 */
function createTextPath(text, fontSize = 350, canvasWidth = 800, canvasHeight = 800) {
  // Create off-screen canvas for hit-testing
  const offscreenCanvas = document.createElement('canvas');
  offscreenCanvas.width = canvasWidth;
  offscreenCanvas.height = canvasHeight;
  const hitCtx = offscreenCanvas.getContext('2d');
  
  // Set font properties
  hitCtx.font = `bold ${fontSize}px Arial, sans-serif`;
  hitCtx.textAlign = 'center';
  hitCtx.textBaseline = 'middle';
  
  // Handle multi-line text
  const lines = text.split('\n').filter(line => line.trim().length > 0);
  const lineHeight = fontSize * 1.2;
  
  // Calculate starting y position to center the text block
  const totalHeight = lines.length * lineHeight;
  let startY = (canvasHeight - totalHeight) / 2 + lineHeight / 2;
  
  // For single line, center it perfectly
  if (lines.length === 1) {
    startY = canvasHeight / 2;
  }
  
  // Draw each line of text
  lines.forEach((line, index) => {
    const y = startY + (index * lineHeight);
    const x = canvasWidth / 2;
    
    // Fill text to create the path
    hitCtx.fillStyle = 'black';
    hitCtx.fillText(line, x, y);
  });
  
  return hitCtx;
}

/**
 * Test if a point is inside the text
 * Uses Canvas getImageData for pixel-perfect hit detection
 * @param {CanvasRenderingContext2D} hitCtx - Context with rendered text
 * @param {number} x - X coordinate
 * @param {number} y - Y coordinate
 * @returns {boolean} True if point is inside text
 */
function isPointInText(hitCtx, x, y) {
  // Get pixel data at the point
  const imageData = hitCtx.getImageData(x, y, 1, 1);
  const alpha = imageData.data[3];
  
  // If alpha > 0, the point is inside the text
  return alpha > 0;
}

/**
 * Get bounding box of rendered text
 * @param {CanvasRenderingContext2D} hitCtx - Context with rendered text
 * @returns {Object} Bounding box {left, right, top, bottom}
 */
function getTextBounds(hitCtx) {
  const canvas = hitCtx.canvas;
  const imageData = hitCtx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;
  
  let left = canvas.width;
  let right = 0;
  let top = canvas.height;
  let bottom = 0;
  
  // Scan all pixels to find bounds
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const index = (y * canvas.width + x) * 4;
      const alpha = data[index + 3];
      
      if (alpha > 0) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
  }
  
  return { left, right, top, bottom };
}

/**
 * Calculate appropriate font size for text to fit in canvas
 * @param {string} text - Text to fit
 * @param {number} canvasWidth - Canvas width
 * @param {number} canvasHeight - Canvas height
 * @returns {number} Recommended font size
 */
function calculateFontSize(text, canvasWidth = 800, canvasHeight = 800) {
  const lines = text.split('\n').filter(line => line.trim().length > 0);
  const maxLine = lines.reduce((a, b) => a.length > b.length ? a : b, '');
  
  // Create temporary canvas to measure text
  const tempCanvas = document.createElement('canvas');
  const tempCtx = tempCanvas.getContext('2d');
  
  // Target is to fill about 85% of the canvas width for circles
  const targetWidth = canvasWidth * 0.85;
  const targetHeight = canvasHeight * 0.85;
  
  // Start with a large font size and iterate to find the best fit
  let fontSize = 800;
  let measuredWidth = 0;
  let measuredHeight = 0;
  
  // Binary search for optimal font size
  let minSize = 100;
  let maxSize = 800;
  
  for (let i = 0; i < 15; i++) {
    fontSize = Math.floor((minSize + maxSize) / 2);
    tempCtx.font = `bold ${fontSize}px Arial, sans-serif`;
    
    // Measure the widest line
    measuredWidth = tempCtx.measureText(maxLine).width;
    
    // Estimate height based on number of lines
    measuredHeight = fontSize * lines.length * 1.2;
    
    // Check if we need to go smaller or larger
    if (measuredWidth > targetWidth || measuredHeight > targetHeight) {
      maxSize = fontSize - 1;
    } else {
      minSize = fontSize + 1;
    }
  }
  
  // Use the smaller size to ensure fit
  fontSize = maxSize;
  
  // Final clamp to reasonable bounds
  return Math.max(150, Math.min(700, fontSize));
}
