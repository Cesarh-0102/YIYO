import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ShieldAlert, Search, Clock, FileText, User } from 'lucide-react';

export const AdminAudit: React.FC = () => {
  const { auditLogs } = useApp();
  const [searchTerm, setSearchTerm] = useState('');

  const filteredLogs = auditLogs.filter(
    (log) =>
      log.accion.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.usuarioNombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.entidadAfectada.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.detalle.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-neutral-900">
            Bitácora de Auditoría del Sistema
          </h2>
          <p className="text-xs sm:text-sm text-neutral-500">
            Registro cronológico inmutable de logins, mutaciones de catálogo, inventario y cambios de estado
          </p>
        </div>

        {/* Search filter */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filtrar por acción, usuario o entidad..."
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-neutral-200 focus:outline-hidden focus:border-amber-600 bg-white"
          />
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-3xl border border-neutral-200/80 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="p-3.5">Fecha y Hora</th>
                <th className="p-3.5">Usuario Responsable</th>
                <th className="p-3.5">Acción Realizada</th>
                <th className="p-3.5">Entidad Afectada</th>
                <th className="p-3.5">Detalle Técnico</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-neutral-50/50 transition-colors">
                  <td className="p-3.5 font-mono text-neutral-500 text-xs whitespace-nowrap">
                    {log.fechaHora}
                  </td>
                  <td className="p-3.5 font-bold text-neutral-900 flex items-center gap-1.5 whitespace-nowrap">
                    <User className="w-3.5 h-3.5 text-neutral-400" />
                    <span>{log.usuarioNombre}</span>
                  </td>
                  <td className="p-3.5">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-neutral-100 text-neutral-800 border border-neutral-200">
                      {log.accion}
                    </span>
                  </td>
                  <td className="p-3.5 font-semibold text-neutral-800 whitespace-nowrap">
                    {log.entidadAfectada}
                  </td>
                  <td className="p-3.5 text-neutral-600 text-xs">{log.detalle}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
