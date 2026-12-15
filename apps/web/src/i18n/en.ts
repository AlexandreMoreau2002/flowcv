import type { Messages } from './fr'

export const en: Messages = {
  common: { save: 'Save', cancel: 'Cancel', close: 'Close', delete: 'Delete', retry: 'Try again', loading: 'Loading…' },
  nav: { library: 'Library', data: 'Data', account: 'Account', myAccount: 'My account', logout: 'Log out' },
  errors: {
    network: 'The server is not responding',
    unknown: 'Something went wrong',
    internal: 'An internal error occurred',
    invalidInput: 'Invalid data',
    cvNotFound: 'This CV cannot be found',
    revisionNotFound: 'This revision cannot be found',
    passwordTooShort: 'The password must be at least 5 characters long',
    titleRequired: 'The title is required',
    offerTextRequired: 'The job offer text is required',
    invalidCvDocument: 'The CV document is invalid',
    sessionRequired: 'Please log in again',
    invalidAgentToken: 'The agent token is invalid or revoked',
    agentTokenRequired: 'An agent token is required',
    staleRevision: 'Another session saved a newer revision.',
    invalidResetLink: 'This link is no longer valid. Ask for a new one.',
    wrongCurrentPassword: 'The current password is incorrect',
    invalidAgentClient: 'The agent client is invalid',
    wrongCredentials: 'Wrong email or password',
    accessNotFound: 'This access cannot be found',
    baseCvHasVariants: 'The base CV is the starting point of your variants. Delete the variants first.',
    emailTaken: 'This email address is already in use'
  },
  author: { me: 'Alexandre' },
  loader: { opening: 'Opening your library…' },
  pageError: {
    hint: 'Your data is safe. Check that the local server is running.',
    failedAt: 'Failed at {time} · automatic retry in 30 s'
  },
  password: {
    minimum: '{min} characters minimum.',
    missing: { one: '{count} character missing.', other: '{count} characters missing.' },
    strong: 'Strong',
    medium: 'Fair',
    weak: 'Weak',
    accepted: 'accepted',
    weakHint: 'Add numbers or symbols.'
  },
  auth: {
    login: { title: 'Log in', submit: 'Log in', createLink: 'Create an account', forgotLink: 'Forgot password' },
    signup: { title: 'Create an account', submit: 'Create my account', loginLink: 'Log in' },
    pitch: {
      title: 'One base CV,',
      titleEnd: 'one variant per job offer.',
      body: 'The agent prepares the variant from your cloud session, you review the preview and you get the exact PDF, even weeks later.'
    },
    email: 'Email address',
    password: 'Password',
    hidePassword: 'Hide password',
    showPassword: 'Show password',
    backToLogin: 'Back to login',
    forgot: {
      title: 'Forgot password',
      pitchTitle: 'Get your access back,',
      pitchTitleEnd: 'pick up where you left off.',
      pitchBody: 'The reset link is shown in the local server console.',
      intro: 'Enter your email address to receive a reset link.',
      sent: 'If an account matches this address, a reset link has been created.',
      sentHint: 'If your account exists, open the link shown by the server.',
      pending: 'Request in progress…',
      submit: 'Request a link'
    },
    reset: {
      title: 'New password',
      pitchTitle: 'A new password,',
      pitchTitleEnd: 'and you are back on track.',
      pitchBody: 'Choose a password of at least five characters to protect your account.',
      done: 'Your password has been reset.',
      pending: 'Saving…',
      submit: 'Save password',
      newLink: 'Request a new link'
    }
  }
}
