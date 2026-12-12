import { usersRegisterUser } from "../../src/client"
import { unwrapData } from "../../src/lib/api-client"
import { apiBaseUrl } from "../config"
import { randomUsername } from "./random"

export const createUser = async ({
  email,
  password,
}: {
  email: string
  password: string
}) => {
  const response = await usersRegisterUser(
    {
      userRegister: {
        email,
        username: randomUsername(),
        password,
        full_name: "Test User",
      },
    },
    { baseURL: apiBaseUrl },
  )
  return unwrapData(response)
}
