# Security Specification & Red-Team Payloads — Elijah Bible Quiz

## 1. Data Invariants
1. **No Public Answer Listing**: `questions/{questionId}` never stores `correctIndex`, `explanationFr`, `explanationEn`, or `reference`. `questionSolutions/{questionId}` forbids `allow list` for non-admins.
2. **Admin Isolation**: Only verified admin accounts (`daniel.shofela01@gmail.com` with `email_verified == true` or documents in `/admins/{uid}`) may create, update, or delete events, questions, solutions, or other admins.
3. **Attempt Initialization & Terminal Score Locking**: A participant `attempts/{attemptId}` document must be created with `status == 'in_progress'`, `score == 0`, `correctCount == 0`, `wrongCount == 0`, and `startedAt == request.time`. It may transition once to `'completed'` (with `finishedAt == request.time` and `score <= event.totalPossiblePoints`). Once `'completed'`, non-admins can never modify or delete it.
4. **Immutable Answers**: Each `attempts/{attemptId}/answers/{questionId}` may be created only once while the parent attempt is `'in_progress'` and may never be updated or deleted by non-admins.
5. **Photo Consent Enforcement**: `leaderboard/{attemptId}` enforces that when `photoConsent == false`, `publicPhotoUrl == ''`, and `leaderboard` reads are denied when `event.leaderboardPublic == false`.
6. **Duplicate Attempt Enforcement**: `participantStats/{statId}` only allows `attemptCount` to start at `1` or increment by `+1` up to `event.maxAttemptsPerName`.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Pre-Completed Score Spoof**: `attempts/atk1` create with `status: 'completed', score: 9999` -> Denied (must start `in_progress` with `score == 0`).
2. **Post-Completion Score Tampering**: `attempts/valid1` update changing `score: 100 -> 200` when `existing().status == 'completed'` -> Denied (terminal lock).
3. **Ghost Field Shadow Write**: `attempts/atk2` create with extra field `isAdmin: true` -> Denied (`hasOnly` check).
4. **Answer Flipping**: `attempts/valid1/answers/q1` update changing `selectedIndex: 0 -> 2` -> Denied (`allow update: if isAdmin()`).
5. **Bulk Solution Scraping**: `list` query on `questionSolutions` by unauthenticated client -> Denied (`allow list: if isAdmin()`).
6. **Unverified Email Admin Spoof**: Admin write attempt with `email: 'daniel.shofela01@gmail.com', email_verified: false` -> Denied (`email_verified == true` required).
7. **Unauthorized Question Creation**: Non-admin `create` on `questions/q_hack` -> Denied (`isAdmin()` required).
8. **Leaderboard Photo Leak**: `leaderboard/atk3` create with `photoConsent: false, publicPhotoUrl: 'data:image/jpeg;base64,...'` -> Denied (must be `''` when consent is false).
9. **Closed Leaderboard Scraping**: `list` on `leaderboard` when `event.leaderboardPublic == false` -> Denied by rule.
10. **Duplicate Bypass via Decrement**: `participantStats/evt__name` update setting `attemptCount: 0` -> Denied (must equal `existing().attemptCount + 1`).
11. **ID Poisoning**: `attempts/<200-char-junk-id>` create -> Denied (`isValidId` max 128 alphanumeric/hyphen/underscore).
12. **Client Timestamp Forgery**: `attempts/atk4` create with `startedAt` set to yesterday -> Denied (`startedAt == request.time`).
