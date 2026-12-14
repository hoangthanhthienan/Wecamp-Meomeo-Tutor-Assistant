# **Tutor Management System — Use cases**

| Flow | User goal | Use cases | Priority |
| :---- | :---- | :---- | :---- |
| **01** | Account access | UC-01–02 | P0 |
| **02** | Classes and enrollment | UC-03–04 | P0 |
| **03** | Class invitations | UC-05–07 | P0 |
| **04** | Lesson scheduling | UC-08–11 | P0 |
| **05** | Lesson attendance | UC-12–13 | P0 |
| **06** | Tuition and receipts | UC-14–15 | P0 |
| **07** | Record management | UC-16–19 | P0 |
| **08** | Student portal | UC-20–22 | P0 |
| **09** | Tutor messaging | UC-23–24 | P1 |

# 

# **Run a case**

Start with the stated preconditions and use fresh test data for each AC identifier. Apply any explicitly stated earlier action within that scenario. Given describes setup, When gives the action, and Then lists observable assertions. Check the saved state by reopening the record; use separate tutor and student sessions for cross-role checks.

# **Product decisions for review**

**Q1.** Registration and role assignment. Confirm required registration fields and how the role of a new account is established. For routing tests, seed accounts with known roles.  
**Q2.** Invitations. Confirm the delivery channel, validity period and behavior of the original invitation after replacement. Test expiry using an explicitly expired fixture.  
**Q3.** Scheduling conflicts. Confirm which resources and time boundaries constitute a conflict and what happens to a series with one unavailable occurrence. Use clearly overlapping lessons for the same tutor in baseline tests.  
**Q4.** Billing absences and make-ups. Decide whether the original absence, the make-up or both are billable in each supported circumstance. Use explicitly billable, attended lessons for amount-based tests.  
**Q5.** Payment allocation. Decide how to handle excess receipts and allocate a receipt when a student owes fees in several classes or months. Baseline amount tests use a single student, class and billing month.  
**Q6.** Changes to historical or future records. Confirm the treatment of saved attendance outside a retroactively edited enrollment period and of future lessons in an archived class. Baseline tests cover future roster removal and retention of existing history.

# **UC-01 — Register an account**

* **Source:** Flow 01 \- Account access  
* **Actor:** Tutor or student  
* **Trigger and entry:** On the sign-in page, a new user chooses registration.  
* **Preconditions:** The visitor is signed out and the registration form is available.  
* **Inputs and context:** Registration details, including the email and password used for later sign-in.

* ## **Main flow:**

  1\. The user enters the requested account details and submits the form.  
  2\. The system checks the submission and accepts the registration.  
  3\. The user continues to sign-in (UC-02).  
* **Alternative and exception paths:** If registration is rejected, show the relevant field errors. The user can correct the details or sign in with an existing account.  
* **Business rules:** Validate before creating an account. A rejected submission creates no enrollment or account. Registration from a class invitation must retain the invitation context for UC-02.  
* **Postconditions:** An accepted registration creates an account. Class access is handled separately in UC-06.  
* **Pending PO decision:** Q1

* ## **Developer self-tests:**

  * **AC-01.01:** *Given* A new student email and valid registration details. *When* Submit once, then sign in with those credentials. *Then* One student account exists. Sign-in succeeds and no enrolled class is visible yet.   
  * **AC-01.02:** *Given* A required registration field is empty. *When* Submit, correct the highlighted field, then resubmit. *Then* The first submission creates no account. The corrected submission creates one account.   
  * **AC-01.03:** *Given* An account already exists for the email. *When* Choose the existing-account path and sign in. *Then* The original account opens with its existing records. No second account is created. 

# **UC-02 — Sign in and open the assigned workspace**

* **Source:** Flow 01 \- Account access  
* **Actor:** Tutor or student  
* **Trigger and entry:** A registered user opens sign-in, directly or from a class invitation.  
* **Preconditions:** An account exists with an assigned role. The user is signed out.  
* **Inputs and context:** Email, password and, if present, the originating invitation.

* ## **Main flow:**

  1\. The user submits an email address and password.  
  2\. The system checks the credentials and reads the account role.  
  3\. On a direct sign-in, the tutor sees the dashboard with today’s lessons. The student sees the personal portal.  
* **Alternative and exception paths:** Invalid credentials show an error and allow a retry. A student signing in from an invitation returns to that invitation in UC-06.  
* **Business rules:** Resolve the role from the authenticated account. Show today's lessons on the tutor dashboard and only linked personal records in the student portal.  
* **Postconditions:** The authenticated user reaches the role-appropriate destination or resumes the invitation.

* ## **Developer self-tests:**

  * **AC-02.01:** *Given* A tutor has a lesson today. *When* Sign in directly with valid tutor credentials. *Then* The tutor dashboard displays today's lesson.   
  * **AC-02.02:** *Given* A student has a linked class. *When* Sign in directly with valid student credentials. *Then* The student portal displays that class and personal records.   
  * **AC-02.03:** *Given* An account exists. *When* Submit a wrong password, then retry with the correct one. *Then* The first attempt shows an error and opens no workspace. The retry opens the assigned workspace.   
  * **AC-02.04:** *Given* A student came from an invitation. *When* Sign in from that invitation. *Then* The same invitation resumes at class review. Signing in alone does not accept it. 

