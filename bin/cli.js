#!/usr/bin/env node

const { Command } = require('commander');
const chalk = require('chalk');
const { startDevServer } = require('../dist/server');
const { initSkill } = require('../dist/init');
const { runTests } = require('../dist/test');
const { simulateMessage } = require('../dist/simulator');
const { deploy } = require('../dist/deploy');
const pkg = require('../package.json');

const program = new Command();

program
  .name('openclaw-dev')
  .description('OpenClaw Local Development Studio')
  .version(pkg.version);

// Init command
program
  .command('init <name>')
  .description('Create a new skill project')
  .option('-t, --template <type>', 'Template type (basic, advanced)', 'basic')
  .action(async (name, options) => {
    console.log(chalk.blue('🚀 Creating new skill project...'));
    await initSkill(name, options);
    console.log(chalk.green(`✅ Skill "${name}" created successfully!`));
    console.log(chalk.gray(`\nNext steps:`));
    console.log(chalk.gray(`  cd ${name}`));
    console.log(chalk.gray(`  openclaw-dev start\n`));
  });

// Start command
program
  .command('start')
  .description('Start local development server')
  .option('-p, --port <number>', 'Server port', '3000')
  .option('--no-hot-reload', 'Disable hot reload')
  .option('--no-mock-tools', 'Disable mock tools')
  .option('-d, --debug', 'Enable debug logging')
  .action(async (options) => {
    console.log(chalk.blue('🛠️  Starting OpenClaw Local Dev Studio...\n'));
    await startDevServer(options);
  });

// Test command
program
  .command('test [pattern]')
  .description('Run skill tests')
  .option('-w, --watch', 'Watch mode')
  .option('--coverage', 'Generate coverage report')
  .action(async (pattern, options) => {
    console.log(chalk.blue('🧪 Running tests...\n'));
    await runTests(pattern, options);
  });

// Simulate command
program
  .command('simulate <message>')
  .description('Simulate an incoming message')
  .option('-u, --user <id>', 'User ID', 'test-user')
  .option('-c, --channel <type>', 'Channel type', 'telegram')
  .action(async (message, options) => {
    console.log(chalk.blue('📨 Simulating message...\n'));
    await simulateMessage(message, options);
  });

// Mock command
program
  .command('mock <tool> [response]')
  .description('Configure mock tool response')
  .action((tool, response) => {
    console.log(chalk.blue(`🎭 Configuring mock for ${tool}...\n`));
    // Implementation in runtime
    console.log(chalk.green(`✅ Mock configured`));
  });

// Deploy command
program
  .command('deploy')
  .description('Deploy skill to production')
  .option('-e, --env <environment>', 'Environment', 'production')
  .option('--dry-run', 'Simulate deployment without executing')
  .action(async (options) => {
    console.log(chalk.blue('🚀 Deploying skill...\n'));
    await deploy(options);
  });

// Parse arguments
program.parse(process.argv);

// Show help if no command
if (!process.argv.slice(2).length) {
  program.outputHelp();
}
