

## Login and roles

There are two roles. Sign in with a **username and password**.

| | Admin | User |
|---|---|---|
| See every page, search, download Excel | yes | yes |
| Add a new device (form / CSV import) | yes | yes |
| Send, sell / mark as paid, return a device | yes | yes |
| Edit a device | yes | yes |
| Delete a device | yes | no |
| Create and manage users (Users page) | yes | no |

**First login.** The owner account comes from `.env` (`ADMIN_EMAIL` is the username, `ADMIN_PASSWORD` the password).
It is always an admin and cannot be locked out. Sign in with it, open **Users** in the sidebar and create
accounts: give each person a username, a password and a role. They sign in with exactly those.

On the Users page an admin can also reset a password, make someone admin/user, disable (or re-enable) or delete a login.
Changes apply immediately: a deleted or disabled user is signed out on their next click.

Passwords are stored hashed (scrypt), never in plain text. Logins are saved in their own `inventory_users` collection (separate from any other app's `users` data) in the same MongoDB database.

To change who can do what, edit **`lib/permissions.js`** (for example remove `"edit"` or `"workflow"` from the `user` list to take those away from users).

The Excel export (Sold devices) includes the **Technician charge** column and a total row.

## Technician list

The technician dropdown (Add device / Edit / Send) reads names from the **`technicians`** collection in MongoDB, plus any name
already used on a device. A technician you add to that collection appears in the dropdown right away.
If your collection or field has a different name, set these in `.env` (and in Vercel):

    TECHNICIAN_COLLECTION=technicians
    TECHNICIAN_NAME_FIELD=name
