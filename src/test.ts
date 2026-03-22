import { spawn } from 'child_process';
import chalk from 'chalk';

interface TestOptions {
  watch: boolean;
  coverage: boolean;
}

export async function runTests(pattern: string | undefined, options: TestOptions) {
  const args = ['jest'];

  if (pattern) {
    args.push(pattern);
  }

  if (options.watch) {
    args.push('--watch');
  }

  if (options.coverage) {
    args.push('--coverage');
  }

  return new Promise((resolve, reject) => {
    const jest = spawn('npx', args, {
      stdio: 'inherit',
      shell: true,
    });

    jest.on('close', (code) => {
      if (code === 0) {
        console.log(chalk.green('\n✅ All tests passed'));
        resolve(true);
      } else {
        console.log(chalk.red('\n❌ Tests failed'));
        reject(new Error('Tests failed'));
      }
    });
  });
}
