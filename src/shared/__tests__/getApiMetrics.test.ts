import { describe, it } from "mocha"
import "should"
import { getApiMetrics } from "../getApiMetrics"
import { ClineMessage } from "../ExtensionMessage"

describe("getApiMetrics", () => {
	it("should calculate metrics from single api_req_started message", () => {
		const messages: ClineMessage[] = [
			{
				type: "say",
				say: "api_req_started",
				text: JSON.stringify({
					tokensIn: 100,
					tokensOut: 50,
					cost: 0.005,
				}),
				ts: 1000,
			},
		]

		const result = getApiMetrics(messages)

		result.totalTokensIn.should.equal(100)
		result.totalTokensOut.should.equal(50)
		result.totalCost.should.equal(0.005)
	})

	it("should sum metrics from multiple messages", () => {
		const messages: ClineMessage[] = [
			{
				type: "say",
				say: "api_req_started",
				text: JSON.stringify({
					tokensIn: 100,
					tokensOut: 50,
					cost: 0.005,
				}),
				ts: 1000,
			},
			{
				type: "say",
				say: "api_req_started",
				text: JSON.stringify({
					tokensIn: 200,
					tokensOut: 100,
					cost: 0.010,
				}),
				ts: 2000,
			},
		]

		const result = getApiMetrics(messages)

		result.totalTokensIn.should.equal(300)
		result.totalTokensOut.should.equal(150)
		result.totalCost.should.equal(0.015)
	})

	it("should handle cache metrics", () => {
		const messages: ClineMessage[] = [
			{
				type: "say",
				say: "api_req_started",
				text: JSON.stringify({
					tokensIn: 100,
					tokensOut: 50,
					cacheWrites: 30,
					cacheReads: 20,
					cost: 0.005,
				}),
				ts: 1000,
			},
		]

		const result = getApiMetrics(messages)

		result.totalTokensIn.should.equal(100)
		result.totalTokensOut.should.equal(50)
		result.totalCacheWrites!.should.equal(30)
		result.totalCacheReads!.should.equal(20)
		result.totalCost.should.equal(0.005)
	})

	it("should sum cache metrics from multiple messages", () => {
		const messages: ClineMessage[] = [
			{
				type: "say",
				say: "api_req_started",
				text: JSON.stringify({
					tokensIn: 100,
					tokensOut: 50,
					cacheWrites: 30,
					cacheReads: 20,
					cost: 0.005,
				}),
				ts: 1000,
			},
			{
				type: "say",
				say: "api_req_started",
				text: JSON.stringify({
					tokensIn: 200,
					tokensOut: 100,
					cacheWrites: 40,
					cacheReads: 10,
					cost: 0.010,
				}),
				ts: 2000,
			},
		]

		const result = getApiMetrics(messages)

		result.totalCacheWrites!.should.equal(70)
		result.totalCacheReads!.should.equal(30)
	})

	it("should handle deleted_api_reqs messages", () => {
		const messages: ClineMessage[] = [
			{
				type: "say",
				say: "deleted_api_reqs",
				text: JSON.stringify({
					tokensIn: 500,
					tokensOut: 250,
					cost: 0.025,
				}),
				ts: 1000,
			},
		]

		const result = getApiMetrics(messages)

		result.totalTokensIn.should.equal(500)
		result.totalTokensOut.should.equal(250)
		result.totalCost.should.equal(0.025)
	})

	it("should handle messages with missing metrics", () => {
		const messages: ClineMessage[] = [
			{
				type: "say",
				say: "api_req_started",
				text: JSON.stringify({
					tokensIn: 100,
					// tokensOut missing
					cost: 0.005,
				}),
				ts: 1000,
			},
		]

		const result = getApiMetrics(messages)

		result.totalTokensIn.should.equal(100)
		result.totalTokensOut.should.equal(0)
		result.totalCost.should.equal(0.005)
	})

	it("should ignore non-numeric values", () => {
		const messages: ClineMessage[] = [
			{
				type: "say",
				say: "api_req_started",
				text: JSON.stringify({
					tokensIn: "not a number",
					tokensOut: 50,
					cost: "invalid",
				}),
				ts: 1000,
			},
		]

		const result = getApiMetrics(messages)

		result.totalTokensIn.should.equal(0)
		result.totalTokensOut.should.equal(50)
		result.totalCost.should.equal(0)
	})

	it("should ignore non-api messages", () => {
		const messages: ClineMessage[] = [
			{ type: "say", say: "text", text: "Hello", ts: 500 },
			{
				type: "say",
				say: "api_req_started",
				text: JSON.stringify({
					tokensIn: 100,
					tokensOut: 50,
					cost: 0.005,
				}),
				ts: 1000,
			},
			{ type: "say", say: "command", text: "ls", ts: 1500 },
		]

		const result = getApiMetrics(messages)

		result.totalTokensIn.should.equal(100)
		result.totalTokensOut.should.equal(50)
		result.totalCost.should.equal(0.005)
	})

	it("should handle empty messages array", () => {
		const messages: ClineMessage[] = []

		const result = getApiMetrics(messages)

		result.totalTokensIn.should.equal(0)
		result.totalTokensOut.should.equal(0)
		result.totalCost.should.equal(0)
		should(result.totalCacheWrites).be.undefined()
		should(result.totalCacheReads).be.undefined()
	})

	it("should handle invalid JSON gracefully", () => {
		const messages: ClineMessage[] = [
			{
				type: "say",
				say: "api_req_started",
				text: "invalid json",
				ts: 1000,
			},
		]

		const result = getApiMetrics(messages)

		// Should not throw, should return zeros
		result.totalTokensIn.should.equal(0)
		result.totalTokensOut.should.equal(0)
		result.totalCost.should.equal(0)
	})

	it("should handle messages without text field", () => {
		const messages: ClineMessage[] = [
			{
				type: "say",
				say: "api_req_started",
				ts: 1000,
			} as any,
		]

		const result = getApiMetrics(messages)

		result.totalTokensIn.should.equal(0)
		result.totalTokensOut.should.equal(0)
		result.totalCost.should.equal(0)
	})

	it("should keep cacheWrites and cacheReads undefined when not present", () => {
		const messages: ClineMessage[] = [
			{
				type: "say",
				say: "api_req_started",
				text: JSON.stringify({
					tokensIn: 100,
					tokensOut: 50,
					cost: 0.005,
				}),
				ts: 1000,
			},
		]

		const result = getApiMetrics(messages)

		should(result.totalCacheWrites).be.undefined()
		should(result.totalCacheReads).be.undefined()
	})

	it("should calculate accurate floating point costs", () => {
		const messages: ClineMessage[] = [
			{
				type: "say",
				say: "api_req_started",
				text: JSON.stringify({
					tokensIn: 100,
					tokensOut: 50,
					cost: 0.001,
				}),
				ts: 1000,
			},
			{
				type: "say",
				say: "api_req_started",
				text: JSON.stringify({
					tokensIn: 200,
					tokensOut: 100,
					cost: 0.002,
				}),
				ts: 2000,
			},
			{
				type: "say",
				say: "api_req_started",
				text: JSON.stringify({
					tokensIn: 300,
					tokensOut: 150,
					cost: 0.003,
				}),
				ts: 3000,
			},
		]

		const result = getApiMetrics(messages)

		result.totalCost.should.be.approximately(0.006, 0.0001)
	})
})
