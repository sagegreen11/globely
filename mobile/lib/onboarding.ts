const USERNAME_PATTERN = /^[a-z0-9_]{3,24}$/;

export const ONBOARDING_STEPS = [
  "welcome",
  "identity",
  "photo",
  "bio",
  "preferences",
  "trip",
] as const;

export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

export const OPTIONAL_ONBOARDING_STEPS: OnboardingStep[] = [
  "photo",
  "bio",
  "preferences",
  "trip",
];

export function nextOnboardingStep(step: OnboardingStep): OnboardingStep | null {
  const index = ONBOARDING_STEPS.indexOf(step);
  return ONBOARDING_STEPS[index + 1] ?? null;
}

export function previousOnboardingStep(step: OnboardingStep): OnboardingStep | null {
  const index = ONBOARDING_STEPS.indexOf(step);
  return index > 0 ? ONBOARDING_STEPS[index - 1] : null;
}

export function isOptionalOnboardingStep(step: OnboardingStep): boolean {
  return OPTIONAL_ONBOARDING_STEPS.includes(step);
}

export function startingOnboardingStep(onboarded: boolean): OnboardingStep {
  return onboarded ? "preferences" : "welcome";
}

export function validateOnboardingIdentity(displayName: string, username: string): string | null {
  if (!displayName.trim()) return "Enter a display name, or skip to keep the one already on your profile.";
  if (!USERNAME_PATTERN.test(username.trim().toLowerCase())) {
    return "Username must be 3–24 letters, numbers, or underscores.";
  }
  return null;
}

export function onboardingStepLabel(step: OnboardingStep): string {
  const index = ONBOARDING_STEPS.indexOf(step) + 1;
  return `Step ${index} of ${ONBOARDING_STEPS.length}`;
}