# **UC-03 — Create a class**

* **Source:** Flow 02 \- Classes and enrollment   
* **Actor:** Tutor  
* **Trigger and entry:** A signed-in tutor opens Classes and chooses Create class.  
* **Preconditions:** A tutor is signed in and can open Classes.  
* **Inputs and context:** Class name and fee per session. Example: Algebra A, VND 200,000.

* ## **Main flow:**

  1\. The tutor enters the class name and fee per session.  
  2\. The system validates the required details.  
  3\. On success, the system saves the class and opens its student list.  
* **Alternative and exception paths:** If required details are invalid, highlight the fields and allow correction before saving.  
* **Business rules:** Save the fee on the class and open the saved class's student list. Creating a class does not itself create lessons or enroll students.  
* **Postconditions:** The class exists with its session fee and is ready for enrollment.

* ## **Developer self-tests:**

  * **AC-03.01:** *Given* No class is being edited. *When* Create Algebra A with a fee of VND 200,000. *Then* The new class opens with an empty student list and the entered session fee.   
  * **AC-03.02:** *Given* The class name is blank. *When* Submit, then inspect Classes. *Then* A validation error identifies the missing name. No new class appears.   
  * **AC-03.03:** *Given* A fee is missing. *When* Enter the missing fee and submit the corrected form. *Then* The class is created once with the supplied fee. 

# 

# **UC-04 — Enroll a student in a class**

* **Source:** Flow 02 \- Classes and enrollment  
* **Actor:** Tutor  
* **Trigger and entry:** The tutor opens the student list for an existing class.  
* **Preconditions:** A tutor has an existing class open. Student records belong to the tutor's managed population.  
* **Inputs and context:** Class, existing or new student record, enrollment start date.

* ## **Main flow:**

  1\. Search the tutor’s records by student name and select the matching record.  
  2\. Check for an existing enrollment in this class.  
  3\. For a new enrollment, enter its start date and save.  
  4\. Repeat for another student or review the class list and enrollment dates.  
* **Alternative and exception paths:** If no matching record exists, enter student details and create a record first. If already enrolled, show the existing enrollment and skip creating a duplicate.  
* **Business rules:** A student record represents a learner independently of portal login. Reuse a matching record and check the student–class enrollment before creating another one.  
* **Postconditions:** The enrollment links a student record to a class. Its start date determines when the student first appears on lesson attendance lists.

* ## **Developer self-tests:** 

  * **AC-04.01:** *Given* An has a record for another class but is new to Algebra A. *When* Select An's existing record and enroll her from 10 May. *Then* Both enrollments point to the same student record. The Algebra A roster excludes her on 9 May and includes her on 10 May.   
  * **AC-04.02:** *Given* Mai has no matching record. *When* Create her record and save her enrollment. *Then* Mai appears once on the roster. She can be marked present without having a portal account.   
  * **AC-04.03:** *Given* An is already enrolled in Algebra A. *When* Select her record again. *Then* The tutor sees the existing enrollment. Its start date and roster count are unchanged.   
  * **AC-04.04:** *Given* One student has been enrolled. *When* Choose Add another student, enroll a second learner, then finish. *Then* The class list shows both students with their respective start dates. 

# **UC-05 — Invite an enrolled student to access a class**

* **Source:** Flow 03 \- Class invitations  
* **Actor:** Tutor  
* **Trigger and entry:** A student is enrolled. The tutor opens the enrolled student’s record.  
* **Preconditions:** The tutor manages the class and the selected student is already enrolled.  
* **Inputs and context:** Student record, intended class and invitation recipient.

* ## **Main flow:**

  1\. Check whether a student account is already linked to the record.  
  2\. For an unlinked record, send an invitation for the intended student and class.  
  3\. The student opens the invitation to continue in UC-06.  
* **Alternative and exception paths:** If the account is already linked, the tutor reviews existing class access and finishes.  
* **Business rules:** Check existing access before sending. Carry the intended student record and class into acceptance. Sending does not grant access.  
* **Postconditions:** The intended student can open the invitation, or the tutor confirms existing access.  
* **Pending PO decision:** Q2 

* ## **Developer self-tests:**

  * **AC-05.01:** *Given* An is enrolled and has no linked account. *When* Send her an invitation for Algebra A. *Then* A pending invitation identifies An and Algebra A. No account-to-record link exists yet.   
  * **AC-05.02:** *Given* An has already linked her account to the record. *When* Open the access action for her enrollment. *Then* The tutor sees existing class access and the flow ends without issuing a new invitation.   
  * **AC-05.03:** *Given* Two students are enrolled in the class. *When* Send an invitation for only the first student. *Then* The pending invitation is tied to the selected record. The second student's access is unchanged. 

# **UC-06 — Accept a class invitation**

* **Source:** Flow 03 \- Class invitations  
* **Actor:** Student  
* **Trigger and entry:** A student opens an invitation issued for an enrolled record.  
* **Preconditions:** An invitation exists for an enrolled student. Acceptance requires a signed-in student account.  
* **Inputs and context:** Invitation, authenticated account, displayed tutor and class, explicit acceptance.

