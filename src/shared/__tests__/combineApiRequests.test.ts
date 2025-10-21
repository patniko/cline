import { describe, it } from "mocha"
import "should"
import { combineApiRequests } from "../combineApiRequests"
import { ClineMessage } from "../ExtensionMessage"

describe("combineApiRequests", () => {
	it("should combine api_req_started and api_req_finished", () => {
		const messages: ClineMessage[] = [
			{
				type: "say",
				say: "api_req_started",
				text: JSON.stringify({ request: "GET /api/data", tokensIn: 100 }),
				ts: 1000,
			},
			{
				type: "say",
				say: "api_req_finished",
				text: JSON.stringify({ cost: 0.005, tokensOut: 50 }),
				ts: 1001,
			},
		]

		const result = combineApiRequests(messages)

		result.should.have.length(1)
		result[0].type.should.equal("say")
		result[0].say!.should.equal("api_req_started")

		const parsedText = JSON.parse(result[0].text || "{}")
		parsedText.should.have.property("request", "GET /api/data")
		parsedText.should.have.property("tokensIn", 100)
		parsedText.should.have.property("cost", 0.005)
		parsedText.should.have.property("tokensOut", 50)
	})

	it("should handle multiple api request pairs", () => {
		const messages: ClineMessage[] = [
			{
				type: "say",
				say: "api_req_started",
				text: JSON.stringify({ request: "GET /api/data1" }),
				ts: 1000,
			},
			{
				type: "say",
				say: "api_req_finished",
				text: JSON.stringify({ cost: 0.005 }),
				ts: 1001,
			},
			{
				type: "say",
				say: "api_req_started",
				text: JSON.stringify({ request: "GET /api/data2" }),
				ts: 2000,
			},
			{
				type: "say",
				say: "api_req_finished",
				text: JSON.stringify({ cost: 0.010 }),
				ts: 2001,
			},
		]

		const result = combineApiRequests(messages)

		result.should.have.length(2)

		const firstParsed = JSON.parse(result[0].text!)
		firstParsed.request.should.equal("GET /api/data1")
		firstParsed.cost.should.equal(0.005)

		const secondParsed = JSON.parse(result[1].text!)
		secondParsed.request.should.equal("GET /api/data2")
		secondParsed.cost.should.equal(0.010)
	})

	it("should preserve api_req_started when no matching api_req_finished", () => {
		const messages: ClineMessage[] = [
			{
				type: "say",
				say: "api_req_started",
				text: JSON.stringify({ request: "GET /api/data" }),
				ts: 1000,
			},
		]

		const result = combineApiRequests(messages)

		result.should.have.length(1)
		result[0].say!.should.equal("api_req_started")

		const parsedText = JSON.parse(result[0].text || "{}")
		parsedText.should.have.property("request", "GET /api/data")
		parsedText.should.not.have.property("cost")
	})

	it("should merge nested properties correctly", () => {
		const messages: ClineMessage[] = [
			{
				type: "say",
				say: "api_req_started",
				text: JSON.stringify({
					request: { method: "GET", url: "/api/data" },
					tokensIn: 100,
				}),
				ts: 1000,
			},
			{
				type: "say",
				say: "api_req_finished",
				text: JSON.stringify({
					response: { status: 200 },
					cost: 0.005,
				}),
				ts: 1001,
			},
		]

		const result = combineApiRequests(messages)

		result.should.have.length(1)

		const parsedText = JSON.parse(result[0].text!)
		parsedText.should.have.property("request")
		parsedText.should.have.property("response")
		parsedText.should.have.property("tokensIn", 100)
		parsedText.should.have.property("cost", 0.005)
	})

	it("should preserve non-api messages", () => {
		const messages: ClineMessage[] = [
			{ type: "say", say: "text", text: "Hello", ts: 500 },
			{
				type: "say",
				say: "api_req_started",
				text: JSON.stringify({ request: "GET /api/data" }),
				ts: 1000,
			},
			{
				type: "say",
				say: "api_req_finished",
				text: JSON.stringify({ cost: 0.005 }),
				ts: 1001,
			},
			{ type: "say", say: "text", text: "Done", ts: 1500 },
		]

		const result = combineApiRequests(messages)

		result.should.have.length(3)
		result[0].say!.should.equal("text")
		result[0].text!.should.equal("Hello")
		result[1].say!.should.equal("api_req_started")
		result[2].say!.should.equal("text")
		result[2].text!.should.equal("Done")
	})

	it("should handle empty text gracefully", () => {
		const messages: ClineMessage[] = [
			{
				type: "say",
				say: "api_req_started",
				text: "",
				ts: 1000,
			},
			{
				type: "say",
				say: "api_req_finished",
				text: "",
				ts: 1001,
			},
		]

		const result = combineApiRequests(messages)

		result.should.have.length(1)
		result[0].say!.should.equal("api_req_started")
	})

	it("should handle empty messages array", () => {
		const messages: ClineMessage[] = []

		const result = combineApiRequests(messages)

		result.should.be.an.Array()
		result.should.have.length(0)
	})

	it("should preserve message timestamps", () => {
		const messages: ClineMessage[] = [
			{
				type: "say",
				say: "api_req_started",
				text: JSON.stringify({ request: "GET /api/data" }),
				ts: 1234567890,
			},
			{
				type: "say",
				say: "api_req_finished",
				text: JSON.stringify({ cost: 0.005 }),
				ts: 1234567891,
			},
		]

		const result = combineApiRequests(messages)

		result.should.have.length(1)
		result[0].ts.should.equal(1234567890)
	})

	it("should handle overlapping properties with finished overwriting started", () => {
		const messages: ClineMessage[] = [
			{
				type: "say",
				say: "api_req_started",
				text: JSON.stringify({ status: "pending", tokensIn: 100 }),
				ts: 1000,
			},
			{
				type: "say",
				say: "api_req_finished",
				text: JSON.stringify({ status: "completed", cost: 0.005 }),
				ts: 1001,
			},
		]

		const result = combineApiRequests(messages)

		const parsedText = JSON.parse(result[0].text!)
		parsedText.status.should.equal("completed") // finished overwrites started
		parsedText.tokensIn.should.equal(100)
		parsedText.cost.should.equal(0.005)
	})
})
