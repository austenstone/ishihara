// Renderer - Canvas rendering engine for Ishihara plates

/**
 * Render Ishihara plate to canvas
 * @param {CanvasRenderingContext2D} visibleCtx - Visible canvas context
 * @param {Array} circles - Array of circles from packer
 * @param {CanvasRenderingContext2D} hitTestCtx - Off-screen context with text
 * @param {Object} colorSet - Object with figure and background color arrays
 */
function renderPlate(visibleCtx, circles, hitTestCtx, colorSet) {
  const canvas = visibleCtx.canvas;
  
  // Clear canvas
  visibleCtx.clearRect(0, 0, canvas.width, canvas.height);
  
  // Optional: Fill background with light color
  visibleCtx.fillStyle = '#f5f5f5';
  visibleCtx.fillRect(0, 0, canvas.width, canvas.height);
  
  // Render each circle
  circles.forEach(circle => {
    // Sample multiple points within the circle for better accuracy
    const isInside = isCircleInText(hitTestCtx, circle);
    
    // Select random color from appropriate set
    const colors = isInside ? colorSet.figure : colorSet.background;
    const color = colors[Math.floor(Math.random() * colors.length)];
    
    // Draw circle
    visibleCtx.fillStyle = color.hex;
    visibleCtx.beginPath();
    visibleCtx.arc(circle.x, circle.y, circle.radius, 0, Math.PI * 2);
    visibleCtx.fill();
  });
}

/**
 * Check if a circle should be considered inside the text
 * Samples multiple points within the circle for accuracy
 * @param {CanvasRenderingContext2D} hitTestCtx - Hit test context
 * @param {Object} circle - Circle with x, y, radius
 * @returns {boolean} True if circle is mostly inside text
 */
function isCircleInText(hitTestCtx, circle) {
  // Sample many points in a grid pattern within the circle
  const sampleRadius = Math.ceil(circle.radius);
  const step = Math.max(1, Math.floor(circle.radius / 3)); // Adaptive step based on circle size
  
  let totalSamples = 0;
  let insideCount = 0;
  
  // Sample in a square around the circle center
  for (let dx = -sampleRadius; dx <= sampleRadius; dx += step) {
    for (let dy = -sampleRadius; dy <= sampleRadius; dy += step) {
      const x = circle.x + dx;
      const y = circle.y + dy;
      
      // Check if this point is actually within the circle
      const distSq = dx * dx + dy * dy;
      if (distSq <= circle.radius * circle.radius) {
        totalSamples++;
        if (isPointInText(hitTestCtx, Math.floor(x), Math.floor(y))) {
          insideCount++;
        }
      }
    }
  }
  
  // Consider the circle "inside" if more than 50% of samples are inside
  return totalSamples > 0 && (insideCount / totalSamples) > 0.5;
}

/**
 * Render plate progressively for smooth UX
 * @param {CanvasRenderingContext2D} visibleCtx - Visible canvas context
 * @param {Array} circles - Array of circles
 * @param {CanvasRenderingContext2D} hitTestCtx - Hit test context
 * @param {Object} colorSet - Color set
 * @param {Function} onProgress - Progress callback (optional)
 */
async function renderPlateProgressive(visibleCtx, circles, hitTestCtx, colorSet, onProgress) {
  const canvas = visibleCtx.canvas;
  const batchSize = 100; // Render 100 circles at a time
  
  // Clear canvas
  visibleCtx.clearRect(0, 0, canvas.width, canvas.height);
  visibleCtx.fillStyle = '#f5f5f5';
  visibleCtx.fillRect(0, 0, canvas.width, canvas.height);
  
  // Render in batches
  for (let i = 0; i < circles.length; i += batchSize) {
    const batch = circles.slice(i, i + batchSize);
    
    batch.forEach(circle => {
      const isInside = isCircleInText(hitTestCtx, circle);
      const colors = isInside ? colorSet.figure : colorSet.background;
      const color = colors[Math.floor(Math.random() * colors.length)];
      
      visibleCtx.fillStyle = color.hex;
      visibleCtx.beginPath();
      visibleCtx.arc(circle.x, circle.y, circle.radius, 0, Math.PI * 2);
      visibleCtx.fill();
    });
    
    // Update progress
    if (onProgress) {
      const progress = Math.min(100, ((i + batchSize) / circles.length) * 100);
      onProgress(progress);
    }
    
    // Yield to browser for smooth rendering
    await new Promise(resolve => setTimeout(resolve, 0));
  }
}

/**
 * Export canvas as PNG
 * @param {HTMLCanvasElement} canvas - Canvas element
 * @param {string} filename - Filename for download
 */
function exportAsPNG(canvas, filename = 'ishihara-plate.png') {
  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

/**
 * Export as high-resolution PNG
 * @param {HTMLCanvasElement} sourceCanvas - Source canvas
 * @param {Array} circles - Circles array
 * @param {CanvasRenderingContext2D} hitTestCtx - Hit test context
 * @param {Object} colorSet - Color set
 * @param {number} scale - Scale factor (2 = 2x resolution)
 */
function exportHighResPNG(sourceCanvas, circles, hitTestCtx, colorSet, scale = 2) {
  // Create high-res canvas
  const hiResCanvas = document.createElement('canvas');
  hiResCanvas.width = sourceCanvas.width * scale;
  hiResCanvas.height = sourceCanvas.height * scale;
  const hiResCtx = hiResCanvas.getContext('2d');
  
  // Scale context
  hiResCtx.scale(scale, scale);
  
  // Render at higher resolution
  renderPlate(hiResCtx, circles, hitTestCtx, colorSet);
  
  // Download
  exportAsPNG(hiResCanvas, `ishihara-plate-${scale}x.png`);
}

/**
 * Create a circular clipping mask for the plate
 * @param {CanvasRenderingContext2D} ctx - Canvas context
 */
function applyCircularMask(ctx) {
  const canvas = ctx.canvas;
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  const radius = Math.min(canvas.width, canvas.height) / 2;
  
  ctx.save();
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.clip();
}

/**
 * Draw guide overlay showing text bounds (debug mode)
 * @param {CanvasRenderingContext2D} ctx - Canvas context
 * @param {CanvasRenderingContext2D} hitTestCtx - Hit test context
 */
function drawDebugOverlay(ctx, hitTestCtx) {
  const bounds = getTextBounds(hitTestCtx);
  
  ctx.strokeStyle = 'red';
  ctx.lineWidth = 2;
  ctx.strokeRect(bounds.left, bounds.top, 
                 bounds.right - bounds.left, 
                 bounds.bottom - bounds.top);
}