* ## **Main flow:**

  1\. The system checks that the invitation is valid.  
  2\. The student signs in or creates an account and resumes the invitation.  
  3\. The student reviews the class and tutor name and accepts.  
  4\. The system links the account to the enrolled record and shows the class in the portal.  
* **Alternative and exception paths:** If the invitation expired, use UC-07. If the class is unexpected, the student requests correction through UC-07 before accepting.  
* **Business rules:** Link the accepting account to the existing enrolled record only after validity and class review. Preserve the record's enrollment and prior attendance.  
* **Postconditions:** The accepting account can access the invited class through its existing student record.  
* **Pending PO decision:** Q2 

* ## **Developer self-tests:**

  * **AC-06.01:** *Given* An's valid invitation references her existing enrolled record. *When* Sign in, verify Algebra A and the tutor, then accept. *Then* Her account links to that record. Algebra A appears in her portal and a second student record is not created.   
  * **AC-06.02:** *Given* An opens an expired invitation. *When* Attempt to proceed. *Then* The expired path offers a resend request through UC-07. No link or new class access is created.   
  * **AC-06.03:** *Given* A valid invitation displays the wrong class. *When* Choose Request correction and describe the problem. *Then* UC-07 receives the issue. The displayed class is not granted.   
  * **AC-06.04:** *Given* An has no account. *When* Register from the invitation, sign in and return to it. *Then* She reviews the same class before accepting. Registration alone grants no access. 

# 

# **UC-07 — Replace an expired or incorrect invitation**

* **Source:** Flow 03 \- Class invitations  
* **Actor:** Student and tutor  
* **Trigger and entry:** An invitation has expired, or a signed-in student flags an unexpected class.  
* **Preconditions:** An existing invitation is expired or its details have been disputed. The tutor can inspect the student and class.  
* **Inputs and context:** Original invitation and recipient. For a correction, the student's description and corrected invitation details.

* ## **Main flow:**

  1\. For expiry, the student asks for a resend and the tutor checks the recipient.  
  2\. For incorrect details, the student selects Request correction, describes the issue, and the tutor corrects the details.  
  3\. The tutor issues a new invitation. The student opens it and repeats the validity and class checks in UC-06.  
* **Alternative and exception paths:** Expiry and correction have separate entry points. A replacement still requires the student’s acceptance.  
* **Business rules:** Expiry follows a recipient check. A correction follows review of the reported issue. Both paths return to the replacement invitation's validity check.  
* **Postconditions:** The student has a replacement invitation for review.  
* **Pending PO decision:** Q2

* ## **Developer self-tests:**

  * **AC-07.01:** *Given* The invitation has expired. *When* Request a resend. Have the tutor check the recipient and issue a replacement. *Then* Opening the new invitation starts its validity check. The student must still sign in and accept.   
  * **AC-07.02:** *Given* The invitation names Algebra B instead of Algebra A. *When* Request correction, describe the mismatch, then have the tutor correct and reissue it. *Then* The replacement shows Algebra A and the intended tutor before acceptance.   
  * **AC-07.03:** *Given* A replacement is issued but unopened. *When* Inspect class access and the student record. *Then* Issuance alone does not link an account or add another enrollment. 

# 

# **UC-08 — Schedule a one-time or recurring lesson**

* **Source:** Flow 04 \- Lesson scheduling  
* **Actor:** Tutor  
* **Trigger and entry:** The tutor opens Calendar, chooses Create and selects a class.  
* **Preconditions:** A tutor manages a class and can create a lesson on its calendar.  
* **Inputs and context:** Class, requested date and time, and recurrence selection for a series.

* ## **Main flow:**

  1\. Choose a one-time lesson or a recurring schedule.  
  2\. Enter the dates and times to schedule.  
  3\. The system checks the requested times for conflicts.  
  4\. Save the available time or series and display the lessons on tutor and student calendars.  
* **Alternative and exception paths:** If a time conflicts, show the conflicting lesson. The tutor picks another time and the system checks again.  
* **Business rules:** Build the requested occurrences, check their availability and show the conflicting lesson if one overlaps. Save the selected schedule on the tutor and relevant students' calendars.  
* **Postconditions:** The intended lesson occurrences appear on both calendars.  
* **Pending PO decision:** Q3

* ## **Developer self-tests:**

  * **AC-08.01:** *Given* A linked student belongs to Algebra A and Monday at 18:00 is free. *When* Schedule one Algebra A lesson at that time. *Then* One occurrence appears at 18:00 on both calendars.   
  * **AC-08.02:** *Given* Three requested weekly dates are available. *When* Create the three-occurrence series. *Then* Both calendars show the three requested dates once each.   
  * **AC-08.03:** *Given* One requested time overlaps an existing tutor lesson. *When* Submit, review the conflicting lesson, then choose a free time. *Then* The overlap is identified before saving. The successful retry appears at the new time and the original lesson retains its time. 

# 

# **UC-09 — Reschedule a lesson or selected occurrences**

