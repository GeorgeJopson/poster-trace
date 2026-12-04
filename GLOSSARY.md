# Poster Trace

Poster Trace lets a user run poster campaigns: they design posters carrying a QR code, and every scan of that code sends the scanner to the campaign's target, so the user can see where and how often their posters are scanned.

## Language

### Campaigns

**Campaign**:
An advertising campaign run by a user: one target, promoted through any number of poster designs. It's the core concept, and the same word is used in every layer.
_Avoid_: Project, promotion. "Poster campaign" is fine in user-facing copy.

**Owner**:
The user a campaign belongs to. Only the owner can see or change a campaign.
_Avoid_: Creator, author

**Target**:
The http(s) URL that a scan of any of the campaign's posters sends the scanner to.
_Avoid_: Destination, redirect URL, link

**Created**:
When the owner made the campaign. A campaign **begins** on the day it was created, so anything shown "since the campaign began" starts from that day.
_Avoid_: Started, launched, opened

**Day**:
A calendar day in UTC. Analytics count scans by day, and a campaign begins on the UTC day it was created.
_Avoid_: Local day, date

### Designs

**Poster Design**:
One layout for a campaign's posters: an uploaded one-page, portrait A4 PDF with a QR code placed on it. It belongs to exactly one campaign.
_Avoid_: Design image, template

**Image**:
The PDF a user uploads for a poster design, which the QR code is placed on. Every poster generated from the design is a copy of it. A design's image never changes once it's uploaded.
_Avoid_: Blob, file, template

**QR Placement**:
Where the QR code sits on a poster design: its `x` and `y` position, `size` and `rotation`.
_Avoid_: QR position, QR settings

### Posters and scans

**Poster**:
One copy of a poster design with its own QR code, so that scans can be traced back to it. A poster exists from the moment it's generated, as a page of a PDF the user prints, ready for someone to put up. It is **registered** once someone logs where it has been put up.
_Avoid_: Using "poster" to mean a poster design

**Generate**:
To make new posters from a poster design, ready to print.
_Avoid_: Create, print, issue (when you mean making posters)

**Registration**:
The record that a poster has been put up, made when the person who put it up logs it. It holds the poster's name, when it was logged and, if they chose to give it, where the poster is. That person can be anyone holding the poster, not just its campaign's owner, so helpers without an account can put posters up too. A poster has at most one registration: once it's **registered**, whether or not a location was given, it can't be registered again.
_Avoid_: Activation, placement; using "registration" for the act of logging a poster (say "registering")

**Poster Name**:
A memorable name given to a poster when it's registered, so people can tell it apart from the campaign's other posters. Whoever registers the poster chooses it. It isn't an identifier, so two posters can share a name.
_Avoid_: Label, title, nickname

**Location**:
Where the person registering a poster says it is, optionally given when it's registered. A poster is **located** when its registration has a location.
_Avoid_: Position, coordinates, GPS, fix

**Fix**:
Where the browser says the person registering a poster is. It's only a starting point for the poster's location, which they can move from it.
_Avoid_: Location (when you mean the browser's reading), GPS, position

**Scan**:
One reading of a poster's QR code, recorded at the time it happened. Every scan of a poster counts, whether or not the poster is registered, and repeat scans by the same person count again. A few scans may go unrecorded; the scanner still reaches the target.
_Avoid_: Visit, hit, click; "scan" on its own for reading a QR code while registering a poster, since that isn't recorded and doesn't reach the target. In code and docs say "read"; in user-facing copy, "scan" is fine as long as it says it's done with the register page (e.g. "Scan each poster with the register page")

**Scan URL**:
The web address in a poster's QR code. Scanning it sends the scanner to the campaign's target and records a scan. Each poster has its own, and it never changes once the poster is generated.
_Avoid_: QR link, poster link, redirect URL

**Scan count**:
How many scans of a poster have been recorded. Because a few scans may go unrecorded, it can be slightly lower than the true number.
_Avoid_: Hits, views, visits

### Accounts

**User**:
A person with a Poster Trace account. Who they are and how they sign in belong to the authentication provider; Poster Trace only knows a user's id, name and email and what they own.
_Avoid_: Account (when you mean the person), customer
