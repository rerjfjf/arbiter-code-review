import "dotenv/config";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { App } from "@octokit/app";

const requiredEnv = ["APP_ID", "WEBHOOK_SECRET", "PRIVATE_KEY_PATH"];

for (const name of requiredEnv) {
  if (!process.env[name]) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
}

const privateKey = readFileSync(resolve(process.cwd(), process.env.PRIVATE_KEY_PATH), "utf8");

export const githubApp = new App({
  appId: process.env.APP_ID,
  privateKey,
  webhooks: {
    secret: process.env.WEBHOOK_SECRET,
  },
});

export async function getInstallationOctokit(installationId = process.env.INSTALLATION_ID) {
  if (!installationId) {
    throw new Error("Missing GitHub installation id");
  }

  return githubApp.getInstallationOctokit(Number(installationId));
}
