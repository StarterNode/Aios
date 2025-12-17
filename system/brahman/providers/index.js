/**
 * Brahman AI Providers
 *
 * Unified interface for multiple AI providers:
 * - Anthropic (Claude)
 * - OpenAI (GPT)
 * - Vast.ai / Self-hosted (OpenAI-compatible)
 * - Custom endpoints
 *
 * All providers implement the same interface.
 * Configuration stored in /aios/config/providers.json
 */

const brahman = require('../index');

/**
 * Base provider class
 */
class BaseProvider {
  constructor(config) {
    this.name = config.name;
    this.apiUrl = config.apiUrl;
    this.apiKey = config.apiKey;
    this.model = config.model;
  }

  async chat(messages, options = {}) {
    throw new Error('chat() must be implemented by provider');
  }

  async stream(messages, options = {}) {
    throw new Error('stream() must be implemented by provider');
  }

  async healthCheck() {
    throw new Error('healthCheck() must be implemented by provider');
  }
}

/**
 * Anthropic Provider (Claude)
 */
class AnthropicProvider extends BaseProvider {
  constructor(config) {
    super(config);
    this.apiUrl = config.apiUrl || 'https://api.anthropic.com';
  }

  async chat(messages, options = {}) {
    const { maxTokens = 4096, temperature = 0.7 } = options;

    const response = await fetch(`${this.apiUrl}/v1/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: this.model || 'claude-sonnet-4-20250514',
        max_tokens: maxTokens,
        temperature,
        messages: messages.map(m => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: m.content
        }))
      })
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Anthropic API error: ${response.status} - ${error}`);
    }

    const data = await response.json();
    return {
      content: data.content[0]?.text || '',
      model: data.model,
      usage: data.usage
    };
  }

  async healthCheck() {
    try {
      // Simple check - just verify API key format
      if (!this.apiKey || !this.apiKey.startsWith('sk-ant-')) {
        return { healthy: false, error: 'Invalid API key format' };
      }
      return { healthy: true, provider: 'anthropic' };
    } catch (err) {
      return { healthy: false, error: err.message };
    }
  }
}

/**
 * OpenAI Provider (GPT) - Also works with OpenAI-compatible APIs
 */
class OpenAIProvider extends BaseProvider {
  constructor(config) {
    super(config);
    this.apiUrl = config.apiUrl || 'https://api.openai.com/v1';
  }

  async chat(messages, options = {}) {
    const { maxTokens = 4096, temperature = 0.7 } = options;

    const headers = {
      'Content-Type': 'application/json'
    };

    // Add auth header if API key provided
    if (this.apiKey) {
      headers['Authorization'] = `Bearer ${this.apiKey}`;
    }

    const response = await fetch(`${this.apiUrl}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: this.model || 'gpt-4o',
        max_tokens: maxTokens,
        temperature,
        messages
      })
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`OpenAI API error: ${response.status} - ${error}`);
    }

    const data = await response.json();
    return {
      content: data.choices[0]?.message?.content || '',
      model: data.model,
      usage: data.usage
    };
  }

  async healthCheck() {
    try {
      const response = await fetch(`${this.apiUrl}/models`, {
        headers: this.apiKey ? { 'Authorization': `Bearer ${this.apiKey}` } : {}
      });
      return {
        healthy: response.ok,
        provider: 'openai',
        status: response.status
      };
    } catch (err) {
      return { healthy: false, error: err.message };
    }
  }
}

/**
 * Vast.ai / Self-hosted Provider (OpenAI-compatible)
 * Used for gpu.starternode.com and similar endpoints
 */
class VastProvider extends OpenAIProvider {
  constructor(config) {
    super(config);
    // Vast/self-hosted may not require API key
  }

  async healthCheck() {
    try {
      // Check /v1/models endpoint (standard for vLLM)
      const response = await fetch(`${this.apiUrl}/v1/models`, {
        signal: AbortSignal.timeout(5000)
      });

      if (response.ok) {
        const data = await response.json();
        return {
          healthy: true,
          provider: 'vast',
          models: data.data || []
        };
      }

      return { healthy: false, status: response.status };
    } catch (err) {
      return { healthy: false, error: err.message };
    }
  }
}

/**
 * Get provider instance based on config
 */
function createProvider(providerId, config) {
  switch (providerId) {
    case 'anthropic':
      return new AnthropicProvider(config);
    case 'openai':
      return new OpenAIProvider(config);
    case 'vast':
      return new VastProvider(config);
    case 'custom':
      return new OpenAIProvider(config); // Custom uses OpenAI-compatible format
    default:
      throw new Error(`Unknown provider: ${providerId}`);
  }
}

/**
 * Get the active provider instance
 */
function getActiveProviderInstance() {
  const activeConfig = brahman.getActiveProvider();
  if (!activeConfig) {
    return null;
  }
  return createProvider(activeConfig.id, activeConfig);
}

/**
 * Send chat message using active provider
 */
async function chat(messages, options = {}) {
  const provider = getActiveProviderInstance();
  if (!provider) {
    throw new Error('No active AI provider configured. Set one in Settings.');
  }
  return provider.chat(messages, options);
}

/**
 * Check health of all configured providers
 */
async function checkAllProviders() {
  const config = brahman.loadProvidersConfig();
  const results = {};

  for (const [id, providerConfig] of Object.entries(config.providers)) {
    if (providerConfig.enabled && providerConfig.apiUrl) {
      try {
        const provider = createProvider(id, providerConfig);
        results[id] = await provider.healthCheck();
      } catch (err) {
        results[id] = { healthy: false, error: err.message };
      }
    } else {
      results[id] = { healthy: false, configured: false };
    }
  }

  return results;
}

module.exports = {
  BaseProvider,
  AnthropicProvider,
  OpenAIProvider,
  VastProvider,
  createProvider,
  getActiveProviderInstance,
  chat,
  checkAllProviders
};