* **Source:** Flow 04 \- Lesson scheduling  
* **Actor:** Tutor  
* **Trigger and entry:** The tutor selects Reschedule and opens an existing lesson.  
* **Preconditions:** The tutor has selected an existing lesson. The requested scope can identify a date within a series.  
* **Inputs and context:** Original lesson, affected dates, replacement dates and times.

* ## **Main flow:**

  1\. For a recurring lesson, choose which dates the change affects.  
  2\. Enter the replacement dates and times.  
  3\. Check for conflicts, save the change and refresh both calendars.  
* **Alternative and exception paths:** If a proposed time conflicts, show the conflict and repeat time selection.  
* **Business rules:** Apply changes only to the selected occurrences. Check availability for the replacement times and retain the original schedule while a conflict is unresolved.  
* **Postconditions:** The selected occurrences appear at the new times. Other occurrences keep their scheduled times.  
* **Pending PO decision:** Q3

* ## **Developer self-tests:**

  * **AC-09.01:** *Given* A class has three weekly lessons and only the middle date is selected. *When* Move that occurrence from 18:00 to 19:00. *Then* Both calendars show the middle date once at 19:00. The other two dates remain at 18:00.   
  * **AC-09.02:** *Given* Two dates in a series are selected and available at the new times. *When* Save the selected changes. *Then* Both selected dates reflect the new times on each relevant calendar.   
  * **AC-09.03:** *Given* The requested replacement time overlaps a tutor lesson. *When* Attempt the move, inspect the conflict and choose a free time. *Then* The conflicting proposal is not published. A valid retry moves the selected lesson. 

# 

# **UC-10 — Schedule a make-up for an individual absence**

* **Source:** Flow 04 \- Lesson scheduling  
* **Actor:** Tutor  
* **Trigger and entry:** A saved absence exists. The tutor starts in Calendar or chooses Schedule make-up during attendance follow-up.  
* **Preconditions:** A saved absence identifies a student and an original lesson, including for a group class.  
* **Inputs and context:** Original lesson, absent student, proposed make-up time.

* ## **Main flow:**

  1\. Select the student’s absence or carry it forward from UC-12.  
  2\. Link the make-up to that student and the original lesson.  
  3\. Choose a date and time, check availability and save.  
  4\. Display the make-up on the tutor’s and the relevant student’s calendars.  
* **Alternative and exception paths:** A conflicting time returns the tutor to time selection with the original absence still identified.  
* **Business rules:** Carry the selected absence from UC-12 or select it in Calendar. The make-up links to that student and lesson. Billing for either lesson depends on Q4.  
* **Postconditions:** A linked make-up lesson exists and the original absence remains in history.  
* **Pending PO decision:** Q4

* ## **Developer self-tests:** 

  * **AC-10.01:** *Given* An was absent and Mai attended the same group lesson. *When* Schedule a make-up for An at an available time. *Then* An and the tutor see the make-up. Mai receives no make-up lesson. The original lesson still records An as absent.   
  * **AC-10.02:** *Given* The tutor starts in attendance follow-up with An selected. *When* Choose Schedule make-up. *Then* The scheduling screen retains An and the original group lesson.   
  * **AC-10.03:** *Given* A make-up time overlaps another tutor lesson. *When* Review the conflict and choose another time. *Then* Only the available time is saved, still linked to the same absence. 

# 

# **UC-11 — Cancel a lesson or selected occurrences**

* **Source:** Flow 04 \- Lesson scheduling  
* **Actor:** Tutor  
* **Trigger and entry:** The tutor selects Cancel and chooses an existing lesson.  
* **Preconditions:** The tutor manages the selected lesson and can identify affected recurring dates.  
* **Inputs and context:** Lesson, selected occurrences and the tutor's confirmation or Keep lesson choice.

* ## **Main flow:**

  1\. Review the lesson. For a series, choose the affected dates.  
  2\. The system asks for cancellation confirmation.  
  3\. On confirmation, mark the selected lessons canceled and refresh both calendars.  
* **Alternative and exception paths:** Choosing Keep lesson exits with the selected lessons still scheduled.  
* **Business rules:** Record cancellation status so both calendars can show the canceled lesson. Apply a series action only to the chosen dates.  
* **Postconditions:** The calendars show the chosen outcome for the selected dates.

* ## **Developer self-tests:**

  * **AC-11.01:** *Given* A single lesson is scheduled. *When* Select Cancel and confirm. *Then* The lesson appears as canceled on tutor and student calendars.   
  * **AC-11.02:** *Given* Only one date in a recurring series is selected. *When* Confirm cancellation. *Then* Only that date is marked canceled. The other dates remain scheduled.   
  * **AC-11.03:** *Given* A cancellation confirmation is open. *When* Choose Keep lesson. *Then* The selected lesson stays scheduled on both calendars. 

# 

# **UC-12 — Record lesson attendance**

* **Source:** Flow 05 \- Lesson attendance  
* **Actor:** Tutor  
* **Trigger and entry:** The tutor opens a lesson from Today or Calendar.  
* **Preconditions:** The lesson exists and the tutor can view enrollments effective on its date.  
* **Inputs and context:** Lesson date and one attendance status per marked student.

