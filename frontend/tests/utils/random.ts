import { randomBytes, randomUUID } from "node:crypto"

export const randomEmail = () => `test_${randomUUID()}@example.com`

export const randomUsername = () => `user_${randomBytes(6).toString("hex")}`

export const randomPassword = () => randomUUID()
