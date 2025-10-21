import { describe, it } from "mocha"
import "should"
import { combineCommandSequences, COMMAND_OUTPUT_STRING } from "../combineCommandSequences"
import { ClineMessage } from "../ExtensionMessage"

describe("combineCommandSequences", () => {
	it("should combine command with single command_output", () => {
		const messages: ClineMessage[] = [
			{ type: "ask", ask: "command", text: "ls", ts: 1000 },
			{ type: "ask", ask: "command_output", text: "file1.txt", ts: 1001 },
		]

		const result = combineCommandSequences(messages)

		result.should.have.length(1)
		result[0].type.should.equal("ask")
		result[0].ask!.should.equal("command")
		result[0].text!.should.equal(`ls\n${COMMAND_OUTPUT_STRING}\nfile1.txt`)
	})

	it("should combine command with multiple command_outputs", () => {
		const messages: ClineMessage[] = [
			{ type: "ask", ask: "command", text: "ls", ts: 1000 },
			{ type: "ask", ask: "command_output", text: "file1.txt", ts: 1001 },
			{ type: "ask", ask: "command_output", text: "file2.txt", ts: 1002 },
			{ type: "ask", ask: "command_output", text: "file3.txt", ts: 1003 },
		]

		const result = combineCommandSequences(messages)

		result.should.have.length(1)
		result[0].text!.should.equal(`ls\n${COMMAND_OUTPUT_STRING}\nfile1.txt\nfile2.txt\nfile3.txt`)
	})

	it("should handle multiple command sequences", () => {
		const messages: ClineMessage[] = [
			{ type: "ask", ask: "command", text: "ls", ts: 1000 },
			{ type: "ask", ask: "command_output", text: "file1.txt", ts: 1001 },
			{ type: "ask", ask: "command", text: "pwd", ts: 2000 },
			{ type: "ask", ask: "command_output", text: "/home/user", ts: 2001 },
		]

		const result = combineCommandSequences(messages)

		result.should.have.length(2)
		result[0].text!.should.equal(`ls\n${COMMAND_OUTPUT_STRING}\nfile1.txt`)
		result[1].text!.should.equal(`pwd\n${COMMAND_OUTPUT_STRING}\n/home/user`)
	})

	it("should handle command without output", () => {
		const messages: ClineMessage[] = [
			{ type: "ask", ask: "command", text: "echo hello", ts: 1000 },
		]

		const result = combineCommandSequences(messages)

		result.should.have.length(1)
		result[0].text!.should.equal("echo hello")
	})

	it("should handle empty command_output", () => {
		const messages: ClineMessage[] = [
			{ type: "ask", ask: "command", text: "true", ts: 1000 },
			{ type: "ask", ask: "command_output", text: "", ts: 1001 },
		]

		const result = combineCommandSequences(messages)

		result.should.have.length(1)
		// Empty output should still add the Output: prefix but no additional content
		result[0].text!.should.equal(`true\n${COMMAND_OUTPUT_STRING}`)
	})

	it("should handle 'say' type messages", () => {
		const messages: ClineMessage[] = [
			{ type: "say", say: "command", text: "ls", ts: 1000 },
			{ type: "say", say: "command_output", text: "file1.txt", ts: 1001 },
		]

		const result = combineCommandSequences(messages)

		result.should.have.length(1)
		result[0].type.should.equal("say")
		result[0].say!.should.equal("command")
		result[0].text!.should.equal(`ls\n${COMMAND_OUTPUT_STRING}\nfile1.txt`)
	})

	it("should preserve non-command messages", () => {
		const messages: ClineMessage[] = [
			{ type: "say", say: "text", text: "Hello", ts: 500 },
			{ type: "ask", ask: "command", text: "ls", ts: 1000 },
			{ type: "ask", ask: "command_output", text: "file1.txt", ts: 1001 },
			{ type: "say", say: "text", text: "Done", ts: 1500 },
		]

		const result = combineCommandSequences(messages)

		result.should.have.length(3)
		result[0].say!.should.equal("text")
		result[0].text!.should.equal("Hello")
		result[1].ask!.should.equal("command")
		result[2].say!.should.equal("text")
		result[2].text!.should.equal("Done")
	})

	it("should handle mixed ask and say command sequences", () => {
		const messages: ClineMessage[] = [
			{ type: "ask", ask: "command", text: "ls", ts: 1000 },
			{ type: "say", say: "command_output", text: "file1.txt", ts: 1001 },
		]

		const result = combineCommandSequences(messages)

		result.should.have.length(1)
		result[0].text!.should.equal(`ls\n${COMMAND_OUTPUT_STRING}\nfile1.txt`)
	})

	it("should handle empty messages array", () => {
		const messages: ClineMessage[] = []

		const result = combineCommandSequences(messages)

		result.should.be.an.Array()
		result.should.have.length(0)
	})

	it("should preserve message properties besides text", () => {
		const messages: ClineMessage[] = [
			{ type: "ask", ask: "command", text: "ls", ts: 1000, partial: true } as any,
			{ type: "ask", ask: "command_output", text: "file1.txt", ts: 1001 },
		]

		const result = combineCommandSequences(messages)

		result.should.have.length(1)
		result[0].should.have.property("partial")
		;(result[0] as any).partial.should.equal(true)
	})
})
