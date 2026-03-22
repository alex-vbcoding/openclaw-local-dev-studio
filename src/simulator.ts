import fetch from 'node-fetch';
import chalk from 'chalk';

interface SimulateOptions {
  user: string;
  channel: string;
}

export async function simulateMessage(message: string, options: SimulateOptions) {
  const input = {
    message,
    user: options.user,
    channel: options.channel,
    timestamp: Date.now(),
  };

  console.log(chalk.blue('📨 Simulating message:'));
  console.log(chalk.gray(JSON.stringify(input, null, 2)));
  console.log('');

  try {
    const response = await fetch('http://localhost:3000/api/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input }),
    });

    const result = await response.json();

    if (result.success) {
      console.log(chalk.green('✅ Execution successful'));
      console.log(chalk.gray('Result:'));
      console.log(JSON.stringify(result.result, null, 2));
    } else {
      console.log(chalk.red('❌ Execution failed'));
      console.log(chalk.red(result.error));
    }
  } catch (error: any) {
    console.log(chalk.red('❌ Connection failed'));
    console.log(chalk.red('Make sure dev server is running: openclaw-dev start'));
    console.log(chalk.gray(error.message));
  }
}
