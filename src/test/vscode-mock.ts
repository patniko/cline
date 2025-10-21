// Mock VSCode API for unit tests
export const env = {
	machineId: "test-machine-id",
	appName: "Visual Studio Code - Test",
	appRoot: "/test/app",
	language: "en",
	sessionId: "test-session-id",
	remoteName: undefined,
	shell: "/bin/bash",
	uiKind: 1, // UIKind.Desktop
	clipboard: {
		readText: async () => "",
		writeText: async (value: string) => {},
	},
	openExternal: async (target: any) => true,
	asExternalUri: async (target: any) => target,
	logLevel: 2, // LogLevel.Info
	onDidChangeLogLevel: {
		event: () => {},
	},
}

export const workspace = {
	getConfiguration: (section?: string) => ({
		get: (key: string, defaultValue?: any) => {
			// Mock telemetry configuration
			if (section === "telemetry" && key === "telemetryLevel") {
				return "all"
			}
			if (section === "cline.modelSettings.o3Mini" && key === "reasoningEffort") {
				return "medium"
			}
			if (section === "cline" && key === "mcpMarketplace.enabled") {
				return true
			}
			return defaultValue
		},
		has: (key: string) => false,
		inspect: (key: string) => undefined,
		update: async (key: string, value: any) => {},
	}),
	onDidChangeConfiguration: () => ({ dispose: () => {} }),
	workspaceFolders: undefined,
	name: undefined,
	fs: {
		readFile: async () => new Uint8Array(),
		writeFile: async () => {},
		delete: async () => {},
		createDirectory: async () => {},
		readDirectory: async () => [],
		stat: async () => ({
			type: 1,
			ctime: 0,
			mtime: 0,
			size: 0,
		}),
	},
}

export const Uri = {
	file: (path: string) => ({ fsPath: path, scheme: "file", path }),
	parse: (value: string) => ({ fsPath: value, scheme: "file", path: value }),
}

export const window = {
	createOutputChannel: (name: string) => ({
		name,
		append: (value: string) => {},
		appendLine: (value: string) => {},
		clear: () => {},
		show: () => {},
		hide: () => {},
		dispose: () => {},
	}),
	showInformationMessage: async (message: string, ...items: any[]) => undefined,
	showWarningMessage: async (message: string, ...items: any[]) => undefined,
	showErrorMessage: async (message: string, ...items: any[]) => undefined,
}

export {}
