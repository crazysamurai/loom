const { engines } = require("../package.json");

const requiredRange = engines?.node;
const match = requiredRange?.match(
  /^\^(\d+)\.(\d+)\.(\d+) \|\| >=(\d+)\.(\d+)\.(\d+)$/,
);

if (!match) {
  throw new Error(`Unsupported Node.js version range: ${requiredRange}`);
}

const version = process.versions.node.split(".").map(Number);
const [, major, minor, patch, fallbackMajor, fallbackMinor, fallbackPatch] = match.map(
  Number,
);
const meetsMinimum = (candidate, minimum) =>
  candidate[0] > minimum[0] ||
  (candidate[0] === minimum[0] &&
    (candidate[1] > minimum[1] ||
      (candidate[1] === minimum[1] && candidate[2] >= minimum[2])));

if (
  !(
    (version[0] === major && meetsMinimum(version, [major, minor, patch])) ||
    meetsMinimum(version, [fallbackMajor, fallbackMinor, fallbackPatch])
  )
) {
  console.error(`Node.js ${requiredRange} is required; found ${process.version}.`);
  process.exit(1);
}
