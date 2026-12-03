import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CLASES, COLORES, DEFAULT_REMERA_FORM, GRUPOS, REMERA_TIPOS, TALLES } from '../utils/constants';
import { showAlert, showConfirm } from '../utils/alerts';
import { exportRemerasToExcel, importRemerasFromFile } from '../utils/excelUtils';
import { api } from '../services/api';
import './listado.css';

const DEFAULT_PAGE_SIZE = 8;

function getTotalPages(total, pageSize) {
  return Math.max(1, Math.ceil((total || 0) / pageSize));
}

export default function RemerasPage() {
  const [searchParams] = useSearchParams();
  const isAdmin = searchParams.get('IMA') === 'yes';

  const [form, setForm] = useState(DEFAULT_REMERA_FORM);
  const fileInputRef = useRef(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = DEFAULT_PAGE_SIZE;

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);

  const totalPages = useMemo(() => getTotalPages(total, pageSize), [total, pageSize]);

  useEffect(() => {
    let isAlive = true;
    setLoading(true);

    const t = setTimeout(async () => {
      try {
        const data = await api.listRemeras({ q: searchTerm, page, pageSize });
        if (!isAlive) return;
        setItems(data.items || []);
        setTotal(data.total || 0);
      } catch (error) {
        console.error(error);
        showAlert('error', 'Error cargando remeras desde el servidor');
      } finally {
        if (isAlive) setLoading(false);
      }
    }, 200);

    return () => {
      isAlive = false;
      clearTimeout(t);
    };
  }, [searchTerm, page, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [searchTerm]);

  const handleCreate = async (e) => {
    e.preventDefault();

    if (!String(form.nombre || '').trim()) {
      showAlert('error', 'El nombre es obligatorio');
      return;
    }

    try {
      await api.createRemera({
        nombre: String(form.nombre).trim(),
        tipo: form.tipo,
        ...(form.tipo === 'alumno'
          ? { clase: form.clase, grupo: form.grupo }
          : { clase: null, grupo: null }),
        talle: form.talle,
        color: form.color,
      });
      setForm(DEFAULT_REMERA_FORM);
      showAlert('success', 'Remera registrada correctamente');

      const data = await api.listRemeras({ q: searchTerm, page, pageSize });
      setItems(data.items || []);
      setTotal(data.total || 0);
    } catch (error) {
      console.error(error);
      showAlert('error', 'Error al registrar la remera');
    }
  };

  const handleDelete = async (remera) => {
    const confirmed = await showConfirm(
      '¿Eliminar remera?',
      `Se eliminará la remera de ${remera.nombre}. Esta acción no se puede deshacer.`,
      'Sí, eliminar',
      'danger'
    );
    if (!confirmed) return;

    try {
      await api.deleteRemera(remera.id);
      showAlert('success', 'Remera eliminada');
      const data = await api.listRemeras({ q: searchTerm, page, pageSize });
      setItems(data.items || []);
      setTotal(data.total || 0);
    } catch (error) {
      console.error(error);
      showAlert('error', 'Error al eliminar la remera');
    }
  };

  const handleExportAll = async () => {
    try {
      const data = await api.listRemeras({ all: true });
      const allItems = data.items || [];
      if (allItems.length === 0) {
        showAlert('error', 'No hay datos para exportar');
        return;
      }
      await exportRemerasToExcel(allItems);
      showAlert('success', 'Archivo remeras_verano.xlsx descargado');
    } catch (error) {
      console.error(error);
      showAlert('error', 'Error exportando a Excel');
    }
  };

  const handleImportFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const imported = await importRemerasFromFile(file);
      if (imported.length === 0) {
        showAlert('error', 'No se encontraron registros válidos en el archivo');
        return;
      }

      const confirmed = await showConfirm(
        '¿Importar remeras?',
        `Se importarán ${imported.length} remeras. Los datos actuales serán reemplazados.`,
        'Sí, importar',
        'question'
      );
      if (!confirmed) return;

      await api.replaceRemeras(imported);
      showAlert('success', `${imported.length} remeras importadas correctamente`);
      setSearchTerm('');
      setPage(1);
      const data = await api.listRemeras({ page: 1, pageSize });
      setItems(data.items || []);
      setTotal(data.total || 0);
    } catch (error) {
      console.error(error);
      showAlert('error', 'Error al importar el archivo Excel');
    } finally {
      e.target.value = '';
    }
  };

  const startIndex = (page - 1) * pageSize;
  const endIndex = startIndex + items.length;

  return (
    <div className="listado-container">
      <div className="listado-header">
        <h2 className="listado-title">Remeras</h2>
      </div>

      <div className="form-card">
        <h2>
          <i className="bi bi-plus-circle"></i> Registrar Remera
        </h2>
        <form onSubmit={handleCreate}>
          <div className="form-grid">
            <div className="form-group">
              <label>Nombre y Apellido</label>
              <input
                type="text"
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                placeholder="Ej: María García"
                required
              />
            </div>

            <div className="form-group">
              <label>Tipo</label>
              <select
                value={form.tipo}
                onChange={(e) => {
                  const nextTipo = e.target.value;
                  // If switching back to alumno, keep defaults
                  if (nextTipo === 'alumno') {
                    setForm((prev) => ({
                      ...prev,
                      tipo: 'alumno',
                      clase: prev.clase || '6to',
                      grupo: prev.grupo || 'A',
                    }));
                    return;
                  }
                  setForm((prev) => ({ ...prev, tipo: 'voluntario' }));
                }}
              >
                {REMERA_TIPOS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            {form.tipo === 'alumno' && (
              <div className="form-group">
                <label>Clase</label>
                <div className="class-group">
                  <select value={form.clase} onChange={(e) => setForm({ ...form, clase: e.target.value })}>
                    {CLASES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <select value={form.grupo} onChange={(e) => setForm({ ...form, grupo: e.target.value })}>
                    {GRUPOS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div className="form-group">
              <label>Talle</label>
              <select value={form.talle} onChange={(e) => setForm({ ...form, talle: e.target.value })}>
                {TALLES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Color</label>
              <select value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })}>
                {COLORES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="btn-group">
            <button type="submit" className="btn btn-primary">
              <i className="bi bi-plus-lg"></i> Registrar Remera
            </button>

            {isAdmin && (
              <>
                <button type="button" className="btn btn-success" onClick={handleExportAll}>
                  <i className="bi bi-file-earmark-excel"></i> Exportar
                </button>

                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleImportFile}
                  accept=".xlsx,.xls"
                  style={{ display: 'none' }}
                />
                <button type="button" className="btn btn-secondary" onClick={() => fileInputRef.current.click()}>
                  <i className="bi bi-upload"></i> Importar
                </button>
              </>
            )}
          </div>
        </form>
      </div>

      <div className="filters-container">
        <div className="filters-content">
          <div className="search-container">
            <div className="search-input-wrapper">
              <span className="search-icon">
                <i className="bi bi-search"></i>
              </span>
              <input
                className="search-input"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por nombre..."
              />
            </div>
          </div>
        </div>
      </div>

      <div className="table-container">
        <table className="data-table">
          <colgroup>
            <col style={{ width: '20%' }} />
            <col style={{ width: '20%' }} />
            <col style={{ width: '20%' }} />
            <col style={{ width: '20%' }} />
            <col style={{ width: '20%' }} />
          </colgroup>
          <thead className="data-table-header">
            <tr>
              <th>Nombre</th>
              <th>Clase</th>
              <th className="center">Talle</th>
              <th className="center">Color</th>
              <th className="center">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="5" className="loading-cell">
                  <div className="loading-content">
                    <div className="loading-spinner"></div>
                    Cargando...
                  </div>
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan="5" className="empty-cell">
                  {searchTerm ? 'No se encontraron remeras.' : 'No hay remeras.'}
                </td>
              </tr>
            ) : (
              items.map((remera) => (
                <tr key={remera.id} className="table-row">
                  <td className="table-cell">{remera.nombre}</td>
                  <td className="table-cell tertiary">
                    {remera.tipo === 'voluntario' ? 'Voluntario' : `${remera.clase || ''} ${remera.grupo || ''}`.trim()}
                  </td>
                  <td className="table-cell center secondary">{remera.talle}</td>
                  <td className="table-cell center tertiary">{remera.color}</td>
                  <td className="table-cell center">
                    <div className="actions-container">
                      <button
                        type="button"
                        onClick={() => handleDelete(remera)}
                        className="action-btn delete-btn"
                        title="Eliminar"
                      >
                        <i className="bi bi-trash"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="results-info">
        <span>
          Mostrando {total === 0 ? 0 : startIndex + 1}-{Math.min(endIndex, total)} de {total} remeras
        </span>
        <span>
          Página {page} de {totalPages}
        </span>
      </div>

      <div className="pagination-container">
        <button className="pagination-btn" disabled={page <= 1} onClick={() => setPage(1)}>
          «
        </button>
        <button className="pagination-btn" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          ‹
        </button>
        <button className="pagination-btn active number" disabled>
          {page}
        </button>
        <button
          className="pagination-btn"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          ›
        </button>
        <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setPage(totalPages)}>
          »
        </button>
      </div>
    </div>
  );
}


