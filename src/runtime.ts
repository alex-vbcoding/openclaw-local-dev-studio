import { EventEmitter } from 'events';
import path from 'path';

interface RuntimeOptions {
  mockTools: boolean;
  debug: boolean;
}

interface MockResponse {
  [tool: string]: (params: any) => Promise<any>;
}

export class OpenClawRuntime extends EventEmitter {
  private options: RuntimeOptions;
  private mockResponses: MockResponse = {};
  private context: any = {};

  constructor(options: RuntimeOptions) {
    super();
    this.options = options;
    this.initializeMockTools();
  }

  private initializeMockTools() {
    // Default mock implementations
    this.mockResponses = {
      web_fetch: async ({ url }) => ({
        content: `Mock content from ${url}`,
        statusCode: 200,
      }),

      web_search: async ({ query }) => ({
        results: [
          { title: 'Result 1', url: 'https://example.com/1', snippet: `Mock result for "${query}"` },
          { title: 'Result 2', url: 'https://example.com/2', snippet: 'Another mock result' },
        ],
      }),

      exec: async ({ command }) => ({
        stdout: `Mock output for: ${command}`,
        stderr: '',
        exitCode: 0,
      }),

      Read: async ({ path }) => ({
        content: `Mock file content from ${path}`,
      }),

      Write: async ({ path, content }) => ({
        success: true,
        bytesWritten: content.length,
      }),

      message: async ({ action, target, message }) => {
        this.log('info', `Mock message sent to ${target}: ${message}`);
        return { success: true, messageId: 'mock-' + Date.now() };
      },

      browser: async ({ action, url }) => {
        this.log('info', `Mock browser action: ${action} ${url || ''}`);
        return { success: true };
      },

      image: async ({ image, prompt }) => {
        return {
          analysis: `Mock image analysis for ${image}: ${prompt}`,
        };
      },
    };
  }

  async executeSkill(skillPath: string, input: any): Promise<any> {
    this.log('info', `Executing skill: ${skillPath}`);
    this.log('debug', `Input: ${JSON.stringify(input)}`);

    try {
      // Resolve skill path
      const fullPath = path.resolve(process.cwd(), skillPath);
      
      // Load skill module (with cache clearing for hot reload)
      delete require.cache[require.resolve(fullPath)];
      const skill = require(fullPath);

      // Create tools proxy
      const tools = this.createToolsProxy();

      // Execute skill handler
      const handler = skill.handler || skill.default;
      if (!handler) {
        throw new Error('Skill must export a handler function');
      }

      const result = await handler(input, tools, this.context);
      
      this.log('info', `Skill execution completed`);
      this.log('debug', `Result: ${JSON.stringify(result)}`);

      return result;
    } catch (error: any) {
      this.log('error', `Skill execution failed: ${error.message}`);
      throw error;
    }
  }

  private createToolsProxy(): any {
    const self = this;
    
    return new Proxy({}, {
      get(target, prop: string) {
        return async (params: any) => {
          self.log('info', `Tool call: ${prop}(${JSON.stringify(params)})`);

          if (self.options.mockTools && self.mockResponses[prop]) {
            const result = await self.mockResponses[prop](params);
            self.log('debug', `Mock response: ${JSON.stringify(result)}`);
            return result;
          }

          // If not mocking, could call real tools here
          throw new Error(`Tool ${prop} not mocked. Enable real tools or add mock implementation.`);
        };
      },
    });
  }

  setMockResponse(tool: string, responseFn: (params: any) => Promise<any>) {
    this.mockResponses[tool] = responseFn;
    this.log('info', `Mock response set for tool: ${tool}`);
  }

  setContext(key: string, value: any) {
    this.context[key] = value;
  }

  getContext(): any {
    return { ...this.context };
  }

  private log(level: string, message: string) {
    if (level === 'debug' && !this.options.debug) return;
    
    this.emit('log', {
      level,
      message,
      timestamp: new Date().toISOString(),
    });
  }
}

export function createMockTools(customMocks: MockResponse = {}): any {
  const runtime = new OpenClawRuntime({ mockTools: true, debug: false });
  
  Object.entries(customMocks).forEach(([tool, fn]) => {
    runtime.setMockResponse(tool, fn);
  });

  return runtime['createToolsProxy']();
}
