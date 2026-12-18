# Virtual fitting room

Run Start-STYLIQ.cmd from the parent directory. Use Full body for clothing and shoes or Face for hair and eyewear. Items without photos cannot be used. The reference catalog uses Unsplash photos listed in CATALOG.md and illustrative amounts only. Shopping links search for similar products.

## Enable generation on localhost

Create mobile/.env.local with OPENAI_API_KEY set to a private API key with access to gpt-image-2 and billing enabled. Never use a VITE_ prefix. Restart the running server after configuration. The Vite plugin provides the local /api/fitting endpoint. It sends a JPEG and selected photos to OpenAI only after confirmation. Charges can apply. Do not expose this development server publicly. Native builds require a separately deployed, authenticated API and secure mobile client configuration. No provider secrets belong in the client.

## Verification

Run npm run build, node --test engine.test.mjs fitting.test.mjs, node smoke.mjs and node scan-test.mjs. The scan test uses local MediaPipe samples in ../.state, simulated camera input and a stub for the paid service. The original guest data key remains styliq.v1. On migration unused default demo garments are dropped from active inventory. Saved snapshots and wear history are retained.
