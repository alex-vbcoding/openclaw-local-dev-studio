const { createMockTools, OpenClawRuntime } = require('../dist');

describe('package entrypoint', () => {
  test('exports the documented runtime API', () => {
    expect(createMockTools).toEqual(expect.any(Function));
    expect(OpenClawRuntime).toEqual(expect.any(Function));
  });

  test('uses a denied approval mock without calling an action', async () => {
    let actionCalled = false;
    const tools = createMockTools({
      approval_request: async () => ({ approved: false }),
      social_publish: async () => {
        actionCalled = true;
      },
    });

    const approval = await tools.approval_request({ action: 'publish' });

    expect(approval).toEqual({ approved: false });
    expect(actionCalled).toBe(false);
  });
});
