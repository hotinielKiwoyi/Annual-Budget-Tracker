# Annual Budget Tracker

Un tableau de bord simple pour suivre ses revenus et dépenses sur une année. L’application fonctionne dans le navigateur, sans compte ni serveur de données.

## Fonctionnalités

- Résumé annuel des revenus, dépenses et du solde.
- Graphique mensuel et détail des montants par mois.
- Plafond annuel des dépenses et progression.
- Ajout, modification, suppression et filtrage des opérations.
- Navigation entre les années et affichage adapté aux petits écrans.

Les montants sont exprimés en euros. Les opérations et plafonds sont enregistrés dans le stockage local du navigateur. Ils ne sont pas synchronisés entre appareils et peuvent disparaître si le stockage du navigateur est effacé. Évitez de saisir des informations sensibles sur un appareil partagé.

## Démarrage

Ouvrez `index.html` dans un navigateur récent. Aucun paquet à installer.

Pour servir les fichiers en local, vous pouvez aussi lancer cette commande depuis le dossier du dépôt si Python est installé :

```sh
python -m http.server 8000
```

Puis ouvrez http://localhost:8000. Le stockage associé à cette adresse est distinct de celui d’une ouverture directe du fichier.

## Fichiers

- `index.html` contient la structure de la page.
- `style.css` contient la mise en page et les styles.
- `main.js` gère les opérations, les calculs et le stockage local.
- `Annual Tracker Budget.xlsx` est le classeur original, conservé dans le dépôt. L’application ne l’importe pas automatiquement.

## Contribuer

Les contributions sont les bienvenues. Ouvrez un ticket pour décrire un problème ou une amélioration. Pour proposer un changement, créez une copie du dépôt sur GitHub, travaillez sur une branche dédiée et ouvrez une pull request vers ce dépôt. Décrivez le changement et les vérifications effectuées. N’incluez pas de données financières personnelles dans les exemples ou captures.

## Licence

Ce projet est distribué sous la licence MIT. Voir [LICENSE](LICENSE).
