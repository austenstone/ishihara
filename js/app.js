// Main Application Controller

// Global state
let currentCircles = [];
let currentHitTestCtx = null;
let currentColorSet = null;

/**
 * Initialize application
 */
function init() {
  // Set up event listeners
  document.getElementById('generate-btn').addEventListener('click', handleGenerate);
  document.getElementById('regenerate-seed-btn').addEventListener('click', handleRegenerateSeed);
  document.getElementById('download-png-btn').addEventListener('click', handleDownload);
  document.getElementById('share-btn').addEventListener('click', handleShare);
  
  // Auto-generate on option changes
  document.getElementById('color-preset').addEventListener('change', (e) => {
    handleColorPresetChange(e);
    generatePlate();
  });
  
  document.getElementById('custom-color').addEventListener('input', () => {
    if (document.getElementById('color-preset').value === 'custom') {
      generatePlate();
    }
  });
  
  document.getElementById('density-slider').addEventListener('input', (e) => {
    handleDensityChange(e);
    generatePlate();
  });
  
  document.getElementById('text-input').addEventListener('input', (e) => {
    handleTextInput(e);
    if (e.target.value.trim()) {
      generatePlate();
    }
  });
  
  // CVD type radio buttons
  document.querySelectorAll('input[name="cvd-type"]').forEach(radio => {
    radio.addEventListener('change', () => generatePlate());
  });
  
  // Load from URL or generate default
  loadFromURL();
}

/**
 * Handle density slider change
 */
function handleDensityChange(e) {
  const densityValue = parseInt(e.target.value);
  const labels = ['Low', 'Medium', 'High', 'Very High', 'Ultra High'];
  document.getElementById('density-value').textContent = labels[densityValue - 1];
}

/**
 * Handle text input - enforce 3 line limit
 */
function handleTextInput(e) {
  const textarea = e.target;
  const lines = textarea.value.split('\n');
  
  if (lines.length > 3) {
    // Truncate to 3 lines
    textarea.value = lines.slice(0, 3).join('\n');
    showWarning('Text limited to 3 lines');
  }
}

/**
 * Handle color preset change
 */
function handleColorPresetChange(e) {
  const customColorInput = document.getElementById('custom-color');
  
  if (e.target.value === 'custom') {
    customColorInput.style.display = 'inline-block';
  } else {
    customColorInput.style.display = 'none';
  }
}

/**
 * Handle generate button click
 */
async function handleGenerate() {
  await generatePlate();
}

/**
 * Handle regenerate seed button
 */
function handleRegenerateSeed() {
  const newSeed = generateSeed();
  document.getElementById('seed-input').value = newSeed;
  generatePlate();
}

/**
 * Handle download button
 */
function handleDownload() {
  const canvas = document.getElementById('plate-canvas');
  const text = document.getElementById('text-input').value.replace(/\n/g, '-');
  const seed = document.getElementById('seed-input').value;
  const filename = `ishihara-${text}-${seed}.png`;
  
  exportAsPNG(canvas, filename);
}

/**
 * Handle share button
 */
async function handleShare() {
  updateURL();
  const url = window.location.href;
  
  try {
    await navigator.clipboard.writeText(url);
    showWarning('Share link copied to clipboard! 🎉', 2000);
  } catch (err) {
    // Fallback: show URL in alert
    prompt('Copy this link to share:', url);
  }
}

/**
 * Main plate generation function
 */
