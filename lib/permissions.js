// Who can do what. This is the ONE place to change it.
//
//   view      see every page, search, download the Excel report
//   add       add a new device (form or CSV import)
//   workflow  send / sell (mark as paid) / return a device, and enter sale details
//   edit      open the full edit form of a device
//   editId    change a device's ID (IMEI) while editing
//   delete    delete a device
//   users     create and manage logins (the Users page)
//
// Users can do everything except delete devices and manage users. Remove "edit" / "workflow"
// from the user list to take those away.
export const ROLES = ["admin", "user"];
export const ROLE_LABEL = { admin: "Admin", user: "User" };

const MATRIX = {
  admin: ["view", "add", "workflow", "edit", "delete", "users"],
  user: ["view", "add", "workflow", "edit"],
};

export const can = (role, permission) => Boolean(MATRIX[role]?.includes(permission));

export const DENIED_MESSAGE = "Only an admin can do that.";
