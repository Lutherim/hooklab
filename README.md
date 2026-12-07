# HookLab

**Open-source webhook inspector, one-click replayer, localhost forwarder, and AI edge-case tester.**

Test Paystack, Polar, Stripe, GitHub, or any other webhook in seconds—no signup required.

**[Live Demo → hooklab-bice.vercel.app](https://hooklab-bice.vercel.app)** · [Report Bug](https://github.com/Lutherim/hooklab/issues) · [MIT License](./LICENSE)

<!-- Tip: Save a screenshot of your dashboard as public/preview.png and uncomment the line below -->

<img width="1276" height="668" alt="2" src="https://github.com/user-attachments/assets/421ca867-702e-4a4a-9adf-c6fa3bcaac8d" />


---

## Features

- **Instant Webhook Bins (Zero Signup):** Generate a unique URL in one click and inspect incoming JSON payloads, HTTP methods, and headers live.
- **One-Click Replay:** Re-send any captured webhook to your staging or backend server and inspect the exact HTTP status code, latency (`ms`), and response body.
- **Zero-Dependency Localhost CLI:** Forward live webhooks from the internet straight to `localhost:3000` with a single Node.js script—no tunneling account needed.
- **AI Edge-Case Generator & Error Explainer (BYOK):** Paste your own free Gemini API key (stored only in your browser's `localStorage`) to generate tricky edge-case payloads or get plain-English explanations when a replay returns a `4xx`/`5xx` error.

---

## Try It in 10 Seconds (Hosted)

1. Open **[hooklab-bice.vercel.app](https://hooklab-bice.vercel.app)** and click **Create Instant Webhook Bin**.
2. Point any webhook provider (Paystack, Polar, Stripe, GitHub) to your generated `/api/hook/<slug>` URL—or click **Send Test POST**.
3. Inspect the payload, click **Replay**, or paste a free [Google AI Studio](https://aistudio.google.com/) key and click **AI Edge Cases**.

### Forward Live Webhooks to `localhost`

Clone the repo and run the zero-dependency CLI with your bin slug and local target URL:

```bash
node cli/hooklab.mjs <your-bin-slug> http://localhost:3000/api/webhook
```
