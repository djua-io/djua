# Mise en service et interventions

Les écrans suivent les modules 2 et 5 du document de définition du MVP. Ils réutilisent la navigation, les cartes KPI, les boutons, les champs, les badges, les exports et le tableau sémantique de l’application. Le panneau latéral partagé complète le composant Modal existant.

## Exécution locale

Utiliser Node.js 24 et npm, puis lancer depuis la racine du projet :

```powershell
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

- Mise en service : http://127.0.0.1:5173/mise-en-service
- Interventions : http://127.0.0.1:5173/interventions

Les deux entrées sont disponibles pour les quatre profils de démonstration. Le sélecteur de profil reste accessible depuis le compte dans la barre latérale.

## Parcours à essayer

1. Depuis un devis accepté, ouvrir « Créer le dossier ». Le devis de Martin Paluku est accepté dans les données initiales. Un devis ne peut avoir qu’un dossier de mise en service.
2. Cliquer sur une ligne pour ouvrir le dossier complet à son étape actuelle (`/mise-en-service?dossier=MES-…`). Les onglets présentent la vue d’ensemble, le devis et le système, les documents et l’historique. Affecter un installateur, une date et un créneau, puis planifier le passage. Confirmer le matériel, la disponibilité du client et l’accès avant de démarrer.
3. Renseigner les six tâches de terrain et le compte rendu pour confirmer la pose. Une mise en attente conserve les tâches, documents et l’étape interrompue ; elle permet de reprendre cette étape ou de replanifier le passage.
4. Avant la mise en service, compléter les quatre contrôles, le GPS et l’identifiant de box si l’installation en est équipée. Saisir les relevés observés, ou charger un exemple clairement identifié comme démonstration. Un responsable de shop ou un administrateur doit confirmer la validation finale. Le dossier devient alors en lecture seule et un lien ouvre l’installation correspondante dans le parc local.
5. Depuis une installation, ouvrir « Créer une intervention ». Choisir une alerte ou un signalement manuel. Une anomalie déjà suivie ouvre son ticket existant.
6. L’affectation proposée utilise la zone, la compétence, la disponibilité et une capacité maximale de quatre tickets actifs. À compatibilité égale, la charge la plus faible est prioritaire. Sans candidat, le ticket reste visible dans « À affecter ».
7. Documenter la cause confirmée et la solution avant de résoudre. Vérifier la résolution pour valider la clôture. Les tickets clôturés restent consultables en lecture seule.

La recherche, les onglets de statut, les filtres et la pagination agissent sur les dossiers affichés. Les exports utilisent les résultats filtrés. Les justificatifs acceptent des images ou des PDF, trois fichiers de 512 Ko maximum par dossier ou ticket.

## Périmètre de cette démonstration

Les dossiers et tickets sont enregistrés dans le stockage local de ce navigateur, avec leur historique et leurs justificatifs. Les données initiales sont identifiées comme données de démonstration. Les propositions de diagnostic sont des hypothèses de démonstration à confirmer ; aucun modèle IA ni matériel IoT n’est appelé.

La validation d’un dossier alimente également un registre local du parc, sans remplacer les installations de démonstration existantes. La fiche du parc reprend la navigation commune (vue d’ensemble, intégrité du kit, localisation), une grande zone principale et un rail de résumé et d’actions. Chaque onglet indique qu’aucune donnée de monitoring n’a encore été reçue. Les relevés manuels ou simulés de mise en service restent dans le dossier d’origine ; ils ne sont pas présentés comme des transmissions de monitoring. Les liens directs vers les trois onglets gardent le même client et le même dossier.

Les détails de mise en service utilisent le même composant de disposition : contenu de l’onglet dans la zone principale, prochaine étape et activité récente dans le rail de 340 px. Les colonnes se superposent sur les petits écrans. Les dossiers antérieurs sont normalisés en conservant leurs contrôles et sans fabriquer de mesures.

La création d’une installation dans un backend de monitoring, la lecture QR et l’envoi de notifications externes nécessitent les futures intégrations serveur. Aucun SMS, e-mail ou message externe n’est envoyé par ces écrans. Le contrôle de rôle reste celui de la démonstration locale ; il devra aussi être imposé côté serveur.

## Vérification

```powershell
npm run quality
```

Cette commande lance le contrôle TypeScript, les tests des règles métier et le build de production. Les règles peuvent aussi être vérifiées seules avec `npm run test:operations`.
