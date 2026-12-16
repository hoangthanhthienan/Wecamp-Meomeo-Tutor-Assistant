# MeoDesk — Tutor Management System use cases

## Use case overview

| Diagram | Priority | ID | Use case |
|---|---|---|---|
| 01 | P0 | UC01 | Register an account |
| 01 | P0 | UC02 | Sign in and open the assigned workspace |
| 01 | P0 | UC03 | Change password |
| 01 | P0 | UC04 | Reset a forgotten password |
| 02 | P0 | UC05 | Create a class |
| 02 | P0 | UC06 | Enroll a student in a class |
| 03 | P0 | UC07 | Issue or reissue a class invitation |
| 03 | P0 | UC08 | Accept a class invitation |
| 04 | P0 | UC09 | Schedule a one-time fixed lesson |
| 04 | P0 | UC10 | Create a recurring fixed lesson series |
| 04 | P0 | UC11 | Publish flexible booking slots |
| 04 | P0 | UC12 | Reschedule selected lesson occurrences |
| 04 | P0 | UC13 | Schedule an individual make-up lesson |
| 04 | P0 | UC14 | Cancel selected lesson occurrences |
| 05 | P0 | UC15 | Record lesson attendance |
| 05 | P0 | UC16 | Correct a saved attendance entry |
| 06 | P0 | UC17 | Include a billable post-paid session in tuition |
| 06 | P0 | UC18 | Review post-paid charges since the last invoice cutoff |
| 06 | P0 | UC19 | Finalize a post-paid invoice |
| 06 | P0 | UC20 | Record a post-paid payment |
| 06 | P0 | UC21 | Credit a prepaid package purchase |
| 06 | P0 | UC22 | Deduct one credit for a billable session |
| 07 | P0 | UC23 | Find and inspect a management record |
| 07 | P0 | UC24 | Edit class or learner details |
| 07 | P0 | UC25 | Correct enrollment dates or end an enrollment |
| 07 | P0 | UC26 | Archive a class |
| 08 | P0 | UC27 | View a personal schedule |
| 08 | P0 | UC28 | Book an available class slot |
| 08 | P0 | UC29 | View personal attendance history |
| 08 | P0 | UC30 | View personal post-paid tuition |
| 08 | P0 | UC31 | View personal prepaid credits |
| 09 | P1 | UC32 | Send a message with an image |
| 09 | P1 | UC33 | Reply to a student in the original thread |
| 09 | P1 | UC34 | Prepare an AI-assisted reply |

### Review assumptions and product decisions

- **Account setup.** The registration fields and field-level validation follow the review example. Successful registration returns to Sign in, as shown in Flow 01. The PO still needs to confirm role provisioning, password thresholds and any measurable response-time target.
- **Scheduling.** The baseline conflict fixture is an overlapping lesson for the same tutor. Shared-resource rules, adjacent time boundaries and partial acceptance of recurring schedules require confirmation. A blank slot limit means unlimited capacity.
- **Billing.** The cutoff belongs to the selected student and class in this draft. Finalization advances it to the reviewed invoice cutoff. Previewing and receiving money leave it in place. Confirm the first cutoff, billability of absences and make-ups, and adjustments following a correction to finalized charges or posted credits.
- **Packages and receipts.** Confirm the purchase-confirmation mechanism, insufficient-credit behavior, and how to allocate excess receipts or payments spanning multiple invoices or classes. Tests that need a billable event use an explicitly billable fixture.
- **Access and lifecycle.** Confirm invitation expiry and supersession, treatment of future bookings after enrollment ends or a class is archived, and the effect of changing a class policy with existing history. Cases specify the defined path and flag these boundaries for review.
- **Implementation safeguards.** Duplicate-submit, concurrent-update and failed-save branches specify proposed consistency checks for developer testing. They do not require specific API routes, database tables or UI wording.

## UC01 — Register an account

- **ID:** UC01 · **Diagram ref:** Flow 01 · Register an account
- **Actor(s):** Guest
- **Description:** Create credentials for signing in, including when registration starts from a class invitation.
- **Preconditions:**
  1. The guest is signed out.
  2. The registration page is reachable.
- **Basic flow:**
  1. The guest opens registration from Sign in.
  2. The system displays email, display name, password and password confirmation.
  3. The guest enters the four values and submits the form.
  4. The system checks required fields, email format, password rules and matching passwords.
  5. The system checks whether the email is already registered.
  6. The system creates one account with the baseline Registered User role and stores a securely hashed password. Workspace privileges are assigned separately.
  7. The system confirms registration and returns the guest to Sign in, retaining any invitation for UC02.
- **Alternative flows:**
  - **3b. Cancel:** The system discards the form and returns the guest to the landing page. No account is created.
  - **4a. Invalid fields:** The system highlights missing values, malformed email or mismatched confirmation. Return to step 3.
  - **4b. Weak password:** The system displays the unmet password rule, creates no account and returns the guest to step 3.
  - **5a. Existing email:** The system shows “Email already registered” and offers both Sign in and Password recovery. Sign in opens UC02. Password recovery opens UC04. The guest can also correct the email at step 3. No duplicate account is created.
  - **6a. Save fails:** Show a retry message, retain non-secret fields and clear both password fields. Return to step 3.
- **Postconditions:**
  - *Success:* The new account can sign in. Registration alone grants no class access.
  - *Failure:* No new account or enrollment exists.
- **Special requirements:**
  - Store passwords only as secure hashes. Never log passwords or password confirmations.
  - Collect only email, display name, password and password confirmation at registration.
  - Registration response time target: ≤ 3 seconds from submission to visible confirmation under normal load.

### Developer self-tests

- **AC-01.01** — *Given* A new student email and valid registration details. *When* Submit once, then sign in with those credentials. *Then* One account exists for the submitted email. Sign-in succeeds and no enrolled class is visible yet.
- **AC-01.02** — *Given* A required registration field is empty. *When* Submit, correct the highlighted field, then resubmit. *Then* The first submission creates no account. The corrected submission creates one account.
- **AC-01.03** — *Given* An account already exists for the email. *When* Choose the existing-account path and sign in. *Then* The original account opens with its existing records. No second account is created.
- **AC-01.04** — *Given* An invitation is open and the two password fields differ. *When* Submit, then correct the confirmation and register. *Then* The first submission creates no account. After successful sign-in the same invitation is available for review.
- **AC-01.05** — *Given* All fields are valid except the password violates a configured rule. *When* Submit and then correct only the password and confirmation. *Then* The first attempt names the unmet rule. The second creates exactly one account.

- **AC-01.06** — *Given* valid registration details and a database failure during account creation. *When* the guest submits and the write fails. *Then* the system shows a retry message, no new account exists, non-secret values remain available and both password fields are empty.
- **AC-01.07** — *Given* a guest has entered registration details but has not submitted. *When* the guest cancels. *Then* The landing page opens, the draft is discarded and no new account or enrollment exists.
- **AC-01.08** — *Given* an agreed normal-load profile and a new valid email. *When* the guest submits a successful registration. *Then* measure elapsed time from submission to visible confirmation against the proposed ≤ 3-second target. Record the load profile and result.
- **AC-01.09** — *Given* a guest submits a registration form with an already registered email. *When* the guest selects Password recovery from the duplicate-email message. *Then* the password recovery page opens. No new account is created and the guest remains signed out.

## UC02 — Sign in and open the assigned workspace

- **ID:** UC02 · **Diagram ref:** Flow 01 · Sign in and open the assigned workspace
- **Actor(s):** Registered tutor or student
- **Description:** Open the assigned workspace or resume a pending invitation.
- **Preconditions:**
  1. A registered account has an assigned workspace.
  2. The user is signed out.
- **Basic flow:**
  1. The user opens Sign in directly or from a class invitation.
  2. The system displays the credential form and retains the originating invitation, if any.
  3. The user enters email and password and submits.
  4. The system verifies the credentials and establishes an authenticated session.
  5. The system reads the assigned workspace from the authenticated account and checks the entry context.
  6. For a direct tutor sign-in, the system opens the dashboard and displays that tutor’s lessons for today.
- **Alternative flows:**
  - **4a. Incorrect credentials:** Show a sign-in error and return to step 3 without opening a workspace.
  - **5a. Direct student sign-in:** Open the personal portal with linked records only. Finish here.
  - **5b. Student came from an invitation:** Resume that invitation in UC08. Acceptance still requires confirmation.
  - **5c. Account has no assigned workspace:** The system shows that workspace access is unavailable and exposes no tutor or student data. Once the assignment is corrected, the user can sign in again.
  - **3b. Password forgotten:** Select Forgot password and continue in UC04 without opening an authenticated session.
- **Postconditions:**
  - *Success:* The authenticated user reaches the appropriate destination.
  - *Failure:* No authenticated session is created for rejected credentials.
- **Special requirements:**
  - Use the role assigned to the authenticated account to select its workspace.
  - Reject access to tutor records when a student supplies a tutor role or class ID in a request.
  - After sign-in from an invitation, reopen that invitation without accepting it automatically.

### Developer self-tests

- **AC-02.01** — *Given* A tutor has a lesson today. *When* Sign in directly with valid tutor credentials. *Then* The tutor dashboard displays today's lesson.
- **AC-02.02** — *Given* A student has a linked class. *When* Sign in directly with valid student credentials. *Then* The student portal displays that class and personal records.
- **AC-02.03** — *Given* An account exists. *When* Submit a wrong password, then retry with the correct one. *Then* The first attempt shows an error and opens no workspace. The retry opens the assigned workspace.
- **AC-02.04** — *Given* A student came from an invitation. *When* Sign in from that invitation. *Then* The same invitation resumes at class review. Signing in alone does not accept it.
- **AC-02.05** — *Given* Credentials are valid but no workspace has been assigned. *When* Sign in directly. *Then* Neither dashboard nor personal records are disclosed.

## UC03 — Change password

- **ID:** UC03 · **Diagram ref:** Flow 01 · Account access extension after sign-in
- **Actor(s):** Signed-in tutor or student
- **Description:** Replace the current password from account settings.
- **Preconditions:**
  1. The user has a password-based account.
  2. The user has an active authenticated session.
- **Basic flow:**
  1. The user opens account settings and selects Change password.
  2. The system requests the current password, new password and confirmation.
  3. The user enters all three values and submits.
  4. The system verifies the session and current password for the signed-in account.
  5. The system validates the new password against the configured password rules and compares it with the confirmation.
  6. The system securely hashes and saves the new password, replacing the old credential.
  7. The system confirms the change. On the next password sign-in the user enters the new password.
- **Alternative flows:**
  - **3a. Cancel:** Discard the form and return to account settings.
  - **4a. Session expired:** Require sign-in before accepting a change.
  - **4b. Incorrect current password:** Show a verification error and allow the user to retry. A user who has forgotten their password can use UC04.
  - **5a. Invalid password or mismatched confirmation:** Identify the failed check and return to the form without changing the credential.
  - **6a. Save fails:** Show a retry message. Preserve the previously valid credential.
- **Postconditions:**
  - *Success:* The new password works on a fresh sign-in. The old one is rejected.
  - *Failure:* The existing credential remains valid after a canceled or rejected change.
- **Special requirements:**
  - Use the authenticated account as the change target.
  - Store only the secure password hash. Never log submitted passwords.
  - Changing credentials must preserve the account’s role, enrollments and records.

### Developer self-tests

- **AC-03.01** — *Given* An is signed in and knows her current password. *When* change it and try both passwords in fresh sessions. *Then* only the new password works and An retains the same linked class.
- **AC-03.02** — *Given* The current password is incorrect. *When* submit an otherwise valid replacement. *Then* the change is rejected and the original password still works.
- **AC-03.03** — *Given* The new password is weak or the two new values differ. *When* submit each invalid form. *Then* the failed check is identified and no replacement is saved.
- **AC-03.04** — *Given* The user opens the form and the session expires. *When* submit the completed form. *Then* sign-in is required and the saved password remains unchanged.

