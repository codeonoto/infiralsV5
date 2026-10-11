import { writeFile } from 'node:fs/promises';
import { confirmationEmail } from '../workers/notifications/confirmation-email.mjs';

const draft = confirmationEmail('{{{CONFIRM_URL}}}', '{{{UNSUBSCRIBE_URL}}}', '{{{PRODUCT_NAME}}}');
await writeFile('docs/launch/notification-confirmation.html', draft.html + '\n');
await writeFile('docs/launch/notification-confirmation.txt', draft.text + '\n');
const preview = confirmationEmail('https://infirals.in/notifications/confirm?token=preview-only', 'https://infirals.in/notifications/unsubscribe?token=preview-only');
await writeFile('docs/launch/notification-confirmation-preview.html', preview.html + '\n');
console.log('Exported the Resend template, plain text and a preview with inactive sample tokens.');
