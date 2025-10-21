import { describe, it, beforeEach } from "mocha"
import "should"
import * as sinon from "sinon"
import { Logger } from "../Logger"
import * as vscode from "vscode"

describe("Logger", () => {
	let outputChannelStub: sinon.SinonStubbedInstance<vscode.OutputChannel>
	let errorServiceStub: any

	beforeEach(() => {
		// Create a mock OutputChannel
		outputChannelStub = {
			appendLine: sinon.stub(),
			append: sinon.stub(),
			clear: sinon.stub(),
			dispose: sinon.stub(),
			hide: sinon.stub(),
			show: sinon.stub(),
			replace: sinon.stub(),
			name: "Cline",
		} as any

		// Initialize Logger with the mock channel
		Logger.initialize(outputChannelStub as any)
	})

	afterEach(() => {
		sinon.restore()
	})

	describe("initialize", () => {
		it("should initialize the logger with an output channel", () => {
			const newChannel = {
				appendLine: sinon.stub(),
			} as any

			Logger.initialize(newChannel)
			Logger.log("test")

			sinon.assert.calledOnce(newChannel.appendLine)
		})
	})

	describe("error", () => {
		it("should append error message to output channel", () => {
			Logger.error("Test error")

			sinon.assert.calledOnce(outputChannelStub.appendLine)
			sinon.assert.calledWith(outputChannelStub.appendLine, "ERROR: Test error")
		})

		it("should handle error message with exception", () => {
			const exception = new Error("Test exception")

			Logger.error("Test error", exception)

			sinon.assert.calledOnce(outputChannelStub.appendLine)
			sinon.assert.calledWith(outputChannelStub.appendLine, "ERROR: Test error")
		})

		it("should handle error message without exception", () => {
			Logger.error("Test error")

			sinon.assert.calledOnce(outputChannelStub.appendLine)
		})
	})

	describe("warn", () => {
		it("should append warning message to output channel", () => {
			Logger.warn("Test warning")

			sinon.assert.calledOnce(outputChannelStub.appendLine)
			sinon.assert.calledWith(outputChannelStub.appendLine, "WARN: Test warning")
		})
	})

	describe("log", () => {
		it("should append log message to output channel", () => {
			Logger.log("Test log")

			sinon.assert.calledOnce(outputChannelStub.appendLine)
			sinon.assert.calledWith(outputChannelStub.appendLine, "LOG: Test log")
		})
	})

	describe("debug", () => {
		it("should append debug message to output channel", () => {
			Logger.debug("Test debug")

			sinon.assert.calledOnce(outputChannelStub.appendLine)
			sinon.assert.calledWith(outputChannelStub.appendLine, "DEBUG: Test debug")
		})
	})

	describe("info", () => {
		it("should append info message to output channel", () => {
			Logger.info("Test info")

			sinon.assert.calledOnce(outputChannelStub.appendLine)
			sinon.assert.calledWith(outputChannelStub.appendLine, "INFO: Test info")
		})
	})

	describe("trace", () => {
		it("should append trace message to output channel", () => {
			Logger.trace("Test trace")

			sinon.assert.calledOnce(outputChannelStub.appendLine)
			sinon.assert.calledWith(outputChannelStub.appendLine, "TRACE: Test trace")
		})
	})

	describe("multiple log levels", () => {
		it("should handle multiple log calls", () => {
			Logger.error("Error message")
			Logger.warn("Warning message")
			Logger.log("Log message")
			Logger.debug("Debug message")
			Logger.info("Info message")
			Logger.trace("Trace message")

			sinon.assert.callCount(outputChannelStub.appendLine, 6)
		})

		it("should format each log level correctly", () => {
			Logger.error("msg")
			Logger.warn("msg")
			Logger.log("msg")

			const calls = outputChannelStub.appendLine.getCalls()
			calls[0].args[0].should.equal("ERROR: msg")
			calls[1].args[0].should.equal("WARN: msg")
			calls[2].args[0].should.equal("LOG: msg")
		})
	})
})
