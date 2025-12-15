#!/usr/bin/env node

import { Command } from "commander";
import { resolve } from "node:path";
import { loadConfig, loadPrompt } from "./config.js";
import { runEvaluation } from "./docker.js";
import type { CliOptions } from "./types.js";

const program = new Command();

program
  .name("eval-cc")
  .description(
    "Run Claude Code against a GitHub PR inside a Docker sandbox"
  )
  .version("1.0.0")
  .requiredOption("-p, --prompt <path>", "Path to the prompt file")
  .requiredOption("--pr <number>", "PR number to checkout", parseInt)
  .option(
    "-c, --config <path>",
    "Path to config file",
    ".eval-cc.json"
  )
  .option(
    "-r, --rebuild",
    "Force rebuild of Docker image",
    false
  )
  .action(async (options: CliOptions) => {
    try {
      // Resolve paths
      const configPath = resolve(process.cwd(), options.config);
      const promptPath = resolve(process.cwd(), options.prompt);

      console.log("eval-cc - Claude Code PR Evaluator");
      console.log("===================================\n");

      // Load configuration
      console.log(`Loading config from: ${configPath}`);
      const config = await loadConfig(configPath);
      console.log(`Repository: ${config.repository}`);
      console.log(`PR: #${options.pr}\n`);

      // Load prompt
      console.log(`Loading prompt from: ${promptPath}`);
      const promptContent = await loadPrompt(promptPath);
      console.log(`Prompt loaded (${promptContent.length} characters)\n`);

      // Run evaluation
      await runEvaluation({
        repository: config.repository,
        prNumber: options.pr,
        promptContent,
        githubToken: config.githubToken,
        anthropicApiKey: config.anthropicApiKey,
        rebuild: options.rebuild,
      });

      console.log("\nEvaluation completed successfully!");
      process.exit(0);
    } catch (error) {
      console.error(
        "\nError:",
        error instanceof Error ? error.message : String(error)
      );
      process.exit(1);
    }
  });

program.parse();