## UC04 — Reset a forgotten password

- **ID:** UC04 · **Diagram ref:** Flow 01 · Password recovery from Sign in or registration
- **Actor(s):** Signed-out account holder
- **Description:** Recover password-based access using the email address registered to the account.
- **Preconditions:**
  1. Password recovery is reachable from Sign in or the duplicate-email registration message.
  2. To complete recovery, the account holder can access the registered inbox.
- **Basic flow:**
  1. The guest selects Forgot password on Sign in or Password recovery in UC01.
  2. The system asks for the registered email. The guest enters an address and submits.
  3. For a valid address format, the system displays the same acknowledgment whether or not an account matches. For a matching account it sends a time-limited, single-use recovery link to the registered inbox.
  4. The account holder opens the link. The system verifies that it is valid, unexpired and unused before displaying the password form.
  5. The account holder enters a new password and confirmation. The system checks the configured password rules and that the two values match.
  6. The system saves the new password hash and consumes the link together.
  7. The system confirms the reset and opens Sign in. The user signs in with the new password.
- **Alternative flows:**
  - **2a. Invalid email format:** Highlight the email field and allow correction.
  - **3a. No matching account:** Keep the generic acknowledgment. Do not create an account or send a reset link.
  - **4a. Expired, invalid or used link:** Decline the reset and offer a new recovery request from step 2.
  - **5a. Weak password or mismatch:** Show the failed rule and allow correction while the link remains valid.
  - **6a. Save fails:** Report the failure. A failed write must neither replace the prior password nor consume a valid link.
- **Postconditions:**
  - *Success:* The account holder can use the new password, and the used link cannot authorize another reset.
  - *Failure:* No password is changed by requesting a link, abandoning the form or submitting an invalid link.
- **Special requirements:**
  - Bind each link to one account and enforce expiry and single use when the reset is committed.
  - Never expose passwords or usable recovery tokens in logs.
  - Keep the recovery request response independent of whether the email belongs to an account.

### Developer self-tests

- **AC-04.01** — *Given* A registered student has access to the registered inbox. *When* complete recovery and try the old and new passwords. *Then* only the new password works and the original linked enrollment is accessible.
- **AC-04.02** — *Given* One address is registered and one is unknown. *When* submit both requests. *Then* both receive the same on-screen acknowledgment and only the registered inbox receives a usable link.
- **AC-04.03** — *Given* A link is expired or was already used. *When* attempt to reset with each link. *Then* both attempts are rejected and the current password remains valid.
- **AC-04.04** — *Given* Two forms were opened from the same valid link. *When* submit different valid passwords concurrently. *Then* only one reset succeeds and only that replacement works.
- **AC-04.05** — *Given* The guest reached recovery through the duplicate-email message. *When* submit a weak replacement and then a valid matching one using the valid link. *Then* the first attempt changes nothing and the successful reset updates the existing account.

## UC05 — Create a class

- **ID:** UC05 · **Diagram ref:** Flow 02 · Create a class
- **Actor(s):** Tutor
- **Description:** Set the two independent choices that govern scheduling and tuition for the class.
- **Preconditions:**
  1. The tutor is signed in.
  2. The tutor can create a class.
- **Basic flow:**
  1. The tutor opens Classes and chooses Create class.
  2. The tutor enters a class name and selects Fixed Schedule or Flexible Self-Booking.
  3. The tutor selects Post-paid Per Session or Prepaid Session Package independently of scheduling mode.
  4. For post-paid tuition, the tutor enters the session rate and submits the form.
  5. The system validates the class name, both selections and the pricing field required by the selected policy.
  6. The system saves a class owned by this tutor with one mode and one policy shared by all its students.
  7. The system opens the empty student list for the saved class. The tutor can continue in UC06.
- **Alternative flows:**
  - **4a. Prepaid policy:** Submit the class without a post-paid rate. A specific purchase adds N credits later in UC21.
  - **5a. Missing name, mode, policy or required rate:** Highlight the field, retain the other choices and return to the form.
  - **6a. Class save fails:** The system shows that creation was not confirmed. The tutor checks Classes for the submitted class before retrying from step 4.
- **Postconditions:**
  - *Success:* The tutor can reopen the class and see both saved choices.
  - *Failure:* Invalid settings create no class.
- **Special requirements:**
  - Save exactly one scheduling mode and one tuition policy per class.
  - Allow either scheduling mode with either tuition policy.
  - Require a session rate for Post-paid Per Session. Apply the selected tuition policy to every student in the class.

### Developer self-tests

- **AC-05.01** — *Given* The class name is blank. *When* Submit, then inspect Classes. *Then* A validation error identifies the missing name. No new class appears.
- **AC-05.02** — *Given* Two scheduling modes and two tuition policies are available. *When* Create one class per combination. Enter a rate only for post-paid classes. *Then* All four classes reopen with the chosen settings. None contains a student, slot or lesson yet.
- **AC-05.03** — *Given* Post-paid is selected and its rate is empty. *When* Submit, supply a valid rate and retry. *Then* The first attempt identifies the missing rate. The retry creates exactly one class.
- **AC-05.04** — *Given* The database rejects the class insert. *When* Submit a valid flexible prepaid class and reopen Classes. *Then* No half-configured class appears and no student list opens as a success result.

## UC06 — Enroll a student in a class

- **ID:** UC06 · **Diagram ref:** Flow 02 · Enroll a student in a class
- **Actor(s):** Tutor
- **Description:** Associate a learner’s record with a managed class from a specified start date.
- **Preconditions:**
  1. The tutor manages the class.
  2. The class’s student list is open.
- **Basic flow:**
  1. The tutor searches their managed learners by name from the class student list.
  2. The system displays matching records. The tutor verifies the intended learner and selects the record.
  3. The system checks whether the same learner is already enrolled in the selected class.
  4. The tutor enters the enrollment start date and submits.
  5. The system validates the date and rechecks the student–class pair before saving one enrollment.
  6. The system displays the learner and effective start date in the class list. The tutor finishes or adds another student.
- **Alternative flows:**
  - **2a. No match:** The tutor chooses Add learner, enters the learner’s name and identifying details, then submits. The system saves a tutor-owned learner record and returns it selected. Continue at step 3. Portal access is handled in UC07–UC08.
  - **3a. Already enrolled:** Open the existing enrollment for review and finish without adding another.
  - **4a. Missing or invalid date:** Show the date error and return to step 4.
  - **5a. Another submission just enrolled the learner:** The system opens the existing enrollment and displays its saved start date. The tutor can review it without submitting again.
  - **6a. Add another student:** Return to step 1 in the same class.
  - **2b. Missing learner name:** Highlight the name field. Return to the learner form or cancel and resume the search.
  - **2c. Learner save unconfirmed:** Search again before retrying. Select the saved record if found. Leaving before enrollment saves the learner record only.
- **Postconditions:**
  - *Success:* One enrollment links the selected student record and class.
  - *Failure:* No duplicate or invalid enrollment is saved.
- **Special requirements:**
  - Allow only one active enrollment per learner and class.
  - Use the enrollment start date to determine eligibility for fixed lessons.
  - Enrolling a learner in a flexible class reserves zero seats.
  - Identify learners by record ID even when names match. Saving a learner record by itself creates neither enrollment nor portal credentials.

### Developer self-tests

- **AC-06.01** — *Given* An has a record for another class but is new to Algebra A. *When* Select An's existing record and enroll her from 10 May. *Then* Both enrollments point to the same student record. The Algebra A roster excludes her on 9 May and includes her on 10 May.
- **AC-06.02** — *Given* Mai has no matching record. *When* Create her record and save her enrollment. *Then* Mai appears once on the roster. She can be marked present without having a portal account.
- **AC-06.03** — *Given* An is already enrolled in Algebra A. *When* Select her record again. *Then* The tutor sees the existing enrollment. Its start date and roster count are unchanged.
- **AC-06.04** — *Given* One student has been enrolled. *When* Choose Add another student, enroll a second learner, then finish. *Then* The class list shows both students with their respective start dates.
- **AC-06.05** — *Given* Two tabs have the same unenrolled learner selected. *When* Confirm enrollment in both tabs. *Then* One student–class pair exists and both tabs can resolve to that enrollment.
- **AC-06.06** — *Given* A learner has no record. *When* Create the record and stop before saving enrollment. *Then* One learner is searchable. The class roster is unchanged and no invitation exists.
- **AC-06.07** — *Given* An existing learner has the same name as the new learner. *When* Inspect the matching details before creating or selecting a record. *Then* The tutor can identify the intended record. Neither student’s history is merged by name.
- **AC-06.08** — *Given* Two tutors manage learners with the same name. *When* Search as the second tutor and submit a new learner. *Then* Only the second tutor’s record is selectable. The first tutor’s history remains private.

## UC07 — Issue or reissue a class invitation

- **ID:** UC07 · **Diagram ref:** Flow 03 · Issue or reissue a class invitation
- **Actor(s):** Tutor
- **Description:** Give an enrolled learner a way to link their account to their class.
- **Preconditions:**
  1. The tutor manages the class.
  2. The learner has an enrollment and student record.
- **Basic flow:**
  1. The tutor opens the enrolled learner’s record in the selected class.
  2. The system checks both account linkage and access to this class.
  3. The tutor reviews the learner, class and invitation destination.
  4. The tutor selects Send invitation.
  5. The system issues an invitation for this learner and class and submits it for delivery to the verified destination.
  6. The system shows the send outcome. The recipient can open the invitation in UC08.
- **Alternative flows:**
  - **2a. Already linked with access:** Show the existing class access and finish.
  - **3a. Incorrect recipient:** Correct the destination before sending and repeat step 3.
  - **5a. Delivery fails:** Show the send failure and allow retry. Do not report successful delivery or grant access.
  - **5b. Enrollment is no longer available:** The system reports that the learner is no longer eligible for this invitation. The tutor returns to the class list to verify the enrollment.
  - **1a. Expired invitation:** The tutor opens the resend request, verifies the existing enrollment and recipient, and resumes at step 3.
  - **1b. Correction requested:** Inspect the issue submitted in UC08 and correct the recipient or class against the intended enrollment. If it cannot be verified, keep the request unresolved. Otherwise continue at step 3.
  - **5c. Replacement issued:** The recipient opens the new invitation and completes the validity and acceptance checks in UC08. If replacement delivery fails, surface the failure and retry using the verified details.
- **Postconditions:**
  - *Success:* The student can open the invitation for UC08, or the tutor verifies existing access.
  - *Failure:* Sending alone never creates a link or reveals class records.
- **Special requirements:**
  - Bind each invitation to the intended recipient, learner record and class.
  - Only the tutor managing the enrollment can issue its invitation.
  - Sending an invitation grants no portal access.
  - Reissuing an invitation must not link an account or create a second enrollment.

### Developer self-tests

- **AC-07.01** — *Given* An is enrolled and has no linked account. *When* Send her an invitation for Algebra A. *Then* A pending invitation identifies An and Algebra A. No account-to-record link exists yet.
- **AC-07.02** — *Given* An has already linked her account to the record. *When* Open the access action for her enrollment. *Then* The tutor sees existing class access and the flow ends without issuing a new invitation.
- **AC-07.03** — *Given* Two students are enrolled in the class. *When* Send an invitation for only the first student. *Then* The pending invitation is tied to the selected record. The second student's access is unchanged.
- **AC-07.04** — *Given* The tutor opens the invite form and the target enrollment becomes ineligible before sending. *When* Submit the old form. *Then* No usable invitation is issued for the ineligible enrollment.
- **AC-07.05** — *Given* The invitation has expired. *When* Request a resend. Have the tutor check the recipient and issue a replacement. *Then* Opening the new invitation starts its validity check. The student must still sign in and accept.
- **AC-07.06** — *Given* The invitation names Algebra B instead of Algebra A. *When* Request correction, describe the mismatch, then have the tutor correct and reissue it. *Then* The replacement shows Algebra A and the intended tutor before acceptance.
- **AC-07.07** — *Given* A replacement is issued but unopened. *When* Inspect class access and the student record. *Then* Issuance alone does not link an account or add another enrollment.
- **AC-07.08** — *Given* A correction request is open but the recipient is unverified. *When* Leave before issuing a replacement. *Then* No new invitation has been sent and the learner has no new portal access.