async function generatePlate() {
  try {
    // 1. Get user inputs
    let text = document.getElementById('text-input').value.trim();
    
    if (!text) {
      showWarning('Please enter some text');
      return;
    }
    
    // Validate and clean text
    const lines = text.split('\n').filter(line => line.trim().length > 0);
    if (lines.length > 3) {
      text = lines.slice(0, 3).join('\n');
      showWarning('Text limited to 3 lines');
    }
    
    // Alphanumeric only
    text = text.replace(/[^a-zA-Z0-9\n\s]/g, '');
    
    if (!text.trim()) {
      showWarning('Please enter alphanumeric characters');
      return;
    }
    
    const cvdType = document.querySelector('input[name="cvd-type"]:checked').value;
    const colorPreset = document.getElementById('color-preset').value;
    const customColor = document.getElementById('custom-color').value;
    let seed = document.getElementById('seed-input').value;
    
    // Generate seed if empty
    if (!seed) {
      seed = generateSeed();
      document.getElementById('seed-input').value = seed;
    }
    
    // 2. Show loading
    showLoading(true);
    hideWarning();
    
    // Small delay to let UI update
    await new Promise(resolve => setTimeout(resolve, 50));
    
    // 3. Create text path for hit-testing
    const fontSize = calculateFontSize(text);
    currentHitTestCtx = createTextPath(text, fontSize);
    
    // 4. Initialize seeded random
    seedRandom(seed);
    
    // 5. Get density setting
    const density = parseInt(document.getElementById('density-slider').value);
    
    // Adjust circle size based on density for better readability
    const sizeConfig = {
      1: { min: 8, max: 35 },
      2: { min: 5, max: 25 },
      3: { min: 3, max: 18 },
      4: { min: 2, max: 12 },
      5: { min: 1, max: 8 }
    };
    const sizes = sizeConfig[density] || sizeConfig[3];
    
    // 6. Pack circles with density setting
    const packer = new CirclePacker(800, 800, sizes.min, sizes.max);
    currentCircles = packer.packCircles(15000, density);
    
    console.log('Circle packing stats:', packer.getStats());
    
    // 7. Generate or get color set
    if (colorPreset === 'custom') {
      let baseColorXY = hexToXY(customColor);
      
      // Validate color
      if (!isValidCIEColor(baseColorXY)) {
        baseColorXY = adjustToNearestValidColor(baseColorXY);
        showWarning('Color adjusted to valid range for CVD simulation', 3000);
      }
      
      currentColorSet = generateColorSet(baseColorXY, cvdType);
    } else {
      const preset = PRESET_COLOR_SETS[colorPreset];
      currentColorSet = generateColorSet(preset.baseColor, cvdType);
    }
    
    // 8. Render
    const canvas = document.getElementById('plate-canvas');
    const ctx = canvas.getContext('2d');
    
    await renderPlateProgressive(ctx, currentCircles, currentHitTestCtx, currentColorSet, 
      (progress) => {
        // Optional: update loading text with progress
        // document.getElementById('loading').textContent = `Generating... ${Math.floor(progress)}%`;
      }
    );
    
    // 9. Update URL for sharing
    updateURL();
    
    // 10. Hide loading
    showLoading(false);
    
  } catch (error) {
    console.error('Error generating plate:', error);
    showWarning('Error generating plate. Please try again.');
    showLoading(false);
  }
}

/**
 * Show/hide loading indicator
 */
function showLoading(show) {
  const loading = document.getElementById('loading');
  loading.style.display = show ? 'block' : 'none';
}

/**
 * Show warning message
 */
function showWarning(message, duration = 3000) {
  const warning = document.getElementById('warning');
  warning.textContent = message;
  warning.style.display = 'block';
  
  setTimeout(() => {
    hideWarning();
  }, duration);
}

/**
 * Hide warning message
 */
function hideWarning() {
  const warning = document.getElementById('warning');
  warning.style.display = 'none';
}

/**
 * Update URL with current parameters
 */
function updateURL() {
  const params = new URLSearchParams({
    text: document.getElementById('text-input').value,
    cvd: document.querySelector('input[name="cvd-type"]:checked').value,
    preset: document.getElementById('color-preset').value,
    seed: document.getElementById('seed-input').value
  });
  
  // Add custom color if selected
  if (document.getElementById('color-preset').value === 'custom') {
    params.set('color', document.getElementById('custom-color').value);
  }
  
  window.history.replaceState({}, '', `?${params}`);
}

/**
 * Load parameters from URL
 */
function loadFromURL() {
  const params = new URLSearchParams(window.location.search);
  
  if (params.has('text')) {
    // Load from URL
    document.getElementById('text-input').value = params.get('text');
    
    const cvdRadio = document.querySelector(`input[value="${params.get('cvd')}"]`);
    if (cvdRadio) {
      cvdRadio.checked = true;
    }
    
    const preset = params.get('preset');
    document.getElementById('color-preset').value = preset;
    
    if (preset === 'custom' && params.has('color')) {
      document.getElementById('custom-color').value = params.get('color');
      document.getElementById('custom-color').style.display = 'inline-block';
    }
    
    document.getElementById('seed-input').value = params.get('seed');
    
    // Generate plate
    generatePlate();
  } else {
    // Generate default plate
    document.getElementById('seed-input').value = generateSeed();
    generatePlate();
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
