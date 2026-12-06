import { DataTexture, EquirectangularReflectionMapping, LinearFilter, SRGBColorSpace } from "three";

const clouds = [
  [.09, .10, .043, .059], [.12, .14, .036, .058], [.16, .095, .052, .049],
  [.42, .10, .047, .044], [.47, .14, .036, .071], [.51, .102, .052, .060],
  [.72, .27, .042, .052], [.76, .32, .038, .070], [.81, .26, .054, .051],
] as const;

export function makeDaylightSky() {
  const width = 512;
  const height = 256;
  const pixels = new Uint8Array(width * height * 4);
  const horizon = [222, 232, 231];
  const zenith = [106, 177, 222];
  const ground = [188, 169, 142];
  const cloud = [254, 250, 236];
  for (let row = 0; row < height; row++) {
    const elevation = Math.sin(Math.PI * (row / (height - 1) - .5));
    const amount = Math.pow(Math.abs(elevation), elevation < 0 ? .29 : .64);
    const tint = elevation < 0 ? ground : zenith;
    for (let col = 0; col < width; col++) {
      const longitude = col / width;
      let veil = 0;
      if (elevation > 0) {
        const ripple = .006 * Math.sin(longitude * 43 * Math.PI) + .008 * Math.cos(longitude * 31 * Math.PI);
        for (const [x, y, rx, ry] of clouds) {
          const delta = Math.abs(longitude - x);
          const shape = (Math.min(delta, 1 - delta) / rx) ** 2 + ((elevation + ripple - y) / ry) ** 2;
          veil += Math.max(0, 1 - shape) ** 1.35 * .37;
        }
      }
      const index = (row * width + col) * 4;
      for (let channel = 0; channel < 3; channel++) {
        const clear = horizon[channel] + (tint[channel] - horizon[channel]) * amount;
        pixels[index + channel] = Math.round(clear + (cloud[channel] - clear) * Math.min(.66, veil));
      }
      pixels[index + 3] = 255;
    }
  }
  const sky = new DataTexture(pixels, width, height);
  sky.mapping = EquirectangularReflectionMapping;
  sky.colorSpace = SRGBColorSpace;
  sky.magFilter = sky.minFilter = LinearFilter;
  sky.needsUpdate = true;
  return sky;
}
