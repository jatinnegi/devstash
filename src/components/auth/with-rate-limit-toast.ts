import { toast } from "sonner";

interface RateLimitState {
  rateLimitError?: string;
}

/** Wraps a form action for `useActionState` so a rate limit error is shown as a toast. */
export function withRateLimitToast<State extends RateLimitState>(
  action: (prevState: State | undefined, formData: FormData) => Promise<State>,
) {
  return async (prevState: State | undefined, formData: FormData) => {
    const state = await action(prevState, formData);
    if (state?.rateLimitError) {
      toast.error(state.rateLimitError);
    }
    return state;
  };
}
