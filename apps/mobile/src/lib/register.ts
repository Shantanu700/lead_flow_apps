import { create } from "zustand"

type Draft = { name: string; email: string; emailError: string }

/** What the register steps have collected so far. `emailError`: the API turned the email down at the last step, so
 *  step 1 shows why. The password never leaves its own step. */
export const useRegister = create<Draft & { set: (patch: Partial<Draft>) => void; reset: () => void }>((set) => ({
  name: "",
  email: "",
  emailError: "",
  set: (patch) => set(patch),
  reset: () => set({ name: "", email: "", emailError: "" }),
}))
