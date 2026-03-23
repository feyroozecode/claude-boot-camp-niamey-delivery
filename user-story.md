
App de livraison Niamey
User stories MVP avec criteres d'acceptation
AlfajarSoft  |  Mars 2026  |  Version 1.0
Resume du projet
Nom du projet
App de livraison client-livreur Niamey
Stack technique
Node.js + Express.js | Next.js (PWA) | MongoDB
Nombre de user stories
12 (7 client + 5 livreur)
Ecrans MVP
7 ecrans + login OTP
Modele economique
Commission 15% par livraison
Formule tarif
500 FCFA (base) + 250 FCFA/km
Paiement
Cash a la livraison + depot mobile money manuel
Zone cible
15-20 quartiers de Niamey

Parcours client
Le client utilise l'application pour poster une demande de livraison, suivre son colis, payer, et noter le livreur. L'experience doit etre realisable en moins de 2 minutes du debut a la confirmation.
US-01 - Client
Priorite
P0 - Critique
User story
En tant que client, je veux m'inscrire avec mon numero de telephone et recevoir un code OTP par SMS pour creer mon compte.
Criteres
1. Le client saisit son numero (+227 XX XX XX XX)
2. Un code OTP a 4 chiffres est envoye par SMS
3. Le code expire apres 5 minutes
4. Apres 3 tentatives echouees, blocage de 15 minutes
5. Le client saisit son nom complet apres validation OTP
6. Un JWT est genere et stocke cote client

US-02 - Client
Priorite
P0 - Critique
User story
En tant que client, je veux creer une commande de livraison en decrivant mon colis, selectionnant les quartiers depart/arrivee, et un creneau horaire.
Criteres
1. Champ texte libre pour la description du colis (max 200 caracteres)
2. Selection du quartier de depart dans une liste de 15-20 quartiers de Niamey
3. Selection du quartier d'arrivee (meme liste, different du depart)
4. Champ optionnel pour l'adresse precise (texte libre)
5. Selection d'un creneau parmi : 8h-10h, 10h-12h, 14h-16h, 16h-18h
6. Champ obligatoire : telephone du destinataire (+227)
7. Bouton 'Voir le prix' active uniquement si tous les champs obligatoires sont remplis

US-03 - Client
Priorite
P0 - Critique
User story
En tant que client, je veux voir le tarif estime automatiquement avant de confirmer ma commande.
Criteres
1. Le prix est calcule : 500 FCFA (base) + 250 FCFA x distance en km
2. La distance est lue depuis la matrice quartier-a-quartier pre-calculee
3. Le prix est affiche en gros caracteres avec le detail du calcul
4. Le recapitulatif montre : colis, depart, arrivee, creneau, destinataire
5. Bouton 'Confirmer la livraison' lance la recherche d'un livreur

US-04 - Client
Priorite
P0 - Critique
User story
En tant que client, je veux qu'un livreur soit automatiquement assigne a ma commande et voir son profil.
Criteres
1. L'app cherche un livreur disponible dans le quartier de depart
2. Si aucun dans le quartier, recherche dans les quartiers adjacents
3. Le livreur recoit une notification push avec 60s pour accepter
4. Si timeout ou refus, passage au livreur suivant (max 3 tentatives)
5. Apres 3 echecs : message 'Aucun livreur disponible, reessayez plus tard'
6. Si accepte : le client voit nom, note moyenne, nombre de livraisons, type de vehicule

US-05 - Client
Priorite
P0 - Critique
User story
En tant que client, je veux suivre le statut de ma livraison en temps reel.
Criteres
1. 4 statuts affiches en timeline : Confirmee > Livreur assigne > Colis recupere > Livre
2. Chaque changement de statut affiche l'heure
3. Un code de confirmation a 4 chiffres est genere et affiche au client
4. Le client peut appeler le livreur directement (lien tel:)
5. Le client peut annuler avant le statut 'Colis recupere'

US-06 - Client
Priorite
P0 - Critique
User story
En tant que client, je veux payer la livraison en cash ou par depot mobile money et uploader le recu.
Criteres
1. Deux options de paiement : Cash a la livraison / Depot mobile money
2. Si cash : le client confirme avoir paye au livreur
3. Si mobile money : upload de la capture d'ecran du recu (image JPG/PNG, max 5 MB)
4. Le numero de depot de la plateforme est affiche clairement
5. L'admin valide manuellement les recus mobile money

US-07 - Client
Priorite
P1 - Important
User story
En tant que client, je veux noter le livreur de 1 a 5 etoiles apres la livraison.
Criteres
1. Interface de notation par etoiles (1 a 5) apres confirmation de livraison
2. La notation est obligatoire pour fermer la commande
3. La note moyenne du livreur est recalculee en temps reel
4. Pas de commentaire texte dans le MVP (V2)


Parcours livreur
Le livreur utilise l'application pour recevoir des missions, recuperer et livrer des colis, et suivre ses gains. L'experience doit permettre d'accepter une mission en moins de 30 secondes.
US-08 - Livreur
Priorite
P0 - Critique
User story
En tant que livreur, je veux m'inscrire avec mes informations personnelles et ma piece d'identite.
Criteres
1. Inscription : nom complet, telephone, quartier habituel, type de vehicule (moto/velo/voiture)
2. Upload obligatoire : photo de la CNI (recto)
3. Upload obligatoire : selfie pour verification
4. Le compte est en statut 'En attente' jusqu'a validation admin
5. L'admin valide manuellement (verification CNI vs selfie)

