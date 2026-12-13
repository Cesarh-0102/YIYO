import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Usuario, RolUsuario } from '../../types';
import {
  Users,
  Shield,
  UserPlus,
  Lock,
  KeyRound,
  CheckCircle2,
  XCircle,
  AlertOctagon,
  X,
  Pencil,
  Trash2,
} from 'lucide-react';

export const AdminUsers: React.FC = () => {
  const { users, currentUser, saveUser, deleteUser, toggleUserStatus } = useApp();

  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<Usuario | null>(null);

  // Form states
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState<RolUsuario>('admin_operativo');
  const [activo, setActivo] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  // RF-15: Only 'admin_principal' can manage users
  if (currentUser?.rol !== 'admin_principal') {
    return (
      <div className="p-8 bg-white rounded-3xl border border-neutral-200 text-center max-w-md mx-auto space-y-3">
        <AlertOctagon className="w-12 h-12 text-rose-500 mx-auto" />
        <h3 className="font-bold text-neutral-900 text-lg">
          Acceso Restringido por Rol
        </h3>
        <p className="text-xs text-neutral-500">
          La gestión de usuarios y roles es exclusiva del <strong>Administrador Principal</strong>. Tu cuenta actual ({currentUser?.rol}) no posee permisos suficientes.
        </p>
      </div>
    );
  }

  const handleOpenModal = (user?: Usuario) => {
    if (user) {
      setEditingUser(user);
      setNombre(user.nombre);
      setEmail(user.email);
      setPassword('');
      setRol(user.rol);
      setActivo(user.activo);
    } else {
      setEditingUser(null);
      setNombre('');
      setEmail('');
      setPassword('');
      setRol('admin_operativo');
      setActivo(true);
    }
    setShowModal(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim() || !email.trim()) return;
    if (!editingUser && !password.trim()) {
      alert('Por favor ingresa una contraseña para el nuevo usuario.');
      return;
    }

    const isUpdate = !!editingUser;
    const finalPassword = password.trim() ? password.trim() : (editingUser?.password || 'admin123');

    saveUser({
      id: editingUser ? editingUser.id : `user-${Date.now()}`,
      nombre: nombre.trim(),
      email: email.trim().toLowerCase(),
      password: finalPassword,
      rol,
      activo,
      fechaCreacion: editingUser ? editingUser.fechaCreacion : new Date().toISOString(),
    });

    setShowModal(false);
    setFeedback(isUpdate ? `Usuario "${nombre}" actualizado correctamente` : `Usuario "${nombre}" creado con éxito`);
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleDeleteUser = (u: Usuario) => {
    if (u.id === currentUser?.id) {
      alert('No puedes eliminar tu propia cuenta de administrador en sesión.');
      return;
    }
    if (window.confirm(`¿Estás seguro de eliminar al usuario "${u.nombre}" (${u.email})? Esta acción no se puede deshacer.`)) {
      deleteUser(u.id);
      setFeedback(`Usuario "${u.nombre}" eliminado`);
      setTimeout(() => setFeedback(null), 4000);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-neutral-900">
            Control de Usuarios y Roles
          </h2>
          <p className="text-xs sm:text-sm text-neutral-500">
            Administración de cuentas con acceso al panel, edición de datos y asignación de permisos
          </p>
        </div>

        <button
          onClick={() => handleOpenModal()}
          className="flex items-center gap-1.5 bg-neutral-900 hover:bg-black text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-xs"
        >
          <UserPlus className="w-4 h-4" />
          <span>Crear Usuario</span>
        </button>
      </div>

      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-white rounded-3xl border border-neutral-200/80 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="p-4">Usuario</th>
                <th className="p-4">Correo</th>
                <th className="p-4">Rol Asignado</th>
                <th className="p-4">Estado</th>
                <th className="p-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {users.map((u) => {
                const isPrincipal = u.rol === 'admin_principal';
                const isCurrent = u.id === currentUser?.id;

                return (
                  <tr key={u.id} className="hover:bg-neutral-50/50 transition-colors">
                    <td className="p-4 font-bold text-neutral-900">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-xs">
                          {u.nombre.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <span>{u.nombre}</span>
                          {isCurrent && (
                            <span className="ml-2 text-[10px] bg-neutral-100 text-neutral-600 px-1.5 py-0.5 rounded font-normal">
                              Tú
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-neutral-600 font-mono text-xs">{u.email}</td>
                    <td className="p-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          isPrincipal
                            ? 'bg-amber-100 text-amber-900 border border-amber-200'
                            : 'bg-blue-100 text-blue-900 border border-blue-200'
                        }`}
                      >
                        <Shield className="w-3 h-3" />
                        <span>{isPrincipal ? 'Admin Principal' : 'Admin Operativo'}</span>
                      </span>
                    </td>
                    <td className="p-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          u.activo ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {u.activo ? 'Activo' : 'Desactivado'}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {/* Botón Editar completo */}
                        <button
                          onClick={() => handleOpenModal(u)}
                          className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-neutral-700 hover:text-amber-700 bg-neutral-100 hover:bg-amber-50 rounded-lg border border-neutral-200 transition-colors"
                          title="Editar información de usuario y clave"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </button>

                        {/* Botón Activar/Desactivar */}
                        <button
                          onClick={() => toggleUserStatus(u.id)}
                          disabled={isCurrent}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors ${
                            isCurrent
                              ? 'opacity-40 cursor-not-allowed bg-neutral-50 text-neutral-400 border-neutral-200'
                              : u.activo
                              ? 'text-amber-700 hover:bg-amber-50 border-amber-200'
                              : 'text-emerald-700 hover:bg-emerald-50 border-emerald-200'
                          }`}
                          title={isCurrent ? 'No puedes desactivar tu propia cuenta' : ''}
                        >
                          {u.activo ? 'Desactivar' : 'Activar'}
                        </button>

                        {/* Botón Eliminar */}
                        <button
                          onClick={() => handleDeleteUser(u)}
                          disabled={isCurrent}
                          className={`p-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                            isCurrent
                              ? 'opacity-40 cursor-not-allowed bg-neutral-50 text-neutral-400 border-neutral-200'
                              : 'text-rose-600 hover:bg-rose-50 border-rose-200'
                          }`}
                          title={isCurrent ? 'No puedes eliminar tu propia cuenta' : 'Eliminar usuario'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-neutral-950/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <div>
                <h3 className="font-bold text-base text-neutral-900">
                  {editingUser ? `Editar Usuario: ${editingUser.nombre}` : 'Crear Nuevo Administrador'}
                </h3>
                <p className="text-xs text-neutral-500">
                  {editingUser ? 'Actualiza los datos, credenciales y permisos' : 'Agrega un nuevo usuario con acceso al panel'}
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5 text-xs sm:text-sm">
              <div>
                <label className="block font-semibold text-neutral-700 mb-1">Nombre Completo *</label>
                <input
                  type="text"
                  required
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej. Rodrigo Silva"
                  className="w-full p-2.5 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-amber-600 focus:ring-2 focus:ring-amber-600/20"
                />
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">Correo Electrónico *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="usuario@negocio.com"
                  className="w-full p-2.5 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-amber-600 focus:ring-2 focus:ring-amber-600/20"
                />
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  {editingUser ? 'Nueva Contraseña (dejar en blanco para conservar actual)' : 'Contraseña de Acceso *'}
                </label>
                <input
                  type="password"
                  required={!editingUser}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={editingUser ? '•••••••• (sin cambios)' : 'Mínimo 4 caracteres'}
                  className="w-full p-2.5 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-amber-600 focus:ring-2 focus:ring-amber-600/20"
                />
                {editingUser && (
                  <p className="text-[11px] text-neutral-400 mt-1">
                    Ingresa un texto aquí solo si deseas cambiar la contraseña del usuario.
                  </p>
                )}
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">Rol en el Sistema *</label>
                <select
                  value={rol}
                  onChange={(e) => setRol(e.target.value as RolUsuario)}
                  className="w-full p-2.5 rounded-xl border border-neutral-200 bg-white focus:outline-hidden focus:border-amber-600 focus:ring-2 focus:ring-amber-600/20"
                >
                  <option value="admin_operativo">Admin Operativo (Cocina, pedidos, inventario)</option>
                  <option value="admin_principal">Admin Principal (Control total, usuarios, finanzas)</option>
                </select>
              </div>

              {editingUser && (
                <div className="pt-1">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={activo}
                      onChange={(e) => setActivo(e.target.checked)}
                      className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 border-neutral-300"
                    />
                    <span className="font-semibold text-neutral-700">Usuario Activo (Permitir inicio de sesión)</span>
                  </label>
                </div>
              )}

              <div className="pt-3 flex justify-end gap-2 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-neutral-600 hover:bg-neutral-100 rounded-xl font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-neutral-900 hover:bg-black text-white font-bold rounded-xl shadow-xs"
                >
                  {editingUser ? 'Guardar Cambios' : 'Crear Usuario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
