import { writeFileSync, existsSync } from 'node:fs';

const json = process.env.AMPLIFY_OUTPUTS;
if (json) {
  JSON.parse(json); // fail early if it's not valid JSON
  writeFileSync('amplify_outputs.json', json);
  console.log('amplify_outputs.json written from env');
} else if (!existsSync('amplify_outputs.json')) {
  console.error('AMPLIFY_OUTPUTS is not set and amplify_outputs.json is missing');
  process.exit(1);
}