## UC08 — Accept a class invitation

- **ID:** UC08 · **Diagram ref:** Flow 03 · Accept a class invitation
- **Actor(s):** Student or invited guest
- **Description:** Link a student account to the correct enrolled record after reviewing the invitation.
- **Preconditions:**
  1. An invitation identifies an enrolled record and class.
  2. The recipient can open the invitation.
- **Basic flow:**
  1. The student opens the invitation received from the tutor.
  2. The system validates the invitation before offering acceptance.
  3. The student signs in or registers if needed. The system restores the same invitation.
  4. The system displays the class and tutor names. The student reviews them.
  5. The student confirms acceptance of the expected class.
  6. The system rechecks validity and existing links, then links this account to the intended enrolled record.
  7. The student opens the linked class in the portal and can view its existing personal records.
- **Alternative flows:**
  - **2a. Expired:** Request a replacement in UC07 and finish this attempt.
  - **4a. Unexpected class:** The student selects Request correction and describes the mismatch. The system associates the report with this invitation and shows it to the issuing tutor. Finish with the invitation unaccepted. The tutor can verify and reissue it in UC07.
  - **6a. Invitation expired during sign-in:** The system declines acceptance and offers the replacement path in UC07.
  - **6b. Already accepted by the same account:** Show its existing class access without duplicating the link.
  - **6c. Record is linked to a different account:** The system refuses the new link and directs the student to the tutor for review. The existing account keeps its link.
  - **4b. Issue description empty:** Require a nonblank description and retain the invitation context.
  - **4c. Report canceled or submission fails:** Cancel returns to class review. On failure, show that submission was not confirmed and allow retry. Neither outcome links the account.
- **Postconditions:**
  - *Success:* Acceptance grants access to the existing class record. Reporting a mismatch instead makes the issue available to the tutor and leaves access unchanged.
  - *Failure:* No new account-to-record link is created on rejection or expiry.
- **Special requirements:**
  - Check invitation validity again when the student accepts.
  - Reject acceptance if the learner record is already linked to a different account.
  - Keep the learner’s original enrollment and attendance history after linking.

### Developer self-tests

- **AC-08.01** — *Given* An's valid invitation references her existing enrolled record. *When* Sign in, verify Algebra A and the tutor, then accept. *Then* Her account links to that record. Algebra A appears in her portal and a second student record is not created.
- **AC-08.02** — *Given* An opens an expired invitation. *When* Attempt to proceed. *Then* The expired path offers a resend request through UC07. No link or new class access is created.
- **AC-08.03** — *Given* A valid invitation displays the wrong class. *When* Choose Request correction and describe the problem. *Then* UC07 receives the issue. The displayed class is not granted.
- **AC-08.04** — *Given* An has no account. *When* Register from the invitation, sign in and return to it. *Then* She reviews the same class before accepting. Registration alone grants no access.
- **AC-08.05** — *Given* A learner record already has an account link. *When* Attempt acceptance with a different signed-in account. *Then* The original link survives and no class access is granted to the second account.
- **AC-08.06** — *Given* An expects Algebra A and sees Algebra B. *When* Submit a correction and inspect the tutor’s view. *Then* The tutor sees the report for that invitation. Neither class is newly linked to An.
- **AC-08.07** — *Given* An opens the correction form. *When* Cancel before submitting and reopen the portal. *Then* There is no new report, replacement invitation or class access.
- **AC-08.08** — *Given* A valid invitation shows an unexpected class. *When* Submit spaces as the issue description. *Then* The tutor receives no empty report and the student can enter the issue for the same invitation.

## UC09 — Schedule a one-time fixed lesson

- **ID:** UC09 · **Diagram ref:** Flow 04 · Schedule a one-time fixed lesson
- **Actor(s):** Tutor
- **Description:** Schedule one dated lesson for students active in a Fixed Schedule class.
- **Preconditions:**
  1. The tutor manages the class.
  2. Its Scheduling Mode is Fixed Schedule.
- **Basic flow:**
  1. The tutor opens Calendar, chooses Create and selects a class.
  2. For a fixed class, the tutor chooses One-time and enters the date, start time and duration.
  3. The system validates the time range and checks the resulting interval against the tutor’s calendar.
  4. The tutor reviews the available time and confirms the lesson.
  5. The system saves one occurrence and selects students whose enrollment is active on that date.
  6. The system displays the lesson on the tutor’s calendar and each eligible linked student’s calendar.
- **Alternative flows:**
  - **2a. Flexible class selected:** Follow UC11 to publish available slots.
  - **2b. Recurring lesson:** Continue in UC10 to configure the series.
  - **3a. Conflict:** Show the conflicting lesson, let the tutor choose another time and repeat step 3.
  - **3b. Invalid duration:** The system identifies the invalid time interval. The tutor returns to step 2 before a conflict check or save.
  - **4a. Tutor abandons the schedule:** Exit without creating the proposed lessons.
- **Postconditions:**
  - *Success:* The selected dated lessons appear with the appropriate rosters.
  - *Failure:* Unconfirmed dates are not published.
- **Special requirements:**
  - Include only students active in the class on the lesson date.
  - Saving one one-time lesson creates exactly one calendar occurrence.
  - Creating the lesson leaves attendance unmarked and tuition unchanged.

### Developer self-tests

- **AC-09.01** — *Given* A linked student belongs to Algebra A and Monday at 18:00 is free. *When* Schedule one Algebra A lesson at that time. *Then* One occurrence appears at 18:00 on both calendars.
- **AC-09.02** — *Given* The tutor needs three weekly dates. *When* Choose Recurring before saving. *Then* UC10 handles the series and no separate one-time lesson has been saved.
- **AC-09.03** — *Given* One requested time overlaps an existing tutor lesson. *When* Submit, review the conflicting lesson, then choose a free time. *Then* The overlap is identified before saving. The successful retry appears at the new time and the original lesson retains its time.
- **AC-09.04** — *Given* A free time is selected with zero duration. *When* Submit the proposed lesson. *Then* The interval is flagged. Neither calendar contains the lesson.

## UC10 — Create a recurring fixed lesson series

- **ID:** UC10 · **Diagram ref:** Flow 04 · Set a one-time or recurring lesson for active class students
- **Actor(s):** Tutor
- **Description:** Create multiple linked occurrences from one recurrence choice.
- **Preconditions:**
  1. The tutor manages a fixed-schedule class.
  2. The intended recurrence and time span are known.
- **Basic flow:**
  1. The tutor selects a fixed class in Calendar and chooses Recurring.
  2. The tutor enters the start date, lesson time, repetition pattern and series scope.
  3. The system derives the individual dates and checks every lesson interval for a conflict.
  4. The tutor reviews the proposed dates and confirms the series.
  5. The system saves the confirmed occurrences and evaluates enrollment separately on each lesson date.
  6. The tutor reopens the series and can select individual occurrences to move in UC12 or cancel in UC14.
- **Alternative flows:**
  - **2a. Only one lesson needed:** Switch to UC09 before saving.
  - **3a. One occurrence overlaps:** Identify its date and conflicting lesson. Revise the proposed schedule and repeat step 3. Partial acceptance requires a PO rule.
  - **3b. Recurrence produces no dates:** The system shows that there are no occurrences to save. The tutor revises the recurrence at step 2.
  - **5a. Unknown save result:** Reload the series before retrying. A retry of the same confirmed request must not duplicate its occurrences.
- **Postconditions:**
  - *Success:* The confirmed dates appear as distinct lessons belonging to the series.
  - *Failure:* An unconfirmed proposal creates no lessons.
- **Special requirements:**
  - Check every proposed occurrence for conflicts before confirming the series.
  - Determine the roster separately for each occurrence date.
  - Retrying the same confirmed series request must not duplicate any occurrence.

### Developer self-tests

- **AC-10.01** — *Given* A series meets on 4, 11 and 18 May and An joins on 10 May. *When* Save the series and inspect each roster. *Then* An is absent from the 4 May roster and included on 11 and 18 May.
- **AC-10.02** — *Given* Only 11 May conflicts with an existing lesson. *When* Preview the three proposed dates and leave before saving. *Then* The tutor can identify 11 May as the conflict. None of the three proposed lessons has been published.
- **AC-10.03** — *Given* The proposed range ends before its first lesson. *When* Preview the series. *Then* No occurrences are offered for confirmation and no lessons are created.

## UC11 — Publish flexible booking slots

- **ID:** UC11 · **Diagram ref:** Flow 04 · Publish flexible booking slots
- **Actor(s):** Tutor
- **Description:** Make selected times available for invited students to book.
- **Preconditions:**
  1. The tutor manages a Flexible Self-Booking class.
  2. The tutor can open its calendar.
- **Basic flow:**
  1. The tutor opens Calendar, chooses Create and selects a flexible class.
  2. The tutor enters slot dates, start and end times and an optional maximum number of places per slot.
  3. The system validates each interval, any supplied capacity and the tutor’s availability.
  4. The tutor reviews the valid times and selects Publish.
  5. The system saves the slots with their individual limits and empty rosters.
  6. Eligible students with linked class access can view and book those slots through UC28.
- **Alternative flows:**
  - **2a. Capacity omitted:** Publish without a seat limit if the times are valid.
  - **3a. Conflict:** Identify the conflicting time and return to step 2.
  - **3b. Invalid time range or invalid seat limit:** Highlight the field and return to step 2.
  - **3c. Capacity is fractional:** The system requests a positive whole number or an empty limit. The tutor corrects the slot at step 2.
- **Postconditions:**
  - *Success:* Published slots are available for UC28. Publishing reserves no student seats.
  - *Failure:* Invalid or conflicting slots are not published in this attempt.
- **Special requirements:**
  - Accept an empty seat limit or a positive whole number for each slot.
  - Treat an empty seat limit as unlimited capacity.
  - A newly published slot has zero confirmed bookings.

### Developer self-tests

- **AC-11.01** — *Given* A tutor has a flexible class and two free times. *When* Publish one slot with two places and one without a limit. *Then* Both become available to linked students. Both rosters are empty.
- **AC-11.02** — *Given* The proposed time overlaps an existing tutor lesson. *When* Attempt to publish, then select a free time. *Then* The conflict identifies the occupied time. Only the corrected slot appears for booking.
- **AC-11.03** — *Given* A valid free interval has a capacity of 1.5. *When* Attempt publication, correct capacity to 2 and publish. *Then* Only the corrected slot becomes available and it has exactly two places.

## UC12 — Reschedule selected lesson occurrences

- **ID:** UC12 · **Diagram ref:** Flow 04 · Reschedule selected lesson occurrences
- **Actor(s):** Tutor
- **Description:** Move a lesson or selected dates in a recurring series.
- **Preconditions:**
  1. The tutor manages an existing lesson.
  2. The tutor can identify the occurrence or dates to move.
- **Basic flow:**
  1. The tutor selects the existing lesson to move in Calendar.
  2. For a series, the tutor selects the specific occurrences affected by the move.
  3. The tutor supplies the replacement date and time for each selected occurrence.
  4. The system validates the replacements and checks the tutor’s availability across the selected dates.
  5. The tutor confirms the proposed changes. The system updates the selected occurrences using their original identities.
  6. The tutor and affected students see the revised times. Unselected occurrences retain their saved times.
- **Alternative flows:**
  - **2a. Single lesson:** Use that occurrence and continue at step 3.
  - **4a. Conflict:** Show the conflicting lesson. Keep the saved times and return to step 3.
  - **4b. Proposed time becomes occupied:** The system identifies the affected occurrence, retains its original time and returns the tutor to step 3.
  - **5a. Save fails:** Report the failure and reopen the saved schedule before retrying.