* ## **Main flow:**

  1\. Load the students enrolled on the lesson date.  
  2\. For each student being marked, select Present or Absent.  
  3\. Save the lesson attendance. Refresh attendance history and the fee breakdown.  
  4\. Finish, correct an entry (UC-13), or select an absent student for make-up scheduling (UC-10).  
* **Alternative and exception paths:** An unmarked student remains pending. The tutor can return later to complete missing attendance from UC-14.  
* **Business rules:** Pending, present and absent are distinct. Save per lesson and student. Refresh history and the fee breakdown after saving. A make-up handoff is for the selected absent student.  
* **Postconditions:** Saved statuses are available in history and for tuition review. A make-up handoff carries the original absence.  
* **Pending PO decision:** Q4

* ## **Developer self-tests:** 

  * **AC-12.01:** *Given* Three students are enrolled on the lesson date. *When* Mark one present, one absent and leave one unmarked. Save and reopen. *Then* The first two have their selected statuses and the third remains pending.   
  * **AC-12.02:** *Given* A student joins the class the day after this lesson. *When* Open its attendance list. *Then* The later enrollee is excluded from this lesson's list.   
  * **AC-12.03:** *Given* An has a saved absence. *When* Choose Schedule make-up on An's entry. *Then* UC-10 opens with An and the original lesson identified. Her absence remains in history. 

# 

# **UC-13 — Correct a saved attendance entry**

* **Source:** Flow 05 \- Lesson attendance   
* **Actor:** Tutor  
* **Trigger and entry:** The tutor finds an incorrect status during attendance follow-up or tuition review.  
* **Preconditions:** The lesson and student's attendance entry are identifiable. The tutor can edit that lesson.  
* **Inputs and context:** Student, lesson, corrected status and optional originating billing month.

* ## **Main flow:**

  1\. Reopen the lesson and select the student’s entry.  
  2\. Correct the status and save again.  
  3\. Refresh the student’s attendance history and the affected fee breakdown.  
* **Alternative and exception paths:** If entered from tuition review, return to the same student and billing month in UC-14.  
* **Business rules:** Update the same attendance entry. Recalculate affected charges using the applicable policy and preserve other students' entries.  
* **Postconditions:** The corrected status is used by attendance history and tuition calculations.  
* **Pending PO decision:** Q4

* ## **Developer self-tests:** 

  * **AC-13.01:** *Given* An is marked absent and Mai is marked present. *When* Correct An to present, save, then reopen the lesson and An's portal. *Then* An shows present in both views. Mai's entry is still present and An has one entry for this lesson.   
  * **AC-13.02:** *Given* Attendance was opened from An's May tuition review. *When* Save the correction and resume reconciliation. *Then* The active student is An and the month is May. The lesson's updated status is available in the breakdown.   
  * **AC-13.03:** *Given* A billable lesson is already present in the breakdown. *When* Reopen and save its correct present status again. *Then* The lesson appears once in the itemized charges and is counted once in the total. 

# 

# **UC-14 — Reconcile a student’s monthly tuition**

* **Source:** Flow 06 \- Tuition and receipts  
* **Actor:** Tutor  
* **Trigger and entry:** The tutor opens Tuition and chooses Review tuition.  
* **Preconditions:** A tutor can access a student's enrollments, dated lesson charges, attendance, receipts and opening balance.  
* **Inputs and context:** Student, month and class filter. Use the rate applicable to each billable lesson.

* ## **Main flow:**

  1\. Select the month, class and student, then review itemized lesson charges.  
  2\. Check past lessons for missing attendance and check each session and its applicable rate.  
  3\. Review opening balance, charges, payments and amount due.  
  4\. Finish with the monthly balance reviewed or continue to UC-15 for the selected student.  
* **Alternative and exception paths:** If attendance is missing, complete it in UC-12 and return to the same student and month. If a session or rate is incorrect, correct the source record and recalculate.  
* **Business rules:** Balance due \= opening balance \+ billable charges − receipts applied to the reviewed balance. Recalculate from source records after a correction. Preserve the student and month across attendance follow-up.  
* **Postconditions:** The tutor can explain the balance from the underlying records. Each lesson retains its applicable rate.  
* **Pending PO decision:** Q4, Q5

* ## **Developer self-tests:**

  * **AC-14.01:** *Given* Opening balance is VND 100,000, billable lessons cost 200,000 and 250,000, and receipts are 300,000. *When* Review this student's month. *Then* The breakdown retains the two different lesson rates and the balance due is VND 250,000.   
  * **AC-14.02:** *Given* One past lesson is unmarked. *When* Open the flagged lesson, save attendance and return. *Then* The same student and month reopen. The lesson is no longer pending and the breakdown uses its saved status.   
  * **AC-14.03:** *Given* One lesson has an incorrect applicable rate. *When* Correct the source record and recalculate. *Then* The revised lesson amount and total agree. Unrelated lesson rates and saved receipts are unchanged.   
  * **AC-14.04:** *Given* A balance has been reviewed. *When* Finish, or choose Record a payment now. *Then* Finishing creates no receipt. Choosing payment enters UC-15 with the same student. 

