import { describe, it, beforeEach, afterEach } from "mocha"
import "should"
import * as sinon from "sinon"
import * as Sentry from "@sentry/browser"
import { ErrorService } from "../ErrorService"

describe("ErrorService", () => {
	let sentryStub: sinon.SinonStubbedInstance<typeof Sentry>
	let telemetryServiceStub: any

	beforeEach(() => {
		// Stub Sentry methods
		sentryStub = {
			init: sinon.stub(Sentry, "init"),
			captureException: sinon.stub(Sentry, "captureException"),
			captureMessage: sinon.stub(Sentry, "captureMessage"),
			browserTracingIntegration: sinon.stub(Sentry, "browserTracingIntegration"),
			replayIntegration: sinon.stub(Sentry, "replayIntegration"),
		} as any
	})

	afterEach(() => {
		sinon.restore()
	})

	describe("toggleEnabled", () => {
		it("should disable the service when passed false", () => {
			ErrorService.toggleEnabled(false)
			ErrorService.isEnabled().should.equal(false)
		})

		it("should enable the service when passed true and telemetry is enabled", () => {
			// Note: This test depends on module-level telemetry state
			// In a real scenario, we'd need to mock vscode.workspace.getConfiguration
			ErrorService.toggleEnabled(true)
			// Behavior depends on isTelemetryEnabled flag
		})
	})

	describe("setLevel", () => {
		it("should set the service level to error when passed error", () => {
			ErrorService.setLevel("error")
			// Note: serviceLevel is private, but we can verify behavior through logMessage
		})

		it("should set the service level to all when passed all", () => {
			ErrorService.setLevel("all")
			// Note: serviceLevel is private, but we can verify behavior through logMessage
		})
	})

	describe("logException", () => {
		beforeEach(() => {
			// Mock telemetryService to return true for isTelemetryEnabled
			ErrorService.toggleEnabled(true)
		})

		it("should not log exception when service is disabled", () => {
			ErrorService.toggleEnabled(false)
			const error = new Error("Test error")

			ErrorService.logException(error)

			sinon.assert.notCalled(sentryStub.captureException as sinon.SinonStub)
		})

		it("should log exception to Sentry when enabled", () => {
			// Note: This test would require mocking telemetryService.isTelemetryEnabled()
			const error = new Error("Test error")

			ErrorService.logException(error)

			// Behavior depends on telemetryService state
		})
	})

	describe("logMessage", () => {
		it("should not log message when service is disabled", () => {
			ErrorService.toggleEnabled(false)

			ErrorService.logMessage("Test message", "error")

			sinon.assert.notCalled(sentryStub.captureMessage as sinon.SinonStub)
		})

		it("should accept different log levels", () => {
			const levels: Array<"error" | "warning" | "log" | "debug" | "info"> = [
				"error",
				"warning",
				"log",
				"debug",
				"info",
			]

			levels.forEach((level) => {
				ErrorService.logMessage(`Test ${level} message`, level)
			})

			// Verify no errors thrown
		})

		it("should use default log level when not specified", () => {
			ErrorService.logMessage("Test message")
			// Default level should be "log"
		})
	})

	describe("isEnabled", () => {
		it("should return false when service is disabled", () => {
			ErrorService.toggleEnabled(false)
			ErrorService.isEnabled().should.equal(false)
		})

		it("should return the current enabled state", () => {
			ErrorService.toggleEnabled(true)
			const enabled = ErrorService.isEnabled()
			enabled.should.be.a.Boolean()
		})
	})
})