- **Postconditions:**
  - *Success:* Only selected occurrences display their new times.
  - *Failure:* Unsuccessful edits preserve the prior schedule.
- **Special requirements:**
  - Keep the original lesson ID when its time changes.
  - Update only the occurrences the tutor selected.
  - A rejected move must preserve the previously saved lesson times on both calendars.

### Developer self-tests

- **AC-12.01** — *Given* A class has three weekly lessons and only the middle date is selected. *When* Move that occurrence from 18:00 to 19:00. *Then* Both calendars show the middle date once at 19:00. The other two dates remain at 18:00.
- **AC-12.02** — *Given* Two dates in a series are selected and available at the new times. *When* Save the selected changes. *Then* Both selected dates reflect the new times on each relevant calendar.
- **AC-12.03** — *Given* The requested replacement time overlaps a tutor lesson. *When* Attempt the move, inspect the conflict and choose a free time. *Then* The conflicting proposal is not published. A valid retry moves the selected lesson.
- **AC-12.04** — *Given* Two signed-in sessions for the same tutor account compete for one interval. *When* Save the conflicting change and reopen both lessons. *Then* The rejected move retains its previous time and no second overlapping lesson is committed.

## UC13 — Schedule an individual make-up lesson

- **ID:** UC13 · **Diagram ref:** Flow 04 · Schedule an individual make-up lesson
- **Actor(s):** Tutor
- **Description:** Arrange a replacement lesson for one student’s recorded absence.
- **Preconditions:**
  1. An absence is saved for a student and original lesson.
  2. The tutor manages that lesson.
- **Basic flow:**
  1. The tutor selects the student’s saved absence and chooses Schedule make-up.
  2. The system opens Calendar with the student and original lesson identified.
  3. The tutor enters a make-up date and time and reviews the intended student.
  4. The system checks the proposed interval for conflicts and verifies the selected absence.
  5. The tutor confirms. The system saves one make-up linked to the learner and original lesson.
  6. The tutor and the selected student can view the make-up. The original attendance remains in history.
- **Alternative flows:**
  - **1a. Calendar entry:** Choose Make-up, select the student’s absence and continue at step 2.
  - **4a. Conflict:** Show the conflicting lesson and return to step 3.
  - **4b. Absence was corrected before confirmation:** The system reports that the original entry is no longer absent. The tutor returns to attendance to verify the student’s current status.
  - **5a. Tutor exits before saving:** Keep the original absence and finish without scheduling a make-up.
- **Postconditions:**
  - *Success:* One individual make-up references the original lesson and absent student.
  - *Failure:* No make-up is scheduled by the failed attempt.
- **Special requirements:**
  - Link each make-up to one absent student and the original lesson.
  - Include only that student on the make-up roster.
  - Scheduling the make-up must preserve the original attendance entry.

### Developer self-tests

- **AC-13.01** — *Given* An was absent and Mai attended the same group lesson. *When* Schedule a make-up for An at an available time. *Then* An and the tutor see the make-up. Mai receives no make-up lesson. The original lesson still records An as absent.
- **AC-13.02** — *Given* The tutor starts in attendance follow-up with An selected. *When* Choose Schedule make-up. *Then* The scheduling screen retains An and the original group lesson.
- **AC-13.03** — *Given* A make-up time overlaps another tutor lesson. *When* Review the conflict and choose another time. *Then* Only the available time is saved, still linked to the same absence.
- **AC-13.04** — *Given* An was absent when scheduling opened but is now marked present. *When* Confirm the proposed make-up. *Then* No new lesson is linked to the obsolete absence.

## UC14 — Cancel selected lesson occurrences

- **ID:** UC14 · **Diagram ref:** Flow 04 · Cancel selected lesson occurrences
- **Actor(s):** Tutor
- **Description:** Cancel specific scheduled lessons and communicate their status through the calendars.
- **Preconditions:**
  1. The tutor manages the lesson.
  2. At least one scheduled occurrence can be selected.
- **Basic flow:**
  1. The tutor selects the scheduled lesson to cancel.
  2. For a series, the tutor chooses the affected dates.
  3. The system displays the selected occurrences. The tutor reviews them and confirms cancellation.
  4. The system marks only the confirmed occurrences as canceled and preserves their identities.
  5. The tutor reopens the calendar to verify the affected dates.
  6. Students with access see those lessons as canceled on their calendars.
- **Alternative flows:**
  - **2a. Single occurrence:** Continue with that lesson at step 3.
  - **3a. Keep lesson:** Close confirmation. The selected lessons remain scheduled.
  - **4a. Update fails:** Show the failure and reload the saved statuses before retrying.
  - **4b. Occurrence already canceled:** The system displays its saved canceled status. The tutor can reopen the remaining selected dates without canceling the same occurrence again.
- **Postconditions:**
  - *Success:* The confirmed occurrences appear as canceled.
  - *Failure:* Declining or failing to save leaves prior statuses in place.
- **Special requirements:**
  - Mark only the confirmed occurrences as canceled.
  - Display the canceled status on both the tutor’s calendar and affected students’ calendars.
  - Choosing Keep lesson must preserve the scheduled status.

### Developer self-tests

- **AC-14.01** — *Given* A single lesson is scheduled. *When* Select Cancel and confirm. *Then* The lesson appears as canceled on tutor and student calendars.
- **AC-14.02** — *Given* Only one date in a recurring series is selected. *When* Confirm cancellation. *Then* Only that date is marked canceled. The other dates remain scheduled.
- **AC-14.03** — *Given* A cancellation confirmation is open. *When* Choose Keep lesson. *Then* The selected lesson stays scheduled on both calendars.
- **AC-14.04** — *Given* A cancellation succeeds but the tutor misses its confirmation. *When* Submit the same cancellation again. *Then* The original occurrence remains canceled once and other dates remain scheduled.

## UC15 — Record lesson attendance

- **ID:** UC15 · **Diagram ref:** Flow 05 · Record lesson attendance
- **Actor(s):** Tutor
- **Description:** Capture who attended and apply the class policy to billable student sessions.
- **Preconditions:**
  1. The tutor manages the lesson.
  2. The lesson has an identifiable date and scheduling mode.
- **Basic flow:**
  1. The tutor opens a lesson from Today or Calendar.
  2. The system loads students active on the fixed lesson date or students with confirmed bookings for the flexible slot.
  3. The tutor selects each intended roster entry and marks Present or Absent.
  4. The tutor selects Save. The system validates the submitted students against this lesson’s roster and saves the marks.
  5. The system refreshes each saved history. For an explicitly billable student session, it applies UC17 or UC22 according to class policy.
  6. The tutor finishes or selects a saved absence for UC13.
- **Alternative flows:**
  - **2a. Individual make-up:** Load the student linked to the original absence.
  - **3a. Student unmarked:** Leave the status Pending and continue at step 4.
  - **4a. Submitted learner is outside the roster:** The system identifies the invalid learner and asks the tutor to reload the roster and review the marks before resubmitting.
  - **6a. Incorrect entry:** Reopen that student’s status in UC16.
- **Postconditions:**
  - *Success:* Saved statuses appear in the appropriate histories. Each billable session has one policy-specific effect.
  - *Failure:* A failed attendance save cannot trigger a charge or debit for the failed change.
- **Special requirements:**
  - For a fixed class, accept attendance only for students active on the lesson date. For a flexible slot, accept it only for confirmed bookings.
  - Keep an unmarked roster entry Pending until the tutor records a status.
  - Saving the same billable attendance twice must produce only one charge or one prepaid-session deduction.

### Developer self-tests

- **AC-15.01** — *Given* Three students are enrolled on the lesson date. *When* Mark one present, one absent and leave one unmarked. Save and reopen. *Then* The first two have their selected statuses and the third remains pending.
- **AC-15.02** — *Given* A student joins the class the day after this lesson. *When* Open its attendance list. *Then* The later enrollee is excluded from this lesson's list.
- **AC-15.03** — *Given* An has a saved absence. *When* Choose Schedule make-up on An's entry. *Then* UC13 opens with An and the original lesson identified. Her absence remains in history.
- **AC-15.04** — *Given* Two students are enrolled in a flexible class and only An confirmed the 10:00 slot. *When* Open attendance for that slot. *Then* An appears once. The other student has no roster entry for that slot.
- **AC-15.05** — *Given* Mai is enrolled in a flexible class but only An booked this slot. *When* Submit a mark for Mai for this slot. *Then* No attendance entry or tuition event is created for Mai.

## UC16 — Correct a saved attendance entry

- **ID:** UC16 · **Diagram ref:** Flow 05 · Correct a saved attendance entry
- **Actor(s):** Tutor
- **Description:** Correct one student’s status and refresh the associated tuition review.
- **Preconditions:**
  1. The tutor manages the lesson.
  2. An identifiable attendance entry or flagged pending entry exists.
- **Basic flow:**
  1. The tutor opens the lesson from attendance follow-up or the originating tuition review.
  2. The tutor selects one learner and inspects the current recorded status.
  3. The tutor selects the corrected status and submits the change.
  4. The system validates the selected learner and lesson, updates that entry and refreshes the individual attendance history.
  5. The system refreshes the applicable tuition details and restores the originating student and class if the tutor came from Tuition.
  6. The tutor verifies the corrected lesson status and any affected item in the review.
- **Alternative flows:**
  - **3a. Save rejected:** Show the error and reopen the saved entry before retrying.
  - **4a. Same status submitted again:** Preserve one attendance entry and one applicable charge or credit deduction.
  - **4b. Entry has changed since it was opened:** The system shows the latest saved status. The tutor reviews that value at step 2 before submitting a fresh correction.
  - **5a. Correction affects an issued invoice or posted debit:** Identify the affected transaction for reconciliation under the PO’s adjustment rule.
- **Postconditions:**
  - *Success:* The corrected status is visible for the selected student.
  - *Failure:* A failed correction preserves the existing status and tuition record.
- **Special requirements:**
  - Update the existing attendance entry for the selected student and lesson.
  - Preserve every other student’s status when saving the correction.
  - Saving the same correction twice must not produce a second tuition charge or package deduction.

### Developer self-tests

- **AC-16.01** — *Given* An is marked absent and Mai is marked present. *When* Correct An to present, save, then reopen the lesson and An's portal. *Then* An shows present in both views. Mai's entry is still present and An has one entry for this lesson.
- **AC-16.02** — *Given* Attendance was opened from An's Algebra tuition review. *When* Save the correction and resume reconciliation. *Then* The active student is An and the class is Algebra. The lesson's updated status is available in the breakdown.
- **AC-16.03** — *Given* A billable lesson is already present in the breakdown. *When* Reopen and save its correct present status again. *Then* The lesson appears once in the itemized charges and is counted once in the total.
- **AC-16.04** — *Given* Two tutor sessions open the same attendance entry. *When* Save a correction in one and try to overwrite it using the stale entry in the other. *Then* The tutor can inspect the latest status before committing a replacement.

## UC17 — Include a billable post-paid session in tuition

- **ID:** UC17 · **Diagram ref:** Flow 06 (triggered by Flow 05) · Apply class tuition policy → retrieve billable sessions
- **Actor(s):** System, following a tutor’s attendance save
- **Description:** Make one eligible student session available as a post-paid charge before invoice finalization.
- **Preconditions:**
  1. The class uses Post-paid Per Session.
  2. A saved student session is explicitly billable under the applicable rule.
- **Basic flow:**
  1. The system receives a saved attendance result and identifies the student, class and lesson that incurred the billable session.
  2. The system checks class policy, applicable rate and lesson time against the student–class cutoff.
  3. The system includes the eligible session once at its applicable rate in the open billing interval.
  4. The tutor opens UC18 for the same student and class.
  5. The system displays the item with its lesson date and amount. A repeated attendance save resolves to the same item.
