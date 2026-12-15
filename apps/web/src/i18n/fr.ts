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
  },
  library: {
    title: 'Mes CV',
    count: {
      one: '{count} document · le CV de base et ses variantes par candidature',
      other: '{count} documents · le CV de base et ses variantes par candidature'
    },
    newCv: 'Nouveau CV',
    creating: 'Création…',
    loading: 'Chargement des CV…',
    createFailedTitle: 'CV non créé',
    createFailedMessage: 'Le serveur n’a pas répondu. Ta bibliothèque n’a pas changé.',
    networkError: 'Le serveur ne répond pas. Tes CV ne sont pas modifiés.',
    card: {
      open: 'Ouvrir',
      openCv: 'Ouvrir {title}',
      duplicateCv: 'Dupliquer {title}',
      renameCv: 'Renommer {title}',
      deleteCv: 'Supprimer {title}',
      duplicate: 'Dupliquer',
      rename: 'Renommer',
      delete: 'Supprimer',
      base: 'CV de base',
      variant: 'Variante',
      offer: 'Offre · {detail}',
      pastedText: 'texte collé',
      noOffer: 'Aucune offre'
    },
    empty: {
      none: 'Aucun CV pour l’instant.',
      title: 'Commence par ton CV de base',
      body: 'Il sert de point de départ à chaque variante. Tu peux le composer toi-même ou laisser l’agent le recréer depuis une capture.',
      askAgent: 'Demander à l’agent',
      askAgentBody: 'Joins une capture de ton CV actuel dans Claude Code ou Codex.',
      blank: 'Créer un CV vide',
      blankBody: 'Ajoute les sections une à une dans l’éditeur.'
    },
    duplicate: {
      title: 'Créer une variante',
      intro: 'Copie indépendante de « {title} ». Colle l’offre visée pour garder la trace de la candidature.',
      company: 'Entreprise',
      role: 'Poste',
      link: 'Lien de l’offre (facultatif)',
      text: 'Texte de l’offre',
      variantTitle: 'Titre de la variante',
      copyOf: 'Copie de {title}',
      textRequired: 'Colle le texte de l’offre, ou vide les autres champs.',
      done: 'Variante indépendante créée',
      pending: 'Création…',
      submit: 'Créer la variante'
    },
    rename: {
      title: 'Renommer le CV',
      field: 'Titre',
      submit: 'Renommer',
      required: 'Donne un titre à ce CV.',
      done: 'CV renommé'
    },
    delete: {
      keepTitle: 'Garder le CV de base',
      keepBody: {
        one: 'Le CV de base sert de point de départ à tes {count} variante. Supprime d’abord les variantes, ou duplique-le avant.',
        other: 'Le CV de base sert de point de départ à tes {count} variantes. Supprime d’abord les variantes, ou duplique-le avant.'
      },
      understood: 'Compris',
      title: 'Supprimer « {title} » ?',
      revisions: {
        one: 'Sa révision et son PDF seront supprimés.',
        other: 'Ses {count} révisions et leurs PDF seront supprimés.'
      },
      baseUntouched: 'Le CV de base n’est pas touché.',
      done: 'CV supprimé'
    }
  },
  cv: {
    notFound: {
      documentTitle: 'CV introuvable · flowcv',
      title: 'Ce CV est introuvable',
      body: 'Il a peut-être été supprimé, ou le lien ne correspond à aucun de tes CV.',
      back: 'Retour à la bibliothèque'
    },
    loading: 'Chargement du CV…'
  },
  editor: {
    tabs: { content: 'Contenu', layout: 'Mise en page', offer: 'Offre' },
    back: 'Retour à la bibliothèque',
    unsaved: 'Modifications non enregistrées',
    history: 'Historique',
    saving: 'Enregistrement…',
    saved: 'Enregistré',
    pdf: 'PDF',
    panel: 'Panneau de l’éditeur',
    preview: 'Aperçu',
    revisionSaved: 'Révision {number} enregistrée',
    revisionNotSaved: 'Révision non enregistrée',
    conflict: {
      otherSession: 'Une autre session',
      headline: '{who} a enregistré la révision {number} pendant que tu modifiais.',
      body: 'Enregistrer créera une nouvelle révision par-dessus, sans l’effacer.',
      reload: 'Recharger',
      saveAnyway: 'Enregistrer quand même'
    },
    readingOrder: 'Ordre de lecture du PDF : en-tête, colonne principale, colonne latérale',
    overflow: 'Déborde sur {count} pages',
    onePage: '{format} · 1 page',
    extractedText: 'Texte extrait',
    leave: {
      title: 'Quitter sans enregistrer ?',
      body: 'Tes modifications depuis la révision {number} seront perdues.',
      stay: 'Rester',
      confirm: 'Quitter sans enregistrer'
    },
    export: {
      title: 'Télécharger le PDF',
      generatingTitle: 'Génération du PDF…',
      revision: 'Révision {number}',
      unsavedWarning: 'Tes modifications non enregistrées ne sont pas dans ce PDF.',
      saveFirst: 'Enregistrer d’abord',
      generating: 'Génération sur le serveur…',
      failed: 'Le PDF n’a pas pu être généré. {reason}',
      onePage: '1 page',
      note: 'Généré sur le serveur à partir de cette révision : texte sélectionnable, polices intégrées. Le même fichier reste disponible même si le modèle évolue.',
      extracted: 'Texte extrait du PDF',
      empty: 'Aucun texte : le CV est vide.',
      download: 'Télécharger'
    },
    content: {
      header: 'En-tête',
      name: 'Nom',
      role: 'Titre',
      contacts: 'Coordonnées, une par ligne',
      untitled: 'Section sans titre',
      main: 'principale',
      side: 'latérale',
      moveUp: 'Monter {title}',
      moveDown: 'Descendre {title}',
      hide: 'Masquer {title}',
      show: 'Afficher {title}',
      sectionTitle: 'Titre de section',
      column: 'Colonne',
      columnMain: 'Principale',
      columnSide: 'Latérale',
      addItem: 'Ajouter un élément',
      removeSection: 'Supprimer la section',
      addSection: 'Ajouter une section',
      newSectionTitle: 'Nouvelle section',
      itemHeading: 'Intitulé',
      itemSubtitle: 'Sous-titre',
      itemDates: 'Dates',
      itemPlace: 'Lieu',
      itemText: 'Texte',
      itemBullets: 'Puces, une par ligne',
      removeItem: 'Retirer cet élément',
      presets: {
        profile: 'Profil',
        experience: 'Expériences',
        education: 'Formation',
        skills: 'Compétences',
        projects: 'Projets',
        languages: 'Langues',
        certifications: 'Certifications',
        interests: 'Centres d’intérêt',
        free: 'Section libre'
      }
    },
    layout: {
      labels: {
        fmt: 'Format',
        cols: 'Colonnes',
        font: 'Police',
        base: 'Taille du texte',
        name: 'Taille du nom',
        head: 'Taille des titres',
        lh: 'Interligne',
        mx: 'Marges gauche et droite',
        my: 'Marges haut et bas',
        gap: 'Espace entre éléments',
        datePos: 'Position des dates',
        hStyle: 'Style des titres',
        caps: 'Majuscules',
        accent: 'Couleur',
        align: 'Alignement de l’en-tête',
        photo: 'Photo'
      },
      document: 'Document',
      pageFormat: 'Format de page',
      columns: 'Colonnes',
      oneColumn: 'Une colonne',
      twoColumns: 'Deux colonnes',
      atsHint: 'Le modèle à une colonne garde l’ordre de lecture le plus sûr pour les ATS.',
      typography: 'Typographie',
      font: 'Police',
      spacing: 'Espacements',
      entries: 'Entrées',
      datesAndPlace: 'Dates et lieu',
      datesBelow: 'Sous l’intitulé',
      datesRight: 'À droite',
      sectionTitles: 'Titres de section',
      line: 'Filet',
      fill: 'Fond',
      plain: 'Simple',
      normal: 'Normal',
      caps: 'Majuscules',
      color: 'Couleur',
      accentGroup: 'Couleur d’accent',
      accents: { ink: 'Encre', sand: 'Sable', slate: 'Ardoise', fir: 'Sapin', burgundy: 'Bordeaux' },
      header: 'En-tête',
      alignLeft: 'Aligné à gauche',
      alignCenter: 'Centré',
      withPhoto: 'Avec photo',
      withoutPhoto: 'Sans photo'
    },
    offer: {
      company: 'Entreprise',
      role: 'Poste',
      link: 'Lien de l’offre (facultatif)',
      text: 'Texte de l’offre',
      textRequired: 'Colle le texte de l’offre.',
      updated: 'Offre mise à jour',
      linked: 'Offre liée',
      editTitle: 'Modifier l’offre',
      linkTitle: 'Lier une offre',
      saveOffer: 'Enregistrer l’offre',
      linkOffer: 'Lier l’offre',
      noneTitle: 'Aucune offre liée',
      baseBody: 'C’est ton CV de base. Duplique-le depuis la bibliothèque pour créer une variante liée à une candidature.',
      goLibrary: 'Aller à la bibliothèque',
      pasteBody: 'Colle le texte de l’offre pour garder la trace de la candidature.',
      linkedLabel: 'Offre liée',
      savedTitle: 'Offre enregistrée',
      roleUnknown: 'Poste non précisé',
      edit: 'Modifier l’offre'
    }
  }
}

export type Messages = import('./translate').Widen<typeof fr>
