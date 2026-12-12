// Asks the app store to show its "rate this app" card.
//
// In the browser this does nothing yet, on purpose.
// Android phase: call Capacitor's in-app review plugin here
// (for example @capacitor-community/in-app-review → InAppReview.requestReview()).
// Google Play decides whether the card actually appears and how often,
// so the game must never promise the player that something will pop up.
export async function requestReview() {
  // Intentionally empty in the browser build.
}
