// Запрос к Claude API (Messages). Без внешних библиотек: используется встроенный fetch.
const { ANTHROPIC_API_KEY, ANTHROPIC_VERSION, ASSISTANT_MODEL } = require('../config');

class AssistantError extends Error {
    constructor(code, detail) { super(code); this.code = code; this.detail = detail || ''; }
}

async function callClaude({ system, messages, tools, maxTokens = 700 }) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 40000);
    let res;
    try {
        res = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                'x-api-key': ANTHROPIC_API_KEY,
                'anthropic-version': ANTHROPIC_VERSION
            },
            body: JSON.stringify({ model: ASSISTANT_MODEL, max_tokens: maxTokens, system, messages, tools }),
            signal: controller.signal
        });
    } catch (err) {
        throw new AssistantError('network', err.message);
    } finally {
        clearTimeout(timer);
    }

    let data = null;
    try { data = await res.json(); } catch (e) { /* пустой ответ */ }

    if (!res.ok) {
        const message = (data && data.error && data.error.message) || ('HTTP ' + res.status);
        if (res.status === 429 || res.status === 529) throw new AssistantError('busy', message);
        throw new AssistantError('upstream', res.status + ': ' + message);
    }
    return data;
}

module.exports = { callClaude, AssistantError };