- **Alternative flows:**
  - **1a. Pending or explicitly non-billable:** Exclude the session from new charges and finish.
  - **2a. Prepaid policy applies:** Use UC22 for the billable session.
  - **2b. Session falls in a finalized interval:** Exclude it from the current interval. A later correction follows the PO’s adjustment rule.
  - **2c. Rate missing or disputed:** Surface the affected item for reconciliation in UC18 before finalization.
  - **3a. Session already counted:** The system reuses the existing student–lesson item and finishes without increasing the current total.
- **Postconditions:**
  - *Success:* One billable session contributes its applicable amount once to the student’s current charges.
  - *Failure:* An ineligible session adds no new charge. An unresolved rate must not silently produce a final charge.
- **Special requirements:**
  - Count each billable student–lesson pair once at its applicable session rate.
  - Exclude pending and explicitly non-billable sessions from new charges.
  - Recognizing a charge must not issue an invoice or post a receipt.

### Developer self-tests

- **AC-17.01** — *Given* An and Mai attended one explicitly billable lesson at VND 200,000 per student. *When* Save twice and open each post-paid review. *Then* Each student has one VND 200,000 item, with no new receipt or issued invoice.
- **AC-17.02** — *Given* A flexible post-paid slot is published and An books it. *When* Inspect tuition before the lesson becomes billable and again after an explicitly billable attendance save. *Then* Booking alone adds zero. After the save An has one dated charge and unbooked students have none.
- **AC-17.03** — *Given* One billable post-paid lesson already contributes VND 200,000. *When* Replay the same attendance update. *Then* The current total for this lesson remains VND 200,000 and its item appears once.

## UC18 — Review post-paid charges since the last invoice cutoff

- **ID:** UC18 · **Diagram ref:** Flow 06 · Review post-paid charges since the last invoice cutoff
- **Actor(s):** Tutor
- **Description:** Check the eligible sessions and preview the amount due before issuing an invoice.
- **Preconditions:**
  1. The class uses Post-paid Per Session.
  2. The tutor selects one student and class with an established cutoff.
- **Basic flow:**
  1. The tutor opens Tuition and selects a student and post-paid class.
  2. The system captures the previous cutoff and review time, then retrieves billable sessions in that interval.
  3. The tutor checks each lesson’s date, attendance and applicable rate against the source record.
  4. The system shows itemized charges, previous balance and posted receipts. The tutor reviews the resulting amount due.
  5. The tutor closes the preview or requests finalization in UC19.
  6. The system retains the existing cutoff until an invoice is successfully finalized.
- **Alternative flows:**
  - **2a. First cutoff is undefined:** The system identifies the missing starting boundary. The tutor cannot confirm a calculated interval until the PO-approved first-cutoff rule is applied.
  - **3a. Missing attendance:** Open the flagged lesson in UC15 or UC16, save attendance and return to the same student and class. Refresh the review.
  - **3b. Session or rate discrepancy:** Inspect and correct the source record, then repeat steps 2–4.
  - **4a. No eligible sessions:** Show an empty itemization and preserve previous balance and receipt history.
  - **5a. Record an actual payment:** Follow UC20 independently of finalization.
- **Postconditions:**
  - *Success:* The tutor sees an itemized preview. Preview alone leaves last_cutoff unchanged.
  - *Failure:* An incomplete review cannot advance the cutoff or issue an invoice.
- **Special requirements:**
  - Include a billable session only when its time is after the previous cutoff and at or before the review time.
  - Count each eligible charge and posted receipt once in the displayed balance.
  - Closing or refreshing a preview must preserve the existing cutoff.

### Developer self-tests

- **AC-18.01** — *Given* Opening balance is VND 100,000, billable lessons cost 200,000 and 250,000, and receipts are 300,000. *When* Review this student's current billing interval. *Then* The breakdown retains the two different lesson rates and the balance due is VND 250,000.
- **AC-18.02** — *Given* One past lesson is unmarked. *When* Open the flagged lesson, save attendance and return. *Then* The same student and class reopen. The lesson is no longer pending and the breakdown uses its saved status.
- **AC-18.03** — *Given* One lesson has an incorrect applicable rate. *When* Correct the source record and recalculate. *Then* The revised lesson amount and total agree. Unrelated lesson rates and saved receipts are unchanged.
- **AC-18.04** — *Given* A balance has been reviewed. *When* Finish, or choose Record a payment now. *Then* Finishing creates no receipt. Choosing payment enters UC20 with the same student.
- **AC-18.05** — *Given* The last cutoff is 1 May at 10:00 and review time is 8 May at 10:00. Billable sessions occur at both boundaries and one minute after review time. *When* Preview twice. *Then* Only the session at the review-time boundary is listed. Neither preview changes the cutoff.
- **AC-18.06** — *Given* A new post-paid enrollment has no cutoff or configured initial boundary. *When* Open its first preview. *Then* No guessed billing period becomes a finalized invoice and no cutoff is advanced.

## UC19 — Finalize a post-paid invoice

- **ID:** UC19 · **Diagram ref:** Flow 06 · Finalize a post-paid invoice
- **Actor(s):** Tutor
- **Description:** Close a reviewed billing interval and establish the next cutoff.
- **Preconditions:**
  1. The tutor completed UC18 for one student and post-paid class.
  2. The reviewed interval has a known previous cutoff and review timestamp.
- **Basic flow:**
  1. The tutor opens the reviewed post-paid preview and checks its student, class, cutoff and itemized amounts.
  2. The tutor chooses Finalize invoice for that snapshot.
  3. The system rechecks the previous cutoff, eligible items and their rates against the reviewed snapshot.
  4. The system saves one invoice with those items and advances the same student–class cutoff to the reviewed timestamp in the same operation.
  5. The system confirms the invoice and displays its saved items. The tutor can open UC20 if money was received.
  6. The next review starts after the invoice cutoff and includes eligible later sessions.
- **Alternative flows:**
  - **2a. Preview only:** Close the preview without issuing an invoice or changing last_cutoff.
  - **3a. Stale preview:** Reload the current billing state and return to UC18 before finalizing.
  - **4a. Retry after lost confirmation:** Show the already issued invoice for this finalization without billing the interval again.
  - **4b. Invoice write fails:** The system reports that finalization failed. The tutor reloads the review in UC18 before retrying. The invoice and cutoff must succeed together.
- **Postconditions:**
  - *Success:* The invoice is available and the next review starts after its cutoff.
  - *Failure:* A failed save cannot leave a new cutoff without its invoice.
- **Special requirements:**
  - Save the invoice and its cutoff together. If either write fails, save neither.
  - Set the new cutoff to the timestamp shown in the confirmed preview.
  - Retrying the same finalization must return the existing invoice.

### Developer self-tests

- **AC-19.01** — *Given* A preview ends at 12:00. Another billable session occurs at 12:05. *When* Finalize the 12:00 snapshot at 12:10, retry the same request, then preview again. *Then* There is one invoice ending at 12:00. The 12:05 session appears in the next preview.
- **AC-19.02** — *Given* Two tutor tabs preview the same interval. *When* Finalize in one tab and then confirm in the other. *Then* The interval is invoiced once. Both tabs resolve to the saved result or a refreshed review.
- **AC-19.03** — *Given* The invoice write fails before completion. *When* Attempt finalization and inspect the same student–class pair. *Then* There is no partial invoice or advanced cutoff. A successful retry closes the interval once.

## UC20 — Record a post-paid payment

- **ID:** UC20 · **Diagram ref:** Flow 06 · Record a post-paid payment
- **Actor(s):** Tutor
- **Description:** Record money actually received and show how much is still owed.
- **Preconditions:**
  1. The tutor manages the student’s post-paid class.
  2. An actual payment has been received.
- **Basic flow:**
  1. The tutor opens the intended student’s post-paid tuition record and checks the selected class and current balance.
  2. The tutor enters the amount actually received and payment date, then submits.
  3. The system validates the student–class pair, the positive amount and the payment date.
  4. The system saves one dated receipt and updates transaction history and the balance together.
  5. The system displays Paid in full for zero remaining or the remaining amount for a partial payment.
  6. The tutor reopens the history and can identify the receipt by student, class, amount and date.
- **Alternative flows:**
  - **2a. No new payment:** Exit with the existing balance and receipt history.
  - **3a. Invalid or missing amount or date:** Highlight the field and return to step 2.
  - **3b. Amount is zero or negative:** The system identifies the amount field and returns the tutor to step 2 with the selected student, class and date retained.
  - **4a. Save fails:** Show an error, reload the saved history and retry the same payment without duplicating it.
- **Postconditions:**
  - *Success:* One receipt appears for the actual payment and the updated balance is visible.
  - *Failure:* A rejected payment changes neither history nor balance.
- **Special requirements:**
  - Require a positive payment amount and a valid payment date.
  - Post the receipt and balance change together for the selected student and class.
  - Posting a receipt must preserve the last invoice cutoff.

### Developer self-tests

- **AC-20.01** — *Given* An owes VND 250,000. *When* From Tuition choose Record a payment, select An and save VND 150,000 with a date. *Then* One receipt appears for An. Her balance is VND 100,000 and the portal reflects it.
- **AC-20.02** — *Given* An has VND 100,000 remaining after a partial payment. *When* Continue from UC18 and record VND 100,000. *Then* An is already selected. The receipt is added and her balance becomes zero with paid-in-full status.
- **AC-20.03** — *Given* An owes VND 250,000. *When* Submit VND 150,000 with no payment date. *Then* The date is flagged. History has no new receipt and her balance remains VND 250,000.
- **AC-20.04** — *Given* A payment failed validation because its date was empty. *When* Fill in the date and submit the corrected payment once. *Then* Exactly one new receipt is visible. The balance falls by the amount received once.
- **AC-20.05** — *Given* The cutoff is 8 May and a dated payment of VND 50,000 has been received. *When* Record the payment directly and reopen Tuition. *Then* One receipt appears. The cutoff is still 8 May.
- **AC-20.06** — *Given* A valid payment date is supplied with a zero amount. *When* Submit, then correct the amount to VND 50,000. *Then* The first attempt adds no receipt. The retry posts one receipt for VND 50,000.

## UC21 — Credit a prepaid package purchase

- **ID:** UC21 · **Diagram ref:** Flow 06 · Credit a prepaid package purchase
- **Actor(s):** Student as purchaser, tutor or system recording the purchase
- **Description:** Add the purchased number of sessions to one student’s package balance in one class.
- **Preconditions:**
  1. The class uses Prepaid Session Package.
  2. A completed purchase identifies the student, class and package size N.
- **Basic flow:**
  1. The tutor or purchase-recording system identifies a confirmed purchase for the student and prepaid class.
  2. The system reads the package size N from the confirmed purchase.
  3. The system verifies the student–class pair, positive whole-session count and purchase reference, then checks for prior posting.
  4. The system records one purchase and increases this package balance by N sessions.
  5. The system displays the dated purchase, sessions added and revised number of sessions remaining.
  6. The student can verify the same purchase and balance in UC31.
- **Alternative flows:**
  - **2a. Invalid or missing package size:** Correct the purchase details before posting.
  - **3a. Purchase already credited:** Return its existing result without adding more credits.
  - **3b. Purchase belongs to another class:** The system identifies the mismatch and returns the tutor to the purchase record for verification before posting.
  - **4a. Save fails:** Report the failure and retry against the same purchase reference.
- **Postconditions:**
  - *Success:* One package purchase adds exactly N credits to the specified balance.
  - *Failure:* A failed or duplicate posting adds no credits.
- **Special requirements:**
  - Accept a package size only if it is a positive whole number of sessions.
  - Add exactly the purchased number of sessions to the selected student’s package for that class.
  - Posting the same purchase reference twice must increase the balance only once.

### Developer self-tests

