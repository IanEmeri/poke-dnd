import { createCanvas } from 'canvas';
import fs from 'fs';
const fs = require('fs');
const { createCanvas } = require('canvas');

// Create a simple PokéD&D icon
function createIcon(size) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  
  // Background gradient
  const gradient = ctx.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, '#E53935'); // Pokemon red
  gradient.addColorStop(1, '#8E24AA'); // D&D purple
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  
  // Center circle
  ctx.beginPath();
  ctx.arc(size/2, size/2, size*0.35, 0, Math.PI*2);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fill();
  
  // Pokéball shape
  ctx.beginPath();
  ctx.arc(size/2, size/2, size*0.25, 0, Math.PI*2);
  ctx.fillStyle = '#fff';
  ctx.fill();
  
  // Red top half
  ctx.beginPath();
  ctx.arc(size/2, size/2, size*0.25, Math.PI, 0, true);
  ctx.lineTo(size/2, size/2);
  ctx.fillStyle = '#E53935';
  ctx.fill();
  
  // Black line
  ctx.beginPath();
  ctx.moveTo(size*0.25, size/2);
  ctx.lineTo(size*0.75, size/2);
  ctx.strokeStyle = '#333';
  ctx.lineWidth = size * 0.02;
  ctx.stroke();
  
  // Center button
  ctx.beginPath();
  ctx.arc(size/2, size/2, size*0.06, 0, Math.PI*2);
  ctx.fillStyle = '#333';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(size/2, size/2, size*0.03, 0, Math.PI*2);
  ctx.fillStyle = '#fff';
  ctx.fill();
  
  // D&D "d20" text
  ctx.font = `bold ${size*0.12}px Arial`;
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText('d20', size/2, size*0.68);
  
  return canvas.toBuffer('image/png');
}

const pwa192 = createIcon(192);
fs.writeFileSync('pwa-192.png', pwa192);
console.log('Created pwa-192.png');

const pwa512 = createIcon(512);
fs.writeFileSync('pwa-512.png', pwa512);
console.log('Created pwa-512.png');
