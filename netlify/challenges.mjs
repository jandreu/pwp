import { randomInt } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { make } from 'pureimage';
import { PNG } from 'pngjs';

const pick = items => items[randomInt(items.length)];
const colours = ['#155389', '#09665b', '#8e3f17', '#79366a'];

function polygon(sides, inner = 1) {
  return Array.from({ length: sides }, (_, i) => {
    const angle = 2 * Math.PI * i / sides;
    const radius = i % 2 ? inner : 1;
    return [radius * Math.sin(angle), -radius * Math.cos(angle)];
  });
}

const shapes = [
  polygon(3), polygon(4), polygon(48), polygon(10, 0.47),
  [[-0.3,-1],[0.3,-1],[0.3,-0.3],[1,-0.3],[1,0.3],[0.3,0.3],
    [0.3,1],[-0.3,1],[-0.3,0.3],[-1,0.3],[-1,-0.3],[-0.3,-0.3]],
  [[0,-1],[1,0],[0.4,0],[0.4,0.9],[-0.4,0.9],[-0.4,0],[-1,0]],
];

function render(shape) {
  const image = make(96, 96);
  const ctx = image.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 96, 96);
  ctx.translate(randomInt(45, 52), randomInt(45, 52));
  ctx.rotate(randomInt(360) * Math.PI / 180);
  const radius = randomInt(29, 39);
  ctx.fillStyle = pick(colours);
  ctx.beginPath();
  for (const [i, [x, y]] of shape.entries()) {
    if (i === 0) ctx.moveTo(x * radius, y * radius);
    else ctx.lineTo(x * radius, y * radius);
  }
  ctx.closePath();
  ctx.fill();
  return `data:image/png;base64,${PNG.sync.write(image).toString('base64')}`;
}

export function visualChallenge() {
  const sample = pick(shapes);
  const others = shapes.filter(shape => shape !== sample);
  const matches = new Set();
  const count = randomInt(3, 6);
  while (matches.size < count) matches.add(randomInt(16));
  const tiles = Array.from({ length: 16 }, (_, i) => render(matches.has(i) ? sample : pick(others)));
  const answer = [...matches].sort((a, b) => a - b).join(',');
  return { answer, media: { sample: render(sample), tiles } };
}

export function audioChallenge() {
  // The WAV contains ten one-second eSpeak NG recordings, zero through nine.
  const source = readFileSync('netlify/digits.wav');
  const header = source.subarray(0, 44);
  const bytesPerSecond = header.readUInt32LE(28);
  const digits = Array.from({ length: 6 }, () => randomInt(10));
  const clips = digits.map(digit => {
    const start = 44 + digit * bytesPerSecond;
    return source.subarray(start, start + bytesPerSecond);
  });
  const wav = Buffer.concat([header, ...clips]);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.writeUInt32LE(wav.length - 44, 40);
  return { answer: digits.join(''), media: { audio: `data:audio/wav;base64,${wav.toString('base64')}` } };
}