# 

# **UC-15 — Record money received and update the balance**

* **Source:** Flow 06 \- Tuition and receipts  
* **Actor:** Tutor  
* **Trigger and entry:** The tutor has received money and chooses Record a payment, directly or after UC-14.  
* **Preconditions:** The tutor has actually received money and can access the intended student's billing record.  
* **Inputs and context:** Selected student, actual amount received and payment date. Direct entry selects the student. UC-14 supplies the selection on handoff.

* ## **Main flow:** 

  1\. Select the student on direct entry. When coming from UC-14, retain the selected student.  
  2\. Enter the received amount and payment date.  
  3\. Validate and save the entry. Update payment history and balance.  
  4\. Show whether a balance remains or the balance is paid in full.  
* **Alternative and exception paths:** Invalid payment details highlight the fields for correction before saving. A partial payment leaves the remainder due.  
* **Business rules:** Validate required fields before saving. A successful entry updates payment history and the balance together. A failed validation leaves both unchanged.  
* **Postconditions:** A receipt entry is reflected in both the student’s history and outstanding balance.  
* **Pending PO decision:** Q5

* ## **Developer self-tests:**

  * **AC-15.01:** *Given* An owes VND 250,000. *When* From Tuition choose Record a payment, select An and save VND 150,000 with a date. *Then* One receipt appears for An. Her balance is VND 100,000 and the portal reflects it.   
  * **AC-15.02:** *Given* An has VND 100,000 remaining after a partial payment. *When* Continue from UC-14 and record VND 100,000. *Then* An is already selected. The receipt is added and her balance becomes zero with paid-in-full status.   
  * **AC-15.03:** *Given* An owes VND 250,000. *When* Submit VND 150,000 with no payment date. *Then* The date is flagged. History has no new receipt and her balance remains VND 250,000.   
  * **AC-15.04:** *Given* A payment failed validation because its date was empty. *When* Fill in the date and submit the corrected payment once. *Then* Exactly one new receipt is visible. The balance falls by the amount received once. 

# 

# **UC-16 — Find and inspect a management record**

* **Source:** Flow 07 \- Record management  
* **Actor:** Tutor  
* **Trigger and entry:** The tutor opens a dashboard metric or a record list.  
* **Preconditions:** A signed-in tutor has access to their management dashboard or record lists.  
* **Inputs and context:** Record type, search term and optional filters such as date range.

* ## **Main flow:**

  1\. Choose a record type and enter search criteria or filters.  
  2\. Open the matching record.  
  3\. Finish after viewing, continue to UC-17–19 for management actions, or inspect lesson/payment details in Flow 04, 05 or 06 as applicable.  
* **Alternative and exception paths:** With no results, change the keyword, date range or filters and search again.  
* **Business rules:** Open the selected result with its correct type and identity. For lesson or payment details, carry the selected record into the appropriate Flow 04, 05 or 06\.  
* **Postconditions:** The intended record is open for review or an applicable follow-up action.

* ## **Developer self-tests:**

  * **AC-16.01:** *Given* A query has no matching results. *When* Change the term or filters and search again. *Then* The revised result list reflects the new search and a matching record can be opened.   
  * **AC-16.02:** *Given* Two students have similar names. *When* Open the intended result and choose View only. *Then* The opened record matches the selected student. Its saved data are unchanged.   
  * **AC-16.03:** *Given* A payment appears in filtered results. *When* Open its details. *Then* The detail view identifies the same receipt and student as the selected result. 

# 

# **UC-17 — Edit class or student details**

* **Source:** Flow 07 \- Record management  
* **Actor:** Tutor  
* **Trigger and entry:** The tutor has opened the matching class or student record through UC-16.  
* **Preconditions:** The tutor has opened a class or student record they manage.  
* **Inputs and context:** Selected record and the class or student detail fields being edited.

* ## **Main flow:** 

  1\. Choose Edit details.  
  2\. Update the relevant class or student fields.  
  3\. Save the changes and refresh the record.  
* **Alternative and exception paths:** The tutor can finish UC-16 after viewing if no edit is needed. Enrollment dates are managed through UC-18.  
* **Business rules:** Persist changes on the selected record. Enrollment period changes use UC-18. Historical lesson rates follow the per-lesson rule in UC-14.  
* **Postconditions:** The refreshed record contains the saved changes.

* ## **Developer self-tests:**

  * **AC-17.01:** *Given* Two students have separate records. *When* Edit the first student's details, save and reopen both. *Then* The saved value appears only on the first student's record.   
  * **AC-17.02:** *Given* An existing class has students enrolled. *When* Edit its display name and reopen it. *Then* The new name is visible and the same students remain enrolled.   
  * **AC-17.03:** *Given* The tutor has only inspected a record. *When* Finish via View only in UC-16. *Then* The inspected record retains its previous values. 

# 

# **UC-18 — Change or end an enrollment**

