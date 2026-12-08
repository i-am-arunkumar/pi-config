# Local compatibility notes

This copy is based on `@hk_net/pi-usage-bars` 0.8.0. It recognizes Pi 1.7's active `openai` provider as ChatGPT/Codex usage.

Pi 1.7's new `openai` OAuth access token is scoped to `api.openai.com` (`chatgpt.tokens.use.direct`) and is rejected by `https://chatgpt.com/backend-api/wham/usage` with HTTP 401 `no_matching_rule`. Therefore the extension will use a configured legacy `openai-codex` OAuth credential for quota data while the active model remains on `openai`. It deliberately does not send the new token repeatedly to an unauthorized endpoint.
