#!/usr/bin/env node

const inquirer = require('inquirer');
const chalk = require('chalk');
const fs = require('fs');
const path = require('path');

const TEMPLATES_DIR = path.join(__dirname, '..', 'templates');

async function main() {
  console.log(chalk.green('\n🌱 Expo + Supabase Email Confirmation Setup\n'));
  console.log(chalk.dim('This will add email confirmation with a success screen to your Expo app.'));
  console.log(chalk.dim('Uses direct fetch calls to Supabase Auth API for maximum reliability.\n'));

  // Check if we're in an Expo project
  const packageJsonPath = path.join(process.cwd(), 'package.json');
  if (!fs.existsSync(packageJsonPath)) {
    console.log(chalk.red('Error: No package.json found. Run this from your Expo project root.'));
    process.exit(1);
  }

  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
  const hasExpo = packageJson.dependencies?.expo || packageJson.devDependencies?.expo;
  const hasSupabase = packageJson.dependencies?.['@supabase/supabase-js'];

  if (!hasExpo) {
    console.log(chalk.yellow('Warning: expo not found in dependencies. This package is designed for Expo apps.'));
  }
  if (!hasSupabase) {
    console.log(chalk.yellow('Note: @supabase/supabase-js not found. The generated code uses fetch directly,'));
    console.log(chalk.yellow('      but you may want it for other auth operations.\n'));
  }

  // Gather configuration
  const answers = await inquirer.prompt([
    {
      type: 'input',
      name: 'scheme',
      message: 'What is your app scheme (from app.json)?',
      default: 'myapp',
      validate: (input) => input.length > 0 || 'Scheme is required',
    },
    {
      type: 'input',
      name: 'successTitle',
      message: 'Success screen title:',
      default: 'Email Verified!',
    },
    {
      type: 'input',
      name: 'successMessage',
      message: 'Success screen message:',
      default: "Your email has been confirmed.\\nRedirecting...",
    },
    {
      type: 'input',
      name: 'verifyingText',
      message: 'Loading text while verifying:',
      default: 'Verifying your email...',
    },
    {
      type: 'input',
      name: 'displayDuration',
      message: 'Success screen display duration (ms):',
      default: '2500',
      validate: (input) => !isNaN(parseInt(input)) || 'Must be a number',
    },
    {
      type: 'input',
      name: 'primaryColor',
      message: 'Primary color (hex):',
      default: '#2D5A27',
    },
    {
      type: 'input',
      name: 'backgroundColor',
      message: 'Background color (hex):',
      default: '#FDFBF7',
    },
    {
      type: 'confirm',
      name: 'useTypeScript',
      message: 'Use TypeScript?',
      default: true,
    },
    {
      type: 'input',
      name: 'utilsPath',
      message: 'Path for utils (relative to project root):',
      default: 'src/utils',
    },
    {
      type: 'input',
      name: 'authScreenPath',
      message: 'Path for auth confirm screen (relative to project root):',
      default: 'app/auth',
    },
  ]);

  const ext = answers.useTypeScript ? 'ts' : 'js';
  const extx = answers.useTypeScript ? 'tsx' : 'jsx';

  // Create directories
  const utilsDir = path.join(process.cwd(), answers.utilsPath);
  const authDir = path.join(process.cwd(), answers.authScreenPath);

  if (!fs.existsSync(utilsDir)) {
    fs.mkdirSync(utilsDir, { recursive: true });
    console.log(chalk.dim(`Created directory: ${answers.utilsPath}`));
  }

  if (!fs.existsSync(authDir)) {
    fs.mkdirSync(authDir, { recursive: true });
    console.log(chalk.dim(`Created directory: ${answers.authScreenPath}`));
  }

  // Read and process templates
  const pendingAuthUrlTemplate = fs.readFileSync(
    path.join(TEMPLATES_DIR, 'pendingAuthUrl.ts.template'),
    'utf8'
  );

  const confirmTemplate = fs.readFileSync(
    path.join(TEMPLATES_DIR, 'confirm.tsx.template'),
    'utf8'
  );

  // Replace placeholders
  const pendingAuthUrlContent = pendingAuthUrlTemplate;

  const confirmContent = confirmTemplate
    .replace(/\{\{SCHEME\}\}/g, answers.scheme)
    .replace(/\{\{SUCCESS_TITLE\}\}/g, answers.successTitle)
    .replace(/\{\{SUCCESS_MESSAGE\}\}/g, answers.successMessage)
    .replace(/\{\{VERIFYING_TEXT\}\}/g, answers.verifyingText)
    .replace(/\{\{DISPLAY_DURATION\}\}/g, answers.displayDuration)
    .replace(/\{\{PRIMARY_COLOR\}\}/g, answers.primaryColor)
    .replace(/\{\{BACKGROUND_COLOR\}\}/g, answers.backgroundColor)
    .replace(/\{\{UTILS_PATH\}\}/g, answers.utilsPath.replace(/^src\//, '@/'));

  // Write files
  const pendingAuthUrlPath = path.join(utilsDir, `pendingAuthUrl.${ext}`);
  const confirmPath = path.join(authDir, `confirm.${extx}`);

  fs.writeFileSync(pendingAuthUrlPath, pendingAuthUrlContent);
  console.log(chalk.green(`✓ Created ${answers.utilsPath}/pendingAuthUrl.${ext}`));

  fs.writeFileSync(confirmPath, confirmContent);
  console.log(chalk.green(`✓ Created ${answers.authScreenPath}/confirm.${extx}`));

  // Print next steps
  console.log(chalk.green('\n✅ Files created!\n'));

  console.log(chalk.cyan('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'));
  console.log(chalk.cyan.bold(' IMPORTANT: Complete these manual steps'));
  console.log(chalk.cyan('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'));

  console.log(chalk.white.bold('1. Implement auth store integration in confirm.tsx:'));
  console.log(chalk.dim(`
   The generated file has placeholder functions you need to implement:

   • getCurrentSession() - Check if session already exists
   • setSession(accessToken, refreshToken) - Store tokens in your auth system
   • isAuthStoreReady(userId) - Check if auth store has user loaded

   See README for examples with Supabase client + Zustand.
`));

  console.log(chalk.white.bold('2. Update your app/_layout.tsx to handle the deep link:'));
  console.log(chalk.dim(`
   import { setPendingAuthUrl } from '${answers.utilsPath.replace(/^src\//, '@/')}/pendingAuthUrl';

   // In your deep link handler:
   if (url.includes('auth/confirm')) {
     setPendingAuthUrl(url);
     return; // Let confirm screen handle it
   }
`));

  console.log(chalk.white.bold('3. Add early return in useSessionRedirect to let confirm screen handle navigation:'));
  console.log(chalk.dim(`
   const onConfirmScreen = segments[0] === 'auth' && segments[1] === 'confirm';
   if (onConfirmScreen) {
     return; // Let confirm screen show success message first
   }
`));

  console.log(chalk.white.bold('4. Add the route to your Stack navigator in _layout.tsx:'));
  console.log(chalk.dim(`
   <Stack.Screen name="auth/confirm" options={{ animation: 'none' }} />
`));

  console.log(chalk.white.bold('5. Configure Supabase redirect URL:'));
  console.log(chalk.dim(`
   Supabase Dashboard → Authentication → URL Configuration
   Add redirect URL: ${answers.scheme}://auth/confirm
`));

  console.log(chalk.white.bold('6. Set environment variables:'));
  console.log(chalk.dim(`
   EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
`));

  console.log(chalk.cyan('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'));

  console.log(chalk.white('Auth flows supported:'));
  console.log(chalk.dim('  • PKCE (code parameter) - Recommended'));
  console.log(chalk.dim('  • Implicit (access_token in URL fragment)'));
  console.log(chalk.dim('  • OTP/Token Hash (token_hash parameter)\n'));

  console.log(chalk.white('For full documentation, see:'));
  console.log(chalk.blue('  https://github.com/your-repo/expo-supabase-email-confirm#readme\n'));
}

main().catch((err) => {
  console.error(chalk.red('Error:'), err.message);
  process.exit(1);
});