* **Source:** Flow 07 \- Record management  
* **Actor:** Tutor  
* **Trigger and entry:** The tutor opens the relevant student enrollment from a matching record.  
* **Preconditions:** The selected student has an existing enrollment in a class the tutor manages.  
* **Inputs and context:** Student, class, revised enrollment dates or end of enrollment.

* ## **Main flow:**

  * 1\. Review the student, class and enrollment dates.  
  * 2\. Update the dates or end the enrollment.  
  * 3\. Save and refresh the enrollment record.  
* **Alternative and exception paths:** Ending an enrollment removes the student from future attendance lists while preserving earlier attendance and payment records.  
* **Business rules:** Use enrollment dates to determine roster membership. Retain prior attendance and payments when the enrollment ends.  
* **Postconditions:** The saved enrollment period governs future roster membership.  
* **Pending PO decision:** Q6

* ## **Developer self-tests:**

  * **AC-18.01:** *Given* An is enrolled from 12 May and has no earlier saved attendance. *When* Change the start date to 10 May. *Then* An appears on the 10 May roster and is excluded from the 9 May roster.   
  * **AC-18.02:** *Given* An attended on 10 May and made a payment before leaving the class. *When* End enrollment on 20 May and inspect the 21 May roster and earlier history. *Then* An is excluded on 21 May. The 10 May attendance and earlier receipt remain accessible.   
  * **AC-18.03:** *Given* An is also enrolled in another class. *When* End only her Algebra A enrollment. *Then* The other enrollment retains its dates and future roster membership. 

# 

# **UC-19 — Archive a class**

* **Source:** Flow 07 \- Record management  
* **Actor:** Tutor  
* **Trigger and entry:** The tutor finds a class record and chooses Archive class.  
* **Preconditions:** A tutor has selected a class record they manage.  
* **Inputs and context:** Selected class and explicit confirmation or Go back.

* ## **Main flow:**

  1\. Review the class selected for archiving.  
  2\. Confirm the archive action.  
  3\. Mark the class archived and retain its history.  
* **Alternative and exception paths:** Go back returns to the matching record without archiving it.  
* **Business rules:** On confirmation, mark the class archived and retain its history. The diagram does not define the fate of future scheduled lessons.  
* **Postconditions:** The class is archived on confirmation, or remains in its previous state when the tutor goes back.  
* **Pending PO decision:** Q6

* ## **Developer self-tests:**

  * **AC-19.01:** *Given* An active class has recorded attendance and receipts. *When* Confirm Archive class and reopen its history. *Then* The class is marked archived and the existing history is accessible.   
  * **AC-19.02:** *Given* The archive confirmation is open. *When* Choose Go back. *Then* The same class record opens and remains active.   
  * **AC-19.03:** *Given* Two active classes exist. *When* Archive only Algebra A. *Then* The other class stays active. 

# 

# **UC-20 — View a personal lesson schedule**

* **Source:** Flow 08 \- Student portal  
* **Actor:** Student  
* **Trigger and entry:** The signed-in student opens the portal and selects an enrolled class.  
* **Preconditions:** The student is signed in. Personal schedule data require a linked enrollment.  
* **Inputs and context:** Enrolled class and chosen calendar date.

* ## **Main flow:**

  1\. Choose Schedule and open the class calendar.  
  2\. Select a date and read the lesson time and its scheduled or canceled status.  
  3\. Finish or choose another item for an enrolled class.  
* **Alternative and exception paths:** If the account lacks a linked enrollment, ask the tutor for an invitation and complete Flow 03 before selecting the class.  
* **Business rules:** Use the signed-in student's linked classes and personal lessons. Display the tutor's latest saved lesson time and scheduled or canceled status.  
* **Postconditions:** The student sees their relevant lessons and the tutor’s latest saved schedule.

* ## **Developer self-tests**

  * **AC-20.01:** *Given* A linked class lesson was moved from 18:00 to 19:00. *When* Open that class and date in the portal. *Then* The lesson appears once at 19:00.   
  * **AC-20.02:** *Given* The tutor has canceled a lesson. *When* Open that date in the portal. *Then* The lesson is shown as canceled.   
  * **AC-20.03:** *Given* A signed-in student has no linked enrollment. *When* Open the portal and complete the invitation flow for Class A. *Then* The portal initially directs the student to Flow 03\. After linking, Class A is available. 

# 

# **UC-21 — View personal attendance history**

* **Source:** Flow 08 \- Student portal  
* **Actor:** Student  
* **Trigger and entry:** The student opens the portal with a linked enrollment and selects a class.  
* **Preconditions:** The student is signed in and has a linked class with a past lesson.  
* **Inputs and context:** Linked class, past lesson and signed-in student's identity.

* ## **Main flow:** 

  1\. Choose Attendance and open attendance history.  
  2\. Select a past lesson and read the recorded status.  
  3\. Finish or return to class selection to check another item.  
* **Alternative and exception paths:** If enrollment is unlinked, complete Flow 03 first. An unmarked entry remains pending under Flow 05\.  
* **Business rules:** Read the tutor's saved status for that student only. Return to class selection when the student wants to check another item.  
* **Postconditions:** The student sees their own attendance status for the selected lesson.