US-09 - Livreur
Priorite
P0 - Critique
User story
En tant que livreur, je veux me mettre disponible et indiquer mon quartier actuel pour recevoir des missions.
Criteres
1. Toggle disponible/indisponible sur le dashboard
2. Selection du quartier actuel dans la liste des quartiers
3. Le livreur n'apparait dans les recherches que s'il est 'disponible'
4. Apres 4h d'inactivite, passage automatique en 'indisponible'

US-10 - Livreur
Priorite
P0 - Critique
User story
En tant que livreur, je veux recevoir une notification de mission avec les details et accepter ou refuser en 60 secondes.
Criteres
1. Notification push Firebase avec : prix net (apres 15% commission), trajet, description colis, creneau
2. Timer de 60 secondes visible a l'ecran
3. Bouton Accepter / Bouton Refuser
4. Si timeout : la mission passe au livreur suivant automatiquement
5. Le prix affiche est le montant net livreur (tarif - 15% commission)

US-11 - Livreur
Priorite
P0 - Critique
User story
En tant que livreur, je veux confirmer le pickup du colis puis la livraison au destinataire.
Criteres
1. Bouton 'Confirmer pickup' change le statut a 'Colis recupere'
2. Le livreur voit le telephone du client et du destinataire (cliquable)
3. A la livraison, le livreur saisit le code de confirmation a 4 chiffres donne par le destinataire
4. Si le code est correct : statut passe a 'Livre'
5. Si le code est incorrect apres 3 tentatives : alerte a l'admin
6. Bouton 'Signaler un probleme' pour les cas exceptionnels

US-12 - Livreur
Priorite
P1 - Important
User story
En tant que livreur, je veux voir mon solde accumule et mon historique de missions.
Criteres
1. Dashboard : gains du jour, nombre de missions, note moyenne
2. Liste des missions passees avec : trajet, montant, date, statut
3. Solde total a percevoir (pour les paiements cash, le livreur garde sa part directement)
4. Pour les paiements mobile money, le solde est verse hebdomadairement par l'admin


Architecture technique MVP
Stack
Couche
Technologie
Justification
Frontend
Next.js 14 (PWA)
PWA installable, SSR, une codebase pour 3 apps
Backend
Node.js + Express.js
Leger pour MVP, rapide a deployer, ecosystem npm
Base de donnees
MongoDB (Mongoose)
Schema flexible, ideal pour l'iteration rapide MVP
Auth
JWT + OTP SMS
Simple, sans dependance externe complexe
Notifications
Firebase FCM
Push gratuit, fiable, multi-plateforme
SMS
Infobip / Africa's Talking
Couverture Niger, API simple, prix competitifs
Hebergement
VPS Ubuntu (2 vCPU, 4GB RAM)
Suffisant pour 100 utilisateurs simultanees

Collections MongoDB
Collection
Champs principaux
Index
users
phone, name, role (client|livreur|admin), district, vehicleType, rating, totalDeliveries, isAvailable, fcmToken, cniPhoto, selfiePhoto, status
phone (unique), district + isAvailable
orders
clientId, description, fromDistrict, toDistrict, fromAddress, toAddress, recipientPhone, timeSlot, price, distance, status (pending|assigned|picked|delivered|cancelled), driverId, confirmationCode, createdAt
status + fromDistrict, clientId, driverId
payments
orderId, amount, method (cash|mobile_money), receiptPhoto, status (pending|confirmed), confirmedBy, platformFee, driverAmount
orderId, status
districts
name, adjacentDistricts[], distanceMatrix {}
name (unique)
ratings
orderId, clientId, driverId, score (1-5), createdAt
driverId
config
key, value (ex: baseFee=500, perKmFee=250, commission=0.15)
key (unique)

Endpoints API principaux
Methode
Route
Description
POST
/api/auth/send-otp
Envoyer OTP par SMS
POST
/api/auth/verify-otp
Verifier OTP et creer/connecter utilisateur
POST
/api/orders
Creer une commande
GET
/api/orders/:id
Detail d'une commande avec statut
GET
/api/orders/my
Mes commandes (client) ou mes missions (livreur)
PATCH
/api/orders/:id/status
Mettre a jour le statut (livreur)
POST
/api/orders/:id/confirm
Confirmer livraison avec code 4 chiffres
POST
/api/payments
Enregistrer un paiement (cash ou mobile money + recu)
POST
/api/ratings
Noter un livreur
GET
/api/districts
Liste des quartiers et matrice distances
GET
/api/districts/price?from=X&to=Y
Calculer le prix d'une livraison
PATCH
/api/drivers/availability
Toggle disponibilite livreur
GET
/api/drivers/dashboard
Stats livreur (gains, missions, note)

Estimation effort de developpement
Module
Effort estime
Priorite
Auth OTP (backend + frontend)
3 jours
Sprint 1
CRUD commandes + calcul prix
4 jours
Sprint 1
Matching livreur + notifications push
4 jours
Sprint 1
Suivi statut + code confirmation
3 jours
Sprint 2
Paiement cash + upload recu
2 jours
Sprint 2
Dashboard livreur + disponibilite
3 jours
Sprint 2
Notation livreur
1 jour
Sprint 2
Admin : validation livreurs + recus
3 jours
Sprint 3
Tests + corrections + deploiement
4 jours
Sprint 3
TOTAL
27 jours ouvrables (~6 semaines)


Estimation basee sur un developpeur senior full-stack avec assistance AI. Les sprints sont de 2 semaines chacun. Le MVP complet est deployable en 6 semaines.
