# 🛠️ OpenClaw Local Dev Studio

**Complete local development environment for OpenClaw skills** - Test, debug, and iterate without deploying.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node](https://img.shields.io/badge/Node-20%2B-green)
![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)

## 🎯 Why This Exists

Deploying skills to production just to test them is slow and risky. OpenClaw Local Dev Studio lets you:

- **Test skills locally** without deploying
- **Mock OpenClaw APIs** and tool responses
- **Hot reload** on file changes
- **Debug** with breakpoints and logs
- **Simulate** different runtime environments

## 🚀 Quick Start

### Install globally

```bash
npm install -g openclaw-local-dev-studio
```

### Create a new skill

```bash
openclaw-dev init my-skill
cd my-skill
```

### Start dev server

```bash
openclaw-dev start
```

This launches:
- **Local OpenClaw runtime** on `http://localhost:3000`
- **Hot reload** file watcher
- **Mock API server** for tool calls
- **WebSocket** for real-time logs

## 📖 Commands

### `openclaw-dev init <name>`

Create a new skill project with boilerplate:

```bash
openclaw-dev init weather-bot
```

Generates:
```
weather-bot/
├── SKILL.md          # Skill documentation
├── index.ts          # Skill entry point
├── test/             # Test files
├── .env.local        # Local config
└── openclaw.config.js # Dev config
```

### `openclaw-dev start [options]`

Start the local development server:

```bash
openclaw-dev start --port 3000 --hot-reload
```

**Options:**
- `--port <n>` - Server port (default: 3000)
- `--hot-reload` - Enable hot reload (default: true)
- `--mock-tools` - Use mock tool responses (default: true)
- `--debug` - Enable debug logging

### `openclaw-dev test [pattern]`

Run tests for your skill:

```bash
openclaw-dev test                # Run all tests
openclaw-dev test weather        # Run tests matching "weather"
```

### `openclaw-dev simulate <message>`

Simulate an incoming message:

```bash
openclaw-dev simulate "What's the weather today?"
```

### `openclaw-dev mock <tool> [response]`

Configure mock tool responses:

```bash
openclaw-dev mock web_fetch '{"content": "Hello world"}'
```

### `openclaw-dev deploy`

Deploy skill to production OpenClaw:

```bash
openclaw-dev deploy --env production
```

## 🔧 Configuration

### `openclaw.config.js`

```javascript
module.exports = {
  // Skill metadata
  skill: {
    name: 'weather-bot',
    version: '1.0.0',
    description: 'Weather information skill',
  },

  // Development server
  dev: {
    port: 3000,
    hotReload: true,
    mockTools: true,
  },

  // Mock tool responses
  mocks: {
    web_fetch: async ({ url }) => ({
      content: `Mocked content for ${url}`,
    }),
    exec: async ({ command }) => ({
      stdout: `Mocked output for: ${command}`,
      stderr: '',
      exitCode: 0,
    }),
  },

  // Test configuration
  test: {
    timeout: 5000,
    setupFiles: ['./test/setup.ts'],
  },
};
```

## 🎓 Example Skill

```typescript
// index.ts
import { SkillHandler, ToolContext } from 'openclaw-sdk';

export const handler: SkillHandler = async (input, tools) => {
  // Fetch data
  const data = await tools.web_fetch({
    url: 'https://api.weather.com/current',
  });

  // Process
  const summary = processWeather(data);

  // Respond
  await tools.message({
    action: 'send',
    target: input.user,
    message: summary,
  });

  return { success: true };
};

function processWeather(data: any): string {
  // Your logic here
  return `Temperature: ${data.temp}°C`;
}
```

### Testing

```typescript
// test/weather.test.ts
import { handler } from '../index';
import { createMockTools } from 'openclaw-local-dev-studio';

describe('Weather Skill', () => {
  it('fetches and formats weather', async () => {
    const tools = createMockTools({
      web_fetch: async () => ({
        content: '{"temp": 22, "conditions": "sunny"}',
      }),
    });

    const result = await handler(
      { user: 'test-user', message: 'weather' },
      tools
    );

    expect(result.success).toBe(true);
  });
});
```

### Testing Approval-Gated Actions

Skills that send messages, publish posts, schedule content, delete data, or
change an external account should be tested with both approved and denied mock
responses before they are deployed.

```typescript
// test/approval.test.ts
import { handler } from '../index';
import { createMockTools } from 'openclaw-local-dev-studio';

describe('approval-gated action', () => {
  it('stops when the operator denies approval', async () => {
    const tools = createMockTools({
      approval_request: async () => ({
        approved: false,
        reason: 'Review the final copy first',
      }),
      social_publish: async () => {
        throw new Error('publish should not run without approval');
      },
    });

    const result = await handler(
      { user: 'test-user', message: 'publish this draft' },
      tools
    );

    expect(result.success).toBe(false);
  });
});
```

Keep the approval response in the test fixture, not in prompts or logs, so the
local run proves the branch stops before external side effects.

For a real OpenClaw approval-gated integration, see
[TweetClaw](https://github.com/Xquik-dev/tweetclaw). It separates its safe
`explore` catalog from the optional `tweetclaw` action tool and requires
per-call approval for write-like, private, paid, recurring, extraction,
monitoring, webhook, and account-scoped calls. Use that boundary when designing
approved and denied local fixtures.

Xquik is an independent third-party service. Not affiliated with X Corp. "Twitter" and "X" are trademarks of X Corp.

## 🎨 VSCode Extension (Bonus)

Install the companion VSCode extension for:

- **Syntax highlighting** for SKILL.md
- **IntelliSense** for OpenClaw APIs
- **Debugging** integration
- **Quick commands** in command palette

```bash
code --install-extension openclaw.local-dev-studio
```

## 🏗️ Architecture

```
┌─────────────────────────────────────┐
│   Your Skill Code (TypeScript)     │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│  OpenClaw Local Runtime             │
│  - Tool API Mocking                 │
│  - Context Simulation               │
│  - State Management                 │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│  Dev Server                         │
│  - Hot Reload (chokidar)            │
│  - WebSocket Logs                   │
│  - HTTP API                         │
└─────────────────────────────────────┘
```

## 📦 Project Structure

```
openclaw-local-dev-studio/
├── bin/
│   └── cli.js              # CLI entry point
├── src/
│   ├── server.ts           # Dev server
│   ├── runtime.ts          # OpenClaw runtime mock
│   ├── tools/              # Mock tool implementations
│   │   ├── web_fetch.ts
│   │   ├── exec.ts
│   │   └── message.ts
│   ├── watcher.ts          # File watcher (hot reload)
│   ├── simulator.ts        # Message simulator
│   └── deploy.ts           # Deployment helper
└── templates/
    └── skill/              # Skill boilerplate templates
```

## 🔌 Integration with OpenClaw

### Deploy to Production

Once tested locally, deploy with:

```bash
openclaw-dev deploy
```

This:
1. Runs tests
2. Builds production bundle
3. Validates SKILL.md
4. Pushes to your OpenClaw instance
5. Verifies deployment

### Environment Variables

```bash
# .env.local
OPENCLAW_API_KEY=your-api-key
OPENCLAW_GATEWAY_URL=https://your-gateway.com
SKILL_DEBUG=true
```

## 🤝 Contributing

Contributions welcome! Areas for improvement:

- [ ] More mock tools
- [ ] Visual debugger UI
- [ ] Skill marketplace integration
- [ ] Multi-skill testing
- [ ] Performance profiling

## 📄 License

MIT © Alex - Built for rapid OpenClaw development

## 🔗 Links

- [OpenClaw Documentation](https://openclaw.com)
- [Skill Development Guide](https://openclaw.com/docs/skills)
- [VSCode Extension](https://marketplace.visualstudio.com/openclaw-dev-studio)

---

**Stop deploying to test. Start developing locally.** 🚀
