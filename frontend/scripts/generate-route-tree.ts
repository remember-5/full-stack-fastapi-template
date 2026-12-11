import * as fs from "node:fs/promises"
import { relative } from "node:path"
import { Generator, getConfig } from "@tanstack/router-generator"

const root = process.cwd()
const config = getConfig({}, root)

await new Generator({
  config,
  root,
  fs: {
    chmod: fs.chmod,
    chown: fs.chown,
    writeFile: fs.writeFile,
    async stat(filePath) {
      const { mtimeMs, mode, uid, gid } = await fs.stat(filePath, {
        bigint: true,
      })
      return { mtimeMs, mode: Number(mode), uid: Number(uid), gid: Number(gid) }
    },
    async readFile(filePath) {
      try {
        const file = await fs.open(filePath, "r")
        try {
          const stat = await file.stat({ bigint: true })
          const fileContent = await file.readFile("utf8")
          return { stat, fileContent }
        } finally {
          await file.close()
        }
      } catch (error) {
        if (
          error instanceof Error &&
          "code" in error &&
          error.code === "ENOENT"
        ) {
          return "file-not-existing"
        }
        throw error
      }
    },
    async rename(temporaryPath, destination) {
      // The generator uses temporary files for both the tree and route edits.
      if (destination !== config.generatedRouteTree) {
        await fs.rm(temporaryPath, { force: true })
        throw new Error(
          `Route source ${relative(root, destination)} needs updating. Fix the route declaration or run bun dev to apply the update.`,
        )
      }
      await fs.rename(temporaryPath, destination)
    },
  },
}).run()
