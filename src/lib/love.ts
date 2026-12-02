const NAMES = ["Bebi", "Love", "My Love", "My Wife"];

export const petName = () => NAMES[Math.floor(Math.random() * NAMES.length)];

export function greeting(hour: number) {
  if (hour >= 5 && hour < 12) return { hello: "Good morning", note: "Don't forget breakfast before you study." };
  if (hour >= 12 && hour < 18) return { hello: "Good afternoon", note: "Drink some water, then let's review." };
  if (hour >= 18 && hour < 22) return { hello: "Good evening", note: "I hope your day was kind to you." };
  return { hello: "Up late", note: "It's late night. Study a little, then please rest." };
}

/** Set at sign-in so the welcome popup shows once per login. */
export const WELCOME_KEY = "pinky-welcome";
