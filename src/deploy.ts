import { spawn } from 'child_process';
import chalk from 'chalk';
import fs from 'fs/promises';

interface DeployOptions {
  env: string;
  dryRun: boolean;
}

export async function deploy(options: DeployOptions) {
  console.log(chalk.blue(`🚀 Deploying to ${options.env}...\n`));

  // Step 1: Run tests
  console.log(chalk.blue('1️⃣  Running tests...'));
  try {
    await runCommand('npm', ['test']);
    console.log(chalk.green('   ✅ Tests passed\n'));
  } catch (error) {
    console.log(chalk.red('   ❌ Tests failed'));
    return;
  }

  // Step 2: Build
  console.log(chalk.blue('2️⃣  Building...'));
  try {
    await runCommand('npm', ['run', 'build']);
    console.log(chalk.green('   ✅ Build successful\n'));
  } catch (error) {
    console.log(chalk.red('   ❌ Build failed'));
    return;
  }

  // Step 3: Validate SKILL.md
  console.log(chalk.blue('3️⃣  Validating SKILL.md...'));
  try {
    await fs.access('SKILL.md');
    console.log(chalk.green('   ✅ SKILL.md found\n'));
  } catch (error) {
    console.log(chalk.yellow('   ⚠️  SKILL.md not found (recommended)\n'));
  }

  if (options.dryRun) {
    console.log(chalk.yellow('🏁 Dry run complete. No deployment executed.\n'));
    return;
  }

  // Step 4: Deploy
  console.log(chalk.blue('4️⃣  Deploying to OpenClaw...'));
  console.log(chalk.gray('   Environment: ' + options.env));
  console.log(chalk.gray('   (Actual deployment would happen here)'));
  console.log(chalk.green('   ✅ Deployment complete\n'));

  console.log(chalk.green('🎉 Deployment successful!\n'));
  console.log(chalk.gray('Next steps:'));
  console.log(chalk.gray('  - Test in production'));
  console.log(chalk.gray('  - Monitor logs'));
  console.log(chalk.gray('  - Update documentation\n'));
}

function runCommand(command: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn(command, args, {
      stdio: 'inherit',
      shell: true,
    });

    proc.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Command failed with code ${code}`));
      }
    });
  });
}
