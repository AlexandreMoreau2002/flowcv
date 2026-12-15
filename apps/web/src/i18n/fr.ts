export const fr = {
  common: {
    save: 'Enregistrer',
    cancel: 'Annuler',
    close: 'Fermer',
    delete: 'Supprimer',
    retry: 'Réessayer',
    loading: 'Chargement…'
  },
  nav: {
    library: 'Bibliothèque',
    data: 'Data',
    account: 'Compte',
    myAccount: 'Mon compte',
    logout: 'Se déconnecter'
  },
  errors: {
    network: 'Le serveur ne répond pas',
    unknown: 'Une erreur est survenue',
    internal: 'Une erreur interne est survenue',
    invalidInput: 'Données invalides',
    cvNotFound: 'Ce CV est introuvable',
    revisionNotFound: 'Cette révision est introuvable',
    passwordTooShort: 'Le mot de passe doit contenir au moins 5 caractères',
    titleRequired: 'Le titre est obligatoire',
    offerTextRequired: 'Le texte de l’offre est obligatoire',
    invalidCvDocument: 'Le document du CV est invalide',
    sessionRequired: 'Une session valide est requise',
    invalidAgentToken: 'Le jeton agent est invalide ou révoqué',
    agentTokenRequired: 'Un jeton agent est requis',
    staleRevision: 'Une autre session a enregistré une révision plus récente.',
    invalidResetLink: 'Ce lien n’est plus valable. Demande un nouveau lien.',
    wrongCurrentPassword: 'Le mot de passe actuel est incorrect',
    invalidAgentClient: 'Le client agent est invalide',
    wrongCredentials: 'E-mail ou mot de passe incorrect',
    accessNotFound: 'Cet accès est introuvable',
    baseCvHasVariants: 'Le CV de base sert de point de départ à tes variantes. Supprime d’abord les variantes.',
    emailTaken: 'Cette adresse e-mail est déjà utilisée'
  },
  author: {
    me: 'Alexandre'
  },
  loader: {
    opening: 'Ouverture de ta bibliothèque…'
  },
  pageError: {
    hint: 'Tes données ne sont pas perdues. Vérifie que le serveur local est démarré.',
    failedAt: 'Échec à {time} · nouvel essai automatique dans 30 s'
  },
  password: {
    minimum: '{min} caractères minimum.',
    missing: { one: 'Il manque {count} caractère.', other: 'Il manque {count} caractères.' },
    strong: 'Fort',
    medium: 'Moyen',
    weak: 'Faible',
    accepted: 'accepté',
    weakHint: 'Ajoute des chiffres ou des symboles.'
  },
  auth: {
    login: {
      title: 'Connexion',
      submit: 'Se connecter',
      createLink: 'Créer un compte',
      forgotLink: 'Mot de passe oublié'
    },
    signup: {
      title: 'Créer un compte',
      submit: 'Créer mon compte',
      loginLink: 'Se connecter'
    },
    pitch: {
      title: 'Un CV de base,',
      titleEnd: 'une variante par offre.',
      body: 'L’agent prépare la variante depuis ta session cloud, tu relis l’aperçu et tu récupères le PDF exact, même des semaines plus tard.'
    },
    email: 'Adresse e-mail',
    password: 'Mot de passe',
    hidePassword: 'Masquer le mot de passe',
    showPassword: 'Afficher le mot de passe',
    backToLogin: 'Retour à la connexion',
    forgot: {
      title: 'Mot de passe oublié',
      pitchTitle: 'Retrouve ton accès,',
      pitchTitleEnd: 'reprends ton élan.',
      pitchBody: 'Le lien de réinitialisation s’affiche dans la console du serveur local.',
      intro: 'Saisis ton adresse e-mail pour recevoir un lien de réinitialisation.',
      sent: 'Si un compte correspond à cette adresse, un lien de réinitialisation a été créé.',
      sentHint: 'Si ton compte existe, ouvre le lien affiché par le serveur.',
      pending: 'Demande en cours…',
      submit: 'Demander un lien'
    },
    reset: {
      title: 'Nouveau mot de passe',
      pitchTitle: 'Un nouveau mot de passe,',
      pitchTitleEnd: 'et c’est reparti.',
      pitchBody: 'Choisis un mot de passe d’au moins cinq caractères pour protéger ton compte.',
      done: 'Ton mot de passe a été réinitialisé.',
      pending: 'Enregistrement…',
      submit: 'Enregistrer le mot de passe',
      newLink: 'Demander un nouveau lien'
    }
  }
}

export type Messages = import('./translate').Widen<typeof fr>
