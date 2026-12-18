// Keep an already loaded workspace visible during background session refresh.
// Profiles are usable only for the identity that loaded them.
export function accountView<T extends { id: string }>(state: {
  userId?: string;
  profile: T | null;
  initialized: boolean;
  pending: boolean;
  error: string;
  needsOnboarding: boolean;
}) {
  const profile = state.profile?.id === state.userId ? state.profile : null;
  return {
    profile,
    loading: !state.initialized || Boolean(state.userId && !profile && state.pending),
    error: profile ? "" : state.error,
    needsOnboarding: Boolean(state.userId && !profile && state.needsOnboarding),
  };
}
