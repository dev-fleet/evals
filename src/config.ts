import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import type { Config } from "./types.js";

/**
 * Partial config from file (all fields optional)
 */
interface PartialConfig {
  repository?: string;
  githubToken?: string;
  anthropicApiKey?: string;
}

/**
 * Load configuration from a JSON file and merge with environment variables.
 * Environment variables take precedence over config file values.
 *
 * @param configPath - Path to the JSON config file
 * @returns Validated configuration object
 * @throws Error if required fields are missing or file is invalid
 */
export async function loadConfig(configPath: string): Promise<Config> {
  let fileConfig: PartialConfig = {};

  // Load config file if it exists
  if (existsSync(configPath)) {
    try {
      const content = await readFile(configPath, "utf-8");
      fileConfig = JSON.parse(content) as PartialConfig;
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new Error(`Invalid JSON in config file: ${configPath}`);
      }
      throw error;
    }
  } else {
    console.warn(`Config file not found: ${configPath}`);
  }

  // Merge with environment variables (env vars take precedence)
  const config: Config = {
    repository: fileConfig.repository ?? "",
    githubToken: process.env.GITHUB_TOKEN ?? fileConfig.githubToken ?? "",
    anthropicApiKey:
      process.env.ANTHROPIC_API_KEY ?? fileConfig.anthropicApiKey ?? "",
  };

  // Validate required fields
  const errors: string[] = [];

  if (!config.repository) {
    errors.push('Missing required field: "repository" in config file');
  }

  if (!config.githubToken) {
    errors.push(
      "Missing GitHub token. Set GITHUB_TOKEN env var or githubToken in config file"
    );
  }

  if (!config.anthropicApiKey) {
    errors.push(
      "Missing Anthropic API key. Set ANTHROPIC_API_KEY env var or anthropicApiKey in config file"
    );
  }

  if (errors.length > 0) {
    throw new Error(`Configuration errors:\n  - ${errors.join("\n  - ")}`);
  }

  return config;
}

/**
 * Load prompt content from a file
 *
 * @param promptPath - Path to the prompt file
 * @returns Content of the prompt file
 * @throws Error if file doesn't exist or can't be read
 */
export async function loadPrompt(promptPath: string): Promise<string> {
  if (!existsSync(promptPath)) {
    throw new Error(`Prompt file not found: ${promptPath}`);
  }

  try {
    return await readFile(promptPath, "utf-8");
  } catch (error) {
    throw new Error(
      `Failed to read prompt file: ${promptPath}: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