- **AC-21.01** — *Given* An has two credits in Algebra and four in English. *When* Record a confirmed eight-session Algebra purchase and retry the same purchase reference. *Then* Algebra shows ten credits and one purchase. English still shows four.
- **AC-21.02** — *Given* A prepaid purchase specifies zero sessions. *When* Attempt to post it. *Then* The size is flagged. The balance and purchase history do not change.
- **AC-21.03** — *Given* A confirmed eight-session purchase belongs to English while Algebra is selected. *When* Attempt to apply it to Algebra. *Then* Neither class balance changes from the mismatched request.

## UC22 — Deduct one credit for a billable session

- **ID:** UC22 · **Diagram ref:** Flow 06 · Deduct one credit for a billable session
- **Actor(s):** System, triggered by a billable student session
- **Description:** Apply the prepaid tuition policy once for the student who incurred the billable session.
- **Preconditions:**
  1. The student belongs to a prepaid class.
  2. A session for that student has been identified as billable.
- **Basic flow:**
  1. The system receives a saved billable-session update from attendance processing.
  2. The system identifies the student, lesson, class and tuition policy attached to the session.
  3. The system checks for an existing deduction for this student session and reads the available package balance.
  4. If one session is available and no deduction exists, the system records one linked deduction and decreases the package by one in the same operation.
  5. The system displays the resulting session count and the originating lesson in package history.
  6. The student can review the deduction in UC31 without triggering it again.
- **Alternative flows:**
  - **2a. Post-paid policy:** Route the billable session to UC17 with no package deduction.
  - **3a. Duplicate event or repeated attendance save:** Use the existing deduction and finish.
  - **3b. Insufficient credits:** Surface the unresolved session for reconciliation. Whether to allow a negative balance, defer or use another rule requires PO approval.
  - **3c. Session is still pending:** The system leaves the package untouched. Processing can resume when the session meets the applicable billable rule.
  - **4a. Posting fails:** Keep the balance and deduction history consistent and retry the same event.
- **Postconditions:**
  - *Success:* A single billable session consumes one credit from the correct student–class package.
  - *Failure:* A failed posting cannot record a deduction without its matching balance change.
- **Special requirements:**
  - Deduct exactly one prepaid session for each billable student–lesson pair with an available session.
  - Repeated or concurrent processing of the same pair must create only one deduction.
  - A booking or pending attendance entry must consume zero prepaid sessions.

### Developer self-tests

- **AC-22.01** — *Given* An has eight credits and one explicitly billable session. *When* Process its attendance save twice, including concurrent delivery. *Then* One deduction references that session and seven credits remain.
- **AC-22.02** — *Given* An has two credits and two distinct explicitly billable sessions in the same class. *When* Process both events concurrently. *Then* Two deductions reference different sessions and zero credits remain.
- **AC-22.03** — *Given* A student has eight sessions remaining and attendance is unmarked. *When* Book the lesson and reload Tuition. *Then* Eight sessions remain and there is no deduction for that lesson.

## UC23 — Find and inspect a management record

- **ID:** UC23 · **Diagram ref:** Flow 07 · Find and inspect a management record
- **Actor(s):** Tutor
- **Description:** Locate a class, student, lesson or payment before reviewing or changing it.
- **Preconditions:**
  1. The tutor is signed in.
  2. The tutor can open a dashboard metric or record list.
- **Basic flow:**
  1. The tutor opens a dashboard metric or a management record list.
  2. The tutor selects the record type, enters the keyword or date filters and runs the search.
  3. The system applies the criteria within the tutor’s managed records and shows identifying details for each result.
  4. The tutor checks the details and opens the intended record.
  5. The system displays the selected record and its applicable actions. The tutor can finish after inspection.
  6. If the tutor selects an action, the system carries the selected record identity into that workflow.
- **Alternative flows:**
  - **3a. No matches:** Adjust the search criteria and return to step 2.
  - **4a. Selected record is no longer accessible:** The system gives no record details and returns the tutor to the filtered list to select another result.
  - **5a. Class or student action:** Edit class or learner details (UC24), correct dates or end enrollment (UC25), or archive the class (UC26).
  - **5b. Lesson or payment detail:** Follow Flow 04, 05 or 06 carrying the selected record.
- **Postconditions:**
  - *Success:* The intended record or its relevant detail view is open.
  - *Failure:* No record is changed by searching or inspecting it.
- **Special requirements:**
  - Return only records the signed-in tutor manages.
  - Open the selected record by ID, including when multiple results have the same display name.
  - Searching or opening a result must leave its saved values unchanged.

### Developer self-tests

- **AC-23.01** — *Given* A query has no matching results. *When* Change the term or filters and search again. *Then* The revised result list reflects the new search and a matching record can be opened.
- **AC-23.02** — *Given* Two students have similar names. *When* Open the intended result and choose View only. *Then* The opened record matches the selected student. Its saved data are unchanged.
- **AC-23.03** — *Given* A payment appears in filtered results. *When* Open its details. *Then* The detail view identifies the same receipt and student as the selected result.
- **AC-23.04** — *Given* A search result is opened after the tutor loses access. *When* Open its former result or direct record link. *Then* The record is not disclosed and no edit is applied.

## UC24 — Edit class or learner details

- **ID:** UC24 · **Diagram ref:** Flow 07 · Edit class or learner details
- **Actor(s):** Tutor
- **Description:** Update descriptive fields on the selected class or learner while retaining linked records.
- **Preconditions:**
  1. The tutor manages the record.
  2. The tutor has selected a class or learner in UC23.
- **Basic flow:**
  1. The tutor opens Edit details for the selected class.
  2. The system shows the saved class details. The tutor enters a revised descriptive value such as the class name.
  3. The tutor reviews and submits the change.
  4. The system validates the required fields and verifies that this tutor manages this class.
  5. The system saves the edited fields on the existing class and refreshes the record.
  6. The tutor reopens the class and verifies the displayed value and its existing enrollments.
- **Alternative flows:**
  - **2a. Enrollment period change:** Open UC25 for the selected student and class.
  - **3a. Cancel:** Discard unsaved edits and return to record details.
  - **4a. Invalid required field:** Show the field error and return to step 2.
  - **5a. Class update fails:** The system reports the failed save. The tutor reloads the current class, checks the saved name and retries from step 2.
  - **1a. Learner selected:** Verify the learner’s identity, open Edit details and change the descriptive field, such as display name. Submit at step 3. Validate ownership and required fields against the learner ID, save on that learner, and reopen it to check its linked history.
  - **4b. Learner name blank:** Highlight the field and return to the learner form.
  - **5b. Learner save fails:** Report the failure and reload the saved learner before retrying.
- **Postconditions:**
  - *Success:* Only the selected record’s intended details are updated.
  - *Failure:* Discarded or invalid input leaves the saved record intact.
- **Special requirements:**
  - Save descriptive edits against the existing class ID.
  - Changing the class name must preserve its scheduling mode, tuition policy and enrollments.
  - Reject a blank class name and keep the previously saved name.
  - A learner edit must preserve their login, enrollments, attendance and payment records. Never select a learner for update by name alone.

### Developer self-tests

- **AC-24.01** — *Given* Two classes share a display name. *When* Rename only the selected class. *Then* The second class retains its name and enrollments.
- **AC-24.02** — *Given* An existing class has students enrolled. *When* Edit its display name and reopen it. *Then* The new name is visible and the same students remain enrolled.
- **AC-24.03** — *Given* The tutor has only inspected a record. *When* Finish via View only in UC23. *Then* The inspected record retains its previous values.
- **AC-24.04** — *Given* A class name change fails during persistence. *When* Reopen the class after the error. *Then* The prior name and enrollments remain intact.
- **AC-24.05** — *Given* Two students are named Mai and only one belongs to Algebra A. *When* Rename the Algebra A learner, save and inspect both records. *Then* Only the selected learner’s name changes. Each learner retains their own attendance and payments.
- **AC-24.06** — *Given* A student has a linked account and a receipt. *When* Correct their display name and reopen the record. *Then* The same account link and receipt remain associated with the learner.
- **AC-24.07** — *Given* A learner with a linked account has an unsuccessful display-name save. *When* Reopen the learner and their linked history. *Then* The saved name, account link and attendance are unchanged.

## UC25 — Correct enrollment dates or end an enrollment

- **ID:** UC25 · **Diagram ref:** Flow 07 · Update enrollment dates or end enrollment
- **Actor(s):** Tutor
- **Description:** Correct an existing enrollment period or end membership in one class while preserving prior history.
- **Preconditions:**
  1. The selected student has an existing enrollment in the tutor’s class.
  2. The corrected dates or intended effective end date are known.
- **Basic flow:**
  1. The tutor selects the enrollment and verifies the student and class.
  2. The tutor chooses End enrollment and enters the effective end date.
  3. The system displays the effective period. The tutor reviews it and confirms.
  4. The system validates the date order and saves the end date on this enrollment.
  5. The system excludes the student from subsequent fixed-lesson rosters and preserves earlier attendance and financial history.
  6. The tutor verifies a date after the end and checks the same learner’s earlier records.
- **Alternative flows:**
  - **2a. Tutor only wants to correct dates:** Review the stored period, enter the corrected start or end date and submit. Require a start date and reject an end before the start. Update only the selected enrollment and recalculate eligibility on affected dates. Verify the roster immediately before and after the changed boundary.
  - **3a. Tutor cancels:** Leave the enrollment active.
  - **4a. End precedes start:** Flag the dates and return to step 2.
  - **4b. Duplicate end request:** The system returns the saved effective end date if the same change already succeeded. The tutor can finish after reviewing it.
  - **5a. Future flexible bookings already exist:** Flag the affected bookings for the PO-defined handling. Retain historical records.
  - **4c. Correction affects existing history or bookings:** Identify affected records before applying the date change. Retain historical attendance and payments. Retroactive adjustments and existing bookings follow the PO-defined rule.
- **Postconditions:**
  - *Success:* For a date correction, the saved period determines roster eligibility. For an ended enrollment, future attendance lists exclude the student after the effective end. Earlier history remains accessible to the tutor.
  - *Failure:* A rejected change leaves the existing enrollment effective.
- **Special requirements:**
  - Exclude the student from fixed-lesson rosters dated after the enrollment end date.
  - Retain attendance and payments recorded before the enrollment ended.
  - Ending one class enrollment must preserve the student’s other enrollments.

### Developer self-tests

- **AC-25.01** — *Given* An attended on 10 May and ends Algebra enrollment on 20 May. *When* Open the 21 May fixed roster and the 10 May record. *Then* An is excluded on 21 May. The earlier attendance and receipt remain accessible.
- **AC-25.02** — *Given* An belongs to Algebra and English. *When* End Algebra only and inspect the English enrollment. *Then* English retains its original dates and roster eligibility.
- **AC-25.03** — *Given* An enrollment already ends on 20 May. *When* Retry the identical end request. *Then* There is one enrollment period and earlier attendance is still accessible.
- **AC-25.04** — *Given* An is enrolled from 12 May and has no earlier saved attendance. *When* Change the start date to 10 May. *Then* An appears on the 10 May roster and is excluded from the 9 May roster.
- **AC-25.05** — *Given* An attended on 10 May and made a payment before leaving the class. *When* Correct the recorded end date to 20 May and inspect the 21 May roster and earlier history. *Then* An is excluded on 21 May. The 10 May attendance and earlier receipt remain accessible.
- **AC-25.06** — *Given* An is also enrolled in another class. *When* Correct only her Algebra A start date. *Then* The other enrollment retains its dates and future roster membership.
- **AC-25.07** — *Given* An existing enrollment has a saved start date. *When* Clear it and submit. *Then* The field is flagged and reopening the record shows its previous date.

## UC26 — Archive a class

- **ID:** UC26 · **Diagram ref:** Flow 07 · Archive a class
- **Actor(s):** Tutor
- **Description:** Retire the selected class while retaining its historical records.
- **Preconditions:**
  1. The tutor manages an active class.
  2. Its class record is open.
