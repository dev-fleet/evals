import Docker from "dockerode";
import { createReadStream } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { DockerRunOptions } from "./types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, "..");

const IMAGE_NAME = "eval-cc-runner";
const docker = new Docker();

/**
 * Build the Docker image from the project's Dockerfile
 */
export async function buildImage(): Promise<void> {
  console.log("Building Docker image...");

  const buildContext = PROJECT_ROOT;

  const stream = await docker.buildImage(
    {
      context: buildContext,
      src: ["Dockerfile", "docker-entrypoint.sh"],
    },
    {
      t: IMAGE_NAME,
      dockerfile: "Dockerfile",
    }
  );

  // Stream build output
  await new Promise<void>((resolve, reject) => {
    docker.modem.followProgress(
      stream,
      (err, result) => {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      },
      (event) => {
        if (event.stream) {
          process.stdout.write(event.stream);
        }
        if (event.error) {
          console.error("Build error:", event.error);
        }
      }
    );
  });

  console.log("Docker image built successfully.");
}

/**
 * Check if the Docker image exists
 */
export async function imageExists(): Promise<boolean> {
  try {
    await docker.getImage(IMAGE_NAME).inspect();
    return true;
  } catch {
    return false;
  }
}

/**
 * Run the Docker container with the specified options
 */
export async function runContainer(options: DockerRunOptions): Promise<void> {
  const { repository, prNumber, promptContent, githubToken, anthropicApiKey } =
    options;

  console.log(`\nStarting container for ${repository} PR #${prNumber}...`);

  // Create the container
  const container = await docker.createContainer({
    Image: IMAGE_NAME,
    Cmd: [repository, String(prNumber)],
    Env: [
      `GITHUB_TOKEN=${githubToken}`,
      `ANTHROPIC_API_KEY=${anthropicApiKey}`,
      `PROMPT_CONTENT=${promptContent}`,
    ],
    Tty: false,
    AttachStdout: true,
    AttachStderr: true,
    HostConfig: {
      AutoRemove: true,
    },
  });

  // Attach to container streams
  const stream = await container.attach({
    stream: true,
    stdout: true,
    stderr: true,
  });

  // Pipe container output to process stdout/stderr
  container.modem.demuxStream(stream, process.stdout, process.stderr);

  // Start the container
  await container.start();

  // Wait for container to finish
  const result = await container.wait();

  if (result.StatusCode !== 0) {
    throw new Error(`Container exited with code ${result.StatusCode}`);
  }

  console.log("\nContainer finished successfully.");
}

/**
 * Ensure the Docker image is built and run the container
 */
export async function runEvaluation(options: DockerRunOptions): Promise<void> {
  // Build image if it doesn't exist or rebuild is requested
  if (options.rebuild) {
    console.log("Rebuild requested.");
    await buildImage();
  } else if (!(await imageExists())) {
    await buildImage();
  } else {
    console.log("Using existing Docker image. Use --rebuild to force rebuild.");
  }

  // Run the container
  await runContainer(options);
}

