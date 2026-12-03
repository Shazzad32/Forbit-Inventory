import { connectDb } from "@/lib/db";
import { User } from "@/lib/models";
import { requirePerm } from "@/lib/session";
import { fmtDate } from "@/lib/format";
import { ROLE_LABEL } from "@/lib/permissions";
import { deleteUser, setUserActive, setUserPassword, setUserRole } from "@/app/user-actions";
import PageHeader from "@/components/PageHeader";
import UserForm from "@/components/UserForm";
import ConfirmButton from "@/components/ConfirmButton";
import Icon from "@/components/Icon";

export const dynamic = "force-dynamic";
export const metadata = { title: "Users" };

const ACCESS = [
  { what: "See every page, search, download Excel", admin: true, user: true },
  { what: "Add a new device (form or CSV import)", admin: true, user: true },
  { what: "Send, sell / mark as paid, return a device", admin: true, user: true },
  { what: "Edit a device", admin: true, user: true },
  { what: "Delete a device", admin: true, user: false },
  { what: "Create and manage users", admin: true, user: false },
];

export default async function UsersPage() {
  const me = await requirePerm("users");
  await connectDb();
  const users = await User.find().sort({ createdAt: -1 }).lean();
  const admins = users.filter((u) => u.role === "admin").length + (me.owner ? 1 : 0);

  return (
    <div className="page">
      <PageHeader
        title="Users"
        sub="Create logins and choose who can do what"
        stats={[
          { label: "Admins", value: admins },
          { label: "Users", value: users.filter((u) => u.role !== "admin").length },
        ]}
      />

      <UserForm />

      <div className="panel">
        <div className="table-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th scope="col">User</th>
                <th scope="col">Role</th>
                <th scope="col">Status</th>
                <th scope="col">Last sign-in</th>
                <th scope="col">Created</th>
                <th scope="col" className="actions">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {process.env.ADMIN_EMAIL && (
                <tr>
                  <td data-label="User" className="primary">
                    {process.env.ADMIN_EMAIL}
                    <small className="sub-line">Owner account (set in .env)</small>
                  </td>
                  <td data-label="Role"><span className="pill pill-admin">Admin</span></td>
                  <td data-label="Status"><span className="pill pill-on">Active</span></td>
                  <td data-label="Last sign-in"><span className="muted">—</span></td>
                  <td data-label="Created"><span className="muted">—</span></td>
                  <td className="actions"><span className="muted">Always admin</span></td>
                </tr>
              )}
              {users.map((u) => {
                const id = String(u._id);
                const self = id === me.id;
                return (
                  <tr key={id} className={u.active ? undefined : "row-off"}>
                    <td data-label="User" className="primary">
                      {u.name || u.username}
                      {u.name && <small className="sub-line">{u.username}</small>}
                      {self && <small className="sub-line">This is you</small>}
                    </td>
                    <td data-label="Role">
                      <span className={`pill pill-${u.role}`}>{ROLE_LABEL[u.role]}</span>
                    </td>
                    <td data-label="Status">
                      <span className={`pill ${u.active ? "pill-on" : "pill-off"}`}>{u.active ? "Active" : "Disabled"}</span>
                    </td>
                    <td data-label="Last sign-in" className="nw">{u.lastLoginAt ? fmtDate(u.lastLoginAt) : <span className="muted">Never</span>}</td>
                    <td data-label="Created" className="nw">{fmtDate(u.createdAt)}</td>
                    <td className="actions">
                      <span className="row-actions user-actions">
                        <details className="pw">
                          <summary className="btn btn-ghost btn-sm">
                            <Icon name="key" /> Password
                          </summary>
                          <form action={setUserPassword} className="pw-pop">
                            <input type="hidden" name="id" value={id} />
                            <input name="password" required minLength={6} placeholder="New password" className="field mono" autoComplete="off" />
                            <button className="btn btn-sm">Save</button>
                          </form>
                        </details>
                        {!self && (
                          <>
                            <form action={setUserRole}>
                              <input type="hidden" name="id" value={id} />
                              <input type="hidden" name="role" value={u.role === "admin" ? "user" : "admin"} />
                              <button className="btn btn-ghost btn-sm">{u.role === "admin" ? "Make user" : "Make admin"}</button>
                            </form>
                            <form action={setUserActive}>
                              <input type="hidden" name="id" value={id} />
                              <input type="hidden" name="active" value={u.active ? "0" : "1"} />
                              <button className="btn btn-ghost btn-sm">{u.active ? "Disable" : "Enable"}</button>
                            </form>
                            <form action={deleteUser}>
                              <input type="hidden" name="id" value={id} />
                              <ConfirmButton message={`Delete user ${u.username}? They will no longer be able to sign in.`} className="icon-btn danger" label={`Delete user ${u.username}`}>
                                <Icon name="trash" />
                                <span className="txt">Delete</span>
                              </ConfirmButton>
                            </form>
                          </>
                        )}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel panel-pad">
        <h2 className="h2">What each role can do</h2>
        <div className="table-wrap">
          <table className="tbl access">
            <thead>
              <tr>
                <th scope="col"> </th>
                <th scope="col">Admin</th>
                <th scope="col">User</th>
              </tr>
            </thead>
            <tbody>
              {ACCESS.map((r) => (
                <tr key={r.what}>
                  <td data-label="Can">{r.what}</td>
                  <td data-label="Admin">{r.admin ? <span className="yes">Yes</span> : <span className="no">No</span>}</td>
                  <td data-label="User">{r.user ? <span className="yes">Yes</span> : <span className="no">No</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
