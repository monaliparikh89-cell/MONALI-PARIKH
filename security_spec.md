# Security Specification for VisionTrack Pro

## 1. Data Invariants
- An employee cannot exist without a valid organization ID.
- Biometric data must only be accessible to the organization's admins or the employee themselves (if permitted, but usually restricted to admins).
- Attendance logs are read-only for employees (their own) and writeable by the "system" (simulated via admin/manager logic).
- Organizations are isolated; no cross-org data access.

## 2. The "Dirty Dozen" Payloads (Attack Vectors)
1. **Org Spoofing**: Attempting to create an employee with `orgId: "target-org"` while authenticated as "attacker-org".
2. **Role Escalation**: Attempting to set `role: "admin"` during initial self-registration.
3. **Ghost Field Injection**: Adding `isVerified: true` to an employee profile.
4. **Biometric Theft**: Reading `/organizations/X/employees/Y/private/biometrics` as a non-admin.
5. **Attendance Forgery**: Manually creating an `AttendanceLog` with `status: "on_time"` for a past date.
6. **Alert Suppression**: Deleting or resolving alerts as an unauthorized user.
7. **Resource Poisoning**: Providing a 5MB base64 string for `snapshot`.
8. **ID Poisoning**: Using a 1KB string as an `empId` to cause "Denial of Wallet".
9. **Terminal State Bypass**: Updating an `AttendanceLog` that has already been finalized.
10. **Identity Integrity**: Updating another user's `name` or `email`.
11. **Relational Sync**: Creating a log for a non-existent employee.
12. **PII Blanket Read**: Listing all employees in a collection without filtering by `orgId`.

## 3. Test Runner (Draft Logic)
The `firestore.rules` will be designed to fail all these payloads.
- Authentication: Required for all writes.
- `isValidEmployee()`: Strict key check and type validation.
- `isOrgAdmin()`: Relational check using `get()`.
- `hasOnly()`: Restricting updateable fields.
