// Circle Packing Algorithm - Monte Carlo Approach

class CirclePacker {
  constructor(width, height, minRadius, maxRadius) {
    this.width = width;
    this.height = height;
    this.minRadius = minRadius;
    this.maxRadius = maxRadius;
    this.circles = [];
  }
  
  /**
   * Pack circles using Monte Carlo method
   * @param {number} maxAttempts - Maximum number of placement attempts
   * @param {number} density - Density level (1=low, 2=medium, 3=high)
   * @returns {Array} Array of circles with x, y, radius properties
   */
  packCircles(maxAttempts = 15000, density = 3) {
    // Adjust parameters based on density
    const densityConfig = {
      1: { attempts: 10000, failThreshold: 200, reduction: 0.85, sizeVariation: 0.8 },
      2: { attempts: 20000, failThreshold: 180, reduction: 0.87, sizeVariation: 0.75 },
      3: { attempts: 35000, failThreshold: 150, reduction: 0.89, sizeVariation: 0.7 },
      4: { attempts: 60000, failThreshold: 120, reduction: 0.92, sizeVariation: 0.6 },
      5: { attempts: 100000, failThreshold: 80, reduction: 0.94, sizeVariation: 0.5 }
    };
    
    const config = densityConfig[density] || densityConfig[3];
    maxAttempts = config.attempts;
    
    let currentRadius = this.maxRadius;
    let consecutiveFails = 0;
    
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      // More varied size distribution for realistic look
      const sizeMultiplier = Math.pow(Math.random(), 1.5) * config.sizeVariation + (1 - config.sizeVariation);
      
      const candidate = {
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        radius: currentRadius * sizeMultiplier
      };
      
      // Check if this position is valid
      if (!this.overlapsAny(candidate)) {
        this.circles.push(candidate);
        consecutiveFails = 0;
      } else {
        consecutiveFails++;
        
        // After many failures, reduce radius
        if (consecutiveFails >= config.failThreshold) {
          currentRadius *= config.reduction;
          consecutiveFails = 0;
          
          // Stop if radius is too small
          if (currentRadius < this.minRadius) {
            break;
          }
        }
      }
    }
    
    return this.circles;
  }
  
  /**
   * Check if a candidate circle overlaps with any existing circles
   * @param {Object} candidate - Circle with x, y, radius
   * @returns {boolean} True if overlaps
   */
  overlapsAny(candidate) {
    for (const circle of this.circles) {
      const dx = candidate.x - circle.x;
      const dy = candidate.y - circle.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      // Overlap if distance is less than sum of radii
      if (distance < candidate.radius + circle.radius) {
        return true;
      }
    }
    return false;
  }
  
  /**
   * Reset packer to initial state
   */
  reset() {
    this.circles = [];
  }
  
  /**
   * Get statistics about the packing
   */
  getStats() {
    const totalArea = this.width * this.height;
    const circleArea = this.circles.reduce((sum, c) => sum + Math.PI * c.radius * c.radius, 0);
    const coverage = (circleArea / totalArea) * 100;
    
    return {
      count: this.circles.length,
      coverage: coverage.toFixed(2) + '%',
      avgRadius: (this.circles.reduce((sum, c) => sum + c.radius, 0) / this.circles.length).toFixed(2)
    };
  }
}

/**
 * Seeded random number generator for reproducible results
 */
class SeededRandom {
  constructor(seed) {
    this.seed = seed;
  }
  
  /**
   * Generate next random number (0-1)
   */
  next() {
    const x = Math.sin(this.seed++) * 10000;
    return x - Math.floor(x);
  }
}

/**
 * Initialize seeded random from string
 */
function seedRandom(seedString) {
  let hash = 0;
  for (let i = 0; i < seedString.length; i++) {
    hash = ((hash << 5) - hash) + seedString.charCodeAt(i);
    hash = hash & hash; // Convert to 32-bit integer
  }
  
  const seededRandom = new SeededRandom(Math.abs(hash));
  
  // Override Math.random
  Math.random = () => seededRandom.next();
}

/**
 * Generate a random seed string
 */
function generateSeed() {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let seed = '';
  
  // Use actual Math.random for seed generation
  const originalRandom = Math.random;
  for (let i = 0; i < 8; i++) {
    seed += chars[Math.floor(originalRandom() * chars.length)];
  }
  
  return seed;
}
