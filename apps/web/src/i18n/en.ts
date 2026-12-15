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
  },
  library: {
    title: 'My CVs',
    count: {
      one: '{count} document · the base CV and its variants for each application',
      other: '{count} documents · the base CV and its variants for each application'
    },
    newCv: 'New CV',
    creating: 'Creating…',
    loading: 'Loading CVs…',
    createFailedTitle: 'CV not created',
    createFailedMessage: 'The server did not respond. Your library has not changed.',
    networkError: 'The server is not responding. Your CVs are unchanged.',
    card: {
      open: 'Open',
      openCv: 'Open {title}',
      duplicateCv: 'Duplicate {title}',
      renameCv: 'Rename {title}',
      deleteCv: 'Delete {title}',
      duplicate: 'Duplicate',
      rename: 'Rename',
      delete: 'Delete',
      base: 'Base CV',
      variant: 'Variant',
      offer: 'Offer · {detail}',
      pastedText: 'pasted text',
      noOffer: 'No offer'
    },
    empty: {
      none: 'No CV yet.',
      title: 'Start with your base CV',
      body: 'It is the starting point for every variant. You can write it yourself or let the agent recreate it from a screenshot.',
      askAgent: 'Ask the agent',
      askAgentBody: 'Attach a screenshot of your current CV in Claude Code or Codex.',
      blank: 'Create an empty CV',
      blankBody: 'Add the sections one by one in the editor.'
    },
    duplicate: {
      title: 'Create a variant',
      intro: 'Independent copy of “{title}”. Paste the target job offer to keep track of the application.',
      company: 'Company',
      role: 'Role',
      link: 'Offer link (optional)',
      text: 'Offer text',
      variantTitle: 'Variant title',
      copyOf: 'Copy of {title}',
      textRequired: 'Paste the offer text, or clear the other fields.',
      done: 'Independent variant created',
      pending: 'Creating…',
      submit: 'Create variant'
    },
    rename: {
      title: 'Rename CV',
      field: 'Title',
      submit: 'Rename',
      required: 'Give this CV a title.',
      done: 'CV renamed'
    },
    delete: {
      keepTitle: 'Keep the base CV',
      keepBody: {
        one: 'The base CV is the starting point for your {count} variant. Delete the variant first, or duplicate the CV beforehand.',
        other: 'The base CV is the starting point for your {count} variants. Delete the variants first, or duplicate the CV beforehand.'
      },
      understood: 'Got it',
      title: 'Delete “{title}”?',
      revisions: {
        one: 'Its revision and its PDF will be deleted.',
        other: 'Its {count} revisions and their PDFs will be deleted.'
      },
      baseUntouched: 'The base CV is not affected.',
      done: 'CV deleted'
    }
  },
  cv: {
    notFound: {
      documentTitle: 'CV not found · flowcv',
      title: 'This CV cannot be found',
      body: 'It may have been deleted, or the link does not match any of your CVs.',
      back: 'Back to the library'
    },
    loading: 'Loading CV…'
  }
}