- **Basic flow:**
  1. The tutor opens a managed class and chooses Archive class.
  2. The system displays the selected class identity and asks the tutor to confirm.
  3. The tutor verifies the intended class and confirms archiving.
  4. The system changes that class’s status to Archived and retains its associated historical records.
  5. The tutor reopens the class and checks its status and prior lessons, attendance and financial history.
  6. Other classes remain accessible under their own saved statuses.
- **Alternative flows:**
  - **3a. Go back:** Return to the active class without changing its status.
  - **4a. Archive fails:** Show the failure, reload the current class status and allow retry.
  - **4b. Class already archived:** The system returns the existing archived record and its history. The tutor can finish without another status change.
- **Postconditions:**
  - *Success:* The selected class is archived and its history remains accessible to the tutor.
  - *Failure:* The class retains its prior status if the change fails.
- **Special requirements:**
  - Archive only the class confirmed by the tutor.
  - Keep historical attendance, invoices, receipts and package activity accessible to the tutor after archiving.
  - Retrying an archive request must leave one archived class record.

### Developer self-tests

- **AC-26.01** — *Given* An active class has recorded attendance and receipts. *When* Confirm Archive class and reopen its history. *Then* The class is marked archived and the existing history is accessible.
- **AC-26.02** — *Given* The archive confirmation is open. *When* Choose Go back. *Then* The same class record opens and remains active.
- **AC-26.03** — *Given* Two active classes exist. *When* Archive only Algebra A. *Then* The other class stays active.
- **AC-26.04** — *Given* The first archive succeeds but confirmation is lost. *When* Retry and inspect prior receipts. *Then* The class is archived once and the receipts remain available.

## UC27 — View a personal schedule

- **ID:** UC27 · **Diagram ref:** Flow 08 · View a personal schedule
- **Actor(s):** Student
- **Description:** Find the latest time and status of a fixed lesson or a confirmed flexible booking.
- **Preconditions:**
  1. The student is signed in.
  2. The student portal is reachable.
- **Basic flow:**
  1. The student opens the portal. The system retrieves enrollments linked to the signed-in account.
  2. The student selects a class and opens Schedule.
  3. The system verifies the link and reads the class scheduling mode.
  4. For a fixed class, the student selects a date. The system displays the student’s eligible lesson time and current status.
  5. The student finishes or returns to class selection to inspect another item.
  6. The system retains the scope of the selected student account when loading the next view.
- **Alternative flows:**
  - **1a. No linked enrollment:** Request an invitation and complete UC08, then reopen the portal.
  - **3a. Enrollment is not linked to this account:** The system withholds the schedule and returns the student to their available linked classes.
  - **4a. Flexible class:** Review the time and status of a confirmed booking, or follow UC28 to select an available slot.
  - **4b. No personal lesson on this date:** Show the empty schedule and allow another date.
- **Postconditions:**
  - *Success:* The student sees the latest saved personal schedule or reaches slot booking.
  - *Failure:* No lesson, booking or attendance entry is changed by viewing.
- **Special requirements:**
  - Show personal lessons only for classes linked to the signed-in student.
  - Display the latest saved lesson time and cancellation status.
  - Keep other students’ bookings private.

### Developer self-tests

- **AC-27.01** — *Given* A linked class lesson was moved from 18:00 to 19:00. *When* Open that class and date in the portal. *Then* The lesson appears once at 19:00.
- **AC-27.02** — *Given* The tutor has canceled a lesson. *When* Open that date in the portal. *Then* The lesson is shown as canceled.
- **AC-27.03** — *Given* A signed-in student has no linked enrollment. *When* Open the portal and complete the invitation flow for Class A. *Then* The portal initially directs the student to Flow 03. After linking, Class A is available.
- **AC-27.04** — *Given* An knows the identifier of Mai’s separate class. *When* Open that schedule while signed in as An. *Then* Mai’s class times and bookings are absent from the response.

## UC28 — Book an available class slot

- **ID:** UC28 · **Diagram ref:** Flow 08 · Book an available class slot
- **Actor(s):** Student
- **Description:** Reserve one place in a published flexible slot and join its lesson roster.
- **Preconditions:**
  1. The student is signed in with a linked, eligible enrollment.
  2. The class uses Flexible Self-Booking.
- **Basic flow:**
  1. The student opens available slots for a linked flexible class.
  2. The student selects a published slot and reviews its class, date and time.
  3. The student confirms. The system rechecks eligibility, publication, any existing booking and remaining capacity at confirmation time.
  4. The system reserves one place and records one booking and corresponding roster entry together.
  5. The system confirms the selected time and displays the personal calendar entry.
  6. The tutor can see the same student on that slot’s roster in UC15.
- **Alternative flows:**
  - **2a. No slots available:** Show the empty list and return to the class schedule.
  - **3a. Last seat taken:** Show that the slot is full and return to the updated slot list.
  - **3b. Already booked:** Show the existing confirmation without consuming another seat.
  - **3c. No capacity limit:** Continue to step 4 after verifying eligibility.
  - **3d. Slot withdrawn before confirmation:** The system explains that the time is unavailable and reloads the available slots. The student chooses another at step 2.
- **Postconditions:**
  - *Success:* One confirmed seat, roster entry and calendar lesson identify the same student and slot.
  - *Failure:* The rejected attempt adds no roster entry and consumes no seat.
- **Special requirements:**
  - Recheck slot capacity when confirming the booking. Concurrent requests for the last seat may produce only one successful reservation.
  - Allow at most one confirmed booking per student and slot.
  - Confirming a booking must not create a tuition charge or deduct a prepaid session.

### Developer self-tests

- **AC-28.01** — *Given* One place remains. Two eligible students see it in separate sessions. *When* Confirm both requests concurrently. *Then* Exactly one booking and roster entry are added. The other student sees the updated availability.
- **AC-28.02** — *Given* An has booked an unlimited slot and has eight prepaid credits. *When* Retry the confirmation and reload An’s calendar and balance. *Then* One booking exists, her name appears once on the roster and she still has eight credits.
- **AC-28.03** — *Given* A student lacks a linked enrollment in the class. *When* Attempt to confirm a known slot directly. *Then* No booking, calendar entry or roster entry is created for that student.
- **AC-28.04** — *Given* An opens a published slot which is withdrawn before confirmation. *When* Confirm using the older view. *Then* No booking or roster entry is created and the old time cannot be selected from the refreshed list.

## UC29 — View personal attendance history

- **ID:** UC29 · **Diagram ref:** Flow 08 · View personal attendance history
- **Actor(s):** Student
- **Description:** Inspect the tutor’s saved attendance status for a specific past lesson.
- **Preconditions:**
  1. The student is signed in.
  2. Access to the selected class requires a linked enrollment.
- **Basic flow:**
  1. The student opens the portal and selects a linked class.
  2. The student chooses Attendance. The system lists that student’s past lessons in the class.
  3. The student selects one past lesson by date.
  4. The system verifies access to that student–lesson pair and reads the tutor’s latest saved status.
  5. The system displays the lesson and status in read-only form.
  6. The student finishes or returns to choose another item.
- **Alternative flows:**
  - **1a. No linked enrollment:** Request an invitation via Flow 03 and retry after acceptance.
  - **3a. No past lessons:** Show an empty history and return to class selection.
  - **4a. Entry unmarked:** Show Pending. Do not infer absence.
  - **4b. Lesson belongs to another learner:** The system withholds the entry and returns the student to their own attendance history.
- **Postconditions:**
  - *Success:* The student can read their own saved attendance status.
  - *Failure:* No student can change attendance from this view.
- **Special requirements:**
  - Check the signed-in student’s access to each requested lesson, including direct links.
  - Display an unmarked attendance entry as Pending.
  - Show the tutor’s latest saved correction when the student reloads the history.

### Developer self-tests

- **AC-29.01** — *Given* An was absent and Mai present at the same lesson. *When* Sign in as each student and open attendance for that lesson. *Then* An sees absent and Mai sees present. Each sees only their own status.
- **AC-29.02** — *Given* The tutor has saved a correction for An. *When* Reopen An's attendance history. *Then* An sees the corrected status for the same lesson.
- **AC-29.03** — *Given* An has no linked record yet. *When* Try to open class attendance. *Then* The portal directs An to Flow 03 before showing personal history.
- **AC-29.04** — *Given* An and Mai attended the same group lesson. *When* Use An’s account to request Mai’s attendance entry. *Then* Mai’s status is not returned and no attendance is modified.

## UC30 — View personal post-paid tuition

- **ID:** UC30 · **Diagram ref:** Flow 08 · View personal post-paid tuition
- **Actor(s):** Student
- **Description:** Understand current charges, invoices, payments and the outstanding balance.
- **Preconditions:**
  1. The student is signed in.
  2. The student has a linked enrollment in the class.
- **Basic flow:**
  1. The student selects a linked class and opens Tuition.
  2. The system verifies the account-to-enrollment link and reads the class tuition policy.
  3. For post-paid tuition, the system lists eligible charges since the last cutoff and previously issued invoices separately.
  4. The system shows posted receipts and the resulting outstanding balance for this student and class.
  5. The student inspects a lesson amount or receipt and can select another class or finish.
  6. Opening or refreshing the view leaves the current invoice cutoff unchanged.
- **Alternative flows:**
  - **1a. No linked enrollment:** Request an invitation in Flow 03.
  - **2a. Prepaid class:** Show package activity in UC31.
  - **3a. No new charges:** Show an empty current period. Keep previous invoices, receipts and balance visible.
  - **4a. Balance is fully paid:** The system shows zero outstanding alongside the existing invoice and receipt. The student may return to class selection at step 5.
- **Postconditions:**
  - *Success:* The student sees a read-only breakdown matching the tutor’s saved records.
  - *Failure:* Unauthorized requests disclose no tuition records.
- **Special requirements:**
  - Show charges, invoices and receipts only for the signed-in student and selected class.
  - Keep previously issued invoices visible when the current billing interval has no new charges.
  - Opening or refreshing Tuition must not issue an invoice, post a receipt or advance the cutoff.

### Developer self-tests

- **AC-30.01** — *Given* An's reviewed balance is VND 250,000 before a receipt. *When* Record VND 150,000 through UC20 and open An's post-paid class record. *Then* The receipt appears and the remaining balance is VND 100,000.
- **AC-30.02** — *Given* Two students in the same class have different balances. *When* Open tuition as An. *Then* Only An's charges, receipts and balance are displayed.
- **AC-30.03** — *Given* An has two linked classes. *When* Finish reviewing one item, choose another linked class. *Then* The new view reflects the selected class and its current invoice cutoff.
- **AC-30.04** — *Given* One VND 200,000 invoice is fully covered by a VND 200,000 receipt. *When* Open and refresh the student’s tuition view. *Then* The invoice and receipt remain visible, the balance is zero and no new transaction exists.

## UC31 — View personal prepaid credits

- **ID:** UC31 · **Diagram ref:** Flow 08 · View personal prepaid credits
- **Actor(s):** Student
- **Description:** Explain the remaining credits using package purchases and deductions by session.
- **Preconditions:**
  1. The student is signed in.
  2. The selected prepaid class is linked to this student.
- **Basic flow:**
  1. The student selects the linked class and opens Tuition.
  2. The system verifies the link, identifies the prepaid policy and loads this student’s package for this class.
  3. The student reviews each purchase and its number of sessions added.
  4. The system lists deductions with their originating billable lessons. The student checks the usage against the purchases.
  5. The system shows Sessions remaining. The student finishes or returns to class selection.
  6. Reopening the view displays the latest saved package activity without posting another transaction.
- **Alternative flows:**
  - **1a. No linked enrollment:** Request an invitation in Flow 03.
  - **2a. Post-paid policy:** Open the invoice and receipt view in UC30.
  - **3a. No activity yet:** Show the empty purchase and deduction history and the stored available balance.
  - **4a. Another learner’s deduction is requested:** The system gives no transaction details and returns the student to their own package history.
