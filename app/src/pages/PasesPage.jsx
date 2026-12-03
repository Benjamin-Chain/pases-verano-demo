import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CLASES, GRUPOS, DEFAULT_PASE_FORM, PASS_MAX, PASS_MIN } from '../utils/constants';
import { showAlert, showConfirm } from '../utils/alerts';
import { exportPasesToExcel, importPasesFromFile } from '../utils/excelUtils';
import { api } from '../services/api';
import './listado.css';

const DEFAULT_PAGE_SIZE = 8;

function getTotalPages(total, pageSize) {
  return Math.max(1, Math.ceil((total || 0) / pageSize));
}

export default function PasesPage() {
  const [searchParams] = useSearchParams();
  const isAdmin = searchParams.get('IMA') === 'yes';

  const [form, setForm] = useState(DEFAULT_PASE_FORM);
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
        const data = await api.listPases({ q: searchTerm, page, pageSize });
        if (!isAlive) return;
        setItems(data.items || []);
        setTotal(data.total || 0);
      } catch (error) {
        console.error(error);
        showAlert('error', 'Error cargando pases desde el servidor');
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

    const numero = Number(form.numero);
    if (!Number.isInteger(numero) || numero < PASS_MIN || numero > PASS_MAX) {
      showAlert('error', `El número debe estar entre ${PASS_MIN} y ${PASS_MAX}`);
      return;
    }
    if (!String(form.nombre || '').trim()) {
      showAlert('error', 'El nombre es obligatorio');
      return;
    }

    try {
      const created = await api.createPase({
        numero,
        nombre: String(form.nombre).trim(),
        clase: form.clase,
        grupo: form.grupo,
      });
      setForm(DEFAULT_PASE_FORM);
      showAlert('success', `Pase #${created.numero} registrado correctamente`);
      // Refresh current page (might affect ordering)
      const data = await api.listPases({ q: searchTerm, page, pageSize });
      setItems(data.items || []);
      setTotal(data.total || 0);
    } catch (error) {
      if (error.status === 409) {
        showAlert('error', `El pase número ${numero} ya está registrado`);
        return;
      }
      showAlert('error', 'Error al registrar el pase');
    }
  };

  const handleDelete = async (pase) => {
    const confirmed = await showConfirm(
      '¿Eliminar pase?',
      `Se eliminará el pase #${pase.numero} de ${pase.nombre}. Esta acción no se puede deshacer.`,
      'Sí, eliminar',
      'danger'
    );
    if (!confirmed) return;

    try {
      await api.deletePase(pase.id);
      showAlert('success', 'Pase eliminado');
      const data = await api.listPases({ q: searchTerm, page, pageSize });
      setItems(data.items || []);
      setTotal(data.total || 0);
    } catch (error) {
      console.error(error);
      showAlert('error', 'Error al eliminar el pase');
    }
  };

  const handleToggleLost = async (pase) => {
    try {
      const updated = await api.updatePase(pase.id, { extraviado: !pase.extraviado });
      setItems((prev) => prev.map((p) => (p.id === pase.id ? updated : p)));
      if (updated.extraviado) showAlert('success', `Pase #${updated.numero} marcado como extraviado`);
      else showAlert('success', `Pase #${updated.numero} restaurado`);
    } catch (error) {
      console.error(error);
      showAlert('error', 'Error actualizando el pase');
    }
  };

  const handleExportAll = async () => {
    try {
      const data = await api.listPases({ all: true });
      const allItems = data.items || [];
      if (allItems.length === 0) {
        showAlert('error', 'No hay datos para exportar');
        return;
      }
      await exportPasesToExcel(allItems);
      showAlert('success', 'Archivo pases_verano.xlsx descargado');
    } catch (error) {
      console.error(error);
      showAlert('error', 'Error exportando a Excel');
    }
  };

  const handleImportFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const imported = await importPasesFromFile(file);
      if (imported.length === 0) {
        showAlert('error', 'No se encontraron registros válidos en el archivo');
        return;
      }

      const confirmed = await showConfirm(
        '¿Importar pases?',
        `Se importarán ${imported.length} pases. Los datos actuales serán reemplazados.`,
        'Sí, importar',
        'question'
      );
      if (!confirmed) return;

      await api.replacePases(imported);
      showAlert('success', `${imported.length} pases importados correctamente`);
      setSearchTerm('');
      setPage(1);
      const data = await api.listPases({ page: 1, pageSize });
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
        <h2 className="listado-title">Pases de Verano</h2>
      </div>

      <div className="form-card">
        <h2>
          <i className="bi bi-plus-circle"></i> Registrar Pase
        </h2>
        <form onSubmit={handleCreate}>
          <div className="form-grid">
            <div className="form-group">
              <label>Número de Pase ({PASS_MIN}-{PASS_MAX})</label>
              <input
                type="number"
                min={PASS_MIN}
                max={PASS_MAX}
                value={form.numero}
                onChange={(e) => setForm({ ...form, numero: e.target.value })}
                placeholder="Ej: 123"
                required
              />
            </div>

            <div className="form-group">
              <label>Nombre y Apellido</label>
              <input
                type="text"
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                placeholder="Ej: Juan Pérez"
                required
              />
            </div>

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
          </div>

          <div className="btn-group">
            <button type="submit" className="btn btn-primary">
              <i className="bi bi-plus-lg"></i> Registrar Pase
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
                placeholder="Buscar por número o nombre..."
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
              <th>Número</th>
              <th>Nombre</th>
              <th>Clase</th>
              <th className="center">Estado</th>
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
                  {searchTerm ? 'No se encontraron pases.' : 'No hay pases.'}
                </td>
              </tr>
            ) : (
              items.map((pase) => (
                <tr key={pase.id} className="table-row">
                  <td className="table-cell secondary">#{pase.numero}</td>
                  <td className="table-cell">{pase.nombre}</td>
                  <td className="table-cell tertiary">
                    {pase.clase} {pase.grupo}
                  </td>
                  <td className="table-cell center">
                    {pase.extraviado ? (
                      <span className="badge badge-lost">EXTRAVIADO</span>
                    ) : (
                      <span className="badge badge-ok">OK</span>
                    )}
                  </td>
                  <td className="table-cell center">
                    <div className="actions-container">
                      <button
                        type="button"
                        onClick={() => handleToggleLost(pase)}
                        className={`action-btn ${pase.extraviado ? 'restore-btn' : 'warn-btn'}`}
                        title={pase.extraviado ? 'Restaurar' : 'Marcar extraviado'}
                      >
                        <i className={`bi ${pase.extraviado ? 'bi-arrow-counterclockwise' : 'bi-exclamation-triangle'}`}></i>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(pase)}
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
          Mostrando {total === 0 ? 0 : startIndex + 1}-{Math.min(endIndex, total)} de {total} pases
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


