// Unsplash-licensed drone photos (free to use), loaded straight from images.unsplash.com.
const u = (id: string, w = 1600) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;

export const PHOTO = {
  hero: u("1520870121499-7dddb6ccbcde", 2400),
  dashboard: u("1473968512647-3e447244af8f", 2000),
  docs: u("1532989029401-439615f3d4b4", 2000),
  upload: u("1527977966376-1c8408f9f108", 1200),
  classify: u("1611878583599-5a1ba474063b", 1200),
};

export const GALLERY = [
  { src: u("1456615913800-c33540eac399"), caption: "GPS and the magnetometer set heading and position. A fault in either shifts the flight path without showing up on camera." },
  { src: u("1507582020474-9a35b7d455d9"), caption: "The barometer holds altitude. Over water and in wind, a small bias quickly turns into climbs and drops nobody asked for." },
  { src: u("1541943201372-99066ec6a5c5"), caption: "The gyroscope and accelerometer update hundreds of times a second. Faults here show up as vibration and wrong tilt." },
  { src: u("1690395782424-81ae275080aa"), caption: "One PX4 log records all of it. That log is where the model reads which sensor went off." },
];
