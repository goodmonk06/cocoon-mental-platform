/**
 * AI Provider Adapter Interface
 *
 * Abstraction for different AI providers (OpenAI, Anthropic, local models, etc.)
 * Allows swapping providers without changing business logic.
 */

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export interface ChatCompletionRequest {
  messages: ChatMessage[]
  model?: string
  temperature?: number
  maxTokens?: number
  systemPrompt?: string
}

export interface ChatCompletionResponse {
  content: string
  model: string
  tokens?: {
    prompt: number
    completion: number
    total: number
  }
  finishReason?: string
}

export interface IAIProvider {
  /**
   * Provider name (for logging/metrics)
   */
  name: string

  /**
   * Generate a chat completion
   */
  chat(request: ChatCompletionRequest): Promise<ChatCompletionResponse>

  /**
   * Check if provider is properly configured
   */
  isConfigured(): boolean

  /**
   * Get available models for this provider
   */
  getAvailableModels(): string[]
}

// ========================================
// OpenAI Provider
// ========================================

import OpenAI from 'openai'

export class OpenAIProvider implements IAIProvider {
  name = 'openai'
  private client: OpenAI

  constructor(apiKey: string) {
    this.client = new OpenAI({ apiKey })
  }

  async chat(
    request: ChatCompletionRequest
  ): Promise<ChatCompletionResponse> {
    const messages = request.systemPrompt
      ? [{ role: 'system' as const, content: request.systemPrompt }, ...request.messages]
      : request.messages

    const completion = await this.client.chat.completions.create({
      model: request.model || 'gpt-3.5-turbo',
      messages,
      temperature: request.temperature ?? 0.7,
      max_tokens: request.maxTokens ?? 1000,
    })

    return {
      content: completion.choices[0]?.message?.content || '',
      model: completion.model,
      tokens: completion.usage
        ? {
            prompt: completion.usage.prompt_tokens,
            completion: completion.usage.completion_tokens,
            total: completion.usage.total_tokens,
          }
        : undefined,
      finishReason: completion.choices[0]?.finish_reason,
    }
  }

  isConfigured(): boolean {
    return !!this.client.apiKey
  }

  getAvailableModels(): string[] {
    return [
      'gpt-4',
      'gpt-4-turbo-preview',
      'gpt-3.5-turbo',
      'gpt-3.5-turbo-16k',
    ]
  }
}

// ========================================
// Anthropic Provider
// ========================================

import Anthropic from '@anthropic-ai/sdk'

export class AnthropicProvider implements IAIProvider {
  name = 'anthropic'
  private client: Anthropic

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey })
  }

  async chat(
    request: ChatCompletionRequest
  ): Promise<ChatCompletionResponse> {
    const response = await this.client.messages.create({
      model: request.model || 'claude-3-haiku-20240307',
      max_tokens: request.maxTokens ?? 1000,
      temperature: request.temperature ?? 0.7,
      system: request.systemPrompt,
      messages: request.messages,
    })

    const textContent = response.content.find((c) => c.type === 'text')

    return {
      content: textContent && 'text' in textContent ? textContent.text : '',
      model: response.model,
      tokens: {
        prompt: response.usage.input_tokens,
        completion: response.usage.output_tokens,
        total: response.usage.input_tokens + response.usage.output_tokens,
      },
      finishReason: response.stop_reason || undefined,
    }
  }

  isConfigured(): boolean {
    return !!this.client.apiKey
  }

  getAvailableModels(): string[] {
    return [
      'claude-3-opus-20240229',
      'claude-3-sonnet-20240229',
      'claude-3-haiku-20240307',
    ]
  }
}

// ========================================
// Mock Provider (for testing)
// ========================================

export class MockAIProvider implements IAIProvider {
  name = 'mock'
  private responses: Map<string, string> = new Map()

  async chat(
    request: ChatCompletionRequest
  ): Promise<ChatCompletionResponse> {
    const lastMessage = request.messages[request.messages.length - 1]
    const mockResponse =
      this.responses.get(lastMessage.content) ||
      'This is a mock AI response for testing purposes.'

    return {
      content: mockResponse,
      model: 'mock-model',
      tokens: {
        prompt: 10,
        completion: 20,
        total: 30,
      },
    }
  }

  isConfigured(): boolean {
    return true
  }

  getAvailableModels(): string[] {
    return ['mock-model']
  }

  /**
   * Set a mock response for a specific input (testing helper)
   */
  setMockResponse(input: string, response: string) {
    this.responses.set(input, response)
  }
}

// ========================================
// AI Provider Registry
// ========================================

class AIProviderRegistry {
  private providers: Map<string, IAIProvider> = new Map()
  private defaultProvider?: string

  /**
   * Register an AI provider
   */
  register(provider: IAIProvider) {
    if (provider.isConfigured()) {
      this.providers.set(provider.name, provider)

      // Set first configured provider as default
      if (!this.defaultProvider) {
        this.defaultProvider = provider.name
      }
    }
  }

  /**
   * Get a provider by name
   */
  get(name?: string): IAIProvider | undefined {
    const providerName = name || this.defaultProvider
    return providerName ? this.providers.get(providerName) : undefined
  }

  /**
   * Get the default provider
   */
  getDefault(): IAIProvider | undefined {
    return this.defaultProvider
      ? this.providers.get(this.defaultProvider)
      : undefined
  }

  /**
   * Set default provider
   */
  setDefault(name: string) {
    if (this.providers.has(name)) {
      this.defaultProvider = name
    }
  }

  /**
   * List all registered providers
   */
  list(): string[] {
    return Array.from(this.providers.keys())
  }
}

// Export singleton
export const aiProviderRegistry = new AIProviderRegistry()

// Auto-register providers based on environment variables
if (process.env.OPENAI_API_KEY) {
  aiProviderRegistry.register(new OpenAIProvider(process.env.OPENAI_API_KEY))
}

if (process.env.ANTHROPIC_API_KEY) {
  aiProviderRegistry.register(
    new AnthropicProvider(process.env.ANTHROPIC_API_KEY)
  )
}

// In test environment, use mock provider
if (process.env.NODE_ENV === 'test') {
  aiProviderRegistry.register(new MockAIProvider())
  aiProviderRegistry.setDefault('mock')
}
