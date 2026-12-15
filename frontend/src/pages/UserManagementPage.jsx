import React, { useEffect, useState } from "react";
import { Users, Trash2 } from "lucide-react";
import { api } from "../api";

export default function UserManagementPage() {
  const [users, setUsers] = useState([]);
  const [msg, setMsg] = useState("");

  const loadUsers = async () => {
    const res = await api.users();
    setUsers(res.users || []);
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleRoleChange = async (uid, role) => {
    await api.updateUser(uid, { role });
    setMsg("User role updated.");
    await loadUsers();
  };

  const handleStatusChange = async (uid, status) => {
    await api.updateUser(uid, { status });
    setMsg("User status updated.");
    await loadUsers();
  };

  const handleDelete = async (uid) => {
    await api.deleteUser(uid);
    await loadUsers();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white">User & Role Management</h2>
        <p className="text-xs text-slate-400">
          Administer platform accounts and role-based permissions (passwords are never stored in Firestore)
        </p>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">
          {msg}
        </div>
      )}

      <div className="bg-[#0b1324] border border-slate-800/80 rounded-2xl p-5 overflow-x-auto">
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-4 h-4 text-sky-400" />
          <h3 className="text-sm font-semibold text-white">Registered Accounts ({users.length})</h3>
        </div>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400">
              <th className="pb-2.5">Name</th>
              <th className="pb-2.5">Email</th>
              <th className="pb-2.5">Role</th>
              <th className="pb-2.5">Status</th>
              <th className="pb-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {users.map((u) => (
              <tr key={u.uid}>
                <td className="py-3 font-medium text-white">{u.name}</td>
                <td className="py-3 text-slate-300">{u.email}</td>
                <td className="py-3">
                  <select
                    value={u.role}
                    onChange={(e) => handleRoleChange(u.uid, e.target.value)}
                    className="px-2.5 py-1 rounded bg-[#101b33] border border-slate-700 text-white"
                  >
                    <option value="admin">Admin</option>
                    <option value="traffic_authority">Traffic Authority</option>
                    <option value="public_user">Public User</option>
                  </select>
                </td>
                <td className="py-3">
                  <select
                    value={u.status}
                    onChange={(e) => handleStatusChange(u.uid, e.target.value)}
                    className="px-2.5 py-1 rounded bg-[#101b33] border border-slate-700 text-white"
                  >
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </td>
                <td className="py-3 text-right">
                  <button
                    onClick={() => handleDelete(u.uid)}
                    className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15"
                    title="Delete user"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
