# PVR Assistant

PVR Assistant is PVR's internal operations agent. It is a standalone application: the Public Vinyl Radio website and other operational systems are external systems accessed only through typed tools.

## Boundaries

- Keep browser code limited to presentation and API calls. Business logic belongs in server modules.
- Never access external services directly from React components; use server-side tool implementations.
- Delegate coding work through the coding-agent abstraction, never from the top-level PVR agent.
- Attach an approval policy to every action. Destructive and financial actions require explicit approval.
- Never commit credentials or put secrets in browser-visible code.
- Add meaningful tests for tool behavior and orchestration logic.
