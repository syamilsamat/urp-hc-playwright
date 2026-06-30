import * as fs from 'fs';
import * as path from 'path';

export default async function globalSetup(): Promise<void> {
  const allureDir = path.join(__dirname, 'allure-results');
  if (fs.existsSync(allureDir)) {
    fs.rmSync(allureDir, { recursive: true, force: true });
    console.log('[setup] allure-results cleared.');
  }
}
