const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_BYTES = 72;

const PASSWORD_REQUIREMENTS = `At least ${MIN_PASSWORD_LENGTH} characters, with a letter and a number.`;

// Mirrors the backend's signup rules so the form can refuse a password before
// the request. Length counts code points, as Go's utf8.RuneCountInString does;
// the cap counts bytes because bcrypt does.
function newPasswordProblem(password: string): string | null {
  if ([...password].length < MIN_PASSWORD_LENGTH || !/\p{L}/u.test(password) || !/\p{Nd}/u.test(password)) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters and include a letter and a number.`;
  }
  if (new Blob([password]).size > MAX_PASSWORD_BYTES) {
    return `Password must be at most ${MAX_PASSWORD_BYTES} bytes.`;
  }
  return null;
}

export { newPasswordProblem, PASSWORD_REQUIREMENTS };
