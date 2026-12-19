import { readFileSync } from 'node:fs';
import { validateContent } from '../src/content/validate';
import content from '../content/experiences.en.json';

const issues = validateContent(content, true);
if (content.contentVersion.includes('-draft')) issues.push('The content version is still a draft.');
const policy = readFileSync('app/privacy.tsx', 'utf8');
if (/Draft policy|pending review/i.test(policy)) issues.push('In-app privacy policy is a draft.');
const metadata = JSON.parse(readFileSync('docs/release/store-details.json', 'utf8')) as Record<
  string,
  unknown
>;
for (const field of ['operator', 'supportEmail', 'privacyURL', 'supportURL', 'effectiveDate']) {
  const value = metadata[field];
  if (typeof value !== 'string' || !value.trim()) {
    issues.push('Missing ' + field);
  } else if (field.endsWith('URL') && !/^https:\/\/[^\s/]+\.[^\s/]+/.test(value)) {
    issues.push('Expected a public HTTPS address for ' + field);
  } else if (field === 'supportEmail' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)) {
    issues.push('Invalid support email');
  }
}
if (issues.length) {
  console.error(issues.join('\n'));
  process.exitCode = 1;
} else console.log('Automated checks passed. Manual release sign-off still required.');