* ## **Developer self-tests:**

  * **AC-21.01:** *Given* An was absent and Mai present at the same lesson. *When* Sign in as each student and open attendance for that lesson. *Then* An sees absent and Mai sees present. Each sees only their own status.   
  * **AC-21.02:** *Given* The tutor has saved a correction for An. *When* Reopen An's attendance history. *Then* An sees the corrected status for the same lesson.   
  * **AC-21.03:** *Given* An has no linked record yet. *When* Try to open class attendance. *Then* The portal directs An to Flow 03 before showing personal history. 

# 

# **UC-22 — View personal tuition and payment status**

* **Source:** Flow 08 \- Student portal  
* **Actor:** Student  
* **Trigger and entry:** The student opens a linked class in the portal.  
* **Preconditions:** The student is signed in and has a linked enrollment.  
* **Inputs and context:** Selected class and billing month.

* ## **Main flow:**

  1\. Choose Tuition and select a billing month.  
  2\. Review the billable lessons, payments received and remaining balance.  
  3\. Finish or choose another item.  
* **Alternative and exception paths:** If enrollment is unlinked, complete Flow 03 first. A partial receipt leaves the unpaid amount visible.  
* **Business rules:** Show billable lesson details, receipts and remaining balance from the tutor's saved records for the student's view.  
* **Postconditions:** The student can trace their balance to the tutor’s latest saved billing records.

* ## **Developer self-tests:**

  * **AC-22.01:** *Given* An's reviewed balance is VND 250,000 before a receipt. *When* Record VND 150,000 through UC-15 and open An's billing month. *Then* The receipt appears and the remaining balance is VND 100,000.   
  * **AC-22.02:** *Given* Two students in the same class have different balances. *When* Open tuition as An. *Then* Only An's charges, receipts and balance are displayed.   
  * **AC-22.03:** *Given* An has two linked classes. *When* Finish reviewing one item, choose another linked class and date range offered by that view. *Then* The new view reflects the selected class and billing month. 

# 

# **UC-23 — Reply to a question in its original conversation**

* **Source:** Flow 09 \- Tutor messaging  
* **Actor:** Tutor, then student  
* **Trigger and entry:** A class or private conversation already contains a student question. The tutor opens Messages.  
* **Preconditions:** A tutor can open a class or private conversation with an existing student question.  
* **Inputs and context:** Originating thread, question, any attached exercise, reply wording and destination.

* ## **Main flow:**

  1\. Select the conversation, read the question and inspect any attached exercise.  
  2\. Write the response manually or prepare an AI-assisted draft through UC-24.  
  3\. Review both wording and destination. Edit and review again if needed.  
  4\. Send the approved reply to the same thread. The student opens the thread and reads it.  
* **Alternative and exception paths:** Class replies are visible to the group. A private reply remains in the tutor–student conversation. Editing keeps the response in draft until the tutor sends it.  
* **Business rules:** Review wording and destination before sending. Keep edits in draft until the tutor sends. Class replies go to the class group. Private replies go to the student.  
* **Postconditions:** The intended audience can read the approved reply in the originating thread.

* ## **Developer self-tests:**

  * **AC-23.01:** *Given* A question was posted in a class group. *When* Write a reply, review the group destination and send. *Then* The reply appears in the originating class thread for its members.   
  * **AC-23.02:** *Given* A student asked a private question. *When* Edit the draft, review it again and send. *Then* The student sees the final wording in the private thread. No copy appears in the group.   
  * **AC-23.03:** *Given* The tutor has written a reply but is still reviewing it. *When* Open the conversation as the student before the tutor sends. *Then* The unsent reply is not visible to the student. 

# 

# **UC-24 — Prepare and review an AI-assisted reply**

* **Source:** Flow 09 \- Tutor messaging  
* **Actor:** Tutor  
* **Trigger and entry:** The tutor is reading a student question in UC-23 and chooses Use AI.  
* **Preconditions:** The tutor has opened an existing question and chosen Use AI within UC-23.  
* **Inputs and context:** Question text, attached exercise when present, originating conversation and tutor review.

* ## **Main flow:** 

  1\. Request a draft using the question and any attached exercise.  
  2\. Read the returned suggestion and check the explanation.  
  3\. Continue in UC-23 to review the wording and destination, edit if needed, and send when approved.  
* **Alternative and exception paths:** If a draft is unavailable, the tutor writes a reply manually and continues in UC-23.  
* **Business rules:** The AI supplies a suggested answer for review. Only the tutor's send action publishes the final wording to the thread.  
* **Postconditions:** An AI draft is available for tutor review, or the tutor can continue composing manually.

* ## **Developer self-tests:**

  * **AC-24.01:** *Given* A question includes an attached exercise. *When* Request an AI draft and inspect the draft before approval. *Then* A draft based on the question and exercise is available for tutor review. No message has been sent.   
  * **AC-24.02:** *Given* An AI draft is available. *When* Correct an error, review the destination and send through UC-23. *Then* The student receives the tutor-approved version in the original thread.   
  * **AC-24.03:** *Given* The AI cannot supply a draft. *When* Take the manual fallback, write and send a reply. *Then* The tutor can complete UC-23 in the same thread without an AI draft. 