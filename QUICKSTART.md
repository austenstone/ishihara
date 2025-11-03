# 🚀 Quick Start Guide

## Running the Application

### Option 1: Python (Recommended)
```bash
cd ishihara
python -m http.server 8000
```
Then open: http://localhost:8000

### Option 2: Node.js
```bash
npx serve
```

### Option 3: PHP
```bash
php -S localhost:8000
```

### Option 4: Direct File (Limited)
Simply open `index.html` in your browser
⚠️ Some features may not work due to CORS restrictions

---

## Creating Your First Plate

1. **Enter Text** (default is "42")
   - Type any letters or numbers
   - Press Enter for multi-line (max 3 lines)

2. **Select CVD Type** (default is Deuteranopia)
   - Protanopia (Red-blind)
   - Deuteranopia (Green-blind)
   - Normal Vision

3. **Choose Colors** (default is Classic Red/Green)
   - Classic Red/Green
   - Blue/Yellow
   - Orange/Cyan
   - Custom Color... (opens color picker)

4. **Click "Generate Plate"**
   - Plate appears in ~2 seconds
   - See circle count in browser console

---

## Tips & Tricks

### Best Results
- **Short text** (1-3 characters) looks best
- **Bold letters/numbers** work better than thin ones
- **Deuteranopia + Classic Red/Green** = most contrast

### Reproducible Plates
- Copy the **seed** value to recreate exact same plate
- Share the **URL** - it contains all parameters

### Custom Colors
- Select "Custom Color..." preset
- Click the color picker that appears
- Choose any color - confusion lines are calculated automatically

### Multi-line Text
```
Enter text like:
HI
MOM
```
Press Enter between lines

---

## Keyboard Shortcuts

- `Enter` in text field → New line (if < 3 lines)
- `Tab` → Navigate between controls

---

## Browser Console

Open DevTools (F12) to see:
- Circle packing statistics
- Generation performance
- Any warnings

Example output:
```
Circle packing stats: {count: 413, coverage: 74.95%, avgRadius: 16.16}
```

---

## Troubleshooting

### Plate doesn't appear
- Check browser console for errors
- Ensure browser supports Canvas 2D API
- Try Chrome/Edge 90+ or Firefox 88+

### Colors look wrong
- Ensure display is set to sRGB color space
- Check monitor calibration
- Different displays show colors differently

### Text not visible
- Try shorter text
- Use numbers instead of letters
- Regenerate with different seed

### Mobile issues
- Rotate to portrait mode
- Ensure JavaScript is enabled
- Try Chrome or Safari mobile

---

## Examples to Try

### Classic Ishihara
```
Text: 42
CVD: Deuteranopia
Preset: Classic Red/Green
```

### Hidden Message
```
Text: HI
      MOM
CVD: Protanopia
Preset: Orange/Cyan
```

### Custom Creation
```
Text: TEST
CVD: Deuteranopia
Preset: Custom (#FF00FF)
```

---

## Next Steps

1. ✅ Generate your first plate
2. ✅ Try different CVD types
3. ✅ Experiment with multi-line text
4. ✅ Download as PNG
5. ✅ Share with friends!

---

**Need help?** Check README.md for full documentation
