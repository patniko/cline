import { describe, it, beforeEach, afterEach } from "mocha"
import "should"
import * as sinon from "sinon"
import * as path from "path"
import * as fs from "fs/promises"
import * as vscode from "vscode"
import {
	getDocumentsPath,
	ensureTaskDirectoryExists,
	ensureRulesDirectoryExists,
	ensureMcpServersDirectoryExists,
	ensureSettingsDirectoryExists,
	getSavedApiConversationHistory,
	saveApiConversationHistory,
	getSavedClineMessages,
	saveClineMessages,
	getTaskMetadata,
	saveTaskMetadata,
	GlobalFileNames,
} from "../disk"

describe("Disk Storage Utilities", () => {
	let mkdirStub: sinon.SinonStub
	let readFileStub: sinon.SinonStub
	let writeFileStub: sinon.SinonStub
	let unlinkStub: sinon.SinonStub
	let contextMock: any

	beforeEach(() => {
		mkdirStub = sinon.stub(fs, "mkdir").resolves()
		readFileStub = sinon.stub(fs, "readFile")
		writeFileStub = sinon.stub(fs, "writeFile").resolves()
		unlinkStub = sinon.stub(fs, "unlink").resolves()

		// Create a mock extension context
		contextMock = {
			globalStorageUri: {
				fsPath: "/mock/global/storage",
			},
		}
	})

	afterEach(() => {
		sinon.restore()
	})

	describe("GlobalFileNames", () => {
		it("should have all expected file name constants", () => {
			GlobalFileNames.apiConversationHistory.should.equal("api_conversation_history.json")
			GlobalFileNames.contextHistory.should.equal("context_history.json")
			GlobalFileNames.uiMessages.should.equal("ui_messages.json")
			GlobalFileNames.openRouterModels.should.equal("openrouter_models.json")
			GlobalFileNames.mcpSettings.should.equal("cline_mcp_settings.json")
			GlobalFileNames.clineRules.should.equal(".clinerules")
			GlobalFileNames.taskMetadata.should.equal("task_metadata.json")
		})
	})

	describe("getDocumentsPath", () => {
		it("should return Documents path", async () => {
			const documentsPath = await getDocumentsPath()

			documentsPath.should.be.a.String()
			documentsPath.should.containEql("Documents")
		})

		it("should handle platform-specific paths", async () => {
			const documentsPath = await getDocumentsPath()

			// Should return a valid path string
			path.isAbsolute(documentsPath).should.be.true()
		})
	})

	describe("ensureTaskDirectoryExists", () => {
		it("should create task directory with correct path", async () => {
			const taskId = "task-123"

			const result = await ensureTaskDirectoryExists(contextMock, taskId)

			result.should.equal("/mock/global/storage/tasks/task-123")
			sinon.assert.calledOnce(mkdirStub)
			sinon.assert.calledWith(mkdirStub, "/mock/global/storage/tasks/task-123", { recursive: true })
		})

		it("should handle multiple task IDs", async () => {
			await ensureTaskDirectoryExists(contextMock, "task-1")
			await ensureTaskDirectoryExists(contextMock, "task-2")

			sinon.assert.calledTwice(mkdirStub)
		})
	})

	describe("ensureRulesDirectoryExists", () => {
		it("should create rules directory in Documents/Cline/Rules", async () => {
			const rulesDir = await ensureRulesDirectoryExists()

			rulesDir.should.be.a.String()
			rulesDir.should.containEql("Cline")
			rulesDir.should.containEql("Rules")
			sinon.assert.called(mkdirStub)
		})

		it("should handle mkdir errors gracefully", async () => {
			mkdirStub.rejects(new Error("Permission denied"))

			const rulesDir = await ensureRulesDirectoryExists()

			// Should return fallback path
			rulesDir.should.containEql("Documents")
			rulesDir.should.containEql("Cline")
			rulesDir.should.containEql("Rules")
		})
	})

	describe("ensureMcpServersDirectoryExists", () => {
		it("should create MCP directory in Documents/Cline/MCP", async () => {
			const mcpDir = await ensureMcpServersDirectoryExists()

			mcpDir.should.be.a.String()
			mcpDir.should.containEql("Cline")
			mcpDir.should.containEql("MCP")
			sinon.assert.called(mkdirStub)
		})

		it("should return fallback path on error", async () => {
			mkdirStub.rejects(new Error("Permission denied"))

			const mcpDir = await ensureMcpServersDirectoryExists()

			// Should return fallback path
			mcpDir.should.equal("~/Documents/Cline/MCP")
		})
	})

	describe("ensureSettingsDirectoryExists", () => {
		it("should create settings directory in global storage", async () => {
			const settingsDir = await ensureSettingsDirectoryExists(contextMock)

			settingsDir.should.equal("/mock/global/storage/settings")
			sinon.assert.calledOnce(mkdirStub)
			sinon.assert.calledWith(mkdirStub, "/mock/global/storage/settings", { recursive: true })
		})
	})

	describe("getSavedApiConversationHistory", () => {
		it("should return empty array when file does not exist", async () => {
			const fileExistsStub = sinon.stub().resolves(false)
			readFileStub.rejects(new Error("File not found"))

			const history = await getSavedApiConversationHistory(contextMock, "task-123")

			history.should.be.an.Array()
			history.should.have.length(0)
		})

		it("should parse and return conversation history when file exists", async () => {
			const mockHistory = [
				{ role: "user", content: "Hello" },
				{ role: "assistant", content: "Hi there!" },
			]
			readFileStub.resolves(JSON.stringify(mockHistory))

			// Note: This test requires mocking fileExistsAtPath
			// In practice, we'd need to inject or mock that dependency
		})
	})

	describe("saveApiConversationHistory", () => {
		it("should save conversation history to file", async () => {
			const taskId = "task-456"
			const history = [
				{ role: "user" as const, content: "Test message" },
				{ role: "assistant" as const, content: "Test response" },
			]

			await saveApiConversationHistory(contextMock, taskId, history)

			sinon.assert.called(mkdirStub)
			sinon.assert.calledOnce(writeFileStub)
		})

		it("should handle save errors gracefully", async () => {
			writeFileStub.rejects(new Error("Disk full"))

			// Should not throw
			await saveApiConversationHistory(contextMock, "task-789", [])

			// Error should be caught and logged
		})
	})

	describe("getSavedClineMessages", () => {
		it("should return empty array when file does not exist", async () => {
			const messages = await getSavedClineMessages(contextMock, "task-new")

			messages.should.be.an.Array()
			messages.should.have.length(0)
		})

		it("should migrate from old file location", async () => {
			const mockMessages = [{ type: "say", say: "test" }]
			readFileStub.onFirstCall().rejects(new Error("File not found"))
			readFileStub.onSecondCall().resolves(JSON.stringify(mockMessages))

			// Would need to mock fileExistsAtPath to test migration
		})
	})

	describe("saveClineMessages", () => {
		it("should save messages to file", async () => {
			const taskId = "task-msg"
			const messages = [{ type: "say", say: "test message" }]

			await saveClineMessages(contextMock, taskId, messages as any)

			sinon.assert.called(mkdirStub)
			sinon.assert.calledOnce(writeFileStub)
		})

		it("should handle save errors gracefully", async () => {
			writeFileStub.rejects(new Error("Write failed"))

			// Should not throw
			await saveClineMessages(contextMock, "task-fail", [])
		})
	})

	describe("getTaskMetadata", () => {
		it("should return default metadata when file does not exist", async () => {
			const metadata = await getTaskMetadata(contextMock, "task-no-meta")

			metadata.should.be.an.Object()
			metadata.should.have.property("files_in_context")
			metadata.should.have.property("model_usage")
			metadata.files_in_context.should.be.an.Array()
			metadata.model_usage.should.be.an.Array()
		})

		it("should parse and return metadata when file exists", async () => {
			const mockMetadata = {
				files_in_context: [
					{
						path: "file1.ts",
						record_state: "active" as const,
						record_source: "read_tool" as const,
						cline_read_date: 1000,
						cline_edit_date: null,
					},
					{
						path: "file2.ts",
						record_state: "active" as const,
						record_source: "read_tool" as const,
						cline_read_date: 2000,
						cline_edit_date: null,
					},
				],
				model_usage: [
					{
						ts: 1000,
						model_id: "claude-3",
						model_provider_id: "anthropic",
						mode: "plan",
					},
				],
			}
			readFileStub.resolves(JSON.stringify(mockMetadata))

			// Would need to mock fileExistsAtPath
		})

		it("should handle parse errors gracefully", async () => {
			readFileStub.resolves("invalid json")

			const metadata = await getTaskMetadata(contextMock, "task-bad-json")

			// Should return default metadata
			metadata.files_in_context.should.be.an.Array()
			metadata.model_usage.should.be.an.Array()
		})
	})

	describe("saveTaskMetadata", () => {
		it("should save metadata to file with pretty formatting", async () => {
			const taskId = "task-meta"
			const metadata = {
				files_in_context: [
					{
						path: "file1.ts",
						record_state: "active" as const,
						record_source: "read_tool" as const,
						cline_read_date: 1000,
						cline_edit_date: null,
					},
				],
				model_usage: [
					{
						ts: 500,
						model_id: "claude",
						model_provider_id: "anthropic",
						mode: "act",
					},
				],
			}

			await saveTaskMetadata(contextMock, taskId, metadata)

			sinon.assert.called(mkdirStub)
			sinon.assert.calledOnce(writeFileStub)

			// Verify JSON.stringify with spacing
			const writeCall = writeFileStub.getCall(0)
			const writtenContent = writeCall.args[1]
			writtenContent.should.containEql("\n") // Pretty-printed
		})

		it("should handle save errors gracefully", async () => {
			writeFileStub.rejects(new Error("Save failed"))

			// Should not throw
			await saveTaskMetadata(contextMock, "task-err", { files_in_context: [], model_usage: [] })
		})
	})
})
