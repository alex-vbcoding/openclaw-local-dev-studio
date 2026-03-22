import fs from 'fs/promises';
import path from 'path';

interface InitOptions {
  template: string;
}

const TEMPLATES = {
  basic: {
    'index.ts': `import { SkillHandler } from 'openclaw-sdk';

export const handler: SkillHandler = async (input, tools, context) => {
  // Your skill logic here
  const response = \`Hello! You said: \${input.message}\`;
  
  await tools.message({
    action: 'send',
    target: input.user,
    message: response,
  });

  return { success: true };
};
`,
    'SKILL.md': `# My Skill

## Description

Brief description of what this skill does.

## Triggers

- Direct message
- Keyword: \`myskill\`

## Configuration

No configuration required.

## Examples

\`\`\`
User: Hello
Skill: Hello! You said: Hello
\`\`\`
`,
    'openclaw.config.js': `module.exports = {
  skill: {
    name: 'my-skill',
    version: '1.0.0',
    description: 'My OpenClaw skill',
  },

  dev: {
    port: 3000,
    hotReload: true,
    mockTools: true,
  },

  mocks: {
    // Add custom mock responses here
  },
};
`,
    'test/basic.test.ts': `import { handler } from '../index';
import { createMockTools } from 'openclaw-local-dev-studio';

describe('Basic Skill', () => {
  it('responds to messages', async () => {
    const tools = createMockTools();
    
    const result = await handler(
      { user: 'test', message: 'hello' },
      tools,
      {}
    );

    expect(result.success).toBe(true);
  });
});
`,
    '.env.local': `# OpenClaw configuration
OPENCLAW_API_KEY=your-api-key
OPENCLAW_GATEWAY_URL=https://your-gateway.com
SKILL_DEBUG=true
`,
    '.gitignore': `node_modules/
dist/
.env.local
*.log
.DS_Store
`,
    'package.json': `{
  "name": "my-skill",
  "version": "1.0.0",
  "scripts": {
    "dev": "openclaw-dev start",
    "test": "openclaw-dev test",
    "build": "tsc",
    "deploy": "openclaw-dev deploy"
  },
  "devDependencies": {
    "openclaw-local-dev-studio": "^1.0.0",
    "typescript": "^5.3.3"
  }
}
`,
    'tsconfig.json': `{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "outDir": "./dist",
    "rootDir": "./",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  },
  "include": ["*.ts", "test/**/*.ts"],
  "exclude": ["node_modules", "dist"]
}
`,
  },
};

export async function initSkill(name: string, options: InitOptions) {
  const template = TEMPLATES[options.template as keyof typeof TEMPLATES] || TEMPLATES.basic;
  const targetDir = path.resolve(process.cwd(), name);

  // Create directory
  await fs.mkdir(targetDir, { recursive: true });

  // Write files
  for (const [filePath, content] of Object.entries(template)) {
    const fullPath = path.join(targetDir, filePath);
    const dir = path.dirname(fullPath);
    
    await fs.mkdir(dir, { recursive: true });
    
    let finalContent = content.replace(/my-skill/g, name);
    await fs.writeFile(fullPath, finalContent, 'utf-8');
  }

  return targetDir;
}
