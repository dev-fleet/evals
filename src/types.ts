/**
 * Configuration loaded from .eval-cc.json
 */
export interface Config {
  /** GitHub repository in format "owner/repo" */
  repository: string;
  /** GitHub personal access token for private repos */
  githubToken: string;
  /** Anthropic API key for Claude Code */
  anthropicApiKey: string;
}

/**
 * CLI options parsed from command line arguments
 */
export interface CliOptions {
  /** Path to the prompt file */
  prompt: string;
  /** PR number to checkout */
  pr: number;
  /** Path to config file (default: .eval-cc.json) */
  config: string;
  /** Force rebuild of Docker image */
  rebuild: boolean;
}

/**
 * Options for running a Docker container
 */
export interface DockerRunOptions {
  /** GitHub repository in format "owner/repo" */
  repository: string;
  /** PR number to checkout */
  prNumber: number;
  /** Prompt content to pass to Claude Code */
  promptContent: string;
  /** GitHub token for authentication */
  githubToken: string;
  /** Anthropic API key for Claude Code */
  anthropicApiKey: string;
  /** Force rebuild of Docker image */
  rebuild: boolean;
}

