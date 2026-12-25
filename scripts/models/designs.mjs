import { ife } from './ife.mjs';
import { hats } from './headwear.mjs';
import { tailoring } from './tailoring.mjs';
import { summer } from './summer.mjs';
import { swimwear } from './swimwear.mjs';

// Finish each design before beginning the next one. save() combines its
// panels by material, writes a single portable GLB and clears the parts.
await hats();
await tailoring();
await summer();
await swimwear();
await ife();
