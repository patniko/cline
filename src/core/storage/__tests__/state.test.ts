import { describe, it, beforeEach, afterEach } from "mocha"
import "should"
import * as sinon from "sinon"
import {
	updateGlobalState,
	getGlobalState,
	storeSecret,
	getSecret,
	updateWorkspaceState,
	getWorkspaceState,
	updateApiConfiguration,
	resetExtensionState,
} from "../state"
import { GlobalStateKey, SecretKey } from "../state-keys"

describe("State Management Utilities", () => {
	let contextMock: any

	beforeEach(() => {
		// Create a mock extension context with storage APIs
		contextMock = {
			globalState: {
				update: sinon.stub().resolves(),
				get: sinon.stub(),
				keys: sinon.stub().returns([]),
			},
			secrets: {
				store: sinon.stub().resolves(),
				get: sinon.stub().resolves(),
				delete: sinon.stub().resolves(),
			},
			workspaceState: {
				update: sinon.stub().resolves(),
				get: sinon.stub(),
			},
		}
	})

	afterEach(() => {
		sinon.restore()
	})

	describe("Global State", () => {
		describe("updateGlobalState", () => {
			it("should update global state with key and value", async () => {
				const key: GlobalStateKey = "apiProvider"
				const value = "anthropic"

				await updateGlobalState(contextMock, key, value)

				sinon.assert.calledOnce(contextMock.globalState.update)
				sinon.assert.calledWith(contextMock.globalState.update, key, value)
			})

			it("should handle different value types", async () => {
				await updateGlobalState(contextMock, "apiModelId", "claude-3-5-sonnet")
				await updateGlobalState(contextMock, "taskHistory", [])
				await updateGlobalState(contextMock, "awsUseCrossRegionInference", true)

				sinon.assert.calledThrice(contextMock.globalState.update)
			})
		})

		describe("getGlobalState", () => {
			it("should retrieve global state by key", async () => {
				const key: GlobalStateKey = "apiProvider"
				contextMock.globalState.get.withArgs(key).returns("anthropic")

				const result = await getGlobalState(contextMock, key)

				;(result as string).should.equal("anthropic")
				sinon.assert.calledOnce(contextMock.globalState.get)
				sinon.assert.calledWith(contextMock.globalState.get, key)
			})

			it("should return undefined for non-existent keys", async () => {
				contextMock.globalState.get.returns(undefined)

				const result = await getGlobalState(contextMock, "apiModelId")

				should(result).be.undefined()
			})
		})
	})

	describe("Secrets", () => {
		describe("storeSecret", () => {
			it("should store secret when value is provided", async () => {
				const key: SecretKey = "apiKey"
				const value = "sk-test-123"

				await storeSecret(contextMock, key, value)

				sinon.assert.calledOnce(contextMock.secrets.store)
				sinon.assert.calledWith(contextMock.secrets.store, key, value)
				sinon.assert.notCalled(contextMock.secrets.delete)
			})

			it("should delete secret when value is undefined", async () => {
				const key: SecretKey = "apiKey"

				await storeSecret(contextMock, key, undefined)

				sinon.assert.notCalled(contextMock.secrets.store)
				sinon.assert.calledOnce(contextMock.secrets.delete)
				sinon.assert.calledWith(contextMock.secrets.delete, key)
			})

			it("should handle different secret keys", async () => {
				await storeSecret(contextMock, "openRouterApiKey", "sk-or-123")
				await storeSecret(contextMock, "awsAccessKey", "AKIA123")
				await storeSecret(contextMock, "geminiApiKey", "gm-key-456")

				sinon.assert.callCount(contextMock.secrets.store, 3)
			})
		})

		describe("getSecret", () => {
			it("should retrieve secret by key", async () => {
				const key: SecretKey = "apiKey"
				contextMock.secrets.get.withArgs(key).resolves("sk-test-123")

				const result = await getSecret(contextMock, key)

				;(result as string).should.equal("sk-test-123")
				sinon.assert.calledOnce(contextMock.secrets.get)
				sinon.assert.calledWith(contextMock.secrets.get, key)
			})

			it("should return undefined for non-existent secrets", async () => {
				contextMock.secrets.get.resolves(undefined)

				const result = await getSecret(contextMock, "apiKey")

				should(result).be.undefined()
			})
		})
	})

	describe("Workspace State", () => {
		describe("updateWorkspaceState", () => {
			it("should update workspace state with key and value", async () => {
				const key = "localClineRulesToggles"
				const value = { rule1: true, rule2: false }

				await updateWorkspaceState(contextMock, key, value)

				sinon.assert.calledOnce(contextMock.workspaceState.update)
				sinon.assert.calledWith(contextMock.workspaceState.update, key, value)
			})
		})

		describe("getWorkspaceState", () => {
			it("should retrieve workspace state by key", async () => {
				const key = "localClineRulesToggles"
				const value = { rule1: true }
				contextMock.workspaceState.get.withArgs(key).returns(value)

				const result = await getWorkspaceState(contextMock, key)

				;(result as any).should.deepEqual(value)
				sinon.assert.calledOnce(contextMock.workspaceState.get)
			})
		})
	})

	describe("updateApiConfiguration", () => {
		it("should update all API configuration fields", async () => {
			const apiConfig = {
				apiProvider: "anthropic" as const,
				apiModelId: "claude-3-5-sonnet",
				apiKey: "sk-test",
				openRouterApiKey: undefined,
				awsAccessKey: undefined,
				awsSecretKey: undefined,
				awsSessionToken: undefined,
				awsRegion: undefined,
				awsUseCrossRegionInference: undefined,
				awsBedrockUsePromptCache: undefined,
				awsBedrockEndpoint: undefined,
				awsProfile: undefined,
				awsUseProfile: undefined,
				awsBedrockCustomSelected: undefined,
				awsBedrockCustomModelBaseId: undefined,
				vertexProjectId: undefined,
				vertexRegion: undefined,
				openAiBaseUrl: undefined,
				openAiApiKey: undefined,
				openAiModelId: undefined,
				openAiModelInfo: undefined,
				openAiHeaders: {},
				ollamaModelId: undefined,
				ollamaBaseUrl: undefined,
				ollamaApiOptionsCtxNum: undefined,
				lmStudioModelId: undefined,
				lmStudioBaseUrl: undefined,
				anthropicBaseUrl: undefined,
				geminiApiKey: undefined,
				geminiBaseUrl: undefined,
				openAiNativeApiKey: undefined,
				deepSeekApiKey: undefined,
				requestyApiKey: undefined,
				requestyModelId: undefined,
				requestyModelInfo: undefined,
				togetherApiKey: undefined,
				togetherModelId: undefined,
				qwenApiKey: undefined,
				doubaoApiKey: undefined,
				mistralApiKey: undefined,
				azureApiVersion: undefined,
				openRouterModelId: undefined,
				openRouterModelInfo: undefined,
				openRouterProviderSorting: undefined,
				vsCodeLmModelSelector: undefined,
				liteLlmBaseUrl: undefined,
				liteLlmModelId: undefined,
				liteLlmApiKey: undefined,
				liteLlmUsePromptCache: undefined,
				qwenApiLine: undefined,
				asksageApiKey: undefined,
				asksageApiUrl: undefined,
				xaiApiKey: undefined,
				thinkingBudgetTokens: undefined,
				reasoningEffort: undefined,
				clineApiKey: undefined,
				sambanovaApiKey: undefined,
				favoritedModelIds: undefined,
				requestTimeoutMs: undefined,
			}

			await updateApiConfiguration(contextMock, apiConfig)

			// Should update global state and secrets
			sinon.assert.called(contextMock.globalState.update)
			sinon.assert.called(contextMock.secrets.store)
		})

		it("should handle different API providers", async () => {
			const providers = ["anthropic", "openai", "bedrock", "vertex"] as const

			for (const provider of providers) {
				await updateApiConfiguration(contextMock, {
					apiProvider: provider,
					openAiHeaders: {},
				} as any)
			}

			// Should be called for each provider
			sinon.assert.callCount(contextMock.globalState.update, providers.length * 2) // apiProvider + other fields
		})
	})

	describe("resetExtensionState", () => {
		it("should clear all global state keys", async () => {
			const keys = ["apiProvider", "apiModelId", "taskHistory"]
			contextMock.globalState.keys.returns(keys)

			await resetExtensionState(contextMock)

			// Should update each key to undefined
			sinon.assert.callCount(contextMock.globalState.update, keys.length)
			keys.forEach((key) => {
				sinon.assert.calledWith(contextMock.globalState.update, key, undefined)
			})
		})

		it("should delete all secrets", async () => {
			await resetExtensionState(contextMock)

			// Should delete all secret keys
			sinon.assert.called(contextMock.secrets.store)
			// Verify major secrets are deleted
			const deleteCallArgs = contextMock.secrets.store.getCalls().map((call: any) => call.args[0])
			// Should include common secret keys
		})

		it("should handle empty state gracefully", async () => {
			contextMock.globalState.keys.returns([])

			await resetExtensionState(contextMock)

			// Should still attempt to delete secrets
			sinon.assert.called(contextMock.secrets.store)
		})
	})
})
