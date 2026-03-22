import express from 'express';
import { Server } from 'ws';
import chalk from 'chalk';
import chokidar from 'chokidar';
import path from 'path';
import { OpenClawRuntime } from './runtime';

interface ServerOptions {
  port: number;
  hotReload: boolean;
  mockTools: boolean;
  debug: boolean;
}

export async function startDevServer(options: ServerOptions) {
  const app = express();
  const port = options.port || 3000;

  // Middleware
  app.use(express.json());
  app.use(express.static('public'));

  // Initialize OpenClaw runtime
  const runtime = new OpenClawRuntime({
    mockTools: options.mockTools,
    debug: options.debug,
  });

  // API endpoints
  app.post('/api/execute', async (req, res) => {
    try {
      const { input, skillPath } = req.body;
      const result = await runtime.executeSkill(skillPath || './index.ts', input);
      res.json({ success: true, result });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  app.get('/api/status', (req, res) => {
    res.json({
      status: 'running',
      runtime: 'openclaw-local-dev-studio',
      version: '1.0.0',
      mockTools: options.mockTools,
      hotReload: options.hotReload,
    });
  });

  app.post('/api/mock', (req, res) => {
    const { tool, response } = req.body;
    runtime.setMockResponse(tool, response);
    res.json({ success: true, message: `Mock set for ${tool}` });
  });

  // Start HTTP server
  const server = app.listen(port, () => {
    console.log(chalk.green(`✅ Dev server running on http://localhost:${port}`));
    console.log(chalk.gray(`   Mock tools: ${options.mockTools ? 'enabled' : 'disabled'}`));
    console.log(chalk.gray(`   Hot reload: ${options.hotReload ? 'enabled' : 'disabled'}`));
    console.log(chalk.gray(`   Debug mode: ${options.debug ? 'enabled' : 'disabled'}\n`));
    console.log(chalk.blue('📝 Logs:\n'));
  });

  // WebSocket server for logs
  const wss = new Server({ server });

  wss.on('connection', (ws) => {
    console.log(chalk.gray('🔌 Client connected'));
    ws.send(JSON.stringify({ type: 'connected', message: 'WebSocket connected' }));
  });

  // Hot reload watcher
  if (options.hotReload) {
    const watcher = chokidar.watch('.', {
      ignored: /(^|[\/\\])(node_modules|\.git|dist)/,
      persistent: true,
    });

    watcher.on('change', (filePath) => {
      console.log(chalk.yellow(`🔄 File changed: ${filePath}`));
      
      // Clear require cache
      delete require.cache[require.resolve(path.resolve(filePath))];

      // Notify connected clients
      wss.clients.forEach((client) => {
        if (client.readyState === 1) {
          client.send(JSON.stringify({
            type: 'reload',
            file: filePath,
            timestamp: Date.now(),
          }));
        }
      });

      console.log(chalk.green('✅ Hot reload complete\n'));
    });
  }

  // Log forwarding
  runtime.on('log', (log) => {
    const prefix = log.level === 'error' ? chalk.red('❌') :
                   log.level === 'warn' ? chalk.yellow('⚠️') :
                   chalk.blue('ℹ️');
    
    console.log(`${prefix} ${log.message}`);

    // Send to WebSocket clients
    wss.clients.forEach((client) => {
      if (client.readyState === 1) {
        client.send(JSON.stringify({ type: 'log', ...log }));
      }
    });
  });

  // Graceful shutdown
  process.on('SIGINT', () => {
    console.log(chalk.yellow('\n\n👋 Shutting down dev server...'));
    wss.close();
    server.close(() => {
      console.log(chalk.green('✅ Server closed'));
      process.exit(0);
    });
  });

  return { server, wss, runtime };
}