- **Postconditions:**
  - *Success:* The student sees their own package activity and available credits.
  - *Failure:* Unauthorized requests return no package details.
- **Special requirements:**
  - Show package purchases and deductions only for the signed-in student and selected class.
  - Identify the billable lesson for each session deducted.
  - Refreshing package history must leave the number of sessions remaining unchanged.

### Developer self-tests

- **AC-31.01** — *Given* An bought eight credits and incurred two billable deductions. Mai also has a package. *When* Open and refresh An’s package view. *Then* An sees her eight-credit purchase, two identifiable deductions and six remaining credits. Mai’s transactions are absent.
- **AC-31.02** — *Given* An has a prepaid class and a separate post-paid class. *When* Switch between their tuition views. *Then* The prepaid class shows credits and deductions. The post-paid class shows charges, invoices, receipts and balance.
- **AC-31.03** — *Given* Two students have separate packages in the same class. *When* Open the other student’s deduction from a direct reference. *Then* Only the signed-in student’s own package can be inspected.

## UC32 — Send a message with an image

- **ID:** UC32 · **Diagram ref:** Flow 09 · Image attachment in an existing conversation
- **Actor(s):** Sender and recipient (tutor or student with access to the thread)
- **Description:** Send an exercise image in a private or class thread and allow its intended recipients to open it.
- **Preconditions:**
  1. The sender is signed in and has posting access to an existing conversation.
  2. The selected image is accessible on the sender’s device. Test fixtures include supported and rejected files.
  3. For recipient checks, a second account has read access to the selected conversation.
- **Basic flow:**
  1. The sender opens the intended private or class thread and checks its destination.
  2. The sender selects Attach image, chooses a file and optionally enters a caption.
  3. The system validates the image content, supported format and configured size limit. It shows the selected image and its upload status in the sender’s draft.
  4. The system uploads the image. After success, the draft shows the image as ready to send. Draft content is private to the sender.
  5. The sender reviews the preview, caption and destination, then selects Send.
  6. The system verifies posting permission and that the completed attachment belongs to this sender’s draft. It publishes one message with its image in the selected thread.
  7. An authorized recipient opens the same thread and sees the message, its image preview and any caption.
  8. The recipient opens the preview. The system checks current thread access and serves the associated image. Reopening the thread shows the same saved message.
- **Alternative flows:**
  - **2a. Sender cancels or removes the image:** Remove it from the draft. If no content remains, disable Send. A text-only tutor reply follows UC33.
  - **3a. Unsupported, unreadable or oversized file:** Identify the reason, preserve the caption and offer file selection again. No message is published.
  - **4a. Upload fails or is interrupted:** Mark the attachment as failed, preserve the caption and offer Retry or Remove. Block sending the image until upload succeeds. Retry returns to step 4.
  - **5a. Sender exits before sending:** Keep the conversation free of the unpublished attachment. An uploaded draft does not give recipients access.
  - **6a. Permission lost:** Reject publication and inform the sender. No recipient sees the message or attachment.
  - **6b. Confirmation lost after Send:** Reload the thread and resolve the original send before retrying. If already published, show that message once.
  - **7a. Preview cannot load:** Show a retry action on the saved message. A recipient retry reloads the image without re-sending the message.
  - **8a. Viewer lacks thread access:** Deny both preview and image access, including from a copied attachment link.
- **Postconditions:**
  - *Success:* One message containing the selected image is visible in the intended thread. Its authorized recipients can open the image.
  - *Failure:* A failed upload or rejected send publishes no partial message. A later display failure leaves the successfully published message intact.
- **Special requirements:**
  - Publish the image only after upload completion and explicit Send.
  - Apply the conversation’s read permissions to both previews and full images.
  - Validate file content and configured limits on the server. Supported formats and maximum size are product configuration values.

### Developer self-tests

- **AC-32.01** — *Given* An has a supported exercise image and a private thread with her tutor. *When* attach it with a caption, wait for Ready and send once. *Then* exactly one message with the selected image and caption appears in that private thread.
- **AC-32.02** — *Given* An’s upload is in progress with a caption entered. *When* interrupt the upload and inspect the thread from the tutor’s account. *Then* An sees Failed and Retry, the caption remains available and the tutor sees neither a message nor the image.
- **AC-32.03** — *Given* The previous upload failed before publication. *When* restore connectivity, retry the upload and select Send once. *Then* one message and one attached image appear after refresh, with the original caption.
- **AC-32.04** — *Given* The tutor receives An’s private image and Mai is outside the thread. *When* open the preview as the tutor, then try the same image link as Mai. *Then* the tutor can view the selected image after reopening the thread and Mai receives no image data.
- **AC-32.05** — *Given* The tutor can post to a class thread and two students are members. *When* send an image without a caption and open it as each student. *Then* both members can view the image in the class thread. No private thread gains a copy.
- **AC-32.06** — *Given* The sender selects an unsupported file and then a file over the configured limit. *When* try each attachment, then replace it with a supported image. *Then* both invalid files are rejected before publication and the supported replacement can be sent.
- **AC-32.07** — *Given* The recipient sees a published message but the image request temporarily fails. *When* restore connectivity and retry viewing the image. *Then* the original image loads and the message count does not change.
- **AC-32.08** — *Given* The attachment is ready but the sender has not selected Send. *When* inspect the conversation as the recipient, then cancel as sender. *Then* neither the preview nor a message becomes visible to the recipient.

## UC33 — Reply to a student in the original thread

- **ID:** UC33 · **Diagram ref:** Flow 09 · Reply to a student in the original thread
- **Actor(s):** Tutor and student
- **Description:** Answer a student’s question in the class group or private conversation where it was posted.
- **Preconditions:**
  1. Messaging is available to the tutor.
  2. The tutor can access a thread containing the student’s question.
- **Basic flow:**
  1. The tutor opens Messages and selects the original class group or private student thread.
  2. The tutor reads the question and inspects any attached exercise.
  3. The tutor writes a reply in the selected conversation.
  4. The system displays the draft and thread destination. The tutor reviews the wording and recipients.
  5. The tutor selects Send. The system rechecks thread access and posts the approved wording to that same thread.
  6. The student opens the original thread and reads the saved reply.
- **Alternative flows:**
  - **3a. Use AI:** Request a draft in UC34, then return to step 4.
  - **4a. Edit required:** Edit the draft and repeat step 4.
  - **5a. Send fails:** Display the failure and offer retry. Check saved thread history before posting again.
  - **5b. Thread access changed:** The system prevents sending and reports that the destination is unavailable. The tutor must review the accessible conversations before trying again.
- **Postconditions:**
  - *Success:* One approved reply is visible to the intended thread participants.
  - *Failure:* A draft or failed send creates no new visible reply.
- **Special requirements:**
  - Publish the approved wording only in the original thread.
  - Restrict private replies to the tutor and student in that thread.
  - Keep unsent drafts hidden from students.

### Developer self-tests

- **AC-33.01** — *Given* A question was posted in a class group. *When* Write a reply, review the group destination and send. *Then* The reply appears in the originating class thread for its members.
- **AC-33.02** — *Given* A student asked a private question. *When* Edit the draft, review it again and send. *Then* The student sees the final wording in the private thread. No copy appears in the group.
- **AC-33.03** — *Given* The tutor has written a reply but is still reviewing it. *When* Open the conversation as the student before the tutor sends. *Then* The unsent reply is not visible to the student.
- **AC-33.04** — *Given* A tutor loses access to a private conversation while composing. *When* Attempt to send the draft. *Then* No reply appears in that thread or in a class group.

## UC34 — Prepare an AI-assisted reply

- **ID:** UC34 · **Diagram ref:** Flow 09 · Prepare an AI-assisted reply
- **Actor(s):** Tutor, assisted by the draft service
- **Description:** Prepare an editable answer to a student question for tutor review.
- **Preconditions:**
  1. The tutor can access the original question.
  2. The tutor chooses Use AI in UC33.
- **Basic flow:**
  1. The tutor selects the student’s question and any attached exercise in the original thread.
  2. The tutor chooses Use AI. The system requests a draft for the selected question and exercise.
  3. The system displays the suggested explanation privately to the tutor.
  4. The tutor checks the explanation against the exercise and edits the draft as needed.
  5. The system places the reviewed wording in the original composer and returns the tutor to UC33 for destination review.
  6. Only the tutor’s separate Send action in UC33 publishes the wording to the thread.
- **Alternative flows:**
  - **3a. Draft unavailable:** Show the failure and open the manual composer in UC33 step 3.
  - **4a. Incorrect explanation:** Rewrite the affected text or discard the draft and write manually.
  - **4b. Tutor discards the suggestion:** The system returns to the original manual composer in UC33. The tutor may write a new reply or leave the conversation.
- **Postconditions:**
  - *Success:* The tutor has an editable draft for the original conversation.
  - *Failure:* A failed request leaves the thread without a new reply.
- **Special requirements:**
  - Show the generated draft only to the tutor before sending.
  - Keep the draft associated with the question’s original thread.
  - Generating, editing or discarding a draft must never publish a message.

### Developer self-tests

- **AC-34.01** — *Given* A question includes an attached exercise. *When* Request an AI draft and inspect the draft before approval. *Then* A draft based on the question and exercise is available for tutor review. No message has been sent.
- **AC-34.02** — *Given* An AI draft is available. *When* Correct an error, review the destination and send through UC33. *Then* The student receives the tutor-approved version in the original thread.
- **AC-34.03** — *Given* The AI cannot supply a draft. *When* Take the manual fallback, write and send a reply. *Then* The tutor can complete UC33 in the same thread without an AI draft.
- **AC-34.04** — *Given* An AI suggestion is visible to the tutor. *When* Discard it and open the thread as the student. *Then* The student sees no suggestion or reply and the tutor can still compose manually.

## Cross-flow developer checks

Run each scenario with a fresh student–class pair. Keep the session rate at VND 200,000 for the post-paid examples. Use an explicitly billable lesson, an established cutoff before the lesson and no prior balance or receipts unless the scenario specifies otherwise.

| ID | Given | When | Then |
|---|---|---|---|
| E2E01 · Fixed / post-paid | An is active on the lesson date. | Schedule the lesson, save billable attendance, preview, finalize the invoice, then record VND 150,000. | An appears automatically on the roster. Preview shows one VND 200,000 charge. Finalization moves the cutoff once. The receipt leaves VND 50,000 due in both tutor and student views. |
| E2E02 · Flexible / post-paid | An and Mai have access to a flexible class. | Publish a one-seat slot. An books it. Save An’s billable attendance and finalize her invoice. | Only An joins the roster and incurs VND 200,000. Publishing or booking alone creates no charge. Mai has no charge for that slot. |
| E2E03 · Fixed / prepaid | An has purchased eight credits and is active on the lesson date. | Schedule a fixed lesson. Save An’s billable attendance twice and refresh her portal. | An was on the roster automatically. She sees one deduction tied to that lesson and seven credits. No post-paid invoice item is created. |
| E2E04 · Flexible / prepaid | An has two credits in the class. | Publish and book a slot, check the balance, then save billable attendance. | The balance is two at booking and one after attendance. The tutor and student see the same remaining credit and the same lesson reference. |
| E2E05 · Invitation correction | An’s learner record exists and has attendance. The invitation shows an unexpected class. | Submit a correction, reissue to the verified enrollment, sign in and accept the replacement. | The original review grants no access. Acceptance links the original learner record, preserves attendance and exposes only the intended linked class in this fixture. |
| E2E06 · Cutoff isolation | An has post-paid invoices in two classes. Mai is in one of them. All three student–class pairs have known cutoffs. | Preview all three, finalize An’s first class only and record a receipt there. | Only that pair’s cutoff advances. The receipt reduces only its balance. Uninvoiced lessons for the other two pairs remain available for review. |
