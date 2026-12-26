import { useState } from 'react';
import { AlertCircle, CheckCircle2, Download, FileUp, UploadCloud, X } from 'lucide-react';
import api from '../api';

const VALID_STATUSES = ['New', 'Contacted', 'Interested', 'Follow-up', 'Converted', 'Not Interested'];
const REQUIRED_COLS = ['name', 'country_code', 'phone', 'status'];
const SAMPLE_CSV = [
  'name,country_code,phone,email,company,source,status',
  'Jordan Lee,+1,5550192834,jordan@example.com,Northstar,Website,New',
  'Asha Patel,+91,9876501234,asha@example.com,Brightline,Referral,Interested',
].join('\n');

function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"' && inQuotes && line[i + 1] === '"') {
      current += '"';
      i += 1;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export default function LeadImportModal({ open, onClose, live, existingLeads, user, onImported }) {
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  if (!open) return null;

  const downloadSample = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'leads-sample.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const reset = () => {
    setFile(null);
    setError('');
    setResult(null);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleImport = async event => {
    event.preventDefault();
    setError('');
    setResult(null);

    if (!file) {
      setError('Please select a CSV file to upload.');
      return;
    }

    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Only .csv files are supported.');
      return;
    }

    setBusy(true);
    try {
      if (live) {
        const formData = new FormData();
        formData.append('file', file);
        const { data } = await api.post('/leads/import', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setResult({
          successful_rows: Number(data.successful_rows || 0),
          failed_rows: Number(data.failed_rows || 0),
          errors: Array.isArray(data.errors) ? data.errors : [],
        });
        if (Number(data.successful_rows || 0) > 0) {
          onImported?.([]);
        }
      } else {
        const text = await file.text();
        const lines = text.split(/\r?\n/).filter(line => line.trim() !== '');
        if (!lines.length) {
          setError('The uploaded CSV file is empty.');
          return;
        }
        const headers = parseCsvLine(lines[0]).map(h => h.toLowerCase().trim());
        const missing = REQUIRED_COLS.filter(col => !headers.includes(col));
        if (missing.length) {
          setError(`CSV columns required: ${missing.join(', ')}`);
          return;
        }

        const idx = Object.fromEntries(headers.map((h, i) => [h, i]));
        const seenPhones = new Set(
          (existingLeads || []).map(l => `${(l.code || l.country_code || '').trim()}|${(l.phone || '').trim()}`)
        );

        const created = [];
        const errors = [];
        const today = new Date().toISOString().slice(0, 10);

        for (let r = 1; r < lines.length; r += 1) {
          const cells = parseCsvLine(lines[r]);
          const row = {
            name: (cells[idx.name] || '').trim(),
            country_code: (cells[idx.country_code] || '').trim(),
            phone: (cells[idx.phone] || '').trim(),
            status: (cells[idx.status] || '').trim(),
            email: idx.email != null ? (cells[idx.email] || '').trim() : '',
            company: idx.company != null ? (cells[idx.company] || '').trim() : '',
            source: idx.source != null ? (cells[idx.source] || '').trim() || 'Website' : 'Website',
          };

          const rowErrors = [];
          REQUIRED_COLS.forEach(col => {
            if (!row[col]) rowErrors.push(`${col} is required`);
          });
          if (row.country_code && !/^\+[1-9][0-9]{0,3}$/.test(row.country_code)) {
            rowErrors.push('invalid country_code (use format like +91 or +1)');
          }
          if (row.status && !VALID_STATUSES.includes(row.status)) {
            rowErrors.push(`invalid status "${row.status}"`);
          }
          const phoneKey = `${row.country_code}|${row.phone}`;
          if (!rowErrors.length && seenPhones.has(phoneKey)) {
            rowErrors.push('duplicate country_code + phone');
          }

          if (rowErrors.length) {
            errors.push({ row: r + 1, errors: rowErrors });
            continue;
          }

          seenPhones.add(phoneKey);
          created.push({
            id: Date.now() + r,
            name: row.name,
            code: row.country_code,
            country_code: row.country_code,
            phone: row.phone,
            email: row.email,
            company: row.company,
            source: row.source,
            status: row.status,
            created_by: user?.id || 2,
            creator: user?.name || 'Admin',
            created_at: today,
            updated_at: today,
            next: '',
            avatar: row.name.split(/\s+/).map(p => p[0]).join('').slice(0, 2).toUpperCase(),
            color: '#e9e5ff',
          });
        }

        setResult({
          successful_rows: created.length,
          failed_rows: errors.length,
          errors,
        });
        if (created.length) {
          onImported?.(created);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not import CSV file. Please check the format.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="user-modal-backdrop" onClick={handleClose}>
      <div className="user-modal role-modal-wide" onClick={event => event.stopPropagation()}>
        <div className="user-modal-heading">
          <div>
            <h2>Import leads from CSV</h2>
            <p>Upload a CSV file with columns: <b>name</b>, <b>country_code</b>, <b>phone</b>, <b>status</b> (optional: email, company, source).</p>
          </div>
          <button type="button" className="user-modal-close" aria-label="Close" onClick={handleClose}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleImport}>
          {error && (
            <div className="form-error" style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 0 }}>
              <AlertCircle size={15} />
              <span>{error}</span>
            </div>
          )}

          <label className="csv-dropzone">
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={event => {
                setFile(event.target.files?.[0] || null);
                setError('');
                setResult(null);
              }}
            />
            <UploadCloud size={26} />
            <b>{file ? file.name : 'Choose a CSV file to upload'}</b>
            <small>{file ? `${(file.size / 1024).toFixed(1)} KB selected` : 'Required: name, country_code, phone, status'}</small>
          </label>

          <div className="csv-helper-row">
            <button type="button" className="btn-outline" onClick={downloadSample}>
              <Download size={14} /> Download sample CSV
            </button>
            <div className="csv-helper-actions">
              <button type="button" className="btn-outline" onClick={handleClose}>Close</button>
              <button type="submit" className="btn-primary" disabled={busy || !file}>
                <FileUp size={15} /> {busy ? 'Importing…' : 'Import CSV'}
              </button>
            </div>
          </div>
        </form>

        {result && (
          <div className="csv-result">
            <div className="csv-summary">
              <div className="csv-summary-ok">
                <CheckCircle2 size={16} />
                <b>{result.successful_rows}</b> imported
              </div>
              <div className="csv-summary-fail">
                <AlertCircle size={16} />
                <b>{result.failed_rows}</b> failed
              </div>
            </div>

            {result.errors.length > 0 && (
              <div className="csv-errors-wrap">
                <table className="leads-table csv-errors-table">
                  <thead>
                    <tr>
                      <th>ROW</th>
                      <th>ERROR DETAILS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.errors.map((item, index) => (
                      <tr key={`${item.row}-${index}`}>
                        <td><b>Row {item.row}</b></td>
                        <td>{Array.isArray(item.errors) ? item.errors.join(', ') : String(item.errors)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
