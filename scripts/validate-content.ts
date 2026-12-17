import content from '../content/experiences.en.json';
import { validateContent } from '../src/content/validate';

const errors = validateContent(content, process.argv.includes('--release'));
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Bundled content ${content.contentVersion} passed structural validation.`);
}
